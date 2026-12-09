import test from "node:test";
import assert from "node:assert/strict";

const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };

const M = await import("../src/game/ui/Maps.js");
const { unlockPack } = await import("../BIRDSSEED/Owned.js");
const { CASTLE } = await import("../ONCEUPONASEED/PackData.js");
const { getSettings, setSetting } = await import("../src/game/ui/Settings.js");

const ids = (game) => M.visibleMaps(game).map((m) => m.id);
const own = (...secrets) => setSetting("wallet", { ...(getSettings().wallet || {}), birds: [...(getSettings().wallet?.birds || []), ...secrets] });

test("maps: every base game gets a 🏰 Castle map, hidden until Once Upon a Seed... is owned", () => {
  for (const game of Object.keys(M.MAPS)) assert.ok(M.MAPS[game].some((m) => m.id === "castle"), game);
  assert.ok(!ids("seedrush").includes("castle"));
  M.chooseMap("seedrush", "castle");
  assert.equal(M.chosenMap("seedrush"), "classic"); // (locked: the classic one)
  unlockPack("code", CASTLE);
  assert.ok(ids("seedrush").includes("castle"));
  assert.ok(!ids("seedrush").includes("music")); // (BIRDSSEED's map still needs BIRDSSEED)
  assert.ok(M.onCastleMap("seedrush"));
  assert.equal(M.mapFor("seedrush"), "classic"); // (drawn on the classic look)
});

test("maps: a mini-game that's a base game somewhere new becomes that game's map once its secret is yours", () => {
  assert.ok(!ids("colorflock").includes("mini-birdmantha"));
  own("secret:birdmantha");
  assert.ok(ids("colorflock").includes("mini-birdmantha"));
  M.chooseMap("colorflock", "mini-birdmantha");
  assert.equal(M.mapMiniGame("colorflock"), "birdmantha");
  assert.equal(M.mapFor("colorflock"), "sky"); // (started any other way: the classic sky)
  own("secret:ca-65-million-seeds-ago");
  assert.ok(ids("retreat").includes("mini-jungle"));
  M.chooseMap("retreat", "house");
  assert.equal(M.mapMiniGame("retreat"), null);
});
