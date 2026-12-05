import test from "node:test";
import assert from "node:assert/strict";
import { countSolutions, createSudokuGame, enterNumber, findConflicts, generateSolved, isSolved, makePuzzle, PEERS } from "../src/game/logic/Sudoku.js";
import { BIRD, MARK_BIRD, MARK_NONE, MARK_WRONG, MARK_X, createPairingGame, placeBird, toggleX, generatePuzzle, randomLayout, isSolved as pairingSolved, lineCells, neighbors4, neighbors8, solveLogically, touchingBirds } from "../src/game/logic/Pairing.js";

// ---------- Sudoku ----------

test("sudoku: every cell has 20 peers", () => {
  assert.ok(PEERS.every((p) => p.length === 20));
});

test("sudoku: generated solved grids are complete and valid", () => {
  for (let i = 0; i < 20; i++) {
    const g = generateSolved();
    assert.ok(isSolved(g));
    assert.equal(findConflicts(g).size, 0);
  }
});

test("sudoku: puzzles have exactly one solution, and it matches the stored solution", () => {
  for (let i = 0; i < 5; i++) {
    const { puzzle, solution } = makePuzzle();
    assert.equal(countSolutions(puzzle, 2), 1);
    puzzle.forEach((n, k) => { if (n) assert.equal(n, solution[k]); });
    const clues = puzzle.filter((n) => n).length;
    assert.ok(clues >= 30 && clues <= 45, `clues: ${clues}`);
  }
});

test("sudoku: conflicts are found in rows, columns and boxes", () => {
  const g = Array(81).fill(0);
  g[0] = 5; g[8] = 5; // same row
  assert.deepEqual([...findConflicts(g)].sort((a, b) => a - b), [0, 8]);
  const col = Array(81).fill(0);
  col[4] = 3; col[76] = 3; // same column
  assert.equal(findConflicts(col).size, 2);
  const box = Array(81).fill(0);
  box[0] = 7; box[20] = 7; // same 3×3 box
  assert.equal(findConflicts(box).size, 2);
  assert.equal(isSolved(g), false);
});

// ---------- Pairing ----------

// Brute force: every valid answer (stops at 2). Used to double-check that the
// logic-only solver never accepts a puzzle with more than one answer.
function countAllSolutions(p) {
  const { size, cages, rowCounts, colCounts } = p;
  const total = size * size;
  const birds = Array(total).fill(false);
  const rowHave = Array(size).fill(0);
  const colHave = Array(size).fill(0);
  let count = 0;
  const matched = () => {
    const bl = birds.flatMap((v, i) => (v ? [i] : []));
    if (bl.length !== cages.filter(Boolean).length) return false;
    const owner = new Map();
    const tryBird = (b, seen) => {
      for (const c of neighbors4(size, b)) {
        if (!cages[c] || seen.has(c)) continue;
        seen.add(c);
        if (!owner.has(c) || tryBird(owner.get(c), seen)) { owner.set(c, b); return true; }
      }
      return false;
    };
    return bl.every((b) => tryBird(b, new Set()));
  };
  const rec = (i) => {
    if (count >= 2) return;
    if (i === total) {
      if (colHave.every((v, k) => v === colCounts[k]) && matched()) count++;
      return;
    }
    const r = Math.floor(i / size);
    const c = i % size;
    const rowDone = c < size - 1 || rowHave[r] === rowCounts[r];
    if (!cages[i] && neighbors4(size, i).some((j) => cages[j]) && !neighbors8(size, i).some((j) => birds[j]) &&
        rowHave[r] < rowCounts[r] && colHave[c] < colCounts[c]) {
      birds[i] = true; rowHave[r]++; colHave[c]++;
      if (c < size - 1 || rowHave[r] === rowCounts[r]) rec(i + 1);
      birds[i] = false; rowHave[r]--; colHave[c]--;
    }
    if (rowDone) rec(i + 1);
  };
  rec(0);
  return count;
}

test("pairing: generated puzzles follow every rule", () => {
  for (let k = 0; k < 30; k++) {
    const p = generatePuzzle({ size: 7 });
    const { size, cages, solution } = p;
    assert.equal(solution.filter(Boolean).length, cages.filter(Boolean).length); // one bird per cage
    assert.equal(touchingBirds(size, solution).size, 0); // no birds touching
    solution.forEach((b, i) => { if (b) assert.ok(neighbors4(size, i).some((j) => cages[j])); }); // each bird beside a cage
    for (let r = 0; r < size; r++) {
      assert.equal(lineCells(size, r, true).filter((i) => solution[i]).length, p.rowCounts[r]);
      assert.equal(lineCells(size, r, false).filter((i) => solution[i]).length, p.colCounts[r]);
    }
  }
});

