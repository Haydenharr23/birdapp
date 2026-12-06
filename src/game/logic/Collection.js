// The bird collection: tiers, eggs and secrets. Pure logic, no Phaser.
//
// Tiers:
//   common     — every drawn Birdination bird (logic/Birdination.js)
//   uncommon / rare / legendary — the pet birds, one entry per picture in
//                "Unlockable Skins/<Tier>/" (see ui/PetArt.js)
//   secret     — special versions only earned by doing something (SECRETS
//                below). They are never in any egg.
//
// Three eggs, each with its own price and odds. Pricier eggs are likelier to
// hatch rare and legendary birds. A tier with no birds in it yet is skipped
// and its share spread over the others.

import { BIRDS } from "./Birdination.js";

export const TIERS = ["common", "uncommon", "rare", "legendary"];
export const TIER_INFO = {
  common: { name: "Common", color: 0x9aa3ad, css: "#9aa3ad" },
  uncommon: { name: "Uncommon", color: 0x5ab85a, css: "#5ab85a" },
  rare: { name: "Rare", color: 0x3a8ae8, css: "#3a8ae8" },
  legendary: { name: "Legendary", color: 0xf2b81a, css: "#f2b81a" },
  secret: { name: "Secret", color: 0xb04ad8, css: "#b04ad8" },
};

export const EGGS = [
  { id: "speckled", name: "Speckled Egg", emoji: "🥚", cost: 300, odds: { common: 80, uncommon: 16, rare: 3.5, legendary: 0.5 } },
  { id: "golden", name: "Golden Egg", emoji: "🌟", cost: 900, odds: { common: 45, uncommon: 35, rare: 16, legendary: 4 } },
  { id: "rainbow", name: "Rainbow Egg", emoji: "🌈", cost: 2000, odds: { common: 10, uncommon: 35, rare: 38, legendary: 17 } },
];
export const eggById = (id) => EGGS.find((e) => e.id === id) ?? EGGS[0];

// The pet birds, and which game each one stars in
export const PET_BIRDS = ["Heather", "Canariana", "Wednesday", "Herbie", "Maysilee", "TreeTrunks", "Espresso"];
export const GAME_BIRDS = {
  nest: "Canariana",
  bubble: "Wednesday",
  seedrush: "Herbie",
  retreat: "Maysilee",
  colorflock: "TreeTrunks",
  housetour: "Espresso",
};
export const GAME_NAMES = {
  nest: "Nest Building", bubble: "Bubble Bird Pop", seedrush: "Seed Rush", retreat: "Retreat",
  colorflock: "Color Flock", housetour: "House Tour", birddoku: "Birddoku", preening: "Preening",
  flocking: "Flocking", roundup: "Cage Round Up", birditaire: "Birditaire", birdination: "Birdination",
};
/** The hardest level's tier in each starring game (what earnPoints reports). */
export const HARD_TIER = { nest: 4, bubble: 3, seedrush: 3, retreat: 3, colorflock: 3, housetour: 3 };
export const STREAK_TO_UNLOCK = 3; // wins in a row of one game → Heather and that game's bird
export const ANGER_TO_UNLOCK = 5; // losses in a row (any games) → Analog Heather

/**
 * Every secret and how it's earned. No hints for locked secrets, on purpose;
 * `description` only shows on a secret's card once you own it (descriptionOnly:
 * the card shows nothing else). `art` is
 * its picture's file name in "Unlockable Skins/Secret/" (matched ignoring
 * case, spaces and punctuation). Only secrets whose picture exists are shown
 * in the Aviary or handed out (ui/PetArt.js), so dropping in a new file like
 * "Wednesday Secret.png" switches that one on. `trigger: false` = no way to
 * earn it yet.
 */
