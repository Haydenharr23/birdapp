// Collective points: every game pays into one shared wallet, on the same
// scale, so they can be spent in the Aviary on collectible birds. Pure logic.
//
// In-game scores are wildly different (Nest Building tops out at 25–100,
// Seed Rush runs into the thousands), so the wallet never adds them up.
// Instead each WON game pays by its difficulty and how cleanly it was played:
//   base = WIN_BASE + PER_TIER × tier          (tier 1 = easiest … 4 = hardest)
//   pay  = base × max(MIN_MULT, PERFECT_MULT − PER_MISTAKE × mistakes)
// A mistake is whatever that game punishes: a lost heart, feather or life, a
// wrong move or swap… A perfect game (no mistakes) pays 1.5×; each mistake
// knocks 0.3× off, down to a floor of 0.3×. Losing pays nothing.

import { BIRDS } from "./Birdination.js";
import { BIRD_EGGS, MAGIC_EGG, MAGIC_EGG_SECRET_CHANCE, SWAP_COPIES, eggById, isSwappable, rollCracked, rollEgg, swapEggOf } from "./Collection.js";

export const REWARD = {
  WIN_BASE: 50,
  PER_TIER: 25, // base: 75 (tier 1) … 150 (tier 4)
  PERFECT_MULT: 1.5,
  PER_MISTAKE: 0.3,
  MIN_MULT: 0.3,
};

/** The payout multiplier for a number of mistakes. */
export function accuracyMultiplier(mistakes = 0) {
  const m = Math.max(0, Math.floor(mistakes || 0));
  return Math.max(REWARD.MIN_MULT, REWARD.PERFECT_MULT - REWARD.PER_MISTAKE * m);
}

/** Points for one finished game: only wins pay. tier: 1…4 (may be fractional). */
export function rewardFor({ won, tier = 1, mistakes = 0 }) {
  if (!won) return 0;
  const t = Math.max(1, Math.min(4, tier));
  return Math.round((REWARD.WIN_BASE + REWARD.PER_TIER * t) * accuracyMultiplier(mistakes));
}

// The collectible drawn birds: every Birdination bird (shown in the Aviary as previews until you get them),
// with its tier (most are common; a few are uncommon). Colour morphs (Collection.js) aren't here:
// they only hatch from eggs. There are no prices: birds come only from eggs and the Feather Oracle.
export const AVIARY = BIRDS.map((b) => ({ id: b.id, tier: b.tier ?? "common" }));

/**
 * A wallet: { points, earned (lifetime), perfects (perfect wins),
 * birds: [ids unlocked], counts: { id: how many you have, eggs can repeat },
 * repeats: how many eggs hatched a bird you already had }.
 */
export function emptyWallet() {
  return { points: 0, earned: 0, perfects: 0, birds: [], counts: {}, repeats: 0, eggs: {} };
}

// ---------- the Incubator: eggs waiting to hatch ----------
// wallet.eggs = { <egg id>: how many }. Standard eggs are bought in packs;
// bird eggs are won (logic/Daily.js).

export const eggCount = (wallet, id) => Math.max(0, wallet.eggs?.[id] || 0);
export const totalEggs = (wallet) => Object.values(wallet.eggs || {}).reduce((s, n) => s + Math.max(0, n || 0), 0);

/** Add n eggs of one kind to the Incubator. */
export function giveEggs(wallet, id, n = 1) {
  return { ...wallet, eggs: { ...(wallet.eggs || {}), [id]: eggCount(wallet, id) + n } };
}

/**
 * Buy a Magic Egg: a random bird egg goes into the Incubator. Returns
 * { wallet, egg (the bird egg), secret (true 1 in 4: the "Egg" secret) }, or null if you can't afford it.
 * Only a BOUGHT Magic Egg can be the "Egg" secret.
 */
export function buyMagicEgg(wallet, random = Math.random) {
  if (wallet.points < MAGIC_EGG.cost) return null;
  const res = magicEgg({ ...wallet, points: wallet.points - MAGIC_EGG.cost }, random);
  return { ...res, secret: random() < MAGIC_EGG_SECRET_CHANCE };
}

/**
 * A Magic Egg, free (a prize, like Grand Birdano's): a random bird egg into the
 * Incubator. Never the "Egg" secret: that's only for one you buy. Returns { wallet, egg, secret: false }.
 */
