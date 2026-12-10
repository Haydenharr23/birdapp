// Secret birds: watches wins and losses and hands out secrets (logic/Collection.js SECRETS).
//
//   recordWin(scene, tier)  ← from earnPoints (ui/Points.js), on every paid win
//   recordLoss(scene)       ← from playJumpscare (ui/Jumpscare.js), on every loss
//   unlockSecret(id)        ← the easter eggs call this directly
//
// Rules:
//   • Win a bird's own game 3 times in a row, any level → "Heather and <that
//     bird>" (Nesting → Heather and Canariana, Flocking → Heather and Puffin…,
//     STREAK_BIRDS in logic/Collection.js).
//   • Lose 5 games in a row, any games → Hateful Heather's battle; win it for "SCP: H1128".
//   • Win 5 games in a row playing as a witch (Witchspresso, Hexther…) → Wednesday's
//     witch duel; win it for "La Bruja".
//   • Beat a starring game on Cockatiel or harder 3 times (in total, not in a
//     row) → one of that game's bird's duos you don't have yet (Seed Rush →
//     Herbie and Puffin, Retreat → Maysilee and Wednesday or Maysilee and
//     Herbie…); every 3 more hardest-level wins → the next one.
// Streaks and counts are saved.

import {
  ANGER_TO_UNLOCK, HARD_TIER, HARD_WINS_PER_SECRET, STREAK_BIRDS, STREAK_TO_UNLOCK, grant, isWitchLook, pickSecret, secretById,
} from "../logic/Collection.js";
import { getSettings, setSetting } from "./Settings.js";
import { cheatBird, getWallet, keepForReal, saveWallet } from "./Points.js";
import { fullCollection, secretHasArt } from "./PetArt.js";
import { dailyWon } from "./Daily.js";
import { titleHeatherKey } from "./HomeBirds.js";
import { secretGameWanted, triggerSecretGame } from "./SecretHook.js";

/**
 * The DLC packs' main games (not their secret mini-games): their losses count
 * toward the 5-in-a-row that angers Hateful Heather, and a win resets it
 * (recordPackWin). Kept apart from SCENE_GAMES, which also drives ↻ replay, dev
 * mode and the base games' own secrets.
 */
export const PACK_GAMES = {
  GrandBirdanoScene: "birdano",
  CastleHallScene: "castle", CastleForgeScene: "castle", CastleDragonScene: "castle", CastleGreenhouseScene: "castle",
  CastlePantryScene: "castle", CastleSongScene: "castle", CastleWitchScene: "castle", CastleClimbScene: "castle",
};
/** A DLC game won: the run of losses that angers Hateful Heather starts over. */
export function recordPackWin(scene) {
  if (!PACK_GAMES[scene?.scene?.key] || scene.secretGame) return;
  setSetting("lossStreak", 0);
}

export const SCENE_GAMES = {
  NestBuildingScene: "nest", BubbleBirdPopScene: "bubble", SeedRushScene: "seedrush", RetreatScene: "retreat",
  ColorFlockScene: "colorflock", HouseTourScene: "housetour", BirddokuScene: "birddoku", PreeningScene: "preening",
  FlockingScene: "flocking", CageRoundUpScene: "roundup", BirditaireScene: "birditaire", BirdinationScene: "birdination",
};

// ---------- La Bruja: 5 wins in a row as a witch ----------
export const WITCH_WINS = 5;
/**
 * Was this game played as a witch? (the bird you play as, or your default Heather playing along)
 * Only the game's own single bird counts: not the watcher, and not a shuffled
 * board of every bird you own (Birddoku, Preening, Flocking).
 */
function playedAsWitch(scene) {
  let heather = null;
  try { heather = titleHeatherKey(scene); } catch { /* (no textures: tests) */ }
  const own = scene.__pieceKeys?.[SCENE_GAMES[scene.scene.key]];
  const keys = new Set([...(own?.length === 1 ? own : []), heather]);
  return fullCollection().some((i) => keys.has(i.key) && isWitchLook(i)); // (any bird's witch look: logic/Collection.js)
}

export function recordWin(scene, tier) {
  const game = SCENE_GAMES[scene.scene.key];
  if (!game) return recordPackWin(scene); // (a DLC game: Grand Birdano's earnPoints lands here)
  if (scene.divination || scene.secretGame) return; // (secret mini-games played in a main game's scene don't count)
  dailyWon(scene, game); // today's daily puzzle → a bird egg
  setSetting("lossStreak", 0);
  setSetting("gameWins", { ...(getSettings().gameWins || {}), [game]: (getSettings().gameWins?.[game] || 0) + 1 }); // (the 👥 friends leaderboard)
  // a witch's 5th win in a row: Wednesday comes to duel (ui/SecretGames.js)
  const witchWins = playedAsWitch(scene) ? (getSettings().witchStreak || 0) + 1 : 0;
  setSetting("witchStreak", witchWins >= WITCH_WINS ? 0 : witchWins);
  if (witchWins >= WITCH_WINS && secretGameWanted("wednesday")) scene.time?.delayedCall(1800, () => triggerSecretGame("wednesday", scene));
  // 3 in a row of a bird's own game, any level → Heather and that bird
  if (STREAK_BIRDS[game]) {
    const streaks = { ...(getSettings().winStreaks || {}) };
    streaks[game] = (streaks[game] || 0) + 1;
    setSetting("winStreaks", streaks);
    if (streaks[game] >= STREAK_TO_UNLOCK) unlockSecret(`secret:streak-${game}`);
  }
  // every 3rd Cockatiel-or-harder win of a game → another of its bird's duos
  if (secretById(`secret:hard-${game}`) && Math.round(tier) >= HARD_TIER[game]) {
    const counts = { ...(getSettings().hardWins || {}) };
    counts[game] = (counts[game] || 0) + 1;
    setSetting("hardWins", counts);
    if (counts[game] % HARD_WINS_PER_SECRET === 0) unlockFromPool(`secret:hard-${game}`);
  }
}

/**
 * A loss. Returns true when it's the 5th in a row: the jumpscare then hands
 * over to Hateful Heather's battle (SCP: H1128, ui/SecretGames.js) instead of
 * "Try again".
 */
export function recordLoss(scene) {
  const game = SCENE_GAMES[scene.scene.key] ?? PACK_GAMES[scene.scene.key];
  if (!game || scene.__pointsPaid || scene.secretGame) return false; // (an Endless Retreat past 1,500 m already counted as a win)
  const lost = (getSettings().lossStreak || 0) + 1;
  setSetting("lossStreak", lost >= ANGER_TO_UNLOCK ? 0 : lost);
  setSetting("witchStreak", 0);
  const angered = lost >= ANGER_TO_UNLOCK && secretHasArt("secret:heather-1") && secretGameWanted("heather");
  if (STREAK_BIRDS[game]) setSetting("winStreaks", { ...(getSettings().winStreaks || {}), [game]: 0 });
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
  if (!b || typeof document === "undefined") { showing = false; return; } // no page (tests): skip the banner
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
