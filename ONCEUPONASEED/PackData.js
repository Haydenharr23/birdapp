// Once Upon a Seed... — the second pack: everything it adds, as plain data and
// pure rules (no Phaser, no browser), so logic/Collection.js and the Node tests
// can use it. Its game is CastleCrawl (ONCEUPONASEED/CastleScene.js).
//
// Pictures: every skin and secret shows a drawn placeholder (ONCEUPONASEED/CastleArt.js)
// until its real picture is added. Drop a picture named like the skin's `art` into
// ONCEUPONASEED/Skins/ (skins) or ONCEUPONASEED/Secret/ (secrets) and run
// `npm run skins`: the game (and CastleCrawl itself) uses it from then on.
//
// Nothing in the pack shows anywhere until the pack is owned (bought, or the
// website code "QUEEN": BIRDSSEED/Owned.js ownsPack(CASTLE)).

export const CASTLE = "castle";
export const CASTLE_NAME = "Once Upon a Seed...";
export const CASTLE_GAME = "CastleCrawl";
export const CASTLE_CODE = "queen"; // website only (Settings → 🔑 Codes)
export const CASTLE_PRODUCT_ID = "com.fallingfeathers.game.onceuponaseed"; // (App Store Connect: a non-consumable)
export const CASTLE_WEB_PRICE = 6; // US$ on the website (Stripe)

const id = (slug, tier) => `pet:ca-${slug}:ca-${slug}:${tier}`;
const secretId = (slug) => `secret:ca-${slug}`;

/**
 * The skins: won in CastleCrawl (no egg hatches them: the pack works differently
 * that hatches them); never gifted. `look` is how the placeholder is drawn: an
 * emoji on a coloured disc.
 * `bird`: which bird's looks it counts as (the Aviary's bird types, the looks you can play as):
 * Heather (her four, and the Gargoyle), TreeTrunks (the blacksmith), Pearl (the baker),
 * Canariana, Wednesday (both witches), Espresso (every Dragonspresso), Maysilee (the Moss and
 * Cement Monsters), Puffin (McCarthy), Butterfly (the Stone Pterodactyl, 65 Million Seeds Ago).
 * The rest keep their own name as their bird, so they show under "Other".
 */
export const CASTLE_SKINS = [
  // the friends you free (legendary)
  { slug: "blacksmith", name: "Ye Olde Blacksmith", file: "Ye Old Blacksmith", bird: "TreeTrunks", tier: "legendary", look: ["🔨", "#c97b3a"] },
  { slug: "knighted-blacksmith", name: "Ye Knighted Blacksmith", bird: "TreeTrunks", tier: "legendary", look: ["🔨", "#7a8aa0"] },
  { slug: "baker", name: "Ye Olde Baker", file: "Ye Old Baker", bird: "Pearl", tier: "legendary", look: ["🥖", "#f0c27a"] },
  { slug: "knighted-baker", name: "Ye Knighted Baker", bird: "Pearl", tier: "legendary", look: ["🥖", "#7a8aa0"] },
  { slug: "haunted-knight", name: "Ye Olde Haunted Knight", file: "Ye Old Haunted Knight", bird: "Haunted Knight", tier: "legendary", look: ["👻", "#8fd8c8"] },
  { slug: "princess-canariana", name: "Princess Canariana", bird: "Canariana", tier: "legendary", look: ["👑", "#ffe066"] },
  { slug: "ancient-witch", name: "Ye Ancient Witch", bird: "Wednesday", tier: "legendary", look: ["🔮", "#9be8ff"] },
  { slug: "dragonspresso", name: "Dragonspresso", bird: "Espresso", tier: "legendary", look: ["🐉", "#6f8cff"] },
  { slug: "bewitched-dragonspresso", name: "Bewitched Dragonspresso", bird: "Espresso", tier: "legendary", look: ["🐉", "#7ad65a"] },
  // the monsters (rare)
  { slug: "moss-monster", name: "Moss Monster", bird: "Maysilee", tier: "rare", look: ["🌿", "#4f8a3a"] },
  { slug: "cement-monster", name: "Cement Monster", bird: "Maysilee", tier: "rare", look: ["🧱", "#9a958c"] },
  { slug: "mccarthy", name: "McCarthy", file: "Mcarthy", bird: "Puffin", tier: "rare", look: ["🍗", "#e0884a"] },
  { slug: "food-monster", name: "Food Monster", bird: "Food Monster", tier: "rare", look: ["🍝", "#e8b04a"] },
  { slug: "doom-knight", name: "Doom Knight", bird: "Doom Knight", tier: "rare", look: ["⚔️", "#5a5470"] },
  { slug: "agatha-knight", name: "Agatha Knight", bird: "Agatha Knight", tier: "rare", look: ["🛡️", "#a8708f"] },
  { slug: "stone-pterodactyl", name: "Stone Pterodactyl", bird: "Butterfly", tier: "rare", look: ["🦅", "#8c8a84"] },
  { slug: "gargoyle", name: "Gargoyle", bird: "Heather", tier: "rare", look: ["🗿", "#6e6a66"] },
].map((s) => ({ ...s, id: id(s.slug, s.tier), skin: s.name, art: s.file ?? s.name, pack: CASTLE, earned: true, key: `pet-${id(s.slug, s.tier)}` }));

