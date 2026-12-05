// Player settings (board sizes), remembered on this device.

const KEY = "birdgames-settings";

export const PUZZLE_SIZES = [7, 8, 9, 10, 11, 12];

const DEFAULTS = {
  birddokuSize: 7,
  preeningSize: 7,
  backdrop: "rotate", // "rotate", or the index of one fixed backdrop colour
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
