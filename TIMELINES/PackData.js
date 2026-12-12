// A Tear Through Timelines — the third pack: everything it adds, as plain data
// and pure rules (no Phaser, no browser), so logic/Collection.js and the Node
// tests can use it. Its game is the Castle at the End of All Things
// (TIMELINES/RiftHallScene.js): ten rifts to ten timelines, five mini-games in
// each, and the story in between (TIMELINES/Story.js).
//
// Pictures: every skin, character, artifact and the rift itself shows a drawn
// placeholder (TIMELINES/RiftArt.js) until its real picture is added. Drop a
// picture named like the skin's `art` into TIMELINES/Secret/ (or a character /
// the rift into TIMELINES/Assets/, e.g. "rift.png") and run `npm run skins`.
//
// Nothing in the pack shows anywhere until the pack is owned (bought, or the
// website code "RIFT": BIRDSSEED/Owned.js ownsPack(TIMELINES)).

export const TIMELINES = "timelines";
export const TIMELINES_NAME = "A Tear Through Timelines";
export const TIMELINES_GAME = "The End of All Things";
export const TIMELINES_CODE = "rift"; // website only (Settings → 🔑 Codes)
export const TIMELINES_PRODUCT_ID = "com.fallingfeathers.game.atearthroughtimelines"; // (App Store Connect: a non-consumable, not made yet)
export const TIMELINES_WEB_PRICE = 6; // US$ on the website (Stripe)

const secretId = (slug) => `secret:tl-${slug}`;
const slugOf = (name) => String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * The ten timelines, in order. Each one: its rift's colour, the artifact you
 * bring back (shown on its pedestal), the Heather skin it unlocks, a look for
 * its world (sky / ground / accent colours) and its five mini-games.
 * A game: { engine, title, how, ...options } — `engine` is the scene that plays
 * it (TIMELINES/games/), `how` is what the witch tells you before it starts
 * (touch only: drag, tap, swipe, hold).
 */
