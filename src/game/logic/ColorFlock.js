// Color Flock — timed floor-drop survival. Pure logic, no Phaser.
//
// An 8×8 floor of coloured tiles floats over the clouds. Each wave announces a
// target colour and starts a countdown; get Heather onto a tile of that colour.
// At 0.0 s every other tile falls away — if she's on one, she falls too. The
// safe tiles stay, the fallen ones pop back with fresh colours, and the next
// wave begins: fewer safe tiles, wind gusts, then a shorter timer. The tile
// you're standing on is never safe in the next wave, so you always have to move.
//
// Positions are in tile units: Heather's (x, y) is a point on the floor,
// 0…GRID; the tile under her is (floor(x), floor(y)).

export const GRID = 8;
export const COLORS = [
  { key: "red", name: "Red", hex: 0xe5484d, pattern: "dots" },
  { key: "blue", name: "Blue", hex: 0x3a7bd5, pattern: "stripes" },
  { key: "yellow", name: "Yellow", hex: 0xf5c518, pattern: "checks" },
  { key: "green", name: "Green", hex: 0x3fae4a, pattern: "waves" },
  { key: "purple", name: "Purple", hex: 0x8e5bd0, pattern: "stars" },
  { key: "orange", name: "Orange", hex: 0xf08a24, pattern: "diamonds" },
];
/** The Starry Night map's colours (a supporter map, ui/Maps.js): same patterns, brand new colours. */
export const STARRY_COLORS = [
  { key: "pink", name: "Pink", hex: 0xff6fae, pattern: "dots" },
  { key: "teal", name: "Teal", hex: 0x1fb5a8, pattern: "stripes" },
  { key: "lime", name: "Lime", hex: 0x9be03c, pattern: "checks" },
  { key: "indigo", name: "Indigo", hex: 0x5a5ee0, pattern: "waves" },
  { key: "coral", name: "Coral", hex: 0xff7f5c, pattern: "stars" },
  { key: "lavender", name: "Lavender", hex: 0xc39bf0, pattern: "diamonds" },
];
/** 🎵 The Music Hall map's colours (BIRDSSEED): stage-light brights, each with its own music pattern. */
export const MUSIC_COLORS = [
  { key: "magenta", name: "Magenta", hex: 0xe8308a, pattern: "notes" },
  { key: "cyan", name: "Cyan", hex: 0x1fc8e8, pattern: "keys" },
  { key: "gold", name: "Gold", hex: 0xf2c21a, pattern: "vinyl" },
  { key: "plum", name: "Plum", hex: 0x7a3ab0, pattern: "eq" },
  { key: "lime", name: "Lime", hex: 0x8ad82a, pattern: "bolts" },
  { key: "silver", name: "Silver", hex: 0xb8c0cc, pattern: "sound" },
];
/** 🏰 The Castle map's colours (Once Upon a Seed...): royal banners and old stone, each with its own castle pattern. */
export const CASTLE_COLORS = [
  { key: "crimson", name: "Crimson", hex: 0xb0203a, pattern: "hearts" },
  { key: "royal", name: "Royal Blue", hex: 0x2a4ab8, pattern: "shields" },
  { key: "gold", name: "Gold", hex: 0xe0b020, pattern: "crowns" },
  { key: "emerald", name: "Emerald", hex: 0x1f8a4a, pattern: "leaves" },
  { key: "amethyst", name: "Amethyst", hex: 0x8a5ac8, pattern: "gems" },
  { key: "stone", name: "Stone", hex: 0x8a8478, pattern: "bricks" },
];
/** BirdMantha's storm (a secret mini-game): dark greens, dark reds and dark purples, same patterns. */
export const BIRDMANTHA_COLORS = [
  { key: "blood", name: "Blood", hex: 0x8a1a22, pattern: "dots" },
  { key: "moss", name: "Moss", hex: 0x2e6a2a, pattern: "stripes" },
  { key: "plum", name: "Plum", hex: 0x5a2478, pattern: "checks" },
  { key: "wine", name: "Wine", hex: 0x5a0e1a, pattern: "waves" },
  { key: "pine", name: "Pine", hex: 0x16452a, pattern: "stars" },
  { key: "grape", name: "Grape", hex: 0x3a1650, pattern: "diamonds" },
];
/** ElectTrunks' night storm (a secret mini-game): the usual colours, darker, because it's night. */
const darken = (hex, f) => ((((hex >> 16) & 255) * f) << 16) | ((((hex >> 8) & 255) * f) << 8) | ((hex & 255) * f);
export const NIGHT_COLORS = COLORS.map((c) => ({ ...c, hex: darken(c.hex, 0.62) }));

