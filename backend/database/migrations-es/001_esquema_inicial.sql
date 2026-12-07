-- ZION TECH - esquema inicial completamente en español
-- Motor objetivo: MySQL 8.0+. Base esperada: bdtecnico2.
-- Los nombres no llevan tildes para evitar problemas de compatibilidad.

USE bdtecnico2;
SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE migraciones_esquema (
  version VARCHAR(64) PRIMARY KEY,
  descripcion VARCHAR(255) NOT NULL,
  fecha_aplicacion DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE = InnoDB;

CREATE TABLE roles (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(50) NOT NULL,
  descripcion VARCHAR(255) NULL,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_roles_nombre (nombre)
) ENGINE = InnoDB;

CREATE TABLE permisos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(100) NOT NULL,
  descripcion VARCHAR(255) NOT NULL,
  UNIQUE KEY uq_permisos_codigo (codigo)
) ENGINE = InnoDB;

CREATE TABLE usuarios (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre_usuario VARCHAR(80) NOT NULL,
  correo VARCHAR(190) NULL,
  hash_contrasena VARCHAR(255) NOT NULL,
  fortaleza_contrasena ENUM('debil', 'intermedia', 'fuerte') NOT NULL,
  intentos_fallidos TINYINT UNSIGNED NOT NULL DEFAULT 0,
  bloqueado_hasta DATETIME(3) NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  ultimo_acceso DATETIME(3) NULL,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  fecha_actualizacion DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  fecha_baja DATETIME(3) NULL,
  UNIQUE KEY uq_usuarios_nombre (nombre_usuario),
  UNIQUE KEY uq_usuarios_correo (correo),
  KEY ix_usuarios_activos (activo, fecha_baja)
) ENGINE = InnoDB;

