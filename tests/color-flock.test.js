import test from "node:test";
import assert from "node:assert/strict";
import * as C from "../src/game/logic/ColorFlock.js";

function seeded(seed) {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const DT = 1 / 60;
const run = (st, secs, dir) => { const evs = []; for (let i = 0; i < secs * 60; i++) evs.push(C.step(st, DT, dir)); return evs; };
function safeTiles(st) {
  const out = [];
  st.tiles.forEach((row, r) => row.forEach((t, c) => { if (t.color === st.target) out.push({ r, c }); }));
  return out;
}

test("color flock: waves get harder — fewer safe tiles, wind, then a shorter timer", () => {
  assert.equal(C.waveConfig(1).time, 10);
  assert.equal(C.waveConfig(6).time, 10);
  assert.ok(C.waveConfig(7).time < 10);
  assert.equal(C.waveConfig(20).time, 5);
  assert.equal(C.waveConfig(3).wind, 0);
  assert.ok(C.waveConfig(4).wind > 0);
  const avgSafe = (wave) => {
    let n = 0;
    for (let s = 1; s <= 40; s++) {
      const st = C.createGame({ random: seeded(s) });
      while (st.wave < wave) C.nextWave(st);
      n += C.safeCount(st);
    }
    return n / 40;
  };
  const [a, b, c] = [avgSafe(2), avgSafe(5), avgSafe(8)];
  assert.ok(a > b && b > c, `${a} > ${b} > ${c}`);
});

test("color flock: each wave has a new target colour and at least one safe tile", () => {
  const st = C.createGame({ random: seeded(3) });
  for (let w = 0; w < 30; w++) {
    const old = st.target;
    C.nextWave(st);
    assert.notEqual(st.target, old);
    assert.ok(C.safeCount(st) >= 1);
    assert.ok(st.tiles.flat().every((t) => t.present));
  }
});

test("color flock: standing on the target colour at 0.0s survives; everything else drops", () => {
  const st = C.createGame({ random: seeded(5) });
  const safe = safeTiles(st)[0];
  st.x = safe.c + 0.5; st.y = safe.r + 0.5;
  const evs = run(st, 10.2);
  assert.ok(evs.some((e) => e.drop));
  assert.equal(st.status, "playing");
  assert.ok(st.tiles.flat().every((t) => t.present === (t.color === st.target)));
  // after the drop and reset, the next wave starts with every tile back
  run(st, C.DROP_TIME + C.RESET_TIME + 0.1);
  assert.equal(st.wave, 2);
  assert.ok(st.tiles.flat().every((t) => t.present));
});

test("color flock: standing on any other colour at 0.0s falls", () => {
  const st = C.createGame({ random: seeded(6) });
  const bad = st.tiles.flatMap((row, r) => row.map((t, c) => ({ t, r, c }))).find(({ t }) => t.color !== st.target);
  st.x = bad.c + 0.5; st.y = bad.r + 0.5;
  const evs = run(st, 10.2);
  assert.ok(evs.some((e) => e.fell));
  assert.equal(st.status, "lost");
});

test("color flock: keys and tap-to-move both get Heather there", () => {
  const st = C.createGame({ random: seeded(7) });
  st.x = 1.5; st.y = 1.5;
  run(st, 0.2, { x: 1, y: 0 });
  assert.ok(st.x > 1.5 && st.status === "playing");
  C.setMoveTarget(st, 6, 5);
  run(st, 2.5);
  assert.deepEqual(C.tileUnder(st), { r: 6, c: 5 });
});

test("color flock: a player who walks to the nearest safe tile survives every wave and wins", () => {
  for (let seed = 1; seed <= 15; seed++) {
    const st = C.createGame({ random: seeded(seed) });
    let wave = 0;
    for (let i = 0; i < 60 * 400 && st.status === "playing"; i++) {
      if (st.phase === "announce" && st.wave !== wave) {
        wave = st.wave;
        const near = safeTiles(st).sort((a, b) =>
          Math.hypot(a.c + 0.5 - st.x, a.r + 0.5 - st.y) - Math.hypot(b.c + 0.5 - st.x, b.r + 0.5 - st.y))[0];
        C.setMoveTarget(st, near.r, near.c);
      }
      // keep re-aiming (wind pushes her off)
      if (st.phase === "announce" && !st.moveTarget) {
        const { r, c } = C.tileUnder(st);
        if (st.tiles[r][c].color !== st.target || Math.abs(st.x - c - 0.5) > 0.3 || Math.abs(st.y - r - 0.5) > 0.3) {
          const near = safeTiles(st).sort((a, b) =>
            Math.hypot(a.c + 0.5 - st.x, a.r + 0.5 - st.y) - Math.hypot(b.c + 0.5 - st.x, b.r + 0.5 - st.y))[0];
          C.setMoveTarget(st, near.r, near.c);
        }
      }
      C.step(st, DT);
    }
    assert.equal(st.status, "won", `seed ${seed} fell on wave ${st.wave}`);
  }
});

test("color flock: no walls, so walking off the edge is a fall", () => {
  const st = C.createGame({ random: seeded(3) });
  st.x = 0.3; st.y = 3.5;
  let ev = { fell: false };
  for (let i = 0; i < 40 && !ev.fell; i++) ev = C.step(st, 0.05, { x: -1, y: 0 });
  assert.ok(ev.fell && ev.offEdge);
  assert.equal(st.status, "lost");
  // tapping a tile never walks her off
  const st2 = C.createGame({ random: seeded(3) });
  C.setMoveTarget(st2, 0, 0);
  for (let i = 0; i < 100; i++) assert.equal(C.step(st2, 0.05).offEdge, undefined);
});

test("together: your friend's bird stands beside yours and goes where they tap", () => {
  const st = C.createGame({ random: seeded(7) });
  const f = C.addFriend(st);
  assert.ok(f && Math.abs(f.x - st.x) + Math.abs(f.y - st.y) >= 0.99, "on a tile next to yours");
  C.setFriendTarget(st, 1, 1);
  run(st, 2);
  assert.ok(Math.abs(st.friend.x - 1.5) < 0.1 && Math.abs(st.friend.y - 1.5) < 0.1, "friend reached the tile they tapped");
  assert.equal(st.status, "playing");
  C.removeFriend(st);
  assert.equal(st.friend, null);
});

test("together: if your friend's bird is off the safe colour when the floor drops, you both lose", () => {
  const st = C.createGame({ random: seeded(11) });
  C.addFriend(st);
  // you stand on a safe tile; your friend stands on one that will drop
  const safe = safeTiles(st)[0];
  st.x = safe.c + 0.5; st.y = safe.r + 0.5;
  let bad = null;
  for (let r = 0; r < C.GRID && !bad; r++) for (let c = 0; c < C.GRID; c++) if (st.tiles[r][c].color !== st.target) { bad = { r, c }; break; }
  st.friend.x = bad.c + 0.5; st.friend.y = bad.r + 0.5;
  const evs = run(st, st.timeLeft + 0.5);
  const fell = evs.find((e) => e.fell);
  assert.ok(fell && fell.friendFell, "the friend's bird fell");
  assert.equal(st.status, "lost");
});

test("together: walking your friend's bird off the edge ends the game", () => {
  const st = C.createGame({ random: seeded(3) });
  C.addFriend(st);
  st.friend.moveTarget = { x: -2, y: st.friend.y };
  const evs = run(st, 3);
  assert.ok(evs.some((e) => e.offEdge && e.friendFell));
  assert.equal(st.status, "lost");
});
