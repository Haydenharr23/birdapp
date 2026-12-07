// Birddoku (bird region puzzle) — pure logic, no Phaser.
//
// The board is n×n (5, 7 or 9), split into n connected, irregular colored
// regions. Place n birds so that there is exactly one bird in every row,
// every column and every region, and no two birds touch (not even
// diagonally). Every generated puzzle has exactly one solution.
//
// Cells are a flat array, index = row * n + col.
// A solution is stored as cols[row] = the column of that row's bird.

export const SIZES = [
  { size: 5, label: "Beginner" },
  { size: 7, label: "Intermediate" },
  { size: 9, label: "Advanced" },
];

// Soft pastel palette. `group` marks colours that look alike — regions that
// touch never share a group, so their boundaries are easy to see.
export const PALETTE = [
  { name: "Dusty rose", color: 0xe6b8bc, group: "pink" },
  { name: "Peach", color: 0xf7cdb0, group: "warm" },
  { name: "Butter yellow", color: 0xf4e4a1, group: "yellow" },
  { name: "Sage green", color: 0xc5d6b0, group: "green" },
  { name: "Mint green", color: 0xb5e2cf, group: "green" },
  { name: "Powder blue", color: 0xbcd9ee, group: "blue" },
  { name: "Periwinkle", color: 0xc3c6f0, group: "blue" },
  { name: "Lavender", color: 0xdcc8ec, group: "purple" },
  { name: "Bubblegum pink", color: 0xf5bfd9, group: "pink" },
  // Extra shades so boards up to 12×12 still get one colour per region
  { name: "Soft coral", color: 0xf2b3a2, group: "coral" },
  { name: "Pale aqua", color: 0xbde6e6, group: "aqua" },
  { name: "Lilac grey", color: 0xd3cde0, group: "grey" },
];

