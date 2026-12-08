// Everything Birdly's rules (the BIRDSSEED pack's falling-block puzzle). Pure
// logic; the screen is BIRDSSEED/BirdlyBlocksScene.js.
//
// Green blocks of four fall into a well. Slide and turn them so they fill
// whole rows: a full row clears. Clear LINES_TO_WIN rows to win; if a new
// block has no room at the top, it's over. Blocks fall faster as rows clear.

export const COLS = 10;
export const ROWS = 18;
export const LINES_TO_WIN = 10;

/** The seven blocks, as cells [x, y] (each one's own shade of green on screen). */
export const SHAPES = [
  [[0, 1], [1, 1], [2, 1], [3, 1]], // the long one
  [[0, 0], [1, 0], [0, 1], [1, 1]], // the square
  [[0, 1], [1, 1], [2, 1], [1, 0]], // the T
  [[0, 1], [1, 1], [1, 0], [2, 0]], // the S
  [[0, 0], [1, 0], [1, 1], [2, 1]], // the Z
  [[0, 0], [0, 1], [1, 1], [2, 1]], // the J
  [[2, 0], [0, 1], [1, 1], [2, 1]], // the L
];

/** An empty well: ROWS rows of COLS cells (null, or the shape index that filled it). */
export const emptyBoard = () => Array.from({ length: ROWS }, () => Array(COLS).fill(null));

/** A shuffled set of all seven, so no block is missing for long. */
export function bag(random = Math.random) {
  const order = SHAPES.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** A new block at the top middle. */
export function spawn(shape) {
  return { shape, cells: SHAPES[shape].map(([x, y]) => [x, y]), x: shape === 1 ? 4 : 3, y: 0 };
}

/** The board cells a block covers. */
export const cellsOf = (p) => p.cells.map(([x, y]) => [p.x + x, p.y + y]);

/** Does the block fit (inside the well, nothing in the way)? */
export function fits(board, p) {
  return cellsOf(p).every(([x, y]) => x >= 0 && x < COLS && y < ROWS && (y < 0 || board[y][x] === null));
}

/** The block moved by dx, dy (or null if it can't go there). */
export function moved(board, p, dx, dy) {
  const next = { ...p, x: p.x + dx, y: p.y + dy };
  return fits(board, next) ? next : null;
}

/** The block turned a quarter clockwise, nudged sideways if a wall is in the way (null if it can't turn). */
export function turned(board, p) {
  if (p.shape === 1) return p; // (the square looks the same)
  const size = p.shape === 0 ? 4 : 3;
  const cells = p.cells.map(([x, y]) => [size - 1 - y, x]);
  for (const kick of [0, -1, 1, -2, 2]) {
    const next = { ...p, cells, x: p.x + kick };
    if (fits(board, next)) return next;
  }
  return null;
}

/** How far down the block would land. */
export function dropDistance(board, p) {
  let d = 0;
  while (moved(board, p, 0, d + 1)) d += 1;
  return d;
}

/** Lock the block into the board and clear full rows. Returns { board, cleared }. */
export function lock(board, p) {
  const next = board.map((row) => [...row]);
  for (const [x, y] of cellsOf(p)) if (y >= 0) next[y][x] = p.shape;
  const kept = next.filter((row) => row.some((c) => c === null));
  const cleared = ROWS - kept.length;
  return { board: [...Array.from({ length: cleared }, () => Array(COLS).fill(null)), ...kept], cleared };
}

/** Seconds between falls: faster with every row cleared. */
export const fallSeconds = (lines) => Math.max(0.16, 0.72 - lines * 0.05);
