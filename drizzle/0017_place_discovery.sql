-- Shared, bounded preview usage: these tables never contain traveler information.
CREATE TABLE pep_place_quota (
  day TEXT PRIMARY KEY NOT NULL,
  requests INTEGER NOT NULL CHECK (requests >= 0)
);
CREATE TABLE pep_place_cache (
  query_key TEXT PRIMARY KEY NOT NULL,
  fetched_at INTEGER NOT NULL,
  results TEXT NOT NULL
);
