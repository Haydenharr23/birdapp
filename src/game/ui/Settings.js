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
  winStreaks: {}, // wins in a row per starring game (ui/Secrets.js)
  lossStreak: 0, // games lost in a row
  aviaryTab: "all", // the Aviary tab last open
  pieces: {}, // game → collection id (or "shuffle") of the bird you play as (ui/Pieces.js)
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
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* storage unavailable — the setting still applies until the app closes */
  }
  return settings;
}
