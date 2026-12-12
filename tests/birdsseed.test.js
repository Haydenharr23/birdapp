// The BIRDSSEED pack: its egg, skins, secrets and Grand Birdano's rules.
import test from "node:test";
import assert from "node:assert/strict";

const C = await import("../src/game/logic/Collection.js");
const P = await import("../BIRDSSEED/PackData.js");
const G = await import("../BIRDSSEED/GrandBirdano.js");

const plainPets = [
  { id: "pet:herbie:default:uncommon", tier: "uncommon", bird: "Herbie", name: "Herbie" },
  { id: "pet:maysilee:default:rare", tier: "rare", bird: "Maysilee", name: "Maysilee" },
  { id: "pet:canariana:golden:legendary", tier: "legendary", bird: "Canariana", name: "Golden" },
];
const items = C.collection([...plainPets, ...P.PACK_SKINS]);
function seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

test("birdsseed: no names say Reg; 6 rare and 5 Birdy Froot legendary skins (with their lines), 15 secrets", () => {
  for (const s of [...P.PACK_SKINS, ...P.PACK_SECRETS]) assert.ok(!/\breg\b/i.test(s.name), s.name);
  assert.equal(P.PACK_SKINS.filter((s) => s.tier === "rare").length, 6);
  assert.deepEqual(P.PACK_SKINS.filter((s) => s.tier === "legendary").map((s) => s.name), ["Birdy Froot Birda", "Birdy Froot Birdyella", "Birdy Froot Birdgan", "Birdy Froot Birdchae", "Birdy Froot Birdphia"]);
  assert.equal(P.PACK_SECRETS.length, 19);
  for (const s of P.PACK_SKINS.filter((x) => x.froot)) assert.ok(s.description, s.name);
  for (const s of P.PACK_SECRETS) assert.ok(C.secretById(s.id) && s.fixed && s.pack === P.PACK, s.id);
});

test("birdsseed: only the BIRDSSEED Egg hatches the pack's skins, never its secrets", () => {
  const pack = new Set(P.PACK_SKINS.map((s) => s.id));
  const egg = C.eggById("birdsseed");
  assert.equal(egg.id, "birdsseed");
  const pool = C.eggPool(egg, items);
  assert.deepEqual(new Set(pool.map((i) => i.id)), pack);
  for (const other of [...C.EGGS, ...C.BIRD_EGGS, ...C.SWAP_EGGS]) assert.ok(!C.eggPool(other, items).some((i) => pack.has(i.id)), other.id);
  const r = seeded(7);
  for (let k = 0; k < 200; k++) assert.ok(pack.has(C.rollEgg(egg, items, r).id));
  assert.deepEqual(Object.keys(C.eggOdds(egg, items)).sort(), ["legendary", "rare"]);
});

test("birdsseed: DEBUT gives the five heroes (Super Birdon too) first (any order), Super Birdphia last, then nothing", () => {
  const owned = [];
  assert.ok(P.DEBUT_HEROES.includes("Birdon"));
  for (let k = 0; k < 5; k++) {
    assert.ok(!P.encoreOpen(owned));
    const id = P.nextDebutSecret(owned, seeded(k + 3));
    assert.ok(P.DEBUT_HEROES.map(P.debutSecretId).includes(id) && !owned.includes(id));
    owned.push(id);
  }
  assert.equal(P.nextDebutSecret(owned), "secret:bs-birdphia");
  owned.push("secret:bs-birdphia");
  assert.equal(P.nextDebutSecret(owned), null);
  assert.ok(P.encoreOpen(owned)); // (all six: BIRDSSEED, ENCORE! opens)
});

