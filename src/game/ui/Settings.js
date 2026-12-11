// Player settings (board sizes), remembered on this device.

const KEY = "birdgames-settings";

export const PUZZLE_SIZES = [7, 8, 9, 10, 11, 12];
/** Birddoku goes from 6×6 to 10×10, no bigger or smaller. */
export const BIRDDOKU_SIZES = [6, 7, 8, 9, 10];

const DEFAULTS = {
  birddokuSize: 7,
  preeningSize: 7,
  nestLevel: "parakeet", // Nest Building bird level
  shuffleCommons: false, // Birddoku / Preening / Flocking shuffles include your common (drawn) birds
  shufflePicksOnly: false, // …and only use the birds in boardPicks (picked in the Aviary)
  boardPicks: [], // up to MAX_BOARD_PICKS bird ids
  roundupLevel: "parakeet", // Cage Round Up bird level
  castleLevel: "parakeet", // CastleCrawl's level (ONCEUPONASEED/PackData.js CASTLE_LEVELS): Canary is the easiest
  seedRushLevel: 1, // Seed Rush level (1–4: Canary … Cockatoo)
  bubbleLevel: 1, // Bubble Bird Pop level (1–4: Canary … Cockatoo)
  retreatMode: "story", // Retreat: "story" or "endless"
  retreatBest: 0, // Retreat: best Endless distance (m)
  flockingBest: 0, // Flocking: best streak of perfect rounds
  colorFlockBest: 0, // Color Flock: best wave survived
  houseTourBest: 0, // House Tour: best score
  birdinationBest: 0, // Birdination: best score
  birditaireDraw: 1, // Klondike draw mode (1 or 3)
  // Easy / Normal / Hard (see logic/Difficulty.js)
  retreatLevel: "normal",
  flockingLevel: "normal",
  colorFlockLevel: "normal",
  houseTourLevel: "normal",
  birdinationLevel: "normal",
  winStreaks: {}, // wins in a row per bird's game (ui/Secrets.js)
  gameWins: {}, // wins in total per game (ui/Secrets.js), for the 👥 friends leaderboard
  account: null, // 👥 Friends: { key, code, name, avatar, waiting } (ui/Friends.js)
  hardWins: {}, // hardest-level wins in total per game (ui/Secrets.js)
  lossStreak: 0, // games lost in a row
  witchStreak: 0, // games won in a row playing as a witch (La Bruja, ui/Secrets.js)
  aviaryTab: "all", // the Aviary tab last open
  pieces: {}, // game → collection id (or "shuffle") of the bird you play as (ui/Pieces.js)
  cageBirds: [], // the Aviary's 🪺 cage: ids of the birds you put in it (empty = every bird you own)
  homeBirds: {}, // pet bird kind → the picture floating on the home screen (ui/HomeBirds.js)
  skinIds: 0, // which renamed-skin steps have been applied (ui/Points.js migrateSkinIds)
  wallet: null, // collective points + collected birds (see ui/Points.js)
  homeTab: "nest", // the game tab last opened on the home screen
  backdrop: "rotate", // "rotate", or the index of one fixed backdrop colour (ui/Backdrop.js)
  // (backdropOrder: which order those indexes are in, ui/Backdrop.js migrateBackdropIndex. No default on purpose:
  //  a save without one is from the first order.)
  sfx: true, // sound effects (screech, hiss, scream)
  music: true, // background music
};

// The save lives in memory (`cache`) and is written through to the browser's
// storage on every change. Memory is what the game reads, so a device whose
// storage is blocked, full or flaky (private browsing, some in-app browsers,
// old iPhones) still keeps everything for the whole session instead of losing
// each change the moment it's made.
let cache = null;
let storageWorks = true; // false once a write didn't stick: from then on memory is the only copy
let lastJson; // what the browser's storage held when we last read or wrote it
function readStorage() {
  try {
    const json = localStorage.getItem(KEY);
    lastJson = json;
    const parsed = json ? JSON.parse(json) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {}; // storage unavailable, or a damaged save
  }
}
function writeStorage(json) {
  try {
    localStorage.setItem(KEY, json);
    lastJson = localStorage.getItem(KEY);
    storageWorks = lastJson === json; // (some browsers accept the write and keep nothing)
  } catch {
    storageWorks = false; // storage unavailable or full: memory still has it
  }
  return storageWorks;
}
/** Changed by someone else (another tab, a reset)? Then read it again; otherwise memory is up to date. */
function changedElsewhere() {
  if (!storageWorks) return false;
  try { return localStorage.getItem(KEY) !== lastJson; } catch { return false; }
}
function stored() {
  if (!cache || changedElsewhere()) cache = readStorage();
  return { ...DEFAULTS, ...cache };
}

// Settings a daily puzzle plays with, on top of your own until it ends (never saved)
let override = null;
export function setSettingsOverride(values) { override = values; }

export function getSettings() {
  return override ? { ...stored(), ...override } : stored();
}

export function setSetting(key, value) {
  if (!cache || changedElsewhere()) cache = readStorage();
  cache = { ...cache, [key]: value };
  const json = JSON.stringify(cache);
  writeStorage(json);
  for (const fn of savedListeners) fn(json); // (the iPhone app also keeps its own copy: ui/SaveBackup.js)
  return stored();
}

// ---------- the whole save (for backups: ui/SaveBackup.js) ----------
export const SAVE_KEY = KEY;
const savedListeners = new Set();
/** Run fn(json) after every save (the iPhone app keeps a copy; see ui/SaveBackup.js). */
export function onSettingsSaved(fn) { savedListeners.add(fn); }
/** Everything saved on this device, as JSON text (or null if nothing is). */
export function rawSave() {
  if (!cache || changedElsewhere()) cache = readStorage();
  return Object.keys(cache).length ? JSON.stringify(cache) : null; // (null: nothing saved yet)
}
/** Replace everything saved with this JSON text. Returns true if the browser's storage kept it too. */
export function writeRawSave(json) {
  try { const parsed = JSON.parse(json); cache = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {}; } catch { /* not a save: keep the old one */ return false; }
  const kept = writeStorage(json);
  for (const fn of savedListeners) fn(json);
  return kept;
}
