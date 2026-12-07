import test from "node:test";
import assert from "node:assert/strict";
import { createBoard, createRandomBoard, clearAndRefill, isBoardFull } from "../src/game/logic/Board.js";
import { generateShapeCells, generateCombos, matchesAt, findMatch, fitsOnBoard } from "../src/game/logic/Combos.js";
import { createGameState, placeCombo, makeMove } from "../src/game/logic/GameState.js";

const BOARD = createBoard([
  "XOXLV",
  "XVVOX",
  "LXOXX",
  "OLLXX",
  "VOVLO",
].map((r) => r.split("")));

// 2×2 of X — matches at top-left (3, 2) on BOARD
const SQUARE_X = {
  id: "sq",
  matched: false,
  cells: [
    { dx: 0, dy: 0, type: "X" }, { dx: 1, dy: 0, type: "X" },
    { dx: 0, dy: 1, type: "X" }, { dx: 1, dy: 1, type: "X" },
  ],
};

// A fake random() that alternates between values: here 0 picks type X,
// and 0.99 means "don't spawn a strawberry".
function alternate(...values) {
  let i = 0;
  return () => values[i++ % values.length];
}

function isConnected(cells) {
  const key = (c) => `${c.dx},${c.dy}`;
  const all = new Set(cells.map(key));
  const seen = new Set([key(cells[0])]);
  const stack = [cells[0]];
  while (stack.length) {
    const c = stack.pop();
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${c.dx + x},${c.dy + y}`;
      if (all.has(k) && !seen.has(k)) {
        seen.add(k);
        stack.push({ dx: c.dx + x, dy: c.dy + y });
      }
    }
  }
  return seen.size === cells.length;
}

test("random shapes have the right size, are connected, and start at 0,0", () => {
  for (let i = 0; i < 200; i++) {
    const size = 3 + (i % 3);
    const cells = generateShapeCells(size);
    assert.equal(cells.length, size);
    assert.equal(new Set(cells.map((c) => `${c.dx},${c.dy}`)).size, size);
    assert.ok(isConnected(cells));
    assert.equal(Math.min(...cells.map((c) => c.dx)), 0);
    assert.equal(Math.min(...cells.map((c) => c.dy)), 0);
  }
});

test("matchesAt: exact match, wrong types, and off the board", () => {
  assert.equal(matchesAt(BOARD, SQUARE_X, 3, 2), true);
  assert.equal(matchesAt(BOARD, SQUARE_X, 0, 0), false);
  assert.equal(fitsOnBoard(BOARD, SQUARE_X, 4, 4), false);
  assert.equal(matchesAt(BOARD, SQUARE_X, 4, 4), false);
  assert.deepEqual(findMatch(BOARD, SQUARE_X), { x: 3, y: 2 });
});

test("tray has 6 combos; 2–5 start already formed on the board, without overlapping", () => {
  for (let i = 0; i < 200; i++) {
    const board = createRandomBoard();
    const combos = generateCombos(board);
    assert.equal(combos.length, 6);
    assert.equal(new Set(combos.map((c) => c.id)).size, 6);

    const preformed = combos.filter((c) => c.startAt);
    assert.ok(preformed.length >= 2 && preformed.length <= 5, `got ${preformed.length} preformed`);

    const used = new Set();
    for (const combo of preformed) {
      assert.ok(matchesAt(board, combo, combo.startAt.x, combo.startAt.y));
      for (const c of combo.cells) {
        const key = `${combo.startAt.x + c.dx},${combo.startAt.y + c.dy}`;
        assert.ok(!used.has(key), "preformed combos overlap");
        used.add(key);
      }
    }

    // The ones to build don't match anywhere yet
    for (const combo of combos.filter((c) => !c.startAt)) assert.equal(findMatch(board, combo), null);
  }
});

test("clearAndRefill: pieces above fall down, new pieces fill the top", () => {
  const board = createBoard([
    "ABCDE",
    "FGHIJ",
    "KLMNO",
    "PQRSZ",
    "UVWXY",
  ].map((r) => r.split("")));
  let n = 0;
  const makePiece = () => ({ id: `new${++n}`, type: "*" });
  // Clear two cells in column 1 (G, Q) and one in column 4 (O)
  const { board: next, removed, spawned } = clearAndRefill(
    board, [{ x: 1, y: 1 }, { x: 1, y: 3 }, { x: 4, y: 2 }], makePiece
  );
  const col = (x) => next.cells.map((row) => row[x].type).join("");

  assert.equal(col(1), "**BLV"); // B and L fell, V stayed, two new on top
  assert.equal(col(4), "*EJZY"); // E and J fell one, one new on top
  assert.equal(col(0), "AFKPU"); // untouched column
  assert.ok(isBoardFull(next));
  assert.equal(removed.length, 3);
  assert.equal(spawned.length, 3);
  // New pieces start above the board so they can drop in
  assert.ok(spawned.every((s) => s.startY < 0));
});

test("placing a matching combo scores, clears those pieces, and refills the board", () => {
  const other = { ...SQUARE_X, id: "other", cells: [{ dx: 0, dy: 0, type: "V" }] };
  const state = createGameState(BOARD, [structuredClone(SQUARE_X), other], alternate(0, 0.99)); // new pieces are all X, never a strawberry
  const matchedIds = [state.board.cells[2][3].id, state.board.cells[2][4].id, state.board.cells[3][3].id, state.board.cells[3][4].id];

  assert.equal(placeCombo(state, "sq", 0, 0), null); // wrong spot
  assert.equal(state.score, 0);

  const result = placeCombo(state, "sq", 3, 2);
  assert.ok(result);
  assert.equal(state.score, 4); // 2×2 combo = 4 squares
  assert.equal(state.status, "playing");
  assert.deepEqual(result.removed.sort(), matchedIds.sort());
  assert.equal(result.spawned.length, 4);
  assert.ok(isBoardFull(state.board));
  const ids = state.board.cells.flat().map((p) => p.id);
  assert.ok(matchedIds.every((id) => !ids.includes(id))); // matched pieces are gone

  // Column 3 was L O X X L (top→bottom). Rows 2–3 cleared → L and O fall two rows,
  // the bottom L stays, and two new pieces (all X here) fill the top.
  assert.equal(state.board.cells.map((r) => r[3].type).join(""), "XXLOL");

  assert.equal(placeCombo(state, "sq", 3, 2), null); // can't score the same combo twice
  assert.equal(state.score, 4);
});

test("a matched combo is replaced in the same tray slot by a new one to build", () => {
  for (let i = 0; i < 50; i++) {
    const other = { id: "other", cells: [{ dx: 0, dy: 0, type: "V" }] };
    const state = createGameState(BOARD, [other, structuredClone(SQUARE_X)]);
    const result = placeCombo(state, "sq", 3, 2);

    assert.equal(state.combos.length, 2); // tray never shrinks
    assert.equal(result.slot, 1);
    assert.equal(state.combos[1], result.replacement);
    assert.notEqual(result.replacement.id, "sq");
    assert.equal(state.combos[0].id, "other"); // other slots untouched
    assert.equal(findMatch(state.board, result.replacement), null); // has to be built
    assert.equal(state.status, "playing"); // endless — no win screen
  }
});

test("new combo ids stay unique over many matches", () => {
  const state = createGameState(BOARD, [structuredClone(SQUARE_X)], alternate(0.3, 0.99)); // no strawberries spawn
  const seen = new Set(["sq"]);
  for (let i = 0; i < 20; i++) {
    // Force the tray combo to match the top-left 1×1 cell so it can be placed
    const t = state.board.cells[0][0].type;
    state.combos[0].cells = [{ dx: 0, dy: 0, type: t }];
    const result = placeCombo(state, state.combos[0].id, 0, 0);
    assert.ok(result);
    assert.ok(!seen.has(result.replacement.id));
    seen.add(result.replacement.id);
  }
  assert.equal(state.score, 20);
});
