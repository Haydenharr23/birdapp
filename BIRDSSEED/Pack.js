// The BIRDSSEED pack in play: Grand Birdano's record, the eggs it gives, and
// the secrets its results unlock.
//
//   recordBirdano(scene, { won, mode, as })  ← every finished Grand Birdano run
//   checkPackSecrets()                        ← after hatching (WILD BIRD TOUR)
//
// Saved in settings.birdsseed: { wins, losses, debutLosses (DEBUT! losses in a row), best: { "<song>:<mode>": { score, stars } }, mode, song, as,
// macaw: [song ids won on Macaw: each becomes a background music track (ui/Music.js)] }.

import { getSettings, setSetting } from "../src/game/ui/Settings.js";
import { getWallet, saveWallet } from "../src/game/ui/Points.js";
import { giveEggs, magicEgg } from "../src/game/logic/Wallet.js";
import { MAGIC_EGG_SECRET } from "../src/game/logic/Collection.js";
import { rollPrize } from "./GrandBirdano.js";
import { unlockSecret } from "../src/game/ui/Secrets.js";
import { fullCollection } from "../src/game/ui/PetArt.js";
import { triggerSecretGame } from "../src/game/ui/SecretHook.js";
import { BIRDDELA_WINS, BIRDSSEED_EGG, DEBUT_LOSS_STREAK, CONCUSSED_LOSSES, PACK, WILD_BIRD_TOUR, earnedWildBirdTour } from "./PackData.js";

export const record = () => ({ wins: 0, losses: 0, debutLosses: 0, best: {}, ...(getSettings().birdsseed || {}) });
export const saveRecord = (changes) => setSetting("birdsseed", { ...record(), ...changes });

/** Best score and ★ for a song on a mode. */
export const bestFor = (song, mode) => record().best[`${song}:${mode}`] ?? { score: 0, stars: 0 };
export function saveBest(song, mode, score, stars) {
  const r = record();
  const key = `${song}:${mode}`;
  const old = r.best[key] ?? { score: 0, stars: 0 };
  const best = { score: Math.max(old.score, score), stars: Math.max(old.stars, stars) };
  saveRecord({ best: { ...r.best, [key]: best } });
  return { best, newBest: score > old.score };
}

/** The birds you can play Grand Birdano as: every BIRDSSEED bird you own (skins and secrets with a picture). */
export function playableBirds() {
  const owned = getWallet().birds;
  return fullCollection().filter((i) => i.pack === PACK && i.url && owned.includes(i.id));
}
/** Is this item one of Birdphia's looks (Birdphia, Birdy Froot Birdphia, Super Birdphia, hiatus)? */
export const isBirdphia = (item) => item?.bird === "Birdphia";
export const isBirdon = (item) => item?.bird === "Birdon";

/** Put n BIRDSSEED Eggs in the Incubator. */
export function giveBirdsseedEggs(n) {
  saveWallet(giveEggs(getWallet(), BIRDSSEED_EGG.id, n));
}

/**
 * A finished Grand Birdano run (not Birdly's green song). Gives the eggs
 * (win), counts toward Bird'dela (5 wins) and Concussed (10 losses), and
 * returns what should happen next: { debut } when a Birdphia lost (BIRDSSEED,
 * DEBUT! starts), and { newTrack }
 * when a Macaw win unlocked that song as background music. A win also gives
 * { prize: { eggs, magic, birdEgg, secret } }: what the mode's prize roll gave.
 */
export function recordBirdano(scene, { won, mode, as = null, song = null }) {
  const r = record();
  const next = {};
  // a Macaw win: that song becomes a background music track (once)
  if (won && mode.id === "macaw" && song && !(r.macaw ?? []).includes(song.id)) {
    saveRecord({ macaw: [...(r.macaw ?? []), song.id] });
    next.newTrack = song.id;
  }
  if (won) {
    // the mode's prize: BIRDSSEED Eggs and/or a Magic Egg (a random bird egg, and the "Egg" secret 1 in 5)
    const prize = rollPrize(mode);
    if (prize.eggs) giveBirdsseedEggs(prize.eggs);
    if (prize.magic) {
      const res = magicEgg(getWallet());
      saveWallet(res.wallet);
      prize.birdEgg = res.egg;
      if (res.secret) { unlockSecret(MAGIC_EGG_SECRET); prize.secret = true; }
    }
    next.prize = prize;
    saveRecord({ wins: r.wins + 1 });
    if (r.wins + 1 >= BIRDDELA_WINS) unlockSecret("secret:bs-birddela");
  } else {
    saveRecord({ losses: r.losses + 1 });
    if (r.losses + 1 >= CONCUSSED_LOSSES) unlockSecret("secret:bs-concussed");
    if (isBirdphia(as)) next.debut = true;
  }
  return next;
}

/** Start the mini-game a result set off (after the end screen has shown for a moment). */
export function startPackSecret(scene, next) {
  if (next.debut) return triggerSecretGame("debut", scene);
  return false;
}

/**
 * A finished BIRDSSEED, DEBUT! (the hiatus game). A loss counts toward
 * Birdriella: the DEBUT_LOSS_STREAK-th loss in a row returns true (and starts
 * the count again), and her pop-up and Hiatus Station should start. A win resets it.
 */
export function recordDebut(won) {
  if (won) { saveRecord({ debutLosses: 0 }); return false; }
  const n = (record().debutLosses || 0) + 1;
  saveRecord({ debutLosses: n >= DEBUT_LOSS_STREAK ? 0 : n });
  return n >= DEBUT_LOSS_STREAK;
}

/** Birdriella's pop-up, then her run to Hiatus Station. */
export const startBirdriella = (scene) => triggerSecretGame("birdriella", scene);

/** Secrets for collecting: all 5 Birdy Froot skins → WILD BIRD TOUR (and only then). */
export function checkPackSecrets() {
  if (earnedWildBirdTour(getWallet())) unlockSecret(WILD_BIRD_TOUR);
  else lockUnearnedPackSecrets();
}

/**
 * WILD BIRD TOUR stays locked until all 5 Birdy Froot skins are really yours:
 * if it's in the wallet without them (dev-mode birds counted, a gift sent away…), it's taken back.
 * Called on start-up (BootScene), after hatching, and after gifting a bird.
 */
export function lockUnearnedPackSecrets() {
  const w = getWallet();
  if (!w.birds.includes(WILD_BIRD_TOUR) || earnedWildBirdTour(w) || (w.cheated || []).includes(WILD_BIRD_TOUR)) return false;
  const counts = { ...(w.counts || {}) };
  delete counts[WILD_BIRD_TOUR];
  saveWallet({ ...w, birds: w.birds.filter((id) => id !== WILD_BIRD_TOUR), counts });
  const account = getSettings().account;
  if (account?.avatar === WILD_BIRD_TOUR) setSetting("account", { ...account, avatar: "heather" }); // (👥 picture: back to Heather)
  return true;
}
