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
    artifact: "Ankh of Life", artifactIcon: "☥", skin: "pharaoh-heather",
    sky: [0xffd27a, 0xffb347], ground: 0xe0b060, accent: "#ffe08a", dark: 0x3a2a10,
    games: [
      { engine: "run", title: "Sandstorm Run", how: "Tap to jump over fallen obelisks. Swipe down to duck. Don't let the sandstorm catch you!", obstacles: ["obelisk", "🪨", "🏺"], chaser: "🌪️", chaserName: "the sandstorm", goal: 900 },
      { engine: "prompts", title: "Pyramid Door Lock", how: "Tap the glowing arrows in order before the stone tumblers slide back!", rounds: 6, glyph: "𓂀" },
      { engine: "memory", title: "Hieroglyph Floor", how: "Watch the hieroglyphs light up on the wall, then tap the same floor tiles in the same order. One wrong step and the spikes come up!", symbols: ["𓂀", "𓆣", "𓃭", "𓅓", "𓋹", "𓇳", "𓆓", "𓁹", "𓃠"], rounds: 5 },
      { engine: "pipes", title: "Sunbeam Mirrors", how: "Tap the brass mirrors to turn them. Bounce the sunbeam onto the golden scarab seal!", mode: "beam", source: "☀️", sink: "🪲" },
      { engine: "maze", title: "Mummy Maze", how: "Swipe or use the arrows to move. Reach the Ankh at the center before the Mummy catches you!", chaser: "🧟", goalIcon: "☥", size: 9 },
    ],
  },
  {
    n: 2, slug: "monster", name: "Monster World", rift: 0x6ae84a, riftName: "slime-green",
    artifact: "Fang of the Titan", artifactIcon: "🦷", skin: "monster-hunter-heather",
    sky: [0x2a1a4a, 0x4a2a6a], ground: 0x3a3048, accent: "#9cff7a", dark: 0x120a1e,
    games: [
      { engine: "sneak", title: "Monster Alley", how: "Hold to creep forward, let go to hide. Never move while a guard's flashlight is on you!", mode: "guards", guard: "👹", hide: ["trash-can", "crate"], goal: 10 },
      { engine: "order", title: "Slime-Burger Rush", how: "Tap the ingredients in the order on the bouncer's ticket. Serve him before the timer runs out!", items: ["bun", "eyeball", "slime", "worm", "cheese", "lettuce"], ticket: 4, orders: 6, customer: "👺" },
      { engine: "pipes", title: "Sewer Pipe Maze", how: "Tap the pipes to turn them. Connect a path from the grate to the coliseum floor!", mode: "pipe", source: "🕳️", sink: "🏟️" },
      { engine: "arena", title: "Cyclops Arena", how: "Drag to dodge the boulders and shockwaves. Hold out until the Cyclops gets dizzy!", boss: "👁️", bossName: "the Cyclops", shots: ["🪨"], survive: 30 },
      { engine: "memory", title: "Bone-Chime Lock", how: "Watch the ribcage xylophone play its tune, then tap the same bones in the same order.", symbols: ["🦴", "🦴", "🦴", "🦴", "🦴", "🦴"], layout: "bars", rounds: 6 },
    ],
  },
  {
    n: 3, slug: "mirror", name: "Mirror Dimension", rift: 0xd23a4a, riftName: "crimson-silver",
    artifact: "Shard of Truth", artifactIcon: "🔻", skin: "mirror-image-heather",
    sky: [0x1a1a2a, 0x4a4a6a], ground: 0x8a8aa8, accent: "#ffb0c0", dark: 0x0e0e18,
    games: [
      { engine: "hop", title: "Illusion Bridge", how: "Some glass tiles are only illusions. Their reflection in the water below gives them away. Tap to hop to the next row; swipe left or right to move.", mode: "illusion", rows: 9 },
      { engine: "spot", title: "Rogue Reflection", how: "Fifty mirrors, fifty Heathers. Tap the one reflection that isn't copying you!", rounds: 6 },
      { engine: "run", title: "Gravity-Flip Climb", how: "Gravity flips! Tap to flip between the floor and the ceiling and dodge the mirror shards.", mode: "flip", obstacles: ["shard-a", "shard-b", "gem"], goal: 800 },
      { engine: "jigsaw", title: "Kaleidoscope", how: "Tap two pieces to swap them. Rebuild the mirror frame before the chamber shifts!", grid: 3 },
      { engine: "prompts", title: "Reverse Mirror Duel", how: "Evil Heather attacks! Tap the OPPOSITE of each move she makes. Five rounds to shatter her.", mode: "reverse", rounds: 5, foe: "🦹" },
    ],
  },
  {
    n: 4, slug: "rome", name: "Ancient Rome", rift: 0x7a3ab8, riftName: "imperial purple",
    artifact: "Laurel of Victory", artifactIcon: "🌿", skin: "gladiator-heather",
    sky: [0x8ad0ff, 0xd8f0ff], ground: 0xe8dcc8, accent: "#e0b8ff", dark: 0x2a1a3a,
    games: [
      { engine: "pipes", title: "Aqueduct Repair", how: "Tap the stone channels to turn them. Get the water flowing all the way to the fountain!", mode: "water", source: "💧", sink: "⛲" },
      { engine: "lanes", title: "Piazza Slalom", how: "Swipe or tap left and right to weave through the market. Don't knock over the pottery!", obstacles: ["🏺", "🛢️", "🧍"], goal: 60 },
      { engine: "order", title: "Gladiator Gear", how: "Tap the parts in the order on the blueprint: shield plates, straps and plumes. Before the horn blows!", items: ["shield", "helmet", "feather", "bolt", "strap", "swords"], ticket: 4, orders: 5, customer: "📜" },
      { engine: "lanes", title: "Chariot Race", how: "Steer left and right around the pillars. Grab the gold strips for a boost and beat the rival chariots!", mode: "race", obstacles: ["pillar", "🪨"], goal: 90 },
      { engine: "arena", title: "Clockwork Lion", how: "Drag to stand in front of a pillar. When the lion charges, dodge away at the last second so it crashes!", mode: "charge", boss: "🦁", bossName: "the clockwork lion", hits: 4 },
    ],
  },
  {
    n: 5, slug: "prehistoric", name: "Prehistoric World", rift: 0xe8902a, riftName: "jungle-amber",
    artifact: "Primal Amber Egg", artifactIcon: "🥚", skin: "caveman-plume-heather",
    sky: [0x7ad07a, 0x2a8a4a], ground: 0x5a4a2a, accent: "#ffc070", dark: 0x142a14,
    games: [
      { engine: "run", title: "Vine & Chomper Hop", how: "Tap to jump. Hop the gaps and the snapping flytraps through the jungle canopy!", obstacles: ["🪴", "🌵"], gaps: true, goal: 900 },
      { engine: "launch", title: "Tar Pit Stones", how: "Drag back and let go to throw a flat stone. Land one in each glowing spot to build a bridge!", mode: "stones", ammo: "🪨", targets: 5 },
      { engine: "hop", title: "Lava Leap", how: "The stones sink right after you land! Tap to leap to the next row; swipe to move sideways.", mode: "sink", rows: 10 },
      { engine: "sneak", title: "Egg Heist", how: "Hold to ease the egg out of the nest. Let go whenever the Pterodactyl stirs, or the noise wakes it!", mode: "heist", guard: "🦅", goal: 10 },
      { engine: "run", title: "T-Rex Escape", how: "Tap to jump the lava rocks, swipe down to duck. That T-Rex is right behind you!", obstacles: ["🌋", "🪨", "🔥"], chaser: "🦖", chaserName: "the T-Rex", goal: 1000 },
    ],
  },
  {
    n: 6, slug: "frozen", name: "Frozen World", rift: 0x7ad8ff, riftName: "ice-blue",
    artifact: "Frostfire Core", artifactIcon: "💠", skin: "frost-bite-heather",
    sky: [0xc8e8ff, 0x7ab0d8], ground: 0xeaf6ff, accent: "#bfefff", dark: 0x0e2234,
    games: [
      { engine: "hop", title: "Thin-Ice Crossing", how: "Each ice floe cracks after you step on it. Tap to hop forward, swipe to move sideways, and pick your path carefully!", mode: "crack", rows: 9 },
      { engine: "lanes", title: "Avalanche Dodge", how: "Swipe or tap left and right to weave between the pine trees and snowbanks. Outrun the avalanche!", obstacles: ["🌲", "❄️", "⛄"], goal: 70 },
      { engine: "memory", title: "Silent Icicles", how: "Listen to the frost-lock's tune, then tap the same icicles in order, gently. A wrong note is too loud!", symbols: ["icicle", "icicle", "icicle", "icicle", "icicle"], layout: "bars", rounds: 6 },
      { engine: "chip", title: "Ice-Chip Puzzle", how: "Tap ice next to an open space to chip it. Clear a path to the Frostfire Core, but never chip the red cracked ice by the monster cages!" },
      { engine: "run", title: "Frostfire Escape", how: "Tap the ice walls ahead to melt them with the core's heat, tap the ground to jump. The Snow-Monster is coming!", mode: "melt", obstacles: ["🧊"], chaser: "👹", chaserName: "the Snow-Monster", goal: 900 },
    ],
  },
  {
    n: 7, slug: "beach", name: "Water World", rift: 0x2ad8c8, riftName: "ocean-turquoise",
    artifact: "Tidal Pearl", artifactIcon: "🦪", skin: "birdkini-beach-heather",
    sky: [0x5ad0e8, 0x1a7ab0], ground: 0xf4e0a8, accent: "#9ff4ea", dark: 0x0a2a3a,
    games: [
      { engine: "lanes", title: "Coral Reef Swim", how: "Swipe or tap left and right to swim through the reef. Dodge the clams and jellyfish, and grab air bubbles to keep breathing!", mode: "swim", obstacles: ["🐚", "🪼", "🦀"], goal: 70 },
      { engine: "lanes", title: "Wave Surf", how: "Lean left and right on the surfboard. Ride the wave crests (🌊) for tricks and stay away from the rocks!", mode: "surf", obstacles: ["🪨", "🪸"], goal: 70 },
      { engine: "order", title: "Sandcastle Sculpt", how: "Tap the pieces in the order on the judges' blueprint before high tide!", items: ["bucket", "sand-tower", "shell", "starfish", "flag", "🦀"], ticket: 4, orders: 5, customer: "📋" },
      { engine: "clash", title: "Birdkini Volleyball", how: "Tap when the ball reaches the ring to bump, set and spike! First to 7 points wins.", mode: "volley", points: 7 },
      { engine: "whack", title: "Coconut Toss", how: "Tap the giant hermit crab whenever he peeks out of his shell to bonk him with a coconut!", target: "🦀", hide: "shell", hits: 10 },
    ],
  },
  {
    n: 8, slug: "cyber", name: "Cyber World", rift: 0xff2ad8, riftName: "neon-magenta",
    artifact: "Quantum Seed", artifactIcon: "🌰", skin: "cyber-punk-heather",
    sky: [0x0a0a2a, 0x2a0a4a], ground: 0x1a1a3a, accent: "#ff7af0", dark: 0x06061a,
    games: [
      { engine: "hop", title: "Hover-Car Skyway", how: "Tap to hop across the sky-highway, swipe to move sideways. Don't get hit by the flying cars!", mode: "road", rows: 10 },
      { engine: "sneak", title: "Laser Grid", how: "Hold to move, let go to stop. Only move through when the lasers ahead blink off!", mode: "lasers", goal: 10 },
      { engine: "aim", title: "Drone Defense", how: "Drag around the elevator to aim the pulse turret. It fires by itself: shoot down every drone!", enemy: "🛸", kills: 24 },
      { engine: "pipes", title: "Circuit Hack", how: "Tap the circuit tiles to turn them. Connect the power node to the firewall before the countdown ends!", mode: "circuit", source: "🔋", sink: "🧱" },
      { engine: "clash", title: "Falcon Mech", how: "Tap when each plasma bolt reaches your wing-shield to bounce it back into the mech's core!", mode: "parry", foe: "🤖", hits: 10 },
    ],
  },
  {
    n: 9, slug: "village", name: "Medieval Village", rift: 0xc89a3a, riftName: "rustic-gold",
    artifact: "Crown of the Realm", artifactIcon: "👑", skin: "royal-knight-heather",
    sky: [0x9ad8ff, 0xe8f6ff], ground: 0x8ac060, accent: "#ffe0a0", dark: 0x2a2010,
    games: [
      { engine: "order", title: "Bakery Cart Sort", how: "Tap the cart each falling treat belongs on: bread, pies or grain. Clear the square!", mode: "sort", items: ["bread", "pie", "wheat"], orders: 18, customer: "🧑‍🍳" },
      { engine: "launch", title: "Drawbridge Archery", how: "Drag back to aim and let go to shoot. Snipe both swinging ropes to drop the drawbridge!", mode: "arrows", ammo: "🏹", targets: 2 },
      { engine: "whack", title: "Village Anvil", how: "Tap every glowing spot on the key before the iron cools!", mode: "forge", hits: 14 },
      { engine: "arena", title: "Banquet Food Fight", how: "Drag to dodge the flying food. Tap a bandit on the rafters to throw an apple back!", mode: "shoot", boss: "🦝", bossName: "the bandits", shots: ["pie", "carrot", "drumstick"], hits: 8 },
      { engine: "prompts", title: "Gargoyle's Honor", how: "Block the gargoyle's strikes: tap HIGH, MID or LOW to match each one before it lands.", mode: "block", rounds: 8, foe: "🗿" },
    ],
  },
  {
    n: 10, slug: "void", name: "The Void", rift: 0x14101e, riftName: "pitch-black",
    artifact: "Heart of the Multiverse", artifactIcon: "💖", skin: "void-walker-heather",
    sky: [0x000000, 0x0a0614], ground: 0x1a1428, accent: "#d8c8ff", dark: 0x000000,
    games: [
      { engine: "hop", title: "Shattered Reality", how: "Hop across the fading shards of dead worlds. Tap to hop forward, swipe to move sideways. They dissolve fast!", mode: "shards", rows: 11 },
      { engine: "aim", title: "Shadow Echoes", how: "Drag around Heather to shine your lantern. Banish every shadow before it reaches you!", enemy: "👤", kills: 28, mode: "lantern" },
      { engine: "rings", title: "Frequency Tuner", how: "Tap a ring to turn it. Line up every ring's gap with the beam to open the gate." },
      { engine: "run", title: "Tendril Gauntlet", how: "Tap to jump the shadow tendrils, swipe down to duck under them. Sprint for the Heart!", obstacles: ["🌑", "🖤"], chaser: "🌑", chaserName: "the Void", goal: 1100, high: true },
      { engine: "clash", title: "Heart Clash", how: "Tap as fast as you can to push the beam back, and tap right on each golden pulse for a big push!", mode: "mash", foe: "🌑" },
    ],
  },
];
export const worldInfo = (n) => WORLDS[Math.max(0, Math.min(WORLDS.length - 1, n - 1))];

