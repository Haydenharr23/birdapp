// The board model: a 5×5 grid where every cell holds exactly one piece.
// Pure data + functions, no Phaser — so it can be tested in Node.

import { BOARD_SIZE, tLimits } from "../config.js";

// The regular pieces. These are the only types that appear in combos.
// T = seeds: a regular piece that moves any way (see MovementRules.js).
export const PIECE_TYPES = ["X", "O", "L", "V", "T"];
export const SEED_TYPE = "T";

// The strawberry: never moves, and counts as ANY piece when a combo is placed
// over it (+1 point). A combo on it doesn't clear it (until Baldnary's 3rd use;
// see placeCombo in GameState.js).
export const BERRY_TYPE = "berry";
export const FIXED_TYPE = BERRY_TYPE; // (the unmovable wildcard)
export const isFixed = (piece) => piece.type === BERRY_TYPE;
/** Does this board piece match any combo square? (Only the strawberry does.) */
export const isWild = (type) => type === BERRY_TYPE;

/**
 * A board is { size, cells } where cells[y][x] is a piece { id, type }.
 * y = 0 is the top row, x = 0 is the left column.
 */
export function createBoard(types2d) {
  let nextId = 1;
  const cells = types2d.map((row) =>
    row.map((type) => ({ id: `p${nextId++}`, type }))
  );
  return { size: types2d.length, cells };
}

/** Every Nesting board starts with at least this many strawberries (Baldnary needs 3 combos on them). */
export const MIN_BERRIES = 3;

/**
 * Fill the board with random regular pieces, then drop `tCount` strawberries
 * onto random cells (at least MIN_BERRIES; bigger boards get more). `random` is injectable for tests.
 */
export function createRandomBoard(size = BOARD_SIZE, random = Math.random, tCount = Math.max(MIN_BERRIES, tLimits(size).start)) {
  const types = [];
  for (let y = 0; y < size; y++) {
    const row = [];
    for (let x = 0; x < size; x++) {
      row.push(PIECE_TYPES[Math.floor(random() * PIECE_TYPES.length)]);
    }
    types.push(row);
  }

  let placed = 0;
  while (placed < Math.min(tCount, size * size)) {
    const x = Math.floor(random() * size);
    const y = Math.floor(random() * size);
    if (types[y][x] === FIXED_TYPE) continue;
    types[y][x] = FIXED_TYPE;
    placed++;
  }
  return createBoard(types);
}

export function getPiece(board, x, y) {
  return board.cells[y][x];
}

/** Wrap a coordinate around the board edge (e.g. -1 → 4, 5 → 0). */
export function wrap(n, size) {
  return ((n % size) + size) % size;
}

/** Find where a piece currently is, by id. */
export function findPiece(board, id) {
  for (let y = 0; y < board.size; y++) {
    for (let x = 0; x < board.size; x++) {
      if (board.cells[y][x].id === id) return { x, y };
    }
  }
  return null;
}

export function countType(board, type) {
  return board.cells.flat().filter((p) => p.type === type).length;
}

/**
 * Remove the pieces in `cellsToClear`, let the pieces above them fall down,
 * and fill the empty spaces at the top of each column with new pieces from
 * `makePiece()`.
 *
 * Strawberries that aren't cleared stay exactly where they are — falling pieces
 * pass behind them.
 *
 * Returns a NEW board plus what happened (for animation):
 *   removed — ids of the cleared pieces
 *   spawned — [{ piece, x, y, startY }] new pieces; startY is above the board
 *             (negative) so they can drop in from the top
 */
export function clearAndRefill(board, cellsToClear, makePiece) {
  const size = board.size;
  const clear = new Set(cellsToClear.map((c) => `${c.x},${c.y}`));
  const cells = Array.from({ length: size }, () => Array(size).fill(null));
  const removed = [];
  const spawned = [];

  for (let x = 0; x < size; x++) {
    const targets = []; // rows that need a piece, bottom → top
    const survivors = []; // pieces that fall, bottom → top

    for (let y = size - 1; y >= 0; y--) {
      const piece = board.cells[y][x];
      const cleared = clear.has(`${x},${y}`);
      if (cleared) removed.push(piece.id);

      if (!cleared && isFixed(piece)) {
        cells[y][x] = piece; // a strawberry stays put
      } else {
        targets.push(y);
        if (!cleared) survivors.push(piece);
      }
    }

    // Survivors fill the lowest open rows, in order
    survivors.forEach((piece, i) => {
      cells[targets[i]][x] = piece;
    });

    // Remaining rows (at the top) get new pieces, which start above the board
    const newRows = targets.slice(survivors.length).reverse(); // top → bottom
    newRows.forEach((y, i) => {
      const piece = makePiece();
      cells[y][x] = piece;
      spawned.push({ piece, x, y, startY: i - newRows.length });
    });
  }

  return { board: { size, cells }, removed, spawned };
}

/**
 * Safety check: every cell holds a piece and no piece appears twice.
 * The game calls this after every move.
 */
export function isBoardFull(board) {
  const seen = new Set();
  for (let y = 0; y < board.size; y++) {
    for (let x = 0; x < board.size; x++) {
      const piece = board.cells[y]?.[x];
      if (!piece || seen.has(piece.id)) return false;
      seen.add(piece.id);
    }
  }
  return seen.size === board.size * board.size;
}
