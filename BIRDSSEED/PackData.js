// The BIRDSSEED pack: everything it adds, as plain data (no Phaser, no browser),
// so logic/Collection.js and the Node tests can use it.
//
// Pictures: the originals live in BIRDSSEED/Rare, BIRDSSEED/Legendary and
// BIRDSSEED/Secret; `npm run skins` makes the game-sized copies in
// BIRDSSEED/skins/ (BIRDSSEED/PackArt.js loads them). Each skin and secret
// below names its picture's file (`art`, without ".png").
//
// Nothing in the pack shows anywhere until the pack is owned (bought, or the
// website code: BIRDSSEED/Owned.js).

export const PACK = "birdsseed";
export const PACK_NAME = "BIRDSSEED";

/** The members, each with the colour of their magic (BIRDSSEED, DEBUT!) and their egg spot. */
export const MEMBERS = {
  Birda: { color: 0x3ccf6e, css: "#3ccf6e", magic: "green" },
  Birdgan: { color: 0xff8a2a, css: "#ff8a2a", magic: "orange" },
  Birdyella: { color: 0x4a9cff, css: "#4a9cff", magic: "blue" },
  Birdchae: { color: 0xff5fb0, css: "#ff5fb0", magic: "pink" },
  Birdphia: { color: 0xa64dff, css: "#a64dff", magic: "purple" },
  Birdon: { color: 0xffe02a, css: "#ffe02a", magic: "yellow" },
};
/** Hot pink, like Bird'dela's gauntlet: her magic (and Birdcole's). */
export const GAUNTLET_PINK = { color: 0xff2fa8, css: "#ff2fa8", magic: "hot pink" };

// The skins the BIRDSSEED Egg hatches (and nothing else hatches): rare and legendary.
const RARE = ["Birda", "Birdyella", "Birdgan", "Birdchae", "Birdphia", "Birdon"];
const FROOT = ["Birda", "Birdyella", "Birdgan", "Birdchae", "Birdphia"];
// the Birdy Froot skins' lines (in their Aviary cards)
const FROOT_LINES = {
  Birdphia: "Lets play some tweet or seed",
  Birdgan: "Birdy Frooty, nice and seedy",
  Birda: "oh we outta the cage tonight, tweet tweet, so we in a flock tonight tweet tweet",
  Birdchae: "and yes, seed bless even the mean birds",
  Birdyella: "Havent you chirped, im the tweeternet seed",
};
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const PACK_SKINS = [
  ...RARE.map((bird) => ({ id: `pet:${slug(bird)}:${slug(bird)}:rare`, bird, skin: bird, name: bird, tier: "rare", art: bird })),
  ...FROOT.map((bird) => ({ id: `pet:${slug(bird)}:birdy-froot-${slug(bird)}:legendary`, bird, skin: `Birdy Froot ${bird}`, name: `Birdy Froot ${bird}`, tier: "legendary", art: `Birdy Froot ${bird}`, froot: true, description: FROOT_LINES[bird] })),
].map((s) => ({ ...s, pack: PACK, eggOnly: true, key: `pet-${s.id}` }));
export const FROOT_IDS = PACK_SKINS.filter((s) => s.froot).map((s) => s.id);
export const WILD_BIRD_TOUR = "secret:bs-wild-bird-tour";
/**
 * Has this wallet earned WILD BIRD TOUR: all 5 Birdy Froot skins, really owned?
 * (Dev-mode birds, wallet.cheated, don't count: they vanish on reload.)
 */
export const earnedWildBirdTour = (wallet) => {
  const cheated = new Set(wallet?.cheated || []);
  return FROOT_IDS.every((id) => (wallet?.birds || []).includes(id) && !cheated.has(id));
};