export const WORLDS = [
  {
    n: 1, slug: "egypt", name: "Ancient Egypt", rift: 0xe8c25a, riftName: "sandish-yellow",
    artifact: "Ankh of Life", artifactIcon: "☥", skin: "pharaoh-heather", friend: "tutankhawk",
    sky: [0xffd27a, 0xffb347], ground: 0xe0b060, accent: "#ffe08a", dark: 0x3a2a10,
    games: [
      { engine: "run", title: "Sandstorm Run", how: "Tap to jump over fallen obelisks, broken columns, cobras and scorpions. Swipe down to duck under the swinging stones. Don't let the sandstorm catch you!", obstacles: ["obelisk", "column", "🏺", "🐍", "🦂"], overhead: "lintel", highChance: 0.38, pace: 1.25, chaser: "🌪️", chaserName: "the sandstorm", goal: 1000 },
      { engine: "tumbler", title: "Pyramid Door Lock", how: "The stone tumbler slides back and forth. Tap just as it lines up with the glowing notch to lock each one in place!", tumblers: 5 },
      { engine: "pairs", title: "Hieroglyph Floor", how: "Tap two floor tiles to flip them. Find every matching pair of hieroglyphs. Flip a tile you've already seen into the wrong pair and the spikes come up!", symbols: ["𓂀", "𓆣", "𓃭", "𓅓", "𓋹", "𓇳", "𓆓", "𓁹", "𓃠"] },
      { engine: "beam", title: "Sunbeam Mirrors", how: "Tap the brass mirrors to tilt them. Bounce the sunbeam around the stones and onto the golden scarab seal before the sun goes down!", source: "☀️", sink: "🪲", minMirrors: 6, decoys: 6, stones: 4, time: 75 },
      { engine: "maze", title: "Mummy Maze", how: "Tap a glowing square, swipe, or use the arrows to move. Find the way out before the Mummy catches you!", chaser: "Mummy", goalIcon: "🚪", size: 9, inside: "tomb" },
    ],
  },
  {
    n: 2, slug: "monster", name: "Monster World", rift: 0x6ae84a, riftName: "slime-green",
    artifact: "Fang of the Titan", artifactIcon: "🦷", skin: "monster-hunter-heather", friend: "squawkenstein",
    sky: [0x2a1a4a, 0x4a2a6a], ground: 0x3a3048, accent: "#9cff7a", dark: 0x120a1e,
    games: [
      { engine: "sneak", title: "Monster Alley", how: "Hold to creep forward, let go to hide. Never move while a guard's lantern is on you!", mode: "guards", guard: "Patrol Monster", hide: ["trash-can", "crate"], goal: 10 },
      { engine: "order", title: "Slime-Burger Rush", how: "Tap the ingredients in the order on the bouncer's ticket. Serve him before the timer runs out!", items: ["bun", "eyeball", "slime", "worm", "cheese", "lettuce"], ticket: 4, orders: 6, customer: "Bouncer" },
      { engine: "pipes", title: "Sewer Pipe Maze", how: "Tap the pipes to turn them. Connect a path from the grate to the coliseum floor!", mode: "pipe", source: "🕳️", sink: "🏟️" },
      { engine: "arena", title: "Cyclops Arena", how: "Drag to dodge the boulders and shockwaves. Hold out until the Cyclops gets dizzy!", boss: "Cyclops", bossName: "the Cyclops", shots: ["🪨"], survive: 30 },
      { engine: "memory", title: "Bone-Chime Lock", how: "Watch the ribcage xylophone play its tune, then tap the same bones in the same order.", symbols: ["🦴", "🦴", "🦴", "🦴", "🦴", "🦴"], layout: "bars", rounds: 5, extend: true },
    ],
  },
  {
    n: 3, slug: "mirror", name: "Mirror Dimension", rift: 0xd23a4a, riftName: "crimson-silver",
    artifact: "Shard of Truth", artifactIcon: "🔻", skin: "mirror-image-heather", friend: "rehtaeh",
    sky: [0x1a1a2a, 0x4a4a6a], ground: 0x8a8aa8, accent: "#ffb0c0", dark: 0x0e0e18,
    games: [
      { engine: "hop", title: "Illusion Bridge", how: "Some glass tiles are only illusions. Their reflection in the water below gives them away. Tap to hop to the next row; swipe left or right to move.", mode: "illusion", rows: 11, extraReal: 0.2, fakes: 1, tell: 0.26 },
      { engine: "spot", title: "Rogue Reflection", how: "Two dozen mirrors, two dozen Heathers. Tap the one reflection that isn't copying you!", rounds: 5 },
      { engine: "run", title: "Gravity-Flip Climb", how: "Gravity flips! Tap to flip between the floor and the ceiling and dodge the mirror shards.", mode: "flip", obstacles: ["shard-a", "shard-b", "gem"], goal: 800 },
      { engine: "jigsaw", title: "Kaleidoscope", how: "Tap two pieces to swap them. Rebuild the mirror frame before the chamber shifts!", grid: 3 },
      { engine: "prompts", title: "Reverse Mirror Duel", how: "Evil Heather attacks! Tap the OPPOSITE of each move she makes. Five rounds to shatter her.", mode: "reverse", rounds: 5, foe: "Evil Heather" },
    ],
  },
  {
    n: 4, slug: "rome", name: "Ancient Rome", rift: 0x7a3ab8, riftName: "imperial purple",
    artifact: "Shield of Victory", artifactIcon: "🛡️", skin: "gladiator-heather", friend: "julius-seedser",
    sky: [0x8ad0ff, 0xd8f0ff], ground: 0xe8dcc8, accent: "#e0b8ff", dark: 0x2a1a3a,
    games: [
      { engine: "pipes", title: "Aqueduct Repair", how: "The water is already flowing! Tap the stone channels to turn them and build a path to the fountain before the water runs out of channel and spills.", mode: "water", source: "💧", sink: "⛲" },
      { engine: "steer", title: "Piazza Slalom", how: "Drag left and right to steer through the gap between the flags in each row of market stalls. Don't knock over the pottery!", obstacles: ["🏺", "🛢️", "Market Shopper"], gates: 20 },
      { engine: "assemble", title: "Gladiator Gear", how: "Drag each piece of armor onto the right spot on the stand. Suit up the gladiator before the horn blows!", items: ["shield", "helmet", "feather", "bolt", "strap", "swords"], orders: 2 },
      { engine: "lanes", title: "Chariot Race", how: "Steer left and right around the pillars. Grab the gold strips for a boost and beat the rival chariots!", mode: "race", obstacles: ["pillar", "🪨"], goal: 90 },
      { engine: "arena", title: "Marble Lion", how: "Drag to stand in front of a pillar. When the lion charges, dodge away at the last second so it crashes!", mode: "charge", boss: "Marble Lion", bossName: "the clockwork lion", hits: 4 },
    ],
  },
  {
    n: 5, slug: "prehistoric", name: "Prehistoric World", rift: 0xe8902a, riftName: "jungle-amber",
    artifact: "Primal Amber Egg", artifactIcon: "🥚", skin: "caveman-plume-heather", friend: "archie-opteryx",
    sky: [0x7ad07a, 0x2a8a4a], ground: 0x5a4a2a, accent: "#ffc070", dark: 0x142a14,
    games: [
      { engine: "steer", title: "Canopy Glide", how: "Drag left and right to glide down through the jungle canopy. Steer through the gap between the flags in each row of treetops, and keep clear of the snapping flytraps!", obstacles: ["🌴", "Venus Flytrap", "🌳"], gates: 18, floor: 0x3a6a2a, hint: "Drag left and right to glide" },
      { engine: "launch", title: "Tar Pit Stones", how: "Drag back and let go to throw a flat stone. Land one in each glowing spot to build a bridge!", mode: "stones", ammo: "🪨", targets: 5, lurker: "Mosasaurus" },
      { engine: "hop", title: "Lava Leap", how: "The stones sink right after you land! Tap to leap to the next row; swipe to move sideways.", mode: "sink", rows: 10 },
      { engine: "wire", title: "Egg Heist", how: "Drag the egg along the winding path out of the nest. Don't touch the sides, or the noise wakes the Pterodactyl (and the dinosaurs dozing beside her)!", guard: "Pterodactyl", sleepers: ["Stegosaurus", "Raptor"] },
      { engine: "sprint", title: "T-Rex Escape", how: "Tap the two feet one after the other to run. Tap JUMP to clear the lava rocks. That T-Rex is right behind you!", obstacles: ["🪨", "🔥"], chaser: "T-Rex", chaserName: "the T-Rex", goal: 250 },
    ],
  },
  {
    n: 6, slug: "frozen", name: "Frozen World", rift: 0x7ad8ff, riftName: "ice-blue",
    artifact: "Frostfire Core", artifactIcon: "💠", skin: "frost-bite-heather", friend: "sir-waddlesworth",
    sky: [0xc8e8ff, 0x7ab0d8], ground: 0xeaf6ff, accent: "#bfefff", dark: 0x0e2234,
    games: [
      { engine: "iceslide", title: "Thin-Ice Crossing", how: "Swipe to slide. You can't stop on the ice until you hit a rock! Reach the crystal before the ice runs out of moves and cracks." },
      { engine: "lanes", title: "Avalanche Dodge", how: "Swipe or tap left and right to weave between the pine trees and snowbanks. Outrun the avalanche!", obstacles: ["🌲", "❄️", "⛄"], goal: 70 },
      { engine: "rhythm", title: "Silent Icicles", how: "Tap each icicle as its falling snowflake reaches it, right on the line. Miss the beat and the noise wakes the frozen monsters!", notes: 20 },
      { engine: "chip", title: "Ice-Chip Puzzle", how: "Tap ice next to an open space to chip it. Clear a path to the Frostfire Core, but never chip the red cracked ice by the monster cages!" },
      { engine: "run", title: "Frostfire Escape", how: "Tap the ice walls ahead to melt them with the core's heat, tap the ground to jump. The Snow-Monster is coming!", mode: "melt", obstacles: ["🧊"], chaser: "Snow-Monster", chaserName: "the Snow-Monster", goal: 900 },
    ],
  },
  {
    n: 7, slug: "beach", name: "Water World", rift: 0x2ad8c8, riftName: "ocean-turquoise",
    artifact: "Tidal Pearl", artifactIcon: "🦪", skin: "birdkini-beach-heather", friend: "pelicanna",
    sky: [0x5ad0e8, 0x1a7ab0], ground: 0xf4e0a8, accent: "#9ff4ea", dark: 0x0a2a3a,
    games: [
      { engine: "lanes", title: "Coral Reef Swim", how: "Swipe or tap left and right to swim through the reef. Dodge the clams and jellyfish, and grab air bubbles to keep breathing!", mode: "swim", obstacles: ["Giant Clam", "Jellyfish", "Hermit Crab"], goal: 70 },
      { engine: "surf", title: "Shipwreck Dive", under: true, how: "Hold to swim up, let go to sink. Dive through the old shipwreck: grab the air bubbles (🫧) and dodge the jellyfish and pufferfish!", obstacles: ["Jellyfish", "🐡", "⚓"], goal: 70 },
      { engine: "stack", title: "Sandcastle Sculpt", how: "Each layer slides back and forth. Tap to drop it onto the tower. Line them up to build the tallest sandcastle before high tide!", layers: 12 },
      { engine: "clash", title: "Birdkini Volleyball", how: "Tap when the ball reaches the ring to bump, set and spike! First to 7 points wins.", mode: "volley", points: 7 },
      { engine: "throw", title: "Coconut Toss", how: "Swipe up to throw coconuts at the giant hermit crab. Bonks off his shell don't count, so wait for him to come out!", target: "Hermit Crab", hide: "shell", hits: 8, ammo: 18 },
    ],
  },
  {
    n: 8, slug: "cyber", name: "Cyber World", rift: 0xff2ad8, riftName: "neon-magenta",
    artifact: "Quantum Seed", artifactIcon: "🌰", skin: "cyber-punk-heather", friend: "chirp-exe",
    sky: [0x0a0a2a, 0x2a0a4a], ground: 0x1a1a3a, accent: "#ff7af0", dark: 0x06061a,
    games: [
      { engine: "sneak", title: "Searchlight Rooftops", how: "Hold to creep across the rooftops, let go to hide behind the vents. Never move while the security drone's searchlight is on you!", mode: "guards", guard: "Security Drone", hide: ["crate", "🛢️"], goal: 10 },
      { engine: "lasergrid", title: "Laser Grid", how: "Swipe or tap the arrows to step across the vault floor. Each laser blinks on and off: wait for it to switch off before you cross!" },
      { engine: "aim", title: "Drone Defense", how: "Drag around the elevator to aim the pulse turret. It fires by itself: shoot down every drone!", enemy: "Security Drone", kills: 24 },
      { engine: "slide", title: "Circuit Hack", how: "Tap a tile next to the empty space to slide it. Put the circuit board back together before the countdown ends!" },
      { engine: "deflect", title: "Falcon Mech", how: "Plasma bolts fly from three cannons. Tap each bolt (or swipe toward it) to bat it back into the mech!", foe: "Falcon Mech", hits: 10 },
    ],
  },
  {
    n: 9, slug: "village", name: "Another Featherhold", rift: 0xc89a3a, riftName: "rustic-gold",
    artifact: "Crown of the Realm", artifactIcon: "👑", skin: "royal-knight-heather", friend: "rebel-canariana",
    sky: [0x9ad8ff, 0xe8f6ff], ground: 0x8ac060, accent: "#ffe0a0", dark: 0x2a2010,
    games: [
      { engine: "order", title: "Bakery Cart Sort", how: "Tap the cart each falling treat belongs on: bread, pies or grain. Clear the square!", mode: "sort", items: ["bread", "pie", "wheat"], orders: 18, customer: "Village Baker" },
      { engine: "launch", title: "Drawbridge Archery", how: "Drag back to aim and let go to shoot. Snipe both swinging ropes to drop the drawbridge!", mode: "arrows", ammo: "🏹", targets: 2 },
      { engine: "whack", title: "Village Anvil", how: "Tap every glowing spot on the key before the iron cools!", mode: "forge", hits: 14 },
      { engine: "arena", title: "Banquet Food Fight", how: "Drag to dodge the flying food. Tap a bandit on the rafters to throw an apple: a hit bandit freezes for a few seconds!", mode: "shoot", boss: "Raccoon Bandit", bossName: "the bandits", shots: ["pie", "carrot", "drumstick"], hits: 8 },
      { engine: "prompts", title: "Gargoyle's Honor", how: "Block the gargoyle's strikes: tap HIGH, MID or LOW to match each one before it lands.", mode: "block", rounds: 6, foe: "Gargoyle Knight" },
    ],
  },
  {
    n: 10, slug: "void", name: "The Void", rift: 0x14101e, riftName: "pitch-black",
    artifact: "Heart of the Multiverse", artifactIcon: "💖", skin: "void-walker-heather", friend: "twinkle",
    sky: [0x000000, 0x0a0614], ground: 0x1a1428, accent: "#d8c8ff", dark: 0x000000,
    games: [
      { engine: "hop", title: "Shattered Reality", how: "Hop across the fading shards of dead worlds. Tap to hop forward, swipe to move sideways. They dissolve fast!", mode: "shards", rows: 11 },
      { engine: "search", title: "Shadow Echoes", how: "It's pitch dark. Drag your light around to find the shadow echoes, and tap each one while it's in the light, before it reaches you!", enemy: "Shadow Echo", kills: 16 },
      { engine: "rings", title: "Frequency Tuner", how: "Tap a ring to turn it. Line up every ring's gap with the beam to open the gate." },
      { engine: "dash", title: "Tendril Gauntlet", how: "Tap to dash past the next tendril. Watch for the glow on the floor: that one's about to slam!" },
      { engine: "clash", title: "Heart Clash", how: "Tap as fast as you can to push the beam back. When a golden ring shrinks onto the clash point, tap right as it meets the target ring for a big push!", mode: "mash", foe: "The Shadow Avatar" },
    ],
  },
];