test("birdsseed: ENCORE! shuffles five owned birds (never a Super member) against an Espresso; Bird'dela turns", async () => {
  const E = await import("../BIRDSSEED/Encore.js");
  const all = C.collection([...plainPets, ...P.PACK_SKINS, { id: "pet:espresso:default:uncommon", tier: "uncommon", bird: "Espresso", name: "Espresso" }]);
  const owned = all.filter((i) => i.tier !== "secret" || P.DEBUT_IDS.includes(i.id) || i.id === P.BIRDDELA).map((i) => i.id);
  const pool = E.encorePool(all, owned);
  assert.ok(!pool.some((i) => P.DEBUT_IDS.includes(i.id)));
  for (let k = 0; k < 30; k++) {
    const { team, villain } = E.shuffleCast(pool, all, seeded(k + 1));
    assert.equal(team.length, P.ENCORE_TEAM);
    assert.equal(villain.bird, "Espresso");
    assert.ok(!team.includes(villain) && team.every((i) => owned.includes(i.id)));
  }
  // secrets hit hardest, commons least; types work like SCP: H1128
  assert.ok(E.encoreDamage("secret", "water", null) > E.encoreDamage("legendary", "water", null));
  assert.ok(E.encoreDamage("common", "water", null) < E.encoreDamage("uncommon", "water", null));
  assert.equal(E.encoreDamage("rare", "water", "fire"), 2 * E.encoreDamage("rare", "water", null));
  // magic: Birdon yellow, Bird'dela and Birdcole hot pink
  assert.equal(E.magicOf({ bird: "Birdon", tier: "rare" }).magic, "yellow");
  assert.equal(E.magicOf({ id: P.BIRDDELA, bird: "Bird'dela" }).css, P.GAUNTLET_PINK.css);
  assert.equal(E.magicOf({ id: P.BIRDCOLE, bird: "Bird'dela" }).css, P.GAUNTLET_PINK.css);
  // Bird'dela on the team: the Fantastic Flock is the other four
  const birddela = all.find((i) => i.id === P.BIRDDELA);
  const team = [birddela, ...pool.filter((i) => i !== birddela).slice(0, 4)];
  assert.ok(E.hasBirddela(team) && !E.hasBirddela(team.slice(1)));
  assert.deepEqual(E.fantasticFlock(team), team.slice(1));
  for (const t of ["water", "fire", "earth", "air"]) assert.notEqual(E.nextType(t), t);
});

test("grand birdano: every song's bars add up and every note is a real note", () => {
  for (const song of G.SONGS) {
    const bars = song.notes.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean)
      .reduce((n, t) => n + (t === "-" ? 1 : Math.max(1, Number(t.split(":")[1]) || 1)), 0));
    assert.ok(bars.every((n) => n === song.bar), `${song.id}: ${bars}`);
    for (const ev of G.parseSong(song.notes).events) for (const n of ev.notes) assert.ok(G.noteFreq(n) > 0, `${song.id} ${n}`);
    const chords = song.chords.split(/\s+/);
    assert.equal(chords.length, bars.length, song.id);
    for (const c of chords.flatMap((c) => c.split("-"))) assert.equal(G.chordNotes(c).length, 3, `${song.id} ${c}`);
  }
  assert.ok(G.SONGS.length >= 5);
  assert.ok(Math.abs(G.noteFreq("A4") - 440) < 1e-9);
});

test("grand birdano: every song stays in its key and ends on its home note", () => {
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const pc = (n) => (PC[n[0]] + (n[1] === "#" ? 1 : n[1] === "b" ? -1 : 0) + 12) % 12;
  for (const song of G.SONGS) {
    const [tonic, kind] = song.key.split(" ");
    const t = pc(tonic);
    // major scale, or natural minor plus its raised 7th (harmonic minor)
    const scale = (kind === "major" ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10, 11]).map((k) => (t + k) % 12);
    const events = G.parseSong(song.notes).events;
    for (const ev of events) for (const n of ev.notes) assert.ok(scale.includes(pc(n)), `${song.id}: ${n} isn't in ${song.key}`);
    assert.ok(events.at(-1).notes.some((n) => pc(n) === t) || events.at(-2).notes.some((n) => pc(n) === t), `${song.id} ends home`);
    assert.equal(song.chords.split(/\s+/).at(-1), kind === "major" ? tonic : `${tonic}m`, `${song.id} last chord`);
  }
  assert.deepEqual(G.chordNotes("Am"), ["A4", "C5", "E5"]);
  assert.equal(G.chordAt(G.SONGS[0], 8 * 6), "F");
  assert.equal(G.chordAt(G.SONGS[0], 8 * 6 + 4), "G");
});

