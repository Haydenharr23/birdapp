// A Tear Through Timelines: the Rift Engine (the level before the first timeline).
//   RiftSuitScene   — find the space suit's six parts, scattered around the castle hall
//   RiftWiringScene — outside, in space: plug each wire into the socket of its colour
//   RiftCoordsScene — outside, in space: dial in the coordinates of each blinking star

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../../src/game/config.js";
import { FONT } from "../../src/game/ui/Common.js";
import { chime, pop, tock, warn, zap } from "../../src/game/ui/Sfx.js";
import { emojiTex } from "../RiftArt.js";
import RiftGame, { clamp, fit, pick } from "../RiftBase.js";

const label = (scene, x, y, text, size = 16, color = "#ffffff") =>
  scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: "bold", color, stroke: "#000", strokeThickness: 4, align: "center" }).setOrigin(0.5).setDepth(60);
const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Outside the castle: stars, the castle's dark walls, a planet. */
function spaceBackdrop(scene) {
  const g = scene.add.graphics().setDepth(1);
  g.fillGradientStyle(0x05030c, 0x05030c, 0x1a1040, 0x1a1040, 1).fillRect(0, 0, W, H);
  for (let k = 0; k < 140; k++) g.fillStyle([0xffffff, 0xbfe8ff, 0xd8b8ff][k % 3], Math.random() * 0.8 + 0.2).fillCircle(Math.random() * W, Math.random() * H, Math.random() * 1.6 + 0.3);
  g.fillStyle(0x9a6aff, 0.18).fillEllipse(300, 220, 260, 90);
  g.fillStyle(0x6a4ab8, 1).fillCircle(330, 300, 38).fillStyle(0x8a6ad8, 1).fillCircle(320, 290, 30);
  g.lineStyle(3, 0xd8b8ff, 0.6).strokeEllipse(330, 300, 110, 22);
  // the castle wall, from outside
  g.fillStyle(0x2a2238, 1).fillRect(0, H - 150, W, 150);
  for (let x = 0; x < W; x += 44) g.fillRect(x, H - 172, 26, 24);
  g.lineStyle(1.5, 0x16121e, 0.8);
  for (let y = H - 150; y < H; y += 26) g.lineBetween(0, y, W, y);
  return g;
}

/** An oxygen bar (space!) that drains; returns { left() }. */
function oxygen(scene, seconds) {
  const bar = scene.progressBar(152, 0x7ad8ff);
  scene.add.text(30, 166, "O₂", { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: "#bfe8ff", stroke: "#000", strokeThickness: 3 }).setDepth(60);
  scene.o2 = seconds; scene.o2Max = seconds;
  bar(1);
  return { tick: (dt) => { scene.o2 = Math.max(0, scene.o2 - dt); bar(scene.o2 / scene.o2Max); return scene.o2 <= 0; }, waste: (s) => { scene.o2 = Math.max(0, scene.o2 - s); scene.cameras.main.flash(120, 255, 60, 60); warn(); } };
}

// ======================================================================
// SUIT (find the parts around the castle hall)
// ======================================================================
const HALL_W = W * 3; // the hall is three screens wide: drag to look around
const JUNK = ["📚", "🕯️", "🏺", "🪑", "🧪", "🗝️", "🧹", "🪞", "📦", "🕸️", "🦴", "🍷", "🧺", "🪣", "📜", "🧸", "🔮", "🪆", "🧶", "🛡️", "⚱️", "🪔"];
const PART_NAMES = { "🪖": "helmet", "🦺": "suit", "🧤": "gloves", "🥾": "boots", "🎒": "air pack", "🧯": "oxygen tank" };

export class RiftSuitScene extends RiftGame {
  constructor() { super("RiftSuitScene"); }
  backdropOpts() { return { groundY: H, props: false }; }

