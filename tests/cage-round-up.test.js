import test from "node:test";
import assert from "node:assert/strict";
import {
  TUNING as T, LEVELS, branchRects, circleHitsRect, courseLength, createRun, flap, getLevel, makeBranch, progress, stepRun,
} from "../src/game/logic/CageRoundUp.js";

const DT = 1 / 60;

// Hold Heather at a given height (so a test can steer her)
function steer(run, y) {
  run.bird.y = y;
  run.bird.vy = 0;
}

// Fly a whole run on autopilot: middle of the next gap, then into the cage
function autopilot(run, maxSteps = 60 * 240) {
  let event = null;
  for (let k = 0; k < maxSteps && run.status === "playing"; k++) {
    const next = run.branches.find((b) => b.x + T.branchWidth >= T.birdX - T.birdRadius);
    steer(run, next ? (next.gapTop + next.gapBottom) / 2 : run.cage ? run.cage.y : 400);
    event = stepRun(run, DT);
  }
  return event;
}

test("cage round up: four bird levels, like Nest Building, each harder than the last", () => {
  assert.deepEqual(LEVELS.map((l) => l.bird), ["Canary", "Parakeet", "Cockatiel", "Cockatoo"]);
  assert.equal(getLevel("parakeet").lives, 3);
  assert.equal(getLevel("macaw").lives, 0);
  assert.equal(getLevel("macaw").level, "Hardcore");
  for (let k = 1; k < LEVELS.length; k++) {
    const [a, b] = [LEVELS[k - 1], LEVELS[k]];
    assert.ok(b.speed > a.speed && b.gap < a.gap && b.branches > a.branches && b.lives < a.lives);
  }
  assert.deepEqual(LEVELS.filter((l) => l.distractions).map((l) => l.id), ["macaw"]); // distractions on Cockatoo only
});

test("cage round up: waits for the first tap, then flapping kicks Heather upward", () => {
  const run = createRun("parakeet");
  assert.equal(run.status, "ready");
  assert.equal(stepRun(run, DT), null);
  assert.equal(run.distance, 0);
  assert.ok(flap(run));
  assert.equal(run.status, "playing");
  assert.equal(run.bird.vy, T.flapVelocity);
});

test("cage round up: gravity pulls her down, capped at the max fall speed", () => {
  const run = createRun("parakeet");
  flap(run);
  run.bird.vy = 0;
  stepRun(run, 0.1);
  assert.ok(Math.abs(run.bird.vy - T.gravity * 0.1) < 1e-9);
  for (let k = 0; k < 30; k++) { run.bird.y = 300; stepRun(run, DT); }
  assert.ok(run.bird.vy <= T.maxFallSpeed);
});

test("cage round up: a crash with hearts left costs one heart, and she can't be hurt for a moment", () => {
  const run = createRun("parakeet");
  flap(run);
  steer(run, T.groundY - T.birdRadius + 1); // into the ground
  assert.equal(stepRun(run, DT), "hit");
  assert.equal(run.hearts, 2);
  assert.equal(run.status, "playing");
  assert.ok(run.invulnerable > 0);
  assert.ok(run.bird.vy < 0); // popped back up
  // Still safe: touching the ground again doesn't cost another heart
  steer(run, T.groundY - T.birdRadius + 1);
  assert.notEqual(stepRun(run, DT), "hit");
  assert.equal(run.hearts, 2);
});

test("cage round up: hitting a branch clears it out of the way", () => {
  const run = createRun("conure");
  flap(run);
  run.branches = [{ id: 0, x: T.birdX - T.branchWidth / 2, centre: 400, gapTop: 300, gapBottom: 500, phase: 0, passed: false }];
  run.spawned = 1;
  steer(run, 400); // middle of the gap: safe
  assert.notEqual(stepRun(run, DT), "hit");
  steer(run, 300); // into the top branch
  assert.equal(stepRun(run, DT), "hit");
  assert.equal(run.hearts, 1);
  assert.equal(run.branches.length, 0);
});

test("cage round up: crashing with no hearts left ends the run — Cockatoo's first crash", () => {
  const run = createRun("macaw");
  flap(run);
  steer(run, T.groundY - T.birdRadius + 1);
  assert.equal(stepRun(run, DT), "crashed");
  assert.equal(run.status, "crashed");
  assert.equal(stepRun(run, DT), null); // nothing more happens
});

test("cage round up: Canary survives 3 crashes; the 4th ends it", () => {
  const run = createRun("parakeet");
  flap(run);
  const events = [];
  for (let k = 0; k < 4; k++) {
    run.invulnerable = 0;
    steer(run, T.groundY - T.birdRadius + 1);
    events.push(stepRun(run, DT));
  }
  assert.deepEqual(events, ["hit", "hit", "hit", "crashed"]);
});

