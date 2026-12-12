// Tiers, eggs and secret birds.
import test from "node:test";
import assert from "node:assert/strict";

// A tiny in-memory localStorage for the settings-backed bits
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };

const C = await import("../src/game/logic/Collection.js");
const W = await import("../src/game/logic/Wallet.js");
const await_birdination = await import("../src/game/logic/Birdination.js");
const { BIRDS } = await_birdination;

const pets = [
  { id: "pet:herbie:default:uncommon", tier: "uncommon", bird: "Herbie", name: "Herbie" },
  { id: "pet:maysilee:default:rare", tier: "rare", bird: "Maysilee", name: "Maysilee" },
  { id: "pet:canariana:golden:legendary", tier: "legendary", bird: "Canariana", name: "Canariana (Golden)" },
];
function seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

test("collection: drawn birds keep their tier (common unless marked uncommon), morphs are common, pets keep theirs, secrets are their own tier", () => {
  const items = C.collection(pets);
  const { VARIANTS } = await_birdination;
  const drawnCommon = BIRDS.filter((b) => !b.tier).length;
  const cartoon = VARIANTS.filter((v) => v.tier === "legendary");
  assert.equal(cartoon.length, 10); // (the Cartoon pet birds are legendary)
  assert.equal(items.filter((i) => i.tier === "common").length, drawnCommon + VARIANTS.length - cartoon.length);
  assert.equal(items.find((i) => i.id === "lorikeet").tier, "legendary");
  for (const v of cartoon) assert.equal(items.find((i) => i.id === v.id).tier, "legendary", v.id);
  for (const id of ["kiwi", "lyrebird", "nightjar", "shoebill", "heron", "potoo", "hoatzin", "gibber", "cassowary"]) assert.equal(items.find((i) => i.id === id).tier, "uncommon", id);
  assert.ok(!items.some((i) => i.id === "pheasant") && items.find((i) => i.id === "barn:pheasant").tier === "rare");
  assert.ok(items.find((i) => i.id === "barn:buttonquail").eggOnly);
  assert.equal(items.find((i) => i.bird === "Maysilee").tier, "rare");
  assert.equal(items.filter((i) => i.tier === "secret").length, C.SECRETS.length);
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
});

test("collection: pricier eggs cost more and favour rare and legendary birds", () => {
  const [a, b, c] = C.EGGS;
  assert.ok(a.cost < b.cost && b.cost < c.cost);
  for (const egg of C.EGGS) assert.equal(Math.round(Object.values(egg.odds).reduce((s, p) => s + p, 0)), 100);
  assert.ok(a.odds.legendary < b.odds.legendary && b.odds.legendary < c.odds.legendary);
  assert.ok(a.odds.rare < b.odds.rare && b.odds.rare < c.odds.rare);
});

test("collection: tiers with no birds are skipped and their share spread out", () => {
  const onlyDrawn = C.eggOdds(C.EGGS[1], C.collection([])); // (no pets: just drawn commons, uncommons and legendaries; barn birds are egg-only)
  assert.deepEqual(Object.keys(onlyDrawn), ["common", "uncommon", "legendary"]);
  const o = C.EGGS[1].odds;
  assert.ok(Math.abs(onlyDrawn.common - o.common / (o.common + o.uncommon + o.legendary)) < 1e-9);
  const all = C.eggOdds(C.EGGS[1], C.collection(pets));
  assert.ok(Math.abs(Object.values(all).reduce((s, p) => s + p, 0) - 1) < 1e-9);
});

test("collection: eggs never hatch a secret, and the rainbow egg finds far more legendaries", () => {
  const items = C.collection(pets);
  const tally = (egg) => {
    const rnd = seeded(11), out = {};
    for (let k = 0; k < 4000; k++) { const it = C.rollEgg(egg, items, rnd); out[it.tier] = (out[it.tier] || 0) + 1; }
    return out;
  };
  const speckled = tally(C.EGGS[0]), rainbow = tally(C.EGGS[2]);
  assert.equal(speckled.secret ?? 0, 0);
  assert.equal(rainbow.secret ?? 0, 0);
  assert.ok((rainbow.legendary ?? 0) > (speckled.legendary ?? 0) * 5);
});

