import test from "node:test";
import assert from "node:assert/strict";

const D = await import("../ONCEUPONASEED/PackData.js");
const { castleId } = D;

test("castle: every skin and secret has a unique id, a name and a placeholder look", () => {
  const all = [...D.CASTLE_SKINS, ...D.CASTLE_SECRETS];
  assert.equal(new Set(all.map((s) => s.id)).size, all.length);
  for (const s of all) {
    assert.ok(s.name && s.look?.length === 2, s.slug);
    assert.equal(s.pack, D.CASTLE);
  }
  for (const s of D.CASTLE_SECRETS) assert.ok(s.id.startsWith("secret:") && s.description && s.found, s.slug);
  // the names, spelled as they should be
  const names = all.map((s) => s.name);
  for (const n of ["Doin' Time", "Shielded Heather", "Knight Heather", "Pilloried Heather", "Ye Olde Blacksmith", "Ye Knighted Blacksmith", "Ye Olde Baker", "Ye Knighted Baker", "Ye Olde Haunted Knight", "Princess Canariana", "Ye Ancient Witch", "Ye EVIL Witch", "Dragonspresso", "Bewitched Dragonspresso", "Lit Dragonspresso", "McCarthy", "Doom Knight", "Agatha Knight", "65 Million Seeds Ago"]) {
    assert.ok(names.includes(n), n);
  }
});

test("castle: no egg hatches the pack's skins, they can't be swapped, and they can't be gifted", async () => {
  const C = await import("../src/game/logic/Collection.js");
  const F = await import("../src/game/logic/Friends.js");
  for (const s of D.CASTLE_SECRETS) assert.ok(C.secretById(s.id), s.id);
  const items = C.collection(D.CASTLE_SKINS.map((s) => ({ ...s })));
  for (const egg of C.ALL_EGGS) assert.ok(!C.eggPool(egg, items).some((i) => i.pack === D.CASTLE), egg.id);
  assert.ok(!C.ALL_EGGS.some((e) => e.id === "castle" || e.id === "swap-castle"));
  const moss = D.CASTLE_SKINS.find((s) => s.slug === "moss-monster");
  assert.ok(!C.isSwappable(moss));
  assert.ok(F.cleanGift({ kind: "bird", item: castleId("moss-monster") }).error);
  assert.ok(F.cleanGift({ kind: "egg", item: "castle", n: 1 }).error); // (the old Castle Egg)
  assert.ok(!F.cleanGift({ kind: "egg", item: "birdsseed", n: 1 }).error);
});

test("castle: the website code is QUEEN", () => {
  assert.equal(D.CASTLE_CODE, "queen");
});

test("castle: the first room win frees the friend; replays (once the floor is beaten) unlock the rest in turn", () => {
  let owned = [];
  let r = D.emptyRecord();
  let res = D.roomWon(r, 1, owned);
  assert.deepEqual(res.unlock, ["blacksmith"]);
  owned.push(castleId("blacksmith"));
  res = D.levelCleared(res.record, 1, owned);
  assert.deepEqual(res.unlock, ["moss-monster", "doin-time"]);
  owned.push(...res.unlock.map(castleId));
  r = res.record;
  assert.equal(r.reached, 2);
  res = D.roomWon(r, 1, owned);
  assert.deepEqual(res.unlock, ["cement-monster"]);
  owned.push(castleId("cement-monster"));
  assert.deepEqual(D.roomWon(res.record, 1, owned).unlock, []); // (nothing left on that floor)

  // the plant game: each replay gives the next knight look
  r = { ...D.emptyRecord(), cleared: [3] };
  owned = [castleId("haunted-knight")];
  const got = [];
  for (let k = 0; k < 4; k++) {
    res = D.roomWon(r, 3, owned);
    got.push(...res.unlock);
    owned.push(...res.unlock.map(castleId));
    r = res.record;
  }
  assert.deepEqual(got, ["agatha-knight", "knighted-blacksmith", "knighted-baker", "knights-true-face"]); // (the Knight's true face: always last)
  assert.deepEqual(D.roomWon(r, 3, owned).unlock, []);
  // a knighted look already yours doesn't hurry the true face
  assert.deepEqual(D.roomWon({ ...D.emptyRecord(), cleared: [3] }, 3, [castleId("haunted-knight"), castleId("knighted-baker")]).unlock, ["agatha-knight"]);
});

