-- V3: Indexes for case-insensitive contact search on name, email and phone.
-- lower() is IMMUTABLE in PostgreSQL -- safe for function-based indexes.
CREATE INDEX idx_contacts_name_ci ON contacts (lower(name));
CREATE INDEX idx_contacts_email_ci ON contacts (lower(email));
CREATE INDEX idx_contacts_phone ON contacts (phone);