// Where in its timeline each game is played (its backdrop: Areas.js): games 1–5, then the boss.
// (the same places the story moves through, Story.js: game 1 is out in the open world)
const GAME_AREAS = {
  1: [null, "pyramid-door", "tomb", "tomb", "tomb", "tomb"],
  2: [null, "monster-market", "sewer", "monster-arena", "monster-arena", "monster-arena"],
  3: [null, "mirror-court", "prism", "kaleido", "kaleido", "kaleido"],
  4: [null, "rome-market", "colosseum-gates", "hippodrome", "colosseum", "colosseum"],
  5: [null, "tarpit", "lava", "volcano", "volcano", null],
  6: [null, "snow-slope", "icecave", "icecave", "icecave", null],
  7: ["underwater", "underwater", null, null, null, null],
  8: [null, "cyber-balcony", "cyber-shaft", "vault", "vault", "vault"],
  9: [null, null, "armory", "castle-hall", "castle-hall", "courtyard"],
  10: [null, "void-bridge", "void-lock", "void-light", "void-light", "void-light"],
};

/**
 * Each timeline's boss battle (after its fifth game): RiftBossScene (TIMELINES/games/Boss.js).
 * boss: a named picture (RiftArt.js PICTURES; "Shattered Heather" is Heather's own picture, darkened, until hers is added); tint: optional colour;
 * shots: what it throws (shotTint: their colour); patterns: its attacks (rain, ring, beam, slam, chase, charge, sweep, breath); hp: hits to win;
 * ammo: what Heather throws back (from its world); gimmick: its own twist (wind, minions, decoy, trumpet, roar, ice, ink, glitch, breath, dark).
 */
