ALTER TABLE activation_requests
  ADD COLUMN request_flag VARCHAR(255) NULL AFTER request_type;