/** The secrets (secret tier), each with its own line and task. */
export const CASTLE_SECRETS = [
  { slug: "doin-time", name: "Doin' Time", bird: "Heather", look: ["⛓️", "#8a7a66"], description: "Thy sentence: life, without seed.", found: "Completed Level 1 of CastleCrawl." },
  { slug: "shielded-heather", name: "Shielded Heather", bird: "Heather", look: ["🛡️", "#c0c8d8"], description: "That might help... a bit.", found: "Completed Level 2 of CastleCrawl." },
  { slug: "knight-heather", name: "Knight Heather", bird: "Heather", look: ["⚔️", "#7fe0d0"], description: "Our loyal protector.", found: "Completed Level 4 of CastleCrawl." },
  { slug: "pilloried-heather", name: "Pilloried Heather", file: "Pillored Heather", bird: "Heather", look: ["🪵", "#b0583a"], description: "How dare you abandon the princess!", found: "Abandoned the princess in CastleCrawl's tower." },
  { slug: "lit-dragonspresso", name: "Lit Dragonspresso", file: "Lit Dragonspresso Secret", bird: "Espresso", look: ["🔥", "#ff7a2a"], description: "Seems like you got burned.", found: "Got hit by Dragonspresso's fire 10 times." },
  { slug: "evil-witch", name: "Ye EVIL Witch", bird: "Wednesday", look: ["🧙", "#7a2ab0"], description: "BURN THE WITCH!", found: "Beat CastleCrawl for the first time." },
  { slug: "65-million-seeds-ago", name: "65 Million Seeds Ago", bird: "Butterfly", look: ["🦖", "#5aa83a"], description: "This bird is ancient.", found: "Beat Level 4 of CastleCrawl 5 times, then outran the T. rex through the prehistoric jungle." },
  { slug: "knights-true-face", name: "The Knights True Face", file: "Knights True Face", bird: "Haunted Knight", look: ["💀", "#8fd8c8"], description: "You've resurrected the Knight and brought him back to life! Now you see his true face.", found: "Unlocked every other skin from the Sunroom, then won it once more." },
  { slug: "ye-olde-therebirdfore", name: "Ye Olde ThereBirdfore", file: "Ye Olde There Before", bird: "ThereBirdfore", look: ["💃", "#e8b84a"], description: "She'll bring the seeds when she dances off her preens", found: "Unlocked every other skin and secret bird in Once Upon a Seed..." },
].map((s) => ({ ...s, id: secretId(s.slug), art: s.file ?? s.name, pack: CASTLE, fixed: true }));

/** This pack has no egg: every skin is won in CastleCrawl itself. (Old saves' Castle Eggs are cleared: Castle.js dropOldCastleEggs.) */
export const OLD_CASTLE_EGG_IDS = ["castle", "swap-castle"];

/** Ye Olde ThereBirdfore: unlocked by owning every other skin and secret bird in the pack. */
export const COMPLETE_SECRET = "ye-olde-therebirdfore";
export function earnedPackComplete(owned = []) {
  const have = new Set(owned);
  return [...CASTLE_SKINS, ...CASTLE_SECRETS].every((i) => i.slug === COMPLETE_SECRET || have.has(i.id));
}