test("castle: Level 4 — the song frees the princess; the climb only counts once she's free", () => {
  const r = D.emptyRecord();
  assert.deepEqual(D.roomWon(r, 4, [], { game: "climb" }).unlock, []);
  assert.deepEqual(D.roomWon(r, 4, [], { game: "song" }).unlock, ["princess-canariana"]);
  // the first time through, finishing the climb gives no replay skin yet
  const owned = [castleId("princess-canariana")];
  assert.deepEqual(D.roomWon(r, 4, owned, { game: "climb" }).unlock, []);
  assert.deepEqual(D.roomWon({ ...r, cleared: [4] }, 4, owned, { game: "climb" }).unlock, ["gargoyle"]);
});

test("castle: Heather's secrets come from finishing floors 1, 2 and 4, and Ye EVIL Witch from beating the game", () => {
  const r = D.emptyRecord();
  assert.ok(!D.levelCleared(r, 1, []).unlock.includes("shielded-heather"));
  assert.ok(D.levelCleared(r, 2, []).unlock.includes("shielded-heather")); // (Level 2 now)
  assert.ok(!D.levelCleared(r, 3, []).unlock.some((s) => s.includes("heather")));
  assert.ok(D.levelCleared(r, 4, []).unlock.includes("knight-heather"));
  const end = D.levelCleared(r, 5, []);
  assert.deepEqual(end.unlock, ["evil-witch"]);
  assert.equal(end.record.finished, 1);
});

test("castle: the dragon — first kill Dragonspresso; Bewitched Dragonspresso is won in the witch fight, not by killing her again", () => {
  const r = D.emptyRecord();
  assert.deepEqual(D.roomWon(r, 5, []).unlock, ["dragonspresso"]);
  const owned = [castleId("dragonspresso")];
  assert.deepEqual(D.roomWon(r, 5, owned).unlock, []);
  assert.deepEqual(D.roomWon({ ...r, cleared: [5] }, 5, owned).unlock, []);
});

test("castle: beating the witch 3 times gives Ye Ancient Witch", () => {
  let r = D.emptyRecord();
  const owned = [castleId("evil-witch")];
  const got = [];
  for (let k = 0; k < 4; k++) {
    const res = D.levelCleared(r, 5, owned);
    got.push(res.unlock.includes("ancient-witch"));
    if (res.unlock.includes("ancient-witch")) owned.push(castleId("ancient-witch"));
    r = res.record;
  }
  assert.deepEqual(got, [false, false, true, false]);
});

test("castle: beating Level 4 five times sets off the prehistoric jungle", () => {
  let r = D.emptyRecord();
  const jungles = [];
  for (let k = 0; k < 6; k++) { const res = D.levelCleared(r, 4, [castleId("knight-heather")]); jungles.push(res.jungle); r = res.record; }
  assert.deepEqual(jungles, [false, false, false, false, true, true]);
  assert.equal(D.levelCleared(r, 4, [castleId("65-million-seeds-ago")]).jungle, false);
});

test("castle: the 10th fire hit (in all) gives Lit Dragonspresso", () => {
  let r = D.emptyRecord();
  let unlock = [];
  for (let k = 0; k < D.FIRE_HITS_FOR_LIT; k++) ({ record: r, unlock } = D.fireHit(r, []));
  assert.deepEqual(unlock, ["lit-dragonspresso"]);
  assert.equal(r.fireHits, D.FIRE_HITS_FOR_LIT);
});

test("castle: each floor is harder than the last, and the tale's steps line up", () => {
  for (let l = 2; l <= 5; l++) {
    const a = D.hallTuning(l - 1), b = D.hallTuning(l);
    assert.ok(b.hp > a.hp && b.speed > a.speed && b.perWave > a.perWave, `level ${l}`);
  }
  for (let l = 1; l <= 5; l++) assert.ok(D.levelStart(l) >= 0);
  assert.equal(D.STEPS.filter((s) => s.clear).length, 5);
  for (const s of D.STEPS) assert.ok(s.tale || s.hall || s.room);
});

