// Seed Rush — a match-3 puzzle. Pure logic, no Phaser (so it can be tested).
//
// Swap two neighbouring treats to line up 3 or more of the same kind,
// horizontally or vertically. Matches clear, everything above falls down, new
// treats drop in from the top, and any new lines clear too (cascades — each
// round of a cascade is worth more).
//
// Specials (made from bigger matches, set off when they're part of a match or
// caught in another special's blast):
//   4 in a line           → Line Shredder: clears its whole row (made from a
//                           horizontal line) or column (from a vertical line)
//   5 in a line, or L / T → Seed Bomb: clears the 3×3 area around it
//
// A swap must make a match, or it's undone (the move isn't used). Reach the
// level's target score within its moves to win; run out of moves to lose.
// If no swap could make a match, the board is shuffled.
//
// The board is board[row][col] = { id, kind, special } — kind is 0…5 (KINDS),
// special is null, "row", "col" or "bomb".

export const KINDS = [
  { key: "sunflower", name: "Sunflower seed" },
  { key: "millet", name: "Millet spray" },
  { key: "pepita", name: "Pumpkin seed" },
  { key: "safflower", name: "Safflower seed" },
  { key: "cranberry", name: "Dried cranberry" },
  { key: "peanut", name: "Peanut half" },
];

// Levels: target score within the move limit. Tuned with simulated players over
// 25 moves: one swapping at random scores ~3,800 (median), one always taking
// the best-scoring swap ~7,000 — so Level 1 is about a coin flip for random
// play, and Level 3 is a coin flip even for the best-swap player.
export const LEVELS = [
  { level: 1, target: 3500, moves: 25 },
  { level: 2, target: 5000, moves: 25 },
  { level: 3, target: 7000, moves: 25 },
  { level: 4, target: 7000, moves: 22, hardcore: true }, // Cockatoo: a swap that doesn't match ends the game
];

// The glowing orb (Big Mama's secret): a treat of its own that drops in now
// and then (one is on the board from the start). A match right next to one sets it off: it clears its whole row
// AND column. Line up 3 orbs and Herbie eats the whole board (ui/SecretGames.js).
export const ORB = KINDS.length; // its kind (never matches an ordinary treat)
export const ORB_CHANCE = 0.04; // per new treat dropping in (a few a game)
export const MAX_ORBS = 3; // never more than this on the board at once

export const POINTS_PER_TILE = 20; // × the cascade round (1, 2, 3…)
export const SPECIAL_BONUS = { row: 60, col: 60, bomb: 120 }; // for making a special

export function getLevel(n) {
  return LEVELS.find((l) => l.level === n) ?? LEVELS[0];
}

// ---------- board basics ----------

function newTile(state, kind) {
  return { id: state.nextId++, kind, special: null };
}

const inBounds = (state, r, c) => r >= 0 && r < state.rows && c >= 0 && c < state.cols;
export const key = (r, c) => `${r},${c}`;

/** A random kind that won't complete a line of 3 at (r, c) with the tiles left of / above it. */
function safeKind(state, r, c) {
  const b = state.board;
  const banned = new Set();
  if (c >= 2 && b[r][c - 1] && b[r][c - 2] && b[r][c - 1].kind === b[r][c - 2].kind) banned.add(b[r][c - 1].kind);
  if (r >= 2 && b[r - 1]?.[c] && b[r - 2]?.[c] && b[r - 1][c].kind === b[r - 2][c].kind) banned.add(b[r - 1][c].kind);
  const options = KINDS.map((_, k) => k).filter((k) => !banned.has(k));
  return options[Math.floor(state.random() * options.length)];
}

function fillFresh(state) {
  state.board = Array.from({ length: state.rows }, () => Array(state.cols).fill(null));
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) state.board[r][c] = newTile(state, safeKind(state, r, c));
  }
}

/** orbs: glowing orbs can drop in. moves / target override the level's (Big Mama: no move limit, she's timed). */
export function createGame({ level = 1, rows = 8, cols = 8, random = Math.random, orbs = false, moves, target } = {}) {
  const lv = getLevel(level);
  const state = {
    rows, cols, level: lv.level, target: target ?? lv.target, movesLeft: moves ?? lv.moves,
    score: 0, status: "playing", random, nextId: 1, board: null, orbs,
  };
  do {
    fillFresh(state);
    if (orbs) { // one glowing orb on the board from the start
      const r = Math.floor(random() * rows), c = Math.floor(random() * cols);
      state.board[r][c] = { ...newTile(state, ORB), special: "orb" };
    }
  } while (!hasValidMove(state));
  return state;
}

// ---------- matches ----------

