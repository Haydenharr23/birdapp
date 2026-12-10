// The secret birds' triggers and mini-game rules (pure logic only).
import test from "node:test";
import assert from "node:assert/strict";
import * as BT from "../src/game/logic/Battle.js";
import * as GS from "../src/game/logic/GameState.js";
import { BERRY_TYPE, FIXED_TYPE, createRandomBoard } from "../src/game/logic/Board.js";
import * as RT from "../src/game/logic/Retreat.js";
import * as BI from "../src/game/logic/Birditaire.js";
import * as FL from "../src/game/logic/Flocking.js";
import * as BN from "../src/game/logic/Birdination.js";
import * as CF from "../src/game/logic/ColorFlock.js";
import * as HT from "../src/game/logic/HouseTour.js";
import * as SR from "../src/game/logic/SeedRush.js";
import { BARN_ITEMS, BIRD_EGGS, EGGS, collection, eggPool } from "../src/game/logic/Collection.js";

function seeded(seed) {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

// ---------- SCP: H1128 battle ----------

test("battle: types beat each other in a cycle, and rarer birds hit harder and last longer", () => {
  assert.ok(BT.effectiveness("water", "fire") > 1);
  assert.ok(BT.effectiveness("fire", "water") < 1);
  const common = BT.makeFighter({ name: "a", type: "air", tier: "common" });
  const secret = BT.makeFighter({ name: "b", type: "air", tier: "secret" });
  assert.ok(secret.maxHp > common.maxHp && secret.power > common.power);
});

test("battle: a bird's type comes from which bird it is", () => {
  const want = { Maysilee: "earth", TreeTrunks: "earth", Pearl: "air", Wednesday: "air", Butterfly: "air", Heather: "fire", Espresso: "fire", Canariana: "fire", Herbie: "water", Puffin: "water" };
  for (const [bird, type] of Object.entries(want)) assert.equal(BT.typeOfBird(bird), type, bird);
  assert.equal(BT.typeOfBird("Birdmantha"), null);
  const secret = (bird) => BT.typeOfItem({ tier: "secret", bird });
  assert.deepEqual(["Birdrielle", "Lorikeet", "Birdmantha", "Feather", "Egg"].map(secret), ["fire", "air", "earth", "fire", "water"]);
  assert.equal(secret("Maysilee"), "earth"); // (a pet bird's secret: its bird's type)
  assert.ok(BT.TYPES.includes(secret("Somebird")) && secret("Somebird") === secret("Somebird")); // a future secret: random, but always the same
  assert.equal(BT.typeOfItem({ tier: "common" }), null);
});

test("battle: the team pool takes uncommon, rare, legendary and secret pet birds, strongest first", () => {
  const items = [
    { id: "robin", tier: "common" },
    { id: "u", tier: "uncommon", bird: "Herbie" },
    { id: "r", tier: "rare", bird: "Pearl" },
    { id: "l", tier: "legendary", bird: "Maysilee" },
    { id: "s", tier: "secret", bird: "Heather" },
    { id: "egg", tier: "secret", bird: "Egg" }, // (every secret can battle)
    { id: "x", tier: "legendary", bird: "Puffin" }, // (not owned)
  ];
  assert.deepEqual(BT.battlePool(items, ["robin", "u", "r", "l", "s", "egg"]).map((i) => i.id), ["s", "egg", "l", "r", "u"]);
});

test("battle: a team of secrets beats Hateful Heather by attacking", () => {
  const team = BT.TYPES.slice(0, 3).map((type, i) => BT.makeFighter({ name: `s${i}`, type, tier: "secret" }));
  const st = BT.createBattle(team, seeded(4));
  for (let k = 0; k < 200 && st.status === "playing"; k++) BT.playTurn(st, "attack");
  assert.equal(st.status, "won");
});

// ---------- Baldnary: Nesting's strawberry ----------

/** A 5×5 board of X with a strawberry at (2, 2); a 1×1 X combo in the tray. */
function berryState() {
  let n = 0;
  const cells = Array.from({ length: 5 }, (_, y) => Array.from({ length: 5 }, (_, x) => ({ id: `p${n++}`, type: x === 2 && y === 2 ? BERRY_TYPE : "X" })));
  const board = { size: 5, cells };
  const st = GS.createGameState(board, [{ id: "c0", cells: [{ dx: 0, dy: 0, type: "O" }] }], seeded(2));
  st.difficulty = { ...st.difficulty, target: 1e9 };
  return st;
}

const oCombo = (st) => { st.combos[0] = { id: st.combos[0].id, cells: [{ dx: 0, dy: 0, type: "O" }] }; return st.combos[0].id; };

test("strawberry: one combo uses it up; from the third combo on a strawberry Canariana may come (else seeds)", () => {
  const st = berryState();
  st.berryDrops = [];
  const berryAt = (x, y) => { st.board.cells.flat().forEach((p) => { if (p.type === BERRY_TYPE) p.type = "X"; }); st.board.cells[y][x].type = BERRY_TYPE; };
  for (let k = 1; k <= 2; k++) {
    berryAt(2, 2);
    const res = GS.placeCombo(st, oCombo(st), 2, 2); // an O combo on the strawberry: it matches anything
    assert.ok(res && res.onBerry && !res.berryEaten);
    assert.equal(res.berryUses, k);
    assert.ok(!st.board.cells.flat().some((p) => p.type === BERRY_TYPE)); // used up
  }
  // a combo somewhere else in between doesn't reset the count
  st.combos[0] = { id: st.combos[0].id, cells: [{ dx: 0, dy: 0, type: st.board.cells[0][0].type }] };
  assert.ok(GS.placeCombo(st, st.combos[0].id, 0, 0));
  // from the third on she only sometimes comes: otherwise she leaves seeds (bonus points)
  st.random = () => 0.99;
  berryAt(2, 2);
  const before = st.score;
  let res = GS.placeCombo(st, oCombo(st), 2, 2);
  assert.ok(res.onBerry && !res.berryEaten && res.seeds === GS.SEED_BONUS);
  assert.equal(st.score, before + res.points + GS.SEED_BONUS);
  st.random = () => 0;
  berryAt(2, 2);
  res = GS.placeCombo(st, oCombo(st), 2, 2);
  assert.ok(res.onBerry && res.berryEaten && !res.seeds);
  assert.ok(!st.board.cells.flat().some((p) => p.type === BERRY_TYPE));
});

test("strawberry: a combo somewhere else leaves it alone", () => {
  const st = berryState();
  st.berryDrops = [];
  st.combos[0] = { id: "c0", cells: [{ dx: 0, dy: 0, type: "X" }] };
  const res = GS.placeCombo(st, "c0", 0, 0);
  assert.ok(res && !res.onBerry && !res.berryEaten);
  assert.ok(st.board.cells.flat().some((p) => p.type === BERRY_TYPE));
});

test("strawberry: once you have Baldnary, strawberries clear when used and never call Canariana", () => {
  const st = berryState();
  st.berryTrigger = false;
  st.board.cells.flat().forEach((p) => { if (p.type === BERRY_TYPE && p !== st.board.cells[2][2]) p.type = "X"; });
  const res = GS.placeCombo(st, oCombo(st), 2, 2);
  assert.ok(res.onBerry && !res.berryEaten);
  assert.equal(res.berryUses, 0);
  assert.ok(res.removed.length === 1); // the strawberry itself was cleared
  assert.equal(FIXED_TYPE, BERRY_TYPE); // the strawberry is the board's unmovable wildcard now
});

// ---------- Maysisourus: Retreat's dinosaur statues ----------

test("dino statues: only when asked for, harmless, and 3 bumps in a row stop the run", () => {
  assert.equal(RT.createRun().dinos, false);
  const st = RT.createRun({ dinos: true, level: "hard" });
  const feathers = st.feathers;
  for (let k = 1; k <= 3; k++) {
    st.obstacles = [{ id: k, ...RT.OBSTACLES.dino, x: RT.TUNING.birdX - 10 }];
    st.nextSpawn = 1e9;
    const ev = RT.step(st, 1 / 60);
    assert.ok(ev.dino);
    assert.equal(ev.dinoTrio, k === 3);
  }
  assert.equal(st.feathers, feathers);
  assert.equal(st.status, "dino");
});

test("dino statues: one that goes by untouched breaks the streak", () => {
  const st = RT.createRun({ dinos: true });
  st.obstacles = [{ id: 1, ...RT.OBSTACLES.dino, x: RT.TUNING.birdX - 10 }];
  st.nextSpawn = 1e9;
  RT.step(st, 1 / 60);
  assert.equal(st.dinoStreak, 1);
  st.obstacles = [{ id: 2, ...RT.OBSTACLES.dino, x: -40 }];
  RT.step(st, 1 / 60);
  assert.equal(st.dinoStreak, 0);
});

// ---------- JokerFly: Birditaire's joker ----------

test("joker: only in the deck when asked for, and placing it ends the game as 'joker'", () => {
  const plain = BI.createGame({ random: seeded(1) });
  const all = (s) => [...s.stock, ...s.tableau.flat()];
  assert.equal(all(plain).length, 52);
  const st = BI.createGame({ random: seeded(1), joker: true });
  assert.equal(all(st).length, 53);
  // put the joker on the waste and play it to a tableau pile
  st.stock = st.stock.filter((c) => !c.joker);
  st.tableau.forEach((p) => { const i = p.findIndex((c) => c.joker); if (i >= 0) p.splice(i, 1, { id: "x", suit: "orange", rank: 5, faceUp: p[i].faceUp }); });
  st.waste.push({ ...BI.JOKER, faceUp: true });
  assert.ok(BI.moveToTableau(st, { type: "waste" }, 0));
  assert.equal(st.status, "joker");
});

test("joker: can also go on any foundation", () => {
  const st = BI.createGame({ random: seeded(3) });
  st.waste.push({ ...BI.JOKER, faceUp: true });
  assert.ok(BI.moveToFoundation(st, { type: "waste" }, 2));
  assert.equal(st.status, "joker");
});

// ---------- Lovin: Flocking's lonely flock ----------

test("flocking idle: sitting out costs hearts, and never tapping all game is 'lonely'", () => {
  const st = FL.createGame({ random: seeded(5) });
  st.phase = "guess";
  let out;
  for (let k = 0; k < FL.LIVES; k++) out = FL.idleOut(st);
  assert.ok(out.lost && out.lonely);
});

test("flocking idle: if you tapped even once, losing isn't lonely", () => {
  const st = FL.createGame({ random: seeded(5) });
  st.phase = "guess";
  const empty = [...Array(st.size * st.size).keys()].find((cell) => { const id = FL.bushAt(st, cell); return id >= 0 && !st.birdBushes.has(id); });
  FL.guess(st, empty);
  let out;
  while (st.status === "playing") out = FL.idleOut(st);
  assert.ok(out.lost && !out.lonely);
});

// ---------- Pearl: the axe and the barn ----------

test("axe: 'Pearl' is right, anything else just moves on without costing a heart", () => {
  const st = BN.createGame({ random: seeded(7) });
  const q = BN.askAxe(st);
  assert.ok(q.choices.includes("axe") && q.choices.length === 4);
  assert.equal(BN.birdIn(st, "axe").name, "Pearl");
  assert.equal(new Set(q.choices.map((id) => BN.birdIn(st, id).name)).size, 4);
  const lives = st.lives, round = st.round;
  assert.equal(BN.answerAxe(st, q.choices.find((c) => c !== "axe")), false);
  assert.equal(st.lives, lives);
  assert.equal(st.round, round);
  BN.askAxe(st);
  assert.equal(BN.answerAxe(st, "axe"), true);
});

test("barn game: barn birds only, faster light, won at 10 right answers", () => {
  const order = [...BN.BARN_BIRDS.map((b) => b.id), BN.BARN_BIRDS[0].id];
  const st = BN.createGame({ random: seeded(8), order, pool: BN.BARN_BIRDS, spotTime: BN.BARN_SPOT_TIME, rounds: 12, toWin: BN.BARN_TO_WIN });
  assert.equal(st.spotTime, BN.BARN_SPOT_TIME);
  const barnIds = new Set(BN.BARN_BIRDS.map((b) => b.id));
  let res;
  for (let k = 0; k < BN.BARN_TO_WIN; k++) {
    assert.ok(st.question.choices.every((id) => barnIds.has(id)));
    res = BN.answer(st, st.question.id, 1);
    if (!res.won) BN.nextQuestion(st);
  }
  assert.ok(res.won);
});

test("barn birds: rare, egg-only, and they hatch from Pearl's egg alone", () => {
  const items = collection([]);
  assert.ok(BARN_ITEMS.every((i) => i.tier === "rare" && i.bird === "Pearl" && i.eggOnly));
  const pearlEgg = BIRD_EGGS.find((e) => e.bird === "Pearl");
  const heatherEgg = BIRD_EGGS.find((e) => e.bird === "Heather");
  assert.equal(eggPool(pearlEgg, items).filter((i) => i.barn).length, BN.BARN_BIRDS.length);
  assert.equal(eggPool(heatherEgg, items).filter((i) => i.barn).length, 0);
  for (const egg of EGGS) assert.equal(eggPool(egg, items).filter((i) => i.barn).length, 0);
});

// ---------- ElectTrunks / Birdmantha: Color Flock weather ----------

test("color flock: a bolt never takes the last safe tiles, and a hit under the bird drops it", () => {
  const st = CF.createGame({ random: seeded(9), level: "hardcore" });
  for (let k = 0; k < 200; k++) {
    const t = CF.pickBolt(st);
    if (!t) break;
    const safeBefore = st.tiles.flat().filter((x) => x.present && x.color === st.target).length;
    if (st.tiles[t.r][t.c].color === st.target) assert.ok(safeBefore > 2);
    const here = CF.tileUnder(st);
    const fell = CF.strikeTile(st, t.r, t.c);
    assert.equal(fell, here.r === t.r && here.c === t.c);
    if (fell) break;
  }
});

test("color flock: a storm patch covers the bird it gathers over", () => {
  const st = CF.createGame({ random: seeded(10) });
  const here = CF.tileUnder(st);
  const r = Math.max(0, Math.min(CF.GRID - CF.STORM_SIZE, here.r - 1));
  const c = Math.max(0, Math.min(CF.GRID - CF.STORM_SIZE, here.c - 1));
  assert.ok(CF.inStorm(st, r, c));
});

// ---------- MiEspresso / Lori: House Tour options ----------

test("house tour: one look per room each turn, and a shorter win", () => {
  const st = HT.createGame({ random: seeded(11), roundsToWin: 5, oneZoomPerRoom: true, zoomTime: 2 });
  assert.equal(st.roundsToWin, 5);
  st.phase = "hunt";
  HT.zoomInto(st, 0);
  assert.ok(HT.alreadySearched(st, 0));
  assert.ok(!HT.alreadySearched(st, 1));
});

// ---------- Big Mama: Seed Rush orbs ----------

test("seed rush: orbs only show up when asked for", () => {
  const off = SR.createGame({ random: seeded(12) });
  assert.ok(!SR.allTiles(off).some((t) => t.kind === SR.ORB));
  assert.ok(SR.ORB_CHANCE >= 0.03 && SR.ORB_CHANCE < 0.1);
  const on = SR.createGame({ random: seeded(12), orbs: true });
  assert.equal(SR.allTiles(on).filter((t) => t.kind === SR.ORB).length, 1); // one from the start
});

test("birdination: one pet look a game (rarer tiers less often); the answers are pet birds, not looks", async () => {
  const { pickPetRounds, createGame, nextQuestion } = await import("../src/game/logic/Birdination.js");
  const pets = [];
  for (const tier of ["uncommon", "rare", "legendary"]) for (let i = 0; i < 20; i++) pets.push({ id: `${tier}-${i}`, tier });
  let s = 1; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const tally = { uncommon: 0, rare: 0, legendary: 0 }; let petRounds = 0;
  for (let g = 0; g < 2000; g++) {
    const ids = pickPetRounds(rnd, pets);
    assert.equal(ids.length, 1);
    petRounds += ids.length;
    for (const id of ids) tally[id.split("-")[0]]++;
  }
  assert.ok(tally.uncommon > tally.rare && tally.rare > tally.legendary && tally.legendary > 0);
  assert.deepEqual(pickPetRounds(rnd, []), []);
  // every look is named just by its bird; the wrong answers are other pet birds, one each
  const pet = (id, bird) => ({ id, name: bird, bird, pet: true, focal: { x: 1, y: 1, r: 1 } });
  const looks = [pet("pet-e0", "Espresso"), pet("pet-e1", "Espresso"), pet("pet-h0", "Heather"), pet("pet-h1", "Heather"), pet("pet-p", "Puffin"), pet("pet-m", "Maysilee")];
  const st = createGame({ random: rnd, order: ["pet-e0"], extra: looks, rounds: 1 });
  const q = st.question ?? nextQuestion(st);
  const names = q.choices.map((id) => looks.find((l) => l.id === id).name);
  assert.equal(new Set(names).size, 4); // no bird twice
  assert.ok(q.choices.includes("pet-e0") && !q.choices.includes("pet-e1"));
});

test("strawberry: 3 or 4 a game: 1 on the board, the rest fall from the top within the first 5 combos", () => {
  const totals = new Set();
  for (let g = 0; g < 100; g++) {
    const board = createRandomBoard(5, seeded(g + 1));
    assert.equal(board.cells.flat().filter((p) => p.type === BERRY_TYPE).length, 1);
    const st = GS.createGameState(board, [{ id: "c0", cells: [{ dx: 0, dy: 0, type: "X" }] }], seeded((g + 7) * 2654435761));
    st.difficulty = { ...st.difficulty, target: 1e9 };
    st.berryTrigger = false;
    let total = 1;
    for (let k = 1; k <= 12; k++) {
      const spot = st.board.cells.flat().findIndex((p) => p.type !== BERRY_TYPE); // (never on a strawberry: count every one that falls)
      st.combos[0] = { id: st.combos[0].id, cells: [{ dx: 0, dy: 0, type: st.board.cells[Math.floor(spot / 5)][spot % 5].type }] };
      const res = GS.placeCombo(st, st.combos[0].id, spot % 5, Math.floor(spot / 5));
      const fell = res.spawned.filter((x) => x.piece.type === BERRY_TYPE);
      fell.forEach((x) => assert.ok(x.startY < 0)); // dropped in from above the board
      if (k > 5) assert.equal(fell.length, 0);
      total += fell.length;
    }
    assert.ok(total === 3 || total === 4, `game ${g}: ${total}`);
    totals.add(total);
  }
  assert.deepEqual([...totals].sort(), [3, 4]);
});


test("dino statues: once the Maysisourus is yours (dinoTrigger off), 3 bumps don't stop the run", () => {
  const st = RT.createRun({ dinos: true, level: "hard" });
  st.dinoTrigger = false;
  for (let k = 1; k <= 4; k++) {
    st.obstacles = [{ id: k, ...RT.OBSTACLES.dino, x: RT.TUNING.birdX - 10 }];
    st.nextSpawn = 1e9;
    const ev = RT.step(st, 1 / 60);
    assert.ok(ev.dino);
    assert.ok(!ev.dinoTrio);
  }
  assert.equal(st.status, "running");
});
