import test from "node:test";
import assert from "node:assert/strict";
import { createBoard, createRandomBoard, clearAndRefill, countType, isBoardFull } from "../src/game/logic/Board.js";
import { applyMove, getAvailableMoves } from "../src/game/logic/MovementRules.js";
import { generateCombos, matchesAt, scoreMatch } from "../src/game/logic/Combos.js";
import { createGameState, missCombo, placeCombo } from "../src/game/logic/GameState.js";
import { DIFFICULTIES } from "../src/game/config.js";

// "S" = a strawberry (the unmovable wildcard); "T" = seeds (a regular piece)
const grid = (rows) => createBoard(rows.map((r) => r.split("").map((c) => (c === "S" ? "berry" : c))));

const BOARD = grid([
  "XSLOV",
  "OLSXV",
  "VVOLX",
  "LXVOO",
  "OOLXV",
]);

const L_SHAPE = {
  id: "L",
  cells: [
    { dx: 0, dy: 0, type: "X" },
    { dx: 1, dy: 0, type: "L" },
    { dx: 1, dy: 1, type: "O" },
  ],
};

test("a new random board starts with 1 strawberry (the rest of the game's fall in later)", () => {
  for (let i = 0; i < 50; i++) assert.equal(countType(createRandomBoard(), "berry"), 1);
});

test("seeds move any way: up, down, side to side and diagonally", () => {
  const b = grid(["VVVVV", "VVVVV", "VVTVV", "VVVVV", "VVVVV"]);
  assert.deepEqual(getAvailableMoves(b, 2, 2, "swap").sort(), ["down", "downLeft", "downRight", "left", "right", "up", "upLeft", "upRight"]);
  const moved = applyMove(b, 2, 2, "upLeft", "swap");
  assert.equal(moved.cells[1][1].type, "T");
  // but not through a strawberry
  const blocked = grid(["VVVVV", "VSVVV", "VVTVV", "VVVVV", "VVVVV"]);
  assert.ok(!getAvailableMoves(blocked, 2, 2, "swap").includes("upLeft"));
});

test("seeds are a regular piece: they show up in combos and aren't wild", () => {
  let seen = false;
  for (let i = 0; i < 200 && !seen; i++) seen = generateCombos(createRandomBoard(5)).some((c) => c.cells.some((k) => k.type === "T"));
  assert.ok(seen);
  const b = grid(["TVVVV", "VVVVV", "VVVVV", "VVVVV", "VVVVV"]);
  assert.equal(matchesAt(b, { cells: [{ dx: 0, dy: 0, type: "X" }] }, 0, 0), false);
  assert.equal(matchesAt(b, { cells: [{ dx: 0, dy: 0, type: "T" }] }, 0, 0), true);
});

test("a strawberry never moves, and nothing can swap with it", () => {
  // strawberry at (1,0) has no moves of its own; pieces next to one can't swap into it
  assert.deepEqual(getAvailableMoves(BOARD, 1, 0, "swap"), []);
  assert.equal(applyMove(BOARD, 2, 0, "left", "swap"), null); // L → strawberry blocked
  assert.equal(applyMove(BOARD, 1, 1, "right", "swap"), null); // L at (1,1) → strawberry at (2,1) blocked
  assert.ok(applyMove(BOARD, 1, 1, "left", "swap")); // L at (1,1) → O at (0,1) fine
});

test("shove mode: a line with a strawberry in it can't be shoved", () => {
  assert.equal(applyMove(BOARD, 2, 0, "right", "shove"), null); // row 0 has a strawberry
  assert.ok(applyMove(BOARD, 0, 3, "right", "shove")); // row 3 has none
});

test("a strawberry counts as any piece when matching a combo", () => {
  // At (1,0): X lands on a strawberry, L on an L, O on a strawberry — they stand in for X and O
  assert.equal(matchesAt(BOARD, L_SHAPE, 1, 0), true);
  // At (0,2): X→V (no strawberry) — no match
  assert.equal(matchesAt(BOARD, L_SHAPE, 0, 2), false);
});

test("1 point per square, +1 bonus per strawberry", () => {
  assert.equal(scoreMatch(BOARD, L_SHAPE, 1, 0), 5); // 3 squares + 2 strawberries
  const noT = grid(["XLVVV", "VOVVV", "VVVVV", "VVVVV", "VVVVV"]);
  assert.equal(scoreMatch(noT, L_SHAPE, 0, 0), 3); // 3 squares, no strawberry
});

test("placing a combo over strawberries scores the bonus", () => {
  const state = createGameState(BOARD, [structuredClone(L_SHAPE)]);
  const result = placeCombo(state, "L", 1, 0);
  assert.equal(result.points, 5);
  assert.equal(result.tBonus, 2);
  assert.equal(result.seeds, 2); // (Canariana didn't come: she left seeds)
  assert.equal(state.score, 7);
  assert.ok(isBoardFull(state.board));
});

