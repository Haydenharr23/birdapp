// A Tear Through Timelines in play: the saved record (settings.timelines), the
// unlocks, and moving a run from one step to the next (PackData.js worldSteps /
// FINALE_STEPS).
//
// A run is { world, step, only }: world = 1–10, or "finale"; step = an index
// into that timeline's steps; only = just this one mini-game (a replay from the
// hall), then back to the hall.

import { getSettings, setSetting } from "../src/game/ui/Settings.js";
import { getWallet, saveWallet } from "../src/game/ui/Points.js";
import { showUnlockBanner, unlockSecret } from "../src/game/ui/Secrets.js";
import { grant } from "../src/game/logic/Collection.js";
import { giveEggs } from "../src/game/logic/Wallet.js";
import { fullCollection } from "../src/game/ui/PetArt.js";
import { FINALE_GAMES, FINALE_STEPS, MULTIVERSAL_EGG, OLD_FRIEND_IDS, START_GAMES, START_STEPS, TIMELINE_SECRETS, TIMELINE_PET_SKINS, nextFlockPrize, startDone, startFinished, emptyRecord, finaleFinished, gamesOf, owedUnlocks, timelineItem, withDefaults, worldFinished, worldInfo, worldSteps } from "./PackData.js";

export const record = () => withDefaults(getSettings().timelines);
export const saveRecord = (r) => setSetting("timelines", withDefaults(r));

const owned = () => getWallet().birds;

/** Give these skins (by slug), each with its banner: a secret, or one of the pack's skins (a friend). */
export function grantTimelines(slugs = []) {
  for (const slug of slugs) {
    const item = timelineItem(slug);
    if (!item) continue;
    if (TIMELINE_SECRETS.includes(item)) { unlockSecret(item.id); continue; }
    const { wallet, isNew } = grant(getWallet(), item.id);
    if (!isNew) continue;
    saveWallet(wallet);
    const url = fullCollection({ all: true }).find((i) => i.id === item.id)?.url;
    showUnlockBanner(item.friend ? "🌀 A friend came home!" : "🌀 New skin unlocked!", item.name, url);
  }
}

/** Is this run a replay (a level you've already beaten: from its pedestal, the whole story again, or the finale after the end)? */
export function isReplay(run) {
  if (!run) return false;
  if (run.only || run.again) return true;
  const r = record();
  if (run.world === "finale") return !!r.finale;
  if (run.world === "start") return startDone(r);
  return r.done.includes(run.world);
}

/**
 * A mini-game or boss was won. On a replay: a 50% chance of a Multiversal Egg, and replaying BIRDS, FLOCKSEMBLE
 * gives the Entity the first time, then a friend each time. Returns what was given: { egg, prize }.
 */
export function replayWon(run, def, roll = Math.random()) {
  if (!isReplay(run)) return { egg: false, prize: null };
  const egg = roll < MULTIVERSAL_EGG.drop; // (a 50% chance each replay win)
  if (egg) saveWallet(giveEggs(getWallet(), MULTIVERSAL_EGG.id, 1));
  const prize = def?.engine === "flock" ? nextFlockPrize(owned()) : null;
  if (prize) grantTimelines([prize]);
  return { egg, prize };
}

/** On start-up and in the hall: anything the record has earned that the wallet doesn't have. */
export function checkTimelinesOwed() {
  // (a friend that was a secret once, e.g. brought back by a cloud save: it's the friend's legendary skin now)
  const w = getWallet();
  if (w.birds.some((id) => OLD_FRIEND_IDS[id])) saveWallet({ ...w, birds: [...new Set(w.birds.map((id) => OLD_FRIEND_IDS[id] ?? id))] });
  const owed = owedUnlocks(record(), owned());
  if (owed.length) grantTimelines(owed);
}

/** "reset timelines" in Codes: the story from scratch (dev mode also takes its skins away). The pack stays unlocked. */
export function resetTimelines({ keepSkins = false } = {}) {
  setSetting("timelines", { ...emptyRecord(), recapSeen: record().recapSeen }); // (the recap stays skippable once read)
  if (keepSkins) return;
  const ids = new Set([...TIMELINE_SECRETS, ...TIMELINE_PET_SKINS].map((s) => s.id));
  const w = getWallet();
  saveWallet({ ...w, birds: w.birds.filter((id) => !ids.has(id)), cheated: (w.cheated || []).filter((id) => !ids.has(id)) });
}

/** The steps of a run's timeline. */
export const stepsOf = (world) => (world === "finale" ? FINALE_STEPS : world === "start" ? START_STEPS : worldSteps(world));

/** The mini-game a step plays: { def, world } (def from PackData WORLDS / FINALE_GAMES). */
export function gameOf(world, s) {
  if (world === "finale") return { def: FINALE_GAMES[s.boss], world: 11 };
  if (world === "start") return { def: START_GAMES[s.game], world: 0 };
  return { def: gamesOf(worldInfo(world))[s.game], world };
}

/** The story so far and the prologue (the first time), then the hall. */
export function openPack(scene) {
  if (!record().prologueSeen) return scene.scene.start("RiftTaleScene", { tale: "recap", run: null });
  scene.scene.start("RiftHallScene");
}