test("collection: hatching an egg type charges its price, and only every 3rd copy refunds REPEAT_REFUND", () => {
  const items = C.collection(pets);
  const egg = C.EGGS[1];
  let w = { ...W.emptyWallet(), points: egg.cost * 50 };
  const rnd = seeded(3);
  let sawRepeat = false;
  for (let k = 0; k < 40; k++) {
    const r = W.hatchEgg(w, rnd, egg, items);
    assert.equal(r.wallet.points, w.points - egg.cost + (r.count % 3 === 0 ? W.REPEAT_REFUND : 0));
    assert.ok(!r.id.startsWith("secret:"));
    sawRepeat ||= r.repeat;
    w = r.wallet;
  }
  assert.ok(sawRepeat);
  assert.equal(W.hatchEgg({ ...W.emptyWallet(), points: egg.cost - 1 }, rnd, egg, items), null);
});

test("collection: granting a secret only counts once", () => {
  let { wallet, isNew } = C.grant(W.emptyWallet(), "secret:sabrina-espresso");
  assert.ok(isNew);
  ({ wallet, isNew } = C.grant(wallet, "secret:sabrina-espresso"));
  assert.ok(!isNew);
  assert.equal(wallet.birds.length, 1);
});

test("collection: every bird's game has a duo (won on its hardest level) and a 3-in-a-row Heather secret", () => {
  for (const [game, bird] of Object.entries(C.STREAK_BIRDS)) {
    assert.ok(C.secretById(`secret:hard-${game}`).name.startsWith(`${bird} and `), game);
    assert.equal(C.secretById(`secret:streak-${game}`).name, `Heather and ${bird}`);
    assert.ok(C.HARD_TIER[game] >= 3);
  }
  assert.equal(C.secretById("secret:hard-nest").name, "Canariana and Canariana"); // her game's duo
  for (const id of ["secret:sabrina-espresso", "secret:hateful-heather", "secret:heather-1"]) assert.ok(C.secretById(id));
});

// ---------- the secret tracker ----------
globalThis.document = { hidden: false, addEventListener() {}, createElement: () => ({ style: {}, remove() {} }), body: { appendChild() {} } };
globalThis.requestAnimationFrame = (f) => f();
const S = await import("../src/game/ui/Secrets.js");
const { getWallet, saveWallet } = await import("../src/game/ui/Points.js");
const owned = (id) => getWallet().birds.includes(id);
const scene = (key, extra = {}) => ({ scene: { key }, ...extra });

const heatherAnds = () => getWallet().birds.filter((id) => id.startsWith("secret:streak-"));
test("secrets: 3 wins in a row of a starring game unlock a Heather and …; a loss resets the run", () => {
  saveWallet(W.emptyWallet());
  const sr = scene("SeedRushScene", { levelNo: 1 });
  S.recordWin(sr, 1); S.recordWin(sr, 1);
  S.recordLoss(sr);
  S.recordWin(sr, 1); S.recordWin(sr, 1);
  assert.equal(heatherAnds().length, 0);
  S.recordWin(sr, 1);
  assert.deepEqual(heatherAnds(), ["secret:streak-seedrush"]); // Seed Rush is Herbie's: Heather and Herbie
  const fl = scene("FlockingScene", { level: "easy" });
  for (let k = 0; k < 3; k++) S.recordWin(fl, 2);
  assert.ok(owned("secret:streak-flocking")); // Flocking is Puffin's: Heather and Puffin
  for (let k = 0; k < 3; k++) S.recordWin(scene("BirddokuScene"), 2);
  assert.equal(heatherAnds().length, 2); // Birddoku is every bird's: none
});