// Secrets with their own names (the rest are "<Bird> Secret" / "Heather and <Bird>")
const SECRET_NAMES = {
  "secret:hard-seedrush": "Herbie and Puffin",
  "secret:hard-retreat": "Maysilee and Wednesday",
};
export const SECRETS = [
  { id: "secret:sabrina-espresso", name: "Sabrina Espresso", bird: "Espresso", art: "Sabrina Espresso Secret", description: "Espresso knows a way in that isn't the front door…" },
  { id: "secret:hateful-heather", name: "Hateful Heather", bird: "Heather", art: "Hateful Heather Secret", description: "Some say if you wait long enough on the title screen, she shows her true face." },
  // typing "twin" anywhere (ui/TwinEgg.js); `description` replaces the usual card text entirely
  { id: "secret:birdmantha", name: "Birdmantha", bird: "Birdmantha", art: "BirdMantha (1)", description: "The Wicked Jezebel", descriptionOnly: true },
  { id: "secret:heather-1", name: "Analog Heather", bird: "Heather", art: "Heather Secret 1", description: `Anger Heather ${ANGER_TO_UNLOCK} times in a row.` },
  ...Object.entries(GAME_BIRDS).map(([game, bird]) => ({
    id: `secret:hard-${game}`, name: SECRET_NAMES[`secret:hard-${game}`] ?? `${bird} Secret`, bird, art: `${bird} Secret`, game,
    description: `Beat ${GAME_NAMES[game]} on its hardest level on your first try.`,
  })),
  ...Object.entries(GAME_BIRDS).map(([game, bird]) => ({
    id: `secret:streak-${game}`, name: `Heather and ${bird}`, bird: "Heather", art: `Heather Secret ${bird}`, game,
    description: `Win ${GAME_NAMES[game]} ${STREAK_TO_UNLOCK} times in a row.`,
  })),
  { id: "secret:herbie-2", name: "Herbie and Maysilee", bird: "Herbie", art: "Herbie Secret 2", trigger: false, description: "A secret still waiting to be revealed…" },
  { id: "secret:maysilee-2", name: "Maysilee and Herbie", bird: "Maysilee", art: "Maysilee Secret 2", trigger: false, description: "A secret still waiting to be revealed…" },
];
export const secretById = (id) => SECRETS.find((s) => s.id === id);

/**
 * The whole collection as one list of { id, name, tier, bird?, key? }.
 * pets: [{ id, name, tier, bird, key }] from ui/PetArt.js (empty in tests).
 * hasArt(secretId): only secrets it says yes to are included.
 */
export function collection(pets = [], hasArt = () => true) {
  const commons = BIRDS.map((b) => ({ id: b.id, name: b.name, tier: "common", key: `bn-${b.id}` }));
  const known = pets.filter((p) => TIERS.includes(p.tier) && p.tier !== "common");
  const secrets = SECRETS.filter((s) => hasArt(s.id)).map((s) => ({ ...s, tier: "secret" }));
  return [...commons, ...known, ...secrets];
}

/** What each tier really pays out with this egg: only tiers that have birds; shares sum to 1. */
export function eggOdds(egg, items) {
  const have = TIERS.filter((t) => items.some((i) => i.tier === t));
  const total = have.reduce((s, t) => s + egg.odds[t], 0);
  return Object.fromEntries(have.map((t) => [t, egg.odds[t] / total]));
}

/** Roll a tier, then a bird from it. Secrets are never in the pool. */
export function rollEgg(egg, items, random = Math.random) {
  const odds = eggOdds(egg, items);
  let r = random(), tier = Object.keys(odds).at(-1);
  for (const [t, p] of Object.entries(odds)) { if (r < p) { tier = t; break; } r -= p; }
  const pool = items.filter((i) => i.tier === tier);
  return pool[Math.floor(random() * pool.length)];
}

/** Has the wallet got this one? */
export const owns = (wallet, id) => wallet.birds.includes(id);

/** Add a secret (or any bird) to the wallet once. Returns { wallet, isNew }. */
export function grant(wallet, id) {
  if (wallet.birds.includes(id)) return { wallet, isNew: false };
  return { wallet: { ...wallet, birds: [...wallet.birds, id], counts: { ...(wallet.counts || {}), [id]: 1 } }, isNew: true };
}
