# Despliegue con Docker Compose

Esta configuración ejecuta el frontend React detrás de Nginx, la API NestJS y MariaDB. El navegador usa la ruta relativa `/api`, que Nginx reenvía al backend; por tanto, la aplicación publicada tiene un solo origen público.

## Preparación

1. Instalar Docker Engine con el complemento Docker Compose en el servidor.
2. Copiar `.env.example` a `.env` en la raíz del repositorio y reemplazar todos los marcadores. No incluir este archivo en Git.
3. Declarar el dominio público en `FRONTEND_ORIGIN`. Para una primera prueba local sin HTTPS se puede usar `http://localhost`.
4. Desde la raíz, construir e iniciar los servicios:

```sh
docker compose up -d --build
docker compose ps
```

El frontend queda expuesto en `http://<servidor>:<HTTP_PORT>` y la comprobación de la API está disponible tras el proxy en `http://<servidor>:<HTTP_PORT>/api/health/database`.

## Datos y migraciones

`mariadb_data` conserva `bdtecnico4` y `backend_storage` conserva fotografías públicas y privadas. Las cinco migraciones en español de `backend/database/migrations/` se ejecutan **solo al crear un volumen de base de datos vacío**. No se ejecutan ni sustituyen migraciones en una instalación que ya tenga datos.

Antes de actualizar una instalación existente, crear una copia de seguridad:

```sh
docker compose exec -T base-datos sh -c 'mariadb-dump -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' > respaldo.sql
```

Para aplicar una migración futura se añadirá un SQL versionado y se ejecutará explícitamente contra la base ya existente; nunca se debe borrar el volumen para actualizar el esquema.

## Migración inicial desde XAMPP

El traslado inicial se realiza con tres archivos separados: el paquete de la aplicación, el SQL completo de `bdtecnico4` y el ZIP de `backend/storage`. El paquete de aplicación no contiene `.env`, contraseñas, datos ni fotografías.

1. Copiar los archivos al servidor mediante el canal seguro disponible. Por ejemplo, desde el equipo local:

```sh
scp zion-tech-aplicacion-20261214.zip bdtecnico4-completo-20261214.sql backend-storage-20261214.zip SHA256SUMS-20261214.txt usuario@servidor:/tmp/zion-tech/
```

2. En el servidor, comprobar la integridad antes de extraer y preparar la carpeta de la aplicación:

```sh
cd /tmp/zion-tech
sha256sum -c SHA256SUMS-20261214.txt
sudo mkdir -p /opt/zion-tech
sudo unzip zion-tech-aplicacion-20261214.zip -d /opt/zion-tech
sudo chown -R "$USER":"$USER" /opt/zion-tech
cd /opt/zion-tech
mkdir -p respaldos
cp /tmp/zion-tech/bdtecnico4-completo-20261214.sql respaldos/
cp /tmp/zion-tech/backend-storage-20261214.zip respaldos/
```

3. Crear `.env` desde el ejemplo y completar contraseñas, dominio, correo y secreto de bootstrap. No reutilizar las claves de desarrollo ni subir `.env` a Git.

```sh
cp .env.example .env
nano .env
```

4. Ejecutar la restauración protegida:

```sh
chmod +x scripts/restaurar-docker.sh
./scripts/restaurar-docker.sh \
  respaldos/bdtecnico4-completo-20261214.sql \
  respaldos/backend-storage-20261214.zip
```

El script inicia únicamente MariaDB, crea un respaldo preventivo del destino, importa `bdtecnico4`, comprueba 31 tablas y cinco migraciones, restaura el volumen de archivos y recién entonces inicia frontend y backend. Si detecta usuarios en el servidor, se detiene para no reemplazar una instalación activa. La variable `CONFIRMAR_REEMPLAZO=bdtecnico4` existe para una sustitución deliberada, pero no debe utilizarse sin conservar y revisar primero el respaldo del servidor.

5. Verificar antes de publicar el dominio:

```sh
docker compose ps
curl -fsS http://127.0.0.1:${HTTP_PORT:-80}/api/health/database
```

La respuesta debe indicar `status: "ok"` y `database: "bdtecnico4"`. También se debe iniciar sesión, abrir una fotografía pública y una privada autorizada, y revisar los módulos con datos existentes.

## Operación

```sh
docker compose logs -f backend
docker compose up -d --build
docker compose down
```

`docker compose down` conserva los volúmenes. No usar `docker compose down -v` en producción: elimina base de datos y fotografías. Para HTTPS público se debe colocar un proxy TLS (por ejemplo Caddy o Nginx) delante del puerto HTTP; esa capa se agregará con la preparación del servidor.
