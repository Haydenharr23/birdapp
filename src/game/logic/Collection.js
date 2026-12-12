// The bird collection: tiers, eggs and secrets. Pure logic, no Phaser.
//
// Tiers:
//   common     — the drawn Birdination birds (logic/Birdination.js), and
//                their colour morphs (VARIANTS: Lutino Cockatiel…)
//   uncommon   — drawn birds marked `tier: "uncommon"` (Kiwi, Shoebill…), plus…
//   legendary  — also the Rainbow Lorikeet and the Cartoon pet birds (drawn, but legendary)
//   uncommon / rare / legendary — the pet birds, one entry per picture in
//                "Unlockable Skins/<Tier>/" (see ui/PetArt.js)
//   secret     — special versions only earned by doing something (SECRETS
//                below). They are never in any egg.
//
// Three eggs, each with its own price and odds. Pricier eggs are likelier to
// hatch rare and legendary birds. A tier with no birds in it yet is skipped
// and its share spread over the others.

import { BARN_BIRDS, BIRDS, VARIANTS } from "./Birdination.js";
import { BIRDSSEED_EGG, BIRDSSEED_SWAP_EGG, PACK, PACK_SECRETS } from "../../../BIRDSSEED/PackData.js";
import { CASTLE_SECRETS } from "../../../ONCEUPONASEED/PackData.js";
import { MULTIVERSAL_EGG, TIMELINE_SECRETS } from "../../../TIMELINES/PackData.js";

export const TIERS = ["common", "uncommon", "rare", "legendary"];
export const TIER_INFO = {
  common: { name: "Common", color: 0x9aa3ad, css: "#9aa3ad" },
  uncommon: { name: "Uncommon", color: 0x5ab85a, css: "#5ab85a" },
  rare: { name: "Rare", color: 0x3a8ae8, css: "#3a8ae8" },
  legendary: { name: "Legendary", color: 0xf2b81a, css: "#f2b81a" },
  secret: { name: "Secret", color: 0xb04ad8, css: "#b04ad8" },
};

export const EGGS = [
  { id: "speckled", name: "Speckled Egg", emoji: "🥚", cost: 300, odds: { common: 80, uncommon: 16.5, rare: 3.5, legendary: 0 } },
  { id: "golden", name: "Golden Egg", emoji: "🌟", cost: 900, odds: { common: 45, uncommon: 35, rare: 19, legendary: 1 } },
  { id: "rainbow", name: "Rainbow Egg", emoji: "🌈", cost: 2000, odds: { common: 0, uncommon: 40, rare: 55, legendary: 5 } },
];
/** Standard eggs come in packs: buy 1, 3 or 5 at a time into the Incubator. */
export const EGG_PACKS = [1, 3, 5];

// The pet birds, and which game each one stars in
export const PET_BIRDS = ["Heather", "Canariana", "Wednesday", "Herbie", "Maysilee", "TreeTrunks", "Espresso", "Pearl", "Puffin", "Butterfly"];
// The name a player sees in sentences and labels, where it isn't the bird's id
// above. Unlockable names (looks, duos, eggs) keep the short name, and so do
// ids, picture file names and saves ("pet:canariana:…").
export const BIRD_DISPLAY = { Canariana: "Canariana Grande" };
export const birdName = (bird) => BIRD_DISPLAY[bird] ?? bird;
/** The order birds are listed in within each Aviary tier. */
export const AVIARY_ORDER = ["Heather", "Canariana", "Espresso", "Puffin", "TreeTrunks", "Herbie", "Maysilee", "Wednesday", "Butterfly", "Pearl"];
/**
 * A tier's birds in Aviary order (pure, stable): by pet bird (AVIARY_ORDER),
 * then everything that isn't one (common birds, secrets like Birdmantha or
 * Egg) at the end, each kind keeping its own order.
 */
