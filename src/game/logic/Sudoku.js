// Sudoku logic — pure functions, no Phaser.
// A grid is a flat array of 81 numbers (row by row). 0 means empty.

const N = 9;

export const rowOf = (i) => Math.floor(i / N);
export const colOf = (i) => i % N;
export const boxOf = (i) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);

// PEERS[i] = every other cell in the same row, column or 3×3 box as cell i
export const PEERS = Array.from({ length: N * N }, (_, i) => {
  const peers = [];
  for (let j = 0; j < N * N; j++) {
    if (j !== i && (rowOf(j) === rowOf(i) || colOf(j) === colOf(i) || boxOf(j) === boxOf(i))) peers.push(j);
  }
  return peers;
});

export function emptyGrid() {
  return Array(N * N).fill(0);
}

/** Numbers that could legally go in cell i right now. */
export function candidates(grid, i) {
  const used = new Set(PEERS[i].map((j) => grid[j]));
  const result = [];
  for (let n = 1; n <= N; n++) if (!used.has(n)) result.push(n);
  return result;
}

function shuffle(arr, random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** The empty cell with the fewest candidates (fastest to search), or -1 if full. Returns null on a dead end. */
function bestEmptyCell(grid) {
  let best = -1;
  let bestCands = null;
  for (let i = 0; i < N * N; i++) {
    if (grid[i] !== 0) continue;
    const c = candidates(grid, i);
    if (c.length === 0) return null;
    if (!bestCands || c.length < bestCands.length) {
      best = i;
      bestCands = c;
      if (c.length === 1) break;
    }
  }
  return { index: best, cands: bestCands };
}

/** How many solutions the grid has, counting no further than `limit`. */
export function countSolutions(grid, limit = 2) {
  const g = grid.slice();
  let count = 0;
  const search = () => {
    const cell = bestEmptyCell(g);
    if (cell === null) return false; // dead end
    if (cell.index === -1) {
      count += 1;
      return count >= limit; // stop once we know enough
    }
    for (const n of cell.cands) {
      g[cell.index] = n;
      if (search()) return true;
    }
    g[cell.index] = 0;
    return false;
  };
  search();
  return count;
}

/** A random, completely filled, valid grid. */
export function generateSolved(random = Math.random) {
  const g = emptyGrid();
  const fill = () => {
    const cell = bestEmptyCell(g);
    if (cell === null) return false;
    if (cell.index === -1) return true;
    for (const n of shuffle(cell.cands.slice(), random)) {
      g[cell.index] = n;
      if (fill()) return true;
    }
    g[cell.index] = 0;
    return false;
  };
  fill();
  return g;
}

/**
 * A new puzzle with (about) `clues` numbers showing and exactly ONE solution.
 * Starts from a full grid and removes numbers one by one, putting a number
 * back whenever removing it would allow a second solution.
 */
export function makePuzzle({ clues = 34, random = Math.random } = {}) {
  const solution = generateSolved(random);
  const puzzle = solution.slice();
  let filled = N * N;
  for (const i of shuffle([...Array(N * N).keys()], random)) {
    if (filled <= clues) break;
    const keep = puzzle[i];
    puzzle[i] = 0;
    if (countSolutions(puzzle, 2) === 1) filled -= 1;
    else puzzle[i] = keep;
  }
  return { puzzle, solution };
}

/** Cells whose number clashes with another cell in the same row, column or box. */
export function findConflicts(grid) {
  const bad = new Set();
  for (let i = 0; i < N * N; i++) {
    if (grid[i] === 0) continue;
    for (const j of PEERS[i]) {
      if (grid[j] === grid[i]) bad.add(i);
    }
  }
  return bad;
}

/** Every cell filled and nothing clashing. */
export function isSolved(grid) {
  return grid.every((n) => n !== 0) && findConflicts(grid).size === 0;
}

// ---------- Playing a puzzle (with hearts) ----------
// Every number is checked against the answer as it's entered:
//   right → it stays (locked in)
//   wrong → it isn't placed, and costs a heart; no hearts left = game over

export const START_HEARTS = 3;

export function createSudokuGame({ puzzle, solution }, hearts = START_HEARTS) {
  return {
    grid: puzzle.slice(),
    given: puzzle.map((n) => n !== 0),
    solution,
    hearts,
    status: "playing", // "playing" | "won" | "lost"
  };
}

/** Try number n in square i. Returns "correct", "wrong", or null if the square is already filled. */
export function enterNumber(game, i, n) {
  if (game.status !== "playing" || game.grid[i] !== 0 || n < 1 || n > 9) return null;
  if (game.solution[i] === n) {
    game.grid[i] = n;
    if (game.grid.every((v, k) => v === game.solution[k])) game.status = "won";
    return "correct";
  }
  game.hearts -= 1;
  if (game.hearts <= 0) game.status = "lost";
  return "wrong";
}