/** The BIRDSSEED Egg: won in Grand Birdano (1 to 4, by mode). Hatches only the pack's skins above. */
export const BIRDSSEED_EGG = {
  id: "birdsseed", name: "BIRDSSEED Egg", emoji: "🥚", pack: PACK,
  odds: { common: 0, uncommon: 0, rare: 75, legendary: 25 },
};
// The BIRDSSEED Swap Egg: 3 copies of one BIRDSSEED bird (you keep one) swap for it, like
// a pet bird's Swap Egg (logic/Collection.js): it always hatches a pack skin you don't have.
export const BIRDSSEED_SWAP_EGG = {
  id: "swap-birdsseed", name: "BIRDSSEED Swap Egg", emoji: "🥚", pack: PACK, fresh: true, paint: "birdsseed",
  odds: { common: 0, uncommon: 0, rare: 75, legendary: 25 },
};

// Super Birda, Birdgan, Birdyella, Birdchae and Birdon: one for each win of BIRDSSEED, DEBUT!
// (in any order); Super Birdphia, the villain, always last.
export const DEBUT_HEROES = ["Birda", "Birdgan", "Birdyella", "Birdchae", "Birdon"];
// the Super skins' lines (in their Aviary cards)
const SUPER_LINES = {
  Birda: "Earthly and Divine",
  Birdgan: "That evil eye can see your soul.",
  Birdyella: "Some say she's from Atlantis",
  Birdchae: "Birdly Torch",
  Birdon: "Fresh off Birdatus",
  Birdphia: "She just wanted a little time off.",
};
// the Super skins' pictures (file names in BIRDSSEED/Secret)
const SUPER_ART = { Birdyella: "Super Birdyella", Birdon: "Super Birdon" };
export const debutSecretId = (bird) => `secret:bs-${slug(bird)}`;
const DEBUT_SKINS = [...DEBUT_HEROES, "Birdphia"].map((bird) => ({
  id: debutSecretId(bird), name: `Super ${bird}`, bird, art: SUPER_ART[bird] ?? `Secret ${bird}`, // (art: the picture's file name)
  found: bird === "Birdphia" ? "Beat BIRDSSEED, DEBUT! with all five members." : "Beat Birdphia in BIRDSSEED, DEBUT!",
  description: SUPER_LINES[bird],
}));

/** Which DEBUT skin a win gives: a hero you don't have yet (random), then Birdphia (null: you have all five). */
export function nextDebutSecret(owned = [], random = Math.random) {
  const heroes = DEBUT_HEROES.map(debutSecretId).filter((id) => !owned.includes(id));
  if (heroes.length) return heroes[Math.floor(random() * heroes.length) % heroes.length];
  const villain = debutSecretId("Birdphia");
  return owned.includes(villain) ? null : villain;
}

// How the named secrets are earned (BIRDSSEED/Pack.js and the mini-games)
export const BIRDDELA_WINS = 5; // Grand Birdano wins in total → Bird'dela
export const CONCUSSED_LOSSES = 10; // Grand Birdano losses in total → Concussed
export const DEBUT_LOSS_STREAK = 5; // BIRDSSEED, DEBUT! (the hiatus game) lost this many times in a row → Birdriella's run to Hiatus Station

// BIRDSSEED, ENCORE! (the custom DEBUT: your own five birds and villain) opens once you own all six DEBUT skins.
// Win it with Bird'dela on your team and she turns on everyone: the Fantastic Flock (your other four birds) has to stop her.
export const BIRDCOLE = "secret:bs-birdcole"; // (Super Bird'dela's skin: won by beating her)
export const SUPER_HEATHER = "secret:bs-super-heather"; // (… with a Heather in the Fantastic Flock)
export const BIRDDELA = "secret:bs-birddela";
export const ENCORE_TEAM = 5;
/** Every DEBUT skin (the five Super members and Super Birdphia). */
export const DEBUT_IDS = [...DEBUT_HEROES, "Birdphia"].map(debutSecretId);
/** Does this wallet open BIRDSSEED, ENCORE!: all six DEBUT skins? */
export const encoreOpen = (owned = []) => DEBUT_IDS.every((id) => owned.includes(id));