const bossHow = (name) => `Drag to dodge everything ${name} throws at you. When it's dizzy (💫), tap it to strike!`;
export const WORLD_BOSSES = [
  { title: "The Great Sphinx", bossName: "the Great Sphinx", boss: "The Great Sphinx", tint: 0xe8c25a, shots: ["Scarab"], patterns: ["rain", "beam", "chase"], hp: 6, inside: "tomb", ammo: "🏺", gimmick: "wind" },
  { title: "The Monster King", bossName: "the Monster King", boss: "The Monster King", shots: ["🦴"], patterns: ["slam", "rain", "charge"], hp: 6, ammo: "🍔", gimmick: "minions", minion: "Patrol Monster" },
  { title: "Shattered Heather", bossName: "Shattered Heather", boss: "Shattered Heather", shots: ["shard-a", "shard-b"], patterns: ["beam", "ring", "sweep"], hp: 7, ammo: "💎", gimmick: "decoy" },
  { title: "The War Elephant", bossName: "the war elephant", boss: "The War Elephant", tint: 0xd8c0a0, shots: ["🪨", "🏺"], patterns: ["charge", "slam", "ring"], hp: 7, ammo: "🍇", gimmick: "trumpet" },
  { title: "T-Rex Showdown", bossName: "the T-Rex", boss: "T-Rex", shots: ["🔥", "🪨"], patterns: ["charge", "rain", "slam", "ring"], hp: 7, ammo: "🦴", gimmick: "roar" },
  { title: "The Abominable Snow-Monster", bossName: "the Snow-Monster", boss: "Snow-Monster", tint: 0xcfefff, shots: ["❄️", "icicle"], patterns: ["beam", "rain", "chase", "slam"], hp: 8, ammo: "🔥", gimmick: "ice" },
  { title: "The Kraken", bossName: "the Kraken", boss: "The Kraken", shots: ["Ink Blob", "🫧"], patterns: ["sweep", "ring", "slam", "chase"], hp: 8, ammo: "🐚", gimmick: "ink" },
  { title: "MAINFRAME", bossName: "MAINFRAME", boss: "MAINFRAME", shots: ["Lightning Bolt", "Security Drone"], patterns: ["beam", "chase", "ring", "sweep"], hp: 8, ammo: "🦠", gimmick: "glitch" },
  { title: "Dragonspresso, Unbeaten", bossName: "Dragonspresso", boss: "Unbeaten Dragonspresso", shots: ["🔥"], shotTint: 0x5aff5a, patterns: ["breath", "rain", "charge", "breath", "ring"], hp: 9, ammo: "🏹", gimmick: "breath" },
  { title: "The Shadow Avatar", bossName: "the Shadow Avatar", boss: "The Shadow Avatar", tint: 0x9a6aff, shots: ["Dark Orb", "🌑"], patterns: ["chase", "beam", "ring", "slam", "sweep"], hp: 8, ammo: "✨", gimmick: "dark" },
].map((b) => ({ engine: "boss", how: bossHow(b.bossName), ...b }));
WORLDS.forEach((w, k) => { w.boss = WORLD_BOSSES[k]; });
WORLDS.forEach((w) => [...w.games, w.boss].forEach((d, k) => { const a = GAME_AREAS[w.n]?.[k]; if (a && !d.inside) d.inside = a; }));
/** A timeline's six games: its five, then its boss (game 5). */
export const gamesOf = (w) => [...w.games, w.boss];

