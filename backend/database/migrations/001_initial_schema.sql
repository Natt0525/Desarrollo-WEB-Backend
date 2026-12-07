-- ZION TECH - esquema inicial
-- Motor objetivo: MySQL 8.0+
-- Las fechas se almacenan en UTC y la aplicación las presenta en America/La_Paz.

SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE schema_migrations (
  version VARCHAR(64) PRIMARY KEY,
  description VARCHAR(255) NOT NULL,
  applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE = InnoDB;

CREATE TABLE roles (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  description VARCHAR(255) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_roles_name (name)
) ENGINE = InnoDB;

CREATE TABLE permissions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(100) NOT NULL,
  description VARCHAR(255) NOT NULL,
  UNIQUE KEY uq_permissions_code (code)
) ENGINE = InnoDB;

CREATE TABLE users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(80) NOT NULL,
  email VARCHAR(190) NULL,
  password_hash VARCHAR(255) NOT NULL,
  password_strength ENUM('weak', 'medium', 'strong') NOT NULL,
  failed_login_attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  locked_until DATETIME(3) NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  deleted_at DATETIME(3) NULL,
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_email (email),
  KEY ix_users_active (active, deleted_at)
) ENGINE = InnoDB;

CREATE TABLE user_roles (
  user_id BIGINT UNSIGNED NOT NULL,
  role_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (user_id, role_id),
  CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE role_permissions (
  role_id BIGINT UNSIGNED NOT NULL,
  permission_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (role_id, permission_id),
  CONSTRAINT fk_role_permissions_role FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE CASCADE,
  CONSTRAINT fk_role_permissions_permission FOREIGN KEY (permission_id) REFERENCES permissions (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE password_reset_tokens (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  used_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_password_reset_token_hash (token_hash),
  KEY ix_password_reset_user_expires (user_id, expires_at),
  CONSTRAINT fk_password_reset_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE access_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NULL,
  username_attempted VARCHAR(190) NULL,
  event ENUM('login_success', 'login_failure', 'logout', 'lockout', 'password_reset_requested', 'password_reset_completed') NOT NULL,
  ip_address VARCHAR(45) NOT NULL,
  user_agent VARCHAR(512) NULL,
  occurred_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY ix_access_logs_user_date (user_id, occurred_at),
  KEY ix_access_logs_ip_date (ip_address, occurred_at),
  CONSTRAINT fk_access_logs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE customers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL,
  full_name VARCHAR(160) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(190) NULL,
  address VARCHAR(255) NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  deleted_at DATETIME(3) NULL,
  UNIQUE KEY uq_customers_code (code),
  KEY ix_customers_name (full_name),
  KEY ix_customers_phone (phone),
  KEY ix_customers_active (active, deleted_at)
) ENGINE = InnoDB;

CREATE TABLE technicians (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL,
  user_id BIGINT UNSIGNED NULL,
  full_name VARCHAR(160) NOT NULL,
  position VARCHAR(100) NOT NULL,
  specialty ENUM('microsoldering', 'hardware', 'software') NOT NULL,
  shift VARCHAR(80) NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  deleted_at DATETIME(3) NULL,
  UNIQUE KEY uq_technicians_code (code),
  UNIQUE KEY uq_technicians_user (user_id),
  KEY ix_technicians_search (full_name, specialty, shift),
  KEY ix_technicians_active (active, deleted_at),
  CONSTRAINT fk_technicians_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE repair_orders (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL,
  customer_id BIGINT UNSIGNED NOT NULL,
  brand VARCHAR(100) NOT NULL,
  model VARCHAR(160) NOT NULL,
  imei VARCHAR(20) NULL,
  reported_fault TEXT NOT NULL,
  delivered_accessories TEXT NULL,
  pending_verification BOOLEAN NOT NULL DEFAULT FALSE,
  diagnosis TEXT NULL,
  status ENUM('received', 'diagnosis', 'awaiting_approval', 'approved', 'in_repair', 'ready', 'delivered', 'returned_unrepaired', 'cancelled') NOT NULL DEFAULT 'received',
  device_location VARCHAR(120) NULL,
  next_step VARCHAR(255) NULL,
  received_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  promised_at DATETIME(3) NULL,
  closed_at DATETIME(3) NULL,
  created_by BIGINT UNSIGNED NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  deleted_at DATETIME(3) NULL,
  UNIQUE KEY uq_repair_orders_code (code),
  KEY ix_repair_orders_customer (customer_id, received_at),
  KEY ix_repair_orders_status (status, received_at),
  KEY ix_repair_orders_device (brand, model),
  CONSTRAINT fk_repair_orders_customer FOREIGN KEY (customer_id) REFERENCES customers (id),
  CONSTRAINT fk_repair_orders_creator FOREIGN KEY (created_by) REFERENCES users (id)
) ENGINE = InnoDB;

CREATE TABLE repair_order_photos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  repair_order_id BIGINT UNSIGNED NOT NULL,
  kind ENUM('reception', 'diagnosis', 'internal', 'delivery') NOT NULL,
  storage_key VARCHAR(500) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  size_bytes BIGINT UNSIGNED NOT NULL,
  private BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY ix_repair_order_photos_order (repair_order_id, kind),
  CONSTRAINT fk_repair_order_photos_order FOREIGN KEY (repair_order_id) REFERENCES repair_orders (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE repair_jobs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  repair_order_id BIGINT UNSIGNED NOT NULL,
  technician_id BIGINT UNSIGNED NULL,
  description VARCHAR(500) NOT NULL,
  diagnosis TEXT NULL,
  status ENUM('pending', 'assigned', 'in_progress', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
  approved_price DECIMAL(12, 2) NULL,
  part_cost DECIMAL(12, 2) NULL,
  started_at DATETIME(3) NULL,
  completed_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  deleted_at DATETIME(3) NULL,
  KEY ix_repair_jobs_order (repair_order_id),
  KEY ix_repair_jobs_technician_status (technician_id, status),
  CONSTRAINT ck_repair_jobs_approved_price CHECK (approved_price IS NULL OR approved_price >= 0),
  CONSTRAINT ck_repair_jobs_part_cost CHECK (part_cost IS NULL OR part_cost >= 0),
  CONSTRAINT fk_repair_jobs_order FOREIGN KEY (repair_order_id) REFERENCES repair_orders (id),
  CONSTRAINT fk_repair_jobs_technician FOREIGN KEY (technician_id) REFERENCES technicians (id) ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE quotations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  repair_order_id BIGINT UNSIGNED NOT NULL,
  version_number SMALLINT UNSIGNED NOT NULL,
  total_amount DECIMAL(12, 2) NOT NULL,
  notes TEXT NULL,
  created_by BIGINT UNSIGNED NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_quotations_order_version (repair_order_id, version_number),
  CONSTRAINT ck_quotations_total CHECK (total_amount >= 0),
  CONSTRAINT fk_quotations_order FOREIGN KEY (repair_order_id) REFERENCES repair_orders (id),
  CONSTRAINT fk_quotations_creator FOREIGN KEY (created_by) REFERENCES users (id)
) ENGINE = InnoDB;

CREATE TABLE quotation_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  quotation_id BIGINT UNSIGNED NOT NULL,
  repair_job_id BIGINT UNSIGNED NULL,
  description VARCHAR(500) NOT NULL,
  quantity DECIMAL(10, 2) NOT NULL DEFAULT 1,
  unit_price DECIMAL(12, 2) NOT NULL,
  CONSTRAINT ck_quotation_items_quantity CHECK (quantity > 0),
  CONSTRAINT ck_quotation_items_price CHECK (unit_price >= 0),
  CONSTRAINT fk_quotation_items_quotation FOREIGN KEY (quotation_id) REFERENCES quotations (id) ON DELETE CASCADE,
  CONSTRAINT fk_quotation_items_job FOREIGN KEY (repair_job_id) REFERENCES repair_jobs (id) ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE quotation_responses (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  quotation_id BIGINT UNSIGNED NOT NULL,
  response ENUM('pending', 'approved', 'rejected', 'change_requested') NOT NULL,
  comment TEXT NULL,
  responded_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_quotation_responses_quotation (quotation_id),
  CONSTRAINT fk_quotation_responses_quotation FOREIGN KEY (quotation_id) REFERENCES quotations (id)
) ENGINE = InnoDB;

CREATE TABLE repair_payments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  repair_order_id BIGINT UNSIGNED NOT NULL,
  type ENUM('deposit', 'payment', 'refund') NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  method ENUM('cash', 'qr', 'transfer', 'card', 'other') NOT NULL,
  reference VARCHAR(120) NULL,
  received_by BIGINT UNSIGNED NOT NULL,
  paid_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT ck_repair_payments_amount CHECK (amount > 0),
  KEY ix_repair_payments_order_date (repair_order_id, paid_at),
  CONSTRAINT fk_repair_payments_order FOREIGN KEY (repair_order_id) REFERENCES repair_orders (id),
  CONSTRAINT fk_repair_payments_user FOREIGN KEY (received_by) REFERENCES users (id)
) ENGINE = InnoDB;

CREATE TABLE suppliers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  phone VARCHAR(30) NULL,
  notes TEXT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  deleted_at DATETIME(3) NULL,
  UNIQUE KEY uq_suppliers_name (name)
) ENGINE = InnoDB;

CREATE TABLE used_phones (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL,
  brand VARCHAR(100) NOT NULL,
  model VARCHAR(160) NOT NULL,
  imei CHAR(15) NOT NULL,
  ram VARCHAR(50) NOT NULL,
  storage VARCHAR(50) NOT NULL,
  color VARCHAR(80) NOT NULL,
  cosmetic_condition VARCHAR(120) NOT NULL,
  battery_health TINYINT UNSIGNED NULL,
  network VARCHAR(80) NULL,
  accessories VARCHAR(255) NULL,
  warranty VARCHAR(120) NULL,
  purchase_cost DECIMAL(12, 2) NOT NULL,
  sale_price DECIMAL(12, 2) NOT NULL,
  status ENUM('available', 'reserved', 'sold') NOT NULL DEFAULT 'available',
  internal_notes TEXT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  deleted_at DATETIME(3) NULL,
  UNIQUE KEY uq_used_phones_code (code),
  UNIQUE KEY uq_used_phones_imei (imei),
  KEY ix_used_phones_public (active, status, deleted_at),
  KEY ix_used_phones_model (brand, model),
  CONSTRAINT ck_used_phones_imei CHECK (imei REGEXP '^[0-9]{15}$'),
  CONSTRAINT ck_used_phones_battery CHECK (battery_health IS NULL OR battery_health BETWEEN 0 AND 100),
  CONSTRAINT ck_used_phones_cost CHECK (purchase_cost >= 0),
  CONSTRAINT ck_used_phones_price CHECK (sale_price > 0)
) ENGINE = InnoDB;

CREATE TABLE used_phone_checks (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  used_phone_id BIGINT UNSIGNED NOT NULL,
  component ENUM('glass', 'screen', 'battery') NOT NULL,
  result ENUM('original', 'replaced', 'repaired', 'pending_verification') NOT NULL,
  notes VARCHAR(255) NULL,
  UNIQUE KEY uq_used_phone_checks_component (used_phone_id, component),
  CONSTRAINT fk_used_phone_checks_phone FOREIGN KEY (used_phone_id) REFERENCES used_phones (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE used_phone_photos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  used_phone_id BIGINT UNSIGNED NOT NULL,
  storage_key VARCHAR(500) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  size_bytes BIGINT UNSIGNED NOT NULL,
  position TINYINT UNSIGNED NOT NULL,
  private BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_used_phone_photos_position (used_phone_id, private, position),
  CONSTRAINT ck_used_phone_photos_position CHECK (position BETWEEN 1 AND 5),
  CONSTRAINT fk_used_phone_photos_phone FOREIGN KEY (used_phone_id) REFERENCES used_phones (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE screens (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL,
  supplier_id BIGINT UNSIGNED NULL,
  brand VARCHAR(100) NOT NULL,
  model VARCHAR(160) NOT NULL,
  technology ENUM('lcd', 'incell', 'amoled') NOT NULL,
  has_frame BOOLEAN NOT NULL DEFAULT FALSE,
  original_panel_reglassed BOOLEAN NOT NULL DEFAULT FALSE,
  quality VARCHAR(120) NOT NULL,
  stock INT UNSIGNED NOT NULL DEFAULT 0,
  sale_price DECIMAL(12, 2) NOT NULL,
  unit_cost DECIMAL(12, 2) NOT NULL,
  warranty_coverage VARCHAR(255) NULL,
  location VARCHAR(120) NULL,
  internal_notes TEXT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  deleted_at DATETIME(3) NULL,
  UNIQUE KEY uq_screens_code (code),
  KEY ix_screens_public (active, stock, deleted_at),
  KEY ix_screens_model (brand, model),
  CONSTRAINT ck_screens_price CHECK (sale_price > 0),
  CONSTRAINT ck_screens_cost CHECK (unit_cost >= 0),
  CONSTRAINT fk_screens_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers (id) ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE screen_compatibilities (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  screen_id BIGINT UNSIGNED NOT NULL,
  compatible_brand VARCHAR(100) NOT NULL,
  compatible_model VARCHAR(160) NOT NULL,
  model_code VARCHAR(100) NULL,
  KEY ix_screen_compatibilities_search (compatible_brand, compatible_model, model_code),
  CONSTRAINT fk_screen_compatibilities_screen FOREIGN KEY (screen_id) REFERENCES screens (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE screen_photos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  screen_id BIGINT UNSIGNED NOT NULL,
  storage_key VARCHAR(500) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  size_bytes BIGINT UNSIGNED NOT NULL,
  position TINYINT UNSIGNED NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_screen_photos_position (screen_id, position),
  CONSTRAINT ck_screen_photos_position CHECK (position BETWEEN 1 AND 5),
  CONSTRAINT fk_screen_photos_screen FOREIGN KEY (screen_id) REFERENCES screens (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE sales (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL,
  customer_id BIGINT UNSIGNED NULL,
  seller_user_id BIGINT UNSIGNED NOT NULL,
  status ENUM('completed', 'cancelled', 'refunded') NOT NULL DEFAULT 'completed',
  subtotal DECIMAL(12, 2) NOT NULL,
  discount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  total DECIMAL(12, 2) NOT NULL,
  sold_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  notes TEXT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_sales_code (code),
  KEY ix_sales_date (sold_at),
  KEY ix_sales_customer (customer_id, sold_at),
  CONSTRAINT ck_sales_amounts CHECK (subtotal >= 0 AND discount >= 0 AND total >= 0),
  CONSTRAINT fk_sales_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE SET NULL,
  CONSTRAINT fk_sales_seller FOREIGN KEY (seller_user_id) REFERENCES users (id)
) ENGINE = InnoDB;

CREATE TABLE sale_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sale_id BIGINT UNSIGNED NOT NULL,
  item_type ENUM('used_phone', 'screen') NOT NULL,
  used_phone_id BIGINT UNSIGNED NULL,
  screen_id BIGINT UNSIGNED NULL,
  description VARCHAR(255) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  unit_price DECIMAL(12, 2) NOT NULL,
  unit_cost DECIMAL(12, 2) NOT NULL,
  line_total DECIMAL(12, 2) NOT NULL,
  CONSTRAINT ck_sale_items_quantity CHECK (quantity > 0),
  CONSTRAINT ck_sale_items_prices CHECK (unit_price > 0 AND unit_cost >= 0 AND line_total >= 0),
  CONSTRAINT ck_sale_items_product CHECK (
    (item_type = 'used_phone' AND used_phone_id IS NOT NULL AND screen_id IS NULL AND quantity = 1)
    OR (item_type = 'screen' AND screen_id IS NOT NULL AND used_phone_id IS NULL)
  ),
  KEY ix_sale_items_sale (sale_id),
  CONSTRAINT fk_sale_items_sale FOREIGN KEY (sale_id) REFERENCES sales (id),
  CONSTRAINT fk_sale_items_phone FOREIGN KEY (used_phone_id) REFERENCES used_phones (id),
  CONSTRAINT fk_sale_items_screen FOREIGN KEY (screen_id) REFERENCES screens (id)
) ENGINE = InnoDB;

CREATE TABLE sale_payments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sale_id BIGINT UNSIGNED NOT NULL,
  method ENUM('cash', 'qr', 'transfer', 'card', 'other') NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  reference VARCHAR(120) NULL,
  paid_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT ck_sale_payments_amount CHECK (amount > 0),
  KEY ix_sale_payments_sale (sale_id, paid_at),
  CONSTRAINT fk_sale_payments_sale FOREIGN KEY (sale_id) REFERENCES sales (id)
) ENGINE = InnoDB;

CREATE TABLE inventory_movements (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  item_type ENUM('used_phone', 'screen') NOT NULL,
  used_phone_id BIGINT UNSIGNED NULL,
  screen_id BIGINT UNSIGNED NULL,
  movement_type ENUM('initial', 'purchase', 'sale', 'return', 'correction', 'reservation', 'reservation_release') NOT NULL,
  quantity_delta INT NOT NULL,
  reason VARCHAR(255) NOT NULL,
  sale_item_id BIGINT UNSIGNED NULL,
  created_by BIGINT UNSIGNED NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT ck_inventory_movements_product CHECK (
    (item_type = 'used_phone' AND used_phone_id IS NOT NULL AND screen_id IS NULL)
    OR (item_type = 'screen' AND screen_id IS NOT NULL AND used_phone_id IS NULL)
  ),
  KEY ix_inventory_movements_phone (used_phone_id, created_at),
  KEY ix_inventory_movements_screen (screen_id, created_at),
  CONSTRAINT fk_inventory_movements_phone FOREIGN KEY (used_phone_id) REFERENCES used_phones (id),
  CONSTRAINT fk_inventory_movements_screen FOREIGN KEY (screen_id) REFERENCES screens (id),
  CONSTRAINT fk_inventory_movements_sale_item FOREIGN KEY (sale_item_id) REFERENCES sale_items (id) ON DELETE SET NULL,
  CONSTRAINT fk_inventory_movements_user FOREIGN KEY (created_by) REFERENCES users (id)
) ENGINE = InnoDB;

CREATE TABLE technician_commissions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  repair_job_id BIGINT UNSIGNED NOT NULL,
  technician_id BIGINT UNSIGNED NOT NULL,
  gross_profit DECIMAL(12, 2) NOT NULL,
  commission_rate DECIMAL(5, 4) NOT NULL DEFAULT 0.5000,
  commission_amount DECIMAL(12, 2) NOT NULL,
  status ENUM('pending', 'paid', 'cancelled') NOT NULL DEFAULT 'pending',
  paid_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_technician_commissions_job (repair_job_id),
  KEY ix_technician_commissions_technician (technician_id, status),
  CONSTRAINT ck_technician_commissions_profit CHECK (gross_profit >= 0),
  CONSTRAINT ck_technician_commissions_rate CHECK (commission_rate = 0.5000),
  CONSTRAINT ck_technician_commissions_amount CHECK (commission_amount >= 0),
  CONSTRAINT fk_technician_commissions_job FOREIGN KEY (repair_job_id) REFERENCES repair_jobs (id),
  CONSTRAINT fk_technician_commissions_technician FOREIGN KEY (technician_id) REFERENCES technicians (id)
) ENGINE = InnoDB;

INSERT INTO roles (name, description) VALUES
  ('owner', 'Acceso completo del propietario'),
  ('technician', 'Acceso limitado a trabajos asignados');

INSERT INTO permissions (code, description) VALUES
  ('admin.manage', 'Administrar usuarios, roles y configuración'),
  ('customers.manage', 'Administrar clientes'),
  ('orders.manage', 'Administrar órdenes de reparación'),
  ('inventory.manage', 'Administrar inventarios'),
  ('sales.manage', 'Registrar y consultar ventas'),
  ('reports.view', 'Consultar reportes'),
  ('assigned_jobs.view', 'Consultar trabajos propios');

INSERT INTO role_permissions (role_id, permission_id)
SELECT role.id, permission.id
FROM roles AS role
CROSS JOIN permissions AS permission
WHERE role.name = 'owner';

INSERT INTO role_permissions (role_id, permission_id)
SELECT role.id, permission.id
FROM roles AS role
JOIN permissions AS permission ON permission.code = 'assigned_jobs.view'
WHERE role.name = 'technician';

INSERT INTO schema_migrations (version, description)
VALUES ('001', 'Initial schema for workshop, inventory, sales and authentication');
