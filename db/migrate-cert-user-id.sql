-- One-off migration for databases created before the NCERT schema added
-- certificates.user_id. Safe to skip on a fresh database created from
-- db/schema.sql, which already includes the column.
ALTER TABLE certificates ADD COLUMN user_id TEXT;