export function aviarySort(list) {
  const rank = (i) => { const k = AVIARY_ORDER.indexOf(i.bird); return k < 0 ? AVIARY_ORDER.length : k; };
  return list.map((item, n) => ({ item, n })).sort((a, b) => rank(a.item) - rank(b.item) || a.n - b.n).map((x) => x.item);
}
/** A witch look of any bird (Witchspresso, Witcherbie, Witchsilee, Hexther…): playable in Bubble Bird Pop, and 5 wins in a row as one brings La Bruja. */
export const WITCHY = /witch|hex|bruja/i;
export const isWitchLook = (item) => !!item?.bird && item.tier !== "secret" && WITCHY.test(item.name ?? "");

/**
 * Bird eggs: one per pet bird, never sold on their own (a Magic Egg gives a random one). Each daily puzzle (logic/Daily.js)
 * gives one for finishing it (mistakes are fine). It hatches only that bird's pictures,
 * uncommon to legendary (never secrets), with far better legendary odds than
 * any standard egg. Pictures marked "[egg]" in their file name are egg-only:
 * they hatch from their bird's egg and never from a standard egg.
 * A repeat pays BIRD_EGG_REFUND ★ instead.
 */
export const BIRD_EGG_REFUND = 500;
export const BIRD_EGGS = PET_BIRDS.map((bird) => ({
  id: `bird-${bird.toLowerCase()}`, bird, name: `${bird} Egg`, emoji: "🥚",
  odds: { common: 0, uncommon: 55, rare: 33, legendary: 12 },
}));
/**
 * Swap eggs: trade SWAP_COPIES copies of one pet bird's picture (you keep one)
 * for that bird's swap egg. It always hatches a picture of that bird you don't
 * have yet (eggPool `fresh`), so it's only offered while there is one left.
 */
export const SWAP_COPIES = 3;
export const SWAP_EGGS = PET_BIRDS.map((bird) => ({
  id: `swap-${bird.toLowerCase()}`, bird, name: `${bird} Swap Egg`, emoji: "🥚", fresh: true, paint: `bird-${bird.toLowerCase()}`,
  odds: { common: 0, uncommon: 55, rare: 33, legendary: 12 },
}));
export const swapEggFor = (bird) => SWAP_EGGS.find((e) => e.bird === bird) ?? null;
/** The swap egg a card trades for: its pet bird's Swap Egg, or for a pack's bird that pack's Swap Egg. */
export const swapEggOf = (item) => (item?.pack === PACK ? BIRDSSEED_SWAP_EGG : item?.pack ? null : swapEggFor(item?.bird)); // (Once Upon a Seed...: no eggs)
/** Can this card be swapped (with enough copies)? Pet bird pictures and the packs' birds: no common birds, no secrets. */
export const isSwappable = (item) => !!item && (item.pack ? item.pack === PACK : PET_BIRDS.includes(item.bird)) && item.tier !== "secret" && item.tier !== "common";
// The pack egg: the BIRDSSEED Egg (BIRDSSEED/PackData.js, won in Grand Birdano) hatches only that pack's skins.
// (Once Upon a Seed... has no egg: its skins are all won in CastleCrawl. A Tear Through Timelines' Multiversal Egg
// is won by replaying its levels: TIMELINES/PackData.js MULTIVERSAL_EGG.)
/**
 * The Cracked Egg: won only for a perfect game (no mistakes) in a Quick shuffle (ui/Points.js earnPoints).
 * It isn't sold. Opened, it gives (CRACKED_ODDS): a common bird 25%, nothing 25%,
 * a rare bird 0.5%, a legendary bird 0.1%, and otherwise (49.4%) CRACKED_STARS ★.
 * It draws from the same birds as a standard egg; a tier with nothing to give pays the ★ instead.
 */