// ---------- storms (Cockatiel, Cockatoo, and the secret mini-games) ----------
// A storm cloud gathers over a 3×3 patch of floor; when it strikes, a bird
// standing under it is zapped (Cockatiel / Cockatoo: a heart; 3 zaps in a row set off
// ElectTrunks). Lightning bolts (the secret mini-games) knock single tiles out
// of the floor while you're still running around.
export const STORM_SIZE = 3;
/** Is the bird inside the storm patch whose top-left tile is (r, c)? */
export function inStorm(st, r, c) {
  const here = tileUnder(st);
  return here.r >= r && here.r < r + STORM_SIZE && here.c >= c && here.c < c + STORM_SIZE;
}
/** Where the next storm gathers: usually right over the bird. */
export function pickStorm(st) {
  const here = tileUnder(st);
  const near = st.random() < 0.7;
  const clamp = (v) => Math.max(0, Math.min(GRID - STORM_SIZE, v));
  const r = near ? clamp(here.r - Math.floor(st.random() * STORM_SIZE)) : Math.floor(st.random() * (GRID - STORM_SIZE + 1));
  const c = near ? clamp(here.c - Math.floor(st.random() * STORM_SIZE)) : Math.floor(st.random() * (GRID - STORM_SIZE + 1));
  return { r, c };
}
/**
 * The tile a lightning bolt will hit: often the one under the bird, else a
 * random standing tile. It never takes a safe (target colour) tile when that
 * would leave fewer than 2, so a wave can always be survived.
 */
export function pickBolt(st) {
  const here = tileUnder(st);
  const standing = [];
  for (let r = 0; r < GRID; r++) for (let c = 0; c < GRID; c++) if (st.tiles[r][c].present) standing.push({ r, c });
  let safeLeft = 0;
  for (const { r, c } of standing) if (st.tiles[r][c].color === st.target) safeLeft++;
  const ok = ({ r, c }) => st.tiles[r][c].present && (st.tiles[r][c].color !== st.target || safeLeft > 2);
  if (st.random() < 0.55 && ok(here)) return here;
  const choices = standing.filter(ok);
  return choices.length ? choices[Math.floor(st.random() * choices.length)] : null;
}
/** A bolt hits (r, c): the tile falls away now. Returns true if the bird was on it. */
export function strikeTile(st, r, c) {
  if (!inside(r, c) || !st.tiles[r][c].present) return false;
  st.tiles[r][c].present = false;
  const here = tileUnder(st);
  if (here.r === r && here.c === c && st.status === "playing") {
    st.status = "lost";
    st.moveTarget = null;
    return true;
  }
  return false;
}

export const WAVES_TO_WIN = 12;
export const DROP_TIME = 1.5; // s the floor takes to fall away
export const RESET_TIME = 0.7; // s for the fallen tiles to pop back
export const SPEED = 4.2; // tiles per second

/** What a wave looks like. */
// Easy: more time, gentler wind · Hard: less time, stronger wind
const CF_LEVELS = { easy: { time: 3, wind: 0.6 }, normal: { time: 0, wind: 1 }, hard: { time: -2, wind: 1.3 }, hardcore: { time: -3, wind: 1.5 } }; // (a fall always ends it)

export function waveConfig(wave, level = "normal") {
  const L = CF_LEVELS[level] ?? CF_LEVELS.normal;
  const time = Math.max(4, (wave <= 6 ? 10 : Math.max(5, 10 - (wave - 6))) + L.time);
  let clusters, clusterSize;
  if (wave <= 3) { clusters = 3; clusterSize = [4, 6]; } // generous
  else if (wave <= 6) { clusters = 2; clusterSize = [3, 5]; } // fewer safe tiles
  else { clusters = wave >= 10 ? 2 : 3; clusterSize = [1, 3]; } // small, scattered
  const wind = (wave >= 4 ? Math.min(1.6, 0.9 + (wave - 4) * 0.1) : 0) * L.wind; // tiles/s of push
  return { wave, time, clusters, clusterSize, wind };
}