function shuffle(arr, random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function neighbors4(n, i) {
  const r = Math.floor(i / n);
  const c = i % n;
  const out = [];
  if (r > 0) out.push(i - n);
  if (r < n - 1) out.push(i + n);
  if (c > 0) out.push(i - 1);
  if (c < n - 1) out.push(i + 1);
  return out;
}

/** A random bird placement: one per row and column, none touching. */
export function randomPlacement(n, random = Math.random) {
  const cols = [];
  const used = new Set();
  const place = (r) => {
    if (r === n) return true;
    for (const c of shuffle([...Array(n).keys()], random)) {
      if (used.has(c) || (r > 0 && Math.abs(c - cols[r - 1]) <= 1)) continue;
      cols[r] = c;
      used.add(c);
      if (place(r + 1)) return true;
      used.delete(c);
    }
    return false;
  };
  return place(0) ? cols : null;
}

/**
 * Grow n regions outward from the birds — winding shapes of different sizes —
 * while keeping `cols` the ONLY solution the whole time.
 *
 * It starts with just the birds' own squares (so the answer is trivially
 * unique) and adds one square at a time to a neighbouring region. Adding a
 * square can only ever create new solutions, so after each addition it checks
 * there's still exactly one; if not, it tries that square in a different
 * neighbouring region instead. Returns regionOf[cell], or null on a dead end.
 * frozen = a region that never grows (stays its bird's single square), or -1.
 */
export function growRegions(n, cols, random = Math.random, frozen = -1) {
  const regionOf = Array(n * n).fill(-1);
  cols.forEach((c, r) => (regionOf[r * n + c] = r));
  const speed = Array.from({ length: n }, () => 0.6 + random() * 0.9);
  const sizeOf = Array(n).fill(1);
  const cap = Math.ceil(n * 1.8); // keep regions from swallowing the board
  let left = n * n - n;

  while (left > 0) {
    // Open squares touching at least one region
    const frontier = [];
    for (let i = 0; i < n * n; i++) {
      if (regionOf[i] !== -1) continue;
      const adj = [...new Set(neighbors4(n, i).map((j) => regionOf[j]).filter((k) => k >= 0 && k !== frozen))];
      if (adj.length) frontier.push({ i, adj });
    }

    // Try squares in a random order, favouring ones that
    //  - grow the smallest regions (single squares first) → balanced sizes
    //  - extend a region as a thin arm (touching it on one side) → winding shapes
    const scored = frontier.map((f) => {
      const thin = f.adj.some((k) => neighbors4(n, f.i).filter((j) => regionOf[j] === k).length === 1);
      const smallest = Math.min(...f.adj.map((k) => sizeOf[k]));
      const score = random() * 0.8 + (thin ? 0.4 : 0) + (1 - smallest / cap) * 1.2 + (smallest === 1 ? 2 : 0);
      return { ...f, score };
    }).sort((x, y) => y.score - x.score);

    let placed = false;
    for (const { i, adj } of scored) {
      // Smaller (and faster-growing) regions get first pick; full regions go last
      const order = adj
        .map((k) => ({ k, w: (sizeOf[k] >= cap ? -10 : 0) + (random() * speed[k]) / sizeOf[k] }))
        .sort((x, y) => y.w - x.w);
      for (const { k } of order) {
        regionOf[i] = k;
        if (findSolutions(n, regionOf, 2).length === 1) {
          sizeOf[k] += 1;
          placed = true;
          break;
        }
        regionOf[i] = -1;
      }
      if (placed) break;
    }
    if (!placed) {
      // Stuck: every open square would allow a second solution. Hand the last
      // few squares to their smallest neighbouring region, then repair.
      if (!fillRemaining(n, regionOf, sizeOf, random, frozen)) return null;
      return repairUnique(n, regionOf, cols, random, 80, frozen) ? regionOf : null;
    }
    left--;
  }
  return regionOf;
}

function fillRemaining(n, regionOf, sizeOf, random, frozen = -1) {
  let open = regionOf.filter((k) => k === -1).length;
  for (let pass = 0; open > 0; pass++) {
    if (pass > n * n) return false;
    for (const i of shuffle([...regionOf.keys()], random)) {
      if (regionOf[i] !== -1) continue;
      const adj = neighbors4(n, i).map((j) => regionOf[j]).filter((k) => k >= 0 && k !== frozen);
      if (!adj.length) continue;
      const k = adj.reduce((a, b) => (sizeOf[b] < sizeOf[a] ? b : a));
      regionOf[i] = k;
      sizeOf[k] += 1;
      open -= 1;
    }
  }
  return true;
}

/**
 * Nudge region borders until `cols` is the only solution again.
 * Each round collects the other solutions and moves the square most of them
 * use into a neighbouring region — which breaks all of those at once (its old
 * region loses their bird; its new region gets a second one), while our
 * solution stays valid.
 */
function repairUnique(n, regionOf, cols, random, maxRounds = 80, frozen = -1) {
  const ours = new Set(cols.map((c, r) => r * n + c));
  for (let round = 0; round < maxRounds; round++) {
    const others = findSolutions(n, regionOf, 40).filter((sol) => sol.some((c, r) => c !== cols[r]));
    if (!others.length) return true;

    const uses = new Map();
    for (const sol of others) {
      sol.forEach((c, r) => {
        const cell = r * n + c;
        if (!ours.has(cell)) uses.set(cell, (uses.get(cell) ?? 0) + 1);
      });
    }
    const candidates = shuffle([...uses.keys()], random).sort((x, y) => uses.get(y) - uses.get(x));

    let moved = false;
    for (const cell of candidates) {
      const from = regionOf[cell];
      if (regionOf.filter((v) => v === from).length <= 2) continue; // keep regions at 2+ squares
      for (const j of shuffle(neighbors4(n, cell), random)) {
        const to = regionOf[j];
        if (to === from || to === frozen) continue;
        regionOf[cell] = to;
        if (isConnected(n, regionOf, from)) {
          moved = true;
          break;
        }
        regionOf[cell] = from; // would split the old region — undo
      }
      if (moved) break;
    }
    if (!moved) return false;
  }
  return false;
}

/** Is region k still one connected piece? */
function isConnected(n, regionOf, k) {
  const cells = regionOf.flatMap((v, i) => (v === k ? [i] : []));
  if (!cells.length) return false;
  const seen = new Set([cells[0]]);
  const stack = [cells[0]];
  while (stack.length) {
    const i = stack.pop();
    for (const j of neighbors4(n, i)) {
      if (regionOf[j] === k && !seen.has(j)) {
        seen.add(j);
        stack.push(j);
      }
    }
  }
  return seen.size === cells.length;
}

/**
 * Up to `limit` solutions (each as cols[row]).
 *
 * Searches smartly: at every step it picks the row, column or region with the
 * FEWEST squares still open and tries only those. Placing a bird closes its
 * row, column, region and the 8 squares around it. This stays fast even on
 * 12×12 boards. Squares not yet assigned to a region (-1) are treated as closed.
 */
export function findSolutions(n, regionOf, limit = 2) {
  const total = n * n;
  // units[u]: rows 0..n-1, columns n..2n-1, regions 2n..3n-1
  const units = Array.from({ length: 3 * n }, () => []);
  const unitsOf = Array.from({ length: total }, () => []);
  for (let i = 0; i < total; i++) {
    if (regionOf[i] < 0) continue; // not in a region yet → can't hold a bird
    const us = [Math.floor(i / n), n + (i % n), 2 * n + regionOf[i]];
    for (const u of us) units[u].push(i);
    unitsOf[i] = us;
  }
  const near = Array.from({ length: total }, (_, i) => {
    const r = Math.floor(i / n);
    const c = i % n;
    const out = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr;
        const cc = c + dc;
        if ((dr || dc) && rr >= 0 && rr < n && cc >= 0 && cc < n) out.push(rr * n + cc);
      }
    }
    return out;
  });

  const open = Uint8Array.from(regionOf, (k) => (k >= 0 ? 1 : 0));
  const done = new Uint8Array(3 * n);
  const birds = [];
  const found = [];

  const search = (placed) => {
    if (found.length >= limit) return;
    if (placed === n) {
      const cols = Array(n);
      for (const i of birds) cols[Math.floor(i / n)] = i % n;
      found.push(cols);
      return;
    }
    // The unfinished unit with the fewest open squares
    let best = -1;
    let bestCount = Infinity;
    for (let u = 0; u < 3 * n; u++) {
      if (done[u]) continue;
      let count = 0;
      for (const i of units[u]) count += open[i];
      if (count === 0) return; // dead end: this row/column/region can't get a bird
      if (count < bestCount) {
        best = u;
        bestCount = count;
        if (count === 1) break;
      }
    }
    for (const i of units[best]) {
      if (!open[i]) continue;
      // Place a bird at i: close its units and its neighbours
      const closed = [];
      const close = (j) => {
        if (open[j]) {
          open[j] = 0;
          closed.push(j);
        }
      };
      for (const u of unitsOf[i]) {
        done[u] = 1;
        for (const j of units[u]) close(j);
      }
      for (const j of near[i]) close(j);
      birds.push(i);

      search(placed + 1);

      birds.pop();
      for (const j of closed) open[j] = 1;
      for (const u of unitsOf[i]) done[u] = 0;
      if (found.length >= limit) return;
    }
  };
  search(0);
  return found;
}

