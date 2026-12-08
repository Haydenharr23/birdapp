-- ☁️ Cloud save (friend code + 4-digit PIN) and 💛 VBP name colours (worker/src/friends.js)
ALTER TABLE players ADD COLUMN save TEXT;               -- the game's save (JSON text, without the account key)
ALTER TABLE players ADD COLUMN save_at INTEGER;
ALTER TABLE players ADD COLUMN pin_hash TEXT;           -- SHA-256 of the PIN (with the friend code)
ALTER TABLE players ADD COLUMN pin_fails INTEGER NOT NULL DEFAULT 0;
ALTER TABLE players ADD COLUMN pin_locked INTEGER NOT NULL DEFAULT 0;  -- no loading until this time (too many wrong PINs)
ALTER TABLE players ADD COLUMN color TEXT;              -- a supporter's name colour (#rrggbb)
-- more devices signed in to one account (a cloud save loaded on a new phone gets its own key)
CREATE TABLE IF NOT EXISTS keys (
  key_hash TEXT PRIMARY KEY,
  player_id INTEGER NOT NULL,
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS keys_player ON keys (player_id);