/** Enter a timeline from its pedestal: where you left off in it (or its start). */
export function enterWorld(scene, world) {
  const r = record();
  const step = world === "finale" ? r.finaleAt || 0 : world === "start" ? r.startAt || 0 : r.at[world] || 0;
  goTo(scene, { world, step });
}

/** Replay one of a finished timeline's mini-games (k = 0–4, 5 = its boss), then back to the hall. */
export function replayGame(scene, world, k) {
  const step = stepsOf(world).findIndex((s) => s.game === k);
  goTo(scene, { world, step, only: true });
}

/** Read a finished timeline's whole story again (its tales and games, from the start). */
export const replayWorld = (scene, world) => goTo(scene, { world, step: 0, again: true });

/** Go to a run's current step. */
export function goTo(scene, run) {
  const steps = stepsOf(run.world);
  const s = steps[run.step];
  if (!s) return scene.scene.start("RiftHallScene");
  // (remember where you are, so leaving mid-timeline picks up here)
  if (!run.only && !run.again) {
    const r = record();
    if (run.world === "finale") r.finaleAt = run.step; else if (run.world === "start") r.startAt = run.step; else r.at = { ...r.at, [run.world]: run.step };
    saveRecord(r);
  }
  const tale = s.tale;
  if (tale) return scene.scene.start("RiftTaleScene", { tale, run });
  const { def, world } = gameOf(run.world, s);
  return scene.scene.start(ENGINE_SCENES[def.engine], { run, def, world });
}

/** The scene that plays each kind of game (TIMELINES/games/). */
export const ENGINE_SCENES = {
  run: "RiftRunScene", lanes: "RiftLanesScene", prompts: "RiftPromptsScene", memory: "RiftMemoryScene",
  pipes: "RiftPipesScene", maze: "RiftMazeScene", sneak: "RiftSneakScene", arena: "RiftArenaScene",
  aim: "RiftAimScene", launch: "RiftLaunchScene", hop: "RiftHopScene", order: "RiftOrderScene",
  spot: "RiftSpotScene", clash: "RiftClashScene", jigsaw: "RiftJigsawScene", chip: "RiftChipScene",
  whack: "RiftWhackScene", rings: "RiftRingsScene", boss: "RiftBossScene", seal: "RiftSealScene", collide: "RiftCollideScene", suit: "RiftSuitScene", wiring: "RiftWiringScene", coords: "RiftCoordsScene", flock: "RiftFlockScene",
  tumbler: "RiftTumblerScene", pairs: "RiftPairsScene", rhythm: "RiftRhythmScene", beam: "RiftBeamScene", slide: "RiftSlideScene", assemble: "RiftAssembleScene", stack: "RiftStackScene",
  steer: "RiftSteerScene", sprint: "RiftSprintScene", dash: "RiftDashScene", wire: "RiftWireScene", lasergrid: "RiftLaserGridScene", iceslide: "RiftIceSlideScene", throw: "RiftThrowScene", search: "RiftSearchScene", deflect: "RiftDeflectScene", surf: "RiftSurfScene",
};

/** This step is done: on to the next one (a timeline's last tale: its artifact and skin; the finale's: the Guardian). */
export function advance(scene, run) {
  if (!run) return scene.scene.start("RiftHallScene"); // (the prologue)
  if (run.only) return scene.scene.start("RiftHallScene", { replayed: true });
  const steps = stepsOf(run.world);
  const next = run.step + 1;
  if (next < steps.length) return goTo(scene, { ...run, step: next });
  // the end of a timeline (or the finale)
  if (run.world === "start") { // (the Rift Engine runs: Space-Suit Heather, and the first rift is open)
    const { record: r, unlock } = startFinished(record(), owned());
    saveRecord(r);
    grantTimelines(unlock);
    return scene.scene.start("RiftHallScene", { started: true });
  }
  if (run.world === "finale") {
    const { record: r, unlock } = finaleFinished(record(), owned());
    saveRecord(r);
    grantTimelines(unlock);
    return scene.scene.start("RiftHallScene", { finale: true });
  }
  const { record: r, unlock } = worldFinished(record(), run.world, owned());
  saveRecord(r);
  grantTimelines(unlock);
  scene.scene.start("RiftHallScene", { returned: run.world });
}

/** The story so far was read to the end (from then on it can be skipped). */
export const recapDone = () => saveRecord({ ...record(), recapSeen: true });
export const recapSeen = () => !!record().recapSeen;

/** The prologue was read: remember it. */
export function prologueDone() {
  saveRecord({ ...record(), prologueSeen: true });
}

/**
 * Dev mode (ui/Codes.js): "rift 3-2" plays timeline 3's game 2, "rift finale 1" a boss, as a one-off.
 * Returns true if the word was one.
 */
export function devRift(scene, word) {
  const m = String(word ?? "").trim().toLowerCase().match(/^rift (finale|start|\d{1,2})[ -](\d)$/);
  if (!m || !scene?.scene) return false;
  const world = m[1] === "finale" || m[1] === "start" ? m[1] : Number(m[1]);
  const k = Number(m[2]) - 1;
  const steps = stepsOf(world);
  const step = steps.findIndex((s) => (world === "finale" ? s.boss === k : s.game === k));
  if (step < 0) return false;
  goTo(scene, { world, step, only: true });
  return true;
}