/** All horizontal and vertical lines of 3+ of the same kind: [{ dir: "h"|"v", kind, cells: [{r,c}] }]. */
export function findRuns(state) {
  const runs = [];
  const b = state.board;
  for (const dir of ["h", "v"]) {
    const outer = dir === "h" ? state.rows : state.cols;
    const inner = dir === "h" ? state.cols : state.rows;
    for (let o = 0; o < outer; o++) {
      let start = 0;
      for (let i = 1; i <= inner; i++) {
        const at = (j) => (dir === "h" ? b[o][j] : b[j][o]);
        const same = i < inner && at(i) && at(start) && at(i).kind === at(start).kind;
        if (same) continue;
        if (i - start >= 3 && at(start)) {
          const cells = [];
          for (let j = start; j < i; j++) cells.push(dir === "h" ? { r: o, c: j } : { r: j, c: o });
          runs.push({ dir, kind: at(start).kind, cells });
        }
        start = i;
      }
    }
  }
  return runs;
}

/** Join runs that share a cell (an L or T is two runs sharing their corner). */
export function groupRuns(runs) {
  const groups = [];
  for (const run of runs) {
    const keys = new Set(run.cells.map((p) => key(p.r, p.c)));
    const touching = groups.filter((g) => [...keys].some((k) => g.keys.has(k)));
    const merged = { runs: [run], keys };
    for (const g of touching) {
      merged.runs.push(...g.runs);
      g.keys.forEach((k) => merged.keys.add(k));
      groups.splice(groups.indexOf(g), 1);
    }
    groups.push(merged);
  }
  return groups;
}

/** Which special a matched group makes, if any. */
export function specialForGroup(group) {
  const longest = Math.max(...group.runs.map((r) => r.cells.length));
  const hasH = group.runs.some((r) => r.dir === "h");
  const hasV = group.runs.some((r) => r.dir === "v");
  if (longest >= 5 || (hasH && hasV)) return "bomb";
  if (longest === 4) return group.runs.find((r) => r.cells.length === 4).dir === "h" ? "row" : "col";
  return null;
}

/** Cells a special clears when it goes off. */
function blastArea(state, r, c, special) {
  const cells = [];
  if (special === "row" || special === "orb") {
    for (let j = 0; j < state.cols; j++) cells.push({ r, c: j });
    if (special === "orb") for (let i = 0; i < state.rows; i++) { if (i !== r) cells.push({ r: i, c }); } // (row and column)
  } else if (special === "col") for (let i = 0; i < state.rows; i++) cells.push({ r: i, c });
  else if (special === "bomb") {
    for (let i = r - 1; i <= r + 1; i++) for (let j = c - 1; j <= c + 1; j++) if (inBounds(state, i, j)) cells.push({ r: i, c: j });
  }
  return cells;
}

// ---------- resolving a move ----------

/**
 * Clear every current match once (one round of a cascade), set off specials,
 * make new specials, then let tiles fall and refill. Returns what happened
 * (for animation), or null if there was nothing to clear.
 *   cleared     [{ r, c, tile }]
 *   activations [{ r, c, special }]   specials that went off
 *   created     [{ r, c, id, special }] new specials (that tile stays on the board)
 *   falls       [{ id, c, fromR, toR }]
 *   spawned     [{ tile, c, r, fromR }] new tiles (fromR is above the board)
 *   points, round
 */
