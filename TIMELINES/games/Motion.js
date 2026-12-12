// A Tear Through Timelines: more action mini-games, each one its own kind of game.
//   RiftSteerScene     — drag to steer through the gaps (Piazza Slalom)
//   RiftSprintScene    — tap the feet in turn to run, JUMP the rocks (T-Rex Escape)
//   RiftDashScene      — tap to dash past each tendril between slams (Tendril Gauntlet)
//   RiftWireScene      — drag the egg along the path without touching the sides (Egg Heist)
//   RiftLaserGridScene — step across the grid while each row's laser is off (Laser Grid)
//   RiftIceSlideScene  — swipe to slide across the ice until something stops you (Thin-Ice Crossing)
//   RiftThrowScene     — swipe up to throw coconuts at the crab (Coconut Toss)
//   RiftSearchScene    — drag a light through the dark and tap the shadows (Shadow Echoes)
//   RiftDeflectScene   — swipe toward each bolt to knock it back (Falcon Mech)
//   RiftSurfScene      — hold to rise, let go to drop (Shipwreck Dive: under the sea)

import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../../src/game/config.js";
import { FONT } from "../../src/game/ui/Common.js";
import { boom, chime, flap, note, pop, step, tock, whoosh, zap } from "../../src/game/ui/Sfx.js";
import RiftGame, { clamp, fit, pick } from "../RiftBase.js";

const label = (scene, x, y, text, size = 16, color = "#ffffff") =>
  scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: "bold", color, stroke: "#000", strokeThickness: 4, align: "center" }).setOrigin(0.5).setDepth(60);
const blink = (scene, obj, time) => obj.setAlpha(time < scene.invuln ? (Math.floor(time / 80) % 2 ? 0.3 : 1) : 1);

// ======================================================================
// STEER (free drag through gaps)
// ======================================================================
export class RiftSteerScene extends RiftGame {
  constructor() { super("RiftSteerScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "drag"; }
  keyDrag() { return { x: this.tx, y: 690 }; }
  backdropOpts() { return { groundY: 180, props: false }; }

  build() {
    this.add.rectangle(W / 2, 180, W, H, this.def.floor ?? 0xe8dcc8).setOrigin(0.5, 0).setDepth(1);
    this.addHearts(3);
    this.bar = this.progressBar(152);
    this.hx = W / 2; this.tx = W / 2;
    this.hero = this.addHeather(this.hx, 690, 56).setDepth(10);
    this.rows = []; this.passed = 0; this.goal = this.def.gates ?? 18;
    this.spawnIn = 0.4; this.invuln = 0;
    const aim = (p) => { if (p.y > 140) this.tx = clamp(p.x, 24, W - 24); };
    this.input.on("pointerdown", aim);
    this.input.on("pointermove", (p) => { if (p.isDown) aim(p); });
    label(this, W / 2, H - 22, this.def.hint ?? "Drag left and right to steer", 13);
  }

  spawn() {
    const gap = Math.max(84, 150 - this.passed * 3) / Math.sqrt(this.level);
    const gx = gap / 2 + 20 + Math.random() * (W - gap - 40);
    const sprites = [];
    for (let x = 22; x < W; x += 44) if (Math.abs(x - gx) > gap / 2 + 14) sprites.push(this.addEmoji(pick(this.def.obstacles), x, 160, 42).setDepth(5));
    sprites.push(this.addEmoji("flag", gx - gap / 2, 150, 34).setDepth(6), this.addEmoji("flag", gx + gap / 2, 150, 34).setDepth(6).setFlipX(true));
    this.rows.push({ y: 160, gx, gap, sprites });
  }

  start() {}

  tick(dt, time) {
    this.hx += (this.tx - this.hx) * Math.min(1, dt * 12);
    this.hero.setX(this.hx).setAngle((this.tx - this.hx) * 0.2);
    blink(this, this.hero, time);
    const v = 230 * this.level * dt;
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) { this.spawn(); this.spawnIn = 1.25 / this.level; }
    for (const r of this.rows) {
      r.y += v;
      r.sprites.forEach((s) => s.setY(s.y + v));
      if (!r.done && r.y >= 690) {
        r.done = true;
        if (Math.abs(this.hx - r.gx) > r.gap / 2 - 14 && time >= this.invuln) {
          this.invuln = time + 900; boom();
          if (this.hurt("Smashed the pottery!")) return;
        } else { this.passed += 1; pop(); this.bar(this.passed / this.goal); if (this.passed >= this.goal) return this.win("Through the market!"); }
      }
    }
    this.rows = this.rows.filter((r) => { if (r.y > H + 40) { r.sprites.forEach((s) => s.destroy()); return false; } return true; });
  }
}

// ======================================================================
// SPRINT (tap the feet in turn)
// ======================================================================
export class RiftSprintScene extends RiftGame {
  constructor() { super("RiftSprintScene"); }
  backdropOpts() { return { groundY: 560 }; }