/** The finale's three boss games (after all ten artifacts). */
export const FINALE_GAMES = [
  { engine: "arena", title: "Artifact Shield", how: "Drag to move. Your ten-artifact shield bounces the Entity's dark orbs back at him. Deflect them into his chest!", mode: "reflect", boss: "🌑", bossName: "the Entity", hits: 3 },
  { engine: "hop", title: "Multiverse Debris", how: "Leap up the spinning debris of all ten timelines! Tap to hop, swipe to move sideways. Reach his core at the top!", mode: "debris", rows: 12 },
  { engine: "clash", title: "The Final Light", how: "Tap as fast as you can, and right on every golden pulse, to help the witch's barrier push the darkness back!", mode: "mash", foe: "🌑", hard: true },
];

/** The skins: one secret Heather per timeline, and the Guardian for the finale. */
export const TIMELINE_SECRETS = [
  { slug: "pharaoh-heather", name: "Pharaoh Heather", look: ["☥", "#e8c25a"], description: "Walk like an Egyptian. Strut like a pharaoh.", found: "Brought the Ankh of Life back from Ancient Egypt." },
  { slug: "monster-hunter-heather", name: "Monster-Hunter Heather", look: ["🦷", "#6ae84a"], description: "Who you gonna call? Not the Cyclops.", found: "Brought the Fang of the Titan back from Monster World." },
  { slug: "mirror-image-heather", name: "Mirror-Image Heather", look: ["🪞", "#d23a4a"], description: "Is it her, or is it her reflection?", found: "Brought the Shard of Truth back from the Mirror Dimension." },
  { slug: "gladiator-heather", name: "Gladiator Heather", look: ["🛡️", "#7a3ab8"], description: "Are you not entertained?!", found: "Brought the Laurel of Victory back from Ancient Rome." },
  { slug: "caveman-plume-heather", name: "Caveman-Plume Heather", look: ["🦴", "#e8902a"], description: "Ooga booga. Seed good.", found: "Brought the Primal Amber Egg back from the Prehistoric World." },
  { slug: "frost-bite-heather", name: "Frost-Bite Heather", look: ["❄️", "#7ad8ff"], description: "Ice cold, and that's just her attitude.", found: "Brought the Frostfire Core back from the Frozen World." },
  { slug: "birdkini-beach-heather", name: "Birdkini Beach Heather", look: ["👙", "#2ad8c8"], description: "Sun's out, wings out.", found: "Brought the Tidal Pearl back from Water World." },
  { slug: "cyber-punk-heather", name: "Cyber-Punk Heather", look: ["🕶️", "#ff2ad8"], description: "Downloaded. Upgraded. Still grumpy.", found: "Brought the Quantum Seed back from Cyber World." },
  { slug: "royal-knight-heather", name: "Royal Knight Heather", look: ["👑", "#c89a3a"], description: "Worthy of the crown, says the gargoyle.", found: "Brought the Crown of the Realm back from the Medieval Village." },
  { slug: "void-walker-heather", name: "Void-Walker Heather", look: ["🌌", "#3a2a5a"], description: "She stared into the Void, and the Void blinked first.", found: "Brought the Heart of the Multiverse back from the Void." },
  { slug: "guardian-heather", name: "Ascended Multiverse Guardian Heather", look: ["✨", "#ffe680"], description: "The bravest little knight in every world.", found: "Saved the multiverse at the End of All Things." },
].map((s) => ({ ...s, id: secretId(s.slug), bird: "Heather", art: s.name, pack: TIMELINES, fixed: true }));
export const GUARDIAN = "guardian-heather";
export const timelineItem = (slug) => TIMELINE_SECRETS.find((s) => s.slug === slug) ?? null;
export const timelineId = (slug) => timelineItem(slug)?.id ?? null;