function resolveRound(state, swapCells, round) {
  const runs = findRuns(state);
  if (!runs.length) return null;
  const b = state.board;
  const groups = groupRuns(runs);
  const toClear = new Map(); // key → {r, c}
  const created = [];
  const keepKeys = new Set(); // cells that become new specials (not cleared)

  let orbTrio = false;
  for (const g of groups) {
    const cells = [...g.keys].map((k) => { const [r, c] = k.split(",").map(Number); return { r, c }; });
    const isOrbs = g.runs.some((run) => run.kind === ORB);
    if (isOrbs) orbTrio = true; // three glowing orbs in a line!
    const special = isOrbs ? null : specialForGroup(g);
    if (special) {
      // Put it where the player swapped to, if that's in this match — otherwise the middle of its longest line
      const swapped = swapCells?.find((p) => g.keys.has(key(p.r, p.c)) && !b[p.r][p.c].special);
      const longest = g.runs.reduce((a, r) => (r.cells.length > a.cells.length ? r : a));
      const middle = longest.cells[Math.floor(longest.cells.length / 2)];
      let at = swapped ?? middle;
      if (b[at.r][at.c].special) at = cells.find((p) => !b[p.r][p.c].special) ?? at; // don't overwrite a special
      keepKeys.add(key(at.r, at.c));
      created.push({ r: at.r, c: at.c, id: b[at.r][at.c].id, special });
    }
    for (const p of cells) toClear.set(key(p.r, p.c), p);
  }
  for (const k of keepKeys) toClear.delete(k);
  // a match right next to a glowing orb sets it off
  for (const p of [...toClear.values()]) {
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const q = { r: p.r + dr, c: p.c + dc };
      if (inBounds(state, q.r, q.c) && b[q.r][q.c]?.special === "orb" && !keepKeys.has(key(q.r, q.c))) toClear.set(key(q.r, q.c), q);
    }
  }

  // Specials caught in the clear go off; their blasts can set off more specials
  const activations = [];
  const queue = [...toClear.values()].filter((p) => b[p.r][p.c].special);
  const done = new Set();
  while (queue.length) {
    const p = queue.shift();
    const k = key(p.r, p.c);
    if (done.has(k)) continue;
    done.add(k);
    const special = b[p.r][p.c].special;
    activations.push({ r: p.r, c: p.c, special });
    for (const q of blastArea(state, p.r, p.c, special)) {
      const qk = key(q.r, q.c);
      if (keepKeys.has(qk) || !b[q.r][q.c]) continue;
      if (!toClear.has(qk)) {
        toClear.set(qk, q);
        if (b[q.r][q.c].special) queue.push(q);
      }
    }
  }

  // Score, then clear
  let points = toClear.size * POINTS_PER_TILE * round;
  for (const cr of created) points += SPECIAL_BONUS[cr.special];
  state.score += points;
  const cleared = [...toClear.values()].map((p) => ({ r: p.r, c: p.c, tile: b[p.r][p.c] }));
  for (const p of toClear.values()) b[p.r][p.c] = null;
  for (const cr of created) b[cr.r][cr.c].special = cr.special;

  // Gravity: tiles fall to fill gaps; new tiles drop in from the top
  const falls = [];
  const spawned = [];
  let orbsLeft = state.orbs ? b.flat().filter((t) => t?.special === "orb").length : MAX_ORBS;
  for (let c = 0; c < state.cols; c++) {
    let write = state.rows - 1;
    for (let r = state.rows - 1; r >= 0; r--) {
      const t = b[r][c];
      if (!t) continue;
      if (write !== r) {
        b[write][c] = t;
        b[r][c] = null;
        falls.push({ id: t.id, c, fromR: r, toR: write });
      }
      write--;
    }
    const empty = write + 1;
    for (let r = write; r >= 0; r--) {
      let tile;
      if (orbsLeft < MAX_ORBS && state.random() < ORB_CHANCE) { tile = newTile(state, ORB); tile.special = "orb"; orbsLeft++; }
      else tile = newTile(state, Math.floor(state.random() * KINDS.length));
      b[r][c] = tile;
      spawned.push({ tile, c, r, fromR: r - empty });
    }
  }
  return { cleared, activations, created, falls, spawned, points, round, orbTrio };
}

// ---------- moves ----------

const adjacent = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;

function swapTiles(state, a, b) {
  const t = state.board[a.r][a.c];
  state.board[a.r][a.c] = state.board[b.r][b.c];
  state.board[b.r][b.c] = t;
}

/** Would swapping a and b make a match? (Board unchanged.) */
export function swapMakesMatch(state, a, b) {
  if (!inBounds(state, a.r, a.c) || !inBounds(state, b.r, b.c) || !adjacent(a, b)) return false;
  swapTiles(state, a, b);
  const ok = findRuns(state).length > 0;
  swapTiles(state, a, b);
  return ok;
}

/** Is there any swap that makes a match? */
export function hasValidMove(state) {
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      if (c + 1 < state.cols && swapMakesMatch(state, { r, c }, { r, c: c + 1 })) return true;
      if (r + 1 < state.rows && swapMakesMatch(state, { r, c }, { r: r + 1, c })) return true;
    }
  }
  return false;
}

/** Rearrange the same tiles so there's no match on the board but at least one possible move. */
function shuffle(state) {
  const tiles = state.board.flat();
  for (let attempt = 0; attempt < 300; attempt++) {
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(state.random() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }
    for (let r = 0; r < state.rows; r++) for (let c = 0; c < state.cols; c++) state.board[r][c] = tiles[r * state.cols + c];
    if (!findRuns(state).length && hasValidMove(state)) return;
  }
  do fillFresh(state); while (!hasValidMove(state)); // fallback: brand-new tiles
}

/**
 * Try to swap the tiles at a and b.
 *   Not neighbours, or no match → { valid: false } and nothing changes (no move used).
 *   Otherwise → { valid: true, steps, shuffled } — steps are the cascade rounds
 *   (see resolveRound), shuffled is true if the board had to be reshuffled.
 * Then: reaching the target wins; running out of moves loses.
 */
export function makeMove(state, a, b) {
  if (state.status !== "playing") return { valid: false };
  if (!swapMakesMatch(state, a, b)) return { valid: false };
  swapTiles(state, a, b);
  state.movesLeft -= 1;
  const steps = [];
  for (let round = 1; round <= 60; round++) {
    const step = resolveRound(state, round === 1 ? [a, b] : null, round);
    if (!step) break;
    steps.push(step);
  }
  let shuffled = false;
  if (!hasValidMove(state)) {
    shuffle(state);
    shuffled = true;
  }
  if (state.score >= state.target) state.status = "won";
  else if (state.movesLeft <= 0) state.status = "lost";
  return { valid: true, steps, shuffled, orbTrio: steps.some((st) => st.orbTrio) };
}

/** Every tile id on the board (for checks). */
export function allTiles(state) {
  return state.board.flat();
}
