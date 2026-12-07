import test from "node:test";
import assert from "node:assert/strict";
import { BIRD_EGGS, BIRD_EGG_REFUND, EGGS, eggById, eggOdds, eggPool, rollEgg } from "../src/game/logic/Collection.js";
import { REPEAT_REFUND, buyEggs, emptyWallet, eggCount, giveEggs, openEgg, totalEggs } from "../src/game/logic/Wallet.js";

const pets = [
  { id: "c1", tier: "common" },
  { id: "h-u", tier: "uncommon", bird: "Heather" },
  { id: "h-r", tier: "rare", bird: "Heather" },
  { id: "h-l", tier: "legendary", bird: "Heather" },
  { id: "h-egg", tier: "legendary", bird: "Heather", eggOnly: true },
  { id: "e-u", tier: "uncommon", bird: "Espresso" },
  { id: "s", tier: "secret", bird: "Heather" },
];

test("eggs: standard legendary odds are 0 / 1% / 5%", () => {
  assert.deepEqual(EGGS.map((e) => e.odds.legendary), [0, 1, 5]);
  assert.equal(eggOdds(eggById("speckled"), pets).legendary, undefined);
});

test("eggs: one bird egg per pet bird, hatching only that bird, never secrets", () => {
  assert.equal(BIRD_EGGS.length, 10);
  const heather = eggById("bird-heather");
  assert.deepEqual(eggPool(heather, pets).map((i) => i.id).sort(), ["h-egg", "h-l", "h-r", "h-u"]);
  for (let k = 0; k < 50; k++) assert.equal(rollEgg(heather, pets, Math.random).bird, "Heather");
  assert.ok(eggOdds(heather, pets).legendary > eggOdds(eggById("rainbow"), pets).legendary);
});

test("eggs: egg-only pictures never come from standard eggs", () => {
  assert.ok(!eggPool(eggById("rainbow"), pets).some((i) => i.eggOnly));
});

test("incubator: buy packs, hatch one at a time, repeats refund", () => {
  let w = { ...emptyWallet(), points: 5000 };
  assert.equal(buyEggs(w, eggById("rainbow"), 3), null);
  w = buyEggs(w, eggById("speckled"), 5);
  assert.equal(w.points, 3500);
  assert.equal(eggCount(w, "speckled"), 5);
  w = giveEggs(w, "bird-espresso");
  assert.equal(totalEggs(w), 6);
  let r = openEgg(w, () => 0.5, "bird-espresso", pets);
  assert.equal(r.id, "e-u");
  assert.equal(eggCount(r.wallet, "bird-espresso"), 0);
  r = openEgg(giveEggs(r.wallet, "bird-espresso"), () => 0.5, "bird-espresso", pets);
  assert.ok(r.repeat);
  assert.equal(r.refund, 0); // 2nd copy: nothing back
  assert.equal(openEgg(r.wallet, () => 0.5, "bird-espresso", pets), null);
  r = openEgg(giveEggs(r.wallet, "bird-espresso"), () => 0.5, "bird-espresso", pets);
  assert.equal(r.count, 3);
  assert.equal(r.refund, REPEAT_REFUND); // 3rd copy: 150 back
});