export const worldInfo = (n) => WORLDS[Math.max(0, Math.min(WORLDS.length - 1, n - 1))];

/**
 * The Rift Engine: the level before the first timeline (right after the prologue). The witch spent the
 * last of her magic pulling Heather to the castle, so Heather must get the castle's Rift Engine running:
 * find the space suit's parts around the castle, then, outside in space, fix the wiring, fight off a
 * multiverse alien (a mini boss) and set the coordinates. It unlocks Space-Suit Heather. (TIMELINES/games/Start.js)
 */
export const START_GAMES = [
  { engine: "suit", title: "Scattered Space Suit", how: "The space suit's six parts are hidden all over the castle hall. Drag left and right to look around, and tap each part when you spot it. Tapping junk wastes time!", parts: ["🪖", "🦺", "🧤", "🥾", "🎒", "🧯"] },
  { engine: "wiring", title: "Rift Engine Wiring", how: "Drag each wire from the left to the plug of the same color on the right. Three panels to fix. Watch your oxygen: wrong plugs waste it!", panels: [4, 5, 6] },
  { engine: "boss", title: "The Multiverse Alien", bossName: "the multiverse alien", boss: "Multiverse Alien", tint: 0x8affc0, shots: ["⚡", "🌀"], patterns: ["rain", "chase", "beam"], hp: 4, ammo: "🔧", how: "A multiverse alien wants the Rift Engine for itself! Drag to dodge its zaps. When it's dizzy (💫), tap it to strike!" },
  { engine: "coords", title: "Set the Coordinates", how: "Find the blinking star on the chart. Tap the arrows to dial in its X and Y, match the size of its ring with Z, then tap LOCK. Three stars, and your oxygen is running low!", rounds: 3 },
];
export const START_WORLD = {
  n: 0, slug: "space", name: "The Rift Engine", rift: 0x9a6aff, riftName: "violet",
  sky: [0x05030c, 0x1a1040], ground: 0x3a3248, accent: "#bfe8ff", dark: 0x05030c,
  games: START_GAMES, skin: "space-suit-heather",
};
export const START_STEPS = [{ tale: "s-0" }, { game: 0 }, { tale: "s-1" }, { game: 1 }, { tale: "s-2" }, { game: 2 }, { tale: "s-3" }, { game: 3 }, { tale: "s-4" }];

/** The finale's five battles (after all ten artifacts), in the order they're fought. */
export const FINALE_GAMES = [
  { engine: "arena", title: "Artifact Shield", how: "Drag to move. Your ten-artifact shield bounces the Entity's dark orbs back at him. Deflect them into his chest!", mode: "reflect", boss: "The Entity", bossName: "the Entity", hits: 5, pace: 1.2 },
  { engine: "seal", title: "Seal the Rifts", how: "Monsters from every timeline are climbing out of the rifts! Slash your finger straight across a rift to seal it before its monster gets through.", seals: 21, foes: ["Mummy", "Patrol Monster", "Bouncer", "Cyclops", "Market Shopper", "Rival Chariot Racer", "Marble Lion", "Venus Flytrap", "Pterodactyl", "Stegosaurus", "Raptor", "Mosasaurus", "Frozen Monster", "Jellyfish", "Giant Clam", "Hermit Crab", "Security Drone", "Falcon Mech", "Raccoon Bandit", "Gargoyle Knight", "Shadow Echo"] }, // (every monster comes through once)
  { engine: "hop", title: "Multiverse Debris", how: "Leap up the spinning debris of all ten timelines! Tap to hop, swipe to move sideways. Reach his core at the top!", mode: "debris", rows: 12 },
  { engine: "collide", title: "Ten Worlds Collide", how: "The Entity throws all ten timelines at you, one after another! Read each quick challenge at the top and do it fast: tap, swipe, mash or dodge." },
  { engine: "flock", title: "BIRDS, FLOCKSEMBLE", how: "You're the Guardian! Drag to move and hold to fire, while five friends fight around you and take turns stepping in. Beat the Entity's three phases, and when void echoes dim the screen, hold the spotlight above you on each one to burn it away before it reaches you. Your armor slowly mends, and when it breaks you still have 3 hearts!", boss: "The Entity", hp: 300, card: "heather" },
];

