DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'fitlife') THEN
    CREATE ROLE fitlife LOGIN PASSWORD 'fitlife';
    RAISE NOTICE 'role fitlife created';
  ELSE
    ALTER ROLE fitlife LOGIN PASSWORD 'fitlife';
    RAISE NOTICE 'role fitlife exists, password reset';
  END IF;
END
$$;