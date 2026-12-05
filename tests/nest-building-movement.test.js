// Run with: npm test   (uses Node's built-in test runner, no extra installs)

import test from "node:test";
import assert from "node:assert/strict";
import { createBoard, createRandomBoard, isBoardFull } from "../src/game/logic/Board.js";
import { applyMove, isMoveValid, getAvailableMoves } from "../src/game/logic/MovementRules.js";

// Helper: board as rows of type letters
const types = (board) => board.cells.map((row) => row.map((p) => p.type).join(""));
const grid = (rows) => createBoard(rows.map((r) => r.split("")));

const START = ["LOVVV", "OVVVV", "VVXVV", "VVVVV", "VVVVV"];

test("random board is full with 25 unique pieces", () => {
  for (let i = 0; i < 50; i++) assert.ok(isBoardFull(createRandomBoard()));
});

// ---------- swap mode (default) ----------

test("swap: L trades places with its right neighbour", () => {
  const next = applyMove(grid(["LOXVO", ...START.slice(1)]), 0, 0, "right", "swap");
  assert.equal(types(next)[0], "OLXVO");
  assert.ok(isBoardFull(next));
});

test("swap: O trades places vertically", () => {
  const next = applyMove(grid(START), 1, 0, "down", "swap"); // O at (1,0) swaps with V at (1,1)
  assert.equal(next.cells[1][1].type, "O");
  assert.equal(next.cells[0][1].type, "V");
});

test("swap: X trades places diagonally in both directions", () => {
  const b = grid(START); // X at (2,2)
  const ur = applyMove(b, 2, 2, "upRight", "swap");
  assert.equal(ur.cells[1][3].type, "X");
  assert.equal(ur.cells[2][2].type, "V");
  const dl = applyMove(b, 2, 2, "downLeft", "swap");
  assert.equal(dl.cells[3][1].type, "X");
  assert.ok(isBoardFull(ur) && isBoardFull(dl));
});

test("swap: X also trades places along the other diagonal", () => {
  const b = grid(START); // X at (2,2)
  assert.equal(applyMove(b, 2, 2, "upLeft", "swap").cells[1][1].type, "X");
  assert.equal(applyMove(b, 2, 2, "downRight", "swap").cells[3][3].type, "X");
  assert.deepEqual(getAvailableMoves(b, 2, 2, "swap").sort(), ["downLeft", "downRight", "upLeft", "upRight"]);
});

test("swap: V moves when another piece swaps into it", () => {
  const next = applyMove(grid(START), 2, 2, "upRight", "swap");
  assert.equal(next.cells[2][2].type, "V"); // the V from (3,1) is now at (2,2)
  assert.equal(next.cells[2][2].id, grid(START).cells[1][3].id);
});

test("swap: pieces on the edge can't move off the board", () => {
  const b = grid(START);
  assert.equal(applyMove(b, 0, 0, "left", "swap"), null); // L at left edge
  assert.equal(applyMove(b, 1, 0, "up", "swap"), null); // O at top edge
  assert.deepEqual(getAvailableMoves(b, 0, 0, "swap"), ["right"]);
  const corner = grid(["VVVVV", "VVVVV", "VVVVV", "VVVVV", "XVVVV"]); // X bottom-left
  assert.deepEqual(getAvailableMoves(corner, 0, 4, "swap"), ["upRight"]);
});

// ---------- shove mode ----------

test("shove: L pushes its row right, last piece wraps to the left", () => {
  const next = applyMove(grid(["LOXVO", ...START.slice(1)]), 0, 0, "right", "shove");
  assert.equal(types(next)[0], "OLOXV");
  assert.ok(isBoardFull(next));
});

test("shove: L pushes its row left", () => {
  assert.equal(types(applyMove(grid(["LOXVO", ...START.slice(1)]), 0, 0, "left", "shove"))[0], "OXVOL");
});

test("shove: O pushes its column down and up with wrap", () => {
  const b = grid(START);
  assert.equal(types(applyMove(b, 1, 0, "down", "shove")).map((r) => r[1]).join(""), "VOVVV");
  assert.equal(types(applyMove(b, 1, 0, "up", "shove")).map((r) => r[1]).join(""), "VVVVO");
});

test("shove: X pushes its diagonal, wrapping around the board", () => {
  const next = applyMove(grid(START), 2, 2, "upRight", "shove");
  assert.equal(next.cells[1][3].type, "X");
  assert.ok(isBoardFull(next));
});

test("shove: same O down five times returns the board to the start", () => {
  let b = grid(START);
  const original = types(b);
  let y = 0;
  for (let i = 0; i < 5; i++) {
    b = applyMove(b, 1, y, "down", "shove");
    y = (y + 1) % 5;
  }
  assert.deepEqual(types(b), original);
});

// ---------- both modes ----------

test("invalid moves return null and leave the board unchanged", () => {
  for (const mode of ["swap", "shove"]) {
    const b = grid(START);
    const before = JSON.stringify(b);
    assert.equal(applyMove(b, 0, 0, "up", mode), null); // L can't move vertically
    assert.equal(applyMove(b, 3, 3, "left", mode), null); // V can't move at all
    assert.equal(applyMove(b, 2, 2, "left", mode), null); // X only moves diagonally
    assert.equal(isMoveValid(b, 9, 9, "right", mode), false); // off the board
    assert.equal(JSON.stringify(b), before);
  }
});
