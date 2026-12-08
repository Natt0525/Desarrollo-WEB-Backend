# Base de datos

La carpeta contiene las migraciones SQL versionadas de ZION TECH.

## Versión 1

`migrations/001_initial_schema.sql` crea el modelo inicial para MySQL 8.0:

- usuarios, roles, permisos y seguridad de acceso;
- clientes y técnicos con baja lógica;
- órdenes, trabajos, presupuestos históricos, pagos y fotografías;
- celulares usados, pantallas, compatibilidades e inventario;
- ventas, detalles, pagos y comisiones de técnicos;
- movimientos de inventario y registro de migraciones.

La migración no contiene credenciales ni crea una base con un nombre fijo. Debe ejecutarse dentro de una base previamente seleccionada:

```powershell
mysql -u <usuario> -p <base_de_datos> < database/migrations/001_initial_schema.sql
```

La aplicación deberá usar migraciones en producción. No debe habilitar `synchronize: true` en TypeORM.

## Versión 2

`migrations-es/002_modelo_celular_clientes.sql` añade el modelo de celular opcional al registro persistente de Clientes y crea su índice de búsqueda.

## Versión 3

`migrations-es/003_usuarios_opcionales_registro_servicios.sql` permite que órdenes y pagos se registren sin usuario mientras la autenticación está pendiente. No cambia la comisión técnica fija del 50 %.

## Versión 4

`migrations-es/004_autenticacion_sesiones.sql` añade sesiones opacas revocables y desafíos CAPTCHA con vencimiento. Las contraseñas permanecen en `usuarios` como hashes derivados y los intentos, bloqueos, recuperaciones e ingresos se registran en las tablas de seguridad del esquema inicial.

## Versión 5

`migrations-es/005_roles_editor_redactor.sql` crea de forma idempotente los roles Editor y Redactor. Editor recibe permisos de clientes, inventario, ventas y reportes; Redactor recibe permisos de clientes y reportes. Ninguno puede administrar usuarios ni personal.
