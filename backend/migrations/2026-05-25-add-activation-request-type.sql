ALTER TABLE activation_requests
  ADD COLUMN request_type VARCHAR(32) NOT NULL DEFAULT 'Activation' AFTER id;
