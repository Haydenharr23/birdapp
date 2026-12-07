import test from "node:test";
import assert from "node:assert/strict";
import * as H from "../src/game/logic/HouseTour.js";

function seeded(seed) {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

test("house tour: six rooms that don't overlap, each with hiding spots inside it", () => {
  assert.equal(H.ROOMS.length, 6);
  for (const [i, a] of H.ROOMS.entries()) {
    assert.ok(a.spots.length >= 3);
    for (const s of a.spots) assert.ok(s.x > 0 && s.x < 1 && s.y > 0 && s.y < 1);
    for (const b of H.ROOMS.slice(i + 1)) {
      const A = a.rect, B = b.rect;
      assert.ok(A.x + A.w <= B.x || B.x + B.w <= A.x || A.y + A.h <= B.y || B.y + B.h <= A.y, `${a.id} overlaps ${b.id}`);
    }
    const c = { x: a.rect.x + a.rect.w / 2, y: a.rect.y + a.rect.h / 2 };
    assert.equal(H.roomAt(c.x, c.y), i);
  }
  assert.equal(H.roomAt(-5, -5), -1);
});

test("house tour: the bird is always inside the room it's hiding in", () => {
  for (let s = 1; s <= 50; s++) {
    const st = H.createGame({ random: seeded(s) });
    const b = H.birdPosition(st);
    assert.equal(H.roomAt(b.x, b.y), st.hide.room);
  }
});

test("house tour: tapping the bird in its room catches it, with a time bonus", () => {
  const st = H.createGame({ random: seeded(2) });
  const b = H.birdPosition(st);
  const wrongRoom = (st.hide.room + 1) % 6;
  assert.equal(H.tapAt(st, wrongRoom, b.x, b.y, 10).caught, false); // must be zoomed into its room
  assert.equal(H.tapAt(st, st.hide.room, b.x + 30, b.y, 10).caught, false); // a miss
  H.tickTime(st, 15);
  const res = H.tapAt(st, st.hide.room, b.x + 3, b.y - 2, 10);
  assert.ok(res.caught);
  assert.equal(res.points, 100 + 300);
  assert.equal(st.score, 400);
});

test("house tour: the round timer running out loses", () => {
  const st = H.createGame({ random: seeded(3) });
  assert.equal(H.tickTime(st, 44), false);
  assert.equal(H.tickTime(st, 2), true);
  assert.equal(st.status, "lost");
  assert.equal(H.tapAt(st, st.hide.room, H.birdPosition(st).x, H.birdPosition(st).y, 10).caught, false);
});

test("house tour: later rounds hide better, and from round 4 the bird moves after a few wrong zooms", () => {
  const a = H.roundConfig(1), b = H.roundConfig(7);
  assert.ok(b.size < a.size && b.cover > a.cover && b.blend > a.blend);
  const st = H.createGame({ random: seeded(4) });
  H.startRound(st, 2);
  const wrong = (st.hide.room + 1) % 6;
  for (let k = 0; k < 6; k++) assert.equal(H.zoomInto(st, wrong).moved, false); // early rounds: it stays put
  H.startRound(st, 5);
  const before = st.hide.room;
  const other = (before + 1) % 6;
  const r1 = H.zoomInto(st, other), r2 = H.zoomInto(st, other), r3 = H.zoomInto(st, other);
  assert.ok(!r1.moved && !r2.moved && r3.moved);
  assert.notEqual(st.hide.room, before);
});

test("house tour: early rounds rustle when you zoom into the right room", () => {
  const st = H.createGame({ random: seeded(5) });
  assert.equal(H.zoomInto(st, st.hide.room).rustle, true);
  assert.equal(H.zoomInto(st, (st.hide.room + 1) % 6).rustle, false);
});

test("house tour: catching the bird on the last round wins", () => {
  const st = H.createGame({ random: seeded(7) });
  H.startRound(st, H.ROUNDS_TO_WIN);
  const b = H.birdPosition(st);
  H.tapAt(st, st.hide.room, b.x, b.y, 5);
  assert.equal(st.status, "won");
});

test("house tour: three lives, wrong taps cost one, the back door is in the sunroom", () => {
  const st = H.createGame({ random: () => 0.3 });
  assert.equal(st.lives, 3);
  assert.equal(H.wrongTap(st), 2);
  H.wrongTap(st);
  assert.equal(H.wrongTap(st), 0);
  assert.equal(st.status, "lost");
  assert.equal(H.wrongTap(st), 0);
  const d = H.BACK_DOOR;
  assert.ok(H.isBackDoor(d.x + 5, d.y + 5));
  assert.equal(H.roomAt(d.x + d.w / 2, d.y + d.h / 2), H.ROOMS.findIndex((r) => r.id === "sunroom"));
  for (const room of H.ROOMS) for (const s of room.spots) assert.ok(["down", "left", "right"].includes(s.into));
});

test("dark house: after every room has had its look, they open up again", async () => {
  const HT = await import("../src/game/logic/HouseTour.js");
  const st = HT.createGame({ level: "hard", oneZoomPerRoom: true, random: () => 0.3 });
  const n = HT.ROOMS.length;
  for (let k = 0; k < n - 1; k++) HT.zoomInto(st, k);
  assert.ok(HT.alreadySearched(st, 0));
  HT.zoomInto(st, n - 1);
  assert.ok(!HT.alreadySearched(st, 0)); // every room can be looked into again
});

test("coffee machine: only by its own very rare roll, never in Lori's house or with no chance", async () => {
  const HT = await import("../src/game/logic/HouseTour.js");
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // no chance (the dark house, tests): never
  for (let k = 0; k < 300; k++) { const st = HT.createGame({ random: rnd }); assert.ok(!HT.atCoffee(st)); }
  // Lori's house never uses it (its kitchen has the spot, but it's rare-only)
  for (let k = 0; k < 300; k++) { const st = HT.createGame({ random: rnd, rooms: HT.CAT_ROOMS, coffeeChance: 1 }); assert.ok(!st.rooms[st.hide.room].spots[st.hide.spot].rare); }
  // the main game: rare
  let hits = 0;
  for (let k = 0; k < 2000; k++) if (HT.atCoffee(HT.createGame({ random: rnd, coffeeChance: HT.COFFEE_CHANCE }))) hits++;
  assert.ok(hits > 10 && hits < 100); // about 1 in 50
  assert.ok(HT.atCoffee(HT.createGame({ random: rnd, coffeeChance: 1 })));
});
