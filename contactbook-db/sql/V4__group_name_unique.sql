-- V4: Add unique constraint on group name to enforce uniqueness at the database level
ALTER TABLE contact_groups ADD CONSTRAINT uq_contact_groups_name UNIQUE (name);
