// Easy / Normal / Hard: the shared helpers, and each game's level settings.
import test from "node:test";
import assert from "node:assert/strict";
import { LEVELS, byLevel, levelOf, tierOf } from "../src/game/logic/Difficulty.js";
import * as R from "../src/game/logic/Retreat.js";
import * as CF from "../src/game/logic/ColorFlock.js";
import * as HT from "../src/game/logic/HouseTour.js";
import * as B from "../src/game/logic/Birdination.js";

test("difficulty: unknown levels fall back to Normal; tiers rise with the level", () => {
  assert.deepEqual(LEVELS, ["easy", "normal", "hard", "hardcore"]); // Canary, Parakeet, Cockatiel, Cockatoo
  assert.equal(levelOf("nope"), "normal");
  assert.equal(levelOf(undefined), "normal");
  assert.equal(byLevel("hard", { easy: 1, normal: 2, hard: 3 }), 3);
  assert.ok(tierOf("easy") < tierOf("normal") && tierOf("normal") < tierOf("hard") && tierOf("hard") < tierOf("hardcore"));
  assert.equal(byLevel("hardcore", { easy: 1, normal: 2, hard: 3 }), 3); // (no hardcore entry → hard)
});

test("difficulty: Retreat gives 4 / 3 / 2 feathers and runs faster on Hard", () => {
  const [e, n, h, x] = LEVELS.map((level) => R.createRun({ level }));
  assert.equal(x.maxFeathers, 1); // Cockatoo: one life
  assert.deepEqual([e.maxFeathers, n.maxFeathers, h.maxFeathers], [4, 3, 2]);
  assert.ok(e.speedScale < n.speedScale && n.speedScale < h.speedScale);
});

test("difficulty: Color Flock gives more time and less wind on Easy", () => {
  for (const wave of [1, 5, 9, 12]) {
    const [e, n, h] = LEVELS.map((level) => CF.waveConfig(wave, level));
    assert.ok(e.time > n.time && n.time > h.time);
    assert.ok(h.time >= 4);
    assert.ok(e.wind <= n.wind && n.wind <= h.wind);
  }
});

test("difficulty: House Tour round and zoom times shrink with the level", () => {
  const [e, n, h] = LEVELS.map((level) => HT.createGame({ level }));
  assert.deepEqual([e.roundTime, n.roundTime, h.roundTime], [60, 45, 30]);
  assert.ok(e.zoomTime > n.zoomTime && n.zoomTime > h.zoomTime);
});

test("difficulty: Birdination's spotlight time is 7 / 5 / 3.5 s", () => {
  const times = LEVELS.map((level) => B.createGame({ level }).spotTime);
  assert.deepEqual(times, [7, 5, 3.5, 3]);
  assert.equal(B.createGame({ level: "hardcore" }).lives, 1);
});
