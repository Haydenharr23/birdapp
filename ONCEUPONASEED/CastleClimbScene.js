// Level 4's climb: up the inside of the tower, stone to stone. Heather runs
// by herself; tap (or hold) to jump. Fall off, or touch the cursed thorns,
// and you start again from the last banner. Every try has the same stones,
// so it gets easier with practice. The climb comes in two halves: halfway up
// is the princess's cell (CastleTaleScene "choice"); the second half reaches the top.

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { FONT } from "../src/game/ui/Common.js";
import { flap, warn, chime } from "../src/game/ui/Sfx.js";
import CastleBase, { addChar } from "./CastleBase.js";
import { partyFor } from "./PackData.js";

// (made much easier: slower, higher jumps, closer and wider stones, fewer thorns,
// a banner every 5 stones, and a moment's grace to jump just after stepping off)
const RUN = 200; // px/s to the right
const JUMP = 680;
const GRAVITY = 1750;
const SIZE = 40;
const CHECK_EVERY = 5; // stones between banners
const COYOTE = 0.12; // seconds after leaving a stone that a jump still works
export const STONES_PER_HALF = 30;

/** The stones of one half (the same every try): [{ x, y, w, thorn: { x, w } | null }]. */
export function buildStones(half) {
  let s = half * 7919;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const stones = [{ x: 0, y: 0, w: 260, thorn: null }];
  for (let k = 1; k < STONES_PER_HALF; k++) {
    const prev = stones[k - 1];
    const hard = k / STONES_PER_HALF + (half - 1) * 0.35;
    const gap = 45 + r() * (30 + hard * 15);
    const rise = -(15 + r() * 35) + (r() < 0.12 ? 45 : 0); // mostly up, now and then a little drop
    const w = 100 + r() * 90 + (k % CHECK_EVERY === 0 ? 80 : 0);
    const stone = { x: prev.x + prev.w + gap, y: prev.y + rise, w, thorn: null };
    if (w > 170 && r() < 0.3 + hard * 0.2 && k % CHECK_EVERY !== 0) stone.thorn = { x: stone.x + w / 2 - 12, w: 24 };
    stones.push(stone);
  }
  const last = stones.at(-1);
  stones.push({ x: last.x + last.w + 70, y: last.y - 30, w: 300, thorn: null, goal: true });
  return stones;
}

export default class CastleClimbScene extends CastleBase {
  constructor() { super("CastleClimbScene"); }

  create() {
    this.frame(this.half === 1 ? "The Tower Climb" : "The Climb to the Top", { bg: 0x10121c, sub: "Tap or hold to jump from stone to stone · mind the cursed thorns" });
    this.stones = buildStones(this.half);
    this.attempts = 1;
    this.checkpoint = 0;
    this.world = this.add.container(0, 0);
    // the tower wall behind (moves slower: depth)
    this.wall = this.add.graphics().setDepth(-1);
    this.drawWall();
    const g = this.add.graphics();
    this.world.add(g);
    this.stones.forEach((st, k) => {
      g.fillStyle(st.goal ? 0x8a7a5a : 0x6e6a66, 1).fillRect(st.x, st.y, st.w, 400);
      g.fillStyle(st.goal ? 0xb8a87a : 0x8c8884, 1).fillRect(st.x, st.y, st.w, 12);
      g.lineStyle(2, 0x2a2826, 1).strokeRect(st.x, st.y, st.w, 400);
      for (let y = st.y + 30; y < st.y + 400; y += 30) g.lineStyle(1, 0x2a2826, 0.5).lineBetween(st.x, y, st.x + st.w, y);
      if (st.thorn) {
        g.fillStyle(0x9a2ad8, 1);
        for (let t = 0; t < st.thorn.w; t += 10) g.fillTriangle(st.thorn.x + t, st.y, st.thorn.x + t + 10, st.y, st.thorn.x + t + 5, st.y - 22);
      }
      if (k > 0 && k % CHECK_EVERY === 0) {
        g.lineStyle(3, 0x3a2a1a, 1).lineBetween(st.x + 20, st.y, st.x + 20, st.y - 46);
        g.fillStyle(0xf2d16b, 1).fillTriangle(st.x + 20, st.y - 46, st.x + 46, st.y - 38, st.x + 20, st.y - 30);
      }
      if (st.goal) {
        g.fillStyle(0x3a2414, 1).fillRoundedRect(st.x + 180, st.y - 90, 60, 90, { tl: 30, tr: 30, bl: 0, br: 0 });
        this.world.add(this.add.text(st.x + 210, st.y - 120, this.half === 1 ? "🔒 A cell…" : "🐉 The Nest", { fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: "#f4e4c1" }).setOrigin(0.5));
      }
    });
    const party = partyFor(4);
    this.heroImg = addChar(this, party.heather, 0, 0, SIZE + 6);
    this.world.add(this.heroImg);
    // progress along the top
    this.bar = this.add.graphics().setDepth(60);
    this.attemptText = this.add.text(W / 2, 128, "", { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: "#b8c8ff" }).setOrigin(0.5).setDepth(60);
    this.input.on("pointerdown", (p) => { if (p.y > 110) { this.holding = true; this.buffer = 0.14; } });
    this.input.on("pointerup", () => { this.holding = false; });
    this.input.keyboard?.on("keydown-SPACE", () => { this.holding = true; this.buffer = 0.14; });
    this.input.keyboard?.on("keyup-SPACE", () => { this.holding = false; });
    this.respawn();
    this.banner(this.half === 1 ? "Climb!" : "Onward, to the top!", { size: 34, ms: 800 });
    this.time.delayedCall(900, () => { this.running = true; });
  }