export const CRACKED_STARS = 50;
export const CRACKED_ODDS = { common: 0.25, nothing: 0.25, rare: 0.005, legendary: 0.001 }; // (the rest: ★)
export const CRACKED_EGG = { id: "cracked", name: "Cracked Egg", emoji: "🥚", cracked: true, odds: { common: 0, uncommon: 0, rare: 0, legendary: 0 } };
/** Roll a Cracked Egg: { kind: "bird", item } | { kind: "nothing" } | { kind: "stars", stars }. */
export function rollCracked(items, random = Math.random, opts) {
  const r = random();
  let at = 0;
  for (const [kind, p] of Object.entries(CRACKED_ODDS)) {
    at += p;
    if (r >= at) continue;
    if (kind === "nothing") return { kind };
    const pool = eggPool({}, items, opts).filter((i) => i.tier === kind);
    if (pool.length) return { kind: "bird", item: pool[Math.floor(random() * pool.length)] };
    break; // (no birds of that tier: the ★ instead)
  }
  return { kind: "stars", stars: CRACKED_STARS };
}
export const ALL_EGGS = [...EGGS, ...BIRD_EGGS, ...SWAP_EGGS, BIRDSSEED_EGG, BIRDSSEED_SWAP_EGG, MULTIVERSAL_EGG, CRACKED_EGG];

/**
 * The Magic Egg: the 4th egg in the Aviary. It never sits in the Incubator
 * itself: buying one puts a random bird egg there instead (logic/Wallet.js
 * buyMagicEgg), and each one has a MAGIC_EGG_SECRET_CHANCE of the "Egg" secret.
 */
export const MAGIC_EGG = { id: "magic", name: "Magic Egg", emoji: "🔮", cost: 8500 };
export const MAGIC_EGG_SECRET = "secret:egg";
export const MAGIC_EGG_SECRET_CHANCE = 1 / 4; // (bought Magic Eggs only: never a prize, daily or pack egg)
export const eggById = (id) => ALL_EGGS.find((e) => e.id === id) ?? EGGS[0];

/**
 * The items an egg can hatch: a bird egg, only its bird's pets; a standard egg,
 * everything but egg-only pictures. Supporter birds hatch only with
 * { supporter: true } (callers pass isSupporter()); a look that needs a secret
 * (`needsSecret`, e.g. Sad Puffin needs Lovin) only once `owned` has it.
 */
export const eggPool = (egg, items, { supporter = false, owned = [] } = {}) => {
  const pool = items.filter((i) => i.tier !== "secret" && (supporter || !i.supporterOnly)
    && (!i.needsSecret || owned.includes(i.needsSecret)) // (Sad Puffin hatches only once you have Lovin)
    && (egg.pack ? i.pack === egg.pack && !i.noEgg // (a pack's egg: only that pack's skins, and no other egg hatches them)
      : !i.pack && (egg.bird ? (i.bird ?? i.eggBird) === egg.bird && i.tier !== "common" : !i.eggOnly)));
  if (!egg.fresh) return pool;
  // a swap egg: only birds you don't have (if you've since got them all, it hatches like a plain bird egg)
  const fresh = pool.filter((i) => !owned.includes(i.id));
  return fresh.length ? fresh : pool;
};
/** The pictures of a pet bird a swap egg could still give you (none: don't offer the swap). */
export const freshFor = (bird, items, opts = {}) => eggPool({ bird }, items, opts).filter((i) => !(opts.owned ?? []).includes(i.id));
/** The birds a card's swap egg could still hatch (ones you don't have). */
export const freshForItem = (item, items, opts = {}) => (item?.pack ? eggPool({ pack: item.pack }, items, opts).filter((i) => !(opts.owned ?? []).includes(i.id)) : freshFor(item?.bird, items, opts));
export const GAME_BIRDS = {
  nest: "Canariana",
  bubble: "Wednesday",
  seedrush: "Herbie",
  retreat: "Maysilee",
  colorflock: "TreeTrunks",
  housetour: "Espresso",
  flocking: "Puffin", // (watching from the bottom corner)
};
export const GAME_NAMES = {
  nest: "Nesting", bubble: "Bubble Bird Pop", seedrush: "Seed Rush", retreat: "Retreat",
  colorflock: "Color Flock", housetour: "House Tour", birddoku: "Birddoku", preening: "Preening",
  flocking: "Flocking", roundup: "Cage Round Up", birditaire: "Birditaire", birdination: "Birdination",
};
/**
 * The tier a win needs to count toward a game's duo (what earnPoints reports):
 * Cockatiel or harder (tier 3) everywhere. (Nesting used to need Cockatoo.)
 */
