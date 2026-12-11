import test from "node:test";
import assert from "node:assert/strict";
import * as F from "../src/game/logic/Flocking.js";

function seeded(seed) {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

test("flocking: each difficulty has its own board (3×3 … 6×6), 1–4 birds on Cockatiel, and more simultaneous swaps", () => {
  assert.deepEqual(["easy", "normal", "hard", "hardcore"].map((l) => F.roundConfig(1, l).size), [3, 4, 5, 6]);
  assert.equal(F.createGame({ level: "hardcore" }).lives, 1);
  const cfgs = Array.from({ length: 10 }, (_, k) => F.roundConfig(k + 1, "hard"));
  assert.ok(cfgs.every((c) => c.size === 5));
  assert.equal(cfgs[0].birds, 1);
  assert.equal(Math.max(...cfgs.map((c) => c.birds)), 4);
  for (let k = 1; k < 10; k++) {
    assert.ok(cfgs[k].birds >= cfgs[k - 1].birds);
    assert.ok(cfgs[k].swapMs <= cfgs[k - 1].swapMs);
    assert.ok(cfgs[k].pairs >= cfgs[k - 1].pairs);
  }
  assert.ok(cfgs[9].pairs > 1);
});

test("flocking: Easy and Normal hide one bird at a time; only the hardest two hide more", () => {
  for (const level of ["easy", "normal"]) {
    const birds = Array.from({ length: 10 }, (_, k) => F.roundConfig(k + 1, level).birds);
    assert.equal(Math.max(...birds), 1);
  }
  for (const level of ["hard", "hardcore"]) assert.ok(F.roundConfig(10, level).birds > 1);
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
  assert.equal(F.cellName(st, 5), "B2"); // (Parakeet: 4×4)
});

test("flocking: every bird's bush moves, and no bird ends the shuffle where it started", async () => {
  const F = await import("../src/game/logic/Flocking.js");
  for (let seed = 1; seed < 300; seed++) {
    let s = seed; const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const level of ["easy", "normal", "hard"]) {
      const st = F.createGame({ random, level });
      for (let round = 1; round <= 10; round += 3) {
        F.startRound(st, round);
        const start = new Map([...st.birdBushes].map((id) => [id, st.pos[id]]));
        const pos = [...st.pos];
        for (const step of st.plan) for (const [a, b] of step) {
          const ia = pos.indexOf(a), ib = pos.indexOf(b); pos[ia] = b; pos[ib] = a;
        }
        for (const [id, cell] of start) if (pos[id] === cell) throw new Error(`bird stayed put (seed ${seed}, ${level}, round ${round})`);
      }
    }
  }
});

test("color flock: the tile you're standing on is never safe next wave", async () => {
  const CF = await import("../src/game/logic/ColorFlock.js");
  for (let seed = 1; seed < 200; seed++) {
    let s = seed; const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const st = CF.createGame({ random });
    for (let w = 0; w < 11; w++) {
      st.x = Math.floor(random() * CF.GRID) + 0.5; st.y = Math.floor(random() * CF.GRID) + 0.5;
      CF.nextWave(st);
      const { r, c } = CF.tileUnder(st);
      if (st.tiles[r][c].color === st.target) throw new Error(`safe under the bird (seed ${seed})`);
      if (CF.safeCount(st) < 1) throw new Error("no safe tile");
    }
  }
});
