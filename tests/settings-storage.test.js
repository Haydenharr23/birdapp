import test from "node:test";
import assert from "node:assert/strict";

// A device whose storage is blocked: every read and write throws (private browsing, some in-app browsers)
let broken = true;
const store = {};
globalThis.localStorage = {
  getItem: (k) => { if (broken) throw new Error("blocked"); return store[k] ?? null; },
  setItem: (k, v) => { if (broken) throw new Error("blocked"); store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
};
const S = await import("../src/game/ui/Settings.js");

test("save: with storage blocked, progress still sticks for the session", () => {
  S.setSetting("wallet", { points: 500, birds: ["a"] });
  S.setSetting("sfx", false);
  assert.deepEqual(S.getSettings().wallet, { points: 500, birds: ["a"] });
  assert.equal(S.getSettings().sfx, false);
  assert.ok(S.rawSave().includes("500"));
});

test("save: a browser that accepts writes but keeps nothing doesn't lose anything either", () => {
  broken = false;
  globalThis.localStorage.setItem = () => {}; // (silently drops every write)
  S.setSetting("retreatBest", 1234);
  assert.equal(S.getSettings().retreatBest, 1234);
  assert.equal(S.getSettings().wallet.points, 500);
});