export const HARD_TIER = { nest: 3, bubble: 3, seedrush: 3, retreat: 3, colorflock: 3, housetour: 3, flocking: 3, birdination: 3, birditaire: 3 };
// Each game's own bird, as the daily eggs and the watchers have them
// (logic/Daily.js): its "Heather and <bird>" is won in that game.
// (Birddoku and Preening are every bird's; Cage Round Up is Heather's own.)
export const STREAK_BIRDS = { ...GAME_BIRDS, flocking: "Puffin", birdination: "Pearl", birditaire: "Butterfly" };
export const STREAK_TO_UNLOCK = 3; // wins in a row of one game, any level → Heather and that game's bird
export const HARD_WINS_PER_SECRET = 3; // Cockatiel-or-harder wins (in total) of a game → another of its bird's duos
export const ANGER_TO_UNLOCK = 5; // losses in a row (any games) → the SCP: H1128 battle (ui/SecretGames.js)

/**
 * Every secret and how it's earned. No hints for locked secrets, on purpose;
 * `description` and `found` (how you earned it) only show on a secret's card
 * once you own it (descriptionOnly: no ✨ or tier line). `art` is
 * its picture's file name in "Unlockable Skins/Secret/" (matched ignoring
 * case, spaces and punctuation). Only secrets whose picture exists are shown
 * in the Aviary or handed out (ui/PetArt.js), so dropping in a new file like
 * "Wednesday Secret.png" switches that one on. `trigger: false` = no way to
 * earn it yet.
 */