test("refill: a strawberry that isn't cleared stays put while pieces fall past it", () => {
  const board = grid([
    "AVVVV",
    "BVVVV",
    "SVVVV",
    "CVVVV",
    "DVVVV",
  ]);
  let n = 0;
  const { board: next } = clearAndRefill(board, [{ x: 0, y: 4 }], () => ({ id: `n${++n}`, type: "*" }));
  // D cleared. C falls to row 4, B falls past the strawberry to row 3, A to row 1, new piece at row 0
  assert.deepEqual(next.cells.map((r) => r[0].type), ["*", "A", "berry", "B", "C"]);
  assert.ok(isBoardFull(next));
});

test("the tray never contains a strawberry", () => {
  for (let i = 0; i < 200; i++) {
    const combos = generateCombos(createRandomBoard(5, Math.random, 3));
    for (const combo of combos) assert.ok(combo.cells.every((c) => c.type !== "berry"));
  }
});

for (const d of DIFFICULTIES) {
  test(`${d.bird} (${d.level}): reaching ${d.target} points wins`, () => {
    const state = createGameState(grid(["XVVVV", "VVVVV", "VVVVV", "VVVVV", "VVVVV"]), [
      { id: "one", cells: [{ dx: 0, dy: 0, type: "X" }] },
    ], Math.random, d.id);
    assert.equal(state.difficulty.target, d.target);
    state.score = d.target - 2;
    placeCombo(state, "one", 0, 0); // +1
    assert.equal(state.status, "playing");
    state.combos[0].cells = [{ dx: 0, dy: 0, type: state.board.cells[0][0].type === "berry" ? "X" : state.board.cells[0][0].type }];
    placeCombo(state, state.combos[0].id, 0, 0); // +1 (or +2 with a strawberry)
    assert.equal(state.status, "won");
  });
}

test("hardcore (Cockatoo) scores 1 point per combo, plus the strawberry bonus", () => {
  assert.equal(scoreMatch(BOARD, L_SHAPE, 1, 0, "perCombo"), 3); // 1 combo + 2 strawberries
  const noT = grid(["XLVVV", "VOVVV", "VVVVV", "VVVVV", "VVVVV"]);
  assert.equal(scoreMatch(noT, L_SHAPE, 0, 0, "perCombo"), 1);
  const state = createGameState(BOARD, [structuredClone(L_SHAPE)], Math.random, "macaw");
  assert.equal(placeCombo(state, "L", 1, 0).points, 3);
});

test("the other birds score 1 point per square", () => {
  for (const id of ["parakeet", "conure", "cockatiel"]) {
    const state = createGameState(BOARD, [structuredClone(L_SHAPE)], Math.random, id);
    assert.equal(placeCombo(state, "L", 1, 0).points, 5); // 3 squares + 2 strawberries
  }
});

test("Cockatoo (hardcore): the first wrong drop ends the game", () => {
  const state = createGameState(BOARD, [structuredClone(L_SHAPE)], Math.random, "macaw");
  state.score = 5;
  assert.equal(state.status, "playing");
  missCombo(state);
  assert.equal(state.status, "lost");
  assert.equal(state.score, 5); // no points taken — it's simply over
  assert.equal(placeCombo(state, "L", 1, 0), null); // nothing more can be played
});

test("other birds don't lose points for a wrong drop", () => {
  for (const id of ["parakeet", "conure", "cockatiel"]) {
    const state = createGameState(BOARD, [structuredClone(L_SHAPE)], Math.random, id);
    state.score = 10;
    assert.equal(missCombo(state), 0);
    assert.equal(state.score, 10);
  }
});

test("Nest boards: Canary 5×5, Parakeet 6×6, Cockatiel 7×7, Cockatoo 8×8", () => {
  const sizes = Object.fromEntries(DIFFICULTIES.map((d) => [d.id, d.boardSize]));
  assert.deepEqual(sizes, { parakeet: 5, conure: 6, cockatiel: 7, macaw: 8 });
});

test("Nest: every board size starts with 1 strawberry", () => {
  for (const d of DIFFICULTIES) {
    const board = createRandomBoard(d.boardSize);
    assert.equal(board.size, d.boardSize);
    assert.ok(isBoardFull(board));
    assert.equal(countType(board, "berry"), 1);
  }
});

test("Nest: moves and combos work on an 8×8 board", () => {
  const board = createRandomBoard(8);
  const state = createGameState(board, generateCombos(board), Math.random, "macaw");
  assert.equal(state.board.size, 8);
  assert.ok(state.combos.length > 0);
  assert.ok(isBoardFull(state.board));
});