// The Fantastic Flock: once you own Birdcole AND Super Heather, every Fantastic Flock win gives the next of these four.
const FLOCK_LINES = {
  Invisibird: ["You can't see me. That's kind of the whole point.", "invisibird"],
  "Birdly Torch": ["Feather on! (Mind the feathers.)", "birdly-torch"],
  Stretchtastic: ["Can reach the top shelf. Can reach EVERY shelf.", "stretchtastic"],
  "The Rock": ["Rock solid. Ready to roll.", "the-rock"],
};
export const FANTASTIC_FLOCK = Object.keys(FLOCK_LINES).map((name) => `secret:bs-${FLOCK_LINES[name][1]}`);
/** Which Fantastic Flock bird a win gives (in order), or null: not open yet (needs Birdcole + Super Heather) or you have all four. */
export function nextFantasticSecret(owned = []) {
  if (!owned.includes(BIRDCOLE) || !owned.includes(SUPER_HEATHER)) return null;
  return FANTASTIC_FLOCK.find((id) => !owned.includes(id)) ?? null;
}

export const PACK_SECRETS = [
  ...DEBUT_SKINS,
  { id: "secret:bs-birddela", name: "Bird'dela", bird: "Bird'dela", art: "Bird'dela", description: "The baddest birds ain't in a cage.", found: `Won Grand Birdano ${BIRDDELA_WINS} times.` },
  { id: "secret:bs-birdie-brooke", name: "Birdie Brooke", bird: "Birdie Brooke", art: "Birdie Brooke", description: "Petite! EXTRA EXTRA EXTRA SMALL!", found: "Typed \"Brooke\" in Codes, then sank the microphone 10 times." },
  { id: "secret:bs-hiatus", name: "hiatus", bird: "Birdphia", art: "Hiatus", description: "On hiatus. Not participating in group activities.", found: "Lost BIRDSSEED, DEBUT!" },
  { id: "secret:bs-wild-bird-tour", name: "WILD BIRD TOUR", bird: "WILD BIRD TOUR", art: "WILD BIRD TOUR", description: "Da Fruta. Nobirdy knows you're out of control, keep your feathers up because you tweet like an animal.", found: "Collected every Birdy Froot skin." },
  { id: "secret:bs-birdly", name: "Birdly", bird: "Birdly", art: "Birdly", description: "Everything Birdly.", found: "Tapped the green tile in Grand Birdano, then cleared 10 rows of green blocks." },
  { id: "secret:bs-birdriella", name: "Birdriella", bird: "Birdon", art: "Birdriella", description: "Hands off Birdriella.", found: `Lost BIRDSSEED, DEBUT! ${DEBUT_LOSS_STREAK} times in a row, then got Birdriella to Hiatus Station.` },
  { id: BIRDCOLE, name: "Birdcole", bird: "Bird'dela", art: "Birdcole", description: "Every single night, i tweet that my feathers sitting right, I feel like birdcole", found: "Beat Super Bird'dela with the Fantastic Flock." },
  { id: SUPER_HEATHER, name: "Super Heather", bird: "Heather", art: "Super Heather", description: "The bird who saved BIRDSSEED.", found: "Beat Super Bird'dela with Heather in the Fantastic Flock." },
  ...Object.entries(FLOCK_LINES).map(([name, [description, id]]) => ({
    id: `secret:bs-${id}`, name, bird: "Heather", art: name, description, // (the Fantastic Flock are all Heathers)
    found: "Won the Fantastic Flock again after getting Birdcole and Super Heather (one new member each win).",
  })),
  { id: "secret:bs-concussed", name: "Concussed", bird: "Concussed", art: "Concussed", description: "Ow.", found: `Lost Grand Birdano ${CONCUSSED_LOSSES} times.` },
].map((s) => ({ ...s, pack: PACK, fixed: true }));

