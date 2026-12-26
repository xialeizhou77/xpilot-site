-- This database is dedicated to the public visibility service.
CREATE TABLE IF NOT EXISTS visibility_cache (
  handle TEXT PRIMARY KEY,
  evidence TEXT NOT NULL,
  checked_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS visibility_cache_age ON visibility_cache(checked_at);

CREATE TABLE IF NOT EXISTS visibility_locks (
  handle TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  expires INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS visibility_limits (
  bucket TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS visibility_limits_expiry ON visibility_limits(expires);