export function createGame({ random = Math.random, level = "normal" } = {}) {
  const st = {
    random,
    level,
    wave: 0,
    tiles: Array.from({ length: GRID }, () => Array.from({ length: GRID }, () => ({ color: 0, present: true }))),
    target: -1,
    timeLeft: 0,
    phase: "announce", // announce → drop → reset → announce …
    phaseTime: 0,
    x: GRID / 2,
    y: GRID / 2,
    moveTarget: null, // tap-to-move destination
    friend: null, // 🤝 playing together: your friend's bird ({ x, y, moveTarget }), steered by their taps
    gust: null, // { dx, dy, left }
    gustCooldown: 3,
    status: "playing", // playing | won | lost
  };
  for (const row of st.tiles) for (const t of row) t.color = Math.floor(random() * COLORS.length);
  nextWave(st);
  return st;
}

const inside = (r, c) => r >= 0 && c >= 0 && r < GRID && c < GRID;

/** Start the next wave: new target, fresh colours for fallen tiles, safe clusters. */
export function nextWave(st) {
  const r = st.random;
  st.wave += 1;
  const cfg = waveConfig(st.wave, st.level);
  st.cfg = cfg;
  const old = st.target;
  do st.target = Math.floor(r() * COLORS.length); while (st.target === old);
  // Every tile comes back; any that showed the new target colour by chance get
  // another colour, so the only safe tiles are the planned clusters.
  for (const row of st.tiles) for (const t of row) {
    if (!t.present) t.color = Math.floor(r() * COLORS.length);
    t.present = true;
    while (t.color === st.target) t.color = Math.floor(r() * COLORS.length);
  }
  // Grow the safe clusters (never on a tile a bird is standing on: no staying put)
  const here = tileUnder(st), there = st.friend && tileUnder(st.friend);
  const isHere = (rr, cc) => (rr === here.r && cc === here.c) || (!!there && rr === there.r && cc === there.c);
  for (let k = 0; k < cfg.clusters; k++) {
    const want = cfg.clusterSize[0] + Math.floor(r() * (cfg.clusterSize[1] - cfg.clusterSize[0] + 1));
    let cr, cc;
    do { cr = Math.floor(r() * GRID); cc = Math.floor(r() * GRID); } while (isHere(cr, cc));
    const cluster = [[cr, cc]];
    st.tiles[cr][cc].color = st.target;
    let guard = 0;
    while (cluster.length < want && guard++ < 100) {
      [cr, cc] = cluster[Math.floor(r() * cluster.length)];
      const [dr, dc] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(r() * 4)];
      const nr = cr + dr, nc = cc + dc;
      if (!inside(nr, nc) || isHere(nr, nc) || st.tiles[nr][nc].color === st.target) continue;
      st.tiles[nr][nc].color = st.target;
      cluster.push([nr, nc]);
    }
  }
  st.timeLeft = cfg.time;
  st.phase = "announce";
  st.phaseTime = 0;
  st.gust = null;
  st.gustCooldown = 2 + r() * 2;
  return cfg;
}

export function safeCount(st) {
  let n = 0;
  for (const row of st.tiles) for (const t of row) if (t.color === st.target) n++;
  return n;
}

/** The tile Heather (or any bird: { x, y }) is standing on. */
export function tileUnder(st) {
  const c = Math.min(GRID - 1, Math.max(0, Math.floor(st.x)));
  const r = Math.min(GRID - 1, Math.max(0, Math.floor(st.y)));
  return { r, c };
}

/** Tap-to-move: head for the centre of a tile. */
export function setMoveTarget(st, r, c) {
  if (!inside(r, c)) return;
  st.moveTarget = { x: c + 0.5, y: r + 0.5 };
}

// ---------- 🤝 playing together: a second bird on the board ----------
// Your friend's bird stands next to yours and goes where they tap. It's a team:
// if either bird falls, the game's lost; you win together.

/** Put your friend's bird on the board, on a tile beside yours that's still there. */
export function addFriend(st) {
  if (st.friend) return st.friend;
  const { r, c } = tileUnder(st);
  const spots = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1], [0, 0]]
    .map(([dr, dc]) => [r + dr, c + dc]).filter(([rr, cc]) => inside(rr, cc) && st.tiles[rr][cc].present);
  const [fr, fc] = spots[0] ?? [r, c];
  st.friend = { x: fc + 0.5, y: fr + 0.5, moveTarget: null };
  return st.friend;
}

/** Your friend left: their bird flies off. */
export function removeFriend(st) { st.friend = null; }

/** Your friend tapped a tile: their bird heads there. */
export function setFriendTarget(st, r, c) {
  if (!st.friend || !inside(r, c)) return;
  st.friend.moveTarget = { x: c + 0.5, y: r + 0.5 };
}

