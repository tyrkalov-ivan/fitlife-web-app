SELECT 'CREATE DATABASE fitlife OWNER fitlife ENCODING ''UTF8'' TEMPLATE template0'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'fitlife')\gexec