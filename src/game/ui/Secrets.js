// Secret birds: watches wins and losses and hands out secrets (logic/Collection.js SECRETS).
//
//   recordWin(scene, tier)  ← from earnPoints (ui/Points.js), on every paid win
//   recordLoss(scene)       ← from playJumpscare (ui/Jumpscare.js), on every loss
//   unlockSecret(id)        ← the easter eggs call this directly
//
// Rules:
//   • Win the same starring game 3 times in a row → a "Heather and <bird>"
//     you don't have yet (any of them: they're one pool, see secretPool).
//   • Lose 5 games in a row, any games → Hateful Heather's battle; win it for "SCP: H1128".
//   • Win 5 games in a row playing as a witch (Witchspresso, Hexther…) → Wednesday's
//     witch duel; win it for "La Bruja".
//   • Beat a starring game's hardest level the first time you play that level
//     in a sitting → a secret of that game's bird (e.g. Seed Rush → Herbie
//     and Puffin or Herbie and Maysilee). Losing it, playing a different level of
//     that game, reloading, or leaving the app for 15 minutes starts it over.
// Streaks are saved; the "first try" memory deliberately isn't.

import {
  ANGER_TO_UNLOCK, GAME_BIRDS, HARD_TIER, STREAK_TO_UNLOCK, grant, pickSecret, secretById,
} from "../logic/Collection.js";
import { tierOf } from "../logic/Difficulty.js";
import { getSettings, setSetting } from "./Settings.js";
import { cheatBird, getWallet, keepForReal, saveWallet } from "./Points.js";
import { fullCollection, secretHasArt } from "./PetArt.js";
import { dailyWon } from "./Daily.js";
import { titleHeatherKey } from "./HomeBirds.js";
import { triggerSecretGame } from "./SecretHook.js";

export const SCENE_GAMES = {
  NestBuildingScene: "nest", BubbleBirdPopScene: "bubble", SeedRushScene: "seedrush", RetreatScene: "retreat",
  ColorFlockScene: "colorflock", HouseTourScene: "housetour", BirddokuScene: "birddoku", PreeningScene: "preening",
  FlockingScene: "flocking", CageRoundUpScene: "roundup", BirditaireScene: "birditaire", BirdinationScene: "birdination",
};

/** The level (as an earnPoints tier) a starring game's scene is on right now. */
function levelOf(scene, game) {
  switch (game) {
    case "nest": return ["parakeet", "conure", "cockatiel", "macaw"].indexOf(scene.state?.difficulty?.id) + 1;
    case "bubble": case "seedrush": return scene.levelNo;
    default: return tierOf(scene.level);
  }
}

// ---------- first try, this sitting ----------
const AWAY_RESET_MS = 15 * 60 * 1000;
let firstTry = {}; // game → { level, failed }
let hiddenAt = null;
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hiddenAt = Date.now();
    else { if (hiddenAt && Date.now() - hiddenAt > AWAY_RESET_MS) firstTry = {}; hiddenAt = null; }
  });
}

// ---------- La Bruja: 5 wins in a row as a witch ----------
export const WITCH_WINS = 5;
const WITCHY = /witch|hex|bruja/i; // Witchspresso, Witcherbie, Witchsilee, Hexther…
/** Was this game played as a witch? (the bird you play as, or your default Heather playing along) */
function playedAsWitch(scene) {
  let heather = null;
  try { heather = titleHeatherKey(scene); } catch { /* (no textures: tests) */ }
  const keys = new Set([...Object.values(scene.__pieceKeys || {}).flat(), heather]);
  return fullCollection().some((i) => keys.has(i.key) && WITCHY.test(i.name));
}

export function recordWin(scene, tier) {
  const game = SCENE_GAMES[scene.scene.key];
  if (!game || scene.divination || scene.secretGame) return; // (secret mini-games played in a main game's scene don't count)
  dailyWon(scene, game); // today's daily puzzle → a bird egg
  setSetting("lossStreak", 0);
  // a witch's 5th win in a row: Wednesday comes to duel (ui/SecretGames.js)
  const witchWins = playedAsWitch(scene) ? (getSettings().witchStreak || 0) + 1 : 0;
  setSetting("witchStreak", witchWins >= WITCH_WINS ? 0 : witchWins);
  if (witchWins >= WITCH_WINS) scene.time?.delayedCall(1800, () => triggerSecretGame("wednesday", scene));
  if (!GAME_BIRDS[game]) return;
  // 3 in a row
  const streaks = { ...(getSettings().winStreaks || {}) };
  streaks[game] = (streaks[game] || 0) + 1;
  setSetting("winStreaks", streaks);
  if (streaks[game] >= STREAK_TO_UNLOCK) unlockFromPool(`secret:streak-${game}`);
  // hardest level, first try
  const level = Math.round(tier);
  const prev = firstTry[game];
  const clean = !(prev && prev.level === level && prev.failed);
  if (level >= HARD_TIER[game] && clean) unlockFromPool(`secret:hard-${game}`);
  firstTry[game] = { level, failed: !clean };
}