test("secrets: pools go by the first bird in the name, never hold easter-egg secrets, and give ones you don't have", () => {
  assert.deepEqual(C.secretPool("secret:hard-retreat"), ["secret:hard-retreat"]); // (Maysisourus has its own mini-game)
  assert.deepEqual(C.secretPool("secret:hard-seedrush").sort(), ["secret:hard-seedrush", "secret:herbie-duo-2"]);
  const heathers = C.secretPool("secret:streak-nest");
  assert.ok(heathers.every((id) => id.startsWith("secret:streak-")));
  assert.ok(!heathers.includes("secret:hateful-heather") && !heathers.includes("secret:heather-1"));
  assert.deepEqual(C.secretPool("secret:sabrina-espresso"), ["secret:sabrina-espresso"]);
  for (const id of ["secret:herbie-2", "secret:la-bruja", "secret:canariana-1", "secret:maysilee-3", "secret:pearl-1"]) assert.deepEqual(C.secretPool(id), [id]);
  assert.equal(C.pickSecret("secret:hard-seedrush", ["secret:hard-seedrush"]), "secret:herbie-duo-2");
  assert.equal(C.pickSecret("secret:hard-seedrush", ["secret:hard-seedrush", "secret:herbie-duo-2"]), null);
  const seen = new Set();
  for (let k = 0; k < 40; k++) seen.add(C.pickSecret("secret:hard-seedrush", []));
  assert.equal(seen.size, 2); // shuffled between the two
});

test("secrets: losing 5 games in a row sets off Hateful Heather's battle (not the secret itself); a win in between resets it", () => {
  saveWallet(W.emptyWallet());
  const any = scene("BirddokuScene");
  for (let k = 0; k < 4; k++) assert.equal(S.recordLoss(any), false);
  S.recordWin(scene("BirddokuScene"), 1);
  for (let k = 0; k < 4; k++) assert.equal(S.recordLoss(any), false);
  assert.equal(S.recordLoss(any), true); // → the battle
  assert.ok(!owned("secret:heather-1")); // (won only by beating her)
  assert.equal(S.recordLoss(any), false); // the count starts over
  assert.equal(S.recordLoss(scene("BirddokuScene", { secretGame: "heather" })), false); // losing a mini-game doesn't count
});

test("secrets: every 3 Cockatiel-or-harder wins of a game (in total) give another of its bird's duos", () => {
  saveWallet(W.emptyWallet());
  const hard = scene("SeedRushScene", { levelNo: 3 });
  const herbies = () => ["secret:hard-seedrush", "secret:herbie-duo-2"].filter(owned).length;
  S.recordWin(hard, 3);
  S.recordLoss(hard); // a loss in between doesn't reset the count
  S.recordWin(scene("SeedRushScene", { levelNo: 1 }), 1); // below Cockatiel: doesn't count
  S.recordWin(hard, 3);
  assert.equal(herbies(), 0);
  S.recordWin(hard, 3);
  assert.equal(herbies(), 1); // Herbie and Puffin or Herbie and Maysilee
  S.recordWin(hard, 3); S.recordWin(hard, 3);
  assert.equal(herbies(), 1);
  S.recordWin(hard, 3);
  assert.equal(herbies(), 2); // the other one
  for (let k = 0; k < 2; k++) S.recordWin(scene("RetreatScene", { level: "hard" }), 3);
  assert.ok(!owned("secret:hard-retreat"));
  S.recordWin(scene("RetreatScene", { level: "hard" }), 3);
  assert.ok(owned("secret:hard-retreat")); // Maysilee and Herbie
  for (let k = 0; k < 3; k++) S.recordWin(scene("BubbleBirdPopScene", { levelNo: 3 }), 3);
  assert.ok(owned("secret:hard-bubble")); // Wednesday and Maysilee (La Bruja is still the witch duel's)
  assert.ok(!owned("secret:la-bruja"));
});

test("secrets: easter-egg secrets unlock once", () => {
  saveWallet(W.emptyWallet());
  assert.ok(S.unlockSecret("secret:sabrina-espresso"));
  assert.ok(!S.unlockSecret("secret:sabrina-espresso"));
  assert.ok(!S.unlockSecret("secret:nope"));
});

