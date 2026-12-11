// 📅 Daily puzzles in play (rules in logic/Daily.js).
//
//   startDaily(scene, game, data)  ← the game page's "Daily puzzle" button
//   dailyWon(scene)                ← recordWin (ui/Secrets.js), on every paid win
//
// While a daily puzzle runs, its settings sit on top of yours and Math.random
// is seeded from the date. Both go back to normal when the game's scene shuts
// down (leaving, or "play again"), so only the one try is the puzzle.

import { DAILY_EGGS, DAILY_SETTINGS, dailyEgg, dailyRandom, dailyRecord, dayKey } from "../logic/Daily.js";
import { eggById } from "../logic/Collection.js";
import { giveEggs } from "../logic/Wallet.js";
import { getSettings, setSetting, setSettingsOverride } from "./Settings.js";
import { getWallet, saveWallet } from "./Points.js";
import { FONT } from "./Common.js";
import { eggTexture } from "./Eggs.js";
import { showUnlockBanner } from "./Secrets.js";

const realRandom = Math.random;
let active = null; // { game, day }

export const todaysDaily = () => dailyRecord(getSettings().daily);
export const dailyTried = (game) => todaysDaily().tried.includes(game);
export const dailyWonToday = (game) => todaysDaily().won.includes(game);
export const isDailyActive = (game) => !!active && active.game === game;

/** The egg a game's daily puzzle gives, for the button: its name, or "a random bird egg". */
export const dailyPrize = (game) => (DAILY_EGGS[game] === "random" ? "a random bird egg" : `the ${eggById(DAILY_EGGS[game]).name}`);

export function startDaily(scene, game, sceneKey, data = {}) {
  if (dailyTried(game)) return false;
  const rec = todaysDaily();
  // The first try is the only try, but it only counts once it's over (you leave, play again, or win):
  // if the game reloads or the phone closes the app part-way, the puzzle is still there to finish.
  active = { game, day: rec.day };
  setSettingsOverride(DAILY_SETTINGS[game]);
  Math.random = dailyRandom(game, rec.day);
  const target = scene.scene.get(sceneKey);
  target.events.once("shutdown", () => { markTried(game, rec.day); endDaily(); });
  // (seeded again as the scene starts, so the board is dealt the same however the last frame went)
  target.events.once("start", () => { Math.random = dailyRandom(game, rec.day); });
  target.events.once("create", () => {
    target.add.text(6, 838, "📅 Daily puzzle", {
      fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f6ecd2cc", padding: { x: 5, y: 2 },
    }).setOrigin(0, 1).setDepth(10000);
  });
  scene.scene.start(sceneKey, { ...data, ...(game === "nest" && { difficulty: DAILY_SETTINGS.nest.nestLevel }), daily: true });
  return true;
}

function markTried(game, day) {
  const now = todaysDaily();
  if (now.day === day && !now.tried.includes(game)) setSetting("daily", { ...now, tried: [...now.tried, game] });
}

function endDaily() {
  active = null;
  setSettingsOverride(null);
  Math.random = realRandom;
}

/** A win: if it's today's daily puzzle for this game, the egg goes to the Incubator. */
export function dailyWon(scene, game) {
  if (!active || active.game !== game || active.day !== dayKey()) return null;
  active = null;
  const id = dailyEgg(game, realRandom);
  saveWallet(giveEggs(getWallet(), id));
  const rec = todaysDaily();
  setSetting("daily", { ...rec, tried: rec.tried.includes(game) ? rec.tried : [...rec.tried, game], won: [...rec.won, game] });
  const egg = eggById(id);
  let url = null;
  try { url = scene.textures.get(eggTexture(scene, egg)).getSourceImage().toDataURL(); } catch { /* no picture, just the words */ }
  showUnlockBanner("📅 Daily puzzle solved!", `${egg.name} → Incubator`, url);
  return id;
}
