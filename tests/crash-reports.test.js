// 🧯 Telling a crash from a normal close (src/game/ui/CrashReports.js)
import test from "node:test";
import assert from "node:assert/strict";
import { crashedLastTime } from "../src/game/ui/CrashReports.js";

test("crash note: only a visit that died while on screen counts as a crash", () => {
  assert.equal(crashedLastTime(null), false); // first visit
  assert.equal(crashedLastTime({ open: true, visible: true, closed: false }), true); // died on screen (out of memory)
  assert.equal(crashedLastTime({ open: true, visible: true, closed: true }), false); // reloaded or left properly
  assert.equal(crashedLastTime({ open: true, visible: false, closed: false }), false); // swiped away from the background
});