/** Move a bird toward its tap target (keys win, for your own bird), plus the wind. */
function moveBird(st, b, dt, dir, wind) {
  let vx = 0, vy = 0;
  if (dir.x || dir.y) {
    b.moveTarget = null;
    const len = Math.hypot(dir.x, dir.y);
    vx = (dir.x / len) * SPEED;
    vy = (dir.y / len) * SPEED;
  } else if (b.moveTarget) {
    const dx = b.moveTarget.x - b.x, dy = b.moveTarget.y - b.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.05) b.moveTarget = null;
    else {
      const sp = Math.min(SPEED, d / dt);
      vx = (dx / d) * sp;
      vy = (dy / d) * sp;
    }
  }
  const moving = vx !== 0 || vy !== 0;
  b.x += (vx + wind.x) * dt;
  b.y += (vy + wind.y) * dt;
  return moving;
}

/** Off the edge, or over a hole? ("edge" | "hole" | null) */
function fallen(st, b) {
  if (b.x < 0 || b.x >= GRID || b.y < 0 || b.y >= GRID) return "edge";
  const { r, c } = tileUnder(b);
  return st.tiles[r][c].present ? null : "hole";
}

/**
 * Advance by dt seconds. `dir` = { x, y } from the keys (-1…1 each; 0,0 = none).
 * Returns events: { tick: whole seconds left when it changed, drop, fell, offEdge, reset, gust, won }.
 */
export function step(st, dt, dir = { x: 0, y: 0 }) {
  const ev = { tick: null, drop: false, fell: false, reset: false, gust: null, won: false, moving: false };
  if (st.status !== "playing") return ev;
  dt = Math.min(dt, 0.05);
  st.phaseTime += dt;

  if (st.phase === "announce") {
    // Wind gusts (wave 4+) push every bird the same way
    const wind = { x: 0, y: 0 };
    if (st.cfg.wind) {
      if (st.gust) {
        wind.x = st.gust.dx * st.cfg.wind;
        wind.y = st.gust.dy * st.cfg.wind;
        st.gust.left -= dt;
        if (st.gust.left <= 0) st.gust = null;
      } else if ((st.gustCooldown -= dt) <= 0) {
        const a = st.random() * Math.PI * 2;
        st.gust = { dx: Math.cos(a), dy: Math.sin(a), left: 1.1 };
        st.gustCooldown = 2.5 + st.random() * 2.5;
        ev.gust = st.gust;
      }
    }
    // Movement: keys win over a tap target
    ev.moving = moveBird(st, st, dt, dir, wind);
    if (st.friend) ev.friendMoving = moveBird(st, st.friend, dt, { x: 0, y: 0 }, wind);
    // There are no walls: step (or get blown) off the edge, or into a hole a lightning bolt
    // knocked out, and she falls (and so does your friend's bird)
    for (const [b, who] of [[st, null], [st.friend, "friend"]]) {
      const why = b && fallen(st, b);
      if (!why) continue;
      st.status = "lost";
      st.moveTarget = null;
      if (st.friend) st.friend.moveTarget = null;
      st.gust = null;
      ev.fell = true;
      if (why === "edge") ev.offEdge = true; else ev.hole = true;
      if (who) ev.friendFell = true;
      return ev;
    }

    const before = Math.ceil(st.timeLeft);
    st.timeLeft = Math.max(0, st.timeLeft - dt);
    if (Math.ceil(st.timeLeft) !== before) ev.tick = Math.ceil(st.timeLeft);
    if (st.timeLeft <= 0) {
      // Drop every tile that isn't the target colour
      for (const row of st.tiles) for (const t of row) if (t.color !== st.target) t.present = false;
      st.phase = "drop";
      st.phaseTime = 0;
      st.moveTarget = null;
      st.gust = null;
      ev.drop = true;
      if (st.friend) st.friend.moveTarget = null;
      const { r, c } = tileUnder(st);
      if (!st.tiles[r][c].present) {
        st.status = "lost";
        ev.fell = true;
      } else if (st.friend) {
        const f = tileUnder(st.friend);
        if (!st.tiles[f.r][f.c].present) {
          st.status = "lost";
          ev.fell = true;
          ev.friendFell = true;
        }
      }
    }
  } else if (st.phase === "drop" && st.phaseTime >= DROP_TIME) {
    if (st.wave >= WAVES_TO_WIN) {
      st.status = "won";
      ev.won = true;
      return ev;
    }
    st.phase = "reset";
    st.phaseTime = 0;
  } else if (st.phase === "reset" && st.phaseTime >= RESET_TIME) {
    nextWave(st);
    ev.reset = true;
  }
  return ev;
}
