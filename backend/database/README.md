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
