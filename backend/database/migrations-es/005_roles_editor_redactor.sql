-- Roles operativos para el panel administrativo de ZION TECH.
USE bdtecnico2;
SET NAMES utf8mb4;
SET time_zone = '+00:00';

INSERT INTO roles (nombre, descripcion)
VALUES
  ('editor', 'Gestion de clientes, inventario, ventas y consulta de reportes'),
  ('redactor', 'Gestion de clientes y consulta de reportes')
ON DUPLICATE KEY UPDATE descripcion = VALUES(descripcion);

INSERT IGNORE INTO roles_permisos (rol_id, permiso_id)
SELECT rol.id, permiso.id
FROM roles AS rol
JOIN permisos AS permiso
  ON permiso.codigo IN ('clientes.gestionar', 'inventario.gestionar', 'ventas.gestionar', 'reportes.ver')
WHERE rol.nombre = 'editor';

INSERT IGNORE INTO roles_permisos (rol_id, permiso_id)
SELECT rol.id, permiso.id
FROM roles AS rol
JOIN permisos AS permiso
  ON permiso.codigo IN ('clientes.gestionar', 'reportes.ver')
WHERE rol.nombre = 'redactor';

INSERT INTO migraciones_esquema (version, descripcion)
SELECT '005', 'Roles editor y redactor con permisos operativos limitados'
WHERE NOT EXISTS (SELECT 1 FROM migraciones_esquema WHERE version = '005');
