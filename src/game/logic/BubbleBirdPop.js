// Bubble Bird Pop — aim-and-shoot fruit popping. Pure logic, no Phaser.
//
// Fruit orbs hang from a branch at the top in a staggered (hexagonal) grid.
// Heather, perched at the bottom, shoots one fruit at a time; it travels in a
// straight line, bouncing off the side walls, and snaps into the grid where it
// lands. 3 or more touching fruits of the same kind pop; any fruit no longer
// connected to the top falls off for double points. Every 6 shots without a
// pop, the whole cluster drops one row. Clear every fruit to win; run out of
// shots, or let a fruit cross the danger perch, and you lose.
//
// Coordinates are in pixels inside the play field: x 0…FIELD_WIDTH, y 0 at the
// branch (top). Row r's centres are at y = R + (r + ceiling) × ROW_H; odd rows
// sit half an orb to the right and hold one fewer orb.

export const FRUITS = [
  { key: "blueberry", name: "Blueberry" },
  { key: "strawberry", name: "Strawberry" },
  { key: "banana", name: "Banana slice" },
  { key: "kiwi", name: "Kiwi slice" },
  { key: "mango", name: "Mango cube" },
  { key: "dragonfruit", name: "Dragonfruit" },
];

export const COLS = 9; // orbs in an even row (odd rows hold COLS - 1)
export const D = 40; // orb diameter
export const R = D / 2;
export const ROW_H = (D * Math.sqrt(3)) / 2; // vertical distance between rows
export const FIELD_WIDTH = COLS * D;
export const LAUNCH = { x: FIELD_WIDTH / 2, y: 600 }; // where shots start
export const DANGER_Y = 540; // a fruit whose bottom crosses this line loses the game
export const SHOTS = 35; // Canary; each harder bird gets a few more (LEVELS extraShots)
export const MISSES_BEFORE_DROP = 6; // shots without a pop before the ceiling drops
export const POINTS_POP = 10; // per popped fruit
export const POINTS_DROP = 20; // per fallen fruit (double)
export const MIN_ANGLE = (10 * Math.PI) / 180; // can't shoot flatter than this
export const MAX_ANGLE = Math.PI - MIN_ANGLE;

// Tuned with a simulated player that aims for pops and sets up future ones:
// it clears Level 1 every time, Level 2 about 70%, Level 3 about 40% (losses
// were always from running out of shots).
// extraShots: added to SHOTS, one more for each harder bird (Parakeet +1, Cockatiel +2, Cockatoo +3).
export const LEVELS = [
  { level: 1, rows: 5, fruits: 4, extraShots: 0 },
  { level: 2, rows: 6, fruits: 5, extraShots: 1 },
  { level: 3, rows: 6, fruits: 6, extraShots: 2 },
  { level: 4, rows: 7, fruits: 6, extraShots: 3, hardcore: true }, // Cockatoo: no aim line, and the first branch drop ends it
];

export function getLevel(n) {
  return LEVELS.find((l) => l.level === n) ?? LEVELS[0];
}

// ---------- grid basics ----------

export const key = (r, c) => `${r},${c}`;
export const rowLength = (r) => (r % 2 === 0 ? COLS : COLS - 1);
export const validCell = (r, c) => r >= 0 && c >= 0 && c < rowLength(r);

/** Centre of cell (r, c), in field pixels. */
export function cellCenter(state, r, c) {
  return { x: R + c * D + (r % 2 ? R : 0), y: R + (r + state.ceiling) * ROW_H };
}

/** The (up to) six neighbouring cells. */
export function neighbors(r, c) {
  const odd = r % 2 === 1;
  const out = [
    [r, c - 1], [r, c + 1],
    [r - 1, odd ? c : c - 1], [r - 1, odd ? c + 1 : c],
    [r + 1, odd ? c : c - 1], [r + 1, odd ? c + 1 : c],
  ];
  return out.filter(([rr, cc]) => validCell(rr, cc));
}

/** The fruit kinds still hanging in the cluster. */
export function fruitsInPlay(state) {
  return [...new Set([...state.grid.values()].map((o) => o.fruit))];
}