  drawWall() {
    const g = this.wall;
    g.clear();
    g.fillStyle(0x1c1f2c, 1).fillRect(0, 140, W, H - 140);
    for (let y = 140; y < H; y += 28) for (let x = ((y / 28) % 2) * 30 - 60; x < W; x += 60) g.lineStyle(1, 0x2c3040, 1).strokeRect(x, y, 60, 28);
  }

  respawn() {
    const st = this.stones[this.checkpoint];
    this.p = { x: st.x + 30, y: st.y - SIZE / 2, vy: 0, ground: true, spin: 0 };
    this.buffer = 0;
    this.heroImg.setAngle(0);
    this.camY = this.p.y;
  }

  update(_, ms) {
    if (!this.running || this.ended || this.paused) return;
    const dt = Math.min(ms / 1000, 0.033);
    const p = this.p;
    if (this.buffer > 0) this.buffer -= dt;
    if (this.holding) this.buffer = Math.max(this.buffer, 0.02);
    this.airT = p.ground ? 0 : (this.airT ?? 0) + dt;
    if ((p.ground || (this.airT < COYOTE && p.vy >= 0 && !this.jumped)) && this.buffer > 0) { p.vy = -JUMP; p.ground = false; this.jumped = true; this.buffer = 0; flap(); }
    const prevBottom = p.y + SIZE / 2;
    p.x += RUN * this.diff.pace * dt;
    p.vy += GRAVITY * dt;
    p.y += p.vy * dt;
    // land on a stone (only from above), or bump into its side
    p.ground = false;
    for (const st of this.stones) {
      if (p.x + SIZE / 2 - 4 < st.x || p.x - SIZE / 2 + 4 > st.x + st.w) continue;
      const bottom = p.y + SIZE / 2;
      if (p.vy >= 0 && prevBottom <= st.y + 14 && bottom >= st.y) {
        p.y = st.y - SIZE / 2; p.vy = 0; p.ground = true; this.jumped = false;
        if (st.goal) return this.reachedTop();
        const k = this.stones.indexOf(st);
        if (k % CHECK_EVERY === 0 && k > this.checkpoint) { this.checkpoint = k; chime(); this.banner("Banner reached!", { size: 22, y: 300, ms: 500, color: "#f2d16b" }); }
      } else if (bottom > st.y + 24 && p.y - SIZE / 2 < st.y + 400 && p.x < st.x + 10) { // (a near-miss of the top edge still lands)
        return this.fall("Thou hast bonked a stone!");
      }
      if (st.thorn && p.x + SIZE / 2 - 8 > st.thorn.x && p.x - SIZE / 2 + 8 < st.thorn.x + st.thorn.w && p.y + SIZE / 2 > st.y - 18) {
        return this.fall("The cursed thorns!");
      }
    }
    // a little GD-style spin while in the air
    p.spin = p.ground ? Math.round(p.spin / 90) * 90 : p.spin + 400 * dt;
    this.heroImg.setPosition(p.x, p.y).setAngle(p.spin);
    // the camera follows (up and along)
    this.camY += (p.y - this.camY) * Math.min(1, dt * 4);
    this.world.setPosition(110 - p.x, H * 0.6 - this.camY);
    if (p.y - this.camY > 420) return this.fall("Down thou goest!");
    const prog = Math.min(1, (p.x - this.stones[0].x) / (this.stones.at(-1).x - this.stones[0].x));
    this.bar.clear().fillStyle(0x000000, 0.6).fillRoundedRect(40, 140, W - 80, 10, 5).fillStyle(0xb8c8ff, 1).fillRoundedRect(41, 141, (W - 82) * prog, 8, 4);
    this.attemptText.setText(`Attempt ${this.attempts}`);
  }

  fall(why) {
    warn();
    this.cameras.main.shake(160, 0.008);
    this.attempts += 1;
    this.running = false;
    this.banner(why, { size: 24, y: 340, ms: 500, color: "#ff8a6a" });
    this.time.delayedCall(700, () => { this.respawn(); this.running = true; });
  }

  reachedTop() {
    this.running = false;
    this.heroImg.setAngle(0);
    this.victory(this.half === 1 ? "Halfway up!" : "The top of the tower!", { room: true, game: "climb" });
  }
}
