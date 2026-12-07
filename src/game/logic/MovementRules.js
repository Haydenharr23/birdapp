// Movement rules (from the design sketch):
//   X — moves diagonally, all four ways (↖ ↗ ↙ ↘)
//   O — moves vertically (↑ ↓)
//   L — moves horizontally (← →)
//   V — never moves by itself; only moves when another piece moves into it
//   T — seeds: move any way (↑ ↓ ← → and all four diagonals)
//   strawberry — never moves at all, and blocks other pieces from moving through it
//
// Two movement modes (being play-tested — pick one later):
//   "swap"  — the piece trades places with its neighbour in that direction.
//             No wrapping: a piece on the edge can't move off the board.
//   "shove" — the whole line (row / column / diagonal) shifts one cell, and
//             the piece pushed off the edge wraps around to the other side.
// Either way the board can never end up with a gap.

import { getPiece, isFixed, wrap } from "./Board.js";
import { DEFAULT_MOVE_MODE } from "../config.js";

// Directions as { dx, dy }. y grows downward, so "up" is dy = -1.
export const DIRECTIONS = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
  upRight: { dx: 1, dy: -1 },
  downLeft: { dx: -1, dy: 1 },
  upLeft: { dx: -1, dy: -1 },
  downRight: { dx: 1, dy: 1 },
};

// Which directions each piece type may move in. Change these to change rules.
export const MOVE_RULES = {
  X: ["upRight", "downLeft", "upLeft", "downRight"],
  O: ["up", "down"],
  L: ["left", "right"],
  V: [],
  T: ["up", "down", "left", "right", "upRight", "downLeft", "upLeft", "downRight"],
  berry: [], // the strawberry never moves — and nothing can move it (see canMove below)
};

/**
 * The cell a piece at (x, y) moves into, or null if it can't go that way.
 * Shove mode wraps around the edges; swap mode doesn't.
 */
export function getTargetCell(board, x, y, direction, mode = DEFAULT_MOVE_MODE) {
  const { dx, dy } = DIRECTIONS[direction];
  const tx = x + dx;
  const ty = y + dy;
  if (mode === "shove") return { x: wrap(tx, board.size), y: wrap(ty, board.size) };
  if (tx < 0 || ty < 0 || tx >= board.size || ty >= board.size) return null;
  return { x: tx, y: ty };
}

/**
 * Can the piece at (x, y) move in `direction`? Besides the board edge, a strawberry
 * blocks moves: you can't swap with one, and you can't shove a line with one in it.
 */
function canMove(board, x, y, direction, mode) {
  const target = getTargetCell(board, x, y, direction, mode);
  if (!target) return false;
  if (mode === "shove") {
    return getLineCells(board, x, y, direction).every((c) => !isFixed(board.cells[c.y][c.x]));
  }
  return !isFixed(board.cells[target.y][target.x]);
}

/** Directions the piece at (x, y) can actually move right now. */
export function getAvailableMoves(board, x, y, mode = DEFAULT_MOVE_MODE) {
  const dirs = MOVE_RULES[getPiece(board, x, y).type] ?? [];
  return dirs.filter((dir) => canMove(board, x, y, dir, mode));
}

/** Directions the piece is allowed by type, ignoring what's in the way. */
export function getRuleDirections(type) {
  return MOVE_RULES[type] ?? [];
}

export function isMoveValid(board, x, y, direction, mode = DEFAULT_MOVE_MODE) {
  if (x < 0 || y < 0 || x >= board.size || y >= board.size) return false;
  if (!DIRECTIONS[direction]) return false;
  return getAvailableMoves(board, x, y, mode).includes(direction);
}

/**
 * The cells of the line through (x, y) in a direction, starting at (x, y).
 * Lines wrap around the edges, so every line has exactly `size` cells.
 */
export function getLineCells(board, x, y, direction) {
  const { dx, dy } = DIRECTIONS[direction];
  const cells = [];
  for (let k = 0; k < board.size; k++) {
    cells.push({ x: wrap(x + k * dx, board.size), y: wrap(y + k * dy, board.size) });
  }
  return cells;
}

/** Every cell whose piece would move (used for highlighting). */
export function getAffectedCells(board, x, y, direction, mode = DEFAULT_MOVE_MODE) {
  if (mode === "shove") return getLineCells(board, x, y, direction);
  const target = getTargetCell(board, x, y, direction, mode);
  return target ? [{ x, y }, target] : [];
}

/**
 * Apply a move. Returns a NEW board (the old one is untouched), or null if
 * the move is invalid — an invalid move never changes anything.
 */
export function applyMove(board, x, y, direction, mode = DEFAULT_MOVE_MODE) {
  if (!isMoveValid(board, x, y, direction, mode)) return null;

  const cells = board.cells.map((row) => row.slice());

  if (mode === "swap") {
    const t = getTargetCell(board, x, y, direction, mode);
    cells[y][x] = board.cells[t.y][t.x];
    cells[t.y][t.x] = board.cells[y][x];
  } else {
    const { dx, dy } = DIRECTIONS[direction];
    for (const cell of getLineCells(board, x, y, direction)) {
      const toX = wrap(cell.x + dx, board.size);
      const toY = wrap(cell.y + dy, board.size);
      cells[toY][toX] = board.cells[cell.y][cell.x];
    }
  }

  return { size: board.size, cells };
}
