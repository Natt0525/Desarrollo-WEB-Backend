-- Autenticacion persistente para ZION TECH.
USE bdtecnico2;
SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE sesiones_usuario (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id BIGINT UNSIGNED NOT NULL,
  hash_token CHAR(64) NOT NULL,
  fecha_expiracion DATETIME(3) NOT NULL,
  fecha_revocacion DATETIME(3) NULL,
  direccion_ip VARCHAR(45) NOT NULL,
  navegador VARCHAR(512) NULL,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_sesiones_hash (hash_token),
  KEY ix_sesiones_usuario_expiracion (usuario_id, fecha_expiracion),
  CONSTRAINT fk_sesiones_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE desafios_captcha (
  id CHAR(36) PRIMARY KEY,
  hash_respuesta CHAR(64) NOT NULL,
  fecha_expiracion DATETIME(3) NOT NULL,
  fecha_uso DATETIME(3) NULL,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY ix_captcha_expiracion (fecha_expiracion, fecha_uso)
) ENGINE = InnoDB;

INSERT INTO migraciones_esquema (version, descripcion)
VALUES ('004', 'Sesiones opacas y desafios CAPTCHA para autenticacion');
