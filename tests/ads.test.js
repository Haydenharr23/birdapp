import test from "node:test";
import assert from "node:assert/strict";
import { AD_EVERY, AD_MIN_GAP_MS, FIRST_AD_AFTER, adDue, adShown, countGame, emptyAdState } from "../src/game/logic/Ads.js";

const play = (state, n) => { for (let i = 0; i < n; i++) state = countGame(state); return state; };

test("no ads for the first few games", () => {
  const s = play(emptyAdState(), FIRST_AD_AFTER - 1);
  assert.equal(adDue(s, Date.now()), false);
  assert.equal(adDue(countGame(s), Date.now()), true);
});

test("supporters never get ads", () => {
  assert.equal(adDue(play(null, 20), Date.now(), true), false);
});

test("after an ad: wait AD_EVERY games and AD_MIN_GAP_MS", () => {
  const t = 1e9;
  let s = adShown(play(null, 10), t);
  assert.equal(adDue(play(s, AD_EVERY), t + 1000), false); // too soon
  assert.equal(adDue(play(s, AD_EVERY - 1), t + AD_MIN_GAP_MS), false); // too few games
  assert.equal(adDue(play(s, AD_EVERY), t + AD_MIN_GAP_MS), true);
});