/**
 * Which pet bird's watcher / buddy spot a BIRDSSEED bird can fill (ui/Pieces.js).
 * (Every BIRDSSEED bird can also be the bird you play as, in every game.)
 *   Birdyella + Birdly → Canariana · Birdphia → Maysilee · Birda → Herbie ·
 *   Birdgan + Concussed → Butterfly · Birdchae → Wednesday · Birdon + Birdriella → Espresso ·
 *   Birdie Brooke + hiatus → Heather · Bird'dela → Puffin
 */
const COMPANION_BY_ID = {
  "secret:bs-birdly": "Canariana", "secret:bs-concussed": "Butterfly", "secret:bs-birdriella": "Espresso",
  "secret:bs-birdie-brooke": "Heather", "secret:bs-hiatus": "Heather", "secret:bs-birddela": "Puffin",
};
const COMPANION_BY_BIRD = { Birdyella: "Canariana", Birdphia: "Maysilee", Birda: "Herbie", Birdgan: "Butterfly", Birdchae: "Wednesday", Birdon: "Espresso" };
/** The pet bird whose spot this BIRDSSEED item can fill, or null. */
export const packCompanionOf = (item) => (item?.pack ? COMPANION_BY_ID[item.id] ?? COMPANION_BY_BIRD[item.bird] ?? null : null);

/**
 * The pack's secret mini-games (merged into ui/SecretGames.js SECRET_GAMES).
 * `words`: what dev mode can type in Codes to start one.
 */
export const PACK_SECRET_GAMES = {
  debut: {
    secret: null, // (each win gives the next DEBUT skin: nextDebutSecret)
    words: ["debut", "birdsseed debut", "birdphia"], pack: PACK,
    scene: "DebutScene",
    intro: { secretPic: "secret:bs-birdphia", storm: true, line: "BIRDSSEED, DEBUT!", sub: "Birdphia is trying to go on hiatus! Drag to move and shoot. Switch members to hit every health bar. Each member has 3 hearts, and she only hurts the one you're playing. Knocked-out members are back in 12 seconds." },
  },
  encore: {
    secret: null, // (no secret for a plain win: see Fantastic Flock)
    words: ["encore", "birdsseed encore"], pack: PACK,
    scene: "DebutScene",
    intro: { secretPic: "secret:bs-birdphia", storm: true, line: "BIRDSSEED, ENCORE!", sub: "BIRDSSEED needs your help! Pick five of your birds and a villain to fight, or shuffle. 💧 beats 🔥 beats 🌿 beats 🌪 beats 💧, and rarer birds hit harder." },
  },
  fantastic: {
    secret: BIRDCOLE, words: ["fantastic flock", "fantastic", "birdcole"], pack: PACK,
    scene: "DebutScene",
    intro: { secretPic: BIRDCOLE, storm: true, line: "Fantastic Flock", sub: "Super Bird'dela has all six BIRDSSEED powers! Your four birds are the Fantastic Flock. She keeps changing her type, so switch to the bird that beats it." },
  },
  brooke: {
    secret: "secret:bs-birdie-brooke", words: ["brooke", "birdie brooke", "hoops"], pack: PACK,
    scene: "BrookeHoopsScene",
    intro: { secretPic: "secret:bs-birdie-brooke", line: "Petite! EXTRA EXTRA EXTRA SMALL!", sub: "Grab the microphone, drag it, and flick it up into the hoop. Sink it 10 times before the clock runs out!" },
  },
  birdly: {
    secret: "secret:bs-birdly", words: ["birdly", "everything birdly"], pack: PACK,
    scene: "BirdlyBlocksScene",
    intro: { secretPic: "secret:bs-birdly", line: "Everything Birdly", sub: "That tile was green… now everything is. Slide and turn the falling blocks to fill whole rows. Clear 10 rows to win!" },
  },
  birdriella: {
    secret: "secret:bs-birdriella", words: ["birdriella", "hiatus station", "station"], pack: PACK,
    scene: "HiatusStationScene",
    intro: { secretPic: "secret:bs-birdriella", line: "Hands off Birdriella", sub: "Tap to hop forward, swipe to hop sideways. Get her across the roads and tracks to Hiatus Station!" },
  },
};