test("secrets: no hints anywhere, and only secrets with a picture are in the collection", () => {
  assert.ok(C.SECRETS.every((s) => !("hint" in s))); // (descriptions only show once you own a secret)
  const withArt = new Set(["secret:sabrina-espresso", "secret:heather-1"]);
  const secrets = C.collection(pets, (id) => withArt.has(id)).filter((i) => i.tier === "secret");
  assert.deepEqual(secrets.map((s) => s.id).sort(), [...withArt].sort());
});

test("pieces: each star bird's game is that bird only, Round Up is Heather only, and the any-games take every pet bird", async () => {
  const P = await import("../src/game/ui/Pieces.js");
  const as = (bird, tier = "uncommon") => P.gamesFor({ id: `pet:${bird}`, tier, bird, url: "x.png" }).sort();
  assert.deepEqual(as("Maysilee"), ["birddoku", "flocking", "preening", "retreat"]);
  assert.deepEqual(as("Espresso"), ["birddoku", "flocking", "housetour", "preening"]);
  assert.deepEqual(as("Heather"), ["birddoku", "birdination", "birditaire", "bubble", "colorflock", "flocking", "housetour", "nest", "preening", "roundup", "seedrush"]); // (Heather launches in Bubble Bird Pop, and sits at the bottom of the others)
  assert.deepEqual(as("TreeTrunks"), ["birddoku", "colorflock", "flocking", "preening"]);
  assert.deepEqual(as("Wednesday"), ["birddoku", "bubble", "flocking", "preening"]); // (as the watcher)
  assert.deepEqual(as("Pearl"), ["birddoku", "birdination", "flocking", "preening"]); // (beside Heather)
  assert.deepEqual(as("Butterfly"), ["birddoku", "birditaire", "flocking", "preening"]);
  assert.deepEqual(as("Puffin"), ["birddoku", "flocking", "preening"]); // (flying in, in Flocking)
  // unlocked secrets: a choice in their bird's games, never on the any-games' boards
  assert.deepEqual(as("Herbie", "secret"), ["seedrush"]);
  assert.deepEqual(as("Maysilee", "secret"), ["retreat"]);
  assert.deepEqual(P.gamesFor({ id: "secret:egg", tier: "secret", bird: "Egg", url: "x.png" }), []); // (not a pet bird's)
  assert.deepEqual(P.gamesFor({ id: "robin", tier: "common", url: "x.png" }), []); // drawn birds are never pieces
  assert.ok(P.isAnyGame("birddoku") && !P.isAnyGame("retreat"));
  // every DLC pack works like the first: play as its birds in any game; they watch only for their own pet bird
  const ALL = ["birddoku", "birdination", "birditaire", "bubble", "colorflock", "flocking", "housetour", "nest", "preening", "retreat", "roundup", "seedrush"];
  const pack = (bird, packId = "castle", tier = "rare") => P.gamesFor({ id: `pet:x-${bird}`, tier, bird, url: "x.png", pack: packId }).sort();
  assert.deepEqual(pack("Doom Knight"), ALL);
  assert.deepEqual(pack("Canariana", "castle", "legendary"), ALL); // (and Nesting's watcher)
  assert.ok(P.ownedPieces && !P.gamesFor({ id: "pet:x", tier: "secret", bird: "Doom Knight", url: "x.png", pack: "castle" }).includes("birddoku")); // (pack secrets: never on the any-boards)
  assert.deepEqual(pack("Some Bird", "a-future-pack"), ALL);
  // a shuffle keeps every bird exactly once
  const list = ["a", "b", "c", "d", "e"];
  assert.deepEqual([...P.shuffled(list, seeded(7))].sort(), list);
});

test("dev cheats: double-tap birds last one session; earning one for real keeps it", async () => {
  const P = await import("../src/game/ui/Points.js");
  P.saveWallet(W.emptyWallet());
  assert.ok(P.cheatBird("secret:heather-1") && P.cheatBird("robin"));
  assert.ok(!P.cheatBird("robin"));
  S.unlockSecret("secret:heather-1"); // earned for real while cheated
  P.removeCheatedBirds(); // = the next app start
  assert.deepEqual(P.getWallet().birds, ["secret:heather-1"]);
  assert.equal(W.DEV_GRANT, 100000);
});