export const castleItem = (slug) => CASTLE_SKINS.find((s) => s.slug === slug) ?? CASTLE_SECRETS.find((s) => s.slug === slug) ?? null;
export const castleId = (slug) => castleItem(slug)?.id ?? null;

// How the secrets are earned
export const FIRE_HITS_FOR_LIT = 10; // hits by Dragonspresso's fire, in all
export const L4_CLEARS_FOR_JUNGLE = 5; // Level 4 beaten this many times → the prehistoric jungle

/**
 * The five floors. `heather` / `party`: the skins Heather and her friends wear
 * on that floor (a friend's knighted look once the Haunted Knight has armed
 * everyone, after Level 3). `enemies`: the hall's monsters (CastleHallScene).
 */
export const LEVELS = [
  {
    n: 1, name: "The Dungeon", room: "The Armory", game: "forge", hall: "The Overgrown Cellar",
    enemies: ["moss", "cement"], boss: "cement", friend: "blacksmith", monster: "moss-monster", replay: ["cement-monster"],
    heather: "doin-time", party: [], color: 0x1c2418, floor: 0x2c3326, accent: "#9fd47a",
  },
  {
    n: 2, name: "The Kitchen", room: "The Pantry", game: "pantry", hall: "The Great Kitchen",
    enemies: ["food", "mccarthy"], boss: "mccarthy", friend: "baker", monster: "mccarthy", replay: ["food-monster"],
    heather: "shielded-heather", party: ["blacksmith"], color: 0x2a1c14, floor: 0x5a3e2a, accent: "#ffcf8a",
  },
  {
    n: 3, name: "The Royal Bedroom", room: "The Sunroom", game: "greenhouse", hall: "The Royal Bedchamber",
    enemies: ["doom", "agatha"], boss: "doom", friend: "haunted-knight", monster: "doom-knight", replay: ["agatha-knight", "knighted-blacksmith", "knighted-baker"], last: "knights-true-face",
    heather: "shielded-heather", party: ["blacksmith", "baker"], color: 0x22142a, floor: 0x5a2a44, accent: "#f0a8d8",
  },
  {
    n: 4, name: "The Tower", room: "The Princess's Cell", game: "climb", hall: "The Cursed Stair",
    enemies: ["ptero", "gargoyle"], boss: "gargoyle", friend: "princess-canariana", monster: "stone-pterodactyl", replay: ["gargoyle"],
    heather: "knight-heather", party: ["knighted-blacksmith", "knighted-baker", "haunted-knight"], color: 0x161a24, floor: 0x3a3f4a, accent: "#b8c8ff",
  },
  {
    n: 5, name: "The Dragon's Nest", room: "The Top of the Tower", game: "dragon", hall: "The Dragon's Nest",
    enemies: ["moss", "cement", "food", "mccarthy", "doom", "agatha", "ptero", "gargoyle"], boss: null, friend: null, monster: "dragonspresso", replay: [], // (Bewitched Dragonspresso is slain in the witch fight: CastleDragonScene, bewitched)
    heather: "knight-heather", party: ["knighted-blacksmith", "knighted-baker", "haunted-knight", "princess-canariana"], color: 0x2a1410, floor: 0x5a3a1a, accent: "#ffb070",
  },
];
export const levelInfo = (n) => LEVELS[Math.max(0, Math.min(LEVELS.length - 1, n - 1))];

/** A friend's helper stats in the halls: how often they attack and how hard (Heather's sword does 1). */
export const HELPERS = {
  blacksmith: { attack: "hammer", every: 1.4, damage: 0.35, emoji: "🔨" },
  "knighted-blacksmith": { attack: "hammer", every: 1.3, damage: 0.4, emoji: "🔨" },
  baker: { attack: "bread", every: 1.0, damage: 0.2, emoji: "🥖" },
  "knighted-baker": { attack: "bread", every: 0.95, damage: 0.25, emoji: "🥖" },
  "haunted-knight": { attack: "sword", every: 1.2, damage: 0.45, emoji: "🗡️" },
  "princess-canariana": { attack: "note", every: 0.9, damage: 0.2, emoji: "🎵" },
};
/** On the top floor everyone fights harder. */
export const NEST_HELPER_BOOST = 2;

// ---------- the record (settings.castle) and what each result unlocks ----------