test("grand birdano: 4 modes, harder ones faster, BIRDSSEED Eggs only (no Magic Egg)", () => {
  assert.deepEqual(G.MODES.map((m) => m.name), ["Canary", "Parakeet", "Cockatiel", "Cockatoo"]);
  assert.deepEqual(G.MODES.map((m) => [m.prize.eggChance, m.prize.magicChance]), [[0.5, 0], [1, 0], [1, 0], [1, 0]]);
  assert.deepEqual(G.rollPrize(G.MODES[0], () => 0.2), { eggs: 1, magic: false });
  assert.deepEqual(G.rollPrize(G.MODES[0], () => 0.8), { eggs: 0, magic: false });
  assert.deepEqual(G.rollPrize(G.MODES[1], () => 0.99), { eggs: 1, magic: false });
  assert.deepEqual(G.rollPrize(G.MODES[2], () => 0.8), { eggs: 1, magic: false });
  assert.deepEqual(G.rollPrize(G.MODES[2], () => 0.2), { eggs: 1, magic: false });
  assert.deepEqual(G.rollPrize(G.MODES[3], () => 0.99), { eggs: 1, magic: false });
  assert.match(G.prizeText(G.MODES[0]), /50%/);
  const song = G.SONGS[0];
  const speeds = G.MODES.map((m) => G.stepsPerSecond(song, m));
  assert.ok(speeds.every((s, k) => k === 0 || s > speeds[k - 1]));
  for (const m of G.MODES) assert.ok(G.stepsPerSecond(song, m, 2) > G.stepsPerSecond(song, m, 0), m.id);
});

test("grand birdano: charts follow the mode (taps only on Canary, pairs from Cockatiel) and never repeat a lane", () => {
  const song = G.songById("birdy-froot");
  const easy = G.buildChart(song, G.MODES[0]);
  assert.equal(easy.laps, G.LAPS);
  assert.ok(easy.tiles.every((t) => t.len === 1 && t.lanes.length === 1));
  const hard = G.buildChart(song, G.MODES[2]);
  assert.ok(hard.tiles.some((t) => t.lanes.length === 2) && hard.tiles.some((t) => t.hold));
  const macaw = G.buildChart(song, G.MODES[3]);
  assert.ok(macaw.tiles.filter((t) => t.lanes.length === 2).length > hard.tiles.filter((t) => t.lanes.length === 2).length);
  for (const chart of [easy, hard, macaw]) {
    for (let i = 1; i < chart.tiles.length; i++) {
      const [a, b] = [chart.tiles[i - 1], chart.tiles[i]];
      assert.ok(b.row >= a.row + a.len, "tiles don't overlap");
      if (a.lanes.length === 1 && b.lanes.length === 1) assert.notEqual(a.lanes[0], b.lanes[0]);
      assert.equal(new Set(b.lanes).size, b.lanes.length);
    }
  }
  // the same song lays out the same way every time
  assert.deepEqual(G.buildChart(song, G.MODES[1]).tiles.map((t) => t.lanes), G.buildChart(song, G.MODES[1]).tiles.map((t) => t.lanes));
  // Birdly's green song: 2 laps
  assert.equal(G.buildChart(song, G.BIRDLY_MODE).laps, 2);
});

test("grand birdano: the green tile is never in the song's path (no tile in its lane 2 rows either side)", () => {
  for (const song of G.SONGS) for (const mode of G.MODES) {
    const chart = G.buildChart(song, mode);
    for (let k = 0; k < 10; k++) {
      const g = G.placeGreenTile(chart, seeded(k + 1));
      assert.ok(g, `${song.id} ${mode.id} has a spot`);
      assert.ok(chart.tiles.some((x) => x.row === g.row && !x.lanes.includes(g.lane)), "beside a tile");
      const near = chart.tiles.filter((x) => x.lanes.includes(g.lane) && x.row - 2 < g.row + 1 && x.row + x.len + 2 > g.row);
      assert.deepEqual(near, [], `${song.id} ${mode.id}: lane ${g.lane} row ${g.row} is clear`);
    }
  }
});

test("grand birdano: timing grades, combos and scores", () => {
  assert.equal(G.judge(0.1), "perfect");
  assert.equal(G.judge(-0.5), "great");
  assert.equal(G.judge(1.2), "good");
  assert.equal(G.comboMultiplier(0), 1);
  assert.equal(G.comboMultiplier(25), 1.2);
  assert.equal(G.comboMultiplier(1000), 3);
  assert.ok(G.tapScore("perfect", 50) > G.tapScore("perfect", 0));
  assert.equal(G.starsFor(5), 3);
  assert.deepEqual(G.MODES.map(G.modeTier), [1, 2, 3, 4]);
});