test("skin renames: owned birds and choices move to the new ids once, swaps included", async () => {
  const P = await import("../src/game/ui/Points.js");
  const { getSettings, setSetting } = await import("../src/game/ui/Settings.js");
  setSetting("skinIds", 0);
  P.saveWallet({ ...W.emptyWallet(), birds: ["pet:espresso:single-shot:uncommon", "pet:espresso:grumpspresso:uncommon"], counts: { "pet:espresso:single-shot:uncommon": 2 } });
  setSetting("pieces", { housetour: "pet:espresso:grumpspresso:uncommon" });
  P.migrateSkinIds();
  P.migrateSkinIds(); // a second start changes nothing
  assert.deepEqual(P.getWallet().birds, ["pet:espresso:espresso:uncommon", "pet:espresso:single-shot:uncommon"]);
  assert.equal(P.getWallet().counts["pet:espresso:espresso:uncommon"], 2);
  assert.equal(getSettings().pieces.housetour, "pet:espresso:single-shot:uncommon");
  assert.equal(C.secretById("secret:heather-1").name, "SCP: H1128");
  assert.equal(C.secretById("secret:hard-seedrush").name, "Herbie and Puffin");
  assert.equal(C.secretById("secret:herbie-2").name, "Big Mama");
  assert.equal(C.secretById("secret:sabrina-espresso").name, "MiEspresso");
});

test("secrets: Birdmantha's card says only 'The Wicked Jezebel.'", () => {
  const s = C.secretById("secret:birdmantha");
  assert.equal(s.name, "Birdmantha");
  assert.equal(s.description, "The Wicked Jezebel.");
  assert.ok(s.descriptionOnly);
});

test("secrets: Pearl's name has its own font, and the mini-game secrets have their pictures", () => {
  assert.equal(C.secretById("secret:pearl-1").nameFont, "pearl");
  for (const id of ["secret:la-bruja", "secret:treetrunks-1", "secret:canariana-1", "secret:maysilee-3", "secret:butterfly-1", "secret:puffin-1", "secret:pearl-1", "secret:lorikeet", "secret:birdrielle"]) {
    assert.ok(!C.secretById(id).placeholder && C.secretById(id).fixed, id);
  }
  assert.equal(C.secretById("secret:herbie-2").art, "Herbie Secret 3"); // Big Mama
  assert.equal(C.secretById("secret:maysilee-3").name, "Maysisourus");
});

test("witch looks: any bird's witch look counts as a witch (La Bruja) and nothing else does", () => {
  for (const name of ["Witchspresso", "Witcherbie", "Witchsilee", "Hexther"]) assert.ok(C.isWitchLook({ bird: "X", tier: "rare", name }));
  assert.ok(!C.isWitchLook({ bird: "X", tier: "rare", name: "Double Shot" }));
  assert.ok(!C.isWitchLook({ bird: "X", tier: "secret", name: "La Bruja" })); // (secrets aren't looks you play as)
});

test("Sad Puffin: a rare that only hatches once you own Lovin", () => {
  const sad = { id: "pet:puffin:sad-puffin:rare", tier: "rare", bird: "Puffin", needsSecret: "secret:puffin-1" };
  const other = { id: "pet:puffin:puffin:uncommon", tier: "uncommon", bird: "Puffin" };
  const egg = C.BIRD_EGGS.find((e) => e.bird === "Puffin");
  assert.ok(!C.eggPool(egg, [sad, other]).includes(sad));
  assert.ok(!C.eggPool(C.EGGS[2], [sad, other], { owned: [] }).includes(sad));
  assert.ok(C.eggPool(egg, [sad, other], { owned: ["secret:puffin-1"] }).includes(sad));
});

