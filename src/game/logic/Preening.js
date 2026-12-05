// Preening — a logic puzzle. Pure functions, no Phaser.
//
// Rules:
//  - Every cage has exactly one bird next to it (up, down, left or right),
//    and every bird belongs to exactly one cage.
//  - The numbers on each row and column say how many birds are in it.
//  - No two birds touch, not even diagonally.
//
// Every generated puzzle can be solved with logic alone: the generator only
// keeps a puzzle if solveLogically() finishes it without ever guessing.
// (That also guarantees the answer is unique.)
//
// Cells are a flat array, index = row * size + col.

export const UNKNOWN = 0;
export const BIRD = 1;
export const EMPTY = 2;

const rc = (size, i) => [Math.floor(i / size), i % size];

export function neighbors4(size, i) {
  const [r, c] = rc(size, i);
  const out = [];
  if (r > 0) out.push(i - size);
  if (r < size - 1) out.push(i + size);
  if (c > 0) out.push(i - 1);
  if (c < size - 1) out.push(i + 1);
  return out;
}

export function neighbors8(size, i) {
  const [r, c] = rc(size, i);
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) out.push(nr * size + nc);
    }
  }
  return out;
}

/** The cell indices of row k or column k. */
export function lineCells(size, k, isRow) {
  return Array.from({ length: size }, (_, j) => (isRow ? k * size + j : j * size + k));
}