// Every bird's duo ("<Bird> and <another bird>"): won with Cockatiel-or-harder wins of
// that bird's own game (HARD_WINS_PER_SECRET each). The picture is
// "<Bird> Secret <Other>.png". A bird with two duos gets them one after the other.
export const DUOS = [
  { id: "secret:hard-nest", game: "nest", bird: "Canariana", with: "Canariana", art: "Canariana Secret Canariana" },
  { id: "secret:hard-bubble", game: "bubble", bird: "Wednesday", with: "Maysilee", art: "Wednesday Secret Maysilee" },
  { id: "secret:hard-seedrush", game: "seedrush", bird: "Herbie", with: "Puffin", art: "Herbie Secret Puffin" },
  { id: "secret:herbie-duo-2", game: "seedrush", bird: "Herbie", with: "Maysilee", art: "Herbie Secret 2" },
  { id: "secret:hard-retreat", game: "retreat", bird: "Maysilee", with: "Herbie", art: "Maysilee Secret Herbie" },
  { id: "secret:hard-colorflock", game: "colorflock", bird: "TreeTrunks", with: "Puffin", art: "TreeTrunks Secret Puffin" },
  { id: "secret:hard-housetour", game: "housetour", bird: "Espresso", with: "Wednesday", art: "Espresso Secret Wednesday" },
  { id: "secret:hard-flocking", game: "flocking", bird: "Puffin", with: "Wednesday", art: "Puffin Secret Wednesday" },
  { id: "secret:hard-birdination", game: "birdination", bird: "Pearl", with: "Herbie", art: "Pearl Secret Herbie" },
  { id: "secret:hard-birditaire", game: "birditaire", bird: "Butterfly", with: "Herbie", art: "Butterfly Secret Herbie" },
];
export const SECRETS = [
  // fixed: earned by its own easter egg, task or mini-game (ui/SecretGames.js), never part of a pool (below).
  // `placeholder`: in the game before its picture exists (a file named like `art` in "Unlockable Skins/Secret/" switches it in).
  // `nameFont`: the name is shown in its own font on the bird's card.
  { id: "secret:sabrina-espresso", name: "MiEspresso", bird: "Espresso", fixed: true, found: "Tapped House Tour's back door three times in a row, then survived 5 turns in Sabrina's dark house.", art: "Sabrina Espresso Secret",
    description: "She leaves quite an impression, some say she knows a way in that isn't the front door. Take her House Tour, she'll fly you to the first, second, third floor." },
  { id: "secret:hateful-heather", name: "Hateful Heather", bird: "Heather", fixed: true, found: "Woke Hateful Heather on the title screen.", art: "Hateful Heather Secret", description: "Some say if you wait long enough on the title screen, she shows her true face." },
  // typing "twin" in the codes box (ui/TwinEgg.js), then beating her storm; `description` replaces the usual card text entirely
  { id: "secret:birdmantha", name: "Birdmantha", bird: "Birdmantha", fixed: true, found: "Typed \"twin\" in Codes, then made it through Birdmantha's lightning storm in Color Flock.", art: "Birdmantha", description: "The Wicked Jezebel.", descriptionOnly: true },
  // the gravestone outside House Tour's house (every 5th game)
  { id: "secret:feather", name: "Feather", bird: "Feather", fixed: true, found: "Tapped the gravestone outside House Tour's house.", art: "Feather", description: "🌼 Feather\nRIP 03-28-26 🌼", descriptionOnly: true },
  { id: "secret:heather-1", name: "SCP: H1128", bird: "Heather", fixed: true, found: "Lost 5 games in a row, then beat Hateful Heather in battle.", art: "Heather Secret 1", description: "Oh god what is that. How could you unleash such horrors on this world?" },
  { id: "secret:la-bruja", name: "La Bruja", bird: "Wednesday", fixed: true, found: "Won 5 games in a row as a witch, then beat Wednesday in her witch duel.", art: "Wednesday Secret", description: "It's been Wednesday all along." },
  { id: "secret:herbie-2", name: "Big Mama", bird: "Herbie", fixed: true, found: "Set off 3 orb seeds at once in Seed Rush, then scored 5,000 points inside Big Mama's stomach.", art: "Herbie Secret 3", description: "Must. Go. On. Diet.\nNo. More. MILLET!" },
  { id: "secret:treetrunks-1", name: "ElectTrunks", bird: "TreeTrunks", fixed: true, found: "Got zapped by the storm 3 times in a row in Color Flock, then beat TreeTrunks' night-time Color Flock.", art: "TreeTrunks Secret", description: "Where's your hammer??" },
  { id: "secret:canariana-1", name: "Baldnary", bird: "Canariana", fixed: true, found: "Used a strawberry in 3 combos in Nesting, then saved 10 berries from Espresso.", art: "Canariana Secret", description: "Oh my seed! She's bald! She's bald and she's torturing birds who have feathers!" },
  { id: "secret:maysilee-3", name: "Maysisourus", bird: "Maysilee", fixed: true, found: "Bumped 3 dinosaur statues in a row in Retreat, then found Maysilee 10 times in hide-and-seek.", art: "Maysilee Secret 3", description: "Rawr. This bird has de-evolved back to its roots." },
  { id: "secret:butterfly-1", name: "JokerFly", bird: "Butterfly", fixed: true, found: "Placed a joker in Birditaire, then scored 10,000 points in Butterfly's pinball.", art: "Butterfly Secret 1", description: "Ye olde Jester." },
  { id: "secret:puffin-1", name: "Lovin", bird: "Puffin", fixed: true, found: "Let the flock fly off in Flocking without tapping once, then beat Puffin's light memory game.", art: "Puffin Secret 1", description: "What a social butterfly! How dare you separate him from the flock?" },
  { id: "secret:pearl-1", name: "Pearl", bird: "Pearl", fixed: true, found: "Answered \"Pearl\" when the axe came out in Birdination, then named 10 birds in Pearl's Barn.", art: "Pearl Secret 1", nameFont: "pearl", description: "I'm a flocking seed! The whole aviary's gonna know my name!" },
  { id: "secret:lorikeet", name: "Lori the Lorikeet", bird: "Lorikeet", fixed: true, found: "Typed \"lorikeet\" in Codes, then found all 6 of Lori's cats.", art: "Lorikeet", description: "Her elevator definitely goes all the way to the top." },
  // typing "ginger" in the codes box, then beating her Cage Round Up (ui/SecretGames.js)
  { id: "secret:birdrielle", name: "Birdrielle", bird: "Birdrielle", fixed: true, found: "Typed \"ginger\" in Codes, then flew Birdrielle through all 10 perches to the cage.", art: "Birdrielle", description: "Hate your miserable job? She'll help you get a new one! Birdrielle is cool like that." },
  // finding Espresso behind House Tour's coffee machine (a very rare hiding spot); no mini-game
  { id: "secret:espresso-bean", name: "Espresso Bean", bird: "Espresso", fixed: true, art: "Espresso Bean", found: "Found Espresso hiding behind the periwinkle coffee machine in House Tour's kitchen.", description: "That morning coffee, brewed it for ya." },
  // a 1 in 4 chance with every Magic Egg bought in the Aviary (never a free one) (MAGIC_EGG above)
  { id: "secret:egg", name: "Egg", bird: "Egg", fixed: true, found: "Bought a Magic Egg, and it was just an egg.", art: "Egg", description: "egg.", descriptionOnly: true },
  // tapping a rock 10 times in a row on Nesting's Forest Floor, or typing "rock" in the codes box, then the mall game (ui/SecretGames.js)
  { id: "secret:hh24", name: "HH24", bird: "Heather", fixed: true, found: "Tapped a rock 10 times in a row on Nesting's Forest Floor (or typed \"rock\" in Codes), then found the right Heather in the shopping bags 10 times.", art: "HH24", description: "Let's go chirping. I'll buy a seed bag." },
  ...DUOS.map(({ with: other, ...d }) => ({
    ...d, name: d.name ?? `${d.bird} and ${other}`,
    found: `Beat ${GAME_NAMES[d.game]} on Cockatiel or harder ${HARD_WINS_PER_SECRET} times.`,
  })),
  // "Heather and <bird>": each one won in its own bird's game (fixed: never a random pick from a pool)
  ...Object.entries(STREAK_BIRDS).map(([game, bird]) => ({
    id: `secret:streak-${game}`, name: `Heather and ${bird}`, bird: "Heather", art: `Heather Secret ${bird}`, game, fixed: true,
    found: `Won ${GAME_NAMES[game]} ${STREAK_TO_UNLOCK} times in a row.`,
  })),
  // the BIRDSSEED pack's secrets (BIRDSSEED/PackData.js): only shown once the pack is owned
  ...PACK_SECRETS,
  // Once Upon a Seed...'s secrets (ONCEUPONASEED/PackData.js): only shown once that pack is owned
  ...CASTLE_SECRETS,
  // A Tear Through Timelines' Heathers (TIMELINES/PackData.js): only shown once that pack is owned
  ...TIMELINE_SECRETS,
];
export const secretById = (id) => SECRETS.find((s) => s.id === id);