/** The characters' placeholder looks (TIMELINES/RiftArt.js): emoji on a disc. A picture in TIMELINES/Assets/ named like `art` replaces one. */
export const CHARACTERS = {
  witch: { name: "Ye Ancient Witch", look: ["🔮", "#9be8ff"], art: "Ye Ancient Witch" },
  entity: { name: "The Entity", look: ["🌑", "#1a1028"], art: "The Entity" },
  bouncer: { name: "Bouncer", look: ["👺", "#6ae84a"], art: "Bouncer" },
  narrator: { name: "", look: ["📖", "#c8b8e8"] },
};

// ---------- the run: the steps of each timeline, and the finale ----------

/**
 * A timeline's steps, in order: its opening tale, then each mini-game with the
 * tale that leads into it, then the tale that brings Heather home.
 *   { tale: "w3-0" } · { game: 0 } · { tale: "w3-1" } · { game: 1 } … { game: 4 } · { tale: "w3-5" }
 * The finale: { tale: "f-0" } · { boss: 0 } · { tale: "f-1" } · { boss: 1 } · { tale: "f-2" } · { boss: 2 } · { tale: "f-3" }.
 */
export const worldSteps = (n) => [
  { tale: `w${n}-0` },
  ...[0, 1, 2, 3, 4].flatMap((k) => [{ game: k }, { tale: `w${n}-${k + 1}` }]),
];
export const FINALE_STEPS = [{ tale: "f-0" }, { boss: 0 }, { tale: "f-1" }, { boss: 1 }, { tale: "f-2" }, { boss: 2 }, { tale: "f-3" }];