function shuffle(arr, random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Solve a puzzle using deductions only — never guessing.
 * puzzle = { size, cages: boolean[], rowCounts, colCounts }
 * Returns { solved, cells } where cells[i] is BIRD / EMPTY / UNKNOWN.
 *
 * Deductions used (repeated until nothing changes):
 *  1. A square next to no cage can't hold a bird.
 *  2. The squares around a bird (all 8) are empty.
 *  3. Row/column counts: if a line already has all its birds, the rest is
 *     empty; if it needs every open square, they're all birds.
 *  4. Row/column spacing: birds can't sit side by side, so a run of L open
 *     squares holds at most ⌈L/2⌉ birds. If a line needs that maximum,
 *     odd runs are forced (bird, gap, bird…), and a run of 2 has a bird in
 *     one of its squares — so the squares beside that pair in the next
 *     lines over must be empty.
 *  5. Cage pairing: a cage with only one possible square gets its bird there;
 *     a bird next to only one unclaimed cage belongs to that cage; and a
 *     square with no unclaimed cage beside it can't hold a bird.
 */
export function solveLogically(puzzle) {
  const { size, cages, rowCounts, colCounts } = puzzle;
  const total = size * size;
  const cells = Array(total).fill(UNKNOWN);
  const cageOf = Array(total).fill(-1); // bird index → its cage
  const birdOf = Array(total).fill(-1); // cage index → its bird
  let changed = true;
  let broken = false;

  const setEmpty = (i) => {
    if (cells[i] === UNKNOWN) {
      cells[i] = EMPTY;
      changed = true;
    }
  };
  const setBird = (i) => {
    if (cells[i] === EMPTY) broken = true;
    if (cells[i] === UNKNOWN) {
      cells[i] = BIRD;
      changed = true;
    }
  };
  const pair = (cage, bird) => {
    if (birdOf[cage] === -1 && cageOf[bird] === -1) {
      birdOf[cage] = bird;
      cageOf[bird] = cage;
      changed = true;
    }
  };

  // Cages are never birds; rule 1
  for (let i = 0; i < total; i++) {
    if (cages[i] || !neighbors4(size, i).some((j) => cages[j])) cells[i] = EMPTY;
  }

  while (changed && !broken) {
    changed = false;

    // Rule 2: around every bird is empty
    for (let i = 0; i < total; i++) {
      if (cells[i] === BIRD) neighbors8(size, i).forEach(setEmpty);
    }

    // Rules 3 + 4: row and column counts
    for (const isRow of [true, false]) {
      for (let k = 0; k < size; k++) {
        const line = lineCells(size, k, isRow);
        const need = (isRow ? rowCounts : colCounts)[k];
        const birds = line.filter((i) => cells[i] === BIRD).length;
        const open = line.filter((i) => cells[i] === UNKNOWN);
        if (birds > need) broken = true;
        if (birds === need) open.forEach(setEmpty);
        else if (birds + open.length === need) open.forEach(setBird);
        else {
          // Runs of consecutive open squares
          const runs = [];
          let run = [];
          for (const i of line) {
            if (cells[i] === UNKNOWN) run.push(i);
            else if (run.length) {
              runs.push(run);
              run = [];
            }
          }
          if (run.length) runs.push(run);
          const max = runs.reduce((s, r) => s + Math.ceil(r.length / 2), 0);
          if (birds + max < need) broken = true;
          if (birds + max === need) {
            for (const r of runs) {
              if (r.length % 2 === 1) {
                r.forEach((i, j) => (j % 2 === 0 ? setBird(i) : setEmpty(i)));
              } else if (r.length === 2) {
                // One bird in this pair → squares touching both, in the next lines, are empty
                const step = isRow ? size : 1;
                for (const i of r) {
                  for (const j of [i - step, i + step]) {
                    if (j >= 0 && j < total && (isRow || Math.floor(j / size) === Math.floor(i / size))) setEmpty(j);
                  }
                }
              }
            }
          }
        }
      }
    }

    // Rule 5: cage pairing
    for (let c = 0; c < total; c++) {
      if (!cages[c] || birdOf[c] !== -1) continue;
      const options = neighbors4(size, c).filter(
        (j) => cells[j] === UNKNOWN || (cells[j] === BIRD && cageOf[j] === -1)
      );
      if (options.length === 0) broken = true;
      if (options.length === 1) {
        setBird(options[0]);
        pair(c, options[0]);
      }
    }
    for (let b = 0; b < total; b++) {
      if (cells[b] !== BIRD || cageOf[b] !== -1) continue;
      const free = neighbors4(size, b).filter((j) => cages[j] && birdOf[j] === -1);
      if (free.length === 0) broken = true;
      if (free.length === 1) pair(free[0], b);
    }
    for (let i = 0; i < total; i++) {
      if (cells[i] === UNKNOWN && !neighbors4(size, i).some((j) => cages[j] && birdOf[j] === -1)) setEmpty(i);
    }
  }

  const solved = !broken && cells.every((s) => s !== UNKNOWN);
  return { solved, cells };
}

/**
 * Make a new puzzle that can be solved by logic alone.
 * Returns { size, cages, rowCounts, colCounts, solution } where solution[i]
 * is true for squares that hold a bird.
 */
export function generatePuzzle({ size = 7, density = 0.2, random = Math.random, maxAttempts = 5000 } = {}) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const layout = randomLayout({ size, density, random });
    if (!layout) continue;

    // Keep it only if pure logic can solve it (and gets our answer)
    const { solved, cells } = solveLogically(layout);
    if (solved && cells.every((s, i) => (s === BIRD) === layout.solution[i])) return layout;
  }
  throw new Error("Couldn't generate a logic-solvable puzzle");
}

/**
 * A random valid layout (birds, cages, counts) — NOT yet checked for being
 * solvable by logic. Returns null if the random placement didn't work out.
 */
export function randomLayout({ size = 7, density = 0.2, random = Math.random } = {}) {
  const total = size * size;
  const target = Math.round(total * density);

  // 1. Scatter birds so that none touch
  const birds = Array(total).fill(false);
  let placed = 0;
  for (const i of shuffle([...Array(total).keys()], random)) {
    if (placed >= target) break;
    if (neighbors8(size, i).some((j) => birds[j])) continue;
    birds[i] = true;
    placed++;
  }

  // 2. Give every bird its own cage beside it
  const cages = Array(total).fill(false);
  let ok = true;
  for (const b of shuffle(birds.flatMap((v, i) => (v ? [i] : [])), random)) {
    const spots = neighbors4(size, b).filter((j) => !birds[j] && !cages[j]);
    if (!spots.length) {
      ok = false;
      break;
    }
    cages[spots[Math.floor(random() * spots.length)]] = true;
  }
  if (!ok) return null;

  // 3. Count birds per row and column
  const rowCounts = Array.from({ length: size }, (_, k) => lineCells(size, k, true).filter((i) => birds[i]).length);
  const colCounts = Array.from({ length: size }, (_, k) => lineCells(size, k, false).filter((i) => birds[i]).length);
  return { size, cages, rowCounts, colCounts, solution: birds };
}

