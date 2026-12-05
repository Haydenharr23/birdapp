import test from "node:test";
import assert from "node:assert/strict";
import * as RT from "../src/game/logic/Retreat.js";

function seeded(seed) {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const DT = 1 / 60;
const place = (st, kind, x) => { const o = { id: 99, ...RT.OBSTACLES[kind], x }; st.obstacles = [o]; st.nextSpawn = 1e9; return o; };

// A simple player: jumps when a ground obstacle gets close, ducks under overhead ones
function bot(st, reaction = 0) {
  const me = RT.TUNING.birdX;
  const ahead = st.obstacles.filter((o) => o.x + o.w > me - 20).sort((a, b) => a.x - b.x)[0];
  const dist = ahead ? ahead.x - me : Infinity;
  const lead = st.speed * (0.13 + reaction);
  if (ahead?.place === "ground" && dist < lead && dist > 0 && st.onGround) RT.pressJump(st);
  if (st.jumpHeld && !st.onGround && st.vy > -100) RT.releaseJump(st);
  RT.setCrouch(st, ahead?.place === "overhead" && dist < lead + 30 && dist > -ahead.w - 20);
}

test("retreat: jumping clears a book stack, standing still hits it", () => {
  const st = RT.createRun({ random: seeded(1) });
  place(st, "books", 300);
  for (let i = 0; i < 240 && !st.hits; i++) { bot(st); RT.step(st, DT); }
  assert.equal(st.hits, 0);

  const lazy = RT.createRun({ random: seeded(1) });
  place(lazy, "books", 300);
  for (let i = 0; i < 240; i++) RT.step(lazy, DT);
  assert.equal(lazy.hits, 1);
  assert.equal(lazy.feathers, 2);
  assert.ok(lazy.hand < RT.TUNING.handStart); // the hand lunged closer
});

test("retreat: crouching ducks under a lamp; standing or jumping into it hits", () => {
  const duck = RT.createRun();
  place(duck, "lamp", 300);
  RT.setCrouch(duck, true);
  for (let i = 0; i < 240; i++) RT.step(duck, DT);
  assert.equal(duck.hits, 0);

  const stand = RT.createRun();
  place(stand, "lamp", 300);
  for (let i = 0; i < 240; i++) RT.step(stand, DT);
  assert.equal(stand.hits, 1);
});

test("retreat: holding jump goes higher than a quick tap", () => {
  const peak = (holdFrames) => {
    const st = RT.createRun();
    st.nextSpawn = 1e9;
    RT.pressJump(st);
    let top = 0;
    for (let i = 0; i < 90; i++) {
      if (i === holdFrames) RT.releaseJump(st);
      RT.step(st, DT);
      top = Math.min(top, st.y);
    }
    return -top;
  };
  assert.ok(peak(30) > peak(3) + 30, `${peak(30)} vs ${peak(3)}`);
  assert.ok(peak(3) > RT.OBSTACLES.cord.h); // even a tap clears a cord
});

test("retreat: a jump pressed just before landing still happens (buffer), no double jumps", () => {
  const st = RT.createRun();
  st.nextSpawn = 1e9;
  RT.pressJump(st);
  RT.step(st, DT);
  let jumps = 1;
  // mash jump in the air: nothing until we land
  for (let i = 0; i < 120; i++) {
    if (!st.onGround && st.vy > 0 && st.y > -12 && jumps === 1) RT.pressJump(st);
    const ev = RT.step(st, DT);
    if (ev.jumped) jumps++;
    if (jumps === 2) break;
  }
  assert.equal(jumps, 2); // the buffered press fired on landing
});

test("retreat: three hits and the hand catches you", () => {
  const st = RT.createRun();
  for (let k = 0; k < 3; k++) {
    place(st, "books", 200);
    st.invulnerable = 0;
    for (let i = 0; i < 120 && st.status === "running"; i++) RT.step(st, DT);
  }
  assert.equal(st.status, "lost");
  assert.equal(st.feathers, 0);
});

test("retreat: clean running lets you pull away from the hand", () => {
  const st = RT.createRun();
  st.hand = 30;
  st.nextSpawn = 1e9;
  for (let i = 0; i < 300; i++) RT.step(st, DT);
  assert.ok(st.hand > 30);
});

test("retreat: obstacles are spaced fairly and the run speeds up", () => {
  const st = RT.createRun({ random: seeded(7) });
  let last = null;
  const speeds = [];
  for (let i = 0; i < 60 * 90; i++) {
    const ev = RT.step(st, DT);
    st.invulnerable = 99; st.feathers = 3; // keep running
    if (ev.spawned) {
      if (last) assert.ok(ev.spawned.x - (last.x + last.w) >= st.speed * 0.75, "gap too small");
      last = ev.spawned;
    }
    if (i % 600 === 0) speeds.push(st.speed);
  }
  for (let k = 1; k < speeds.length; k++) assert.ok(speeds[k] >= speeds[k - 1]);
  assert.ok(speeds.at(-1) > RT.TUNING.startSpeed + 100);
});

test("retreat: a decent player finishes the Story Run; Endless never 'wins'", () => {
  let wins = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const st = RT.createRun({ mode: "story", random: seeded(seed) });
    for (let i = 0; i < 60 * 200 && st.status === "running"; i++) { bot(st); RT.step(st, DT); }
    if (st.status === "won") wins++;
    if (st.status === "won") assert.ok(st.distance >= RT.TUNING.storyDistance);
  }
  assert.ok(wins >= 8, `bot won ${wins}/10`);

  const endless = RT.createRun({ mode: "endless", random: seeded(3) });
  endless.invulnerable = 1e9;
  for (let i = 0; i < 60 * 120; i++) RT.step(endless, DT);
  assert.equal(endless.status, "running");
  assert.ok(endless.distance > RT.TUNING.storyDistance);
});