/** A fruit to load: one that's still in the cluster (so every shot can be useful). */
function pickFruit(state) {
  const present = fruitsInPlay(state);
  const pool = present.length ? present : Array.from({ length: state.fruitCount }, (_, k) => k);
  return pool[Math.floor(state.random() * pool.length)];
}

export function createGame({ level = 1, random = Math.random } = {}) {
  const lv = getLevel(level);
  const state = {
    level: lv.level, fruitCount: lv.fruits, grid: new Map(), ceiling: 0,
    shots: SHOTS + (lv.extraShots ?? 0), shotsLeft: SHOTS + (lv.extraShots ?? 0), misses: 0, score: 0, status: "playing", random, nextId: 1,
    current: 0, next: 0,
  };
  for (let r = 0; r < lv.rows; r++) {
    for (let c = 0; c < rowLength(r); c++) {
      state.grid.set(key(r, c), { id: state.nextId++, fruit: Math.floor(random() * lv.fruits) });
    }
  }
  state.current = pickFruit(state);
  state.next = pickFruit(state);
  return state;
}

/** Swap the loaded fruit with the next one. */
export function swapFruits(state) {
  if (state.status !== "playing") return false;
  [state.current, state.next] = [state.next, state.current];
  return true;
}

// ---------- aiming ----------

/** Clamp an aim angle (radians, 0 = right, π/2 = straight up) to the allowed range. */
export function clampAngle(a) {
  return Math.max(MIN_ANGLE, Math.min(MAX_ANGLE, a));
}

/**
 * Follow a shot from the launcher: straight line, bouncing off the side walls,
 * until it touches an orb or the branch at the top.
 * Returns { path: [{x,y}…] (start, each bounce, end), stop: {x,y}, hit: "orb"|"ceiling", hitCell }.
 */
export function traceShot(state, angle) {
  const a = clampAngle(angle);
  let dx = Math.cos(a);
  const dy = -Math.sin(a);
  let x = LAUNCH.x;
  let y = LAUNCH.y;
  const path = [{ x, y }];
  const step = 3;
  const ceilingY = state.ceiling * ROW_H;
  const orbs = [...state.grid.keys()].map((k) => {
    const [r, c] = k.split(",").map(Number);
    return { r, c, ...cellCenter(state, r, c) };
  });
  const touch = (D * 0.82) ** 2; // a little forgiving, so shots slip past near-misses
  for (let i = 0; i < 4000; i++) {
    x += dx * step;
    y += dy * step;
    if (x < R) { x = 2 * R - x; dx = -dx; path.push({ x, y }); }
    if (x > FIELD_WIDTH - R) { x = 2 * (FIELD_WIDTH - R) - x; dx = -dx; path.push({ x, y }); }
    if (y - R <= ceilingY) {
      const stop = { x, y: ceilingY + R };
      path.push(stop);
      return { path, stop, hit: "ceiling", hitCell: null };
    }
    const hitOrb = orbs.find((o) => (o.x - x) ** 2 + (o.y - y) ** 2 < touch);
    if (hitOrb) {
      const stop = { x, y };
      path.push(stop);
      return { path, stop, hit: "orb", hitCell: { r: hitOrb.r, c: hitOrb.c } };
    }
  }
  return { path, stop: { x, y }, hit: "ceiling", hitCell: null };
}

/** Where a shot that stopped at `stop` settles: the nearest empty cell next to what it hit. */
export function snapCell(state, trace) {
  const near = (cells) => {
    let best = null;
    let bestD = Infinity;
    for (const [r, c] of cells) {
      if (!validCell(r, c) || state.grid.has(key(r, c))) continue;
      const p = cellCenter(state, r, c);
      const d = (p.x - trace.stop.x) ** 2 + (p.y - trace.stop.y) ** 2;
      if (d < bestD) { bestD = d; best = { r, c }; }
    }
    return best;
  };
  if (trace.hit === "ceiling") {
    return near(Array.from({ length: COLS }, (_, c) => [0, c])) ?? near(allEmptyNearTop(state));
  }
  return near(neighbors(trace.hitCell.r, trace.hitCell.c)) ?? near(allEmptyNearTop(state));
}

