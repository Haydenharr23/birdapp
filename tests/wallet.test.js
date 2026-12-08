import test from "node:test";
import assert from "node:assert/strict";
import * as W from "../src/game/logic/Wallet.js";
import { BIRDS } from "../src/game/logic/Birdination.js";

test("wallet: wins pay more on harder tiers and for fewer mistakes, losses pay nothing", () => {
  // perfect games pay 1.5×
  assert.equal(W.rewardFor({ won: true, tier: 1 }), 113);
  assert.equal(W.rewardFor({ won: true, tier: 4, mistakes: 0 }), 225);
  assert.equal(W.rewardFor({ won: true, tier: 9 }), 225); // tier clamped
  // each mistake pays less, down to a floor
  const pays = [0, 1, 2, 3, 4, 5, 10].map((m) => W.rewardFor({ won: true, tier: 1, mistakes: m }));
  assert.deepEqual(pays, [113, 90, 68, 45, 23, 23, 23]);
  for (let i = 1; i < pays.length; i++) assert.ok(pays[i] <= pays[i - 1]);
  assert.ok(W.rewardFor({ won: true, tier: 1, mistakes: 99 }) > 0); // a sloppy win still pays
  assert.equal(W.rewardFor({ won: false }), 0);
  assert.equal(W.rewardFor({ won: false, tier: 4, progress: 1 }), 0);
});

test("wallet: points add up; birds have no prices", () => {
  const w = W.addPoints(W.emptyWallet(), 120);
  assert.deepEqual([w.points, w.earned], [120, 120]);
  assert.equal(W.unlockBird, undefined); // no buying a specific bird
  for (const b of W.AVIARY) assert.equal(b.cost, undefined);
});

test("wallet: the aviary has every Birdination bird exactly once", () => {
  const ids = W.AVIARY.map((b) => b.id);
  assert.equal(new Set(ids).size, BIRDS.length);
  for (const b of BIRDS) assert.ok(ids.includes(b.id));
});

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

test("wallet: an egg costs EGG_COST and can hatch any bird, repeats included", () => {
  let w = { ...W.emptyWallet(), points: W.EGG_COST * 1000 };
  let repeats = 0;
  const rnd = seeded(7);
  for (let k = 0; k < 800; k++) {
    const r = W.hatchEgg(w, rnd);
    assert.ok(r);
    assert.equal(r.repeat, w.birds.includes(r.id));
    // a new bird costs the egg; only every 3rd copy gives REPEAT_REFUND back
    assert.equal(r.wallet.points, w.points - W.EGG_COST + (r.count % 3 === 0 ? W.REPEAT_REFUND : 0));
    assert.equal(r.wallet.repeats || 0, (w.repeats || 0) + (r.repeat ? 1 : 0));
    assert.equal(W.countOf(r.wallet, r.id), W.countOf(w, r.id) + 1);
    if (r.repeat) repeats++;
    w = r.wallet;
  }
  assert.ok(repeats > 0); // repeats happen
  assert.equal(w.repeats, repeats);
  assert.equal(new Set(w.birds).size, w.birds.length); // each bird listed once, however many you have
  assert.equal(w.birds.length, W.AVIARY.length); // 800 eggs find them all
  assert.ok(W.hatchEgg(w)); // still hatches with a full aviary
  assert.equal(W.hatchEgg({ ...W.emptyWallet(), points: W.EGG_COST - 1 }), null); // can't afford
});

test("wallet: bird divination opens at 6 birds, offers a locked bird, and a right guess unlocks it", () => {
  const five = { ...W.emptyWallet(), points: 1000, birds: W.AVIARY.slice(0, 5).map((b) => b.id) };
  assert.equal(W.divinationOpen(five), false);
  assert.equal(W.startDivination(five), null);
  const six = { ...five, birds: W.AVIARY.slice(0, 6).map((b) => b.id) };
  const d = W.startDivination(six, seeded(4));
  assert.ok(d);
  assert.equal(d.wallet.points, 1000 - W.DIVINATION.COST);
  assert.ok(!six.birds.includes(d.id));
  assert.equal(d.choices.length, W.DIVINATION.CHOICES);
  assert.ok(d.choices.includes(d.id));
  assert.equal(new Set(d.choices).size, d.choices.length);
  const wrong = W.answerDivination(d.wallet, d.id, d.choices.find((c) => c !== d.id));
  assert.equal(wrong.correct, false);
  assert.equal(wrong.wallet.birds.length, 6);
  const right = W.answerDivination(d.wallet, d.id, d.id);
  assert.equal(right.correct, true);
  assert.ok(right.wallet.birds.includes(d.id));
  // no repeats: a divination only ever offers birds you don't have
  const rnd = seeded(11);
  for (let k = 1; k <= 40; k++) {
    const again = W.startDivination(right.wallet, rnd);
    assert.ok(!right.wallet.birds.includes(again.id));
  }
  const all = { ...W.emptyWallet(), points: 999, birds: W.AVIARY.map((b) => b.id) };
  assert.equal(W.startDivination(all), null); // nothing left to divine
});

