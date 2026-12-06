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

test("wallet: points add up, birds unlock once and cost their price", () => {
  let w = W.addPoints(W.emptyWallet(), 120);
  assert.deepEqual([w.points, w.earned], [120, 120]);
  assert.equal(W.unlockBird(w, "cockatiel"), null); // 150 > 120
  w = W.unlockBird(w, "budgie");
  assert.deepEqual([w.points, w.earned, w.birds], [20, 120, ["budgie"]]);
  assert.equal(W.unlockBird(W.addPoints(w, 500), "budgie"), null); // already yours
  assert.equal(W.unlockBird(w, "dodo"), null);
});

test("wallet: the aviary has every Birdination bird exactly once, cheapest first", () => {
  const ids = W.AVIARY.map((b) => b.id);
  assert.equal(new Set(ids).size, BIRDS.length);
  for (const b of BIRDS) assert.ok(ids.includes(b.id));
  for (let i = 1; i < W.AVIARY.length; i++) assert.ok(W.AVIARY[i].cost > W.AVIARY[i - 1].cost);
});

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

test("wallet: an egg costs EGG_COST and always hatches a bird you don't have", () => {
  let w = { ...W.emptyWallet(), points: W.EGG_COST * 20 };
  const got = new Set();
  for (let k = 0; k < W.AVIARY.length; k++) {
    const r = W.hatchEgg(w, seeded(k + 1));
    assert.ok(r && !got.has(r.id) && !w.birds.includes(r.id));
    assert.equal(r.wallet.points, w.points - W.EGG_COST);
    got.add(r.id); w = r.wallet;
  }
  assert.equal(got.size, W.AVIARY.length);
  assert.equal(W.hatchEgg(w), null); // nothing left to hatch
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