function allEmptyNearTop(state) {
  const out = [];
  for (let r = 0; r < 30; r++) for (let c = 0; c < rowLength(r); c++) out.push([r, c]);
  return out;
}

// ---------- shooting ----------

/** Connected cells holding the same fruit as (r, c) — flood fill. */
export function sameFruitCluster(state, r, c) {
  const start = state.grid.get(key(r, c));
  if (!start) return [];
  const seen = new Set([key(r, c)]);
  const stack = [[r, c]];
  while (stack.length) {
    const [cr, cc] = stack.pop();
    for (const [nr, nc] of neighbors(cr, cc)) {
      const k = key(nr, nc);
      const o = state.grid.get(k);
      if (o && o.fruit === start.fruit && !seen.has(k)) {
        seen.add(k);
        stack.push([nr, nc]);
      }
    }
  }
  return [...seen].map((k) => k.split(",").map(Number));
}

/** Orbs no longer connected (through other orbs) to the top row. */
export function findOrphans(state) {
  const anchored = new Set();
  const stack = [];
  for (let c = 0; c < COLS; c++) if (state.grid.has(key(0, c))) { anchored.add(key(0, c)); stack.push([0, c]); }
  while (stack.length) {
    const [r, c] = stack.pop();
    for (const [nr, nc] of neighbors(r, c)) {
      const k = key(nr, nc);
      if (state.grid.has(k) && !anchored.has(k)) { anchored.add(k); stack.push([nr, nc]); }
    }
  }
  return [...state.grid.keys()].filter((k) => !anchored.has(k)).map((k) => k.split(",").map(Number));
}

/** Has any orb's bottom crossed the danger line? */
export function pastDanger(state) {
  for (const k of state.grid.keys()) {
    const [r, c] = k.split(",").map(Number);
    if (cellCenter(state, r, c).y + R > DANGER_Y) return true;
  }
  return false;
}

/**
 * Shoot the loaded fruit at `angle`. Returns what happened (for animation):
 *   { trace, cell, fruit, id, popped: [{r,c,id,fruit}], dropped: [...], points, ceilingDropped }
 * or null if the game is over.
 */
export function shoot(state, angle) {
  if (state.status !== "playing") return null;
  const trace = traceShot(state, angle);
  const cell = snapCell(state, trace);
  const fruit = state.current;
  const orb = { id: state.nextId++, fruit };
  state.grid.set(key(cell.r, cell.c), orb);
  state.shotsLeft -= 1;

  // Pop 3+ connected of the same fruit, then drop anything left hanging
  let popped = [];
  let dropped = [];
  const cluster = sameFruitCluster(state, cell.r, cell.c);
  if (cluster.length >= 3) {
    popped = cluster.map(([r, c]) => ({ r, c, ...state.grid.get(key(r, c)) }));
    for (const [r, c] of cluster) state.grid.delete(key(r, c));
    dropped = findOrphans(state).map(([r, c]) => ({ r, c, ...state.grid.get(key(r, c)) }));
    for (const d of dropped) state.grid.delete(key(d.r, d.c));
  }
  const points = popped.length * POINTS_POP + dropped.length * POINTS_DROP;
  state.score += points;

  // No pop → one step closer to the ceiling dropping
  let ceilingDropped = false;
  if (popped.length) state.misses = 0;
  else if (++state.misses >= MISSES_BEFORE_DROP) {
    state.misses = 0;
    state.ceiling += 1;
    ceilingDropped = true;
  }

  // Load the next fruit (always one still in the cluster)
  state.current = state.next;
  state.next = pickFruit(state);
  const present = fruitsInPlay(state);
  if (present.length && !present.includes(state.current)) state.current = pickFruit(state);

  if (state.grid.size === 0) state.status = "won";
  else if (pastDanger(state) || state.shotsLeft <= 0) state.status = "lost";

  return { trace, cell, fruit, id: orb.id, popped, dropped, points, ceilingDropped };
}