/** The skins: one secret Heather per timeline, and the Guardian for the finale. */
export const TIMELINE_SECRETS = [
  { slug: "space-suit-heather", name: "Space-Suit Heather", look: ["🚀", "#bfe8ff"], description: "A real astronaut's suit and helmet. One small step for a cockatiel. One giant leap for cockatielkind.", found: "Got the Rift Engine running at the edge of existence." },
  { slug: "pharaoh-heather", name: "Pharaoh Heather", look: ["☥", "#e8c25a"], description: "A striped royal headdress and a jackal-headed staff. Strut like a pharaoh.", found: "Brought the Ankh of Life back from Ancient Egypt." },
  { slug: "monster-hunter-heather", name: "Monster-Hunter Heather", look: ["🦷", "#6ae84a"], description: "A bedsheet with eyeholes and one very big ghost blaster.", found: "Brought the Fang of the Titan back from Monster World." },
  { slug: "mirror-image-heather", name: "Inverted Heather", look: ["🪞", "#d23a4a"], description: "Every color flipped inside out. Still unmistakably Heather.", found: "Brought the Shard of Truth back from the Mirror Dimension." },
  { slug: "gladiator-heather", name: "Gladiator Heather", look: ["🛡️", "#7a3ab8"], description: "One shiny gladiator's helmet, one very big plume.", found: "Brought the Shield of Victory back from Ancient Rome." },
  { slug: "caveman-plume-heather", name: "Dinosaur Heather", look: ["🦖", "#e8902a"], description: "A whole dinosaur suit. Rawr. (That's dinosaur for \"more seeds, please.\")", found: "Brought the Primal Amber Egg back from the Prehistoric World." },
  { slug: "frost-bite-heather", name: "Frost-Bite Heather", look: ["❄️", "#7ad8ff"], description: "Frozen solid in an ice cube. Ice cold, and that's just her attitude.", found: "Brought the Frostfire Core back from the Frozen World." },
  { slug: "birdkini-beach-heather", name: "Birdkini Beach Heather", look: ["👙", "#2ad8c8"], description: "A bow tie and flip-flops. Sun's out, wings out.", found: "Brought the Tidal Pearl back from Water World." },
  { slug: "cyber-punk-heather", name: "Distorted Heather", look: ["📺", "#ff2ad8"], description: "Glitching in and out like a bad signal. D-d-downloaded. Gl1tched. Still grumpy.", found: "Brought the Quantum Seed back from Cyber World." },
  { slug: "royal-knight-heather", name: "Peasant Heather", look: ["🌾", "#c89a3a"], description: "A peasant's tunic, muddy boots and a pitchfork. No crown, no castle, just a dream.", found: "Brought the Crown of the Realm back from another Featherhold." },
  { slug: "void-walker-heather", name: "Void-Walker Heather", look: ["🌌", "#3a2a5a"], description: "Feathers soaked dark purple by the Void. She stared into it, and it blinked first.", found: "Brought the Heart of the Multiverse back from the Void." },
  { slug: "guardian-heather", name: "Ascended Multiverse Guardian Heather", look: ["✨", "#ffe680"], description: "Wrapped in a storm of lightning. The bravest little knight in every world.", found: "Saved the multiverse at the End of All Things." },
  // her spirit guide, and the one who tore the multiverse (not Heathers)
  { slug: "ghostly-witch", name: "Ye Ghostly Witch", bird: "Wednesday", look: ["👻", "#bfe8ff"], description: "Locked away no longer. Watching over you from every timeline.", found: "Finished the whole story of A Tear Through Timelines, to the very end." },
  { slug: "the-entity", name: "The Entity", bird: "The Entity", look: ["🌑", "#1a1028"], description: "The end of all things. Defeated, and a little embarrassed about it.", found: "Replayed the story's very last battle for the first time." },
].map((s) => ({ bird: "Heather", ...s, id: secretId(s.slug), art: s.name, pack: TIMELINES, fixed: true }));
export const GUARDIAN = "guardian-heather";
export const GHOST_WITCH = "ghostly-witch";
export const ENTITY = "the-entity";

const petId = (slug, tier) => `pet:tl-${slug}:tl-${slug}:${tier}`;
const WORLD_PLACES = ["Ancient Egypt", "Monster World", "the Mirror Dimension", "Ancient Rome", "the Prehistoric World", "the Frozen World", "Water World", "Cyber World", "another Featherhold", "the Void"];
/**
 * The pack's other skins (not secrets). Legendary: the ten friends, Ye Locked Away Witch, the bosses and
 * the dinosaurs; rare: the monsters. Every one but the friends hatches from the Multiversal Egg (won by
 * replaying levels); the friends come one at a time from replaying BIRDS, FLOCKSEMBLE.
 * `bird`: the bird type it counts as in the Aviary (a pet bird, or its own name = "Other").
 * (Evil Heather, the Beach Bird and the Village Baker wear other skins' pictures, so they aren't skins here.)
 */
