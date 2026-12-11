import test from "node:test";
import assert from "node:assert/strict";
import { BIRD_EGGS, BIRD_EGG_REFUND, CRACKED_STARS, EGGS, eggById, eggOdds, eggPool, rollCracked, rollEgg } from "../src/game/logic/Collection.js";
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

test("magic egg: 25,000 ★ for a random bird egg, 1 in 4 for the Egg secret (bought only)", async () => {
  const { MAGIC_EGG, MAGIC_EGG_SECRET, MAGIC_EGG_SECRET_CHANCE, secretById } = await import("../src/game/logic/Collection.js");
  const { buyMagicEgg } = await import("../src/game/logic/Wallet.js");
  assert.equal(MAGIC_EGG.cost, 25000);
  assert.equal(MAGIC_EGG_SECRET_CHANCE, 0.25);
  assert.equal(secretById(MAGIC_EGG_SECRET).name, "Egg");
  assert.equal(secretById(MAGIC_EGG_SECRET).description, "egg.");
  assert.equal(buyMagicEgg({ ...emptyWallet(), points: 24999 }), null);
  const rolls = [0.95, 0.1];
  const r = buyMagicEgg({ ...emptyWallet(), points: 30000 }, () => rolls.shift());
  assert.equal(r.wallet.points, 5000);
  assert.equal(r.egg.id, BIRD_EGGS[9].id);
  assert.equal(eggCount(r.wallet, r.egg.id), 1);
  assert.equal(r.secret, true);
  assert.equal(buyMagicEgg({ ...emptyWallet(), points: 25000 }, () => 0.5).secret, false);
  // a free Magic Egg (Grand Birdano's prize) is never the Egg secret
  const { magicEgg } = await import("../src/game/logic/Wallet.js");
  for (let k = 0; k < 50; k++) assert.equal(magicEgg(emptyWallet(), () => 0).secret, false);
});

test("eggs: the rainbow egg never hatches a common bird", () => {
  assert.equal(eggOdds(eggById("rainbow"), [...pets, { id: "c2", tier: "common" }]).common, undefined);
  for (let k = 0; k < 200; k++) assert.notEqual(rollEgg(eggById("rainbow"), pets, Math.random).tier, "common");
});

test("cracked egg: common 25%, nothing 25%, rare 0.5%, legendary 0.1%, otherwise 50 ★", () => {
  const at = (r) => { let first = true; return () => (first ? ((first = false), r) : 0); };
  assert.equal(rollCracked(pets, at(0.1)).item.tier, "common");
  assert.equal(rollCracked(pets, at(0.3)).kind, "nothing");
  assert.equal(rollCracked(pets, at(0.502)).item.tier, "rare");
  assert.equal(rollCracked(pets, at(0.5055)).item.tier, "legendary");
  assert.deepEqual(rollCracked(pets, at(0.6)), { kind: "stars", stars: CRACKED_STARS });
  assert.equal(CRACKED_STARS, 50);
  // never an egg-only picture or a secret; a tier with no birds pays ★ instead
  for (let k = 0; k < 300; k++) { const r = rollCracked(pets); if (r.item) assert.ok(!r.item.eggOnly && r.item.tier !== "secret"); }
  assert.equal(rollCracked([{ id: "c1", tier: "common" }], at(0.502)).kind, "stars");
});

test("cracked egg: opening it uses the egg, and pays ★ or nothing or a bird", () => {
  const at = (r) => { let first = true; return () => (first ? ((first = false), r) : 0); };
  const w = giveEggs({ ...emptyWallet(), points: 10 }, "cracked", 3);
  const stars = openEgg(w, at(0.9), "cracked", pets);
  assert.equal(stars.cracked, "stars");
  assert.equal(stars.wallet.points, 60);
  assert.equal(eggCount(stars.wallet, "cracked"), 2);
  const none = openEgg(w, at(0.3), "cracked", pets);
  assert.equal(none.cracked, "nothing");
  assert.equal(none.wallet.points, 10);
  const bird = openEgg(w, at(0.1), "cracked", pets);
  assert.equal(bird.id, "c1");
  assert.ok(bird.wallet.birds.includes("c1"));
});