/**
 * A loss. Returns true when it's the 5th in a row: the jumpscare then hands
 * over to Hateful Heather's battle (SCP: H1128, ui/SecretGames.js) instead of
 * "Try again".
 */
export function recordLoss(scene) {
  const game = SCENE_GAMES[scene.scene.key];
  if (!game || scene.__pointsPaid || scene.secretGame) return false; // (an Endless Retreat past 1,500 m already counted as a win)
  const lost = (getSettings().lossStreak || 0) + 1;
  setSetting("lossStreak", lost >= ANGER_TO_UNLOCK ? 0 : lost);
  setSetting("witchStreak", 0);
  const angered = lost >= ANGER_TO_UNLOCK && secretHasArt("secret:heather-1");
  if (GAME_BIRDS[game]) {
    setSetting("winStreaks", { ...(getSettings().winStreaks || {}), [game]: 0 });
    firstTry[game] = { level: levelOf(scene, game), failed: true };
  }
  return angered;
}

/**
 * A pool's trigger was earned (logic/Collection.js secretPool): give a random
 * secret of that type you don't have yet. A dev-cheated one counts as not had.
 * cheat: true = dev mode's "secret" (cheated, gone on reload).
 */
export function unlockFromPool(id, { cheat = false } = {}) {
  const w = getWallet();
  const real = w.birds.filter((b) => !(w.cheated || []).includes(b));
  const pick = pickSecret(id, cheat ? w.birds : real, secretHasArt);
  if (!pick) return null;
  if (!cheat) return unlockSecret(pick);
  if (!cheatBird(pick)) return null;
  const item = fullCollection().find((i) => i.id === pick);
  showUnlockBanner("🛠 Secret bird (dev)", item?.name ?? pick, item?.url);
  return item;
}

/**
 * Give a secret (once) and show the banner (banner: false = the caller shows
 * its own pop-up). Returns the secret's collection item if it was new, else null.
 */
export function unlockSecret(id, { banner = true } = {}) {
  const secret = secretById(id);
  if (!secret || !secretHasArt(id)) return null; // (no picture yet → not in the game yet)
  const before = getWallet();
  if (before.cheated?.includes(id)) { saveWallet(keepForReal(before, id)); return null; } // dev-cheated → now earned for real
  const { wallet, isNew } = grant(before, id);
  if (!isNew) return null;
  saveWallet(wallet);
  const item = fullCollection().find((i) => i.id === id) ?? { ...secret, tier: "secret" };
  if (banner) showUnlockBanner(`✨ Secret bird unlocked!`, secret.name, item.url);
  return item;
}

// ---------- the banner (HTML, so it shows above the jumpscare too) ----------
const queue = [];
let showing = false;
export function showUnlockBanner(title, name, url) {
  queue.push({ title, name, url });
  if (!showing) nextBanner();
}
function nextBanner() {
  const b = queue.shift();
  if (!b) { showing = false; return; }
  showing = true;
  const el = document.createElement("div");
  el.style.cssText = "position:fixed;left:50%;top:max(16px,env(safe-area-inset-top));transform:translate(-50%,-140%);z-index:100000;"
    + "display:flex;align-items:center;gap:12px;padding:10px 18px 10px 10px;border-radius:18px;border:3px solid #1d1a14;"
    + "background:linear-gradient(135deg,#f6e6ff,#c88ae8);color:#1d1a14;font:700 16px system-ui,sans-serif;"
    + "box-shadow:0 8px 24px rgba(0,0,0,.35);transition:transform .45s cubic-bezier(.2,1.4,.4,1);pointer-events:none;max-width:90vw";
  const pic = b.url ? `<img src="${b.url}" style="width:56px;height:56px;object-fit:contain">` : `<div style="font-size:40px;width:56px;text-align:center">✨</div>`;
  el.innerHTML = `${pic}<div><div style="font-size:13px;opacity:.75">${b.title}</div><div style="font-size:19px">${b.name}</div></div>`;
  document.body.appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => (el.style.transform = "translate(-50%,0)")));
  setTimeout(() => { el.style.transform = "translate(-50%,-140%)"; }, 3400);
  setTimeout(() => { el.remove(); nextBanner(); }, 3900);
}
