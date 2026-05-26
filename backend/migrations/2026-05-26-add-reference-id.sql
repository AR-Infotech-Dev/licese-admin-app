ALTER TABLE activation_requests
  ADD COLUMN reference_id VARCHAR(120) NULL AFTER partner_reference;

ALTER TABLE licenses
  ADD COLUMN reference_id VARCHAR(120) NULL AFTER partner_name;