/** A fresh record (settings.timelines). at: { [world]: the step you're on }, done: worlds finished. */
export const emptyRecord = () => ({ prologueSeen: false, at: {}, done: [], finaleAt: 0, finale: false, titleBg: true });
export const withDefaults = (r) => ({ ...emptyRecord(), ...(r || {}), at: { ...(r?.at || {}) }, done: [...(r?.done || [])] });

/** Which pedestals are open: the first, and each one after a finished timeline. */
export const worldOpen = (record, n) => n === 1 || withDefaults(record).done.includes(n - 1);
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
  const slug = worldInfo(n).skin;
  return { record: r, unlock: owned.includes(timelineId(slug)) ? [] : [slug] };
}

/** The finale's last tale was read: the Guardian and the title screen's new view. */
export function finaleFinished(record, owned = []) {
  const r = withDefaults(record);
  r.finale = true;
  r.finaleAt = 0;
  return { record: r, unlock: owned.includes(timelineId(GUARDIAN)) ? [] : [GUARDIAN] };
}

/** What a saved record has earned that you don't have (e.g. a world finished on another device). */
export function owedUnlocks(record, owned = []) {
  const r = withDefaults(record);
  const slugs = r.done.map((n) => worldInfo(n).skin);
  if (r.finale) slugs.push(GUARDIAN);
  return slugs.filter((s) => !owned.includes(timelineId(s)));
}

/** How hard a timeline's games are: a little harder each world (1 → 1.0, 10 → ~1.5). */
export const tuning = (n) => 1 + (Math.max(1, Math.min(11, n)) - 1) * 0.055;