/**
 * Secret pools: a secret's type is the first bird in its name ("Herbie and
 * Maysilee" is a Herbie). Every secret of a type shares that type's way of
 * being earned, and earning it gives a random one of that type you don't have
 * yet. So every 3rd Cockatiel-or-harder win of Seed Rush gives Herbie and Puffin
 * or Herbie and Maysilee (whichever you don't have); any 3-in-a-row gives one of the "Heather and …"s.
 * Secrets with their own easter egg or task (`fixed`) are never in a pool.
 */
export const secretPool = (id) => {
  const s = secretById(id);
  if (!s || s.fixed) return s ? [s.id] : [];
  return SECRETS.filter((x) => !x.fixed && x.bird === s.bird).map((x) => x.id);
};

/** The secret an earned trigger gives: a random one from its pool you don't own and that has a picture (null: none left). */
export function pickSecret(id, owned = [], hasArt = () => true, random = Math.random) {
  const left = secretPool(id).filter((x) => !owned.includes(x) && hasArt(x));
  return left.length ? left[Math.floor(random() * left.length) % left.length] : null;
}

/**
 * The whole collection as one list of { id, name, tier, bird?, key? }.
 * pets: [{ id, name, tier, bird, key }] from ui/PetArt.js (empty in tests).
 * hasArt(secretId): only secrets it says yes to are included.
 */