test("secrets: Birdrielle is her own secret, and every witch look counts as a witch", () => {
  assert.equal(C.secretById("secret:birdrielle").name, "Birdrielle");
  for (const name of ["Witchfly", "Witchariana", "Witchy Pearl", "Witchin' Puffin", "Witchtrunks"]) assert.ok(C.isWitchLook({ bird: "X", tier: "legendary", name }), name);
  for (const name of ["Brewtrunks", "Wizardnesday"]) assert.ok(!C.isWitchLook({ bird: "X", tier: "legendary", name }), name);
});

test("HH24: a fixed Heather secret with its description and how it's found", () => {
  const s = C.secretById("secret:hh24");
  assert.ok(s && s.fixed && s.bird === "Heather" && s.name === "HH24");
  assert.equal(s.description, "Let's go chirping. I'll buy a seed bag.");
  assert.match(s.found, /rock/i);
  assert.deepEqual(C.secretPool("secret:hh24"), ["secret:hh24"]); // its own task, never a random pick
});

test("pieces: Heather choices use the default Heather, else your pick, else a shuffle of Heathers", async () => {
  const P = await import("../src/game/ui/Pieces.js");
  const classic = { id: null, name: "Heather", key: null };
  const queen = { id: "pet:heather:queen", name: "Queen Heather", bird: "Heather", key: "q" };
  const bat = { id: "pet:heather:bat", name: "Batther", bird: "Heather", key: "b" };
  const witch = { id: "pet:espresso:witch", name: "Witchspresso", bird: "Espresso", key: "w" };
  // no default Heather, nothing picked → shuffle classic Heather and the Heathers you own (never the witch look)
  let opts = P.buildOptions("bubble", [queen, bat, witch], classic, null);
  assert.ok(P.pickOption(opts, undefined).shuffle);
  assert.deepEqual(P.shufflePool("bubble", opts).map((o) => o.name), ["Heather", "Queen Heather", "Batther"]);
  assert.equal(P.pickOption(opts, "pet:heather:bat"), bat); // a pick
  assert.equal(P.pickOption(opts, null), classic); // classic Heather, picked on purpose
  // no Heathers owned: just classic Heather
  assert.equal(P.pickOption(P.buildOptions("nest-heather", [], classic, null), undefined), classic);
  // a default Heather from the Aviary: always that one (a witch look can still be picked in Bubble Bird Pop)
  opts = P.buildOptions("seedrush-heather", [queen, bat], classic, queen);
  assert.equal(opts.length, 1);
  assert.equal(P.pickOption(opts, "pet:heather:bat").id, queen.id);
  opts = P.buildOptions("bubble", [queen, bat, witch], classic, bat);
  assert.equal(P.pickOption(opts, undefined).id, bat.id);
  assert.equal(P.pickOption(opts, witch.id), witch);
});

test("pieces: a star bird's game with nothing picked shuffles that bird's looks you own", async () => {
  const P = await import("../src/game/ui/Pieces.js");
  const plain = { id: null, name: "Maysilee", key: "plain" };
  const a = { id: "pet:maysilee:a", name: "Flysilee", bird: "Maysilee", key: "a" };
  const b = { id: "pet:maysilee:b", name: "Blossomsilee", bird: "Maysilee", key: "b" };
  assert.equal(P.pickOption(P.buildOptions("retreat", [], plain), undefined), plain); // none owned: the plain picture
  assert.equal(P.pickOption(P.buildOptions("retreat", [a], plain), undefined), a);
  const opts = P.buildOptions("retreat", [a, b], plain);
  assert.ok(P.pickOption(opts, undefined).shuffle);
  assert.deepEqual(P.shufflePool("retreat", opts), [a, b]);
  assert.equal(P.pickOption(opts, b.id), b);
  assert.ok(P.pickOption(P.buildOptions("nest-watcher", [a, b], { id: null, name: "Canariana", key: "c" }), undefined).shuffle);
});