/**
 * Give each region its own pastel colour, so that regions that touch never
 * share a colour group (e.g. never two pinks or two greens side by side).
 * Returns colorIndex[region] (indexes into PALETTE).
 */
export function assignColors(n, regionOf, random = Math.random) {
  const touching = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < n * n; i++) {
    for (const j of neighbors4(n, i)) {
      if (regionOf[i] !== regionOf[j]) touching[regionOf[i]].add(regionOf[j]);
    }
  }
  const order = [...Array(n).keys()].sort((a, b) => touching[b].size - touching[a].size);
  const result = Array(n).fill(-1);
  const used = new Set();
  let steps = 0;
  const tryColor = (k, strict) => {
    if (k === order.length) return true;
    if (++steps > 20000) return false; // give up on the perfect arrangement
    const region = order[k];
    for (const p of shuffle([...PALETTE.keys()], random)) {
      if (used.has(p)) continue;
      if (strict && [...touching[region]].some((o) => result[o] !== -1 && PALETTE[result[o]].group === PALETTE[p].group)) continue;
      result[region] = p;
      used.add(p);
      if (tryColor(k + 1, strict)) return true;
      used.delete(p);
      result[region] = -1;
    }
    return false;
  };
  if (!tryColor(0, true)) {
    result.fill(-1);
    used.clear();
    steps = 0;
    tryColor(0, false); // every region still gets a different colour
  }
  return result;
}

/**
 * A new puzzle: { size, regionOf, colors, solution } where solution[row] is
 * the column of that row's bird. Exactly one solution; every region has
 * between 2 cells and about twice the average; regions aren't all the same size.
 * single: one colour is a single square (only its bird can go there; a free
 * starting clue), and every other region still has 2+.
 */
export function generatePuzzle({ size = 7, random = Math.random, maxAttempts = 400, single = false } = {}) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const cols = randomPlacement(size, random);
    if (!cols) continue;
    const frozen = single ? Math.floor(random() * size) : -1;
    const regionOf = growRegions(size, cols, random, frozen);
    if (!regionOf) continue;

    const sizes = Array.from({ length: size }, (_, k) => regionOf.filter((v) => v === k).length);
    const maxSize = Math.ceil(size * 2);
    if (sizes.some((s, k) => (k === frozen ? s !== 1 : s < 2 || s > maxSize)) || sizes.every((s) => s === sizes[0])) continue;

    return { size, regionOf, colors: assignColors(size, regionOf, random), solution: cols };
  }
  throw new Error("Couldn't generate a puzzle");
}

// ---------- Playing a puzzle (with hearts) ----------

