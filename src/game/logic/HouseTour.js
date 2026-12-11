// House Tour — hidden-object hunt in a pastel cutaway dollhouse. Pure logic.
//
// A little bird hides somewhere in one of six rooms. Tap a room to zoom in on
// it for a few seconds and look closely; tap the bird to catch it before the
// 45-second round timer runs out. Later rounds hide it better (smaller, more
// tucked away, colours closer to the room) and from round 4 it flits to
// another room after you've zoomed in a few times without finding it.
//
// Room rectangles and hiding spots are in "house" coordinates: the house is
// HOUSE_W × HOUSE_H; a spot's (x, y) is relative to its room (0…1).

export const HOUSE_W = 360;
export const HOUSE_H = 600;
export const ROUND_TIME = 45; // s (Normal)
export const ZOOM_TIME = 4; // s per close-up (Normal)
/** Easy: more time per round and per close-up · Hard: less. */
export const TOUR_LEVELS = {
  easy: { roundTime: 60, zoomTime: 5 },
  normal: { roundTime: ROUND_TIME, zoomTime: ZOOM_TIME },
  hard: { roundTime: 30, zoomTime: 3 },
  hardcore: { roundTime: 25, zoomTime: 2.5, lives: 1 }, // Cockatoo: one wrong guess ends it
};
export const ROUNDS_TO_WIN = 8;

// Each hiding spot sits on the edge of a piece of furniture that is drawn IN
// FRONT of the bird. `into` is the direction the furniture lies from the spot
// ("down" = the bird peeks over its top, "left"/"right" = it peeks out from
// beside it). How much of the bird is tucked behind grows with the round.
export const ROOMS = [
  {
    id: "attic", name: "Attic Loft", color: 0xfbe38a, rect: { x: 70, y: 58, w: 220, h: 92 }, label: { x: 180, y: 54 },
    spots: [
      { x: 0.1773, y: 0.6304, into: "down" }, // peeking over the old trunk
      { x: 0.5, y: 0.4457, into: "down" }, // in the window box
      { x: 0.7545, y: 0.4565, into: "right" }, // behind a rafter post
      { x: 0.8818, y: 0.6359, into: "down" }, // over the hatbox lid
    ],
  },
  {
    id: "bedroom", name: "Bedroom", color: 0xbfe1f7, rect: { x: 20, y: 160, w: 155, h: 130 },
    spots: [
      { x: 0.36, y: 0.3, into: "down" }, // over the headboard
      { x: 0.8, y: 0.6, into: "down" }, // behind the vanity
      { x: 0.828, y: 0.42, into: "left" }, // beside the mirror
      { x: 0.18, y: 0.2, into: "left" }, // in the canopy curtain
    ],
  },
  {
    id: "studio", name: "Music Studio", color: 0xd9c6f2, rect: { x: 185, y: 160, w: 155, h: 130 },
    spots: [
      { x: 0.3703, y: 0.68, into: "left" }, // behind the guitar
      { x: 0.6, y: 0.14, into: "down" }, // behind the records
      { x: 0.74, y: 0.66, into: "down" }, // on the amp
      { x: 0.52, y: 0.66, into: "down" }, // behind the drum
    ],
  },
  {
    id: "living", name: "Living Room", color: 0xf7c6d0, rect: { x: 20, y: 300, w: 155, h: 130 },
    spots: [
      { x: 0.29, y: 0.62, into: "down" }, // peeking over the velvet sofa
      { x: 0.34, y: 0.24, into: "left" }, // behind the picture frame
      { x: 0.5, y: 0.56, into: "right" }, // behind the stair post
      { x: 0.055, y: 0.68, into: "down" }, // in the potted plant
    ],
  },
  {
    // mint (it was periwinkle, Espresso's own colour: she all but vanished)
    id: "kitchen", name: "Kitchen", color: 0xcfeccf, rect: { x: 185, y: 300, w: 155, h: 130 },
    spots: [
      // (these used to sit right on the furniture's edge, so Espresso was all but hidden: now she peeks out a little more)
      { x: 0.3, y: 0.35, into: "left" }, // beside the retro fridge
      { x: 0.46, y: 0.54, into: "right" }, // behind the teapot
      { x: 0.85, y: 0.265, into: "down" }, // in the window herbs
      { x: 0.37, y: 0.45, into: "down" }, // behind the cookie jar
      { x: 0.77, y: 0.42, into: "down", rare: true }, // behind the periwinkle coffee machine (Espresso Bean; only by COFFEE_CHANCE)
    ],
  },
  {
    id: "sunroom", name: "Sunroom", color: 0xffd4b8, rect: { x: 20, y: 440, w: 320, h: 120 },
    spots: [
      { x: 0.18, y: 0.36, into: "left" }, // in a hanging fern
      { x: 0.5, y: 0.598, into: "down" }, // in the birdbath
      { x: 0.31, y: 0.64, into: "left" }, // between the bench cushions
      { x: 0.88, y: 0.36, into: "right" }, // in the corner fern
    ],
  },
];