  build() {
    this.limit = 100 / this.level; this.left = this.limit;
    this.bar = this.progressBar(152, 0xffe680);
    this.world = this.add.container(0, 0).setDepth(5);
    this.offset = 0;
    this.drawHall();
    // the parts and the clutter, each in its own spot: nothing sits on top of anything else
    this.things = [];
    const placed = [];
    const spotFor = (r, xFrom = 30, xTo = HALL_W - 30) => {
      for (let tries = 0; tries < 400; tries++) {
        const x = xFrom + r + Math.random() * (xTo - xFrom - 2 * r), y = 310 + r + Math.random() * (400 - 2 * r);
        if (placed.every((o) => Math.hypot(o.x - x, o.y - y) >= o.r + r + 8)) { placed.push({ x, y, r }); return { x, y }; }
      }
      return null; // (no room left: leave it out)
    };
    this.parts = this.def.parts;
    this.found = new Set();
    // the parts first, one in each sixth of the hall, so they're spread along it
    shuffle([...Array(6).keys()]).forEach((slot, k) => {
      const e = this.parts[k];
      const at = spotFor(24, slot * (HALL_W / 6), (slot + 1) * (HALL_W / 6));
      if (!at) return;
      const img = this.addEmoji(e, at.x, at.y, 36).setAngle((Math.random() - 0.5) * 50).setAlpha(0.95);
      this.world.add(img);
      this.things.push({ x: at.x, y: at.y, r: 22, img, part: e });
    });
    // then the clutter, in the spaces between
    for (let k = 0; k < 44; k++) {
      const size = 38 + Math.random() * 22;
      const at = spotFor(size / 2);
      if (!at) break;
      const img = this.addEmoji(pick(JUNK), at.x, at.y, size).setAngle((Math.random() - 0.5) * 40);
      this.world.add(img);
      this.things.push({ x: at.x, y: at.y, r: size / 2, img, part: false });
    }
    // the checklist: a silhouette of each part
    this.list = this.parts.map((e, k) => {
      const x = 48 + k * 59, y = H - 54;
      this.add.rectangle(x, y, 52, 52, 0x000000, 0.45).setStrokeStyle(2, 0xffe680, 0.6).setDepth(60);
      return fit(this.add.image(x, y, emojiTex(this, e, 96)), 40).setTintFill(0x2a2238).setDepth(61);
    });
    this.hint = label(this, W / 2, 196, "◀  drag to look around  ▶", 13, "#ffe680");
    // drag to pan; a tap (barely moved) picks
    let down = null;
    this.input.on("pointerdown", (p) => { if (p.y > 140 && p.y < H - 90) down = { x: p.x, y: p.y, off: this.offset, moved: 0 }; });
    this.input.on("pointermove", (p) => {
      if (!down || !p.isDown) return;
      down.moved = Math.max(down.moved, Math.abs(p.x - down.x));
      this.offset = clamp(down.off + (p.x - down.x), -(HALL_W - W), 0);
      this.world.setX(this.offset);
    });
    this.input.on("pointerup", (p) => { if (down && down.moved < 12) this.pick(p); down = null; });
  }

  drawHall() {
    const g = this.add.graphics();
    g.fillGradientStyle(0x1e1630, 0x1e1630, 0x0c0818, 0x0c0818, 1).fillRect(0, 0, HALL_W, H);
    for (let y = 200; y < 740; y += 36) for (let x = (y / 36) % 2 ? -32 : 0; x < HALL_W; x += 64) g.lineStyle(1.5, 0x2e2640, 0.8).strokeRect(x, y, 64, 36);
    g.fillStyle(0x16121e, 1).fillRect(0, 740, HALL_W, H - 740);
    for (let k = 0; k < 6; k++) { // windows of galaxies along the wall
      const x = 100 + k * 190;
      g.fillStyle(0x05030c, 1).fillRoundedRect(x - 34, 220, 68, 110, { tl: 34, tr: 34, bl: 2, br: 2 });
      for (let j = 0; j < 14; j++) g.fillStyle(0xffffff, Math.random()).fillCircle(x - 28 + Math.random() * 56, 232 + Math.random() * 90, 1.2);
    }
    this.world.add(g);
  }

  pick(p) {
    if (!this.running || this.ended) return;
    const wx = p.x - this.offset, wy = p.y;
    // the part nearest the finger wins over clutter
    const near = this.things.filter((t) => !t.gone && Math.hypot(t.x - wx, t.y - wy) < t.r + 14).sort((a, b) => (b.part ? 1 : 0) - (a.part ? 1 : 0))[0];
    if (!near) return;
    if (!near.part) {
      tock();
      this.left = Math.max(0, this.left - 3);
      this.tweens.add({ targets: near.img, angle: near.img.angle + 20, duration: 80, yoyo: true });
      this.banner("Just junk! −3s", { size: 16, y: p.y - 40, ms: 300, color: "#ff9a8a" });
      return;
    }
    near.gone = true;
    chime();
    const k = this.parts.indexOf(near.part);
    this.found.add(near.part);
    const slot = this.list[k];
    // it flies down into the checklist
    this.world.remove(near.img);
    near.img.setPosition(p.x, p.y).setDepth(70);
    this.tweens.add({ targets: near.img, x: slot.x, y: slot.y, scale: near.img.scale * 1.15, duration: 420, ease: "Cubic.easeIn", onComplete: () => { near.img.destroy(); slot.clearTint(); pop(); } });
    this.banner(`Found the ${PART_NAMES[near.part] ?? "part"}!`, { size: 18, y: 380, ms: 450, color: "#ffe680" });
    if (this.found.size >= this.parts.length) this.time.delayedCall(600, () => this.win("Suited up!"));
  }

