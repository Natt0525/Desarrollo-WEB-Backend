ALTER TABLE clientes
  ADD COLUMN modelo_celular VARCHAR(160) NULL AFTER direccion,
  ADD KEY ix_clientes_modelo_celular (modelo_celular);

INSERT INTO migraciones_esquema (version, descripcion)
VALUES ('002', 'Agregar modelo de celular opcional al registro de clientes');