/**
 * Lori's house (the cat House Tour, a secret mini-game): no attic, the house
 * sits up on a basement. Upstairs: bedroom + music room. Ground floor: living
 * room + kitchen. Basement (below the lawn): a bedroom + a bathroom.
 */
const BY_ID = Object.fromEntries(ROOMS.map((r) => [r.id, r]));
export const CAT_ROOMS = [
  { ...BY_ID.bedroom }, { ...BY_ID.studio, name: "Music Room" }, { ...BY_ID.living }, { ...BY_ID.kitchen },
  {
    id: "cellar", name: "Basement Bedroom", basement: true, color: 0xc8b8a8, rect: { x: 20, y: 440, w: 155, h: 120 },
    spots: [
      { x: 0.3, y: 0.52, into: "down" }, // peeking over the futon
      { x: 0.86, y: 0.5, into: "down" }, // behind the laundry basket
      { x: 0.1, y: 0.46, into: "right" }, // beside the bookcase
      { x: 0.62, y: 0.28, into: "down" }, // on the high shelf boxes
    ],
  },
  {
    id: "bathroom", name: "Bathroom", basement: true, color: 0xb8dcd8, rect: { x: 185, y: 440, w: 155, h: 120 },
    spots: [
      { x: 0.3, y: 0.56, into: "down" }, // in the bathtub
      { x: 0.66, y: 0.6, into: "down" }, // behind the toilet
      { x: 0.92, y: 0.5, into: "left" }, // beside the sink cabinet
      { x: 0.1, y: 0.3, into: "right" }, // behind the shower curtain
    ],
  },
];
/** Lori's six cats, found one at a time. `basement`: only ever hides downstairs. */
export const CATS = [
  { id: "noodle", name: "Noodle", basement: true },
  { id: "spooky", name: "Spooky", basement: true },
  { id: "toast", name: "Toast", basement: true },
  { id: "francis", name: "Francis" },
  { id: "sky", name: "Sky" },
  { id: "callie", name: "Callie" },
];

/** The coffee machine: a round's (very rare) chance Espresso hides behind it, in the main House Tour. */
export const COFFEE_CHANCE = 1 / 50;
export const COFFEE_SPOT = { room: ROOMS.findIndex((r) => r.id === "kitchen"), spot: ROOMS.find((r) => r.id === "kitchen").spots.findIndex((s) => s.rare) };
/** Is the hider behind the coffee machine right now? */
export const atCoffee = (st) => st.rooms === ROOMS && st.hide?.room === COFFEE_SPOT.room && st.hide?.spot === COFFEE_SPOT.spot;

/** The sunroom's back door (house coordinates) — an easter egg, not a room. */
export const BACK_DOOR = { x: 247, y: 459, w: 45, h: 87 };
export const LIVES = 3;

/** How well the bird hides in a round. */
export function roundConfig(round) {
  return {
    round,
    size: round <= 2 ? 1 : round <= 5 ? 0.85 : 0.72, // bird size multiplier
    cover: round <= 2 ? 0.3 : round <= 5 ? 0.45 : 0.58, // how much of it is tucked away
    blend: round <= 2 ? 0 : round <= 5 ? 0.35 : 0.6, // how close its colours get to the room's
    movesAfter: round >= 4 ? 3 : 0, // flits to another room after this many zooms (0 = never)
    rustleClue: round <= 3, // a soft rustle when you zoom into the right room
  };
}

/**
 * rooms: the house's rooms (Lori's house: CAT_ROOMS). roundsToWin: rounds in a
 * game. zoomTime / roundTime override the level's. oneZoomPerRoom: each room
 * can only be looked into once a round (MiEspresso's dark house), and the
 * hider never moves. allowed(round) → the room indexes the hider may use.
 * coffeeChance: each round's chance the hider is behind the coffee machine (main game: COFFEE_CHANCE).
 */
export function createGame({ random = Math.random, level = "normal", rooms = ROOMS, roundsToWin = ROUNDS_TO_WIN, zoomTime, roundTime, oneZoomPerRoom = false, allowed = null, coffeeChance = 0 } = {}) {
  const L = TOUR_LEVELS[level] ?? TOUR_LEVELS.normal;
  const st = {
    random, level, roundTime: roundTime ?? L.roundTime, zoomTime: zoomTime ?? L.zoomTime,
    rooms, roundsToWin, oneZoomPerRoom, allowed, coffeeChance,
    round: 0, score: 0, status: "playing", found: 0, lives: L.lives ?? LIVES,
  };
  startRound(st, 1);
  return st;
}