/** Birds (by index) that touch another bird. */
export function touchingBirds(size, birds) {
  const bad = new Set();
  birds.forEach((isBird, i) => {
    if (isBird && neighbors8(size, i).some((j) => birds[j])) bad.add(i);
  });
  return bad;
}

/** Does a set of birds match the puzzle's answer exactly? */
export function isSolved(puzzle, birds) {
  return puzzle.solution.every((v, i) => v === !!birds[i]);
}

// ---------- Playing a puzzle ----------
// What the player has put in each square:
export const MARK_NONE = 0;
export const MARK_BIRD = 1; // a correctly placed bird (stays for good)
export const MARK_X = 2; // the player's own "no bird here" — can be undone
export const MARK_WRONG = 3; // a bird tried in the wrong square — bold X, permanent
export const MARK_AUTO = 4; // crossed off automatically: the rules rule this square out (locked)

export const START_HEARTS = 3;

/**
 * Cross off every square the rules rule out (they can never hold a bird, so
 * they're locked):
 *  - squares with no cage beside them (up, down, left or right)
 *  - the 8 squares around every placed bird
 *  - the rest of any row or column that already has all its birds
 * Returns how many squares were crossed off.
 */
export function autoCross(game) {
  const { size, cages, rowCounts, colCounts } = game.puzzle;
  const birds = game.marks.map((m) => m === MARK_BIRD);
  const rowHas = Array(size).fill(0);
  const colHas = Array(size).fill(0);
  birds.forEach((b, i) => { if (b) { rowHas[Math.floor(i / size)]++; colHas[i % size]++; } });
  let changed = 0;
  for (let i = 0; i < size * size; i++) {
    if (cages[i] || (game.marks[i] !== MARK_NONE && game.marks[i] !== MARK_X)) continue;
    const r = Math.floor(i / size);
    const c = i % size;
    const ruledOut =
      !neighbors4(size, i).some((j) => cages[j]) ||
      neighbors8(size, i).some((j) => birds[j]) ||
      rowHas[r] >= rowCounts[r] ||
      colHas[c] >= colCounts[c];
    if (ruledOut) {
      game.marks[i] = MARK_AUTO;
      changed += 1;
    }
  }
  return changed;
}

export function createPreeningGame(puzzle, hearts = START_HEARTS) {
  const game = {
    puzzle,
    marks: Array(puzzle.size * puzzle.size).fill(MARK_NONE),
    hearts,
    status: "playing", // "playing" | "won" | "lost"
  };
  autoCross(game); // squares with no cage beside them are crossed off from the start
  return game;
}

/**
 * Single tap: X a square out, or undo the X.
 * Cages, birds and permanent X's can't be changed. Returns true if anything changed.
 */
export function toggleX(game, i) {
  if (game.status !== "playing" || game.puzzle.cages[i]) return false;
  if (game.marks[i] === MARK_NONE) game.marks[i] = MARK_X;
  else if (game.marks[i] === MARK_X) game.marks[i] = MARK_NONE;
  else return false;
  return true;
}

/**
 * Double tap: try a bird in square i.
 *  - right square → the bird stays; placing the last bird wins
 *  - wrong square → lose a heart, and the square gets a permanent X;
 *    losing the last heart loses the game
 * Returns "correct", "wrong", or null if the square can't take a bird.
 */
export function placeBird(game, i) {
  if (game.status !== "playing" || game.puzzle.cages[i]) return null;
  // Birds, wrong guesses and auto-crossed squares (which the rules rule out) can't take a bird
  if (game.marks[i] === MARK_BIRD || game.marks[i] === MARK_WRONG || game.marks[i] === MARK_AUTO) return null;

  if (game.puzzle.solution[i]) {
    game.marks[i] = MARK_BIRD;
    autoCross(game);
    const done = game.puzzle.solution.every((isBird, k) => !isBird || game.marks[k] === MARK_BIRD);
    if (done) game.status = "won";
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