  build() {
    this.addHearts(3);
    this.bar = this.progressBar(152);
    // (a head start: already running, with the T-Rex further back and a little slower than before)
    this.speed = 160; this.dist = 0; this.gap = 32; this.last = null; this.air = 0;
    this.rexSpeed = 120 * this.level;
    this.hero = this.addHeather(240, 560, 60).setOrigin(0.5, 1).setDepth(10);
    this.rex = this.addEmoji(this.def.chaser ?? "🦖", 60, 520, 110).setDepth(9);
    this.rocks = []; this.rockIn = 2.5; this.invuln = 0;
    this.gapText = label(this, W / 2, 200, "", 15, "#ffb0b0");
    this.buttons([["L", "🦶"], ["jump", "JUMP"], ["R", "🦶"]], (d) => this.press(d), { y: H - 120, size: 100 });
    label(this, W / 2, H - 50, "Tap the feet one after the other to run!", 13);
    // (on a computer: ← → for the feet, ↑ or space to jump)
    this.bindKey("LEFT", () => this.press("L"));
    this.bindKey("RIGHT", () => this.press("R"));
    this.bindKey("UP", () => this.press("jump"));
    this.bindKey("SPACE", () => this.press("jump"));
  }

  press(d) {
    if (d === "jump") { if (this.air <= 0) { this.air = 0.65; flap(); } return; }
    if (d === this.last) { this.speed = Math.max(0, this.speed - 50); tock(); return; } // (the same foot twice: a stumble)
    this.last = d; step(d === "R");
    this.speed = Math.min(430, this.speed + 34);
  }

  start() {}

