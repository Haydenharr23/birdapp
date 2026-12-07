// Supporting the game: donate any amount from MIN_DONATION. Pure logic, no Phaser.
//
// Donations add up (settings.support.total, in dollars) and unlock the
// Supporter tier ($3+): the perks in TIERS[0].
// The App Store build sells each tier as an Apple purchase (ui/Store.js); on
// the website, dev mode can record a test donation to try the unlocks.

export const MIN_DONATION = 3;
/** What the Donate screen suggests (any amount from MIN_DONATION still counts). */
export const SUGGESTED_DONATION = 5;
export const QUICK_AMOUNTS = [5, 10, 20, 50];
/** Supporters earn this much more ★ from every win. */
export const SUPPORTER_STAR_BOOST = 1.25;
/** Supporters earn Avayna (secret) after this many wins. */
export const AVAYNA_WINS = 10;

export const TIERS = [
  {
    id: "supporter", min: 3, title: "Supporter", emoji: "💛", color: 0xf2d16b,
    blurb: "Show your support for the creators and unlock:",
    perks: [
      "10 more background colors, or pick your own",
      "New legendary collectibles to hatch: birds on top of our cats",
      `A new secret collectible to earn: birds on top of Avayna (win ${AVAYNA_WINS} games)`,
      "2 new Retreat maps: the Garden and Midnight",
      "A brand new Color Flock map with brand new colors",
      "A new House Tour map: Winter",
      "A new Nesting map: Forest Floor",
      "A new Cage Round Up map: Night Flight",
      "A new Flocking map: Pumpkin Patch",
      "A new Birditaire card deck: Starlight",
      "+25% ★ from every win",
      "No ads, ever",
      "A chance to get your pet bird added to the game",
    ],
  },
];

/** "4.50", "$5", " 10 " → a number of dollars (rounded to cents), or NaN. */
export function parseAmount(text) {
  const n = Number(String(text ?? "").replace(/[$,\s]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}

/** Is this a donation we accept? */
export const validAmount = (amount) => Number.isFinite(amount) && amount >= MIN_DONATION && amount <= 10000;

/** The tiers a running total has reached. */
export const tiersReached = (total = 0) => TIERS.filter((t) => total >= t.min);
export const isSupporterTotal = (total = 0) => total >= TIERS[0].min;

/** Add a donation to the record. support = { total, count, last } */
export function addDonation(support, amount) {
  const s = support || { total: 0, count: 0 };
  return { total: Math.round(((s.total || 0) + amount) * 100) / 100, count: (s.count || 0) + 1, last: amount };
}
