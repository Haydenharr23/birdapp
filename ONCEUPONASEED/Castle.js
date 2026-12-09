// CastleCrawl in play: the saved record (settings.castle), the unlocks, and
// moving a run from one step of the tale to the next (PackData.js STEPS).
//
// A run is { step, only }: `step` = an index into STEPS; `only` = just this one
// room (replaying a room's mini-game from the level picker), then back to the picker.

import { getSettings, setSetting } from "../src/game/ui/Settings.js";
import { getWallet, saveWallet } from "../src/game/ui/Points.js";
import { grant } from "../src/game/logic/Collection.js";
import { giveEggs } from "../src/game/logic/Wallet.js";
import { showUnlockBanner, unlockSecret } from "../src/game/ui/Secrets.js";
import { fullCollection } from "../src/game/ui/PetArt.js";
import { triggerSecretGame } from "../src/game/ui/SecretHook.js";
import { CASTLE_EGG, CASTLE_SECRETS, ROOM_REPLAY_EGG_CHANCE, STEPS, castleItem, fireHit, levelCleared, levelStart, roomWon, withDefaults } from "./PackData.js";

export const record = () => withDefaults(getSettings().castle);
export const saveRecord = (r) => setSetting("castle", withDefaults(r));
const owned = () => getWallet().birds;

/** Give these skins / secrets (by slug), each with its banner. */
export function grantCastle(slugs = []) {
  for (const slug of slugs) {
    const item = castleItem(slug);
    if (!item) continue;
    if (CASTLE_SECRETS.includes(item)) { unlockSecret(item.id); continue; }
    const { wallet, isNew } = grant(getWallet(), item.id);
    if (!isNew) continue;
    saveWallet(wallet);
    const url = fullCollection({ all: true }).find((i) => i.id === item.id)?.url;
    showUnlockBanner("🏰 New skin unlocked!", item.name, url);
  }
}

/** Put a Castle Egg in the Incubator, with its banner. */
export function giveCastleEgg() {
  saveWallet(giveEggs(getWallet(), CASTLE_EGG.id));
  showUnlockBanner("🥚 A Castle Egg!", "Hatch it in the Aviary's Incubator");
}

/** Heather was hit by Dragonspresso's fire (10 in all → Lit Dragonspresso). */
export function recordFireHit() {
  const { record: r, unlock } = fireHit(record(), owned());
  saveRecord(r);
  grantCastle(unlock);
}

// ---------- the run ----------

/** Start the tale at a level (1: from the very first page of the book). */
export function startLevel(scene, level) {
  const r = record();
  if (level > 1 || r.introSeen) return goTo(scene, { step: levelStart(level) });
  return goTo(scene, { step: 0 });
}

/** Replay just one room's mini-game (from the level picker). */
export function replayRoom(scene, roomKey, extra = {}) {
  const step = STEPS.findIndex((s) => s.room === roomKey && (!extra.half || s.half === extra.half));
  goTo(scene, { step, only: true });
}

/** Go to a run's current step. */
export function goTo(scene, run) {
  const s = STEPS[run.step];
  if (!s) return scene.scene.start("CastleScene");
  if (s.start) saveRecord({ ...record(), reached: Math.max(record().reached, s.start) });
  if (s.tale) return scene.scene.start("CastleTaleScene", { run, tale: s.tale });
  if (s.hall) return scene.scene.start("CastleHallScene", { run, level: s.hall });
  if (s.room) return scene.scene.start(s.room, { run, level: s.level, half: s.half });
  return scene.scene.start("CastleScene");
}

/**
 * This step is done: apply what it unlocks, then on to the next one.
 * opts.room: a room's mini-game was won ({ game } for Level 4's two games).
 */
export function advance(scene, run, opts = {}) {
  const s = STEPS[run.step] ?? {};
  let r = record();
  const unlock = [];
  if (s.tale === "intro" || s.tale === "cell") r.introSeen = true;
  if (opts.room) {
    const res = roomWon(r, s.level, owned(), { game: opts.game });
    r = res.record; unlock.push(...res.unlock);
  }
  let jungle = false;
  if (s.clear && !run.only) {
    saveRecord(r);
    grantCastle(unlock.splice(0)); // (the friend first, so the floor's unlocks see it)
    const res = levelCleared(record(), s.clear, owned());
    r = res.record; unlock.push(...res.unlock); jungle = res.jungle;
  }
  saveRecord(r);
  grantCastle(unlock);
  // the Castle Egg: one for every floor finished; a replayed room, a ROOM_REPLAY_EGG_CHANCE of one
  if ((s.clear && !run.only) || (run.only && opts.room && Math.random() < ROOM_REPLAY_EGG_CHANCE)) giveCastleEgg();
  if (jungle && triggerSecretGame("jungle", scene)) return; // (Level 4's 5th clear: the prehistoric jungle)
  if (run.only) return scene.scene.start("CastleScene", { replayed: true });
  goTo(scene, { ...run, step: run.step + 1 });
}

/** The tower's choice: abandon the princess → the secret ending (Pilloried Heather), and the tale ends. */
export function abandonPrincess() {
  grantCastle(["pilloried-heather"]);
}

/**
 * Dev mode (ui/Codes.js): a word starts one of CastleCrawl's games straight away,
 * as a one-off (then back to the level picker). Returns true if the word was one.
 */
export const DEV_CASTLE_WORDS = {
  forge: { room: "CastleForgeScene" }, armory: { room: "CastleForgeScene" },
  pantry: { room: "CastlePantryScene" }, kitchen: { room: "CastlePantryScene" },
  greenhouse: { room: "CastleGreenhouseScene" }, garden: { room: "CastleGreenhouseScene" }, sunroom: { room: "CastleGreenhouseScene" },
  climb: { room: "CastleClimbScene", half: 1 }, tower: { room: "CastleClimbScene", half: 1 }, "climb 2": { room: "CastleClimbScene", half: 2 },
  song: { room: "CastleSongScene" }, princess: { room: "CastleSongScene" },
  dragon: { room: "CastleDragonScene" }, dragonspresso: { room: "CastleDragonScene" },
  "witch fight": { room: "CastleWitchScene" }, "final battle": { room: "CastleWitchScene" },
  "hall 1": { hall: 1 }, "hall 2": { hall: 2 }, "hall 3": { hall: 3 }, "hall 4": { hall: 4 }, "hall 5": { hall: 5 },
};
export function devCastle(scene, word) {
  const w = DEV_CASTLE_WORDS[String(word ?? "").trim().toLowerCase().replace(/\s+/g, " ")];
  if (!w || !scene?.scene) return false;
  const step = STEPS.findIndex((s) => (w.hall ? s.hall === w.hall : s.room === w.room && (!w.half || s.half === w.half)));
  if (step < 0) return false;
  goTo(scene, { step, only: true });
  return true;
}

/** Jump to a named tale step (the ending after the secret ending, etc.). */
export const stepOf = (pred) => STEPS.findIndex(pred);