test("everything birdly: blocks slide, turn, stop at walls, and full rows clear", async () => {
  const B = await import("../BIRDSSEED/BirdlyBlocks.js");
  const board = B.emptyBoard();
  assert.deepEqual([...B.bag(() => 0.3)].sort(), [0, 1, 2, 3, 4, 5, 6]);
  let p = B.spawn(0); // the long one, lying flat
  assert.ok(B.fits(board, p));
  while (B.moved(board, p, -1, 0)) p = B.moved(board, p, -1, 0);
  assert.equal(Math.min(...B.cellsOf(p).map(([x]) => x)), 0, "stops at the left wall");
  const up = B.turned(board, p);
  assert.ok(up && new Set(B.cellsOf(up).map(([x]) => x)).size === 1, "turned upright");
  assert.equal(B.dropDistance(board, B.spawn(1)), B.ROWS - 2, "the square falls to the floor");
  // fill the bottom row but two cells, then drop the square into the gap
  const almost = B.emptyBoard();
  for (let x = 2; x < B.COLS; x++) { almost[B.ROWS - 1][x] = 2; almost[B.ROWS - 2][x] = 2; }
  let sq = { ...B.spawn(1), x: 0 };
  sq = { ...sq, y: sq.y + B.dropDistance(almost, sq) };
  const { board: after, cleared } = B.lock(almost, sq);
  assert.equal(cleared, 2);
  assert.ok(after.every((row) => row.every((c) => c === null)));
  assert.ok(B.fallSeconds(9) < B.fallSeconds(0));
});

test("grand birdano: a Cockatoo win unlocks that song as a music track (once, and only on Cockatoo)", async () => {
  const had = globalThis.localStorage;
  const mem = new Map();
  globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  try {
    const Pack = await import("../BIRDSSEED/Pack.js");
    const song = G.SONGS[2];
    assert.equal(Pack.recordBirdano(null, { won: true, mode: G.MODES[2], song }).newTrack, undefined, "Cockatiel doesn't count");
    assert.equal(Pack.recordBirdano(null, { won: false, mode: G.MODES[3], song }).newTrack, undefined, "a loss doesn't count");
    assert.equal(Pack.recordBirdano(null, { won: true, mode: G.MODES[3], song }).newTrack, song.id);
    assert.equal(Pack.recordBirdano(null, { won: true, mode: G.MODES[3], song }).newTrack, undefined, "only the first time");
    assert.deepEqual(Pack.record().macaw, [song.id]);
  } finally {
    if (had) globalThis.localStorage = had; else delete globalThis.localStorage;
  }
});

test("WILD BIRD TOUR: only with all 5 Birdy Froot skins, really owned (dev-mode birds don't count)", async () => {
  const D = await import("../BIRDSSEED/PackData.js");
  assert.equal(D.FROOT_IDS.length, 5);
  assert.equal(D.earnedWildBirdTour({ birds: D.FROOT_IDS.slice(0, 1) }), false); // (one isn't enough)
  assert.equal(D.earnedWildBirdTour({ birds: D.FROOT_IDS.slice(0, 4) }), false);
  assert.equal(D.earnedWildBirdTour({ birds: [...D.FROOT_IDS] }), true);
  assert.equal(D.earnedWildBirdTour({ birds: [...D.FROOT_IDS], cheated: [D.FROOT_IDS[2]] }), false);
  assert.equal(D.earnedWildBirdTour({}), false);
});

test("Birdriella: losing BIRDSSEED, DEBUT! 5 times in a row sets her off (a win starts the count again)", async () => {
  const store = {};
  globalThis.localStorage ??= { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const P = await import("../BIRDSSEED/Pack.js");
  const { DEBUT_LOSS_STREAK } = await import("../BIRDSSEED/PackData.js");
  assert.equal(DEBUT_LOSS_STREAK, 5);
  P.saveRecord({ debutLosses: 0 });
  for (let k = 1; k < 5; k++) assert.equal(P.recordDebut(false), false);
  assert.equal(P.recordDebut(true), false); // (a win: back to 0)
  for (let k = 1; k < 5; k++) assert.equal(P.recordDebut(false), false);
  assert.equal(P.recordDebut(false), true); // the 5th in a row
  assert.equal(P.record().debutLosses, 0); // (and the count starts again)
});

test("Fantastic Flock members: one per win, only after Birdcole + Super Heather", () => {
  assert.equal(P.nextFantasticSecret([]), null);
  assert.equal(P.nextFantasticSecret([P.BIRDCOLE]), null);
  const owned = [P.BIRDCOLE, P.SUPER_HEATHER];
  for (const id of P.FANTASTIC_FLOCK) {
    assert.equal(P.nextFantasticSecret(owned), id);
    assert.ok(C.secretById(id), id);
    owned.push(id);
  }
  assert.equal(P.nextFantasticSecret(owned), null);
});
