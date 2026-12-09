CREATE TABLE IF NOT EXISTS campaign_counter (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  total_visits INTEGER NOT NULL DEFAULT 0,
  unique_visitors INTEGER NOT NULL DEFAULT 0
);

INSERT OR IGNORE INTO campaign_counter (id, total_visits, unique_visitors)
VALUES (1, 0, 0);

CREATE TABLE IF NOT EXISTS campaign_visitors (
  ip_hash TEXT PRIMARY KEY,
  first_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