/** Beating CastleCrawl (the witch fight) this many times → Ye Ancient Witch. */
export const FINISHES_FOR_ANCIENT_WITCH = 3;

/** A fresh record: how far you've got and what you've done. */
export const emptyRecord = () => ({ reached: 1, cleared: [], roomWins: {}, l4Clears: 0, fireHits: 0, finished: 0, introSeen: false });
export const withDefaults = (r) => ({ ...emptyRecord(), ...(r || {}), roomWins: { ...(r?.roomWins || {}) }, cleared: [...(r?.cleared || [])] });

/**
 * A room's mini-game was won. The first win of a floor's room frees its
 * friend (Level 5: slays Dragonspresso); a win once the floor has been
 * beaten (a replay) unlocks the floor's next replay skin you don't have yet.
 *   Level 4 has two room games (the climb and the song): the song frees the
 *   princess; either one, once she's free, counts as a replay.
 * Returns { record, unlock: [slugs] }.
 */
export function roomWon(record, level, owned = [], { game = null } = {}) {
  const r = withDefaults(record);
  const L = levelInfo(level);
  const has = (slug) => owned.includes(castleId(slug));
  const wins = r.roomWins[level] || 0;
  const unlock = [];
  const first = level === 5 ? "dragonspresso" : L.friend;
  const counts = level !== 4 || game === "song" || has(first); // (the climb only counts once the princess is free)
  if (counts) {
    if (!has(first)) unlock.push(first);
    else if (level === 5 || r.cleared.includes(level)) { // (a replay: the floor was already beaten once; the dragon: just slain before)
      const next = L.replay.find((slug) => !has(slug)) ?? (L.last && !has(L.last) ? L.last : null); // (`last`: only once every replay skin is yours)
      if (next) unlock.push(next);
    }
    r.roomWins = { ...r.roomWins, [level]: wins + 1 };
  }
  return { record: r, unlock };
}

/**
 * A floor was finished. The first time: its monster, and Heather's skin for
 * that floor (Level 1 → Doin' Time, 2 → Shielded Heather, 4 → Knight Heather);
 * Level 5 → Ye EVIL Witch (the whole game, beaten); the 3rd time, Ye Ancient Witch. Level 4's 5th clear sets
 * off the prehistoric jungle ({ jungle: true }).
 * Returns { record, unlock: [slugs], jungle }.
 */
const HEATHER_FOR_FLOOR = { 1: ["doin-time"], 2: ["shielded-heather"], 4: ["knight-heather"], 5: ["evil-witch"] };

/**
 * What a saved record has already earned but you don't have (the rules changed after you got there,
 * e.g. Shielded Heather moving to Level 2): Heather's skin and the monster for every floor finished,
 * Ye Ancient Witch, Lit Dragonspresso, and the two Dragonspressos by kills. Returns slugs.
 */
export function owedUnlocks(record, owned = []) {
  const r = withDefaults(record);
  const has = (slug) => owned.includes(castleId(slug));
  const owed = [];
  // floors finished: the record's list, every floor below the one you've reached (older saves), and any
  // floor 1–4 whose room game you've won (a replay from the level picker never marks the floor finished)
  const won = [1, 2, 3, 4].filter((level) => (r.roomWins?.[level] || 0) >= 1);
  const done = new Set([...r.cleared, ...won, ...Array.from({ length: Math.max(0, Math.min(5, r.reached || 1) - 1) }, (_, k) => k + 1)]);
  for (const level of done) {
    const L = levelInfo(level);
    if (L?.monster && level !== 5) owed.push(L.monster);
    owed.push(...(HEATHER_FOR_FLOOR[level] ?? []));
  }
  if ((r.finished || 0) >= FINISHES_FOR_ANCIENT_WITCH) owed.push("ancient-witch");
  if ((r.fireHits || 0) >= FIRE_HITS_FOR_LIT) owed.push("lit-dragonspresso");
  const kills = r.roomWins?.[5] || 0;
  if (kills >= 1) owed.push("dragonspresso");
  return [...new Set(owed)].filter((slug) => castleItem(slug) && !has(slug));
}