  start() { this.tweens.add({ targets: this.hint, alpha: 0.3, duration: 700, yoyo: true, repeat: 4 }); }

  tick(dt) {
    this.left -= dt;
    this.bar(this.left / this.limit);
    if (this.left <= 0) this.lose("Out of time! The parts are still scattered.");
  }
}

// ======================================================================
// WIRING (match the colours)
// ======================================================================
const WIRES = [[0xff4a4a, "red"], [0x4ab0ff, "blue"], [0xffe02a, "yellow"], [0x6ae84a, "green"], [0xff7af0, "pink"], [0xff9a2a, "orange"]];

export class RiftWiringScene extends RiftGame {
  constructor() { super("RiftWiringScene"); }
  backdropOpts() { return { groundY: H, props: false }; }

  build() {
    spaceBackdrop(this);
    this.air = oxygen(this, 75 / this.level);
    this.panelN = 0;
    this.layer = this.add.container(0, 0).setDepth(10);
    this.lineG = this.add.graphics().setDepth(20);
    this.dragG = this.add.graphics().setDepth(21);
    this.hero = this.addHeather(W / 2, H - 200, 56).setDepth(30);
    this.panelText = label(this, W / 2, 196, "", 14, "#bfe8ff");
    this.input.on("pointerdown", (p) => this.grab(p));
    this.input.on("pointermove", (p) => { if (this.held && p.isDown) this.drawDrag(p); });
    this.input.on("pointerup", (p) => this.drop(p));
    this.newPanel();
  }

  newPanel() {
    this.layer.removeAll(true);
    this.lineG.clear();
    const n = this.def.panels[this.panelN];
    this.panelText.setText(`Panel ${this.panelN + 1} of ${this.def.panels.length}`);
    const top = 250, gap = Math.min(70, 380 / n);
    const g = this.add.graphics();
    g.fillStyle(0x2a3040, 0.95).fillRoundedRect(30, top - 40, W - 60, gap * n + 40, 14).lineStyle(4, 0x8a9ab0, 1).strokeRoundedRect(30, top - 40, W - 60, gap * n + 40, 14);
    for (const [x, y] of [[44, top - 26], [W - 44, top - 26], [44, top + gap * n - 14], [W - 44, top + gap * n - 14]]) g.fillStyle(0x8a9ab0, 1).fillCircle(x, y, 4); // bolts
    this.layer.add(g);
    const colours = shuffle(WIRES).slice(0, n);
    const right = shuffle(colours);
    this.left = colours.map(([c, name], k) => ({ c, name, x: 70, y: top + k * gap, done: false }));
    this.right = right.map(([c, name], k) => ({ c, name, x: W - 70, y: top + k * gap }));
    for (const end of [...this.left, ...this.right]) {
      const s = this.add.circle(end.x, end.y, 16, end.c).setStrokeStyle(4, 0x1d1a14);
      this.layer.add(s);
      // a frayed stub of wire
      const stub = this.add.rectangle(end.x + (end.x < W / 2 ? -26 : 26), end.y, 26, 10, end.c).setStrokeStyle(2, 0x1d1a14);
      this.layer.add(stub);
    }
  }

  grab(p) {
    if (!this.running || this.ended) return;
    this.held = this.left.find((w) => !w.done && Math.hypot(w.x - p.x, w.y - p.y) < 34) ?? null;
    if (this.held) { tock(); this.drawDrag(p); }
  }

  drawDrag(p) {
    const w = this.held;
    this.dragG.clear().lineStyle(9, 0x1d1a14, 1).lineBetween(w.x, w.y, p.x, p.y).lineStyle(6, w.c, 1).lineBetween(w.x, w.y, p.x, p.y);
  }

