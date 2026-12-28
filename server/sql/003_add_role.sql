ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'client'
  CHECK (role IN ('client', 'trainer'));

UPDATE users SET role = 'client' WHERE role IS NULL;