export function magicEgg(wallet, random = Math.random) {
  const egg = BIRD_EGGS[Math.floor(random() * BIRD_EGGS.length) % BIRD_EGGS.length];
  return { wallet: giveEggs(wallet, egg.id), egg, secret: false };
}

/** Buy a pack of n standard eggs. Returns the new wallet, or null if you can't afford it. */
export function buyEggs(wallet, egg, n = 1) {
  const cost = egg.cost * n;
  if (!egg.cost || wallet.points < cost) return null;
  return giveEggs({ ...wallet, points: wallet.points - cost }, egg.id, n);
}

// Repeats: a bird you already have pays REPEAT_REFUND ★ only when it brings
// your count of it to 3, 6, 9… (every REPEAT_EVERY copies); other repeats pay nothing.
export const REPEAT_REFUND = 150;
export const REPEAT_EVERY = 3;
/** ★ back for hatching a bird when you'll now have `count` of it. */
export const repeatRefund = (count) => (count >= REPEAT_EVERY && count % REPEAT_EVERY === 0 ? REPEAT_REFUND : 0);

/**
 * Hatch one egg from the Incubator. A repeat that makes 3, 6, 9… of that
 * bird gives REPEAT_REFUND ★. Returns { wallet, id, tier, repeat, refund, count } or null.
 * A Cracked Egg can instead give nothing ({ wallet, id: null, cracked: "nothing" }) or
 * ★ ({ wallet, id: null, cracked: "stars", stars }).
 */
export function openEgg(wallet, random, id, items, opts) {
  if (eggCount(wallet, id) < 1) return null;
  const egg = eggById(id);
  let item;
  if (egg.cracked) {
    const roll = rollCracked(items, random, { owned: wallet.birds, ...opts });
    if (roll.kind !== "bird") {
      const eggs = { ...wallet.eggs, [id]: eggCount(wallet, id) - 1 };
      if (!eggs[id]) delete eggs[id];
      const stars = roll.stars || 0;
      return { wallet: { ...wallet, eggs, points: wallet.points + stars, earned: (wallet.earned || 0) + stars }, id: null, cracked: roll.kind, stars };
    }
    item = roll.item;
  } else item = rollEgg(egg, items, random, { owned: wallet.birds, ...opts });
  if (!item) return null;
  const repeat = wallet.birds.includes(item.id);
  const count = countOf(wallet, item.id) + 1;
  const refund = repeat ? repeatRefund(count) : 0;
  const eggs = { ...wallet.eggs, [id]: eggCount(wallet, id) - 1 };
  if (!eggs[id]) delete eggs[id];
  return {
    wallet: {
      ...wallet,
      eggs,
      points: wallet.points + refund,
      birds: repeat ? [...wallet.birds] : [...wallet.birds, item.id],
      counts: { ...(wallet.counts || {}), [item.id]: count },
      repeats: (wallet.repeats || 0) + (repeat ? 1 : 0),
    },
    id: item.id,
    tier: item.tier,
    repeat,
    refund,
    count,
  };
}

/**
 * Swap SWAP_COPIES copies of a pet bird's picture for that bird's swap egg
 * (into the Incubator). You keep one copy, so it costs SWAP_COPIES − 1 repeats.
 * Returns the new wallet, or null if it can't be swapped.
 */
export function swapForEgg(wallet, item) {
  const n = countOf(wallet, item?.id);
  const egg = isSwappable(item) && swapEggOf(item);
  if (!egg || n < SWAP_COPIES) return null;
  return giveEggs({ ...wallet, counts: { ...(wallet.counts || {}), [item.id]: n - (SWAP_COPIES - 1) } }, egg.id);
}

/**
 * Maxed out (a swap egg would have nothing left to hatch): trade SWAP_COPIES copies of a picture for
 * SWAP_STARS ★ instead. You keep one copy, like a swap. Returns the new wallet, or null if it can't be traded.
 */
export const SWAP_STARS = 300;
export function swapForStars(wallet, item) {
  const n = countOf(wallet, item?.id);
  if (!isSwappable(item) || n < SWAP_COPIES) return null;
  return addPoints({ ...wallet, counts: { ...(wallet.counts || {}), [item.id]: n - (SWAP_COPIES - 1) } }, SWAP_STARS);
}