  tick(dt, time) {
    this.speed = Math.max(0, this.speed - 70 * dt);
    this.dist += this.speed * dt / 10;
    this.gap = Math.min(40, this.gap + (this.speed - this.rexSpeed) * dt / 10);
    this.bar(this.dist / this.def.goal);
    if (this.dist >= this.def.goal) return this.win("Escaped the T-Rex!");
    if (this.gap <= 0 && time >= this.invuln) {
      this.invuln = time + 1400; this.gap = 28; boom();
      if (this.hurt(`Caught by ${this.def.chaserName ?? "the T-Rex"}!`)) return;
    }
    this.gapText.setText(this.gap < 10 ? "⚠ It's right behind you!" : "");
    this.rex.setPosition(clamp(240 - this.gap * 4, 20, 196) + Math.sin(this.clock * 9) * 3, 520 + Math.abs(Math.sin(this.clock * 7)) * -8);
    // jumping
    this.air = Math.max(0, this.air - dt);
    const lift = this.air > 0 ? Math.sin((1 - this.air / 0.65) * Math.PI) * 110 : 0;
    this.hero.setY(560 - lift).setAngle(this.speed > 40 ? Math.sin(this.clock * 20) * 6 : 0);
    blink(this, this.hero, time);
    // lava rocks rolling at her
    this.rockIn -= dt;
    if (this.rockIn <= 0) { this.rockIn = (1.6 + Math.random() * 1.4) / this.level; this.rocks.push({ x: W + 30, sprite: this.addEmoji(pick(this.def.obstacles), W + 30, 536, 46).setDepth(8) }); }
    for (const r of this.rocks) {
      r.x -= Math.max(this.speed, 140) * dt;
      r.sprite.setX(r.x).setAngle(r.sprite.angle - 5);
      if (!r.hit && Math.abs(r.x - 240) < 26 && lift < 40 && time >= this.invuln) {
        r.hit = true; this.invuln = time + 900; this.speed *= 0.5; // (a stumble, not a full stop)
        if (this.hurt("Tripped on a lava rock!")) return;
      }
    }
    this.rocks = this.rocks.filter((r) => { if (r.x < -40) { r.sprite.destroy(); return false; } return true; });
  }
}

// ======================================================================
// DASH (between the slamming tendrils)
// ======================================================================
export class RiftDashScene extends RiftGame {
  constructor() { super("RiftDashScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "tap"; }
  backdropOpts() { return { groundY: 560 }; }

  build() {
    this.addHearts(3);
    this.bar = this.progressBar(152);
    this.n = 7;
    this.tx = Array.from({ length: this.n }, (_, i) => 66 + i * 44);
    this.spots = [26, ...this.tx.map((x) => x + 22)];
    this.goalX = this.spots[this.n];
    this.addEmoji("💖", this.goalX + 8, 520, 34).setDepth(6);
    this.tendrils = this.tx.map((x) => ({ x, state: "rest", t: Math.random() * 1.2, rest: 0.9 + Math.random() * 1.2, g: this.add.graphics().setDepth(7) }));
    this.at = 0;
    this.hero = this.addHeather(this.spots[0], 540, 40).setDepth(10);
    this.input.on("pointerdown", (p) => { if (p.y > 140) this.dash(); });
    label(this, W / 2, 640, "Tap to dash past the next tendril\nwhen it isn't about to slam!", 14);
  }

  dash() {
    if (!this.running || this.ended || this.moving) return;
    const t = this.tendrils[this.at];
    this.moving = true; whoosh();
    // hit if it's slamming, or about to, while she passes under it
    const danger = t.state === "slam" || (t.state === "warn" && t.t > this.warnTime() - 0.12);
    this.tweens.add({
      targets: this.hero, x: this.spots[this.at + 1], duration: 220, onComplete: () => {
        this.moving = false;
        if (danger) {
          boom();
          this.hero.setX(this.spots[this.at]); // (bounced back to where she was)
          if (this.hurt("A tendril slammed down on you!")) return;
          return;
        }
        this.at += 1; step();
        this.bar(this.at / this.n);
        if (this.at >= this.n) this.win("The Heart is yours!");
      },
    });
  }

  warnTime() { return 0.75 / Math.sqrt(this.level); }

  start() {}

  tick(dt) {
    for (const t of this.tendrils) {
      t.t += dt;
      if (t.state === "rest" && t.t > t.rest) { t.state = "warn"; t.t = 0; }
      else if (t.state === "warn" && t.t > this.warnTime()) { t.state = "slam"; t.t = 0; this.cameras.main.shake(60, 0.003); }
      else if (t.state === "slam" && t.t > 0.4) { t.state = "rest"; t.t = 0; t.rest = (0.9 + Math.random() * 1.2) / Math.sqrt(this.level); }
      const g = t.g.clear();
      const down = t.state === "slam" ? 560 : t.state === "warn" ? 300 + t.t * 120 : 260;
      if (t.state === "warn") g.fillStyle(0xff4a8a, Math.floor(t.t * 12) % 2 ? 0.6 : 0.25).fillEllipse(t.x, 562, 38, 10);
      g.fillStyle(0x1a0a2a, 1).fillRoundedRect(t.x - 11, 180, 22, down - 180, 11);
      g.lineStyle(3, 0x9a6aff, 0.9).strokeRoundedRect(t.x - 11, 180, 22, down - 180, 11);
    }
  }
}

// ======================================================================
// WIRE (steady hand)
// ======================================================================
export class RiftWireScene extends RiftGame {
  constructor() { super("RiftWireScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "drag"; }
  keyDrag() { return { x: this.egg.x, y: this.egg.y }; }
  get keySpeed() { return 150; }
  backdropOpts() { return { groundY: 200, props: false }; }

  build() {
    this.addHearts(3);
    this.bar = this.progressBar(152, 0x9cff7a);
    this.width = Math.max(30, 56 / this.level);
    const xs = [70, 320, 70, 320, 80, 300];
    this.pts = [[60, 250], ...xs.map((x, i) => [x + (Math.random() - 0.5) * 40, 320 + i * 72]), [200, 790]];
    this.len = []; let total = 0;
    for (let i = 1; i < this.pts.length; i++) { total += Math.hypot(this.pts[i][0] - this.pts[i - 1][0], this.pts[i][1] - this.pts[i - 1][1]); this.len.push(total); }
    this.total = total;
    const g = this.add.graphics().setDepth(3);
    const path = (w, c) => { g.lineStyle(w, c, 1).beginPath().moveTo(...this.pts[0]); this.pts.slice(1).forEach((p) => g.lineTo(...p)); g.strokePath(); };
    path(this.width + 10, 0x1d1a14); path(this.width, 0xd8c098);
    this.addEmoji(this.def.guard, 320, 230, 70).setDepth(4);
    (this.def.sleepers ?? []).forEach((who, k) => this.addEmoji(who, 170 + k * 75, 236, 58).setDepth(4).setFlipX(k % 2 === 0)); // (more dinosaurs, fast asleep)
    this.zz = label(this, 352, 196, "💤", 22);
    this.addEmoji("🪹", this.pts[0][0], this.pts[0][1], 56).setDepth(4);
    this.egg = this.addEmoji("🥚", this.pts[0][0], this.pts[0][1], 34).setDepth(8).setInteractive({ useHandCursor: true });
    this.best = 0; this.dragging = false;
    this.egg.on("pointerdown", () => { if (this.running && !this.ended) this.dragging = true; });
    this.input.on("pointermove", (p) => { if (this.dragging && p.isDown) this.move(p); });
    this.input.on("pointerup", () => { this.dragging = false; });
    label(this, W / 2, 196, "Drag the egg along the path. Don't touch the sides!", 12, this.look.accent);
  }

  /** Where a point is along the path: { d: distance from it, at: how far along (0–1) }. */
  locate(x, y) {
    let best = { d: 1e9, at: 0 };
    for (let i = 1; i < this.pts.length; i++) {
      const [ax, ay] = this.pts[i - 1], [bx, by] = this.pts[i];
      const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / (L * L), 0, 1);
      const d = Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
      if (d < best.d) best = { d, at: ((i > 1 ? this.len[i - 2] : 0) + t * L) / this.total };
    }
    return best;
  }

  move(p) {
    const { d, at } = this.locate(p.x, p.y);
    if (at > this.best + 0.08) return; // (no jumping ahead)
    this.egg.setPosition(p.x, p.y);
    if (d > this.width / 2) {
      this.dragging = false; tock();
      this.zz.setText("❗");
      this.time.delayedCall(700, () => this.zz.setText("💤"));
      if (this.hurt("Too loud! The Pterodactyl woke up!")) return;
      // back to the furthest safe point
      const back = this.pointAt(Math.max(0, this.best - 0.04));
      this.tweens.add({ targets: this.egg, x: back[0], y: back[1], duration: 200 });
      return;
    }
    this.best = Math.max(this.best, at);
    this.bar(this.best);
    if (this.best > 0.985) this.win("Got the egg!");
  }

  pointAt(f) {
    const want = f * this.total;
    for (let i = 1; i < this.pts.length; i++) {
      const prev = i > 1 ? this.len[i - 2] : 0;
      if (want <= this.len[i - 1]) { const t = (want - prev) / (this.len[i - 1] - prev); const [ax, ay] = this.pts[i - 1], [bx, by] = this.pts[i]; return [ax + (bx - ax) * t, ay + (by - ay) * t]; }
    }
    return this.pts.at(-1);
  }

  start() {}
}

// ======================================================================
// LASER GRID
// ======================================================================
export class RiftLaserGridScene extends RiftGame {
  constructor() { super("RiftLaserGridScene"); }
  backdropOpts() { return { groundY: H, props: false }; }

  build() {
    this.cols = 5; this.rows = 8; this.cs = 60;
    this.ox = W / 2 - (this.cols * this.cs) / 2 + this.cs / 2;
    this.oy = 216 + this.cs / 2;
    this.addHearts(3);
    const g = this.add.graphics().setDepth(2);
    // (laser rows alternate with safe floor: green rows are always safe to stand on)
    const safe = (r) => r === 0 || r === this.rows - 1 || r % 2 === 0;
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) g.fillStyle(safe(r) ? 0x2a4a3a : (r + c) % 2 ? 0x1a1a3a : 0x14142e, 1).fillRect(this.ox + c * this.cs - this.cs / 2, this.oy + r * this.cs - this.cs / 2, this.cs - 2, this.cs - 2);
    this.addEmoji("💾", this.ox + 2 * this.cs, this.oy, 40).setDepth(4);
    // each row between the ends: a laser with its own rhythm
    this.lasers = [];
    for (let r = 1; r < this.rows - 1; r++) if (!safe(r)) this.lasers.push({ r, period: (2 + Math.random() * 1.2) / this.level, phase: Math.random() * 3, on: 0.38 });
    this.safeRow = this.rows - 1;
    this.laserG = this.add.graphics().setDepth(6);
    this.pos = { c: 2, r: this.rows - 1 };
    this.hero = this.addHeather(this.px(2), this.py(this.rows - 1), 46).setDepth(8);
    this.swipes({ onSwipe: (d) => this.move(d), top: 200 });
    this.buttons([["left", "⬅"], ["up", "⬆"], ["down", "⬇"], ["right", "➡"]], (d) => this.move(d), { y: H - 60, size: 66 });
    this.invuln = 0;
  }

  px(c) { return this.ox + c * this.cs; }
  py(r) { return this.oy + r * this.cs; }
  state(L) { const t = (this.clock + L.phase) % L.period / L.period; return t < L.on ? "on" : t < L.on + 0.18 ? "off" : t > 0.86 ? "warn" : "off"; }

  move(d) {
    if (!this.running || this.ended) return;
    const [dc, dr] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[d];
    const c = clamp(this.pos.c + dc, 0, this.cols - 1), r = clamp(this.pos.r + dr, 0, this.rows - 1);
    this.pos = { c, r }; step();
    if (!this.lasers.some((L) => L.r === r)) this.safeRow = r;
    this.tweens.add({ targets: this.hero, x: this.px(c), y: this.py(r), duration: 80 });
    if (r === 0) this.win("The Quantum Seed's vault!");
  }

  start() {}

  tick(dt, time) {
    const g = this.laserG.clear();
    for (const L of this.lasers) {
      const s = this.state(L), y = this.py(L.r);
      if (s === "on") { g.lineStyle(10, 0xff2a4a, 0.5).lineBetween(this.ox - 30, y, this.ox + this.cols * this.cs - 30, y); g.lineStyle(3, 0xffffff, 1).lineBetween(this.ox - 30, y, this.ox + this.cols * this.cs - 30, y); }
      else if (s === "warn") g.lineStyle(2, 0xff2a4a, Math.floor(this.clock * 14) % 2 ? 0.7 : 0.2).lineBetween(this.ox - 30, y, this.ox + this.cols * this.cs - 30, y);
      g.fillStyle(0xff2a4a, 1).fillCircle(this.ox - 34, y, 6).fillCircle(this.ox + this.cols * this.cs - 26, y, 6);
      if (s === "on" && this.pos.r === L.r && time >= this.invuln) {
        this.invuln = time + 800; zap();
        if (this.hurt("Alarm tripped!")) return;
        this.pos = { c: this.pos.c, r: this.safeRow }; // (back to the last safe row)
        this.hero.setPosition(this.px(this.pos.c), this.py(this.safeRow));
      }
    }
    blink(this, this.hero, time);
  }
}

// ======================================================================
// ICE SLIDE
// ======================================================================
export class RiftIceSlideScene extends RiftGame {
  constructor() { super("RiftIceSlideScene"); }
  backdropOpts() { return { groundY: H, props: false }; }

  build() {
    this.cols = 7; this.rows = 9; this.cs = 50;
    this.ox = W / 2 - (this.cols * this.cs) / 2 + this.cs / 2;
    this.oy = 212 + this.cs / 2;
    this.addHearts(3);
    this.movesText = label(this, W / 2, 186, "", 15, "#bfefff");
    this.layer = this.add.container(0, 0).setDepth(3);
    this.swipes({ onSwipe: (d) => this.slide(d), top: 200 });
    this.buttons([["left", "⬅"], ["up", "⬆"], ["down", "⬇"], ["right", "➡"]], (d) => this.slide(d), { y: H - 56, size: 64 });
    this.newBoard();
  }

  newBoard() {
    this.layer.removeAll(true);
    let best = 0;
    for (let tries = 0; tries < 400; tries++) {
      this.rocks = new Set();
      const n = 12 + Math.floor(Math.random() * 6);
      for (let k = 0; k < n; k++) this.rocks.add(`${Math.floor(Math.random() * this.cols)},${1 + Math.floor(Math.random() * (this.rows - 2))}`);
      this.start0 = { c: Math.floor(Math.random() * this.cols), r: this.rows - 1 };
      this.goal = { c: Math.floor(Math.random() * this.cols), r: 0 };
      best = this.solve();
      if (best >= 4 && best <= 9) break;
    }
    if (!best) { this.rocks = new Set(); best = this.solve() || 2; } // (never an impossible board)
    this.limit = best + 3;
    this.used = 0;
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      const isGoal = c === this.goal.c && r === this.goal.r;
      this.layer.add(this.add.rectangle(this.px(c), this.py(r), this.cs - 2, this.cs - 2, isGoal ? 0xf4f8ff : 0xbfe4f8).setStrokeStyle(1, 0x7ab0d8));
      if (this.rocks.has(`${c},${r}`)) this.layer.add(this.addEmoji("🪨", this.px(c), this.py(r), 44));
    }
    this.layer.add(this.addEmoji("💠", this.px(this.goal.c), this.py(this.goal.r), 38));
    this.pos = { ...this.start0 };
    this.hero?.destroy();
    this.hero = this.addHeather(this.px(this.pos.c), this.py(this.pos.r), 42).setDepth(8);
    this.movesText.setText(`Moves left: ${this.limit - this.used}`);
  }

  px(c) { return this.ox + c * this.cs; }
  py(r) { return this.oy + r * this.cs; }

  /** Slide from (c, r) one way: where she stops (on the goal, or before a rock or the edge). */
  slideFrom(c, r, [dc, dr]) {
    for (;;) {
      if (c === this.goal.c && r === this.goal.r) return { c, r };
      const nc = c + dc, nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= this.cols || nr >= this.rows || this.rocks.has(`${nc},${nr}`)) return { c, r };
      c = nc; r = nr;
    }
  }

