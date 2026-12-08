// The BIRDSSEED pack in play: Grand Birdano's record, the eggs it gives, and
// the secrets its results unlock.
//
//   recordBirdano(scene, { won, mode, as })  ← every finished Grand Birdano run
//   checkPackSecrets()                        ← after hatching (WILD BIRD TOUR)
//
// Saved in settings.birdsseed: { wins, losses, birdonStreak, best: { "<song>:<mode>": { score, stars } }, mode, song, as }.

import { getSettings, setSetting } from "../src/game/ui/Settings.js";
import { getWallet, saveWallet } from "../src/game/ui/Points.js";
import { giveEggs } from "../src/game/logic/Wallet.js";
import { unlockSecret } from "../src/game/ui/Secrets.js";
import { fullCollection } from "../src/game/ui/PetArt.js";
import { triggerSecretGame } from "../src/game/ui/SecretHook.js";
import { BIRDDELA_WINS, BIRDON_STREAK, BIRDSSEED_EGG, CONCUSSED_LOSSES, FROOT_IDS, PACK } from "./PackData.js";

export const record = () => ({ wins: 0, losses: 0, birdonStreak: 0, best: {}, ...(getSettings().birdsseed || {}) });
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
/** Is this item one of Birdphia's looks (Birdphia, Birdy Froot Birdphia, Secret Birdphia, hiatus)? */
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
 * DEBUT! starts), { birdriella } after Birdon's 3rd win in a row.
 */
export function recordBirdano(scene, { won, mode, as = null }) {
  const r = record();
  const next = {};
  if (won) {
    giveBirdsseedEggs(mode.eggs);
    const birdonStreak = isBirdon(as) ? r.birdonStreak + 1 : 0;
    saveRecord({ wins: r.wins + 1, birdonStreak: birdonStreak >= BIRDON_STREAK ? 0 : birdonStreak });
    if (r.wins + 1 >= BIRDDELA_WINS) unlockSecret("secret:bs-birddela");
    if (birdonStreak >= BIRDON_STREAK) next.birdriella = true;
  } else {
    saveRecord({ losses: r.losses + 1, birdonStreak: 0 });
    if (r.losses + 1 >= CONCUSSED_LOSSES) unlockSecret("secret:bs-concussed");
    if (isBirdphia(as)) next.debut = true;
  }
  return next;
}

/** Start the mini-game a result set off (after the end screen has shown for a moment). */
export function startPackSecret(scene, next) {
  if (next.debut) return triggerSecretGame("debut", scene);
  if (next.birdriella) return triggerSecretGame("birdriella", scene);
  return false;
}

/** Secrets for collecting: every Birdy Froot skin → WILD BIRD TOUR. */
export function checkPackSecrets() {
  const owned = getWallet().birds;
  if (FROOT_IDS.every((id) => owned.includes(id))) unlockSecret("secret:bs-wild-bird-tour");
}
