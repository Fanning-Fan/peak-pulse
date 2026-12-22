CREATE TABLE IF NOT EXISTS user_profiles (
  handle TEXT PRIMARY KEY,
  pin_hash TEXT NOT NULL,
  state JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
