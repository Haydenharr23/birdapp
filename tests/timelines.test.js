import test from "node:test";
import assert from "node:assert/strict";

const D = await import("../TIMELINES/PackData.js");
const { TALES, WHISPERS } = await import("../TIMELINES/Story.js");

const ENGINES = ["run", "lanes", "prompts", "memory", "pipes", "maze", "sneak", "arena", "aim", "launch", "hop", "order", "spot", "clash", "jigsaw", "chip", "whack", "rings", "boss", "seal", "collide", "suit", "wiring", "coords", "tumbler", "pairs", "rhythm", "beam", "slide", "assemble", "stack", "steer", "sprint", "dash", "wire", "lasergrid", "iceslide", "throw", "search", "deflect", "surf", "flock"];

test("timelines: ten worlds in order, five games each, every game playable by an engine", () => {
  assert.equal(D.WORLDS.length, 10);
  D.WORLDS.forEach((w, k) => {
    assert.equal(w.n, k + 1);
    assert.equal(w.games.length, 5, w.name);
    assert.ok(w.artifact && w.artifactIcon && w.rift != null && w.sky.length === 2, w.name);
    assert.ok(D.timelineItem(w.skin), `${w.name}'s skin`);
    for (const g of w.games) {
      assert.ok(ENGINES.includes(g.engine), `${g.title}: ${g.engine}`);
      assert.ok(g.title && g.how, g.title);
    }
  });
  assert.equal(D.FINALE_GAMES.length, 5);
  // the Rift Engine (before the first timeline): three games, and Space-Suit Heather
  assert.deepEqual(D.START_GAMES.map((g) => g.engine), ["suit", "wiring", "boss", "coords"]);
  assert.ok(D.timelineItem(D.START_WORLD.skin));
  for (const s of D.START_STEPS) if (s.tale) assert.ok(TALES[s.tale], s.tale);
  for (const w of D.WORLDS) assert.ok(w.boss && ENGINES.includes(w.boss.engine) && w.boss.hp > 0 && w.boss.patterns.length, `${w.name}'s boss`);
  for (const g of D.FINALE_GAMES) assert.ok(ENGINES.includes(g.engine), g.title);
  // the artifacts, as the story names them
  assert.deepEqual(D.WORLDS.map((w) => w.artifact), ["Ankh of Life", "Fang of the Titan", "Shard of Truth", "Shield of Victory", "Primal Amber Egg", "Frostfire Core", "Tidal Pearl", "Quantum Seed", "Crown of the Realm", "Heart of the Multiverse"]);
});

test("timelines: the instructions are touch only (it's an iPhone game)", () => {
  const all = [...D.START_GAMES, ...D.WORLDS.flatMap((w) => D.gamesOf(w)), ...D.FINALE_GAMES];
  for (const g of all) assert.doesNotMatch(g.how, /\b(keys|keyboard|arrow keys|space ?bar|press [A-Z]\b|click)\b/i, g.title);
});

