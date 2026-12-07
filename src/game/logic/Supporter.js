// Supporting the game: donate any amount from MIN_DONATION. Pure logic, no Phaser.
//
// Donations add up (settings.support.total, in dollars) and unlock tiers:
//   $3+   Supporter: the perks in TIERS[0]
//   $10+  play any of your birds in any game (never commons or secrets)
//   $20+  half goes to a local no-kill animal shelter, half to Heather
// The payment itself isn't wired up yet (ui/Donate.js shows a placeholder);
// dev mode can record a test donation to try the unlocks.

export const MIN_DONATION = 3;
export const QUICK_AMOUNTS = [3, 5, 10, 20];
/** Supporters earn this much more ★ from every win. */
export const SUPPORTER_STAR_BOOST = 1.25;

export const TIERS = [
  {
    id: "supporter", min: 3, title: "Supporter", emoji: "💛", color: 0xf2d16b,
    blurb: "Show your support for the creators and unlock:",
    perks: [
      "10 more background colors, or pick your own",
      "New legendary collectibles: birds on top of our cats",
      "A new secret collectible: birds on top of Avayna",
      "2 new Retreat maps: the Garden and Midnight",
      "A brand new Color Flock map with brand new colours",
      "A new House Tour map: Winter",
      "A new Nest Building map: Forest Floor",
      "A new Cage Round Up map: Night Flight",
      "A new Flocking map: Pumpkin Patch",
      "A new Birditaire card deck: Starlight",
      "+25% ★ from every win",
      "No ads, ever",
      "A chance to get your pet bird added to the game",
    ],
  },
  {
    id: "anybird", min: 10, title: "Any Bird", emoji: "🦜", color: 0x8cc66d,
    blurb: "Everything above, plus:",
    perks: ["Play any of your uncommon, rare and legendary birds in any game"],
  },
  {
    id: "shelter", min: 20, title: "Shelter Hero", emoji: "🐾", color: 0xe0735a,
    blurb: "Everything above, plus:",
    perks: ["50% goes to a local no-kill animal shelter and 50% goes to Heather"],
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
export const anyBirdTotal = (total = 0) => total >= TIERS[1].min;

/** Add a donation to the record. support = { total, count, last } */
export function addDonation(support, amount) {
  const s = support || { total: 0, count: 0 };
  return { total: Math.round(((s.total || 0) + amount) * 100) / 100, count: (s.count || 0) + 1, last: amount };
}
