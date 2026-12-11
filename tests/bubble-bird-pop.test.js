import test from "node:test";
import assert from "node:assert/strict";
import * as B from "../src/game/logic/BubbleBirdPop.js";

function seeded(seed) {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
// A game with a hand-placed cluster: cells is a list of [r, c, fruit]
function gameWith(cells, opts = {}) {
  const st = B.createGame({ random: seeded(3), ...opts });
  st.grid = new Map();
  for (const [r, c, fruit] of cells) st.grid.set(B.key(r, c), { id: st.nextId++, fruit });
  return st;
}

test("bubble: levels start with the right rows and fruit kinds", () => {
  for (const lv of B.LEVELS) {
    const st = B.createGame({ level: lv.level, random: seeded(lv.level) });
    let cells = 0;
    for (let r = 0; r < lv.rows; r++) cells += B.rowLength(r);
    assert.equal(st.grid.size, cells);
    assert.ok([...st.grid.values()].every((o) => o.fruit >= 0 && o.fruit < lv.fruits));
    assert.equal(st.shotsLeft, 35 + lv.level - 1); // Canary 35, Parakeet 36, Cockatiel 37, Cockatoo 38
  }
});

test("bubble: neighbours are symmetric on the staggered grid", () => {
  for (let r = 0; r < 12; r++) for (let c = 0; c < B.rowLength(r); c++) {
    for (const [nr, nc] of B.neighbors(r, c)) {
      assert.ok(B.neighbors(nr, nc).some(([a, b]) => a === r && b === c), `${r},${c} ↔ ${nr},${nc}`);
    }
  }
  assert.equal(B.neighbors(3, 2).length, 6); // an inside cell has six neighbours
});

test("bubble: shots bounce off the side walls and stay inside the field", () => {
  const st = gameWith([[0, 4, 0]]);
  const t = B.traceShot(st, (20 * Math.PI) / 180); // shallow, to the right → must bounce
  assert.ok(t.path.length >= 3);
  for (const p of t.path) assert.ok(p.x >= B.R - 1e-6 && p.x <= B.FIELD_WIDTH - B.R + 1e-6);
  // aiming is clamped: can't shoot flat or downward
  assert.equal(B.clampAngle(0), B.MIN_ANGLE);
  assert.equal(B.clampAngle(Math.PI), B.MAX_ANGLE);
});

test("bubble: a shot snaps into an empty cell touching what it hit", () => {
  for (let i = 0; i < 100; i++) {
    const st = B.createGame({ level: 3, random: seeded(50 + i) });
    const angle = (20 + ((i * 37) % 140)) * (Math.PI / 180);
    const before = new Set(st.grid.keys());
    const res = B.shoot(st, angle);
    assert.ok(!before.has(B.key(res.cell.r, res.cell.c))); // was empty
    const touchesTopOrOrb = res.cell.r + st.ceiling === 0 || res.trace.hit === "ceiling" ||
      B.neighbors(res.cell.r, res.cell.c).some(([r, c]) => before.has(B.key(r, c)));
    assert.ok(touchesTopOrOrb);
  }
});

test("bubble: 3 matching fruits pop, and fruit left hanging falls for double points", () => {
  // Row 0: two blueberries (fruit 0) at c=3,4 holding a strawberry (fruit 1) below at (1,3)
  const st = gameWith([[0, 0, 2], [0, 3, 0], [0, 4, 0], [1, 3, 1]]);
  st.current = 0;
  // Shoot straight up-ish so it lands at (0,5), next to the two blueberries
  const target = B.cellCenter(st, 0, 5);
  const angle = Math.atan2(B.LAUNCH.y - target.y, target.x - B.LAUNCH.x);
  const res = B.shoot(st, angle);
  assert.equal(res.popped.length, 3);
  assert.ok(res.popped.every((o) => o.fruit === 0));
  assert.deepEqual(res.dropped.map((o) => o.fruit), [1]); // the strawberry fell
  assert.equal(res.points, 3 * B.POINTS_POP + 1 * B.POINTS_DROP);
  assert.equal(st.grid.size, 1); // only the banana at (0,0) is left
});

test("bubble: 6 shots without a pop drop the ceiling one row", () => {
  const st = B.createGame({ level: 1, random: seeded(11) });
  st.shotsLeft = 99;
  let drops = 0;
  for (let i = 0; i < 6; i++) {
    // force a no-pop shot: load a fruit that isn't on the board
    st.grid.forEach((o) => { if (o.fruit === 5) o.fruit = 0; });
    st.current = 5;
    const res = B.shoot(st, (40 + i * 15) * (Math.PI / 180));
    if (res.ceilingDropped) drops++;
  }
  assert.equal(drops, 1);
  assert.equal(st.ceiling, 1);
});

test("bubble: the loaded and next fruits are always ones still in the cluster", () => {
  const st = B.createGame({ level: 3, random: seeded(21) });
  for (let i = 0; i < 25 && st.status === "playing"; i++) {
    B.shoot(st, (30 + ((i * 53) % 120)) * (Math.PI / 180));
    if (st.status !== "playing") break;
    const present = B.fruitsInPlay(st);
    assert.ok(present.includes(st.current));
  }
});

test("bubble: swapping trades the loaded and next fruit", () => {
  const st = B.createGame({ random: seeded(4) });
  st.current = 1; st.next = 2;
  assert.ok(B.swapFruits(st));
  assert.deepEqual([st.current, st.next], [2, 1]);
});

test("bubble: clearing every fruit wins; running out of shots or crossing the danger line loses", () => {
  const win = gameWith([[0, 3, 0], [0, 4, 0]]);
  win.current = 0;
  const t = B.cellCenter(win, 0, 5);
  B.shoot(win, Math.atan2(B.LAUNCH.y - t.y, t.x - B.LAUNCH.x));
  assert.equal(win.status, "won");

  const shots = gameWith([[0, 0, 0], [0, 8, 1]]);
  shots.shotsLeft = 1;
  shots.current = 2; shots.fruitCount = 3;
  B.shoot(shots, Math.PI / 2);
  assert.equal(shots.status, "lost");

  const danger = gameWith([[0, 0, 0]]);
  danger.ceiling = 15; // the cluster hangs right down at the danger perch
  danger.current = 1;
  B.shoot(danger, Math.PI / 2);
  assert.equal(danger.status, "lost");
  assert.ok(B.pastDanger(danger));
});