test("timelines: twelve Heather skins, the ghost and the Entity are secrets; friends, witch, bosses and monsters are skins", () => {
  assert.equal(D.TIMELINE_SKINS.length, 12);
  assert.equal(D.TIMELINE_FRIENDS.length, 10);
  assert.equal(new Set(D.TIMELINE_SECRETS.map((s) => s.id)).size, 14);
  for (const s of D.TIMELINE_SECRETS) {
    assert.ok(s.id.startsWith("secret:tl-"), s.id);
    assert.equal(s.pack, D.TIMELINES);
    assert.ok(s.name && s.description && s.found && s.look.length === 2, s.slug);
  }
  assert.deepEqual(D.TIMELINE_SECRETS.filter((s) => s.bird !== "Heather").map((s) => s.name), ["Ye Ghostly Witch", "The Entity"]);
  // the friends: named after their timeline's Heather, legendary, never hatched, each its own bird type
  const friendBirds = ["Herbie", "Ghost", "Espresso", "Canariana", "TreeTrunks", "Pearl", "Wednesday", "Maysilee", "Butterfly", "Puffin"];
  D.TIMELINE_FRIENDS.forEach((f, k) => {
    assert.equal(f.tier, "legendary");
    assert.ok(f.noEgg && f.name.startsWith("Timeline ") && f.art.endsWith(" Friend"), f.name);
    assert.equal(f.bird, friendBirds[k], f.name);
  });
  const by = (name) => D.TIMELINE_PET_SKINS.find((s) => s.name === name);
  assert.equal(by("Ye Locked Away Witch").tier, "legendary");
  for (const [name, bird] of [["Multiverse Alien", "Maysilee"], ["The Great Sphinx", "Heather"], ["Shattered Heather", "Heather"], ["MAINFRAME", "Heather"],
    ["Snow-Monster", "Espresso"], ["Unbeaten Dragonspresso", "Espresso"], ["The Kraken", "Puffin"], ["The Shadow Avatar", "Canariana"], ["T-Rex", "T-Rex"]]) {
    assert.equal(by(name)?.bird, bird, name);
    assert.equal(by(name).tier, "legendary", name);
  }
  for (const n of ["Pterodactyl", "Stegosaurus", "Raptor", "Mosasaurus"]) assert.equal(by(n)?.tier, "legendary", n);
  for (const n of ["Mummy", "Cyclops", "Jellyfish", "Shadow Echo"]) assert.equal(by(n)?.tier, "rare", n);
  for (const n of ["Ankh of Life", "Evil Heather", "Beach Bird", "Village Baker"]) assert.ok(!by(n), `${n} isn't a skin`);
  assert.equal(new Set(D.TIMELINE_PET_SKINS.map((s) => s.id)).size, D.TIMELINE_PET_SKINS.length);
  // a friend in every timeline, and every friend (and the BIRDSSEED birds) answers the witch's call
  for (const w of D.WORLDS) assert.equal(D.friendOf(w.n)?.slug, w.friend, `world ${w.n}`);
  assert.equal(D.ALLIES.length, 20);
  for (const f of D.TIMELINE_FRIENDS) assert.ok(D.allyById(f.slug), f.slug);
  const names = D.TIMELINE_SECRETS.map((s) => s.name);
  for (const n of ["Space-Suit Heather", "Pharaoh Heather", "Monster-Hunter Heather", "Inverted Heather", "Gladiator Heather", "Dinosaur Heather", "Frost-Bite Heather", "Birdkini Beach Heather", "Distorted Heather", "Peasant Heather", "Void-Walker Heather", "Ascended Multiverse Guardian Heather"]) {
    assert.ok(names.includes(n), n);
  }
});

test("timelines: replaying BIRDS, FLOCKSEMBLE gives the Entity first, then the friends in order", () => {
  const owned = [];
  assert.equal(D.nextFlockPrize(owned), D.ENTITY);
  owned.push(D.timelineId(D.ENTITY));
  for (const f of D.TIMELINE_FRIENDS) { assert.equal(D.nextFlockPrize(owned), f.slug); owned.push(f.id); }
  assert.equal(D.nextFlockPrize(owned), null);
});

test("timelines: the Multiversal Egg hatches every pack skin but the friends, never a secret", async () => {
  const C = await import("../src/game/logic/Collection.js");
  const pool = C.eggPool(D.MULTIVERSAL_EGG, C.collection(D.TIMELINE_PET_SKINS));
  assert.equal(pool.length, D.TIMELINE_PET_SKINS.length - 10);
  assert.ok(pool.every((i) => !i.friend && i.tier !== "secret" && i.pack === D.TIMELINES));
  assert.equal(C.eggById("multiversal"), D.MULTIVERSAL_EGG);
  // (an old save's secret friend becomes the friend's skin)
  assert.equal(D.OLD_FRIEND_IDS["secret:tl-tutankhawk"], D.TIMELINE_FRIENDS[0].id);
});

test("timelines: every tale the steps need exists, and every line is well formed", () => {
  const speakers = new Set(["heather", "witch", "entity", "bouncer", "narrator", "canariana", "blacksmith", "baker", "knight", "friend", "ally", null]);
  for (const w of D.WORLDS) for (const s of D.worldSteps(w.n)) if (s.tale) assert.ok(TALES[s.tale], s.tale);
  for (const s of D.FINALE_STEPS) if (s.tale) assert.ok(TALES[s.tale], s.tale);
  assert.ok(TALES.prologue);
  for (const [id, t] of Object.entries(TALES)) {
    assert.ok(t.place && t.lines.length, id);
    for (const l of t.lines) {
      assert.ok(speakers.has(l.who), `${id}: ${l.who}`);
      assert.ok(typeof l.text === "string" && l.text.length, id);
      if (l.who === "ally") assert.ok(D.allyById(l.ally), `${id}: ${l.ally}`);
      if (l.who === "friend") assert.ok(/^w\d+-/.test(id), `${id}: a friend only speaks in their own timeline`);
    }
  }
  // it starts on the Castle pack's last words, and ends with THE END
  assert.equal(TALES.prologue.lines[0].text, "…or was she?");
  assert.equal(TALES["f-4"].lines.at(-1).do, "theend");
  assert.ok(WHISPERS.includes("Hurry up, Heather. Even eternity is running out of time…"));
});

