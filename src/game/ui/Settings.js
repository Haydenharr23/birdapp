// Player settings (board sizes), remembered on this device.

const KEY = "birdgames-settings";

export const PUZZLE_SIZES = [7, 8, 9, 10, 11, 12];

const DEFAULTS = {
  birddokuSize: 7,
  preeningSize: 7,
  nestLevel: "parakeet", // Nest Building bird level
  shuffleCommons: false, // Birddoku / Preening / Flocking shuffles include your common (drawn) birds
  shufflePicksOnly: false, // …and only use the birds in boardPicks (picked in the Aviary)
  boardPicks: [], // up to MAX_BOARD_PICKS bird ids
  roundupLevel: "parakeet", // Cage Round Up bird level
  seedRushLevel: 1, // Seed Rush level (1–4: Parakeet … Macaw)
  bubbleLevel: 1, // Bubble Bird Pop level (1–4: Parakeet … Macaw)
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
  backdrop: "rotate", // "rotate", or the index of one fixed backdrop colour
  sfx: true, // sound effects (screech, hiss, scream)
  music: true, // background music
};

function stored() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return { ...DEFAULTS }; // storage unavailable (private mode etc.)
  }
}

// Settings a daily puzzle plays with, on top of your own until it ends (never saved)
let override = null;
export function setSettingsOverride(values) { override = values; }

export function getSettings() {
  return override ? { ...stored(), ...override } : stored();
}

export function setSetting(key, value) {
  const settings = stored();
  settings[key] = value;
  const json = JSON.stringify(settings);
  try {
    localStorage.setItem(KEY, json);
  } catch {
    /* storage unavailable — the setting still applies until the app closes */
  }
  for (const fn of savedListeners) fn(json);
  return settings;
}

// ---------- the whole save (for backups: ui/SaveBackup.js) ----------
export const SAVE_KEY = KEY;
const savedListeners = new Set();
/** Run fn(json) after every save (the iPhone app keeps a copy; see ui/SaveBackup.js). */
export function onSettingsSaved(fn) { savedListeners.add(fn); }
/** Everything saved on this device, as JSON text (or null if nothing is). */
export function rawSave() {
  try { return localStorage.getItem(KEY); } catch { return null; }
}
/** Replace everything saved with this JSON text. */
export function writeRawSave(json) {
  localStorage.setItem(KEY, json);
  for (const fn of savedListeners) fn(json);
}