test("cage round up: every gap stays clear of the ceiling and ground", () => {
  for (const level of LEVELS) {
    const run = createRun(level.id);
    for (let k = 0; k < 300; k++) {
      const { gapTop, gapBottom } = makeBranch(run, 0);
      assert.ok(gapTop >= T.ceilingY + T.gapMargin - 1e-9);
      assert.ok(gapBottom <= T.groundY - T.gapMargin + 1e-9);
      assert.ok(Math.abs(gapBottom - gapTop - level.gap) < 1e-9);
    }
  }
});

test("cage round up: Cockatoo gaps bob, but never leave the safe bounds", () => {
  const run = createRun("macaw");
  flap(run);
  const seen = new Set();
  for (let k = 0; k < 60 * 20; k++) {
    steer(run, 400);
    run.invulnerable = 999; // fly through everything for this test
    run.gust.left = 0;
    run.gust.next = Infinity;
    stepRun(run, DT);
    for (const b of run.branches) {
      assert.ok(b.gapTop >= T.ceilingY + T.gapMargin - 1e-6);
      assert.ok(b.gapBottom <= T.groundY - T.gapMargin + 1e-6);
      if (b.id === 0) seen.add(Math.round(b.gapTop));
    }
  }
  assert.ok(seen.size > 5); // the first branch's gap really moved
});

test("cage round up: Cockatoo gusts push Heather; other levels have none", () => {
  const macaw = createRun("macaw");
  flap(macaw);
  macaw.gust.next = 0; // a gust right away
  steer(macaw, 400);
  assert.equal(stepRun(macaw, DT), "gust");
  const dir = macaw.gust.dir;
  steer(macaw, 400);
  stepRun(macaw, DT);
  const pushed = macaw.bird.vy;
  const calm = createRun("parakeet");
  flap(calm);
  steer(calm, 400);
  stepRun(calm, DT);
  steer(calm, 400);
  stepRun(calm, DT);
  assert.ok(Math.abs(pushed - calm.bird.vy) > 1); // the gust changed her speed
  assert.equal(Math.sign(pushed - calm.bird.vy), dir);
  // Canary never gets a gust
  const p = createRun("parakeet");
  flap(p);
  p.gust.next = 0;
  steer(p, 400);
  assert.notEqual(stepRun(p, DT), "gust");
});

for (const level of LEVELS) {
  test(`cage round up: ${level.bird} can be flown home`, () => {
    const run = createRun(level.id);
    flap(run);
    run.gust.next = Infinity; // autopilot doesn't fight gusts
    assert.equal(autopilot(run), "won");
    assert.equal(run.passed, level.branches);
    assert.equal(run.hearts, level.lives); // a perfect run keeps every heart
    assert.ok(progress(run) > 0.95);
  });
}

test("cage round up: missing the cage costs a heart and the cage comes around again", () => {
  const run = createRun("conure");
  flap(run);
  run.spawned = run.settings.branches;
  run.nextSpawnAt = 0;
  run.cage = { x: T.birdX + 40, y: T.cageY, w: T.cageWidth, h: T.cageHeight };
  let event = null;
  for (let k = 0; k < 600 && event !== "hit"; k++) {
    steer(run, T.cageY - T.cageHeight / 2 - T.birdRadius - 40); // well above the cage
    event = stepRun(run, DT);
  }
  assert.equal(event, "hit");
  assert.equal(run.hearts, 1);
  assert.ok(run.cage.x > T.worldWidth - 1); // back on the right
});

test("cage round up: circle/rectangle overlap", () => {
  assert.equal(circleHitsRect(0, 0, 10, 5, -5, 10, 10), true);
  assert.equal(circleHitsRect(0, 0, 10, 11, -5, 10, 10), false);
  assert.ok(courseLength(createRun("parakeet")) > 0);
});

test("cage round up: perches are an upright stick plus a crossbar, with the gap between the crossbars", () => {
  const b = { x: 100, gapTop: 300, gapBottom: 540 };
  const [topStick, topBar, bottomStick, bottomBar] = branchRects(b);
  assert.equal(topStick.y, T.ceilingY);
  assert.equal(topStick.w, T.dowelWidth);
  assert.equal(topStick.x + topStick.w / 2, b.x + T.branchWidth / 2); // stick centred under the crossbar
  assert.equal(topBar.w, T.branchWidth);
  assert.equal(topBar.y + topBar.h, b.gapTop); // gap starts right below the top crossbar
  assert.equal(bottomBar.y, b.gapBottom); // …and ends at the bottom crossbar
  assert.equal(bottomStick.y + bottomStick.h, T.groundY);
});

test("cage round up: Heather fits through every level's gap with room to spare", () => {
  for (const level of LEVELS) assert.ok(level.gap > 4 * T.birdRadius, `${level.bird} gap ${level.gap}`);
});
