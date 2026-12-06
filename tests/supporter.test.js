import test from "node:test";
import assert from "node:assert/strict";

const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };

const L = await import("../src/game/logic/Supporter.js");
const U = await import("../src/game/ui/Supporter.js");
const M = await import("../src/game/ui/Maps.js");
const { eggPool, eggById } = await import("../src/game/logic/Collection.js");

test("supporter: $3 minimum, amounts parse, tiers at $3 / $10 / $20", () => {
  assert.equal(L.parseAmount("$4.50"), 4.5);
  assert.ok(!L.validAmount(L.parseAmount("2.99")));
  assert.ok(L.validAmount(L.parseAmount("3")));
  assert.ok(!L.validAmount(L.parseAmount("abc")));
  assert.deepEqual(L.tiersReached(2).map((t) => t.id), []);
  assert.deepEqual(L.tiersReached(10).map((t) => t.id), ["supporter", "anybird"]);
  assert.deepEqual(L.tiersReached(25).map((t) => t.id), ["supporter", "anybird", "shelter"]);
});

test("supporter: donations add up and unlock maps, the star boost and any bird", () => {
  assert.ok(!U.isSupporter());
  assert.equal(U.starBoost(), 1);
  M.chooseMap("retreat", "garden");
  assert.equal(M.mapFor("retreat"), "house"); // locked without support
  U.recordDonation(5);
  assert.ok(U.isSupporter() && !U.canPlayAnyBird());
  assert.equal(M.mapFor("retreat"), "garden");
  assert.equal(U.starBoost(), L.SUPPORTER_STAR_BOOST);
  U.recordDonation(5);
  assert.ok(U.canPlayAnyBird());
});

test("supporter: the code unlocks every tier", () => {
  localStorage.removeItem("birdgames-settings");
  assert.ok(!U.isSupportCode("nope") && U.isSupportCode(" LowBudgetCloaca "));
  U.redeemSupportCode();
  assert.deepEqual(L.tiersReached(U.supportTotal()).map((t) => t.id), ["supporter", "anybird", "shelter"]);
});

test("supporter birds never hatch from eggs", () => {
  const items = [{ id: "a", tier: "legendary", bird: "Heather" }, { id: "b", tier: "legendary", bird: "Heather", supporterOnly: true }];
  assert.deepEqual(eggPool(eggById("rainbow"), items).map((i) => i.id), ["a"]);
  assert.deepEqual(eggPool(eggById("bird-heather"), items).map((i) => i.id), ["a"]);
});