test("wallet: the Oracle shows common, uncommon and rare birds, never legendary, secret, egg-only or supporter looks", () => {
  const items = [
    { id: "pet:e:u1:uncommon", tier: "uncommon", bird: "Espresso", name: "Double Shot", url: "x" },
    { id: "pet:e:u2:uncommon", tier: "uncommon", bird: "Espresso", name: "Mocha", url: "x" },
    { id: "pet:e:r1:rare", tier: "rare", bird: "Espresso", name: "Moonspresso", url: "x" },
    { id: "pet:e:l1:legendary", tier: "legendary", bird: "Espresso", name: "Devilspresso", url: "x" },
    { id: "pet:h:egg:rare", tier: "rare", bird: "Heather", name: "Egg Heather", url: "x", eggOnly: true },
    { id: "pet:h:cat:legendary", tier: "legendary", bird: "Heather", name: "Cat Heather", url: "x", supporterOnly: true },
    { id: "secret:x", tier: "secret", bird: "Heather", name: "Secret", url: "x" },
  ];
  const wallet = { ...W.emptyWallet(), points: 1e6, birds: W.AVIARY.map((b) => b.id) }; // every common found
  const seen = new Set();
  const rnd = seeded(5);
  for (let k = 0; k < 200; k++) {
    const d = W.startDivination(wallet, rnd, items);
    seen.add(d.unlock);
    assert.equal(d.id, W.quizIdOf(d.unlock));
    assert.ok(d.choices.includes(d.id) && new Set(d.choices).size === d.choices.length);
    assert.ok(!d.choices.includes(W.quizIdOf("pet:h:cat:legendary")));
  }
  assert.deepEqual([...seen].sort(), ["pet:e:r1:rare", "pet:e:u1:uncommon", "pet:e:u2:uncommon"]);
  const d = W.startDivination(wallet, seeded(2), items);
  const right = W.answerDivination(d.wallet, d.id, d.id, d.unlock);
  assert.ok(right.wallet.birds.includes(d.unlock));
  const done = { ...wallet, birds: [...wallet.birds, "pet:e:u1:uncommon", "pet:e:u2:uncommon", "pet:e:r1:rare"] };
  assert.equal(W.divinationOpen(done, items), false); // only legendary/secret/egg/supporter left
});

test("wallet: Birdination unlocks at 10 birds and quizzes your Aviary birds first", () => {
  const ids = W.AVIARY.map((b) => b.id);
  assert.equal(W.birdinationUnlocked({ birds: ids.slice(0, 9) }), false);
  assert.equal(W.birdinationUnlocked({ birds: ids.slice(0, 10) }), true);
  const owned = ids.slice(0, 7);
  const quiz = W.quizBirds(owned, ids, 10, seeded(9));
  assert.equal(quiz.length, 10);
  assert.equal(new Set(quiz).size, 10);
  assert.deepEqual(new Set(quiz.slice(0, 7)), new Set(owned)); // all of yours first
  for (const id of quiz.slice(7)) assert.ok(!owned.includes(id)); // then ones you haven't collected
  const lots = W.quizBirds(ids, ids, 10, seeded(2));
  for (const id of lots) assert.ok(ids.includes(id));
});

test("wallet: dev mode password", () => {
  assert.ok(W.isDevPassword("canegress"));
  assert.ok(W.isDevPassword(" Canegress "));
  assert.ok(!W.isDevPassword("password"));
  assert.ok(!W.isDevPassword(""));
});

test("wallet: the Feather Oracle costs more than an egg", () => {
  assert.ok(W.DIVINATION.COST > W.EGG_COST);
});

test("oracle: drawn uncommon birds (Kiwi, Shoebill…) come up as uncommon, with other drawn birds as wrong answers", () => {
  const commons = W.AVIARY.filter((b) => b.tier === "common").map((b) => b.id);
  assert.ok(W.AVIARY.some((b) => b.id === "kiwi" && b.tier === "uncommon"));
  assert.deepEqual(W.lockedBirds({ ...W.emptyWallet(), birds: commons }, "common"), []);
  const wallet = { ...W.emptyWallet(), points: 1e5, birds: commons }; // every common found: only drawn uncommons left
  for (let k = 0; k < 20; k++) {
    const res = W.startDivination(wallet, Math.random, []);
    const uncommon = W.AVIARY.find((b) => b.id === res.id);
    assert.equal(res.tier, "uncommon");
    assert.equal(uncommon?.tier, "uncommon");
    assert.equal(res.unlock, res.id);
    for (const c of res.choices) assert.ok(W.AVIARY.some((b) => b.id === c));
  }
});