  drop(p) {
    const w = this.held;
    this.held = null;
    this.dragG.clear();
    if (!w || !this.running || this.ended) return;
    const to = this.right.find((r) => Math.hypot(r.x - p.x, r.y - p.y) < 38);
    if (!to) return;
    if (to.c !== w.c) {
      zap();
      this.air.waste(6);
      this.banner("Zzzt! Wrong plug!", { size: 18, y: p.y - 40, ms: 400, color: "#ff9a8a" });
      return;
    }
    w.done = true; to.done = true;
    pop();
    // a sagging wire from end to end
    const g = this.lineG, midX = W / 2, midY = (w.y + to.y) / 2 + 30;
    const curve = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(w.x, w.y), new Phaser.Math.Vector2(midX, midY), new Phaser.Math.Vector2(to.x, to.y));
    g.lineStyle(9, 0x1d1a14, 1); curve.draw(g, 24);
    g.lineStyle(6, w.c, 1); curve.draw(g, 24);
    if (this.left.every((x) => x.done)) {
      chime();
      this.cameras.main.flash(200, 190, 230, 255);
      this.panelN += 1;
      if (this.panelN >= this.def.panels.length) return this.win("The wiring is fixed!");
      this.banner("Panel fixed!", { size: 24, y: 420, ms: 600, color: "#bfe8ff" });
      this.time.delayedCall(700, () => !this.ended && this.newPanel());
    }
  }

  start() {}
  tick(dt) {
    this.hero.setY(H - 200 + Math.sin(this.clock * 1.4) * 8).setAngle(Math.sin(this.clock * 0.9) * 6); // (floating in zero gravity)
    if (this.air.tick(dt)) this.lose("Out of oxygen! Back inside, quick!");
  }
}

// ======================================================================
// COORDS (dial in each star)
// ======================================================================
const CHART = { x: 45, y: 210, s: 300, n: 10 }; // a 10 × 10 star chart

export class RiftCoordsScene extends RiftGame {
  constructor() { super("RiftCoordsScene"); }
  backdropOpts() { return { groundY: H, props: false }; }

