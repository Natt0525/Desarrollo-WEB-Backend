ALTER TABLE ordenes_reparacion
  MODIFY creado_por_usuario_id BIGINT UNSIGNED NULL;

ALTER TABLE pagos_reparacion
  MODIFY recibido_por_usuario_id BIGINT UNSIGNED NULL;

INSERT INTO migraciones_esquema (version, descripcion)
VALUES ('003', 'Permitir registrar servicios y pagos antes de implementar autenticacion');
