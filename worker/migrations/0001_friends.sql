-- 👥 Friends (worker/src/friends.js). Apply with:
--   npx wrangler d1 migrations apply birdapp-friends --remote
CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,          -- the friend code you share (K7Q2MX)
  key_hash TEXT NOT NULL UNIQUE,      -- SHA-256 of the secret backup code (the login)
  name TEXT NOT NULL,
  avatar TEXT NOT NULL DEFAULT 'heather',
  stats TEXT NOT NULL DEFAULT '{}',   -- JSON: stars, birds, pack, games (logic/Friends.js cleanStats)
  created INTEGER NOT NULL,
  seen INTEGER NOT NULL
);
-- one row per pair: a asked b; accepted = 1 once b says yes
CREATE TABLE IF NOT EXISTS friends (
  a INTEGER NOT NULL,
  b INTEGER NOT NULL,
  accepted INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL,
  PRIMARY KEY (a, b)
);
CREATE INDEX IF NOT EXISTS friends_b ON friends (b);
CREATE TABLE IF NOT EXISTS blocks (
  who INTEGER NOT NULL,
  blocked INTEGER NOT NULL,
  PRIMARY KEY (who, blocked)
);
CREATE TABLE IF NOT EXISTS gifts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  from_id INTEGER NOT NULL,
  to_id INTEGER NOT NULL,
  kind TEXT NOT NULL,                 -- "bird" or "egg"
  item TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 1,
  created INTEGER NOT NULL,
  claimed INTEGER                     -- when it was opened (NULL: waiting)
);
CREATE INDEX IF NOT EXISTS gifts_to ON gifts (to_id, claimed);
CREATE INDEX IF NOT EXISTS gifts_from ON gifts (from_id, created);
-- reported display names, to look over: npx wrangler d1 execute birdapp-friends --remote --command "SELECT * FROM reports"
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  who INTEGER,
  reported INTEGER,
  name TEXT,
  created INTEGER
);
