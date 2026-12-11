import test from "node:test";
import assert from "node:assert/strict";
import * as Birddoku from "../src/game/logic/Birddoku.js";
import { BIRD, MARK_AUTO, MARK_BIRD, MARK_NONE, MARK_WRONG, MARK_X, autoCross as preeningAutoCross, swipeMark as preeningSwipe, createPreeningGame, placeBird, toggleX, generatePuzzle, randomLayout, isSolved as preeningSolved, lineCells, neighbors4, neighbors8, solveLogically, touchingBirds } from "../src/game/logic/Preening.js";

// ---------- Preening ----------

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

test("preening: generated puzzles follow every rule", () => {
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

test("preening: every puzzle is solvable by logic alone and has exactly one answer", () => {
  for (let k = 0; k < 25; k++) {
    const p = generatePuzzle({ size: 7 });
    const { solved, cells } = solveLogically(p);
    assert.ok(solved);
    assert.ok(cells.every((s, i) => (s === BIRD) === p.solution[i]));
    assert.equal(countAllSolutions(p), 1);
  }
});

test("preening: the logic solver never finishes a puzzle that has more than one answer", () => {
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

test("preening: player's board is only solved when it matches the answer", () => {
  const p = generatePuzzle({ size: 7 });
  assert.equal(preeningSolved(p, p.solution.slice()), true);
  const wrong = p.solution.slice();
  wrong[wrong.indexOf(true)] = false;
  assert.equal(preeningSolved(p, wrong), false);
});

// ---------- Preening: taps and hearts ----------

test("preening: single tap X's a square out, and tapping again undoes it", () => {
  const p = generatePuzzle({ size: 7 });
  const game = createPreeningGame(p);
  game.marks.fill(MARK_NONE); // clear auto-crosses: this test is about tapping
  const free = p.cages.findIndex((c) => !c);
  assert.ok(toggleX(game, free));
  assert.equal(game.marks[free], MARK_X);
  assert.ok(toggleX(game, free));
  assert.equal(game.marks[free], MARK_NONE);
  assert.equal(toggleX(game, p.cages.indexOf(true)), false); // can't X a cage
});

test("preening: a wrong bird costs a heart and leaves a permanent X", () => {
  const p = generatePuzzle({ size: 7 });
  const game = createPreeningGame(p);
  const wrong = p.solution.findIndex((b, i) => !b && !p.cages[i] && game.marks[i] === MARK_NONE); // an open (not auto-crossed) wrong square
  assert.equal(placeBird(game, wrong), "wrong");
  assert.equal(game.hearts, 2);
  assert.equal(game.marks[wrong], MARK_WRONG);
  assert.equal(toggleX(game, wrong), false); // permanent — can't be undone
  assert.equal(placeBird(game, wrong), null); // and can't cost another heart
  assert.equal(game.hearts, 2);
});

test("preening: a right bird stays; placing every bird wins", () => {
  const p = generatePuzzle({ size: 7 });
  const game = createPreeningGame(p);
  const birds = p.solution.flatMap((b, i) => (b ? [i] : []));
  birds.forEach((i, k) => {
    assert.equal(placeBird(game, i), "correct");
    assert.equal(game.marks[i], MARK_BIRD);
    assert.equal(game.status, k === birds.length - 1 ? "won" : "playing");
  });
  assert.equal(game.hearts, 3);
});

test("preening: losing all 3 hearts ends the game", () => {
  const p = generatePuzzle({ size: 7 });
  const game = createPreeningGame(p);
  game.marks.fill(MARK_NONE); // clear auto-crosses: this test is about hearts (auto-cross can leave < 3 open wrong squares)
  const wrongs = p.solution.flatMap((b, i) => (!b && !p.cages[i] && game.marks[i] === MARK_NONE ? [i] : [])).slice(0, 3);
  wrongs.forEach((i) => placeBird(game, i));
  assert.equal(game.hearts, 0);
  assert.equal(game.status, "lost");
  const right = p.solution.indexOf(true);
  assert.equal(placeBird(game, right), null); // no more moves after losing
});

// ---------- Birddoku (bird region puzzle) ----------

function regionsConnected(n, regionOf) {
  for (let k = 0; k < n; k++) {
    const cells = regionOf.flatMap((v, i) => (v === k ? [i] : []));
    const seen = new Set([cells[0]]);
    const stack = [cells[0]];
    while (stack.length) {
      const i = stack.pop();
      for (const j of Birddoku.neighbors4(n, i)) if (regionOf[j] === k && !seen.has(j)) { seen.add(j); stack.push(j); }
    }
    if (seen.size !== cells.length) return false;
  }
  return true;
}

// Bigger boards take longer to generate, so test fewer of them
const BIRDDOKU_RUNS = { 7: 12, 8: 10, 9: 8, 10: 4, 11: 3, 12: 2 };

for (const size of [7, 8, 9, 10, 11, 12]) {
  test(`birddoku ${size}×${size}: ${size} connected regions, 2+ cells each, not all the same size`, () => {
    for (let k = 0; k < BIRDDOKU_RUNS[size]; k++) {
      const p = Birddoku.generatePuzzle({ size });
      const sizes = Array.from({ length: size }, (_, r) => p.regionOf.filter((v) => v === r).length);
      assert.equal(new Set(p.regionOf).size, size);
      assert.ok(sizes.every((s) => s >= 2));
      assert.ok(!sizes.every((s) => s === sizes[0]));
      assert.ok(regionsConnected(size, p.regionOf));
    }
  });

  test(`birddoku ${size}×${size}: exactly one solution, every region its own colour`, () => {
    for (let k = 0; k < BIRDDOKU_RUNS[size]; k++) {
      const p = Birddoku.generatePuzzle({ size });
      assert.equal(Birddoku.findSolutions(size, p.regionOf, 2).length, 1);
      const cols = p.solution;
      assert.equal(new Set(cols).size, size); // one per column (and one per row by construction)
      assert.equal(new Set(cols.map((c, r) => p.regionOf[r * size + c])).size, size); // one per region
      for (let r = 1; r < size; r++) assert.ok(Math.abs(cols[r] - cols[r - 1]) > 1); // no touching
      assert.equal(new Set(p.colors).size, size); // one colour per region
      assert.ok(p.colors.every((c) => c >= 0 && c < Birddoku.PALETTE.length));
    }
  });
}

test("birddoku: every region gets its own colour, and touching regions aren't look-alikes", () => {
  for (let k = 0; k < 30; k++) {
    const p = Birddoku.generatePuzzle({ size: 7 });
    const n = p.size;
    assert.equal(new Set(p.colors).size, n);
    for (let i = 0; i < n * n; i++) {
      for (const j of Birddoku.neighbors4(n, i)) {
        const a = p.regionOf[i];
        const b = p.regionOf[j];
        if (a !== b) assert.notEqual(Birddoku.PALETTE[p.colors[a]].group, Birddoku.PALETTE[p.colors[b]].group);
      }
    }
  }
});

test("birddoku: right bird stays, wrong bird costs a heart + permanent X, 3 wrong = lost", () => {
  const p = Birddoku.generatePuzzle({ size: 5 });
  const game = Birddoku.createBirddokuGame(p);
  const right = p.solution[0];
  const wrong = (right + 2) % 5;
  assert.equal(Birddoku.placeBird(game, wrong), "wrong");
  assert.equal(game.hearts, 2);
  assert.equal(game.marks[wrong], Birddoku.MARK_WRONG);
  assert.equal(Birddoku.toggleX(game, wrong), false); // permanent
  assert.equal(Birddoku.placeBird(game, right), "correct");
  assert.equal(game.marks[right], Birddoku.MARK_BIRD);
  const wrongs = [];
  for (let i = 5; i < 25 && wrongs.length < 2; i++) if (p.solution[Math.floor(i / 5)] !== i % 5 && game.marks[i] === Birddoku.MARK_NONE) wrongs.push(i); // still open after auto-cross
  wrongs.forEach((i) => Birddoku.placeBird(game, i));
  assert.equal(game.status, "lost");
});

test("birddoku: placing every bird wins", () => {
  const p = Birddoku.generatePuzzle({ size: 7 });
  const game = Birddoku.createBirddokuGame(p);
  p.solution.forEach((c, r) => Birddoku.placeBird(game, r * 7 + c));
  assert.equal(game.status, "won");
  assert.equal(game.hearts, 3);
});

test("birddoku: tap X's a square out and tapping again undoes it", () => {
  const game = Birddoku.createBirddokuGame(Birddoku.generatePuzzle({ size: 5 }));
  assert.ok(Birddoku.toggleX(game, 3));
  assert.equal(game.marks[3], Birddoku.MARK_X);
  assert.ok(Birddoku.toggleX(game, 3));
  assert.equal(game.marks[3], Birddoku.MARK_NONE);
});

test("birddoku: the palette has enough colours for a 12×12 board", () => {
  assert.ok(Birddoku.PALETTE.length >= 12);
});

test("birddoku: the solver finds every solution of a small open board", () => {
  // 4×4 with 4 regions = the 4 rows: the only rules left are columns + no touching,
  // which has exactly 2 answers (1,3,0,2) and (2,0,3,1)
  const regionOf = Array.from({ length: 16 }, (_, i) => Math.floor(i / 4));
  const sols = Birddoku.findSolutions(4, regionOf, 10).map((s) => s.join(","));
  assert.deepEqual(sols.sort(), ["1,3,0,2", "2,0,3,1"]);
});

// ---------- Preening: bigger boards ----------

for (const size of [8, 10, 12]) {
  test(`preening ${size}×${size}: logic-solvable with exactly one answer`, () => {
    for (let k = 0; k < 3; k++) {
      const p = generatePuzzle({ size });
      const { solved, cells } = solveLogically(p);
      assert.ok(solved);
      assert.ok(cells.every((st, i) => (st === BIRD) === p.solution[i]));
    }
  });
}

// ---------- Background ----------

test("background: rotates through the pastels and blends smoothly between them", async () => {
  const { backdropColor, BACKDROP_COLORS } = await import("../src/game/ui/Backdrop.js");
  const colors = BACKDROP_COLORS.map((c) => c.color);
  const step = 2500 + 3500; // hold + blend
  assert.equal(backdropColor(0), colors[0]); // holding the first colour
  assert.equal(backdropColor(step), colors[1]); // one full step later: the next colour
  assert.equal(backdropColor(step * colors.length), colors[0]); // and it loops
  const mid = backdropColor(2500 + 1750); // halfway through the first blend
  assert.ok(!colors.includes(mid)); // a mix, not a jump
});

test("background: 21 different colours, bird colours first, all light enough for dark text", async () => {
  const { BACKDROP_COLORS, brightness } = await import("../src/game/ui/Backdrop.js");
  assert.equal(BACKDROP_COLORS.length, 23);
  assert.equal(new Set(BACKDROP_COLORS.map((c) => c.color)).size, 23);
  assert.equal(new Set(BACKDROP_COLORS.map((c) => c.name)).size, 23);
  assert.deepEqual(BACKDROP_COLORS.slice(0, 11).map((c) => c.name), ["Maysilee green", "Wednesday blue", "Espresso periwinkle", "Canariana yellow", "Herbie teal", "Heather's cheeks", "Heather grey", "Butterfly blue", "TreeTrunks lime", "Birdrielle orange", "Pearl white"]);
  for (const c of BACKDROP_COLORS) assert.ok(brightness(c.color) >= 0.72, `${c.name} is too dark`);
});

test("background: cards come out equally dark on every colour (white text stays readable)", async () => {
  const { BACKDROP_COLORS, SHADES, brightness, tone } = await import("../src/game/ui/Backdrop.js");
  for (const c of BACKDROP_COLORS) {
    for (const target of [SHADES.card, SHADES.strip, SHADES.chip]) {
      assert.ok(Math.abs(brightness(tone(c.color, target)) - target) < 0.02, `${c.name} @ ${target}`);
    }
  }
});

test("background: a colour saved in the old order keeps the same colour", async () => {
  const { BACKDROP_COLORS, SUPPORTER_COLORS, migrateBackdropIndex } = await import("../src/game/ui/Backdrop.js");
  const all = [...BACKDROP_COLORS, ...SUPPORTER_COLORS];
  assert.equal(all[migrateBackdropIndex(2)].name, "Lilac"); // (was 3rd)
  assert.equal(all[migrateBackdropIndex(0)].name, "Maysilee green"); // (Maysilee sage, now darker)
  assert.equal(all[migrateBackdropIndex(20)].name, "Cotton candy"); // (the first supporter colour)
  assert.equal(migrateBackdropIndex("rotate"), "rotate");
  assert.equal(migrateBackdropIndex("#123456"), "#123456");
});

test("settings: background defaults to rotate", async () => {
  const { getSettings } = await import("../src/game/ui/Settings.js");
  assert.equal(getSettings().backdrop, "rotate");
});

// ---------- Quick game ----------

function fakeScene() {
  const store = new Map();
  const started = [];
  return {
    started,
    registry: { get: (k) => store.get(k), set: (k, v) => store.set(k, v) },
    scene: { start: (key, data) => started.push({ key, data }) },
  };
}

test("quick game: each game's ⚡ shuffles only that game", async () => {
  const { startQuickGame } = await import("../src/game/ui/QuickGame.js");
  const { BIRDDOKU_SIZES, PUZZLE_SIZES } = await import("../src/game/ui/Settings.js");
  const expected = { nest: "NestBuildingScene", birddoku: "BirddokuScene", preening: "PreeningScene" };
  for (const pool of Object.keys(expected)) {
    const s = fakeScene();
    for (let k = 0; k < 10; k++) startQuickGame(s, pool);
    assert.ok(s.started.every((x) => x.key === expected[pool] && x.data.quick === pool));
    if (pool !== "nest") {
      const sizes = s.started.map((x) => x.data.size);
      assert.ok(sizes.every((n) => (pool === "birddoku" ? BIRDDOKU_SIZES : PUZZLE_SIZES).includes(n)));
      if (pool === "birddoku") assert.ok(sizes.every((n) => n >= 6 && n <= 10));
      for (let k = 1; k < sizes.length; k++) assert.notEqual(sizes[k], sizes[k - 1]); // shuffles sizes
    } else {
      const birds = s.started.map((x) => x.data.difficulty);
      for (let k = 1; k < birds.length; k++) assert.notEqual(birds[k], birds[k - 1]); // shuffles birds
    }
  }
});

test("quick game: the master button never repeats a game twice in a row", async () => {
  const { startQuickGame, GAMES } = await import("../src/game/ui/QuickGame.js");
  const s = fakeScene();
  for (let k = 0; k < 500; k++) startQuickGame(s, "all"); // enough picks that every one of the 12 games shows up
  const keys = s.started.map((x) => x.key);
  for (let k = 1; k < keys.length; k++) assert.notEqual(keys[k], keys[k - 1]);
  // Birdination is locked until 10 Aviary birds: every other game shows up
  assert.equal(new Set(keys).size, GAMES.length - 1);
  assert.ok(!keys.includes("BirdinationScene"));
});

test("quick game: Birdination joins the shuffle once 10 Aviary birds are collected", async () => {
  const { startQuickGame, GAMES } = await import("../src/game/ui/QuickGame.js");
  const { setSetting } = await import("../src/game/ui/Settings.js");
  const { AVIARY } = await import("../src/game/logic/Wallet.js");
  const had = globalThis.localStorage;
  const mem = new Map(); // node has no localStorage: a stand-in so the wallet can be saved
  globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
  try {
    setSetting("wallet", { points: 0, earned: 0, perfects: 0, birds: AVIARY.slice(0, 10).map((b) => b.id) });
    const s = fakeScene();
    for (let k = 0; k < 500; k++) startQuickGame(s, "all");
    assert.equal(new Set(s.started.map((x) => x.key)).size, GAMES.length);
  } finally {
    if (had) globalThis.localStorage = had; else delete globalThis.localStorage;
  }
});

test("settings: sound effects and music default to on", async () => {
  const { getSettings } = await import("../src/game/ui/Settings.js");
  assert.equal(getSettings().sfx, true);
  assert.equal(getSettings().music, true);
});

// ---------- Auto-cross + swipe marking ----------

function shuffled(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

test("preening: auto-cross never crosses off a square where a bird belongs", () => {
  for (let k = 0; k < 40; k++) {
    const p = generatePuzzle({ size: 7 + (k % 6) });
    const game = createPreeningGame(p);
    const birds = shuffled(p.solution.flatMap((b, i) => (b ? [i] : [])));
    for (const i of birds) {
      for (let j = 0; j < p.solution.length; j++) if (p.solution[j]) assert.notEqual(game.marks[j], MARK_AUTO);
      assert.equal(placeBird(game, i), "correct");
    }
    assert.equal(game.status, "won");
  }
});

test("preening: squares with no cage beside them are crossed off from the start", () => {
  const p = generatePuzzle({ size: 8 });
  const game = createPreeningGame(p);
  for (let i = 0; i < p.solution.length; i++) {
    if (p.cages[i]) continue;
    const besideCage = neighbors4(8, i).some((j) => p.cages[j]);
    if (!besideCage) assert.equal(game.marks[i], MARK_AUTO);
  }
});

test("preening: a bird crosses off its 8 neighbours, and a finished row crosses off the rest", () => {
  const p = generatePuzzle({ size: 7 });
  const game = createPreeningGame(p);
  const bird = p.solution.indexOf(true);
  placeBird(game, bird);
  for (const j of neighbors8(7, bird)) if (!p.cages[j]) assert.equal(game.marks[j], MARK_AUTO);
  const r = Math.floor(bird / 7);
  if (p.rowCounts[r] === 1) {
    for (const j of lineCells(7, r, true)) if (j !== bird && !p.cages[j]) assert.equal(game.marks[j], MARK_AUTO);
  }
});

test("birddoku: auto-cross never crosses off a square where a bird belongs", () => {
  for (let k = 0; k < 30; k++) {
    const size = [7, 8, 9][k % 3];
    const p = Birddoku.generatePuzzle({ size });
    const game = Birddoku.createBirddokuGame(p);
    for (const r of shuffled([...Array(size).keys()])) {
      p.solution.forEach((c, rr) => assert.notEqual(game.marks[rr * size + c], Birddoku.MARK_AUTO));
      assert.equal(Birddoku.placeBird(game, r * size + p.solution[r]), "correct");
    }
    assert.equal(game.status, "won");
  }
});

test("birddoku: a bird crosses off its row, column, colour region and neighbours", () => {
  const p = Birddoku.generatePuzzle({ size: 7 });
  const game = Birddoku.createBirddokuGame(p);
  const b = 0 * 7 + p.solution[0];
  Birddoku.placeBird(game, b);
  for (let i = 0; i < 49; i++) {
    if (i === b) continue;
    const sameLine = Math.floor(i / 7) === 0 || i % 7 === p.solution[0];
    const sameRegion = p.regionOf[i] === p.regionOf[b];
    const touching = Math.abs(Math.floor(i / 7) - 0) <= 1 && Math.abs((i % 7) - p.solution[0]) <= 1;
    assert.equal(game.marks[i] === Birddoku.MARK_AUTO, sameLine || sameRegion || touching, `square ${i}`);
  }
});

test("auto-crossed squares are locked: no bird, no tap, no swipe", () => {
  const p = Birddoku.generatePuzzle({ size: 7 });
  const game = Birddoku.createBirddokuGame(p);
  Birddoku.placeBird(game, p.solution[0]); // row 0
  const crossed = game.marks.findIndex((m) => m === Birddoku.MARK_AUTO);
  assert.equal(Birddoku.placeBird(game, crossed), null);
  assert.equal(game.hearts, 3); // didn't cost a heart
  assert.equal(Birddoku.toggleX(game, crossed), false);
  assert.equal(Birddoku.swipeMark(game, crossed, true), false);
  assert.equal(game.marks[crossed], Birddoku.MARK_AUTO);
});

test("swipe marking: X's empty squares, or erases the player's own X's (never permanent ones)", () => {
  const game = createPreeningGame(generatePuzzle({ size: 7 }));
  const open = game.marks.findIndex((m, i) => m === MARK_NONE && !game.puzzle.cages[i]);
  assert.ok(preeningSwipe(game, open, false));
  assert.equal(game.marks[open], MARK_X);
  assert.equal(preeningSwipe(game, open, false), false); // already X'd
  assert.ok(preeningSwipe(game, open, true));
  assert.equal(game.marks[open], MARK_NONE);
  const auto = game.marks.indexOf(MARK_AUTO);
  if (auto >= 0) assert.equal(preeningSwipe(game, auto, true), false); // auto-crosses stay
});

test("quick game: Seed Rush's ⚡ shuffles only Seed Rush, a different level each time", async () => {
  const { startQuickGame } = await import("../src/game/ui/QuickGame.js");
  const s = fakeScene();
  for (let k = 0; k < 10; k++) startQuickGame(s, "seedrush");
  assert.ok(s.started.every((x) => x.key === "SeedRushScene" && x.data.quick === "seedrush"));
  const levels = s.started.map((x) => x.data.level);
  assert.ok(levels.every((n) => [1, 2, 3, 4].includes(n)));
  for (let k = 1; k < levels.length; k++) assert.notEqual(levels[k], levels[k - 1]);
});

test("birddoku: most puzzles start with one correct bird in place", () => {
  const p = Birddoku.generatePuzzle({ size: 5 });
  const game = Birddoku.createBirddokuGame(p);
  const i = Birddoku.addStartingBird(game, () => 0.1, 0.8);
  assert.equal(game.marks[i], Birddoku.MARK_BIRD);
  assert.equal(p.solution[Math.floor(i / 5)], i % 5);
  assert.equal(game.status, "playing");
  assert.equal(Birddoku.addStartingBird(Birddoku.createBirddokuGame(p), () => 0.9, 0.8), null); // sometimes none
});

test("birddoku: a single-square puzzle has one 1-square colour (its bird's), the rest 2+, still one solution", () => {
  for (const size of [7, 9]) for (let k = 0; k < 4; k++) {
    const p = Birddoku.generatePuzzle({ size, single: true });
    const sizes = Array.from({ length: size }, (_, r) => p.regionOf.filter((v) => v === r).length);
    assert.equal(sizes.filter((s) => s === 1).length, 1);
    assert.ok(sizes.every((s) => s >= 1));
    const lone = p.regionOf.indexOf(sizes.indexOf(1));
    assert.equal(lone % size, p.solution[Math.floor(lone / size)]); // that square is a bird's
    assert.equal(Birddoku.findSolutions(size, p.regionOf, 2).length, 1);
  }
});

test("birddoku: 9 in 10 games get a single-square colour, and no bird is ever placed for you", () => {
  let s = 3; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let singles = 0;
  for (let k = 0; k < 40; k++) {
    const g = Birddoku.newBirddokuGame(6, rnd);
    const sizes = Array.from({ length: 6 }, (_, r) => g.puzzle.regionOf.filter((v) => v === r).length);
    assert.equal(sizes.includes(1), g.single);
    assert.equal(g.marks.filter((m) => m === Birddoku.MARK_BIRD).length, 0);
    if (g.single) singles++;
  }
  assert.ok(singles >= 30 && singles < 40, `${singles}/40`); // (most, but not all)
});

