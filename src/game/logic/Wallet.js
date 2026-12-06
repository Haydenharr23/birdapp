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

export const AVIARY = [
  { id: "budgie", cost: 100 },
  { id: "cockatiel", cost: 150 },
  { id: "bluejay", cost: 200 },
  { id: "cardinal", cost: 250 },
  { id: "puffin", cost: 300 },
  { id: "flamingo", cost: 350 },
  { id: "toucan", cost: 400 },
  { id: "snowyowl", cost: 450 },
  { id: "hummingbird", cost: 500 },
  { id: "penguin", cost: 550 },
  { id: "peacock", cost: 600 },
  { id: "eagle", cost: 700 },
];

/** A wallet: { points, earned (lifetime), perfects (perfect wins), birds: [ids unlocked] }. */
export function emptyWallet() {
  return { points: 0, earned: 0, perfects: 0, birds: [] };
}

export function addPoints(wallet, amount) {
  const n = Math.max(0, Math.round(amount));
  return { ...wallet, points: wallet.points + n, earned: wallet.earned + n };
}

export function costOf(id) {
  return AVIARY.find((b) => b.id === id)?.cost ?? Infinity;
}

export function isUnlocked(wallet, id) {
  return wallet.birds.includes(id);
}

/** Spend points on a bird. Returns the new wallet, or null if it can't. */
export function unlockBird(wallet, id) {
  const cost = costOf(id);
  if (isUnlocked(wallet, id) || wallet.points < cost) return null;
  return { ...wallet, points: wallet.points - cost, birds: [...wallet.birds, id] };
}

// ---------- dev mode ----------

// Settings → Dev mode: the right password adds this many ★ (for testing the Aviary)
export const DEV_GRANT = 5000;
const DEV_PASSWORD = "canegress";
export const isDevPassword = (text) => String(text ?? "").trim().toLowerCase() === DEV_PASSWORD;

// ---------- the three ways to get a bird ----------
//   1. Adopt: pay that bird's price (unlockBird above).
//   2. Hatch an egg: pay EGG_COST for a random bird you don't have yet.
//   3. Bird Divination: once you have DIVINATION.MIN_BIRDS birds, pay
//      DIVINATION.COST for one round of Birdination's spotlight game on a
//      locked bird; name it in time (from DIVINATION.CHOICES options) and it's yours.

export const EGG_COST = 300;
export const DIVINATION = { COST: 150, MIN_BIRDS: 6, CHOICES: 4 };

/** The Birdination game opens once this many Aviary birds are collected. */
export const BIRDINATION_UNLOCK = 10;

export const lockedBirds = (wallet) => AVIARY.map((b) => b.id).filter((id) => !wallet.birds.includes(id));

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

/** Hatch an egg: { wallet, id } with a random bird you don't own yet, or null (not enough ★ / nothing left). */
export function hatchEgg(wallet, random = Math.random) {
  const locked = lockedBirds(wallet);
  if (!locked.length || wallet.points < EGG_COST) return null;
  const id = pick(locked, random);
  return { wallet: { ...wallet, points: wallet.points - EGG_COST, birds: [...wallet.birds, id] }, id };
}

export function divinationOpen(wallet) {
  return wallet.birds.length >= DIVINATION.MIN_BIRDS && lockedBirds(wallet).length > 0;
}

/**
 * Start a divination: pays DIVINATION.COST and picks a locked bird.
 * Returns { wallet, id, choices } (choices: the answer + others, shuffled), or null.
 */
export function startDivination(wallet, random = Math.random) {
  if (!divinationOpen(wallet) || wallet.points < DIVINATION.COST) return null;
  const id = pick(lockedBirds(wallet), random);
  const others = shuffle(AVIARY.map((b) => b.id).filter((b) => b !== id), random).slice(0, DIVINATION.CHOICES - 1);
  return { wallet: { ...wallet, points: wallet.points - DIVINATION.COST }, id, choices: shuffle([id, ...others], random) };
}

/** Answer a divination: a right guess adds the bird. Returns { wallet, correct }. */
export function answerDivination(wallet, id, guess) {
  const correct = id === guess;
  if (!correct || wallet.birds.includes(id)) return { wallet, correct };
  return { wallet: { ...wallet, birds: [...wallet.birds, id] }, correct };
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
