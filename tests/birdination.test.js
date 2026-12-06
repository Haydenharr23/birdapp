import test from "node:test";
import assert from "node:assert/strict";
import * as B from "../src/game/logic/Birdination.js";

function seeded(seed) {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

test("birdination: at least 12 birds, each with a focal point inside its picture and a fun fact", () => {
  assert.ok(B.BIRDS.length >= 12);
  assert.equal(new Set(B.BIRDS.map((b) => b.id)).size, B.BIRDS.length);
  for (const b of B.BIRDS) {
    const { x, y, r } = b.focal;
    assert.ok(x - r >= 0 && y - r >= 0 && x + r <= B.ART_SIZE && y + r <= B.ART_SIZE, b.id);
    assert.ok(b.fact.length > 20 && b.name);
  }
});

test("birdination: every round has 4 different choices including the answer; each bird comes up once", () => {
  const st = B.createGame({ random: seeded(1) });
  const seen = [];
  do {
    const q = st.question;
    assert.equal(q.choices.length, 4);
    assert.equal(new Set(q.choices).size, 4);
    assert.ok(q.choices.includes(q.id));
    seen.push(q.id);
    B.answer(st, q.id, 3);
  } while (st.status === "playing" && B.nextQuestion(st));
  assert.equal(new Set(seen).size, B.TOTAL_ROUNDS);
  assert.equal(st.status, "won");
});

test("birdination: faster answers and streaks score more", () => {
  assert.ok(B.pointsFor(4.5, 0) > B.pointsFor(1, 0));
  assert.ok(B.pointsFor(2, 4) > B.pointsFor(2, 0));
  const st = B.createGame({ random: seeded(2) });
  const r = B.answer(st, st.question.id, 5);
  assert.ok(r.correct);
  assert.equal(r.points, 250);
  assert.equal(st.streak, 1);
  assert.equal(B.answer(st, st.question.id, 5).points, 0); // can't answer twice
});

test("birdination: wrong answers and timeouts cost lives; three ends the game", () => {
  const st = B.createGame({ random: seeded(3) });
  st.streak = 3;
  const wrong = st.question.choices.find((c) => c !== st.question.id);
  assert.equal(B.answer(st, wrong, 4).correct, false);
  assert.equal(st.streak, 0);
  assert.equal(st.lives, 2);
  B.nextQuestion(st);
  B.answer(st, null, 0); // time ran out
  B.nextQuestion(st);
  const r = B.answer(st, null, 0);
  assert.ok(r.lost);
  assert.equal(st.status, "lost");
});

test("birdination: the spotlight widens and drifts a little as time passes", () => {
  const bird = B.birdById("toucan");
  const a = B.spotlightAt(bird, 0), b = B.spotlightAt(bird, 5);
  assert.equal(a.r, bird.focal.r * B.SPOT_FIRST);
  assert.ok(b.r > a.r * 1.3);
  assert.ok(Math.hypot(b.x - bird.focal.x, b.y - bird.focal.y) < 12);
});

test("birdination: the spotlight gets smaller with every bird", () => {
  const bird = B.birdById("toucan");
  let prev = Infinity;
  for (let r = 1; r <= B.TOTAL_ROUNDS; r++) {
    const s = B.spotlightAt(bird, 0, r).r;
    assert.ok(s < prev);
    prev = s;
  }
  assert.ok(Math.abs(prev - bird.focal.r * B.SPOT_LAST) < 1e-9);
});

test("birdination: the spotlight picks random parts of the bird, on the bird", () => {
  const bird = B.birdById("toucan");
  // a fake picture: the bird fills a box from (60,60) to (240,240)
  const isOpaque = (x, y) => x >= 60 && x <= 240 && y >= 60 && y <= 240;
  let r = 5; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const spots = Array.from({ length: 60 }, () => B.pickSpot(bird, isOpaque, rnd));
  const randomOnes = spots.filter((s) => !s.signature);
  assert.ok(randomOnes.length > 20); // mostly random spots…
  assert.ok(spots.some((s) => s.signature)); // …and sometimes the signature feature
  assert.ok(new Set(randomOnes.map((s) => `${Math.round(s.x / 20)},${Math.round(s.y / 20)}`)).size > 5); // all over the bird
  for (const s of randomOnes) assert.ok(isOpaque(Math.round(s.x), Math.round(s.y))); // on the bird, not the background
  // no picture data: always the signature spot
  assert.ok(B.pickSpot(bird, null).signature);
});

test("birdination: every Aviary bird has quiz data, and the new birds are in", async () => {
  const { AVIARY } = await import("../src/game/logic/Wallet.js");
  const ids = B.BIRDS.map((b) => b.id);
  assert.deepEqual([...AVIARY.map((a) => a.id)].sort(), [...ids].sort());
  for (const id of ["lorikeet", "africangrey", "raven", "goose", "chicken", "duck", "pigeon", "dove"]) assert.ok(ids.includes(id), id);
});

test("birdination: pet birds can be asked about, and their wrong answers are other pet birds", async () => {
  const B = await import("../src/game/logic/Birdination.js");
  const pets = ["Heather", "Herbie", "Maysilee", "Espresso"].map((n) => ({ id: `pet-${n.toLowerCase()}`, name: n, pet: true, focal: { x: 150, y: 100, r: 42 }, feature: "x", fact: "y" }));
  const st = B.createGame({ order: ["pet-herbie", "robin"], extra: pets });
  assert.equal(B.birdIn(st, "pet-herbie").name, "Herbie");
  assert.ok(st.question.choices.every((id) => id.startsWith("pet-")));
  B.answer(st, "pet-herbie", 3);
  B.nextQuestion(st);
  assert.ok(st.question.choices.every((id) => !id.startsWith("pet-"))); // a drawn bird gets drawn-bird choices
});