test("pairing: every puzzle is solvable by logic alone and has exactly one answer", () => {
  for (let k = 0; k < 25; k++) {
    const p = generatePuzzle({ size: 7 });
    const { solved, cells } = solveLogically(p);
    assert.ok(solved);
    assert.ok(cells.every((s, i) => (s === BIRD) === p.solution[i]));
    assert.equal(countAllSolutions(p), 1);
  }
});

test("pairing: the logic solver never finishes a puzzle that has more than one answer", () => {
  // Find random layouts with two answers; the solver must refuse to finish them
  // (finishing would mean it guessed).
  let found = 0;
  for (let k = 0; k < 4000 && found < 5; k++) {
    const layout = randomLayout({ size: 5, density: 0.24 });
    if (!layout || countAllSolutions(layout) < 2) continue;
    found++;
    assert.equal(solveLogically(layout).solved, false);
  }
  assert.ok(found > 0, "expected to find at least one ambiguous layout");
});

test("pairing: player's board is only solved when it matches the answer", () => {
  const p = generatePuzzle({ size: 7 });
  assert.equal(pairingSolved(p, p.solution.slice()), true);
  const wrong = p.solution.slice();
  wrong[wrong.indexOf(true)] = false;
  assert.equal(pairingSolved(p, wrong), false);
});

// ---------- Pairing: taps and hearts ----------

test("pairing: single tap X's a square out, and tapping again undoes it", () => {
  const p = generatePuzzle({ size: 7 });
  const game = createPairingGame(p);
  const free = p.cages.findIndex((c) => !c);
  assert.ok(toggleX(game, free));
  assert.equal(game.marks[free], MARK_X);
  assert.ok(toggleX(game, free));
  assert.equal(game.marks[free], MARK_NONE);
  assert.equal(toggleX(game, p.cages.indexOf(true)), false); // can't X a cage
});

test("pairing: a wrong bird costs a heart and leaves a permanent X", () => {
  const p = generatePuzzle({ size: 7 });
  const game = createPairingGame(p);
  const wrong = p.solution.findIndex((b, i) => !b && !p.cages[i]);
  assert.equal(placeBird(game, wrong), "wrong");
  assert.equal(game.hearts, 2);
  assert.equal(game.marks[wrong], MARK_WRONG);
  assert.equal(toggleX(game, wrong), false); // permanent — can't be undone
  assert.equal(placeBird(game, wrong), null); // and can't cost another heart
  assert.equal(game.hearts, 2);
});

test("pairing: a right bird stays; placing every bird wins", () => {
  const p = generatePuzzle({ size: 7 });
  const game = createPairingGame(p);
  const birds = p.solution.flatMap((b, i) => (b ? [i] : []));
  birds.forEach((i, k) => {
    assert.equal(placeBird(game, i), "correct");
    assert.equal(game.marks[i], MARK_BIRD);
    assert.equal(game.status, k === birds.length - 1 ? "won" : "playing");
  });
  assert.equal(game.hearts, 3);
});

test("pairing: losing all 3 hearts ends the game", () => {
  const p = generatePuzzle({ size: 7 });
  const game = createPairingGame(p);
  const wrongs = p.solution.flatMap((b, i) => (!b && !p.cages[i] ? [i] : [])).slice(0, 3);
  wrongs.forEach((i) => placeBird(game, i));
  assert.equal(game.hearts, 0);
  assert.equal(game.status, "lost");
  const right = p.solution.indexOf(true);
  assert.equal(placeBird(game, right), null); // no more moves after losing
});

// ---------- Sudoku: hearts ----------

test("sudoku: right numbers lock in; filling the board wins", () => {
  const p = makePuzzle();
  const game = createSudokuGame(p);
  const empties = game.grid.flatMap((n, i) => (n === 0 ? [i] : []));
  empties.forEach((i, k) => {
    assert.equal(enterNumber(game, i, p.solution[i]), "correct");
    assert.equal(game.status, k === empties.length - 1 ? "won" : "playing");
  });
  assert.equal(game.hearts, 3);
});

test("sudoku: a wrong number costs a heart and isn't placed; 3 wrong = lost", () => {
  const p = makePuzzle();
  const game = createSudokuGame(p);
  const i = game.grid.indexOf(0);
  const wrong = (p.solution[i] % 9) + 1;
  assert.equal(enterNumber(game, i, wrong), "wrong");
  assert.equal(game.grid[i], 0);
  assert.equal(game.hearts, 2);
  enterNumber(game, i, wrong);
  enterNumber(game, i, wrong);
  assert.equal(game.status, "lost");
  assert.equal(enterNumber(game, i, p.solution[i]), null); // game over
});

test("sudoku: given and solved squares can't be changed", () => {
  const p = makePuzzle();
  const game = createSudokuGame(p);
  const given = game.given.indexOf(true);
  assert.equal(enterNumber(game, given, 1), null);
  const i = game.grid.indexOf(0);
  enterNumber(game, i, p.solution[i]);
  assert.equal(enterNumber(game, i, p.solution[i]), null);
  assert.equal(game.hearts, 3);
});