  /** The fewest slides to the goal (0 if it can't be reached). */
  solve() {
    const seen = new Map([[`${this.start0.c},${this.start0.r}`, 0]]);
    const q = [this.start0];
    while (q.length) {
      const p = q.shift(), d = seen.get(`${p.c},${p.r}`);
      for (const v of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = this.slideFrom(p.c, p.r, v), k = `${n.c},${n.r}`;
        if (seen.has(k)) continue;
        if (n.c === this.goal.c && n.r === this.goal.r) return d + 1;
        seen.set(k, d + 1); q.push(n);
      }
    }
    return 0;
  }

  slide(d) {
    if (!this.running || this.ended || this.sliding) return;
    const v = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[d];
    const n = this.slideFrom(this.pos.c, this.pos.r, v);
    if (n.c === this.pos.c && n.r === this.pos.r) return tock();
    this.sliding = true; whoosh();
    const dist = Math.abs(n.c - this.pos.c) + Math.abs(n.r - this.pos.r);
    this.pos = n; this.used += 1;
    this.movesText.setText(`Moves left: ${this.limit - this.used}`);
    this.tweens.add({
      targets: this.hero, x: this.px(n.c), y: this.py(n.r), duration: 70 * dist, ease: "Quad.easeOut", onComplete: () => {
        this.sliding = false;
        if (n.c === this.goal.c && n.r === this.goal.r) return this.win("Across the ice!");
        if (this.used >= this.limit) {
          boom();
          if (this.hurt("The ice cracked under you!")) return;
          this.banner("The ice cracked! Try a new way", { size: 18, ms: 700, color: "#bfefff" });
          this.time.delayedCall(600, () => this.newBoard());
        }
      },
    });
  }