export const TIMELINE_PET_SKINS = [
  // the friend Heather meets in each timeline, who comes with her through its story and stays behind (WORLDS[].friend)
  ...[
    ["tutankhawk", ["Timeline Pharaoh Herbie", "Pharaoh Friend"], "Herbie", ["🦅", "#e8c25a"], "Boy-King of the Sands. Mummy issues."],
    ["squawkenstein", ["Timeline Ghost Hunter", "Monster-Hunter Friend"], null, ["👻", "#6ae84a"], "A ghost who hunts monsters. Yes, the irony is noted."],
    ["rehtaeh", ["Timeline Inverted Espresso", "Inverted Friend"], "Espresso", ["🪞", "#6ae84a"], "Lives on the other side of the glass. Colors flipped, heart in the right place."],
    ["julius-seedser", ["Timeline Gladiator Canariana", "Gladiator Friend"], "Canariana", ["🏛️", "#c8a0ff"], "The smallest gladiator in Rome, in the biggest helmet."],
    ["archie-opteryx", ["Timeline Dino TreeTrunks", "Dinosaur Friend"], "TreeTrunks", ["🦕", "#e8902a"], "A budgie in a triceratops suit. Three horns, zero bites."],
    ["sir-waddlesworth", ["Timeline Frost-Bite Pearl", "Frost-Bite Friend"], "Pearl", ["🧊", "#7ad8ff"], "Frozen solid in an ice cube. Impeccable manners anyway."],
    ["pelicanna", ["Timeline Birdkini Wednesday", "Birdkini Beach Friend"], "Wednesday", ["👙", "#2ad8c8"], "Lifeguard on duty, in a birdkini with surprisingly deep pockets."],
    ["chirp-exe", ["Timeline Distorted Maysilee", "Distorted Friend"], "Maysilee", ["📺", "#ff2ad8"], "99% bird. 1% bugs. Glitching since the last update."],
    ["rebel-canariana", ["Timeline Peasant Butterfly", "Peasant Friend"], "Butterfly", ["🌾", "#c89a3a"], "In this timeline, the princess traded her crown for a sheaf of wheat, and saved herself."],
    ["twinkle", ["Timeline Void-Walker Puffin", "Void-Walker Friend"], "Puffin", ["🌌", "#b8a8d8"], "The last bird left in the Void. Faded, but not gone."],
  ].map(([slug, [name, art], bird, look, description], k) => ({
    slug, name, art, bird: bird ?? "Ghost", look, description, world: k + 1, friend: true, tier: "legendary", noEgg: true,
    found: `Met in ${WORLD_PLACES[k]}. Replay the story's very last battle to bring a friend home.`,
  })),
  { slug: "locked-away-witch", name: "Ye Locked Away Witch", bird: "Wednesday", tier: "legendary", look: ["🔮", "#9be8ff"] },
  // the bosses
  ...[
    ["Multiverse Alien", "Maysilee", "👾"], ["The Great Sphinx", "Heather", "🦁"], ["The Monster King", null, "🧌"],
    ["Shattered Heather", "Heather", "🦹"], ["The War Elephant", null, "🐘"], ["T-Rex", null, "🦖"], ["Snow-Monster", "Espresso", "👹"],
    ["The Kraken", "Puffin", "🦑"], ["MAINFRAME", "Heather", "🖥️"], ["Unbeaten Dragonspresso", "Espresso", "🐉"], ["The Shadow Avatar", "Canariana", "🌑"],
  ].map(([name, bird, emoji]) => ({ slug: slugOf(name), name, bird: bird ?? name, tier: "legendary", boss: true, look: [emoji, "#9a6aff"] })),
  // the dinosaurs (legendary) and the other monsters (rare)
  ...[["Pterodactyl", "🦅"], ["Stegosaurus", "🦕"], ["Raptor", "🦖"], ["Mosasaurus", "🐊"]]
    .map(([name, emoji]) => ({ slug: slugOf(name), name, bird: name, tier: "legendary", look: [emoji, "#e8902a"] })),
  ...[["Mummy", "🧟"], ["Patrol Monster", "👹"], ["Bouncer", "👺"], ["Cyclops", "👁️"], ["Market Shopper", "🧍"], ["Rival Chariot Racer", "🐎"],
    ["Marble Lion", "🦁"], ["Venus Flytrap", "🪴"], ["Frozen Monster", "👹"], ["Jellyfish", "🪼"], ["Giant Clam", "🐚"], ["Hermit Crab", "🦀"],
    ["Security Drone", "🛸"], ["Falcon Mech", "🤖"], ["Raccoon Bandit", "🦝"], ["Gargoyle Knight", "🗿"], ["Shadow Echo", "👤"]]
    .map(([name, emoji]) => ({ slug: slugOf(name), name, bird: name, tier: "rare", look: [emoji, "#6ae84a"] })),
].map((s) => ({ ...s, id: petId(s.slug, s.tier), key: `pet-${petId(s.slug, s.tier)}`, skin: s.name, art: s.art ?? s.name, pack: TIMELINES, earned: true }));

/**
 * The Multiversal Egg: won by replaying any level (a mini-game or boss you've already beaten, or a whole
 * timeline again). It hatches the pack's skins: everything above but the friends (never a secret).
 */
export const MULTIVERSAL_EGG = {
  id: "multiversal", name: "Multiversal Egg", emoji: "🥚", pack: TIMELINES,
  odds: { common: 0, uncommon: 0, rare: 70, legendary: 30 },
  drop: 0.5, // (the chance a replay win gives one)
};
/** Old saves: the friends were secrets once (secret:tl-<slug>); they're legendary skins now. old id → new id. */
export const OLD_FRIEND_IDS = Object.fromEntries(TIMELINE_PET_SKINS.filter((s) => s.friend).map((f) => [secretId(f.slug), f.id]));
/** The ten friends (legendary skins of this pack), in timeline order. */
export const TIMELINE_FRIENDS = TIMELINE_PET_SKINS.filter((s) => s.friend);
/** The Heather skins. */
export const TIMELINE_SKINS = TIMELINE_SECRETS.filter((s) => s.bird === "Heather");
/** Which friend replaying BIRDS, FLOCKSEMBLE gives (the Entity first, then the friends in timeline order), or null: you have them all. */
export function nextFlockPrize(owned = []) {
  if (!owned.includes(timelineId(ENTITY))) return ENTITY;
  return TIMELINE_FRIENDS.find((f) => !owned.includes(f.id))?.slug ?? null;
}
/** A timeline's friend (n = 1–10). */
export const friendOf = (n) => TIMELINE_FRIENDS.find((f) => f.world === n) ?? null;
/**
 * Everyone the witch's last spell calls to the End of All Things ("BIRDS, FLOCKSEMBLE"):
 * the ten friends, then the six Super BIRDSSEED members and the Fantastic Flock (the
 * BIRDSSEED pack's secret birds: their pictures are its own, by secret id).
 */
export const ALLIES = [
  ...TIMELINE_FRIENDS.map((f) => ({ id: f.id, slug: f.slug, name: f.name, look: f.look })),
  ...[["birda", "Super Birda", "#5ad85a"], ["birdgan", "Super Birdgan", "#ff9a3a"], ["birdyella", "Super Birdyella", "#4aa8ff"], ["birdchae", "Super Birdchae", "#ff7ad8"], ["birdon", "Super Birdon", "#ffe04a"],
    ["birdphia", "Super Birdphia", "#a06aff"],
    // the Fantastic Flock (BIRDSSEED/PackData.js FANTASTIC_FLOCK)
    ["invisibird", "Invisibird", "#9ad8ff"], ["birdly-torch", "Birdly Torch", "#ff7a2a"], ["stretchtastic", "Stretchtastic", "#4a7aff"], ["the-rock", "The Rock", "#c89a6a"]]
    .map(([slug, name, color]) => ({ id: `secret:bs-${slug}`, name, look: ["🦸", color], birdsseed: true })),
];
export const allyById = (id) => ALLIES.find((a) => a.id === id || a.id === secretId(id) || a.slug === id) ?? null;
export const timelineItem = (slug) => TIMELINE_SECRETS.find((s) => s.slug === slug) ?? TIMELINE_PET_SKINS.find((s) => s.slug === slug) ?? null;
export const timelineId = (slug) => timelineItem(slug)?.id ?? null;

