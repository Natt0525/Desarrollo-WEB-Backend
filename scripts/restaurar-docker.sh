#!/bin/sh

set -eu

mostrar_uso() {
  echo "Uso: ./scripts/restaurar-docker.sh <respaldo.sql> <backend-storage.zip>"
  echo "Ejemplo: ./scripts/restaurar-docker.sh respaldos/bdtecnico4-completo.sql respaldos/backend-storage.zip"
}

if [ "$#" -ne 2 ]; then
  mostrar_uso
  exit 2
fi

for comando in docker realpath unzip; do
  if ! command -v "$comando" >/dev/null 2>&1; then
    echo "Falta el comando requerido: $comando" >&2
    exit 1
  fi
done

sql_respaldo=$(realpath "$1")
zip_almacenamiento=$(realpath "$2")
directorio_script=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
raiz_proyecto=$(CDPATH= cd -- "$directorio_script/.." && pwd)

if [ ! -f "$sql_respaldo" ] || [ ! -s "$sql_respaldo" ]; then
  echo "El respaldo SQL no existe o está vacío: $sql_respaldo" >&2
  exit 1
fi

if [ ! -f "$zip_almacenamiento" ] || [ ! -s "$zip_almacenamiento" ]; then
  echo "El respaldo de archivos no existe o está vacío: $zip_almacenamiento" >&2
  exit 1
fi

if unzip -Z1 "$zip_almacenamiento" | grep -Eq '(^/|(^|/)\.\.(/|$))'; then
  echo "El ZIP contiene rutas inseguras y no será extraído." >&2
  exit 1
fi

cd "$raiz_proyecto"

if [ ! -f .env ]; then
  echo "Falta .env. Copie .env.example y configure secretos y dominio antes de restaurar." >&2
  exit 1
fi

docker compose config >/dev/null
docker compose up -d base-datos

intento=0
hasta=30
while ! docker compose exec -T base-datos sh -c 'mariadb-admin ping -h localhost -uroot -p"$MYSQL_ROOT_PASSWORD" --silent' >/dev/null 2>&1; do
  intento=$((intento + 1))
  if [ "$intento" -ge "$hasta" ]; then
    echo "MariaDB no quedó disponible dentro del tiempo esperado." >&2
    exit 1
  fi
  sleep 2
done

intento=0
while :; do
  if usuarios_actuales=$(docker compose exec -T base-datos sh -c 'mariadb -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" --batch --skip-column-names --execute="SELECT COUNT(*) FROM usuarios;"' 2>/dev/null | tr -d '\r'); then
    break
  fi
  intento=$((intento + 1))
  if [ "$intento" -ge "$hasta" ]; then
    echo "El esquema inicial de MariaDB no quedó disponible dentro del tiempo esperado." >&2
    exit 1
  fi
  sleep 2
done
if [ "$usuarios_actuales" -gt 0 ] && [ "${CONFIRMAR_REEMPLAZO:-}" != "bdtecnico4" ]; then
  echo "La base del servidor ya contiene $usuarios_actuales usuario(s). Restauración cancelada para evitar sobrescribir datos." >&2
  echo "Si verificó que desea reemplazarla, repita con CONFIRMAR_REEMPLAZO=bdtecnico4." >&2
  exit 1
fi

mkdir -p respaldos
respaldo_previo="respaldos/servidor-antes-restauracion-$(date +%Y%m%d-%H%M%S).sql"
docker compose exec -T base-datos sh -c 'mariadb-dump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction --routines --triggers --events "$MYSQL_DATABASE"' > "$respaldo_previo"

echo "Importando bdtecnico4..."
docker compose exec -T base-datos sh -c 'mariadb -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' < "$sql_respaldo"

tablas=$(docker compose exec -T base-datos sh -c 'mariadb -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" --batch --skip-column-names --execute="SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE();"' | tr -d '\r')
migraciones=$(docker compose exec -T base-datos sh -c 'mariadb -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" --batch --skip-column-names --execute="SELECT COUNT(*) FROM migraciones_esquema;"' | tr -d '\r')

if [ "$tablas" -ne 31 ] || [ "$migraciones" -ne 5 ]; then
  echo "La base restaurada no coincide con lo esperado: tablas=$tablas, migraciones=$migraciones." >&2
  echo "El respaldo previo permanece en $respaldo_previo." >&2
  exit 1
fi

temporal=$(mktemp -d)
limpiar_temporal() {
  case "$temporal" in
    "${TMPDIR:-/tmp}"/*) rm -rf -- "$temporal" ;;
    *) echo "No se eliminó una ruta temporal inesperada: $temporal" >&2 ;;
  esac
}
trap limpiar_temporal EXIT HUP INT TERM

unzip -q "$zip_almacenamiento" -d "$temporal"
if [ ! -d "$temporal/storage" ]; then
  echo "El ZIP no contiene la carpeta storage esperada." >&2
  exit 1
fi

echo "Restaurando fotografías y archivos privados..."
docker compose build backend
docker compose run --rm --no-deps -v "$temporal/storage:/respaldo:ro" backend sh -c 'cp -R /respaldo/. /app/storage/'

docker compose up -d --build
docker compose ps

echo "Restauración completada: tablas=$tablas, migraciones=$migraciones."
echo "Respaldo anterior del servidor: $respaldo_previo"
echo "Compruebe la aplicación y /api/health/database antes de habilitar el acceso público."
