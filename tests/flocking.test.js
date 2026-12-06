import test from "node:test";
import assert from "node:assert/strict";
import * as F from "../src/game/logic/Flocking.js";

function seeded(seed) {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

test("flocking: rounds grow from 3×3 to 5×5 with 1–4 birds (Hard) and more simultaneous swaps", () => {
  const cfgs = Array.from({ length: 10 }, (_, k) => F.roundConfig(k + 1, "hard"));
  assert.equal(cfgs[0].size, 3);
  assert.equal(cfgs[3].size, 4);
  assert.equal(cfgs[9].size, 5);
  assert.equal(cfgs[0].birds, 1);
  assert.equal(Math.max(...cfgs.map((c) => c.birds)), 4);
  for (let k = 1; k < 10; k++) {
    assert.ok(cfgs[k].birds >= cfgs[k - 1].birds);
    assert.ok(cfgs[k].swapMs <= cfgs[k - 1].swapMs);
    assert.ok(cfgs[k].pairs >= cfgs[k - 1].pairs);
  }
  assert.ok(cfgs[9].pairs > 1);
});

test("flocking: Easy and Normal never hide more than 2 birds", () => {
  for (const level of ["easy", "normal"]) {
    const birds = Array.from({ length: 10 }, (_, k) => F.roundConfig(k + 1, level).birds);
    assert.equal(birds[0], 1);
    assert.equal(Math.max(...birds), 2);
  }
});

test("flocking: Hard has more, faster swaps than Easy", () => {
  const e = F.roundConfig(5, "easy"), h = F.roundConfig(5, "hard");
  assert.ok(h.swaps > e.swaps);
  assert.ok(h.swapMs < e.swapMs);
});

test("flocking: each shuffle step swaps disjoint pairs, and birds stay with their bush", () => {
  for (let seed = 1; seed <= 30; seed++) {
    const st = F.createGame({ random: seeded(seed) });
    F.startRound(st, 1 + (seed % 10));
    // Track the birds by hand, cell by cell
    let cells = new Set(F.birdCells(st));
    for (const step of st.plan) {
      const used = step.flat();
      assert.equal(new Set(used).size, used.length); // a bush is in at most one swap per step
      F.shuffleStep(st);
      const next = new Set();
      for (const c of cells) {
        const pair = step.find(([a, b]) => a === c || b === c);
        next.add(pair ? (pair[0] === c ? pair[1] : pair[0]) : c);
      }
      cells = next;
    }
    assert.deepEqual([...cells].sort(), F.birdCells(st).sort());
    assert.equal(new Set(st.pos).size, st.pos.length); // still one bush per cell
    assert.equal(st.phase, "guess");
  }
});

test("flocking: no guessing before the shuffle ends", () => {
  const st = F.createGame({ random: seeded(2) });
  assert.equal(F.guess(st, 0).result, "ignored");
});

test("flocking: finding every bird clears the round and builds the streak", () => {
  const st = F.createGame({ random: seeded(3) });
  F.finishShuffle(st);
  const res = F.birdCells(st).map((c) => F.guess(st, c));
  assert.ok(res.every((r) => r.result === "bird"));
  assert.ok(res.at(-1).roundDone);
  assert.equal(st.streak, 1);
  assert.equal(st.lives, 3);
  // picking the same bird twice is ignored
  assert.equal(F.guess(st, F.birdCells(st)[0]).result, "ignored");
});

test("flocking: empty bushes cost a life and reset the streak; three misses ends the game", () => {
  const st = F.createGame({ random: seeded(4) });
  st.streak = 5;
  F.startRound(st, 5);
  F.finishShuffle(st);
  const birds = new Set(F.birdCells(st));
  const empties = [...Array(st.size * st.size).keys()].filter((c) => !birds.has(c));
  const r1 = F.guess(st, empties[0]);
  assert.equal(r1.result, "empty");
  assert.equal(st.streak, 0);
  assert.equal(F.guess(st, empties[0]).result, "ignored"); // same empty bush again
  F.guess(st, empties[1]);
  const r3 = F.guess(st, empties[2]);
  assert.ok(r3.lost);
  assert.equal(st.status, "lost");
});

test("flocking: clearing round 10 wins", () => {
  const st = F.createGame({ random: seeded(5) });
  F.startRound(st, F.ROUNDS_TO_WIN);
  F.finishShuffle(st);
  let last;
  for (const c of F.birdCells(st)) last = F.guess(st, c);
  assert.ok(last.won);
  assert.equal(st.status, "won");
});

test("flocking: cells have Sudoku-style names", () => {
  const st = F.createGame({ random: seeded(6) });
  assert.equal(F.cellName(st, 0), "A1");
  assert.equal(F.cellName(st, 5), "C2");
});
