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
export const ROUND_TIME = 45; // s
export const ZOOM_TIME = 4; // s per close-up
export const ROUNDS_TO_WIN = 8;

// cover: what the bird is tucked behind — { type: "leaves"|"block", side, color }
export const ROOMS = [
  {
    id: "attic", name: "Attic Loft", color: 0xfbe38a, rect: { x: 70, y: 58, w: 220, h: 92 },
    spots: [
      { x: 0.16, y: 0.78, cover: { type: "block", side: "right", color: 0x9a6a3c } }, // behind the big trunk
      { x: 0.5, y: 0.34, cover: { type: "block", side: "bottom", color: 0xf6efe0 } }, // in the round window
      { x: 0.8, y: 0.8, cover: { type: "block", side: "left", color: 0xc06c84 } }, // beside the hatbox
      { x: 0.36, y: 0.2, cover: { type: "leaves", color: 0xfff3a0 } }, // among the fairy lights
    ],
  },
  {
    id: "bedroom", name: "Bedroom", color: 0xbfe1f7, rect: { x: 20, y: 160, w: 155, h: 130 },
    spots: [
      { x: 0.3, y: 0.3, cover: { type: "block", side: "bottom", color: 0xffffff } }, // on the headboard
      { x: 0.45, y: 0.62, cover: { type: "block", side: "bottom", color: 0xf7c6d9 } }, // between the pillows
      { x: 0.86, y: 0.42, cover: { type: "block", side: "left", color: 0xe8d4ff } }, // by the vanity mirror
      { x: 0.08, y: 0.18, cover: { type: "block", side: "right", color: 0xf7c6d9 } }, // in the canopy curtain
    ],
  },
  {
    id: "studio", name: "Music Studio", color: 0xd9c6f2, rect: { x: 185, y: 160, w: 155, h: 130 },
    spots: [
      { x: 0.2, y: 0.55, cover: { type: "block", side: "right", color: 0xd98a4a } }, // behind the guitar
      { x: 0.62, y: 0.3, cover: { type: "block", side: "bottom", color: 0x2a2a2a } }, // on the record shelf
      { x: 0.85, y: 0.82, cover: { type: "block", side: "left", color: 0x5a4a6a } }, // by the amp
      { x: 0.5, y: 0.66, cover: { type: "block", side: "right", color: 0x3a3a3a } }, // at the mic stand
    ],
  },
  {
    id: "living", name: "Living Room", color: 0xf7c6d0, rect: { x: 20, y: 300, w: 155, h: 130 },
    spots: [
      { x: 0.5, y: 0.6, cover: { type: "block", side: "bottom", color: 0xc0506e } }, // peeking over the velvet sofa
      { x: 0.86, y: 0.3, cover: { type: "block", side: "left", color: 0x9a6a3c } }, // on the bookshelf
      { x: 0.32, y: 0.24, cover: { type: "block", side: "bottom", color: 0xf2d16b } }, // on the picture frame
      { x: 0.1, y: 0.8, cover: { type: "leaves", color: 0x5f9a3a } }, // in the potted plant
    ],
  },
  {
    id: "kitchen", name: "Kitchen", color: 0xc4ecd6, rect: { x: 185, y: 300, w: 155, h: 130 },
    spots: [
      { x: 0.16, y: 0.16, cover: { type: "block", side: "bottom", color: 0xf28c8c } }, // on top of the retro fridge
      { x: 0.6, y: 0.5, cover: { type: "block", side: "left", color: 0xf7d0e0 } }, // behind the teapot
      { x: 0.86, y: 0.24, cover: { type: "leaves", color: 0x5f9a3a } }, // in the window herbs
      { x: 0.46, y: 0.86, cover: { type: "block", side: "top", color: 0xf6efe0 } }, // under the counter
    ],
  },
  {
    id: "sunroom", name: "Sunroom", color: 0xffd4b8, rect: { x: 20, y: 440, w: 320, h: 120 },
    spots: [
      { x: 0.14, y: 0.34, cover: { type: "leaves", color: 0x4f9a3a } }, // in a hanging fern
      { x: 0.5, y: 0.6, cover: { type: "block", side: "bottom", color: 0xbcd9ee } }, // at the birdbath
      { x: 0.78, y: 0.66, cover: { type: "block", side: "left", color: 0xf2a0b8 } }, // behind a bench cushion
      { x: 0.92, y: 0.3, cover: { type: "leaves", color: 0x6fb84a } }, // in the corner fern
    ],
  },
];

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

export function createGame({ random = Math.random } = {}) {
  const st = { random, round: 0, score: 0, status: "playing", found: 0 };
  startRound(st, 1);
  return st;
}

function pickHide(st, avoidRoom = -1) {
  const r = st.random;
  let room;
  do room = Math.floor(r() * ROOMS.length); while (room === avoidRoom || (ROOMS.length > 1 && st.lastHide && room === st.lastHide.room && avoidRoom < 0 && r() < 0.7));
  const spot = Math.floor(r() * ROOMS[room].spots.length);
  return { room, spot };
}

export function startRound(st, n) {
  st.round = n;
  st.cfg = roundConfig(n);
  st.hide = pickHide(st);
  st.lastHide = st.hide;
  st.timeLeft = ROUND_TIME;
  st.zooms = 0; // zooms since the bird last moved
  st.hintUsed = false;
  st.phase = "hunt"; // hunt → caught | timeout
  return st;
}

/** Hidden bird's position in house coordinates. */
export function birdPosition(st) {
  const room = ROOMS[st.hide.room];
  const spot = room.spots[st.hide.spot];
  return { x: room.rect.x + spot.x * room.rect.w, y: room.rect.y + spot.y * room.rect.h, room: st.hide.room, spot };
}

/** Which room (index) a house-coordinate point is in, or -1. */
export function roomAt(x, y) {
  return ROOMS.findIndex(({ rect: r }) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
}

/**
 * The player zoomed into a room. Returns { moved, rustle }:
 * rustle — the right room on an early round (a soft clue);
 * moved — the bird got restless and flew to another room.
 */
export function zoomInto(st, roomIndex) {
  const out = { moved: false, rustle: false };
  if (st.phase !== "hunt") return out;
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
  if (st.round >= ROUNDS_TO_WIN) st.status = "won";
  return { caught: true, points };
}

/** Once per round: which room the bird is in, and a stereo pan (-1 left … 1 right) for the chirp. */
export function useHint(st) {
  if (st.hintUsed || st.phase !== "hunt") return null;
  st.hintUsed = true;
  const r = ROOMS[st.hide.room].rect;
  return { room: st.hide.room, pan: ((r.x + r.w / 2) / HOUSE_W) * 2 - 1 };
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
