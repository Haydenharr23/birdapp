// Retreat — a side-scrolling runner. Pure logic, no Phaser.
//
// Maysilee runs right through a cozy house while a giant hand chases him from
// the left. Jump (Space / Up / tap) over things on the floor; crouch (Down) under
// things hanging overhead. Clipping something costs one of his 3 feathers and
// the hand lunges closer; running clean lets him pull ahead again. The house
// scrolls faster the further he gets.
//
//   Story Run — reach the bookshelf sanctuary at 1,500 m.
//   Endless   — run as far as you can (best distance is kept).
//
// Units: pixels and seconds. y grows downward; the floor is at y = 0 and
// heights above it are negative (so the bird's feet are at state.y ≤ 0).

export const TUNING = {
  birdX: 120, // where Maysilee runs on screen (the world scrolls past him)
  birdW: 30,
  standH: 42,
  crouchH: 22,
  jumpVelocity: 780, // px/s up at take-off
  riseGravity: 2500, // px/s² while rising with jump held
  fallGravity: 3600, // snappy fall
  releaseCut: 320, // letting go early caps upward speed here (short hop)
  coyoteTime: 0.1, // s after running off… (well, after landing) a jump still counts
  jumpBuffer: 0.12, // s a jump pressed just before landing is remembered
  startSpeed: 270, // px/s
  maxSpeed: 520,
  speedPerMetre: 0.15, // px/s faster per metre run
  pxPerMetre: 20,
  invulnerable: 1.1, // s after a hit
  feathers: 3,
  handStart: 60, // how far behind the hand is (0 = caught)
  handMax: 85,
  handLunge: 24, // closer per hit
  handRecover: 2.2, // further per second while running clean
  storyDistance: 1500, // m
};

// Obstacles. Ground ones sit on the floor (jump them); overhead ones hang
// down to `bottom` px above the floor (duck under them: a crouching bird's
// top is crouchH up, a standing bird's is standH).
export const OBSTACLES = {
  dish: { kind: "dish", place: "ground", w: 38, h: 18, name: "water dish" },
  ball: { kind: "ball", place: "ground", w: 30, h: 30, roll: 70, name: "rolling toy ball" },
  books: { kind: "books", place: "ground", w: 32, h: 40, name: "book stack" },
  cord: { kind: "cord", place: "ground", w: 64, h: 10, name: "cord" },
  lamp: { kind: "lamp", place: "overhead", w: 38, bottom: 30, name: "pendant lamp" },
  table: { kind: "table", place: "overhead", w: 96, bottom: 30, name: "coffee-table edge" },
  curtain: { kind: "curtain", place: "overhead", w: 54, bottom: 30, name: "curtain" },
  // A little dinosaur statue (Normal / Hard only). Bumping it doesn't hurt —
  // but bump three in a row and Maysilee de-evolves (the Maysisourus secret).
  dino: { kind: "dino", place: "ground", w: 34, h: 44, statue: true, name: "dinosaur statue" },
};
export const DINO_CHANCE = 0.1; // of obstacles, when dinos are on
export const DINOS_IN_A_ROW = 3;
const GROUND_KINDS = ["dish", "ball", "books", "cord"];
const OVERHEAD_KINDS = ["lamp", "table", "curtain"];

export const MODES = ["story", "endless"];

/** Easy: slower and 4 feathers · Normal: as tuned · Hard: faster and only 2 feathers. */
export const RETREAT_LEVELS = {
  easy: { speed: 0.85, feathers: 4 },
  normal: { speed: 1, feathers: 3 },
  hard: { speed: 1.2, feathers: 2 },
  hardcore: { speed: 1.3, feathers: 1 }, // Cockatoo: one hit and the hand gets you
};

export function createRun({ mode = "story", random = Math.random, level = "normal", dinos = false } = {}) {
  const L = RETREAT_LEVELS[level] ?? RETREAT_LEVELS.normal;
  return {
    mode,
    random,
    level,
    speedScale: L.speed,
    maxFeathers: L.feathers,
    time: 0,
    distance: 0, // metres
    speed: TUNING.startSpeed * L.speed,
    y: 0, // feet height (≤ 0)
    vy: 0,
    onGround: true,
    crouching: false,
    sinceGround: 0,
    bufferedJump: -1, // time left on a buffered jump press (< 0 = none)
    jumpHeld: false,
    feathers: L.feathers,
    hand: TUNING.handStart,
    invulnerable: 0,
    obstacles: [], // { id, kind, x (left edge, screen px), …OBSTACLES[kind] }
    nextSpawn: 520, // px of scrolling until the next obstacle
    nextId: 1,
    status: "running", // running | won | lost | dino (3 statues bumped)
    hits: 0,
    dinos, // dinosaur statues can show up
    dinoStreak: 0, // statues bumped in a row
  };
}

/** The bird's hitbox (screen x, y relative to the floor). */
export function birdBox(state) {
  const h = state.crouching && state.onGround ? TUNING.crouchH : TUNING.standH;
  return { x: TUNING.birdX - TUNING.birdW / 2, y: state.y - h, w: TUNING.birdW, h };
}

/** An obstacle's hitbox (slightly forgiving). */
export function obstacleBox(o) {
  const inset = 6;
  if (o.place === "ground") return { x: o.x + inset, y: -o.h + inset, w: o.w - inset * 2, h: o.h - inset };
  return { x: o.x + inset, y: -2000, w: o.w - inset * 2, h: 2000 - o.bottom };
}