export const MARK_NONE = 0;
export const MARK_BIRD = 1; // a correctly placed bird (stays for good)
export const MARK_X = 2; // the player's own "no bird here" — can be undone
export const MARK_WRONG = 3; // a bird tried in the wrong square — bold X, permanent
export const MARK_AUTO = 4; // crossed off automatically: the rules rule this square out (locked)

export const START_HEARTS = 3;

/**
 * Cross off every square the placed birds rule out: the rest of each bird's
 * row, column and colour region, and the 8 squares around it. (These can never
 * hold a bird, so they're locked.) Returns how many squares were crossed off.
 */
export function autoCross(game) {
  const { size, regionOf } = game.puzzle;
  const birds = game.marks.flatMap((m, i) => (m === MARK_BIRD ? [i] : []));
  let changed = 0;
  for (let i = 0; i < size * size; i++) {
    if (game.marks[i] !== MARK_NONE && game.marks[i] !== MARK_X) continue;
    const r = Math.floor(i / size);
    const c = i % size;
    const ruledOut = birds.some((b) => {
      const br = Math.floor(b / size);
      const bc = b % size;
      return br === r || bc === c || regionOf[b] === regionOf[i] || (Math.abs(br - r) <= 1 && Math.abs(bc - c) <= 1);
    });
    if (ruledOut) {
      game.marks[i] = MARK_AUTO;
      changed += 1;
    }
  }
  return changed;
}

export function createBirddokuGame(puzzle, hearts = START_HEARTS) {
  return {
    puzzle,
    marks: Array(puzzle.size * puzzle.size).fill(MARK_NONE),
    hearts,
    status: "playing", // "playing" | "won" | "lost"
  };
}

/** Most puzzles start with one bird already in place (a starting spot), to make them a little easier. */
export const STARTING_BIRD_CHANCE = 0.8;

/** 9 in 10 puzzles have one colour that's a single square (only one bird can go there): a starting point. */
export const SINGLE_SQUARE_CHANCE = 0.9;

/**
 * A new game: 9 times in 10 (SINGLE_SQUARE_CHANCE) one colour is a
 * single square that only one bird can take; no bird is ever placed for you.
 * game.single says which.
 */
export function newBirddokuGame(size, random = Math.random) {
  const single = random() < SINGLE_SQUARE_CHANCE;
  const game = createBirddokuGame(generatePuzzle({ size, random, single }));
  game.single = single;
  return game;
}

/**
 * Maybe (STARTING_BIRD_CHANCE) place one of the solution's birds to start,
 * and cross off what it rules out. Returns its square, or null (no starting bird).
 */
export function addStartingBird(game, random = Math.random, chance = STARTING_BIRD_CHANCE) {
  if (random() >= chance) return null;
  const { size, solution } = game.puzzle;
  const row = Math.floor(random() * size);
  const i = row * size + solution[row];
  game.marks[i] = MARK_BIRD;
  autoCross(game);
  return i;
}

/** Single tap: X a square out, or undo the X. Returns true if anything changed. */
export function toggleX(game, i) {
  if (game.status !== "playing") return false;
  if (game.marks[i] === MARK_NONE) game.marks[i] = MARK_X;
  else if (game.marks[i] === MARK_X) game.marks[i] = MARK_NONE;
  else return false;
  return true;
}

/**
 * Double tap: try a bird in square i. Right → it stays (all n placed = win).
 * Wrong → lose a heart and the square gets a permanent X (0 hearts = lost).
 * Returns "correct", "wrong", or null if the square can't take a bird.
 */
export function placeBird(game, i) {
  if (game.status !== "playing") return null;
  // Birds, wrong guesses and auto-crossed squares (which the rules rule out) can't take a bird
  if (game.marks[i] === MARK_BIRD || game.marks[i] === MARK_WRONG || game.marks[i] === MARK_AUTO) return null;
  const { size, solution } = game.puzzle;
  const r = Math.floor(i / size);
  const c = i % size;

  if (solution[r] === c) {
    game.marks[i] = MARK_BIRD;
    autoCross(game);
    if (game.marks.filter((m) => m === MARK_BIRD).length === size) game.status = "won";
    return "correct";
  }
  game.marks[i] = MARK_WRONG;
  game.hearts -= 1;
  if (game.hearts <= 0) game.status = "lost";
  return "wrong";
}

/**
 * Swipe marking: `erase` false → X out an empty square; true → remove the
 * player's own X. Auto-crossed squares, birds and wrong guesses are untouched.
 * Returns true if anything changed.
 */
export function swipeMark(game, i, erase) {
  if (game.status !== "playing") return false;
  if (!erase && game.marks[i] === MARK_NONE) { game.marks[i] = MARK_X; return true; }
  if (erase && game.marks[i] === MARK_X) { game.marks[i] = MARK_NONE; return true; }
  return false;
}