test("aviary: each tier lists Heather, Canariana, Espresso, Puffin, TreeTrunks, Herbie, Maysilee, Wednesday, Butterfly, Pearl, then the rest", () => {
  const list = ["Pearl", undefined, "Egg", "Heather", "Herbie", "Canariana", "Heather", "Butterfly", "TreeTrunks", "Puffin", "Maysilee", "Espresso", "Wednesday", "Birdmantha"]
    .map((bird, n) => ({ id: `i${n}`, bird }));
  assert.deepEqual(C.aviarySort(list).map((i) => i.bird ?? "-"),
    ["Heather", "Heather", "Canariana", "Espresso", "Puffin", "TreeTrunks", "Herbie", "Maysilee", "Wednesday", "Butterfly", "Pearl", "-", "Egg", "Birdmantha"]);
  assert.deepEqual(C.aviarySort(list).filter((i) => i.bird === "Heather").map((i) => i.id), ["i3", "i6"]); // (same bird: order kept)
});

test("secrets: Herbie's second duo is Herbie and Maysilee; Nesting's duo counts Cockatiel wins", () => {
  assert.equal(C.secretById("secret:herbie-duo-2").name, "Herbie and Maysilee");
  assert.equal(C.HARD_TIER.nest, 3);
  for (const s of C.SECRETS.filter((x) => x.id.startsWith("secret:hard-") || x.id === "secret:herbie-duo-2")) assert.match(s.found, /Cockatiel or harder/);
});

test("swap eggs: 3 copies of a pet picture → that bird's swap egg (one copy kept), which hatches one you don't have", () => {
  const items = [
    { id: "pet:herbie:a", tier: "uncommon", bird: "Herbie" },
    { id: "pet:herbie:b", tier: "rare", bird: "Herbie" },
    { id: "pet:herbie:c", tier: "legendary", bird: "Herbie" },
    { id: "pet:pearl:a", tier: "rare", bird: "Pearl" },
  ];
  const egg = C.swapEggFor("Herbie");
  assert.ok(egg.fresh && C.ALL_EGGS.includes(egg) && !C.BIRD_EGGS.includes(egg)); // (never from a Magic Egg or a daily puzzle)
  assert.equal(C.eggById(egg.id), egg);
  assert.ok(!C.isSwappable({ id: "secret:egg", tier: "secret", bird: "Egg" }));
  assert.ok(!C.isSwappable({ id: "robin", tier: "common" }));
  let w = { ...W.emptyWallet(), birds: ["pet:herbie:a"], counts: { "pet:herbie:a": 2 } };
  assert.equal(W.swapForEgg(w, items[0]), null); // only 2
  w = { ...w, counts: { "pet:herbie:a": 3 } };
  const next = W.swapForEgg(w, items[0]);
  assert.equal(W.countOf(next, "pet:herbie:a"), 1); // kept one
  assert.equal(W.eggCount(next, egg.id), 1);
  assert.deepEqual(C.freshFor("Herbie", items, { owned: next.birds }).map((i) => i.id), ["pet:herbie:b", "pet:herbie:c"]);
  for (let k = 0; k < 30; k++) {
    const res = W.openEgg(next, Math.random, egg.id, items);
    assert.ok(["pet:herbie:b", "pet:herbie:c"].includes(res.id) && !res.repeat);
  }
  // own every Herbie: it hatches like a plain Herbie egg (a repeat) rather than nothing
  const all = { ...next, birds: ["pet:herbie:a", "pet:herbie:b", "pet:herbie:c"] };
  assert.equal(C.freshFor("Herbie", items, { owned: all.birds }).length, 0);
  assert.equal(W.openEgg(all, Math.random, egg.id, items).repeat, true);
});

