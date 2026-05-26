ALTER TABLE licenses
  ADD COLUMN partner_id INT NULL AFTER customer_id,
  ADD COLUMN partner_code VARCHAR(32) AFTER partner_id,
  ADD COLUMN partner_name VARCHAR(255) AFTER partner_code;

ALTER TABLE licenses
  ADD CONSTRAINT fk_licenses_partner
    FOREIGN KEY (partner_id) REFERENCES partners(id)
    ON DELETE SET NULL;
