BEGIN;
DROP TABLE IF EXISTS comments, bookings, clients, class_days, extra_classes,
cancellations, history, reviews, users, classes, trainers, app_settings CASCADE;
CREATE TABLE trainers (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL UNIQUE,
  rating        NUMERIC(2,1) NOT NULL CHECK (rating BETWEEN 0 AND 5),
  reviews_count INTEGER NOT NULL DEFAULT 0 CHECK (reviews_count >= 0),
  experience    SMALLINT NOT NULL CHECK (experience >= 0),
  sport         TEXT NOT NULL,
  description   TEXT NOT NULL
);
CREATE TABLE classes (
  id         TEXT PRIMARY KEY,
  title      TEXT NOT NULL,
  type       TEXT NOT NULL,
  start_time TEXT NOT NULL CHECK (start_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  trainer_id INTEGER NOT NULL REFERENCES trainers(id) ON DELETE RESTRICT,
  hall       TEXT NOT NULL,
  capacity   SMALLINT NOT NULL CHECK (capacity BETWEEN 1 AND 50),
  booked     SMALLINT NOT NULL DEFAULT 0 CHECK (booked >= 0),
  CONSTRAINT capacity_not_exceeded CHECK (booked <= capacity)
);
CREATE INDEX idx_classes_trainer ON classes(trainer_id);
CREATE INDEX idx_classes_type    ON classes(type);
CREATE TABLE class_days (
  class_id  TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  day       TEXT NOT NULL CHECK (day IN ('Пн','Вт','Ср','Чт','Пт','Сб','Вс')),
  day_order SMALLINT NOT NULL CHECK (day_order BETWEEN 1 AND 7),
  PRIMARY KEY (class_id, day)
);
CREATE INDEX idx_class_days_day ON class_days(day, day_order);
CREATE TABLE extra_classes (
  item_key   TEXT PRIMARY KEY,
  day        TEXT NOT NULL CHECK (day IN ('Пн','Вт','Ср','Чт','Пт','Сб','Вс')),
  start_time TEXT NOT NULL,
  title      TEXT NOT NULL,
  hall       TEXT NOT NULL,
  capacity   SMALLINT NOT NULL CHECK (capacity BETWEEN 1 AND 50),
  booked     SMALLINT NOT NULL DEFAULT 0 CHECK (booked >= 0 AND booked <= capacity),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_extra_day ON extra_classes(day);
CREATE TABLE cancellations (
  item_key     TEXT PRIMARY KEY,
  cancelled_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE clients (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  class_id   TEXT REFERENCES classes(id) ON DELETE SET NULL,
  visit_date DATE NOT NULL,
  visit_time TEXT NOT NULL
);
CREATE INDEX idx_clients_date ON clients(visit_date);
CREATE INDEX idx_clients_name ON clients(lower(name));
CREATE TABLE users (
  id               SERIAL PRIMARY KEY,
  email            TEXT NOT NULL UNIQUE,
  name             TEXT NOT NULL,
  password_hash    TEXT NOT NULL,
  role             TEXT NOT NULL DEFAULT 'client' CHECK (role IN ('client','trainer')),
  membership_until DATE
);
CREATE TABLE bookings (
  id         TEXT PRIMARY KEY,
  class_id   TEXT REFERENCES classes(id) ON DELETE SET NULL,
  title      TEXT NOT NULL,
  trainer    TEXT NOT NULL,
  hall       TEXT NOT NULL,
  day        TEXT NOT NULL,
  start_time TEXT NOT NULL,
  user_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_bookings_class ON bookings(class_id);
CREATE INDEX idx_bookings_user  ON bookings(user_email);
CREATE TABLE comments (
  id          SERIAL PRIMARY KEY,
  client_name TEXT NOT NULL,
  body        TEXT NOT NULL CHECK (length(btrim(body)) >= 10),
  created_on  DATE NOT NULL DEFAULT CURRENT_DATE
);
CREATE INDEX idx_comments_name ON comments(lower(client_name));
CREATE TABLE history (
  id           SERIAL PRIMARY KEY,
  title        TEXT NOT NULL,
  trainer      TEXT NOT NULL,
  workout_date DATE NOT NULL,
  status       TEXT NOT NULL CHECK (status IN ('ok','bad')),
  user_email   TEXT,
  booking_id   TEXT
);
CREATE INDEX idx_history_user ON history(user_email);
CREATE TABLE reviews (
  id     SERIAL PRIMARY KEY,
  author TEXT NOT NULL,
  body   TEXT NOT NULL
);
CREATE TABLE app_settings (
  key   TEXT PRIMARY KEY,
  value JSONB NOT NULL
);
COMMIT;