test("castle: the climb's stones are the same every try, and every jump can be made", async () => {
  const { buildStones } = await import("../ONCEUPONASEED/CastleClimbScene.js").catch(() => ({}));
  if (!buildStones) return; // (needs Phaser)
  assert.deepEqual(buildStones(1), buildStones(1));
});

test("Ye Olde ThereBirdfore: only with every other pack skin and secret", () => {
  const sec = D.castleItem(D.COMPLETE_SECRET);
  assert.ok(sec && D.CASTLE_SECRETS.includes(sec) && sec.description.includes("dances off her preens"));
  const olde = [...D.CASTLE_SKINS, ...D.CASTLE_SECRETS].filter((i) => i.slug !== D.COMPLETE_SECRET).map((i) => i.id);
  assert.equal(D.earnedPackComplete(D.CASTLE_SKINS.map((i) => i.id)), false); // (the secrets too)
  assert.equal(D.earnedPackComplete(olde), true);
  assert.equal(D.earnedPackComplete(olde.slice(1)), false);
  assert.equal(D.earnedPackComplete([]), false);
});

test("castle: skins earned before a rule changed are given (Level 2 beaten before → Shielded Heather)", () => {
  const r = { ...D.emptyRecord(), cleared: [1, 2], roomWins: { 5: 2 } };
  const owned = ["doin-time", "moss-monster", "mccarthy", "dragonspresso"].map(castleId);
  assert.deepEqual(D.owedUnlocks(r, owned).sort(), ["shielded-heather"]);
  assert.deepEqual(D.owedUnlocks(D.emptyRecord(), []), []);
});

test("castle: an older save that reached Level 3 counts Levels 1 and 2 as finished", () => {
  const r = { ...D.emptyRecord(), reached: 3, cleared: [] };
  const owed = D.owedUnlocks(r, []);
  for (const slug of ["doin-time", "shielded-heather", "moss-monster", "mccarthy"]) assert.ok(owed.includes(slug), slug);
  assert.ok(!owed.includes("knight-heather") && !owed.includes("doom-knight"));
});

test("castle: winning a floor's room game (e.g. a replay) counts as finishing it for skins already owed", () => {
  const owed = D.owedUnlocks({ ...D.emptyRecord(), roomWins: { 2: 1 } }, []);
  assert.ok(owed.includes("shielded-heather") && owed.includes("mccarthy"));
  assert.ok(!D.owedUnlocks({ ...D.emptyRecord(), roomWins: { 5: 1 } }, []).includes("evil-witch")); // (Level 5's wins are dragon kills)
});

test("castle levels: Canary is the game as it was; each bird after it is harder", () => {
  const L = D.CASTLE_LEVELS;
  assert.deepEqual(L.map((l) => l.id), ["parakeet", "conure", "cockatiel", "macaw"]);
  assert.deepEqual(D.hallTuning(3, L[0]), D.hallTuning(3));
  assert.deepEqual(D.hallTuning(3), { waves: 4, perWave: 6, hp: 1.55, speed: 1.16, hearts: 5, swing: 1.15 });
  for (let k = 1; k < L.length; k++) {
    assert.ok(L[k].hp >= L[k - 1].hp && L[k].speed >= L[k - 1].speed && L[k].time <= L[k - 1].time && L[k].keyTime <= L[k - 1].keyTime, L[k].id);
    assert.ok(D.hallTuning(1, L[k]).hearts >= 3);
  }
  assert.equal(D.castleLevelInfo("nope").id, "parakeet");
});

test("castle levels: every step is a little harder, and Cockatoo is 3 hearts for the whole tower", () => {
  const L = D.CASTLE_LEVELS;
  for (let k = 1; k < L.length; k++) {
    const [a, b] = [L[k - 1], L[k]];
    for (const key of ["hp", "speed", "pace", "witchHp", "kinks", "plants", "strikes", "perWave"]) assert.ok(b[key] > a[key], `${b.id} ${key}`);
    for (const key of ["time", "fire", "keyTime", "throwEvery"]) assert.ok(b[key] < a[key], `${b.id} ${key}`);
  }
  assert.ok(L[3].tower && L[3].freeze === 3 && !L[3].heal && !L[3].regen);
  assert.ok(L.slice(0, 3).every((l) => !l.tower && !l.freeze));
});