/** The characters' placeholder looks (TIMELINES/RiftArt.js): emoji on a disc. A picture in TIMELINES/Assets/ named like `art` replaces one. */
export const CHARACTERS = {
  witch: { name: "Ye Locked Away Witch", look: ["🔮", "#9be8ff"], art: "Ye Locked Away Witch" },
  ghost: { name: "Ye Ghostly Witch", look: ["👻", "#bfe8ff"], art: "Ye Ghostly Witch" }, // (the ending, and her visits as your spirit guide)
  entity: { name: "The Entity", look: ["🌑", "#1a1028"], art: "The Entity" },
  bouncer: { name: "Bouncer", look: ["👺", "#6ae84a"], art: "Bouncer" },
  narrator: { name: "", look: ["📖", "#c8b8e8"] },
};

// ---------- the run: the steps of each timeline, and the finale ----------

/**
 * A timeline's steps, in order: its opening tale, then each mini-game with the
 * tale that leads into it, then the tale that brings Heather home.
 *   { tale: "w3-0" } · { game: 0 } · { tale: "w3-1" } · { game: 1 } … { game: 4 } · { tale: "w3-b" } · { game: 5 (the boss) } · { tale: "w3-5" }
 * The finale: { tale: "f-0" } · { boss: 0 } · { tale: "f-1" } · { boss: 1 } · { tale: "f-2" } · { boss: 2 } · { tale: "f-3" } · { tale: "f-4" } (home to Featherhold, and the witch's ghost).
 */
export const worldSteps = (n) => [
  { tale: `w${n}-0` },
  ...[0, 1, 2, 3].flatMap((k) => [{ game: k }, { tale: `w${n}-${k + 1}` }]),
  { game: 4 }, { tale: `w${n}-b` }, { game: 5 }, { tale: `w${n}-5` }, // (game 5: the boss battle)
];
export const FINALE_STEPS = [
  { tale: "f-0" }, { boss: 0 }, { tale: "f-1" }, { boss: 1 }, { tale: "f-1b" }, { boss: 2 },
  { tale: "f-1c" }, { boss: 3 }, { tale: "f-2" }, { boss: 4 }, { tale: "f-3" }, { tale: "f-4" },
];

/** A fresh record (settings.timelines). at: { [world]: the step you're on }, done: worlds finished. */
export const emptyRecord = () => ({ prologueSeen: false, recapSeen: false, startDone: false, startAt: 0, at: {}, done: [], finaleAt: 0, finale: false });
export const withDefaults = (r) => ({ ...emptyRecord(), ...(r || {}), at: { ...(r?.at || {}) }, done: [...(r?.done || [])] });

/** Is the Rift Engine running (the level before the first timeline)? (Saves from before it existed count as yes.) */
export const startDone = (record) => { const r = withDefaults(record); return !!r.startDone || r.done.length > 0; };
/** Which pedestals are open: the first once the Rift Engine runs, and each one after a finished timeline. */
export const worldOpen = (record, n) => (n === 1 ? startDone(record) : withDefaults(record).done.includes(n - 1));

/** The Rift Engine is running: Space-Suit Heather is yours. Returns { record, unlock }. */
export function startFinished(record, owned = []) {
  const r = withDefaults(record);
  r.startDone = true;
  r.startAt = 0;
  return { record: r, unlock: owned.includes(timelineId(START_WORLD.skin)) ? [] : [START_WORLD.skin] };
}
/** Are all ten artifacts home (the finale opens)? */
export const allArtifacts = (record) => WORLDS.every((w) => withDefaults(record).done.includes(w.n));

/**
 * A timeline's last tale was read: its artifact goes on its pedestal and its
 * Heather is yours. Returns { record, unlock: [slugs] }.
 */
export function worldFinished(record, n, owned = []) {
  const r = withDefaults(record);
  if (!r.done.includes(n)) r.done = [...r.done, n].sort((a, b) => a - b);
  r.at = { ...r.at, [n]: 0 };
  const w = worldInfo(n);
  return { record: r, unlock: [w.skin].filter((slug) => slug && !owned.includes(timelineId(slug))) };
}

/** The finale's last tale was read (her jumpscare, and she becomes your spirit guide): the Guardian and Ye Ghostly Witch. */
export function finaleFinished(record, owned = []) {
  const r = withDefaults(record);
  r.finale = true;
  r.finaleAt = 0;
  return { record: r, unlock: [GUARDIAN, GHOST_WITCH].filter((slug) => !owned.includes(timelineId(slug))) };
}

/** What a saved record has earned that you don't have (e.g. a world finished on another device). */
export function owedUnlocks(record, owned = []) {
  const r = withDefaults(record);
  const slugs = r.done.map((n) => worldInfo(n).skin).filter(Boolean);
  if (r.startDone) slugs.push(START_WORLD.skin); // (only for really finishing it: older saves can still go and play it)
  if (r.finale) slugs.push(GUARDIAN, GHOST_WITCH);
  return slugs.filter((s) => !owned.includes(timelineId(s)));
}

/** How hard a timeline's games are: a little harder each world (1 → 1.0, 10 → ~1.5). */
export const tuning = (n) => 1 + (Math.max(1, Math.min(11, n || 1)) - 1) * 0.055;
