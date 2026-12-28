ALTER TABLE users ADD COLUMN IF NOT EXISTS membership_plan  TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS membership_price INTEGER;
UPDATE users SET membership_plan = 'unlimited', membership_price = 69,
       membership_until = COALESCE(membership_until, (SELECT value->>'until' FROM app_settings WHERE key='membership')::date)
WHERE email = 'alexey@fitlife.com' AND membership_plan IS NULL;