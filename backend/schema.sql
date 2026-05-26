CREATE DATABASE IF NOT EXISTS license_admin
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE license_admin;

CREATE TABLE IF NOT EXISTS partners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  partner_code VARCHAR(32) UNIQUE,
  firm_name VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(50),
  support_contacts TEXT,
  address TEXT,
  city VARCHAR(120),
  state VARCHAR(120),
  gstin VARCHAR(32),
  tally_partner_type VARCHAR(120),
  notes TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  partner_id INT NULL,
  name VARCHAR(255) NOT NULL,
  company VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(50),
  notes TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_customers_partner
    FOREIGN KEY (partner_id) REFERENCES partners(id)
    ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS licenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  partner_id INT NULL,
  partner_code VARCHAR(32),
  partner_name VARCHAR(255),
  reference_id VARCHAR(120),
  license_number VARCHAR(120) NOT NULL,
  machine_id VARCHAR(255) NOT NULL,
  tally_license VARCHAR(120) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  license_key LONGTEXT NOT NULL,
  license_json LONGTEXT NOT NULL,
  status VARCHAR(32) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_licenses_tally_license (tally_license),
  CONSTRAINT fk_licenses_customer
    FOREIGN KEY (customer_id) REFERENCES customers(id)
    ON DELETE CASCADE
  ,
  CONSTRAINT fk_licenses_partner
    FOREIGN KEY (partner_id) REFERENCES partners(id)
    ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS activation_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  request_type VARCHAR(32) NOT NULL DEFAULT 'Activation',
  request_flag VARCHAR(255),
  customer_id INT NULL,
  partner_id INT NULL,
  partner_reference VARCHAR(120),
  reference_id VARCHAR(120),
  customer_name VARCHAR(255) NOT NULL,
  company VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(50),
  license_number VARCHAR(120),
  machine_id VARCHAR(255) NOT NULL,
  tally_license VARCHAR(120) NOT NULL,
  start_date DATE,
  end_date DATE,
  source_email VARCHAR(255),
  source_subject VARCHAR(500),
  source_message_id VARCHAR(255),
  raw_request LONGTEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'Pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_activation_requests_status (status),
  INDEX idx_activation_requests_message (source_message_id),
  CONSTRAINT fk_activation_requests_customer
    FOREIGN KEY (customer_id) REFERENCES customers(id)
    ON DELETE SET NULL,
  CONSTRAINT fk_activation_requests_partner
    FOREIGN KEY (partner_id) REFERENCES partners(id)
    ON DELETE SET NULL
);
