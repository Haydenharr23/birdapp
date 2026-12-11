import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../src/game/logic/SeedRush.js";

// Small repeatable random number generator, so failures can be reproduced
function seeded(seed) {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

// Build a game with a hand-made board: rows of digits (kind 0…5), "." = random filler later
function gameFrom(rows, opts = {}) {
  const st = S.createGame({ random: seeded(7), ...opts });
  st.rows = rows.length;
  st.cols = rows[0].length;
  st.board = rows.map((row) => [...row].map((ch) => ({ id: st.nextId++, kind: Number(ch), special: null })));
  return st;
}

const kinds = (st) => st.board.map((row) => row.map((t) => t.kind).join(""));

function validMoves(st) {
  const out = [];
  for (let r = 0; r < st.rows; r++) for (let c = 0; c < st.cols; c++) {
    if (c + 1 < st.cols && S.swapMakesMatch(st, { r, c }, { r, c: c + 1 })) out.push([{ r, c }, { r, c: c + 1 }]);
    if (r + 1 < st.rows && S.swapMakesMatch(st, { r, c }, { r: r + 1, c })) out.push([{ r, c }, { r: r + 1, c }]);
  }
  return out;
}

test("seed rush: a new board is 8×8, has no matches yet, and has at least one possible move", () => {
  for (let i = 0; i < 100; i++) {
    const st = S.createGame({ random: seeded(i + 1) });
    assert.equal(st.board.length, 8);
    assert.ok(st.board.every((row) => row.length === 8 && row.every((t) => t && t.kind >= 0 && t.kind < 6)));
    assert.equal(S.findRuns(st).length, 0);
    assert.ok(S.hasValidMove(st));
  }
});

test("seed rush: finds horizontal and vertical lines of 3+", () => {
  const st = gameFrom(["000123", "145234", "152345", "153450"]);
  const runs = S.findRuns(st);
  assert.equal(runs.length, 2);
  assert.deepEqual(runs.find((r) => r.dir === "h").cells.length, 3); // 000 on row 0
  assert.deepEqual(runs.find((r) => r.dir === "v").cells.length, 3); // 1 1 1 in column 0
});

test("seed rush: a swap that makes no match is refused and uses no move", () => {
  const st = S.createGame({ random: seeded(3) });
  const before = kinds(st);
  const moves = st.movesLeft;
  // find a neighbouring pair that doesn't match
  let bad = null;
  for (let c = 0; c < 7 && !bad; c++) if (!S.swapMakesMatch(st, { r: 0, c }, { r: 0, c: c + 1 })) bad = [{ r: 0, c }, { r: 0, c: c + 1 }];
  assert.deepEqual(S.makeMove(st, ...bad), { valid: false });
  assert.deepEqual(kinds(st), before);
  assert.equal(st.movesLeft, moves);
  assert.deepEqual(S.makeMove(st, { r: 0, c: 0 }, { r: 2, c: 2 }), { valid: false }); // not neighbours
});

test("seed rush: a match clears, scores, refills, and the board stays full with unique tiles", () => {
  for (let i = 0; i < 200; i++) {
    const st = S.createGame({ random: seeded(100 + i) });
    const [a, b] = validMoves(st)[0];
    const res = S.makeMove(st, a, b);
    assert.equal(res.valid, true);
    assert.ok(res.steps.length >= 1);
    assert.ok(st.score > 0);
    assert.equal(st.movesLeft, 24);
    const ids = st.board.flat().map((t) => t.id);
    assert.equal(ids.length, 64);
    assert.equal(new Set(ids).size, 64);
    assert.equal(S.findRuns(st).length, 0); // cascades run until the board settles
    assert.ok(S.hasValidMove(st)); // reshuffled if needed
  }
});

test("seed rush: 4 in a line makes a Line Shredder (row for horizontal, column for vertical)", () => {
  // Swapping (1,3)↔(0,3) brings a 0 up to complete 0000 on row 0
  const st = gameFrom(["000123", "145034", "152345", "153452", "234512", "345123"]);
  const res = S.makeMove(st, { r: 1, c: 3 }, { r: 0, c: 3 });
  assert.equal(res.valid, true);
  const made = res.steps[0].created;
  assert.equal(made.length, 1);
  assert.equal(made[0].special, "row");
  assert.deepEqual([made[0].r, made[0].c], [0, 3]); // where the player swapped to
});

test("seed rush: a vertical 4 makes a column shredder; 5 in a line or an L/T makes a Seed Bomb", () => {
  const groupFor = (runs) => S.groupRuns(runs)[0];
  const line = (dir, n) => ({ dir, kind: 0, cells: Array.from({ length: n }, (_, i) => (dir === "h" ? { r: 0, c: i } : { r: i, c: 0 })) });
  assert.equal(S.specialForGroup(groupFor([line("v", 4)])), "col");
  assert.equal(S.specialForGroup(groupFor([line("h", 4)])), "row");
  assert.equal(S.specialForGroup(groupFor([line("h", 5)])), "bomb");
  assert.equal(S.specialForGroup(groupFor([line("h", 3)])), null);
  // L shape: a horizontal and vertical line sharing the corner (0,0)
  const L = S.groupRuns([line("h", 3), line("v", 3)]);
  assert.equal(L.length, 1); // joined into one group
  assert.equal(S.specialForGroup(L[0]), "bomb");
});

test("seed rush: specials go off when matched — shredders clear a row, bombs a 3×3, and they chain", () => {
  // A row-shredder sits at (2,1). Column 1 has 0s at rows 1 and 2, and a 0 waits at (3,0):
  // swapping it into (3,1) makes 0-0-0 down column 1, which matches the shredder and sets it off.
  const st = gameFrom(["123451", "234512", "305120", "451234", "512345", "123452"]);
  st.board[2][1].special = "row";
  st.board[2][1].kind = 0;
  st.board[1][1].kind = 0;
  st.board[3][0].kind = 0;
  const res = S.makeMove(st, { r: 3, c: 0 }, { r: 3, c: 1 });
  assert.equal(res.valid, true);
  const first = res.steps[0];
  assert.ok(first.activations.some((a) => a.special === "row" && a.r === 2));
  const clearedRow2 = first.cleared.filter((p) => p.r === 2).length;
  assert.equal(clearedRow2, 6); // the whole row went

  // A bomb caught in a shredder's blast goes off too
  const st2 = gameFrom(["123451", "234512", "305120", "451234", "512345", "123452"]);
  st2.board[2][1].special = "row";
  st2.board[2][1].kind = 0;
  st2.board[1][1].kind = 0;
  st2.board[3][0].kind = 0;
  st2.board[2][4].special = "bomb"; // on the shredded row
  const res2 = S.makeMove(st2, { r: 3, c: 0 }, { r: 3, c: 1 });
  const acts = res2.steps[0].activations.map((a) => a.special).sort();
  assert.deepEqual(acts, ["bomb", "row"]);
  assert.ok(res2.steps[0].cleared.some((p) => p.r === 1 && p.c === 5)); // inside the bomb's 3×3 around (2,4)
});

test("seed rush: later cascade rounds are worth more per tile", () => {
  let checked = 0;
  for (let i = 0; i < 400 && checked < 20; i++) {
    const st = S.createGame({ random: seeded(500 + i) });
    const [a, b] = validMoves(st)[0];
    const res = S.makeMove(st, a, b);
    for (const s of res.steps) {
      if (s.round < 2 || s.created.length) continue;
      assert.equal(s.points, s.cleared.length * S.POINTS_PER_TILE * s.round);
      checked++;
    }
  }
  assert.ok(checked > 0);
});

test("seed rush: reaching the target wins; running out of moves loses", () => {
  const win = S.createGame({ random: seeded(9) });
  win.target = 1; // any match wins
  const [a, b] = validMoves(win)[0];
  S.makeMove(win, a, b);
  assert.equal(win.status, "won");
  assert.deepEqual(S.makeMove(win, a, b), { valid: false }); // game over

  const lose = S.createGame({ random: seeded(10) });
  lose.target = Infinity;
  let guard = 0;
  while (lose.status === "playing" && guard++ < 100) {
    const [m1, m2] = validMoves(lose)[0];
    S.makeMove(lose, m1, m2);
  }
  assert.equal(lose.status, "lost");
  assert.equal(lose.movesLeft, 0);
});

test("seed rush: Canary, Parakeet, Cockatiel with rising targets, then a Cockatoo hardcore level", () => {
  assert.deepEqual(S.LEVELS.map((l) => l.level), [1, 2, 3, 4]);
  assert.ok(S.LEVELS[0].target < S.LEVELS[1].target && S.LEVELS[1].target < S.LEVELS[2].target);
  assert.ok(S.LEVELS.slice(0, 3).every((l) => l.moves === 25));
  assert.ok(S.getLevel(4).hardcore && S.getLevel(4).moves < 25);
  assert.equal(S.createGame({ level: 2 }).target, S.getLevel(2).target);
});
