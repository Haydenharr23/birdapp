import test from "node:test";
import assert from "node:assert/strict";
import * as W from "../src/game/logic/Wallet.js";
import { BIRDS } from "../src/game/logic/Birdination.js";

test("wallet: wins pay more on harder tiers, losses pay a little for progress", () => {
  assert.equal(W.rewardFor({ won: true, tier: 1 }), 75);
  assert.equal(W.rewardFor({ won: true, tier: 4 }), 150);
  assert.equal(W.rewardFor({ won: true, tier: 9 }), 150); // clamped
  assert.equal(W.rewardFor({ won: false, progress: 0 }), 5);
  assert.equal(W.rewardFor({ won: false, progress: 1 }), 40);
  assert.equal(W.rewardFor({ won: false, progress: 7 }), 40);
  assert.equal(W.rewardFor({ won: false, progress: NaN }), 5);
  assert.ok(W.rewardFor({ won: false, progress: 1 }) < W.rewardFor({ won: true, tier: 1 }));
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