export function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Press jump (the start of a tap / key press). */
export function pressJump(state) {
  state.jumpHeld = true;
  state.bufferedJump = TUNING.jumpBuffer;
}

/** Let go of jump: an early release makes a shorter hop. */
export function releaseJump(state) {
  state.jumpHeld = false;
  if (state.vy < -TUNING.releaseCut) state.vy = -TUNING.releaseCut;
}

export function setCrouch(state, on) {
  state.crouching = on;
}

function spawn(state) {
  const r = state.random;
  if (state.dinos && state.distance > 40 && r() < DINO_CHANCE) {
    const o = { id: state.nextId++, ...OBSTACLES.dino, x: 420 };
    state.obstacles.push(o);
    state.nextSpawn = state.speed * (0.9 + r() * 0.6) + o.w;
    return o;
  }
  // Overhead things show up a little later in the run
  const overheadChance = state.distance < 60 ? 0 : 0.4;
  const kinds = r() < overheadChance ? OVERHEAD_KINDS : GROUND_KINDS;
  const kind = kinds[Math.floor(r() * kinds.length)];
  const o = { id: state.nextId++, ...OBSTACLES[kind], x: 420 };
  state.obstacles.push(o);
  // Gap to the next one: enough time to land and react, shrinking a bit with speed
  const minTime = 0.78 + (o.place === "ground" ? 0.12 : 0);
  const gapTime = minTime + r() * 0.75;
  state.nextSpawn = state.speed * gapTime + o.w;
  return o;
}

/**
 * Advance the run by dt seconds. Returns events for sound/animation:
 *   { jumped, landed, hit: obstacle|null, spawned: obstacle|null, won, caught,
 *     dino: statue bumped|null, dinoTrio: the third in a row (the run stops) }
 */
export function step(state, dt) {
  const T = TUNING;
  const ev = { jumped: false, landed: false, hit: null, spawned: null, won: false, caught: false, dino: null, dinoTrio: false };
  if (state.status !== "running") return ev;
  dt = Math.min(dt, 0.05);
  state.time += dt;

  // Speed ramps with distance
  state.speed = Math.min(T.maxSpeed, T.startSpeed + state.distance * T.speedPerMetre) * (state.speedScale ?? 1);
  const dx = state.speed * dt;
  state.distance += dx / T.pxPerMetre;

  // Jumping: buffered presses + coyote time
  if (state.bufferedJump >= 0) state.bufferedJump -= dt;
  if (state.onGround) state.sinceGround = 0;
  else state.sinceGround += dt;
  if (state.bufferedJump >= 0 && state.sinceGround <= T.coyoteTime && state.vy >= 0) {
    state.vy = -T.jumpVelocity;
    state.onGround = false;
    state.sinceGround = T.coyoteTime + 1; // no double jump
    state.bufferedJump = -1;
    ev.jumped = true;
    if (!state.jumpHeld) state.vy = -T.releaseCut * 1.6; // a tap that's already let go: small hop
  }
  if (!state.onGround) {
    const g = state.vy < 0 && state.jumpHeld ? T.riseGravity : T.fallGravity;
    state.vy += g * dt;
    state.y += state.vy * dt;
    if (state.y >= 0) {
      state.y = 0;
      state.vy = 0;
      state.onGround = true;
      ev.landed = true;
    }
  }

  // Obstacles scroll past
  for (const o of state.obstacles) o.x -= dx + (o.roll ?? 0) * dt;
  state.obstacles = state.obstacles.filter((o) => o.x + o.w > -60);
  state.nextSpawn -= dx;
  const nearGoal = state.mode === "story" && state.distance > T.storyDistance - 25;
  if (state.nextSpawn <= 0 && !nearGoal) ev.spawned = spawn(state);

  // Dinosaur statues: a bump is harmless and counts toward the streak;
  // one that goes by untouched breaks it
  const me0 = birdBox(state);
  for (const o of state.obstacles) {
    if (!o.statue || o.hit || o.passed) continue;
    if (overlaps(me0, obstacleBox(o))) {
      o.hit = true;
      state.dinoStreak += 1;
      ev.dino = o;
    } else if (o.x + o.w < me0.x) {
      o.passed = true;
      state.dinoStreak = 0;
    }
  }
  if (state.dinoTrigger !== false && state.dinoStreak >= DINOS_IN_A_ROW) {
    state.status = "dino";
    ev.dinoTrio = true;
    return ev;
  }

  // Collisions
  if (state.invulnerable > 0) state.invulnerable -= dt;
  else {
    const me = birdBox(state);
    const hit = state.obstacles.find((o) => !o.hit && !o.statue && overlaps(me, obstacleBox(o)));
    if (hit) {
      hit.hit = true;
      state.hits += 1;
      state.feathers -= 1;
      state.hand = Math.max(0, state.hand - T.handLunge);
      state.invulnerable = T.invulnerable;
      ev.hit = hit;
    }
  }
  if (!ev.hit) state.hand = Math.min(T.handMax, state.hand + T.handRecover * dt);

  if (state.feathers <= 0 || state.hand <= 0) {
    state.status = "lost";
    ev.caught = true;
  } else if (state.mode === "story" && state.distance >= T.storyDistance) {
    state.status = "won";
    ev.won = true;
  }
  return ev;
}