/** How many of a bird you have (eggs can hatch repeats). */
export function countOf(wallet, id) {
  if (!wallet.birds.includes(id)) return 0;
  return Math.max(1, wallet.counts?.[id] || 0);
}

export function addPoints(wallet, amount) {
  const n = Math.max(0, Math.round(amount));
  return { ...wallet, points: wallet.points + n, earned: wallet.earned + n };
}

export function isUnlocked(wallet, id) {
  return wallet.birds.includes(id);
}

// ---------- dev mode ----------

// Settings → Dev mode: the right password adds this many ★ and, until the app
// is reloaded, lets you double-tap any bird in the Aviary to unlock it
// (secrets too). Those cheated birds vanish again on reload (ui/Points.js).
export const DEV_GRANT = 100000;
export const DEV_PASSWORD = "canegress"; // (also lets a dev-mode gift be a secret bird: worker/src/friends.js)
export const isDevPassword = (text) => String(text ?? "").trim().toLowerCase() === DEV_PASSWORD;

// ---------- the two ways to get a bird ----------
//   1. Hatch an egg: pay EGG_COST for a random bird, any of the 12, so it
//      can be one you already have. A repeat adds to that bird's count and
//      the repeat tally, and gives EGG_COST back, enough for a re-hatch.
//   2. The Feather Oracle: once you have DIVINATION.MIN_BIRDS birds, pay
//      DIVINATION.COST for one round of Birdination's spotlight game on a
//      locked bird; name it in time (from DIVINATION.CHOICES options) and it's yours.
//      The Oracle shows common birds and uncommon and rare pet looks (never
//      legendary or secret, nor egg-only or supporter looks): ORACLE_TIER_WEIGHT.

export const EGG_COST = 300;
// The Feather Oracle (called "divination" in the code); a try costs more than an egg
export const DIVINATION = { COST: 450, MIN_BIRDS: 6, CHOICES: 4 };
/** How likely each tier is to come up in the Oracle (among the tiers you still have locked birds in). */
export const ORACLE_TIER_WEIGHT = { common: 5, uncommon: 3, rare: 2 };
/** The pet looks (collection items) the Oracle can show: uncommon and rare, not egg-only or supporter birds. */
export const oracleLooks = (items = []) => items.filter((i) => (i.tier === "uncommon" || i.tier === "rare") && i.bird && !i.eggOnly && !i.supporterOnly && !i.needsSecret);
/** A pet look's id in the Birdination quiz (ui/Players.js buildPetQuizBirds). */
export const quizIdOf = (id) => `pet-${id}`;

/** The Birdination game opens once this many Aviary birds are collected. */
export const BIRDINATION_UNLOCK = 10;

/** Drawn birds you don't have yet (ids); tier: only that tier's. */
export const lockedBirds = (wallet, tier = null) => AVIARY.filter((b) => !tier || b.tier === tier).map((b) => b.id).filter((id) => !wallet.birds.includes(id));

function pick(list, random) {
  return list[Math.floor(random() * list.length) % list.length];
}