  start() {}
}

// ======================================================================
// THROW (coconuts)
// ======================================================================
export class RiftThrowScene extends RiftGame {
  constructor() { super("RiftThrowScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "arrow"; }
  keyArrow(dir, down) { if (down && dir === "up" && this.running && !this.ended) this.throwNut(this.arrowsHeld().x * 0.45, -1); }
  keyAction() { if (this.running && !this.ended) this.throwNut(this.arrowsHeld().x * 0.45, -1); }

  build() {
    this.bar = this.progressBar(152);
    this.hits = 0; this.ammo = this.def.ammo ?? 20;
    this.ammoText = label(this, W - 60, 182, "", 15);
    this.cx = W / 2; this.cdir = 1; this.hideT = 2; this.hidden = false;
    this.crab = this.addEmoji(this.def.target, this.cx, 320, 84).setDepth(6);
    this.shell = this.addEmoji(this.def.hide, this.cx, 330, 84).setDepth(7).setVisible(false);
    this.hero = this.addHeather(W / 2, 730, 60).setDepth(8);
    this.nuts = [];
    this.updateAmmo();
    let from = null;
    this.input.on("pointerdown", (p) => { if (p.y > 140) from = { x: p.x, y: p.y }; });
    this.input.on("pointerup", (p) => {
      if (!from || !this.running || this.ended) { from = null; return; }
      const dx = p.x - from.x, dy = p.y - from.y;
      from = null;
      if (dy > -30) return; // (an upward swipe throws)
      this.throwNut(dx, dy);
    });
    label(this, W / 2, H - 30, "Swipe up to throw", 13);
  }

  updateAmmo() { this.ammoText.setText(`🥥 × ${this.ammo}`); }

  throwNut(dx, dy) {
    if (this.ammo <= 0) return;
    this.ammo -= 1; this.updateAmmo(); flap();
    const L = Math.hypot(dx, dy);
    this.nuts.push({ x: W / 2, y: 690, vx: (dx / L) * 760, vy: (dy / L) * 760, sprite: this.addEmoji("🥥", W / 2, 690, 32).setDepth(9) });
  }

  start() {}

  tick(dt) {
    // the crab scuttles, and ducks into his shell now and then
    this.cx += this.cdir * (110 + this.hits * 8) * this.level * dt;
    if (this.cx > W - 50) this.cdir = -1; if (this.cx < 50) this.cdir = 1;
    this.hideT -= dt;
    if (this.hideT <= 0) { this.hidden = !this.hidden; this.hideT = this.hidden ? 0.9 + Math.random() * 0.7 : (1.6 + Math.random() * 1.4) / this.level; }
    this.crab.setPosition(this.cx, 320 + Math.abs(Math.sin(this.clock * 10)) * -6).setVisible(!this.hidden);
    this.shell.setPosition(this.cx, 330).setVisible(this.hidden);
    for (const n of this.nuts) {
      n.x += n.vx * dt; n.y += n.vy * dt;
      n.sprite.setPosition(n.x, n.y).setAngle(n.sprite.angle + 12);
      if (Math.hypot(n.x - this.cx, n.y - 320) < 46) {
        n.gone = true;
        if (this.hidden) { tock(); this.banner("Clonk!", { size: 18, y: 400, ms: 300 }); continue; }
        boom(); this.hits += 1; this.bar(this.hits / this.def.hits);
        this.crab.setTint(0xffaaaa); this.time.delayedCall(120, () => this.crab.clearTint());
        if (this.hits >= this.def.hits) return this.win("Bonk! The crab gives up!");
      }
      if (n.y < 130 || n.x < -30 || n.x > W + 30) n.gone = true;
    }
    this.nuts = this.nuts.filter((n) => { if (n.gone) n.sprite.destroy(); return !n.gone; });
    if (this.ammo <= 0 && !this.nuts.length && !this.ended) this.lose("Out of coconuts!");
  }
}

// ======================================================================
// SEARCH (a light in the dark)
// ======================================================================
export class RiftSearchScene extends RiftGame {
  constructor() { super("RiftSearchScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "drag"; }
  keyDrag() { return { x: this.lx, y: this.ly }; }
  keyAction() {
    const s = this.shadows.filter((q) => !q.dead && Math.hypot(q.x - this.lx, q.y - this.ly) < this.R).sort((a, b) => Math.hypot(a.x - this.lx, a.y - this.ly) - Math.hypot(b.x - this.lx, b.y - this.ly))[0];
    if (s) this.tap({ x: s.x, y: s.y });
  }

  /** Darkness with a soft round hole in the middle: moved so the hole sits on the light. */
  darkKey() {
    const key = "tl-dark";
    if (this.textures.exists(key)) return key;
    const w = W * 2 + 40, h = H * 2 + 40, tex = this.textures.createCanvas(key, w, h), ctx = tex.getContext();
    ctx.fillStyle = "rgba(5,3,12,0.96)"; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "destination-out";
    const g = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, this.R + 14);
    g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.75, "rgba(0,0,0,.95)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(w / 2, h / 2, this.R + 14, 0, Math.PI * 2); ctx.fill();
    tex.refresh();
    return key;
  }

  build() {
    this.addHearts(3);
    this.bar = this.progressBar(152, 0xfff2a8);
    this.kills = 0;
    this.lx = W / 2; this.ly = 480; this.R = 110;
    this.shadows = []; this.spawnIn = 0.8;
    this.dark = this.add.image(this.lx, this.ly, this.darkKey()).setDepth(40);
    this.ring = this.add.circle(this.lx, this.ly, this.R).setStrokeStyle(2, 0xfff2a8, 0.35).setDepth(41);
    this.hero = this.addHeather(W / 2, 770, 50).setDepth(45);
    this.input.on("pointerdown", (p) => this.tap(p));
    this.input.on("pointermove", (p) => { if (p.isDown && p.y > 140) { this.lx = p.x; this.ly = p.y; } });
    label(this, W / 2, 196, "Drag your light through the dark. Tap a shadow in the light!", 12, "#fff2a8").setDepth(61);
  }

  tap(p) {
    if (!this.running || this.ended || p.y < 140) return; // (a shadow only counts if it's already in the light)
    const s = this.shadows.find((q) => !q.dead && Math.hypot(q.x - p.x, q.y - p.y) < 40 && Math.hypot(q.x - this.lx, q.y - this.ly) < this.R);
    if (!s) return;
    s.dead = true; zap(); this.kills += 1; this.bar(this.kills / this.def.kills);
    this.tweens.add({ targets: s.sprite, scale: 0, alpha: 0, duration: 200, onComplete: () => s.sprite.destroy() });
    if (this.kills >= this.def.kills) this.win("Every echo banished!");
  }

  start() {}

  tick(dt) {
    this.spawnIn -= dt;
    if (this.spawnIn <= 0 && this.shadows.filter((s) => !s.dead).length < 4) {
      this.spawnIn = (1.1 + Math.random() * 0.6) / this.level;
      const x = 40 + Math.random() * (W - 80), y = 230 + Math.random() * 360;
      // (each one creeps toward Heather; its red eyes glow through the dark so you can see it coming)
      const eyes = this.add.container(x, y, [this.add.circle(-7, -4, 3.5, 0xff3a4a), this.add.circle(7, -4, 3.5, 0xff3a4a)]).setDepth(42).setAlpha(0.9);
      this.shadows.push({ x, y, speed: (60 + Math.random() * 25) * this.level, sprite: this.addEmoji(this.def.enemy, x, y, 54).setDepth(30).setAlpha(0.85), eyes });
    }
    const hx = this.hero.x, hy = this.hero.y;
    for (const s of this.shadows) {
      if (s.dead) continue;
      const dx = hx - s.x, dy = hy - s.y, d = Math.hypot(dx, dy);
      s.x += (dx / d) * s.speed * dt; s.y += (dy / d) * s.speed * dt;
      const wob = Math.sin(this.clock * 3 + s.speed) * 6;
      s.sprite.setPosition(s.x + wob, s.y); s.eyes.setPosition(s.x + wob, s.y);
      if (d < 36) { s.dead = true; s.sprite.destroy(); s.eyes.destroy(); if (this.hurt("A shadow echo reached you!")) return; }
    }
    this.shadows = this.shadows.filter((s) => { if (s.dead && s.eyes.active) s.eyes.destroy(); return !s.dead || s.sprite.active; });
    this.dark.setPosition(this.lx, this.ly);
    this.ring.setPosition(this.lx, this.ly);
  }
}

// ======================================================================
// DEFLECT (swipe toward each bolt)
// ======================================================================
const CANNONS = { left: [80, 300], up: [195, 270], right: [310, 300] };
const COLORS = { left: 0x2ae8ff, up: 0xffe02a, right: 0xff7af0 };
export class RiftDeflectScene extends RiftGame {
  constructor() { super("RiftDeflectScene"); }

  build() {
    this.addHearts(3);
    this.bar = this.progressBar(152, 0xff7af0);
    this.hits = 0;
    this.foe = this.addEmoji(this.def.foe, W / 2, 250, 130).setDepth(5);
    for (const [d, [x, y]] of Object.entries(CANNONS)) this.add.circle(x, y, 14, COLORS[d]).setStrokeStyle(4, 0x1d1a14).setDepth(6);
    this.HX = W / 2; this.HY = 680;
    this.add.circle(this.HX, this.HY, 96).setStrokeStyle(4, 0xffffff, 0.35).setDepth(4);
    this.hero = this.addHeather(this.HX, this.HY, 70).setDepth(8);
    this.bolts = []; this.boltIn = 1.2;
    this.swipes({ onSwipe: (d) => this.swing(d), onTap: (p) => this.tapBolt(p), top: 140 });
    label(this, W / 2, H - 30, "Tap each bolt (or swipe toward it) to knock it back!", 13);
  }

  swing(d) {
    if (!this.running || this.ended) return;
    const near = this.bolts.filter((b) => !b.back && b.f > 0.55).sort((a, b) => b.f - a.f)[0];
    if (!near) return tock();
    if (near.dir !== d) { near.gone = true; if (this.hurt("Wrong way! Zapped!")) return; return; }
    near.back = true; note(880, 0.1); this.cameras.main.flash(60, 255, 255, 255);
  }

  /** A tap on (or right by) a bolt knocks it back. */
  tapBolt(p) {
    if (!this.running || this.ended) return;
    const b = this.bolts.filter((q) => !q.back && !q.gone && Math.hypot(q.sprite.x - p.x, q.sprite.y - p.y) < 46).sort((a, c) => c.f - a.f)[0];
    if (!b) return tock();
    b.back = true; note(880, 0.1); this.cameras.main.flash(60, 255, 255, 255);
  }

  start() {}

  tick(dt) {
    this.boltIn -= dt;
    if (this.boltIn <= 0) {
      this.boltIn = Math.max(0.7, (1.6 - this.hits * 0.05) / this.level);
      const dir = pick(Object.keys(CANNONS));
      this.bolts.push({ dir, f: 0, sprite: this.add.circle(...CANNONS[dir], 13, COLORS[dir]).setStrokeStyle(3, 0xffffff).setDepth(9) });
      zap();
    }
    for (const b of this.bolts) {
      const [sx, sy] = CANNONS[b.dir];
      if (b.back) {
        b.f -= dt * 2.6;
        if (b.f <= 0) { b.gone = true; boom(); this.hits += 1; this.bar(this.hits / this.def.hits); this.foe.setTint(0xffffff); this.time.delayedCall(90, () => this.foe.clearTint()); if (this.hits >= this.def.hits) return this.win("The mech's core is fried!"); }
      } else {
        b.f += dt * 0.75 * this.level;
        if (b.f >= 1) { b.gone = true; if (this.hurt("Zapped!")) return; continue; }
      }
      b.sprite.setPosition(sx + (this.HX - sx) * b.f * 0.86, sy + (this.HY - sy) * b.f * 0.86);
    }
    this.bolts = this.bolts.filter((b) => { if (b.gone) b.sprite.destroy(); return !b.gone; });
  }
}

// ======================================================================
// SURF (hold to rise)
// ======================================================================
export class RiftSurfScene extends RiftGame {
  constructor() { super("RiftSurfScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "tap"; }
  backdropOpts() { return { groundY: H, props: false }; }

  build() {
    // under: a dive (the sea all round, the surface and sea floor just stop you); otherwise a surf on a wave
    this.under = !!this.def.under;
    this.TOP = this.under ? 230 : 290; this.BOTTOM = this.under ? 740 : 720;
    if (!this.under) {
      const g = this.add.graphics().setDepth(1);
      g.fillGradientStyle(0x7ae8ff, 0x7ae8ff, 0x1a5ab0, 0x1a5ab0, 1).fillRect(0, this.TOP - 40, W, this.BOTTOM - this.TOP + 80);
      g.fillStyle(0xffffff, 0.9).fillRect(0, this.TOP - 40, W, 14); // the lip
      g.fillStyle(0xffffff, 0.6).fillRect(0, this.BOTTOM + 20, W, 30); // the whitewater
    }
    this.addHearts(3);
    this.bar = this.progressBar(152);
    this.tricks = 0;
    this.trickText = label(this, W - 50, 186, this.def.under ? "🫧 0" : "🌊 0", 15);
    this.y = 500; this.vy = 0; this.holding = false;
    this.hero = this.addHeather(110, this.y, 54).setDepth(10);
    this.items = []; this.spawnIn = 1; this.invuln = 0;
    this.total = this.def.goal * 0.5;
    this.input.on("pointerdown", (p) => { if (p.y > 140) this.holding = true; });
    this.input.on("pointerup", () => { this.holding = false; });
    label(this, W / 2, H - 30, this.under ? "Hold to swim up, let go to sink" : "Hold to ride up the wave, let go to drop", 13);
  }

  start() {}

  tick(dt, time) {
    this.vy += (this.holding ? (this.under ? -650 : -900) : this.under ? 420 : 700) * dt;
    this.vy = clamp(this.vy, this.under ? -280 : -420, this.under ? 280 : 420);
    this.y += this.vy * dt;
    if (this.under && (this.y < this.TOP || this.y > this.BOTTOM)) { this.y = clamp(this.y, this.TOP, this.BOTTOM); this.vy = 0; } // (just bumps the surface / the sand)
    else if (this.y < this.TOP || this.y > this.BOTTOM) {
      this.y = clamp(this.y, this.TOP, this.BOTTOM); this.vy = 0;
      if (time >= this.invuln) { this.invuln = time + 1000; boom(); if (this.hurt(this.y <= this.TOP ? "Went over the lip!" : "Wiped out in the whitewater!")) return; }
    }
    this.hero.setY(this.y).setAngle(this.vy * 0.05);
    blink(this, this.hero, time);
    this.bar(this.clock / this.total);
    if (this.clock >= this.total) return this.win(this.under ? "Through the shipwreck!" : `${this.tricks} tricks!`);
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnIn = (0.7 + Math.random() * 0.5) / this.level;
      const good = Math.random() < 0.4;
      const y = this.TOP + 30 + Math.random() * (this.BOTTOM - this.TOP - 60);
      this.items.push({ x: W + 30, y, good, sprite: this.addEmoji(good ? (this.under ? "🫧" : "🌊") : pick(this.def.obstacles), W + 30, y, good ? 40 : 48).setDepth(8) });
    }
    for (const it of this.items) {
      it.x -= (this.under ? 210 : 260) * this.level * dt;
      it.sprite.setX(it.x);
      if (it.done || Math.abs(it.x - 110) > 30 || Math.abs(it.y - this.y) > 34) continue;
      it.done = true;
      if (it.good) { it.sprite.destroy(); this.tricks += 1; this.trickText.setText(`${this.under ? "🫧" : "🌊"} ${this.tricks}`); chime(); this.banner(pick(this.under ? ["Fresh air!", "Bubbles!", "Blub!"] : ["Rad!", "Tubular!", "Hang ten!"]), { size: 18, y: 250, ms: 300, color: "#9ff4ea" }); }
      else if (time >= this.invuln) { this.invuln = time + 1000; if (this.hurt(this.under ? "Ouch! Stung!" : "Hit a rock!")) return; }
    }
    this.items = this.items.filter((it) => { if (it.x < -40 || (it.done && it.good)) { if (it.sprite.active) it.sprite.destroy(); return false; } return true; });
  }
}
