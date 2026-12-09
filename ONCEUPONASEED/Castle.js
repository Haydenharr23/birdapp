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
import { CASTLE_SECRETS, CASTLE_SKINS, COMPLETE_SECRET, OLD_CASTLE_EGG_IDS, earnedPackComplete, owedUnlocks, STEPS, castleItem, emptyRecord, fireHit, levelCleared, levelStart, roomWon, withDefaults } from "./PackData.js";

// Each level (Parakeet … Macaw, settings.castleLevel) has its own floors beaten and how far you've reached
// (settings.castleProgress[level]: { reached, cleared }); Parakeet's are the record's own (the game as it always was).
// Everything else (room wins, the storybook, fire hits, finishes) is shared, and so are the skins.
const levelId = () => getSettings().castleLevel || "parakeet";
export const record = () => {
  const base = withDefaults(getSettings().castle);
  const id = levelId();
  if (id === "parakeet") return base;
  const own = getSettings().castleProgress?.[id] ?? {};
  return withDefaults({ ...base, reached: own.reached ?? 1, cleared: own.cleared ?? [] });
};
export const saveRecord = (r) => {
  const rec = withDefaults(r);
  const id = levelId();
  if (id === "parakeet") return setSetting("castle", rec);
  const old = withDefaults(getSettings().castle);
  setSetting("castle", { ...rec, reached: old.reached, cleared: old.cleared }); // (Parakeet's own progress stays as it was)
  setSetting("castleProgress", { ...(getSettings().castleProgress || {}), [id]: { reached: rec.reached, cleared: rec.cleared } });
};

/**
 * Dev mode ("reset castle" in Codes): CastleCrawl from scratch, for testing. The record
 * (floors, the storybook, fire hits, wins) and every pack skin and secret you
 * have are taken away. The pack itself stays unlocked.
 */
export function resetCastleProgress() {
  setSetting("castle", emptyRecord());
  setSetting("castleProgress", {}); // (every level's floors, too)
  const ids = new Set([...CASTLE_SKINS, ...CASTLE_SECRETS].map((i) => i.id));
  const w = getWallet();
  const counts = { ...(w.counts || {}) };
  for (const id of ids) delete counts[id];
  saveWallet({ ...w, birds: w.birds.filter((id) => !ids.has(id)), counts, cheated: (w.cheated || []).filter((id) => !ids.has(id)) });
}

/** On start-up: the pack used to have a Castle Egg (and Swap Egg); any left in the Incubator are cleared. */
export function dropOldCastleEggs() {
  const w = getWallet();
  if (!OLD_CASTLE_EGG_IDS.some((id) => w.eggs?.[id])) return;
  const eggs = { ...w.eggs };
  for (const id of OLD_CASTLE_EGG_IDS) delete eggs[id];
  saveWallet({ ...w, eggs });
}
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
  checkCastleComplete();
}

/** Every other skin and secret in the pack → Ye Olde ThereBirdfore (also checked on start-up, the level picker and the Aviary). */
export function checkCastleComplete() {
  const owed = owedUnlocks(record(), owned()); // (earned before a rule changed: e.g. Level 2 already beaten → Shielded Heather)
  if (owed.length) { grantCastle(owed); return true; } // (grantCastle checks the whole pack again itself)
  const item = castleItem(COMPLETE_SECRET);
  const have = owned();
  if (!item || have.includes(item.id) || !earnedPackComplete(have)) return false;
  unlockSecret(item.id);
  return true;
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
  if (s.tale) return scene.scene.start("CastleTaleScene", { run, tale: s.tale, level: s.level });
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