function shuffle(list, random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Hatch an egg. With no egg/items it's the classic 300 ★ egg over the
 * common birds; pass an egg from logic/Collection.js (EGGS) and the
 * collection's items to roll by that egg's tier odds. A repeat that makes
 * 3, 6, 9… of that bird gives REPEAT_REFUND ★ back.
 * Returns { wallet, id, tier, repeat, refund } or null (not enough ★).
 */
export function hatchEgg(wallet, random = Math.random, egg = null, items = null) {
  const cost = egg?.cost ?? EGG_COST;
  if (wallet.points < cost) return null;
  const item = egg && items ? rollEgg(egg, items, random, { owned: wallet.birds }) : { id: pick(AVIARY.map((b) => b.id), random), tier: "common" };
  const id = item.id;
  const repeat = wallet.birds.includes(id);
  const count = countOf(wallet, id) + 1;
  const refund = repeat ? repeatRefund(count) : 0;
  return {
    wallet: {
      ...wallet,
      points: wallet.points - cost + refund,
      birds: repeat ? [...wallet.birds] : [...wallet.birds, id],
      counts: { ...(wallet.counts || {}), [id]: count },
      repeats: (wallet.repeats || 0) + (repeat ? 1 : 0),
    },
    id,
    tier: item.tier,
    repeat,
    refund,
    count,
  };
}

/** What the Oracle could still show you: { common: [ids], uncommon: [items], rare: [items] }. */
function oraclePool(wallet, items) {
  const looks = oracleLooks(items).filter((i) => !wallet.birds.includes(i.id));
  // (uncommon: the drawn uncommon birds, as { id, drawn }, and the uncommon pet looks)
  const drawnUncommon = lockedBirds(wallet, "uncommon").map((id) => ({ id, drawn: true }));
  return { common: lockedBirds(wallet, "common"), uncommon: [...drawnUncommon, ...looks.filter((i) => i.tier === "uncommon")], rare: looks.filter((i) => i.tier === "rare") };
}

/** Is the Oracle open (enough birds, and something left to find)? items = the collection, for the pet looks. */
export function divinationOpen(wallet, items = []) {
  return wallet.birds.length >= DIVINATION.MIN_BIRDS && Object.values(oraclePool(wallet, items)).some((l) => l.length);
}

/**
 * Start a divination: pays DIVINATION.COST and picks a locked bird: a tier by
 * ORACLE_TIER_WEIGHT, then a bird of it. Returns { wallet, id, unlock, choices, tier }
 * or null. id and choices are quiz ids (a pet look is "pet-<id>"); unlock is the
 * wallet id it adds. A pet look's wrong answers are other looks of the same bird first.
 */
export function startDivination(wallet, random = Math.random, items = []) {
  if (!divinationOpen(wallet, items) || wallet.points < DIVINATION.COST) return null;
  const pool = oraclePool(wallet, items);
  const tiers = Object.keys(ORACLE_TIER_WEIGHT).filter((t) => pool[t].length);
  let r = random() * tiers.reduce((sum, t) => sum + ORACLE_TIER_WEIGHT[t], 0);
  const tier = tiers.find((t) => (r -= ORACLE_TIER_WEIGHT[t]) < 0) ?? tiers.at(-1);
  const paid = { ...wallet, points: wallet.points - DIVINATION.COST };
  const n = DIVINATION.CHOICES - 1;
  const choice = pick(pool[tier], random);
  if (tier === "common" || choice.drawn) {
    // a drawn bird (common, or a drawn uncommon like the Kiwi): wrong answers are other drawn birds
    const id = tier === "common" ? choice : choice.id;
    const others = shuffle(AVIARY.map((b) => b.id).filter((b) => b !== id), random).slice(0, n);
    return { wallet: paid, id, unlock: id, tier, choices: shuffle([id, ...others], random) };
  }
  const look = choice;
  // wrong answers: a look of each other pet bird (the quiz names birds, not looks: "Espresso", never two Espressos)
  const seen = new Set([look.bird]);
  const pets = shuffle(items.filter((i) => ["uncommon", "rare", "legendary"].includes(i.tier) && i.bird && i.url && !i.supporterOnly && !i.needsSecret), random)
    .filter((i) => !seen.has(i.bird) && seen.add(i.bird));
  const others = pets.slice(0, n).map((i) => quizIdOf(i.id));
  return { wallet: paid, id: quizIdOf(look.id), unlock: look.id, tier, choices: shuffle([quizIdOf(look.id), ...others], random) };
}

/** Answer a divination (only ever a bird you don't have): a right guess adds it (unlock = its wallet id). Returns { wallet, correct }. */
export function answerDivination(wallet, id, guess, unlock = id) {
  const correct = id === guess;
  if (!correct || wallet.birds.includes(unlock)) return { wallet, correct };
  return { wallet: { ...wallet, birds: [...wallet.birds, unlock], counts: { ...(wallet.counts || {}), [unlock]: 1 } }, correct };
}

export function birdinationUnlocked(wallet) {
  return wallet.birds.length >= BIRDINATION_UNLOCK;
}

/**
 * The birds a Birdination quiz asks about: your Aviary birds first (shuffled),
 * topped up with birds you haven't collected yet when you don't have `count`.
 */
export function quizBirds(owned, allIds, count, random = Math.random) {
  const mine = shuffle(allIds.filter((id) => owned.includes(id)), random);
  const rest = shuffle(allIds.filter((id) => !owned.includes(id)), random);
  return [...mine, ...rest].slice(0, count);
}
