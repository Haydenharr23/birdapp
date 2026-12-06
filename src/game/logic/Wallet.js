// Collective points: every game pays into one shared wallet, on the same
// scale, so they can be spent in the Aviary on collectible birds. Pure logic.
//
// In-game scores are wildly different (Nest Building tops out at 25–100,
// Seed Rush runs into the thousands), so the wallet never adds them up.
// Instead each WON game pays WIN_BASE + PER_TIER × tier (tier 1 = easiest …
// 4 = hardest). Losing pays nothing.
// Every number lives here, so the whole economy is tuned in one place.

export const REWARD = {
  WIN_BASE: 50,
  PER_TIER: 25, // win: 75 (tier 1) … 150 (tier 4)
};

/** Points for one finished game: only wins pay. tier: 1…4 (may be fractional). */
export function rewardFor({ won, tier = 1 }) {
  if (!won) return 0;
  const t = Math.max(1, Math.min(4, tier));
  return Math.round(REWARD.WIN_BASE + REWARD.PER_TIER * t);
}

// The Aviary: the 12 birds from Birdination, each with a price. Cheapest
// first; all twelve cost 4,550, roughly 40 wins.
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

/** A wallet: { points, earned (lifetime), birds: [ids unlocked] }. */
export function emptyWallet() {
  return { points: 0, earned: 0, birds: [] };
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