export function levelCleared(record, level, owned = []) {
  const r = withDefaults(record);
  const has = (slug) => owned.includes(castleId(slug));
  const unlock = [];
  const L = levelInfo(level);
  if (L.monster && level !== 5 && !has(L.monster)) unlock.push(L.monster);
  const heathers = HEATHER_FOR_FLOOR[level] ?? [];
  for (const slug of heathers) if (!has(slug)) unlock.push(slug);
  if (!r.cleared.includes(level)) r.cleared = [...r.cleared, level].sort();
  if (level < 5) r.reached = Math.max(r.reached, level + 1);
  let jungle = false;
  if (level === 4) {
    r.l4Clears = (r.l4Clears || 0) + 1;
    jungle = r.l4Clears >= L4_CLEARS_FOR_JUNGLE && !has("65-million-seeds-ago");
  }
  if (level === 5) {
    r.finished = (r.finished || 0) + 1;
    if (r.finished >= FINISHES_FOR_ANCIENT_WITCH && !has("ancient-witch")) unlock.push("ancient-witch");
  }
  return { record: r, unlock, jungle };
}

/** Dragonspresso's fire hit Heather. The FIRE_HITS_FOR_LIT-th hit (in all) → Lit Dragonspresso. */
export function fireHit(record, owned = []) {
  const r = withDefaults(record);
  r.fireHits = (r.fireHits || 0) + 1;
  const unlock = r.fireHits >= FIRE_HITS_FOR_LIT && !owned.includes(castleId("lit-dragonspresso")) ? ["lit-dragonspresso"] : [];
  return { record: r, unlock };
}

// ---------- a run through the castle ----------

/**
 * The steps of the whole tale, in order. Each level starts at its "witch"
 * step (CastleScene's level picker starts there).
 *   tale:   a storybook / talking scene (CastleTaleScene, by its id)
 *   hall:   the hall fight (CastleHallScene)
 *   room:   a room's mini-game (by its scene key)
 *   choice: the tower's choice (CastleTaleScene "choice")
 */
export const STEPS = [
  { tale: "intro", level: 1 },
  { tale: "cell", level: 1 },
  { tale: "witch-1", level: 1, start: 1 },
  { hall: 1, level: 1 },
  { tale: "to-1", level: 1 },
  { tale: "in-1", level: 1 },
  { room: "CastleForgeScene", level: 1 },
  { tale: "blacksmith", level: 1, clear: 1 },
  { tale: "witch-2", level: 2, start: 2 },
  { hall: 2, level: 2 },
  { tale: "to-2", level: 2 },
  { tale: "in-2", level: 2 },
  { room: "CastlePantryScene", level: 2 },
  { tale: "baker", level: 2, clear: 2 },
  { tale: "witch-3", level: 3, start: 3 },
  { hall: 3, level: 3 },
  { tale: "to-3", level: 3 },
  { tale: "in-3", level: 3 },
  { room: "CastleGreenhouseScene", level: 3 },
  { tale: "knight", level: 3, clear: 3 },
  { tale: "witch-4", level: 4, start: 4 },
  { hall: 4, level: 4 },
  { tale: "to-4", level: 4 },
  { room: "CastleClimbScene", level: 4, half: 1 },
  { tale: "choice", level: 4 },
  { tale: "in-4", level: 4 },
  { room: "CastleSongScene", level: 4 },
  { tale: "canariana", level: 4 },
  { room: "CastleClimbScene", level: 4, half: 2, clear: 4 },
  { tale: "witch-5", level: 5, start: 5 },
  { hall: 5, level: 5 },
  { tale: "to-5", level: 5 },
  { room: "CastleDragonScene", level: 5 },
  { tale: "betrayal", level: 5 },
  { room: "CastleWitchScene", level: 5, clear: 5 },
  { tale: "ending", level: 5 },
];
/** Where a level starts (its witch briefing); level 1 from the very beginning of the book. */
export const levelStart = (level) => (level <= 1 ? 0 : STEPS.findIndex((s) => s.start === level));

/** The skins the party wears on a level (Heather first). */
export const partyFor = (level) => {
  const L = levelInfo(level);
  return { heather: L.heather, friends: [...L.party] };
};

/**
 * How hard a floor's hall is: more monsters, tougher and quicker, each floor
 * harder than the last. hearts: Heather's hearts (armour adds some).
 */
