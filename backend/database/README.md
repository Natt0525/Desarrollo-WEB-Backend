# Base de datos

La única definición versionada de la base de datos de ZION TECH está en `migrations/` y utiliza nombres de tablas y columnas en español. El esquema inglés fue retirado para evitar mantener dos modelos incompatibles.

La base activa local y el nombre predeterminado de despliegue son `bdtecnico4`. Los SQL no contienen `CREATE DATABASE` ni `USE`: se aplican sobre la base que seleccione explícitamente el entorno.

## Migraciones

- `001_esquema_inicial.sql`: usuarios, roles, permisos, clientes, técnicos, órdenes, inventario, ventas, pagos, comisiones y bitácora.
- `002_modelo_celular_clientes.sql`: modelo de celular opcional e índice de búsqueda para Clientes.
- `003_usuarios_opcionales_registro_servicios.sql`: permite órdenes y pagos sin usuario asociado.
- `004_autenticacion_sesiones.sql`: sesiones opacas revocables y desafíos CAPTCHA.
- `005_roles_editor_redactor.sql`: roles Editor y Redactor con permisos limitados.

Para preparar manualmente una base vacía, créela y selecciónela al ejecutar las migraciones en orden:

```powershell
mysql -u <usuario> -p bdtecnico4 < database/migrations/001_esquema_inicial.sql
mysql -u <usuario> -p bdtecnico4 < database/migrations/002_modelo_celular_clientes.sql
mysql -u <usuario> -p bdtecnico4 < database/migrations/003_usuarios_opcionales_registro_servicios.sql
mysql -u <usuario> -p bdtecnico4 < database/migrations/004_autenticacion_sesiones.sql
mysql -u <usuario> -p bdtecnico4 < database/migrations/005_roles_editor_redactor.sql
```

No se deben volver a importar sobre `bdtecnico4` si ya contiene datos y esas versiones están registradas. TypeORM debe conservar `synchronize: false`.