test("timelines: a timeline is 5 games and a boss, with a tale before, between and after", () => {
  const steps = D.worldSteps(4);
  assert.equal(steps.length, 13);
  assert.deepEqual(steps.filter((s) => s.game != null).map((s) => s.game), [0, 1, 2, 3, 4, 5]);
  assert.equal(steps[0].tale, "w4-0");
  assert.equal(steps.at(-2).game, 5); // (the boss, just before the way home)
  assert.equal(steps.at(-1).tale, "w4-5");
  assert.equal(D.gamesOf(D.WORLDS[3])[5].engine, "boss");
  assert.deepEqual(D.FINALE_STEPS.filter((s) => s.boss != null).map((s) => s.boss), [0, 1, 2, 3, 4]);
});

test("timelines: the rifts open one after another; the finale needs all ten", () => {
  let r = D.emptyRecord();
  assert.ok(!D.worldOpen(r, 1)); // (the Rift Engine first)
  assert.ok(!D.worldOpen(r, 2));
  const started = D.startFinished(r, []);
  assert.deepEqual(started.unlock, ["space-suit-heather"]);
  r = started.record;
  assert.ok(D.worldOpen(r, 1));
  assert.ok(!D.worldOpen(r, 2));
  assert.ok(D.startDone({ done: [1] })); // (saves from before the Rift Engine existed)
  assert.ok(!D.allArtifacts(r));
  const got = [];
  for (let n = 1; n <= 10; n++) {
    assert.ok(D.worldOpen(r, n), `world ${n}`);
    const out = D.worldFinished(r, n, got.map(D.timelineId));
    r = out.record;
    assert.deepEqual(out.unlock, [D.WORLDS[n - 1].skin]); // (the friends come later: replaying BIRDS, FLOCKSEMBLE)
    got.push(...out.unlock);
    if (n < 10) assert.ok(!D.allArtifacts(r));
  }
  assert.ok(D.allArtifacts(r));
  // finishing a timeline again gives nothing new
  assert.deepEqual(D.worldFinished(r, 3, got.map(D.timelineId)).unlock, []);
  const end = D.finaleFinished(r, got.map(D.timelineId));
  assert.ok(end.record.finale);
  assert.deepEqual(end.unlock, [D.GUARDIAN, D.GHOST_WITCH]);
});

test("timelines: what a saved record has earned but the wallet lacks is owed", () => {
  const r = { ...D.emptyRecord(), done: [1, 2], finale: false };
  assert.deepEqual(D.owedUnlocks(r, []), ["pharaoh-heather", "monster-hunter-heather"]);
  assert.deepEqual(D.owedUnlocks(r, [D.timelineId("pharaoh-heather")]), ["monster-hunter-heather"]);
  assert.deepEqual(D.owedUnlocks({ ...r, done: D.WORLDS.map((w) => w.n), finale: true }, D.TIMELINE_SKINS.filter((s) => s.slug !== D.GUARDIAN).map((s) => s.id)), [D.GUARDIAN, D.GHOST_WITCH]);
  assert.deepEqual(D.owedUnlocks(undefined, []), []);
});

test("timelines: each timeline is a little harder than the last", () => {
  assert.equal(D.tuning(1), 1);
  for (let n = 2; n <= 11; n++) assert.ok(D.tuning(n) > D.tuning(n - 1));
  assert.ok(D.tuning(10) < 1.6);
});

test("timelines: the pack is wired into the collection", async () => {
  const C = await import("../src/game/logic/Collection.js");
  for (const s of D.TIMELINE_SECRETS) assert.ok(C.secretById(s.id), s.id);
});

test("timelines: the witch's ghost has a tip for every game, and only turns up after the end", async () => {
  const H = await import("../TIMELINES/Hints.js");
  const all = [...D.START_GAMES, ...D.WORLDS.flatMap((w) => D.gamesOf(w)), ...D.FINALE_GAMES];
  for (const g of all) assert.ok(H.HINTS[g.title] || g.engine === "boss", `no tip for ${g.title}`);
  for (const t of Object.keys(H.HINTS)) assert.ok(all.some((g) => g.title === t), `tip for a game that doesn't exist: ${t}`);
  assert.ok(H.SPIRIT_CHANCE > 0 && H.SPIRIT_CHANCE <= 0.1);
  assert.equal(D.FINALE_STEPS.at(-1).tale, "f-4");
  assert.ok(TALES["f-4"].lines.some((l) => l.do === "ghost"));
});
