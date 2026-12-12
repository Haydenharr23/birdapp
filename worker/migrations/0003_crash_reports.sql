-- 🧯 Crash reports from the game (worker/src/crash.js), kept 30 days
CREATE TABLE IF NOT EXISTS crash_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,      -- when it arrived (ms)
  kind TEXT NOT NULL,       -- reload (the page died while open) / error / rejection
  message TEXT,
  scene TEXT,               -- the screen it happened on
  ua TEXT,                  -- the browser
  data TEXT                 -- the rest (JSON): screens before it, memory, device, stack
);
CREATE INDEX IF NOT EXISTS crash_reports_at ON crash_reports (at);
