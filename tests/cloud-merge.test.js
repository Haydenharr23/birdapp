import test from "node:test";
import assert from "node:assert/strict";
const { merge3, same } = await import("../src/game/logic/CloudMerge.js");

test("cloud merge: a change on one device only is taken as it is", () => {
  const base = { wallet: { points: 100, birds: ["a"] }, retreatBest: 5 };
  const remote = { wallet: { points: 150, birds: ["a", "b"] }, retreatBest: 5 };
  assert.deepEqual(merge3(base, base, remote), remote);
  assert.deepEqual(merge3(base, remote, base), remote);
});

test("cloud merge: both devices earned things → birds from both, stars and copies added up, bests the higher", () => {
  const base = { wallet: { points: 100, earned: 500, birds: ["a"], counts: { a: 1 }, eggs: { golden: 1 } }, retreatBest: 5, nestLevel: "parakeet" };
  const phone = { wallet: { points: 130, earned: 530, birds: ["a", "b"], counts: { a: 1, b: 1 }, eggs: { golden: 1 } }, retreatBest: 9, nestLevel: "macaw" };
  const ipad = { wallet: { points: 80, earned: 520, birds: ["a", "c"], counts: { a: 2, c: 1 }, eggs: { golden: 2 } }, retreatBest: 7, nestLevel: "parakeet" };
  const m = merge3(base, phone, ipad);
  assert.deepEqual(m.wallet.birds.sort(), ["a", "b", "c"]);
  assert.equal(m.wallet.points, 110); // (+30 on one, −20 on the other)
  assert.equal(m.wallet.earned, 550);
  assert.deepEqual(m.wallet.counts, { a: 2, b: 1, c: 1 });
  assert.deepEqual(m.wallet.eggs, { golden: 2 });
  assert.equal(m.retreatBest, 9);
  assert.equal(m.nestLevel, "macaw"); // (only the phone changed it)
});

test("cloud merge: a bird given away on one device stays gone; a new one on the other is kept", () => {
  const base = { wallet: { birds: ["a", "b"] } };
  const phone = { wallet: { birds: ["a"] } }; // (gifted b)
  const ipad = { wallet: { birds: ["a", "b", "c"] } };
  assert.deepEqual(merge3(base, phone, ipad).wallet.birds, ["a", "c"]);
});

test("cloud merge: with no shared copy (never synced), nothing is lost", () => {
  const phone = { wallet: { points: 50, birds: ["a", "b"] }, flockingBest: 3 };
  const ipad = { wallet: { points: 70, birds: ["a", "c"] }, flockingBest: 8 };
  const m = merge3(undefined, phone, ipad);
  assert.deepEqual(m.wallet.birds.sort(), ["a", "b", "c"]);
  assert.equal(m.wallet.points, 70);
  assert.equal(m.flockingBest, 8);
  assert.ok(same({ x: [1, { y: 2 }] }, { x: [1, { y: 2 }] }));
});
