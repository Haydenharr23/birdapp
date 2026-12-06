// Player settings (board sizes), remembered on this device.

const KEY = "birdgames-settings";

export const PUZZLE_SIZES = [7, 8, 9, 10, 11, 12];

const DEFAULTS = {
  birddokuSize: 7,
  preeningSize: 7,
  roundupLevel: "parakeet", // Cage Round Up bird level
  seedRushLevel: 1, // Seed Rush level (1–3)
  bubbleLevel: 1, // Bubble Bird Pop level (1–3)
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

export function getSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return { ...DEFAULTS }; // storage unavailable (private mode etc.)
  }
}

export function setSetting(key, value) {
  const settings = getSettings();
  settings[key] = value;
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* storage unavailable — the setting still applies until the app closes */
  }
  return settings;
}