CREATE TABLE usuarios_roles (
  usuario_id BIGINT UNSIGNED NOT NULL,
  rol_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (usuario_id, rol_id),
  CONSTRAINT fk_usuarios_roles_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE,
  CONSTRAINT fk_usuarios_roles_rol FOREIGN KEY (rol_id) REFERENCES roles (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE roles_permisos (
  rol_id BIGINT UNSIGNED NOT NULL,
  permiso_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (rol_id, permiso_id),
  CONSTRAINT fk_roles_permisos_rol FOREIGN KEY (rol_id) REFERENCES roles (id) ON DELETE CASCADE,
  CONSTRAINT fk_roles_permisos_permiso FOREIGN KEY (permiso_id) REFERENCES permisos (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE tokens_restablecimiento_contrasena (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id BIGINT UNSIGNED NOT NULL,
  hash_token CHAR(64) NOT NULL,
  fecha_expiracion DATETIME(3) NOT NULL,
  fecha_uso DATETIME(3) NULL,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_tokens_hash (hash_token),
  KEY ix_tokens_usuario_expiracion (usuario_id, fecha_expiracion),
  CONSTRAINT fk_tokens_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE registros_acceso (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id BIGINT UNSIGNED NULL,
  usuario_intentado VARCHAR(190) NULL,
  evento ENUM('inicio_exitoso', 'inicio_fallido', 'cierre_sesion', 'bloqueo', 'recuperacion_solicitada', 'recuperacion_completada') NOT NULL,
  direccion_ip VARCHAR(45) NOT NULL,
  navegador VARCHAR(512) NULL,
  fecha_evento DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY ix_registros_acceso_usuario (usuario_id, fecha_evento),
  KEY ix_registros_acceso_ip (direccion_ip, fecha_evento),
  CONSTRAINT fk_registros_acceso_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE clientes (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(20) NOT NULL,
  nombre_completo VARCHAR(160) NOT NULL,
  telefono VARCHAR(30) NOT NULL,
  correo VARCHAR(190) NULL,
  direccion VARCHAR(255) NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  fecha_actualizacion DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  fecha_baja DATETIME(3) NULL,
  UNIQUE KEY uq_clientes_codigo (codigo),
  KEY ix_clientes_nombre (nombre_completo),
  KEY ix_clientes_telefono (telefono),
  KEY ix_clientes_activos (activo, fecha_baja)
) ENGINE = InnoDB;

CREATE TABLE tecnicos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(20) NOT NULL,
  usuario_id BIGINT UNSIGNED NULL,
  nombre_completo VARCHAR(160) NOT NULL,
  cargo VARCHAR(100) NOT NULL,
  especialidad ENUM('microsoldadura', 'hardware', 'software') NOT NULL,
  turno VARCHAR(80) NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  fecha_actualizacion DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  fecha_baja DATETIME(3) NULL,
  UNIQUE KEY uq_tecnicos_codigo (codigo),
  UNIQUE KEY uq_tecnicos_usuario (usuario_id),
  KEY ix_tecnicos_busqueda (nombre_completo, especialidad, turno),
  KEY ix_tecnicos_activos (activo, fecha_baja),
  CONSTRAINT fk_tecnicos_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE ordenes_reparacion (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(20) NOT NULL,
  cliente_id BIGINT UNSIGNED NOT NULL,
  marca VARCHAR(100) NOT NULL,
  modelo VARCHAR(160) NOT NULL,
  imei VARCHAR(20) NULL,
  falla_reportada TEXT NOT NULL,
  accesorios_entregados TEXT NULL,
  verificacion_pendiente BOOLEAN NOT NULL DEFAULT FALSE,
  diagnostico TEXT NULL,
  estado ENUM('recibido', 'diagnostico', 'esperando_aprobacion', 'aprobado', 'en_reparacion', 'listo', 'entregado', 'devuelto_sin_reparar', 'cancelado') NOT NULL DEFAULT 'recibido',
  ubicacion_equipo VARCHAR(120) NULL,
  siguiente_paso VARCHAR(255) NULL,
  fecha_recepcion DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  fecha_prometida DATETIME(3) NULL,
  fecha_cierre DATETIME(3) NULL,
  creado_por_usuario_id BIGINT UNSIGNED NOT NULL,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  fecha_actualizacion DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  fecha_baja DATETIME(3) NULL,
  UNIQUE KEY uq_ordenes_codigo (codigo),
  KEY ix_ordenes_cliente (cliente_id, fecha_recepcion),
  KEY ix_ordenes_estado (estado, fecha_recepcion),
  KEY ix_ordenes_equipo (marca, modelo),
  CONSTRAINT fk_ordenes_cliente FOREIGN KEY (cliente_id) REFERENCES clientes (id),
  CONSTRAINT fk_ordenes_creador FOREIGN KEY (creado_por_usuario_id) REFERENCES usuarios (id)
) ENGINE = InnoDB;

CREATE TABLE fotos_ordenes_reparacion (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  orden_reparacion_id BIGINT UNSIGNED NOT NULL,
  tipo ENUM('recepcion', 'diagnostico', 'interna', 'entrega') NOT NULL,
  ruta_almacenamiento VARCHAR(500) NOT NULL,
  nombre_original VARCHAR(255) NOT NULL,
  tipo_mime VARCHAR(100) NOT NULL,
  tamano_bytes BIGINT UNSIGNED NOT NULL,
  es_privada BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY ix_fotos_ordenes_orden (orden_reparacion_id, tipo),
  CONSTRAINT fk_fotos_ordenes_orden FOREIGN KEY (orden_reparacion_id) REFERENCES ordenes_reparacion (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE trabajos_reparacion (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  orden_reparacion_id BIGINT UNSIGNED NOT NULL,
  tecnico_id BIGINT UNSIGNED NULL,
  descripcion VARCHAR(500) NOT NULL,
  diagnostico TEXT NULL,
  estado ENUM('pendiente', 'asignado', 'en_progreso', 'completado', 'cancelado') NOT NULL DEFAULT 'pendiente',
  precio_aprobado DECIMAL(12, 2) NULL,
  costo_repuesto DECIMAL(12, 2) NULL,
  fecha_inicio DATETIME(3) NULL,
  fecha_finalizacion DATETIME(3) NULL,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  fecha_actualizacion DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  fecha_baja DATETIME(3) NULL,
  KEY ix_trabajos_orden (orden_reparacion_id),
  KEY ix_trabajos_tecnico_estado (tecnico_id, estado),
  CONSTRAINT ck_trabajos_precio CHECK (precio_aprobado IS NULL OR precio_aprobado >= 0),
  CONSTRAINT ck_trabajos_costo CHECK (costo_repuesto IS NULL OR costo_repuesto >= 0),
  CONSTRAINT fk_trabajos_orden FOREIGN KEY (orden_reparacion_id) REFERENCES ordenes_reparacion (id),
  CONSTRAINT fk_trabajos_tecnico FOREIGN KEY (tecnico_id) REFERENCES tecnicos (id) ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE presupuestos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  orden_reparacion_id BIGINT UNSIGNED NOT NULL,
  numero_version SMALLINT UNSIGNED NOT NULL,
  monto_total DECIMAL(12, 2) NOT NULL,
  notas TEXT NULL,
  creado_por_usuario_id BIGINT UNSIGNED NOT NULL,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_presupuestos_orden_version (orden_reparacion_id, numero_version),
  CONSTRAINT ck_presupuestos_total CHECK (monto_total >= 0),
  CONSTRAINT fk_presupuestos_orden FOREIGN KEY (orden_reparacion_id) REFERENCES ordenes_reparacion (id),
  CONSTRAINT fk_presupuestos_creador FOREIGN KEY (creado_por_usuario_id) REFERENCES usuarios (id)
) ENGINE = InnoDB;

CREATE TABLE items_presupuesto (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  presupuesto_id BIGINT UNSIGNED NOT NULL,
  trabajo_reparacion_id BIGINT UNSIGNED NULL,
  descripcion VARCHAR(500) NOT NULL,
  cantidad DECIMAL(10, 2) NOT NULL DEFAULT 1,
  precio_unitario DECIMAL(12, 2) NOT NULL,
  CONSTRAINT ck_items_presupuesto_cantidad CHECK (cantidad > 0),
  CONSTRAINT ck_items_presupuesto_precio CHECK (precio_unitario >= 0),
  CONSTRAINT fk_items_presupuesto_presupuesto FOREIGN KEY (presupuesto_id) REFERENCES presupuestos (id) ON DELETE CASCADE,
  CONSTRAINT fk_items_presupuesto_trabajo FOREIGN KEY (trabajo_reparacion_id) REFERENCES trabajos_reparacion (id) ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE respuestas_presupuesto (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  presupuesto_id BIGINT UNSIGNED NOT NULL,
  respuesta ENUM('pendiente', 'aprobado', 'rechazado', 'cambio_solicitado') NOT NULL,
  comentario TEXT NULL,
  fecha_respuesta DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_respuestas_presupuesto (presupuesto_id),
  CONSTRAINT fk_respuestas_presupuesto FOREIGN KEY (presupuesto_id) REFERENCES presupuestos (id)
) ENGINE = InnoDB;

CREATE TABLE pagos_reparacion (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  orden_reparacion_id BIGINT UNSIGNED NOT NULL,
  tipo ENUM('anticipo', 'pago', 'reembolso') NOT NULL,
  monto DECIMAL(12, 2) NOT NULL,
  metodo ENUM('efectivo', 'qr', 'transferencia', 'tarjeta', 'otro') NOT NULL,
  referencia VARCHAR(120) NULL,
  recibido_por_usuario_id BIGINT UNSIGNED NOT NULL,
  fecha_pago DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT ck_pagos_reparacion_monto CHECK (monto > 0),
  KEY ix_pagos_reparacion_orden (orden_reparacion_id, fecha_pago),
  CONSTRAINT fk_pagos_reparacion_orden FOREIGN KEY (orden_reparacion_id) REFERENCES ordenes_reparacion (id),
  CONSTRAINT fk_pagos_reparacion_usuario FOREIGN KEY (recibido_por_usuario_id) REFERENCES usuarios (id)
) ENGINE = InnoDB;

CREATE TABLE proveedores (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(160) NOT NULL,
  telefono VARCHAR(30) NULL,
  notas TEXT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  fecha_actualizacion DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  fecha_baja DATETIME(3) NULL,
  UNIQUE KEY uq_proveedores_nombre (nombre)
) ENGINE = InnoDB;

CREATE TABLE celulares_usados (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(20) NOT NULL,
  marca VARCHAR(100) NOT NULL,
  modelo VARCHAR(160) NOT NULL,
  imei CHAR(15) NOT NULL,
  ram VARCHAR(50) NOT NULL,
  almacenamiento VARCHAR(50) NOT NULL,
  color VARCHAR(80) NOT NULL,
  estado_estetico VARCHAR(120) NOT NULL,
  salud_bateria TINYINT UNSIGNED NULL,
  red VARCHAR(80) NULL,
  accesorios VARCHAR(255) NULL,
  garantia VARCHAR(120) NULL,
  costo_compra DECIMAL(12, 2) NOT NULL,
  precio_venta DECIMAL(12, 2) NOT NULL,
  estado ENUM('disponible', 'reservado', 'vendido') NOT NULL DEFAULT 'disponible',
  notas_internas TEXT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  fecha_actualizacion DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  fecha_baja DATETIME(3) NULL,
  UNIQUE KEY uq_celulares_codigo (codigo),
  UNIQUE KEY uq_celulares_imei (imei),
  KEY ix_celulares_publicos (activo, estado, fecha_baja),
  KEY ix_celulares_modelo (marca, modelo),
  CONSTRAINT ck_celulares_imei CHECK (imei REGEXP '^[0-9]{15}$'),
  CONSTRAINT ck_celulares_bateria CHECK (salud_bateria IS NULL OR salud_bateria BETWEEN 0 AND 100),
  CONSTRAINT ck_celulares_costo CHECK (costo_compra >= 0),
  CONSTRAINT ck_celulares_precio CHECK (precio_venta > 0)
) ENGINE = InnoDB;

CREATE TABLE revisiones_celulares_usados (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  celular_usado_id BIGINT UNSIGNED NOT NULL,
  componente ENUM('vidrio', 'pantalla', 'bateria') NOT NULL,
  resultado ENUM('original', 'cambiado', 'reparado', 'pendiente_verificacion') NOT NULL,
  notas VARCHAR(255) NULL,
  UNIQUE KEY uq_revisiones_celular_componente (celular_usado_id, componente),
  CONSTRAINT fk_revisiones_celular FOREIGN KEY (celular_usado_id) REFERENCES celulares_usados (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE fotos_celulares_usados (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  celular_usado_id BIGINT UNSIGNED NOT NULL,
  ruta_almacenamiento VARCHAR(500) NOT NULL,
  nombre_original VARCHAR(255) NOT NULL,
  tipo_mime VARCHAR(100) NOT NULL,
  tamano_bytes BIGINT UNSIGNED NOT NULL,
  posicion TINYINT UNSIGNED NOT NULL,
  es_privada BOOLEAN NOT NULL DEFAULT FALSE,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_fotos_celulares_posicion (celular_usado_id, es_privada, posicion),
  CONSTRAINT ck_fotos_celulares_posicion CHECK (posicion BETWEEN 1 AND 5),
  CONSTRAINT fk_fotos_celulares_celular FOREIGN KEY (celular_usado_id) REFERENCES celulares_usados (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE pantallas (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(20) NOT NULL,
  proveedor_id BIGINT UNSIGNED NULL,
  marca VARCHAR(100) NOT NULL,
  modelo VARCHAR(160) NOT NULL,
  tecnologia ENUM('lcd', 'incell', 'amoled') NOT NULL,
  tiene_marco BOOLEAN NOT NULL DEFAULT FALSE,
  panel_original_con_vidrio_cambiado BOOLEAN NOT NULL DEFAULT FALSE,
  calidad VARCHAR(120) NOT NULL,
  stock INT UNSIGNED NOT NULL DEFAULT 0,
  precio_venta DECIMAL(12, 2) NOT NULL,
  costo_unitario DECIMAL(12, 2) NOT NULL,
  cobertura_garantia VARCHAR(255) NULL,
  ubicacion VARCHAR(120) NULL,
  notas_internas TEXT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  fecha_actualizacion DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  fecha_baja DATETIME(3) NULL,
  UNIQUE KEY uq_pantallas_codigo (codigo),
  KEY ix_pantallas_publicas (activo, stock, fecha_baja),
  KEY ix_pantallas_modelo (marca, modelo),
  CONSTRAINT ck_pantallas_precio CHECK (precio_venta > 0),
  CONSTRAINT ck_pantallas_costo CHECK (costo_unitario >= 0),
  CONSTRAINT fk_pantallas_proveedor FOREIGN KEY (proveedor_id) REFERENCES proveedores (id) ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE compatibilidades_pantallas (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  pantalla_id BIGINT UNSIGNED NOT NULL,
  marca_compatible VARCHAR(100) NOT NULL,
  modelo_compatible VARCHAR(160) NOT NULL,
  codigo_modelo VARCHAR(100) NULL,
  KEY ix_compatibilidades_busqueda (marca_compatible, modelo_compatible, codigo_modelo),
  CONSTRAINT fk_compatibilidades_pantalla FOREIGN KEY (pantalla_id) REFERENCES pantallas (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE fotos_pantallas (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  pantalla_id BIGINT UNSIGNED NOT NULL,
  ruta_almacenamiento VARCHAR(500) NOT NULL,
  nombre_original VARCHAR(255) NOT NULL,
  tipo_mime VARCHAR(100) NOT NULL,
  tamano_bytes BIGINT UNSIGNED NOT NULL,
  posicion TINYINT UNSIGNED NOT NULL,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_fotos_pantallas_posicion (pantalla_id, posicion),
  CONSTRAINT ck_fotos_pantallas_posicion CHECK (posicion BETWEEN 1 AND 5),
  CONSTRAINT fk_fotos_pantallas_pantalla FOREIGN KEY (pantalla_id) REFERENCES pantallas (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE ventas (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(20) NOT NULL,
  cliente_id BIGINT UNSIGNED NULL,
  vendedor_usuario_id BIGINT UNSIGNED NOT NULL,
  estado ENUM('completada', 'cancelada', 'reembolsada') NOT NULL DEFAULT 'completada',
  subtotal DECIMAL(12, 2) NOT NULL,
  descuento DECIMAL(12, 2) NOT NULL DEFAULT 0,
  total DECIMAL(12, 2) NOT NULL,
  fecha_venta DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  notas TEXT NULL,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_ventas_codigo (codigo),
  KEY ix_ventas_fecha (fecha_venta),
  KEY ix_ventas_cliente (cliente_id, fecha_venta),
  CONSTRAINT ck_ventas_montos CHECK (subtotal >= 0 AND descuento >= 0 AND total >= 0),
  CONSTRAINT fk_ventas_cliente FOREIGN KEY (cliente_id) REFERENCES clientes (id) ON DELETE SET NULL,
  CONSTRAINT fk_ventas_vendedor FOREIGN KEY (vendedor_usuario_id) REFERENCES usuarios (id)
) ENGINE = InnoDB;

CREATE TABLE items_venta (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  venta_id BIGINT UNSIGNED NOT NULL,
  tipo_item ENUM('celular_usado', 'pantalla') NOT NULL,
  celular_usado_id BIGINT UNSIGNED NULL,
  pantalla_id BIGINT UNSIGNED NULL,
  descripcion VARCHAR(255) NOT NULL,
  cantidad INT UNSIGNED NOT NULL,
  precio_unitario DECIMAL(12, 2) NOT NULL,
  costo_unitario DECIMAL(12, 2) NOT NULL,
  total_linea DECIMAL(12, 2) NOT NULL,
  CONSTRAINT ck_items_venta_cantidad CHECK (cantidad > 0),
  CONSTRAINT ck_items_venta_precios CHECK (precio_unitario > 0 AND costo_unitario >= 0 AND total_linea >= 0),
  CONSTRAINT ck_items_venta_producto CHECK (
    (tipo_item = 'celular_usado' AND celular_usado_id IS NOT NULL AND pantalla_id IS NULL AND cantidad = 1)
    OR (tipo_item = 'pantalla' AND pantalla_id IS NOT NULL AND celular_usado_id IS NULL)
  ),
  KEY ix_items_venta_venta (venta_id),
  CONSTRAINT fk_items_venta_venta FOREIGN KEY (venta_id) REFERENCES ventas (id),
  CONSTRAINT fk_items_venta_celular FOREIGN KEY (celular_usado_id) REFERENCES celulares_usados (id),
  CONSTRAINT fk_items_venta_pantalla FOREIGN KEY (pantalla_id) REFERENCES pantallas (id)
) ENGINE = InnoDB;

CREATE TABLE pagos_venta (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  venta_id BIGINT UNSIGNED NOT NULL,
  metodo ENUM('efectivo', 'qr', 'transferencia', 'tarjeta', 'otro') NOT NULL,
  monto DECIMAL(12, 2) NOT NULL,
  referencia VARCHAR(120) NULL,
  fecha_pago DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT ck_pagos_venta_monto CHECK (monto > 0),
  KEY ix_pagos_venta_venta (venta_id, fecha_pago),
  CONSTRAINT fk_pagos_venta_venta FOREIGN KEY (venta_id) REFERENCES ventas (id)
) ENGINE = InnoDB;

CREATE TABLE movimientos_inventario (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tipo_item ENUM('celular_usado', 'pantalla') NOT NULL,
  celular_usado_id BIGINT UNSIGNED NULL,
  pantalla_id BIGINT UNSIGNED NULL,
  tipo_movimiento ENUM('inicial', 'compra', 'venta', 'devolucion', 'correccion', 'reserva', 'liberacion_reserva') NOT NULL,
  diferencia_cantidad INT NOT NULL,
  motivo VARCHAR(255) NOT NULL,
  item_venta_id BIGINT UNSIGNED NULL,
  creado_por_usuario_id BIGINT UNSIGNED NOT NULL,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT ck_movimientos_producto CHECK (
    (tipo_item = 'celular_usado' AND celular_usado_id IS NOT NULL AND pantalla_id IS NULL)
    OR (tipo_item = 'pantalla' AND pantalla_id IS NOT NULL AND celular_usado_id IS NULL)
  ),
  KEY ix_movimientos_celular (celular_usado_id, fecha_registro),
  KEY ix_movimientos_pantalla (pantalla_id, fecha_registro),
  CONSTRAINT fk_movimientos_celular FOREIGN KEY (celular_usado_id) REFERENCES celulares_usados (id),
  CONSTRAINT fk_movimientos_pantalla FOREIGN KEY (pantalla_id) REFERENCES pantallas (id),
  CONSTRAINT fk_movimientos_item_venta FOREIGN KEY (item_venta_id) REFERENCES items_venta (id) ON DELETE SET NULL,
  CONSTRAINT fk_movimientos_usuario FOREIGN KEY (creado_por_usuario_id) REFERENCES usuarios (id)
) ENGINE = InnoDB;

CREATE TABLE comisiones_tecnicos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  trabajo_reparacion_id BIGINT UNSIGNED NOT NULL,
  tecnico_id BIGINT UNSIGNED NOT NULL,
  ganancia_bruta DECIMAL(12, 2) NOT NULL,
  porcentaje_comision DECIMAL(5, 4) NOT NULL DEFAULT 0.5000,
  monto_comision DECIMAL(12, 2) NOT NULL,
  estado ENUM('pendiente', 'pagada', 'cancelada') NOT NULL DEFAULT 'pendiente',
  fecha_pago DATETIME(3) NULL,
  fecha_registro DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_comisiones_trabajo (trabajo_reparacion_id),
  KEY ix_comisiones_tecnico (tecnico_id, estado),
  CONSTRAINT ck_comisiones_ganancia CHECK (ganancia_bruta >= 0),
  CONSTRAINT ck_comisiones_porcentaje CHECK (porcentaje_comision = 0.5000),
  CONSTRAINT ck_comisiones_monto CHECK (monto_comision >= 0),
  CONSTRAINT fk_comisiones_trabajo FOREIGN KEY (trabajo_reparacion_id) REFERENCES trabajos_reparacion (id),
  CONSTRAINT fk_comisiones_tecnico FOREIGN KEY (tecnico_id) REFERENCES tecnicos (id)
) ENGINE = InnoDB;

INSERT INTO roles (nombre, descripcion) VALUES
  ('propietario', 'Acceso completo del propietario'),
  ('tecnico', 'Acceso limitado a trabajos asignados');

INSERT INTO permisos (codigo, descripcion) VALUES
  ('administracion.gestionar', 'Administrar usuarios, roles y configuracion'),
  ('clientes.gestionar', 'Administrar clientes'),
  ('ordenes.gestionar', 'Administrar ordenes de reparacion'),
  ('inventario.gestionar', 'Administrar inventarios'),
  ('ventas.gestionar', 'Registrar y consultar ventas'),
  ('reportes.ver', 'Consultar reportes'),
  ('trabajos_asignados.ver', 'Consultar trabajos propios');

INSERT INTO roles_permisos (rol_id, permiso_id)
SELECT rol.id, permiso.id
FROM roles AS rol
CROSS JOIN permisos AS permiso
WHERE rol.nombre = 'propietario';

INSERT INTO roles_permisos (rol_id, permiso_id)
SELECT rol.id, permiso.id
FROM roles AS rol
JOIN permisos AS permiso ON permiso.codigo = 'trabajos_asignados.ver'
WHERE rol.nombre = 'tecnico';

INSERT INTO migraciones_esquema (version, descripcion)
VALUES ('001', 'Esquema inicial en español para taller, inventario, ventas y autenticacion');
