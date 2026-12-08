import test from "node:test";
import assert from "node:assert/strict";

const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };

const L = await import("../src/game/logic/Supporter.js");
const U = await import("../src/game/ui/Supporter.js");
const M = await import("../src/game/ui/Maps.js");
const { eggPool, eggById } = await import("../src/game/logic/Collection.js");

test("supporter: $3 minimum, amounts parse, one tier at $3", () => {
  assert.equal(L.parseAmount("$4.50"), 4.5);
  assert.ok(!L.validAmount(L.parseAmount("2.99")));
  assert.ok(L.validAmount(L.parseAmount("3")));
  assert.ok(!L.validAmount(L.parseAmount("abc")));
  assert.deepEqual(L.tiersReached(2).map((t) => t.id), []);
  assert.deepEqual(L.tiersReached(3).map((t) => t.id), ["supporter"]);
  assert.deepEqual(L.tiersReached(25).map((t) => t.id), ["supporter"]);
});

test("supporter: donations add up and unlock maps and the star boost", () => {
  assert.ok(!U.isSupporter());
  assert.equal(U.starBoost(), 1);
  M.chooseMap("retreat", "garden");
  assert.equal(M.mapFor("retreat"), "house"); // locked without support
  U.recordDonation(5);
  assert.ok(U.isSupporter());
  assert.equal(M.mapFor("retreat"), "garden");
  assert.equal(U.starBoost(), L.SUPPORTER_STAR_BOOST);
});

test("supporter: a donation keeps the rest of the record (Apple purchases, claimed payments)", () => {
  const s = L.addDonation({ total: 3, count: 1, store: ["tier1"], sessions: ["cs_live_a"] }, 6);
  assert.deepEqual(s, { total: 9, count: 2, last: 6, store: ["tier1"], sessions: ["cs_live_a"] });
});

test("supporter: the code unlocks every tier", () => {
  localStorage.removeItem("birdgames-settings");
  assert.ok(!U.isSupportCode("nope") && U.isSupportCode(" LowBudgetCloaca "));
  U.redeemSupportCode();
  assert.deepEqual(L.tiersReached(U.supportTotal()).map((t) => t.id), ["supporter"]);
});

test("supporter birds hatch from eggs only for supporters", () => {
  const items = [{ id: "a", tier: "legendary", bird: "Heather" }, { id: "b", tier: "legendary", bird: "Heather", supporterOnly: true }];
  assert.deepEqual(eggPool(eggById("rainbow"), items).map((i) => i.id), ["a"]);
  assert.deepEqual(eggPool(eggById("bird-heather"), items).map((i) => i.id), ["a"]);
  assert.deepEqual(eggPool(eggById("rainbow"), items, { supporter: true }).map((i) => i.id), ["a", "b"]);
  assert.deepEqual(eggPool(eggById("bird-heather"), items, { supporter: true }).map((i) => i.id), ["a", "b"]);
});

test("supporter: dev mode can take the perks away again (and the supporter birds)", () => {
  localStorage.removeItem("birdgames-settings");
  U.recordDonation(5);
  assert.ok(U.isSupporter());
  let saved = null;
  const wallet = { birds: ["a", "cat-1"], counts: { a: 1, "cat-1": 1 } };
  assert.equal(U.clearSupport(wallet, (w) => { saved = w; }, ["cat-1"]), 1);
  assert.ok(!U.isSupporter());
  assert.deepEqual(saved.birds, ["a"]);
  assert.deepEqual(saved.counts, { a: 1 });
});