export function collection(pets = [], hasArt = () => true) {
  const drawn = BIRDS.map((b) => ({ id: b.id, name: b.name, tier: b.tier ?? "common", key: `bn-${b.id}`, drawn: true }));
  // (a Cartoon pet bird also hatches from that bird's own egg: eggBird, so it isn't treated as one of that bird's pictures anywhere else)
  const morphs = VARIANTS.map((v) => ({ id: v.id, name: v.name, tier: v.tier ?? "common", key: `bn-${v.id}`, drawn: true, variantOf: v.base,
    ...(v.name.startsWith("Cartoon ") ? { eggBird: v.name.slice("Cartoon ".length) } : {}) }));
  const known = pets.filter((p) => TIERS.includes(p.tier) && p.tier !== "common");
  const secrets = SECRETS.filter((s) => hasArt(s.id)).map((s) => ({ ...s, tier: "secret" }));
  return [...drawn, ...morphs, ...known, ...BARN_ITEMS, ...secrets];
}

/**
 * Pearl's barn birds (logic/Birdination.js BARN_BIRDS): rare, and egg-only —
 * they hatch from Pearl's egg (with his pictures), never from a standard egg.
 */
export const BARN_ITEMS = BARN_BIRDS.map((b) => ({ id: `barn:${b.id}`, name: b.name, tier: "rare", bird: "Pearl", eggOnly: true, barn: true, key: `bn-${b.id}` }));

/** What each tier really pays out with this egg: only tiers that have birds; shares sum to 1. */
export function eggOdds(egg, items, opts) {
  const pool = eggPool(egg, items, opts);
  const have = TIERS.filter((t) => egg.odds[t] > 0 && pool.some((i) => i.tier === t));
  const total = have.reduce((s, t) => s + egg.odds[t], 0);
  return Object.fromEntries(have.map((t) => [t, egg.odds[t] / total]));
}

/** Roll a tier, then a bird from it. Secrets are never in the pool. */
export function rollEgg(egg, items, random = Math.random, opts) {
  const odds = eggOdds(egg, items, opts);
  let r = random(), tier = Object.keys(odds).at(-1);
  for (const [t, p] of Object.entries(odds)) { if (r < p) { tier = t; break; } r -= p; }
  const pool = eggPool(egg, items, opts).filter((i) => i.tier === tier);
  return pool[Math.floor(random() * pool.length)];
}

/** Has the wallet got this one? */
export const owns = (wallet, id) => wallet.birds.includes(id);

/** Add a secret (or any bird) to the wallet once. Returns { wallet, isNew }. */
export function grant(wallet, id) {
  if (wallet.birds.includes(id)) return { wallet, isNew: false };
  return { wallet: { ...wallet, birds: [...wallet.birds, id], counts: { ...(wallet.counts || {}), [id]: 1 } }, isNew: true };
}
