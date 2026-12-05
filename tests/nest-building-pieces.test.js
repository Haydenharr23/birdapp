import test from "node:test";
import assert from "node:assert/strict";
import { createBoard, createRandomBoard, clearAndRefill, countType, isBoardFull } from "../src/game/logic/Board.js";
import { applyMove, getAvailableMoves } from "../src/game/logic/MovementRules.js";
import { generateCombos, matchesAt, scoreMatch } from "../src/game/logic/Combos.js";
import { createGameState, missCombo, placeCombo } from "../src/game/logic/GameState.js";
import { DIFFICULTIES } from "../src/game/config.js";

const grid = (rows) => createBoard(rows.map((r) => r.split("")));

const BOARD = grid([
  "XTLOV",
  "OLTXV",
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

test("a new random board has exactly 2 T's", () => {
  for (let i = 0; i < 50; i++) assert.equal(countType(createRandomBoard(), "T"), 2);
});

test("T never moves, and nothing can swap with it", () => {
  // T at (1,0) has no moves of its own; pieces next to a T can't swap into it
  assert.deepEqual(getAvailableMoves(BOARD, 1, 0, "swap"), []);
  assert.equal(applyMove(BOARD, 2, 0, "left", "swap"), null); // L → T blocked
  assert.equal(applyMove(BOARD, 1, 1, "right", "swap"), null); // L at (1,1) → T at (2,1) blocked
  assert.ok(applyMove(BOARD, 1, 1, "left", "swap")); // L at (1,1) → O at (0,1) fine
});

test("shove mode: a line with a T in it can't be shoved", () => {
  assert.equal(applyMove(BOARD, 2, 0, "right", "shove"), null); // row 0 has a T
  assert.ok(applyMove(BOARD, 0, 3, "right", "shove")); // row 3 has no T
});

test("T counts as any piece when matching a combo", () => {
  // At (1,0): X lands on a T, L on an L, O on a T — the two T's stand in for X and O
  assert.equal(matchesAt(BOARD, L_SHAPE, 1, 0), true);
  // At (0,2): X→V (not T) — no match
  assert.equal(matchesAt(BOARD, L_SHAPE, 0, 2), false);
});

test("1 point per square, +1 bonus per T", () => {
  assert.equal(scoreMatch(BOARD, L_SHAPE, 1, 0), 5); // 3 squares + 2 T's
  const noT = grid(["XLVVV", "VOVVV", "VVVVV", "VVVVV", "VVVVV"]);
  assert.equal(scoreMatch(noT, L_SHAPE, 0, 0), 3); // 3 squares, no T
});

test("placing a combo over T's scores the bonus and clears the T's", () => {
  const state = createGameState(BOARD, [structuredClone(L_SHAPE)]);
  const result = placeCombo(state, "L", 1, 0);
  assert.equal(result.points, 5);
  assert.equal(result.tBonus, 2);
  assert.equal(state.score, 5);
  assert.ok(isBoardFull(state.board));
});

test("refill: a T that isn't cleared stays put while pieces fall past it", () => {
  const board = grid([
    "AVVVV",
    "BVVVV",
    "TVVVV",
    "CVVVV",
    "DVVVV",
  ]);
  let n = 0;
  const { board: next } = clearAndRefill(board, [{ x: 0, y: 4 }], () => ({ id: `n${++n}`, type: "*" }));
  // D cleared. C falls to row 4, B falls past the T to row 3, A to row 1, new piece at row 0
  assert.equal(next.cells.map((r) => r[0].type).join(""), "*ATBC");
  assert.ok(isBoardFull(next));
});

test("the tray never contains a T", () => {
  for (let i = 0; i < 200; i++) {
    const combos = generateCombos(createRandomBoard(5, Math.random, 3));
    for (const combo of combos) assert.ok(combo.cells.every((c) => c.type !== "T"));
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
    state.combos[0].cells = [{ dx: 0, dy: 0, type: state.board.cells[0][0].type === "T" ? "X" : state.board.cells[0][0].type }];
    placeCombo(state, state.combos[0].id, 0, 0); // +1 (or +2 with a T)
    assert.equal(state.status, "won");
  });
}

test("hardcore (Macaw) scores 1 point per combo, plus the T bonus", () => {
  assert.equal(scoreMatch(BOARD, L_SHAPE, 1, 0, "perCombo"), 3); // 1 combo + 2 T's
  const noT = grid(["XLVVV", "VOVVV", "VVVVV", "VVVVV", "VVVVV"]);
  assert.equal(scoreMatch(noT, L_SHAPE, 0, 0, "perCombo"), 1);
  const state = createGameState(BOARD, [structuredClone(L_SHAPE)], Math.random, "macaw");
  assert.equal(placeCombo(state, "L", 1, 0).points, 3);
});

test("the other birds score 1 point per square", () => {
  for (const id of ["parakeet", "conure", "cockatiel"]) {
    const state = createGameState(BOARD, [structuredClone(L_SHAPE)], Math.random, id);
    assert.equal(placeCombo(state, "L", 1, 0).points, 5); // 3 squares + 2 T's
  }
});

test("Macaw (hardcore): the first wrong drop ends the game", () => {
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

test("Nest boards: Parakeet 5×5, Conure 6×6, Cockatiel 7×7, Macaw 8×8", () => {
  const sizes = Object.fromEntries(DIFFICULTIES.map((d) => [d.id, d.boardSize]));
  assert.deepEqual(sizes, { parakeet: 5, conure: 6, cockatiel: 7, macaw: 8 });
});

test("Nest: bigger boards start with proportionally more rocks", () => {
  for (const d of DIFFICULTIES) {
    const board = createRandomBoard(d.boardSize);
    assert.equal(board.size, d.boardSize);
    assert.ok(isBoardFull(board));
    assert.equal(countType(board, "T"), Math.round(2 * (d.boardSize ** 2) / 25));
  }
});

test("Nest: moves and combos work on an 8×8 board", () => {
  const board = createRandomBoard(8);
  const state = createGameState(board, generateCombos(board), Math.random, "macaw");
  assert.equal(state.board.size, 8);
  assert.ok(state.combos.length > 0);
  assert.ok(isBoardFull(state.board));
});
