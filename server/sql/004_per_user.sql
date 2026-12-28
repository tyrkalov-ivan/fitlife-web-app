ALTER TABLE users    ADD COLUMN IF NOT EXISTS membership_until DATE;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS user_email TEXT;
ALTER TABLE history  ADD COLUMN IF NOT EXISTS user_email TEXT;
ALTER TABLE history  ADD COLUMN IF NOT EXISTS booking_id TEXT;
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_email);
CREATE INDEX IF NOT EXISTS idx_history_user  ON history(user_email);
UPDATE bookings SET user_email = 'alexey@fitlife.com' WHERE user_email IS NULL;
UPDATE history  SET user_email = 'alexey@fitlife.com' WHERE user_email IS NULL;