test("swap eggs: 3 copies of a BIRDSSEED bird → the BIRDSSEED Swap Egg, which hatches a pack skin you don't have", async () => {
  const { PACK_SKINS, BIRDSSEED_SWAP_EGG } = await import("../BIRDSSEED/PackData.js");
  const F = await import("../src/game/logic/Friends.js");
  const [first, ...rest] = PACK_SKINS;
  assert.ok(C.isSwappable(first));
  assert.equal(C.swapEggOf(first), BIRDSSEED_SWAP_EGG);
  assert.equal(C.eggById(BIRDSSEED_SWAP_EGG.id), BIRDSSEED_SWAP_EGG);
  assert.ok(F.isPackGift("egg", BIRDSSEED_SWAP_EGG.id)); // (only to friends with the pack)
  let w = { ...W.emptyWallet(), birds: [first.id], counts: { [first.id]: 2 } };
  assert.equal(W.swapForEgg(w, first), null); // only 2
  const next = W.swapForEgg({ ...w, counts: { [first.id]: 3 } }, first);
  assert.equal(W.countOf(next, first.id), 1);
  assert.equal(W.eggCount(next, BIRDSSEED_SWAP_EGG.id), 1);
  const items = [...PACK_SKINS, { id: "pet:herbie:a", tier: "rare", bird: "Herbie" }];
  assert.equal(C.freshForItem(first, items, { owned: next.birds }).length, rest.length);
  for (let k = 0; k < 30; k++) {
    const res = W.openEgg(next, Math.random, BIRDSSEED_SWAP_EGG.id, items);
    assert.ok(rest.some((s) => s.id === res.id) && !res.repeat);
  }
});

test("pieces: a DLC pack's birds only play on that pack's own map of each game", async () => {
  const P = await import("../src/game/ui/Pieces.js");
  const { setSetting } = await import("../src/game/ui/Settings.js");
  setSetting("packs", { birdsseed: { code: true }, castle: { code: true } });
  const bs = { id: "pack:bs:x", pack: "birdsseed", bird: "Birda", tier: "rare", url: "x" };
  const castle = { id: "pack:castle:x", pack: "castle", bird: "Canariana", tier: "rare", url: "x" };
  setSetting("maps", {});
  assert.equal(P.onPackMap("nest", bs), false); // the classic map: no pack birds
  assert.equal(P.onPackMap("nest", castle), false);
  assert.equal(P.onPackMap("nest", { id: "pet:x", bird: "Heather" }), true); // (not a pack bird: always)
  setSetting("maps", { nest: "music", birddoku: "castle" });
  assert.equal(P.onPackMap("nest", bs), true); // 🎵 Music Hall: BIRDSSEED's birds
  assert.equal(P.onPackMap("nest", castle), false);
  assert.equal(P.onPackMap("nest-watcher", bs), true); // (Nesting's watcher: Nesting's map)
  assert.equal(P.onPackMap("birddoku", castle), true); // 🏰 Castle: Once Upon a Seed...'s birds
  assert.equal(P.onPackMap("birddoku", bs), false);
  assert.ok(P.gamesFor(bs).length > 0); // (the Aviary still lists every game it can play in)
  setSetting("maps", {}); setSetting("packs", {});
});

test("each pet bird's egg can hatch its Cartoon drawing", () => {
  const items = C.collection();
  for (const bird of ["Heather", "Canariana", "Espresso", "Puffin", "TreeTrunks", "Herbie", "Maysilee", "Wednesday", "Butterfly", "Pearl"]) {
    const pool = C.eggPool({ bird }, items);
    assert.ok(pool.some((i) => i.name === `Cartoon ${bird}`), bird);
    assert.ok(!pool.some((i) => i.name.startsWith("Cartoon ") && i.name !== `Cartoon ${bird}`), bird);
  }
});

test("a maxed-out bird's copies trade for stars (you keep one)", () => {
  const items = C.collection().filter((i) => i.drawn && i.tier !== "common" && !i.pack).slice(0, 1);
  const item = { ...items[0], bird: "TreeTrunks", tier: "rare" };
  let w = { ...W.emptyWallet(), birds: [item.id], counts: { [item.id]: 2 } };
  assert.equal(W.swapForStars(w, item), null); // only 2
  w = { ...w, counts: { [item.id]: 4 } };
  const next = W.swapForStars(w, item);
  assert.equal(next.points, w.points + W.SWAP_STARS);
  assert.equal(next.counts[item.id], 2);
});
