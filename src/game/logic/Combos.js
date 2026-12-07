// Combos: random shapes made of blocks (each block is a piece type).
// The player drags a combo onto the grid; it matches when every block sits
// on a grid piece of the same type. Pure logic — no Phaser.

import { FIXED_TYPE, PIECE_TYPES, isWild } from "./Board.js";

// Combo blocks only ever use the regular types, seeds included (never the strawberry).
const randomType = (random) => PIECE_TYPES[Math.floor(random() * PIECE_TYPES.length)];

const NEIGHBORS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * A random connected shape of `size` cells, as [{ dx, dy }] offsets from its
 * top-left corner. Cells always touch edge-to-edge.
 */
export function generateShapeCells(size, random = Math.random) {
  const cells = [{ x: 0, y: 0 }];
  const taken = new Set(["0,0"]);

  while (cells.length < size) {
    const frontier = [];
    for (const c of cells) {
      for (const [dx, dy] of NEIGHBORS) {
        const n = { x: c.x + dx, y: c.y + dy };
        if (!taken.has(`${n.x},${n.y}`)) frontier.push(n);
      }
    }
    const pick = frontier[Math.floor(random() * frontier.length)];
    taken.add(`${pick.x},${pick.y}`);
    cells.push(pick);
  }

  const minX = Math.min(...cells.map((c) => c.x));
  const minY = Math.min(...cells.map((c) => c.y));
  return cells.map((c) => ({ dx: c.x - minX, dy: c.y - minY }));
}

/** Width and height of a combo, in cells. */
export function shapeBounds(combo) {
  return {
    w: Math.max(...combo.cells.map((c) => c.dx)) + 1,
    h: Math.max(...combo.cells.map((c) => c.dy)) + 1,
  };
}

/** Would the combo lie fully on the board with its top-left at (x, y)? */
export function fitsOnBoard(board, combo, x, y) {
  return combo.cells.every((c) => {
    const bx = x + c.dx;
    const by = y + c.dy;
    return bx >= 0 && by >= 0 && bx < board.size && by < board.size;
  });
}

/** Does every block of the combo match the grid piece under it? A strawberry on the board matches anything. */
export function matchesAt(board, combo, x, y) {
  if (!fitsOnBoard(board, combo, x, y)) return false;
  return combo.cells.every((c) => {
    const type = board.cells[y + c.dy][x + c.dx].type;
    return type === c.type || isWild(type);
  });
}

/**
 * Points for matching the combo at (x, y), plus 1 bonus for every strawberry it covers.
 *   "perSquare" — 1 point per square in the combo
 *   "perCombo"  — 1 point for the whole combo (hardcore)
 */
export function scoreMatch(board, combo, x, y, scoring = "perSquare") {
  const base = scoring === "perCombo" ? 1 : combo.cells.length;
  return base + countTsCovered(board, combo, x, y);
}

/** How many strawberries the combo covers when placed at (x, y). */
export function countTsCovered(board, combo, x, y) {
  return combo.cells.filter((c) => board.cells[y + c.dy][x + c.dx].type === FIXED_TYPE).length;
}

/** Every position where the combo matches right now (top-left corners). */
export function findAllMatches(board, combo) {
  const found = [];
  for (let y = 0; y < board.size; y++) {
    for (let x = 0; x < board.size; x++) {
      if (matchesAt(board, combo, x, y)) found.push({ x, y });
    }
  }
  return found;
}

/** First position where the combo matches right now, or null. */
export function findMatch(board, combo) {
  return findAllMatches(board, combo)[0] ?? null;
}

const randInt = (min, max, random) => min + Math.floor(random() * (max - min + 1));

/**
 * A random combo for the player to BUILD: random shape and types, and it does
 * not already match anywhere on `board`. Returns { cells } (caller adds the id).
 */
export function generateBuildCombo(board, { minSize = 3, maxSize = 5, random = Math.random } = {}) {
  let combo;
  for (let attempt = 0; attempt < 500; attempt++) {
    const cells = generateShapeCells(randInt(minSize, maxSize, random), random).map((c) => ({
      ...c,
      type: randomType(random),
    }));
    combo = { cells };
    if (!findMatch(board, combo)) break;
  }
  return combo;
}

/**
 * Pick a spot on the board for a new shape that doesn't overlap `used` cells,
 * and copy the board's piece types into it, so the combo already matches there.
 * Returns the combo cells + position, or null if no spot was found.
 */
function stampPreformed(board, used, minSize, maxSize, random) {
  for (let attempt = 0; attempt < 300; attempt++) {
    const shape = generateShapeCells(randInt(minSize, maxSize, random), random);
    const w = Math.max(...shape.map((c) => c.dx)) + 1;
    const h = Math.max(...shape.map((c) => c.dy)) + 1;
    const x = randInt(0, board.size - w, random);
    const y = randInt(0, board.size - h, random);
    if (shape.some((c) => used.has(`${x + c.dx},${y + c.dy}`))) continue;

    for (const c of shape) used.add(`${x + c.dx},${y + c.dy}`);
    // Copy the board's types. A strawberry matches anything, so the combo gets a
    // random regular type there instead (strawberries never appear in the tray).
    const cells = shape.map((c) => {
      const type = board.cells[y + c.dy][x + c.dx].type;
      return { ...c, type: isWild(type) ? randomType(random) : type };
    });
    return { cells, startAt: { x, y } };
  }
  return null;
}

/**
 * Generate the starting tray of combos for a board.
 *  - `count` combos in total, each a random connected shape of minSize–maxSize blocks.
 *  - A random 2–5 of them (minPreformed–maxPreformed) are PREFORMED: they
 *    already match somewhere on the starting board, so the player gets an early
 *    boost. Preformed combos never overlap each other.
 *  - The rest have random types and do NOT match anywhere at the start —
 *    the player has to build them.
 * The tray order is shuffled so preformed combos aren't always first.
 */
export function generateCombos(
  board,
  { count = 6, minPreformed = 2, maxPreformed = 5, minSize = 3, maxSize = 5, random = Math.random } = {}
) {
  const combos = [];
  const used = new Set();
  const preformedCount = Math.min(count, randInt(minPreformed, maxPreformed, random));

  for (let i = 0; i < preformedCount; i++) {
    const stamped = stampPreformed(board, used, minSize, maxSize, random);
    if (stamped) combos.push(stamped);
  }

  while (combos.length < count) {
    combos.push(generateBuildCombo(board, { minSize, maxSize, random }));
  }

  // Shuffle, then give ids in tray order
  for (let i = combos.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [combos[i], combos[j]] = [combos[j], combos[i]];
  }
  return combos.map((c, i) => ({ id: `c${i + 1}`, ...c }));
}