function pickHide(st, avoidRoom = -1) {
  const r = st.random;
  const rooms = st.rooms ?? ROOMS;
  const allowed = st.allowed?.(st.round) ?? rooms.map((_, i) => i);
  let room, guard = 0;
  do room = allowed[Math.floor(r() * allowed.length)]; while (guard++ < 50 && (room === avoidRoom || (allowed.length > 1 && st.lastHide && room === st.lastHide.room && avoidRoom < 0 && r() < 0.7)));
  // the coffee machine only ever by its own (very rare) roll
  if (st.coffeeChance && rooms === ROOMS && avoidRoom !== COFFEE_SPOT.room && r() < st.coffeeChance) return { ...COFFEE_SPOT };
  const open = rooms[room].spots.map((s, i) => (s.rare ? -1 : i)).filter((i) => i >= 0);
  const spot = open[Math.floor(r() * open.length)];
  return { room, spot };
}

export function startRound(st, n) {
  st.round = n;
  st.cfg = roundConfig(n);
  if (st.oneZoomPerRoom || st.rooms !== ROOMS) st.cfg.movesAfter = 0; // (the dark house and Lori's cats never move mid-round)
  st.searched = new Set(); // rooms looked into this round
  st.hide = pickHide(st);
  st.lastHide = st.hide;
  st.timeLeft = st.roundTime ?? ROUND_TIME;
  st.zooms = 0; // zooms since the bird last moved
  st.phase = "hunt"; // hunt → caught | timeout
  return st;
}

/** Hidden bird's position in house coordinates. */
export function birdPosition(st) {
  const room = (st.rooms ?? ROOMS)[st.hide.room];
  const spot = room.spots[st.hide.spot];
  return { x: room.rect.x + spot.x * room.rect.w, y: room.rect.y + spot.y * room.rect.h, room: st.hide.room, spot };
}

/** Which room (index) a house-coordinate point is in, or -1. */
export function roomAt(x, y, rooms = ROOMS) {
  return rooms.findIndex(({ rect: r }) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
}

/**
 * The player zoomed into a room. Returns { moved, rustle }:
 * rustle — the right room on an early round (a soft clue);
 * moved — the bird got restless and flew to another room.
 */
export function zoomInto(st, roomIndex) {
  const out = { moved: false, rustle: false };
  if (st.phase !== "hunt") return out;
  st.searched?.add(roomIndex);
  // The dark house: once every room has had its look, they all open up again
  // (so missing her once never leaves a round that can't be won)
  if (st.oneZoomPerRoom && st.searched.size >= (st.rooms ?? ROOMS).length) st.searched = new Set([roomIndex]);
  st.zooms += 1;
  out.rustle = st.cfg.rustleClue && roomIndex === st.hide.room;
  if (st.cfg.movesAfter && st.zooms >= st.cfg.movesAfter && roomIndex !== st.hide.room) {
    st.hide = pickHide(st, st.hide.room);
    st.zooms = 0;
    out.moved = true;
  }
  return out;
}

/**
 * Tap at a house-coordinate point while zoomed in on roomIndex, with a hit
 * radius (house units). Returns { caught, points }.
 */
export function tapAt(st, roomIndex, x, y, radius) {
  if (st.phase !== "hunt" || roomIndex !== st.hide.room) return { caught: false, points: 0 };
  const b = birdPosition(st);
  if (Math.hypot(x - b.x, y - b.y) > radius) return { caught: false, points: 0 };
  const points = 100 + Math.round(st.timeLeft * 10);
  st.score += points;
  st.found += 1;
  st.phase = "caught";
  if (st.round >= (st.roundsToWin ?? ROUNDS_TO_WIN)) st.status = "won";
  return { caught: true, points };
}

/** Count the clock down; returns true when time just ran out. */
export function tickTime(st, dt) {
  if (st.phase !== "hunt") return false;
  st.timeLeft = Math.max(0, st.timeLeft - dt);
  if (st.timeLeft <= 0) {
    st.phase = "timeout";
    st.status = "lost";
    return true;
  }
  return false;
}

/** Tapped a piece of furniture that wasn't the bird: lose a life. Returns lives left. */
export function wrongTap(st) {
  if (st.phase !== "hunt") return st.lives;
  st.lives = Math.max(0, st.lives - 1);
  if (st.lives === 0) {
    st.phase = "out";
    st.status = "lost";
  }
  return st.lives;
}

/** The dark house: has this room already been looked into this round? */
export const alreadySearched = (st, roomIndex) => !!st.oneZoomPerRoom && !!st.searched?.has(roomIndex);

export function isBackDoor(x, y) {
  const d = BACK_DOOR;
  return x >= d.x && x <= d.x + d.w && y >= d.y && y <= d.y + d.h;
}