export const hallTuning = (level, D = CASTLE_LEVELS[0]) => ({
  waves: [3, 3, 4, 4, 5][level - 1],
  perWave: [4, 5, 6, 7, 9][level - 1] + D.perWave,
  hp: [1, 1.25, 1.55, 1.85, 2.2][level - 1] * D.hp,
  speed: [1, 1.08, 1.16, 1.25, 1.32][level - 1] * D.speed,
  hearts: [4, 5, 5, 6, 6][level - 1], // (CastleBase.addHearts applies the level: Cockatiel one fewer, Cockatoo 3 for the whole tower)
  swing: [1, 1.15, 1.15, 1.35, 1.35][level - 1], // Heather's sword damage (armour, then knighthood)
});

/**
 * CastleCrawl's four levels (Home → CastleCrawl → Level; settings.castleLevel). Canary is the game as it
 * always was; each bird after it is harder everywhere. Multipliers apply to the scenes' own numbers:
 *   halls: monsters' hp / speed / how many a wave, Heather's hearts, how much a hit costs, how often
 *     McCarthy throws and how many may throw at once, kills to refill hearts, seconds to regrow a heart;
 *   rooms: time (Pantry's clock, the Forge's hot spots, the Sunroom's plants: less is harder), pace
 *     (the climb's run, the song's notes, the Sunroom's requests), Dragonspresso's fire and strike timer,
 *     the witch's health, her bolts, and the arrow timers.
 */
export const CASTLE_LEVELS = [
  { id: "parakeet", bird: "Canary", hp: 1, speed: 1, perWave: 0, hearts: 0, hit: 0.5, throwEvery: 1, throwers: 1, heal: [2, 3], regen: 9, time: 1, pace: 1, fire: 1, keyTime: 1, witchHp: 1, extraItems: 0,
    kinks: 12, plants: 30, deadLimit: 3, strikes: 10, lockKeys: 3, dragonKeys: 5, freeze: 0, tower: false },
  { id: "conure", bird: "Parakeet", hp: 1.12, speed: 1.05, perWave: 1, hearts: 0, hit: 0.5, throwEvery: 0.9, throwers: 1, heal: [3, 3], regen: 11, time: 0.92, pace: 1.05, fire: 0.92, keyTime: 0.92, witchHp: 1.1, extraItems: 0,
    kinks: 13, plants: 32, deadLimit: 3, strikes: 11, lockKeys: 3, dragonKeys: 6, freeze: 0, tower: false },
  { id: "cockatiel", bird: "Cockatiel", hp: 1.28, speed: 1.1, perWave: 2, hearts: -1, hit: 1, throwEvery: 0.8, throwers: 2, heal: [3, 4], regen: 13, time: 0.84, pace: 1.1, fire: 0.84, keyTime: 0.84, witchHp: 1.22, extraItems: 1,
    kinks: 14, plants: 34, deadLimit: 2, strikes: 12, lockKeys: 4, dragonKeys: 6, freeze: 0, tower: false },
  // Cockatoo: 3 hearts for the whole tower (they carry from hall to room to hall and never refill; lose them all and the floor starts again),
  // and a friend that's hit is frozen for 3 seconds
  { id: "macaw", bird: "Cockatoo", hp: 1.45, speed: 1.16, perWave: 3, hearts: 0, hit: 1, throwEvery: 0.7, throwers: 2, heal: null, regen: null, time: 0.76, pace: 1.16, fire: 0.76, keyTime: 0.76, witchHp: 1.35, extraItems: 1,
    kinks: 15, plants: 36, deadLimit: 2, strikes: 13, lockKeys: 4, dragonKeys: 7, freeze: 3, tower: true },
];
export const castleLevelInfo = (id) => CASTLE_LEVELS.find((l) => l.id === id) ?? CASTLE_LEVELS[0];

/** The prehistoric jungle (65 Million Seeds Ago): the secret mini-game (ui/SecretGames.js). */
export const CASTLE_SECRET_GAMES = {
  jungle: {
    secret: secretId("65-million-seeds-ago"), words: ["jungle", "65 million seeds ago", "prehistoric"], pack: CASTLE,
    scene: "CastleJungleScene",
    intro: { secretPic: secretId("65-million-seeds-ago"), line: "65 Million Seeds Ago", sub: "Thou hast climbed that tower so oft, the stones remember an older age… Run through the prehistoric jungle! Jump the logs, duck the vines, and outrun the T. rex for 1,500 m." },
  },
};