  build() {
    spaceBackdrop(this);
    this.air = oxygen(this, 80 / this.level);
    this.round = 0;
    this.val = { x: 0, y: 0, z: 1 };
    // the chart
    const g = this.add.graphics().setDepth(5);
    g.fillStyle(0x0a1830, 0.95).fillRoundedRect(CHART.x - 14, CHART.y - 14, CHART.s + 28, CHART.s + 28, 12).lineStyle(3, 0x4ab0ff, 0.9).strokeRoundedRect(CHART.x - 14, CHART.y - 14, CHART.s + 28, CHART.s + 28, 12);
    const cell = CHART.s / CHART.n;
    for (let k = 0; k <= CHART.n; k++) {
      g.lineStyle(1, 0x4ab0ff, k % 5 ? 0.18 : 0.4).lineBetween(CHART.x + k * cell, CHART.y, CHART.x + k * cell, CHART.y + CHART.s).lineBetween(CHART.x, CHART.y + k * cell, CHART.x + CHART.s, CHART.y + k * cell);
    }
    for (let k = 0; k < CHART.n; k++) {
      this.add.text(CHART.x + (k + 0.5) * cell, CHART.y + CHART.s + 4, String(k), { fontFamily: FONT, fontSize: "10px", color: "#7ab8e8" }).setOrigin(0.5, 0).setDepth(6);
      this.add.text(CHART.x - 4, CHART.y + (k + 0.5) * cell, String(k), { fontFamily: FONT, fontSize: "10px", color: "#7ab8e8" }).setOrigin(1, 0.5).setDepth(6);
    }
    for (let k = 0; k < 40; k++) g.fillStyle(0xffffff, Math.random() * 0.6 + 0.2).fillCircle(CHART.x + Math.random() * CHART.s, CHART.y + Math.random() * CHART.s, Math.random() * 1.6 + 0.4); // decoy stars
    this.targetG = this.add.graphics().setDepth(7);
    this.crossG = this.add.graphics().setDepth(8);
    this.roundText = label(this, W / 2, 190, "", 14, "#bfe8ff");
    // the dials: X, Y, Z
    this.dials = ["x", "y", "z"].map((axis, k) => {
      const x = 75 + k * 100, y = 640;
      this.add.rectangle(x, y, 70, 52, 0x0a1830, 0.95).setStrokeStyle(3, 0x4ab0ff).setDepth(10);
      this.add.text(x, y - 46, axis.toUpperCase(), { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#bfe8ff" }).setOrigin(0.5).setDepth(10);
      const t = this.add.text(x, y, "0", { fontFamily: FONT, fontSize: "30px", fontStyle: "bold", color: "#ffffff" }).setOrigin(0.5).setDepth(11);
      const arrow = (dy, glyph, dir) => {
        const b = this.add.text(x + 52, y + dy, glyph, { fontFamily: FONT, fontSize: "22px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b", padding: { x: 8, y: 2 } }).setOrigin(0.5).setDepth(11).setInteractive({ useHandCursor: true });
        b.on("pointerdown", () => this.turn(axis, dir));
      };
      arrow(-16, "▲", 1); arrow(16, "▼", -1);
      return { axis, t };
    });
    const lock = this.add.text(W / 2, 720, "🔒 LOCK", { fontFamily: FONT, fontSize: "22px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#8affc0", padding: { x: 22, y: 10 } }).setOrigin(0.5).setDepth(11).setInteractive({ useHandCursor: true });
    lock.on("pointerdown", () => this.lock());
    this.hero = this.addHeather(W - 40, 560, 44).setDepth(12);
    this.newTarget();
  }

  newTarget() {
    this.target = { x: Math.floor(Math.random() * CHART.n), y: Math.floor(Math.random() * CHART.n), z: 1 + Math.floor(Math.random() * 5) };
    this.roundText.setText(`Star ${this.round + 1} of ${this.def.rounds}`);
    this.redraw();
  }

  turn(axis, dir) {
    if (!this.running || this.ended) return;
    tock();
    const max = axis === "z" ? 5 : CHART.n - 1, min = axis === "z" ? 1 : 0;
    let v = this.val[axis] + dir;
    if (v > max) v = min; if (v < min) v = max;
    this.val[axis] = v;
    this.redraw();
  }

  pos(x, y) { const cell = CHART.s / CHART.n; return [CHART.x + (x + 0.5) * cell, CHART.y + (CHART.n - 1 - y + 0.5) * cell]; } // (Y counts up from the bottom)

  redraw() {
    this.dials.forEach((d) => d.t.setText(String(this.val[d.axis])));
    const [cx, cy] = this.pos(this.val.x, this.val.y);
    this.crossG.clear().lineStyle(2, 0x8affc0, 0.9).lineBetween(cx, CHART.y, cx, CHART.y + CHART.s).lineBetween(CHART.x, cy, CHART.x + CHART.s, cy);
    this.crossG.lineStyle(3, 0x8affc0, 1).strokeCircle(cx, cy, 6 + this.val.z * 6);
  }

  lock() {
    if (!this.running || this.ended) return;
    const t = this.target, v = this.val;
    if (t.x === v.x && t.y === v.y && t.z === v.z) {
      chime();
      this.cameras.main.flash(200, 190, 230, 255);
      this.round += 1;
      if (this.round >= this.def.rounds) return this.win("Coordinates locked: Ancient Egypt!");
      this.banner("Locked on!", { size: 24, y: 420, ms: 600, color: "#8affc0" });
      this.time.delayedCall(500, () => !this.ended && this.newTarget());
    } else {
      zap();
      this.air.waste(8);
      const off = t.x !== v.x || t.y !== v.y ? "Wrong spot!" : "Wrong ring size!";
      this.banner(`${off} −8s O₂`, { size: 18, y: 420, ms: 500, color: "#ff9a8a" });
    }
  }

  start() {}
  tick(dt) {
    // the target star blinks, with its ring
    const [tx, ty] = this.pos(this.target.x, this.target.y);
    const on = Math.floor(this.clock * 3) % 2;
    this.targetG.clear().fillStyle(0xffe680, on ? 1 : 0.45).fillCircle(tx, ty, 5).lineStyle(2, 0xffe680, on ? 0.9 : 0.4).strokeCircle(tx, ty, 6 + this.target.z * 6);
    this.hero.setY(560 + Math.sin(this.clock * 1.4) * 8).setAngle(Math.sin(this.clock * 0.9) * 6);
    if (this.air.tick(dt)) this.lose("Out of oxygen! Back inside, quick!");
  }
}
