// A Tear Through Timelines: more puzzle mini-games, each one its own kind of game.
//   RiftTumblerScene  — tap when each sliding tumbler lines up with its notch (Pyramid Door Lock)
//   RiftPairsScene    — flip tiles two at a time to find matching pairs (Hieroglyph Floor)
//   RiftRhythmScene   — notes slide down to the icicles: tap in time (Silent Icicles)
//   RiftBeamScene     — tap mirrors to turn them and bounce the sunbeam to the seal (Sunbeam Mirrors)
//   RiftSlideScene    — slide the tiles back into the picture (Circuit Hack)
//   RiftAssembleScene — drag each part onto its place on the armour stand (Gladiator Gear)
//   RiftStackScene    — tap to drop each sliding layer and build the tower (Sandcastle Sculpt)

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../../src/game/config.js";
import { FONT } from "../../src/game/ui/Common.js";
import { boom, chime, note, pop, tick as tickSfx, tock, zap } from "../../src/game/ui/Sfx.js";
import RiftGame, { STORY_FONT, clamp, fit, pick } from "../RiftBase.js";

const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const label = (scene, x, y, text, size = 16, color = "#ffffff") =>
  scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: "bold", color, stroke: "#000", strokeThickness: 4, align: "center" }).setOrigin(0.5).setDepth(60);

// ======================================================================
// TUMBLER LOCK
// ======================================================================
export class RiftTumblerScene extends RiftGame {
  constructor() { super("RiftTumblerScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "tap"; }

  build() {
    this.n = this.def.tumblers ?? 5;
    this.addHearts(3);
    this.bars = [];
    const g = this.add.graphics().setDepth(4);
    g.fillStyle(this.look.dark, 0.85).fillRoundedRect(28, 220, W - 56, this.n * 78 + 30, 16).lineStyle(4, 0xe8c25a).strokeRoundedRect(28, 220, W - 56, this.n * 78 + 30, 16);
    for (let i = 0; i < this.n; i++) {
      const y = 260 + i * 78;
      const track = this.add.rectangle(W / 2, y, 300, 34, 0x5a4020).setStrokeStyle(3, 0x1d1a14).setDepth(5);
      const notch = this.add.rectangle(0, y, 10, 40, 0xffe680, 0.85).setStrokeStyle(3, 0x1d1a14).setDepth(6);
      const pin = this.add.rectangle(0, y, 14, 46, 0xd8d0c0).setStrokeStyle(3, 0x1d1a14).setDepth(7);
      const bar = { y, track, notch, pin, done: false, speed: (2.1 + i * 0.35) * this.level, phase: Math.random() * 6 };
      this.placeNotch(bar, i);
      this.bars.push(bar);
    }
    this.at = 0;
    this.status = label(this, W / 2, 200, "Tap when the pin is in the gold notch!", 14, this.look.accent);
    this.input.on("pointerdown", (p) => { if (p.y > 120) this.tap(); });
  }

  placeNotch(bar, i) {
    bar.w = Math.max(18, (58 - i * 6) / this.level);
    bar.cx = 80 + Math.random() * (W - 160);
    bar.notch.setPosition(bar.cx, bar.y).setSize(bar.w, 40);
  }

  start() {}

  tap() {
    if (!this.running || this.ended) return;
    const bar = this.bars[this.at];
    if (Math.abs(bar.x - bar.cx) <= bar.w / 2 + 4) {
      bar.done = true; note(520 + this.at * 90, 0.18);
      bar.pin.setFillStyle(0xffe680); bar.pin.setX(bar.cx);
      this.cameras.main.shake(80, 0.004);
      this.at += 1;
      if (this.at >= this.n) { boom(); this.win("The door grinds open!"); }
    } else {
      tock();
      if (this.hurt("The tumblers slid back!")) return;
      this.placeNotch(bar, this.at);
    }
  }

  tick() {
    this.bars.forEach((b, i) => {
      if (b.done) return;
      b.x = W / 2 + Math.sin(this.clock * b.speed + b.phase) * 140;
      b.pin.setX(b.x).setAlpha(i === this.at ? 1 : 0.45);
    });
  }
}

// ======================================================================
// PAIRS
// ======================================================================
export class RiftPairsScene extends RiftGame {
  constructor() { super("RiftPairsScene"); }

  build() {
    const syms = this.def.symbols.slice(0, 8);
    this.addHearts(3);
    this.bar = this.progressBar(152);
    this.status = label(this, W / 2, 196, "A wrong pair is fine… unless you've seen one before!", 12, this.look.accent);
    const deck = shuffle([...syms, ...syms]);
    const size = 78, gap = 8, x0 = W / 2 - (4 * size + 3 * gap) / 2 + size / 2;
    this.tiles = deck.map((sym, k) => {
      const x = x0 + (k % 4) * (size + gap), y = 260 + Math.floor(k / 4) * (size + gap) + size / 2;
      const back = this.add.rectangle(x, y, size, size, 0xc89a50).setStrokeStyle(3, 0x5a4020).setDepth(5).setInteractive({ useHandCursor: true });
      const face = this.add.rectangle(x, y, size, size, 0xf4e4b8).setStrokeStyle(3, 0x5a4020).setDepth(5).setVisible(false);
      const glyph = this.add.text(x, y, sym, { fontFamily: "serif", fontSize: "40px", color: "#3a2a10" }).setOrigin(0.5).setDepth(6).setVisible(false);
      const mark = this.add.text(x, y, "𓋹", { fontFamily: "serif", fontSize: "26px", color: "#7a5a20" }).setOrigin(0.5).setDepth(6).setAlpha(0.5);
      const t = { k, sym, back, face, glyph, mark, open: false, matched: false };
      back.on("pointerdown", () => this.flip(t));
      return t;
    });
    this.seen = new Set();
    this.matched = 0;
    this.hero = this.addHeather(W / 2, 740, 56).setDepth(7);
  }

  start() {}

  show(t, on) { t.open = on; t.back.setVisible(!on); t.mark.setVisible(!on); t.face.setVisible(on); t.glyph.setVisible(on); }

  flip(t) {
    if (!this.running || this.ended || t.open || t.matched || this.busy) return;
    tickSfx();
    this.show(t, true);
    if (!this.first) { this.first = t; return; }
    const a = this.first;
    this.first = null;
    if (a.sym === t.sym) {
      a.matched = t.matched = true; chime();
      [a, t].forEach((q) => q.face.setFillStyle(0xffe680));
      this.matched += 1;
      this.bar(this.matched / 8);
      if (this.matched >= 8) this.win("The floor is safe!");
    } else {
      // a mistake only counts if one of them had been turned over before (you could have known)
      const knew = this.seen.has(a.k) || this.seen.has(t.k);
      this.seen.add(a.k); this.seen.add(t.k);
      this.busy = true;
      if (knew) { boom(); this.spikes(); if (this.hurt("The spikes came up!")) return; }
      this.time.delayedCall(750, () => { this.show(a, false); this.show(t, false); this.busy = false; });
    }
  }

  spikes() {
    const g = this.add.graphics().setDepth(8);
    g.fillStyle(0xc8ccd8, 1);
    for (let x = 20; x < W; x += 26) g.fillTriangle(x, 800, x + 13, 760, x + 26, 800);
    this.tweens.add({ targets: g, alpha: 0, delay: 400, duration: 300, onComplete: () => g.destroy() });
  }
}

// ======================================================================
// RHYTHM (icicles)
// ======================================================================
const LANE_X = [75, 155, 235, 315];
const PITCH = [523, 659, 784, 988];
export class RiftRhythmScene extends RiftGame {
  constructor() { super("RiftRhythmScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "arrow"; }
  keyArrow(dir, down) { if (down) this.tapLane({ left: 0, down: 1, up: 2, right: 3 }[dir]); }

  build() {
    this.HIT = 650;
    this.bar = this.progressBar(152, 0xbfefff);
    this.noiseBar = this.progressBar(178, 0xff6a6a);
    this.noise = 0;
    label(this, 60, 178 - 20, "noise", 11, "#ffb0b0");
    const g = this.add.graphics().setDepth(3);
    LANE_X.forEach((x) => { g.fillStyle(0xffffff, 0.12).fillRect(x - 32, 200, 64, this.HIT - 200); });
    g.lineStyle(4, 0xffffff, 0.8).lineBetween(30, this.HIT, W - 30, this.HIT);
    this.icicles = LANE_X.map((x) => this.addEmoji("icicle", x, this.HIT + 60, 70).setDepth(5));
    this.notes = [];
    const n = Math.round((this.def.notes ?? 22) * this.level);
    let t = 1.2;
    this.queue = Array.from({ length: n }, () => { t += Math.max(0.32, (0.85 - Math.random() * 0.35) / this.level); return { t, lane: Math.floor(Math.random() * 4) }; });
    this.total = n; this.resolved = 0;
    this.speed = 300 * this.level;
    this.input.on("pointerdown", (p) => { if (p.y > 300) this.tapLane(clamp(Math.floor((p.x - 35) / 80), 0, 3)); });
  }

  start() {}

  tapLane(lane) {
    if (!this.running || this.ended) return;
    const ice = this.icicles[lane];
    this.tweens.add({ targets: ice, y: this.HIT + 54, duration: 60, yoyo: true });
    const n = this.notes.filter((q) => !q.done && q.lane === lane).sort((a, b) => Math.abs(a.y - this.HIT) - Math.abs(b.y - this.HIT))[0];
    if (n && Math.abs(n.y - this.HIT) < 46) {
      n.done = true; note(PITCH[lane], 0.22);
      this.resolved += 1; this.noise = Math.max(0, this.noise - 0.04);
      this.tweens.add({ targets: n.sprite, scale: 1.8, alpha: 0, duration: 180, onComplete: () => n.sprite.destroy() });
    } else { this.loud("Too loud!", 0.14); }
  }

  loud(text, amount) {
    tock();
    this.noise += amount;
    this.banner(text, { size: 18, y: 560, ms: 300, color: "#ffb0b0" });
    if (this.noise >= 1) this.lose("The frozen monsters woke up!");
  }

  tick(dt) {
    while (this.queue.length && this.queue[0].t <= this.clock) {
      const q = this.queue.shift();
      this.notes.push({ lane: q.lane, y: 200, sprite: this.add.circle(LANE_X[q.lane], 200, 18, 0xbfefff).setStrokeStyle(4, 0x1d4a7a).setDepth(6) });
    }
    for (const n of this.notes) {
      if (n.done) continue;
      n.y += this.speed * dt;
      n.sprite.setY(n.y);
      if (n.y > this.HIT + 50) { n.done = true; n.sprite.destroy(); this.resolved += 1; this.loud("Missed!", 0.18); if (this.ended) return; }
    }
    this.notes = this.notes.filter((n) => !n.done || n.sprite.active);
    this.noise = Math.max(0, this.noise - dt * 0.03);
    this.noiseBar(this.noise);
    this.bar(this.resolved / this.total);
    if (this.resolved >= this.total && !this.ended) this.win("Not a sound. The lock opens.");
  }
}

// ======================================================================
// BEAM (mirrors)
// ======================================================================
const DIR = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] };
const reflect = (m, [dx, dy]) => (m === "/" ? [-dy, -dx] : [dy, dx]);
export class RiftBeamScene extends RiftGame {
  constructor() { super("RiftBeamScene"); }

  build() {
    this.cols = 5; this.rows = 7; this.cs = 62;
    this.ox = W / 2 - (this.cols * this.cs) / 2 + this.cs / 2;
    this.oy = 236 + this.cs / 2;
    this.minMirrors = this.def.minMirrors ?? 4; this.decoys = this.def.decoys ?? 3; this.stones = this.def.stones ?? 3;
    this.limit = this.def.time ? this.def.time / this.level : 0;
    if (this.limit) { this.sunBar = this.progressBar(152, 0xffb347); this.sunBar(1); }
    this.makeBoard();
    const g = this.add.graphics().setDepth(2);
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) g.fillStyle((r + c) % 2 ? 0xd8b878 : 0xc8a868, 1).fillRect(this.ox + c * this.cs - this.cs / 2, this.oy + r * this.cs - this.cs / 2, this.cs, this.cs);
    g.lineStyle(4, 0x5a4020).strokeRect(this.ox - this.cs / 2, this.oy - this.cs / 2, this.cols * this.cs, this.rows * this.cs);
    this.addEmoji(this.def.source, this.px(-1), this.py(this.sr), 44).setDepth(8);
    this.target = this.addEmoji(this.def.sink, this.px(this.exit[0]), this.py(this.exit[1]), 46).setDepth(8);
    for (const key of this.blocks) { const [c, r] = key.split(",").map(Number); this.addEmoji("🪨", this.px(c), this.py(r), 50).setDepth(4); }
    this.mirrorGfx = {};
    for (const key of Object.keys(this.mirrors)) {
      const [c, r] = key.split(",").map(Number);
      const z = this.add.zone(this.px(c), this.py(r), this.cs, this.cs).setInteractive({ useHandCursor: true }).setDepth(9);
      z.on("pointerdown", () => this.turn(key));
      this.mirrorGfx[key] = this.add.graphics().setDepth(5);
    }
    this.beamG = this.add.graphics().setDepth(7);
    this.drawMirrors();
    this.trace();
  }

  px(c) { return this.ox + c * this.cs; }
  py(r) { return this.oy + r * this.cs; }
  inside(c, r) { return c >= 0 && r >= 0 && c < this.cols && r < this.rows; }

  /** A path of mirrors from the sun to an edge (always solvable), then decoys and stones, then everything turned at random. */
  makeBoard() {
    for (let tries = 0; tries < 300; tries++) {
      this.sr = Math.floor(Math.random() * this.rows);
      let c = -1, r = this.sr, d = DIR.E;
      const used = new Set(), mirrors = {};
      let ok = false;
      for (let step = 0; step < 40; step++) {
        const nc = c + d[0], nr = r + d[1];
        if (!this.inside(nc, nr)) { ok = Object.keys(mirrors).length >= (tries < 250 ? this.minMirrors : 4) && !(nc === -1 && nr === this.sr); this.exit = [nc, nr]; break; }
        const key = `${nc},${nr}`;
        if (used.has(key)) break;
        used.add(key);
        c = nc; r = nr;
        if (step > 0 && Math.random() < 0.42) {
          const turns = d[0] ? [DIR.N, DIR.S] : [DIR.E, DIR.W];
          const nd = pick(turns);
          const m = reflect("/", d)[0] === nd[0] && reflect("/", d)[1] === nd[1] ? "/" : "\\";
          mirrors[key] = m; d = nd;
        }
      }
      if (!ok) continue;
      this.solution = { ...mirrors };
      this.mirrors = { ...mirrors };
      this.blocks = new Set();
      const free = [];
      for (let rr = 0; rr < this.rows; rr++) for (let cc = 0; cc < this.cols; cc++) if (!used.has(`${cc},${rr}`)) free.push(`${cc},${rr}`);
      shuffle(free).slice(0, this.decoys).forEach((k) => { this.mirrors[k] = pick(["/", "\\"]); });
      shuffle(free).filter((k) => !this.mirrors[k]).slice(0, this.stones).forEach((k) => this.blocks.add(k));
      for (const k of Object.keys(this.mirrors)) this.mirrors[k] = pick(["/", "\\"]);
      if (this.trace(true)) for (const k of Object.keys(this.solution)) this.mirrors[k] = this.solution[k] === "/" ? "\\" : "/";
      return;
    }
  }

  drawMirrors() {
    for (const [key, m] of Object.entries(this.mirrors)) {
      const [c, r] = key.split(",").map(Number);
      const x = this.px(c), y = this.py(r), s = this.cs * 0.36;
      const g = this.mirrorGfx[key].clear();
      g.fillStyle(0x8a6a30, 1).fillCircle(x, y, this.cs * 0.42).lineStyle(3, 0x1d1a14).strokeCircle(x, y, this.cs * 0.42);
      g.lineStyle(12, 0x1d1a14).lineBetween(x - s, m === "/" ? y + s : y - s, x + s, m === "/" ? y - s : y + s);
      g.lineStyle(7, 0xe8f4ff).lineBetween(x - s, m === "/" ? y + s : y - s, x + s, m === "/" ? y - s : y + s);
    }
  }

  turn(key) {
    if (!this.running || this.ended) return;
    this.mirrors[key] = this.mirrors[key] === "/" ? "\\" : "/";
    tickSfx();
    this.drawMirrors();
    if (this.trace()) { chime(); this.time.delayedCall(300, () => this.win("The seal glows!")); }
  }

  /** Follow the beam; draw it (unless quiet). Returns true if it reaches the seal. */
  trace(quiet = false) {
    let c = -1, r = this.sr, d = DIR.E;
    const pts = [[this.px(-1), this.py(this.sr)]];
    let hit = false;
    for (let k = 0; k < 80; k++) {
      c += d[0]; r += d[1];
      if (!this.inside(c, r)) { hit = c === this.exit[0] && r === this.exit[1]; pts.push([this.px(c), this.py(r)]); break; }
      const key = `${c},${r}`;
      if (this.blocks.has(key)) { pts.push([this.px(c) - d[0] * this.cs * 0.4, this.py(r) - d[1] * this.cs * 0.4]); break; }
      if (this.mirrors[key]) { pts.push([this.px(c), this.py(r)]); d = reflect(this.mirrors[key], d); }
    }
    if (!quiet) {
      const g = this.beamG.clear();
      for (const [w, col, a] of [[12, 0xffd04a, 0.35], [5, 0xfff6c8, 1]]) {
        g.lineStyle(w, col, a).beginPath().moveTo(pts[0][0], pts[0][1]);
        pts.slice(1).forEach(([x, y]) => g.lineTo(x, y));
        g.strokePath();
      }
      this.target?.setScale(this.target.scale).setAlpha(hit ? 1 : 0.85);
    }
    return hit;
  }

  start() {}
  tick() {
    if (!this.limit) return;
    this.sunBar(1 - this.clock / this.limit);
    if (this.clock >= this.limit) this.lose("The sun went down!");
  }
}

// ======================================================================
// SLIDE (8 tiles)
// ======================================================================
export class RiftSlideScene extends RiftGame {
  constructor() { super("RiftSlideScene"); }

  picture() {
    const key = "tl-slide-circuit";
    if (this.textures.exists(key)) return key;
    const size = 300, tex = this.textures.createCanvas(key, size, size), ctx = tex.getContext();
    ctx.fillStyle = "#10102a"; ctx.fillRect(0, 0, size, size);
    ctx.lineCap = "round";
    const neon = ["#ff2ad8", "#2ae8ff", "#ffe02a", "#9cff7a"];
    for (let k = 0; k < 16; k++) {
      ctx.strokeStyle = neon[k % 4]; ctx.lineWidth = 6;
      let x = (k * 53) % size, y = (k * 97) % size;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let j = 0; j < 4; j++) { if (j % 2) y = (y + 60 + j * 20) % size; else x = (x + 70 + j * 10) % size; ctx.lineTo(x, y); }
      ctx.stroke();
      ctx.fillStyle = neon[k % 4]; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#ffe02a"; ctx.font = "bold 70px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("🔋", 150, 150);
    ctx.font = "bold 22px sans-serif"; ctx.fillStyle = "rgba(255,255,255,.75)";
    for (let k = 0; k < 8; k++) ctx.fillText(String(k + 1), (k % 3) * 100 + 16, Math.floor(k / 3) * 100 + 18);
    ctx.strokeStyle = "#ff2ad8"; ctx.lineWidth = 8; ctx.strokeRect(4, 4, size - 8, size - 8);
    tex.refresh();
    return key;
  }

  build() {
    this.n = 3; this.ps = 100;
    this.timer = this.progressBar(152, 0xff7af0);
    this.limit = 110 / this.level;
    const key = this.picture();
    const tex = this.textures.get(key);
    this.ox = W / 2 - 150 + 50; this.oy = 230 + 50;
    this.add.rectangle(W / 2, 380, 312, 312, 0x000000, 0.6).setStrokeStyle(3, 0xff7af0).setDepth(2);
    fit(this.add.image(W / 2, 640, key), 100).setDepth(2).setAlpha(0.8);
    label(this, W / 2, 704, "the circuit, connected", 11);
    this.tiles = [];
    for (let k = 0; k < 8; k++) {
      if (!tex.has(`s${k}`)) tex.add(`s${k}`, 0, (k % 3) * 100, Math.floor(k / 3) * 100, 100, 100);
      const img = this.add.image(0, 0, key, `s${k}`).setDepth(4).setInteractive({ useHandCursor: true });
      const t = { k, at: k, img };
      img.on("pointerdown", () => this.slide(t));
      this.tiles.push(t);
    }
    this.gap = 8;
    // scramble with real moves (so it's always solvable)
    let last = -1;
    for (let m = 0; m < 80; m++) {
      const opts = this.tiles.filter((t) => this.adjacent(t.at, this.gap) && t.k !== last);
      const t = pick(opts);
      [t.at, this.gap] = [this.gap, t.at];
      last = t.k;
    }
    if (this.solved()) { const t = this.tiles.find((q) => this.adjacent(q.at, this.gap)); [t.at, this.gap] = [this.gap, t.at]; }
    this.tiles.forEach((t) => this.place(t, false));
  }

  adjacent(a, b) { const ax = a % 3, ay = Math.floor(a / 3), bx = b % 3, by = Math.floor(b / 3); return Math.abs(ax - bx) + Math.abs(ay - by) === 1; }
  solved() { return this.tiles.every((t) => t.at === t.k); }
  place(t, anim = true) {
    const x = this.ox + (t.at % 3) * this.ps, y = this.oy + Math.floor(t.at / 3) * this.ps;
    if (anim) this.tweens.add({ targets: t.img, x, y, duration: 110 }); else t.img.setPosition(x, y);
  }

  slide(t) {
    if (!this.running || this.ended || !this.adjacent(t.at, this.gap)) return;
    [t.at, this.gap] = [this.gap, t.at];
    pop(); this.place(t);
    if (this.solved()) { zap(); this.time.delayedCall(200, () => this.win("Firewall down!")); }
  }

  start() {}
  tick() {
    this.timer(1 - this.clock / this.limit);
    if (this.clock >= this.limit) this.lose("The countdown ran out!");
  }
}

// ======================================================================
// ASSEMBLE (drag parts onto the stand)
// ======================================================================
const SLOTS = [[195, 214], [195, 268], [112, 380], [278, 380], [195, 372], [195, 470]];
export class RiftAssembleScene extends RiftGame {
  constructor() { super("RiftAssembleScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "free"; }

  build() {
    this.timer = this.progressBar(152, 0xff9a6a);
    this.limit = 50 / this.level;
    this.suit = 0;
    this.suits = this.def.orders ?? 2;
    this.status = label(this, W / 2, 182, "", 15, this.look.accent);
    // the armour stand
    const g = this.add.graphics().setDepth(2);
    g.fillStyle(0x7a5a30, 1).fillRect(190, 300, 10, 260).fillRect(140, 556, 110, 14);
    g.fillStyle(0xd8c8a8, 0.6).fillEllipse(195, 268, 70, 60).fillRoundedRect(150, 310, 90, 130, 20);
    this.input.on("drag", (p, obj, x, y) => { if (this.running && !obj.placed) obj.setPosition(x, y); });
    this.input.on("dragstart", (p, obj) => { if (this.running) { obj.setDepth(30); tickSfx(); } });
    this.input.on("dragend", (p, obj) => this.drop(obj));
    this.newSuit();
  }

  newSuit() {
    for (const o of this.objs ?? []) o.destroy();
    this.objs = [];
    this.placed = 0;
    this.status.setText(`Suit ${this.suit + 1} of ${this.suits}`);
    const items = this.def.items;
    this.parts = items.map((item, k) => {
      const [sx, sy] = SLOTS[k];
      const ghost = this.addEmoji(item, sx, sy, 58).setDepth(3).setAlpha(0.22).setTint(0x000000);
      this.objs.push(ghost);
      return { item, k, sx, sy };
    });
    shuffle(this.parts).forEach((p, j) => {
      const x = 60 + (j % 3) * 135, y = 640 + Math.floor(j / 3) * 86;
      const tile = this.add.rectangle(x, y, 78, 74, 0xfff6e0).setStrokeStyle(3, 0x1d1a14).setDepth(4);
      const img = this.addEmoji(p.item, x, y, 58).setDepth(5).setInteractive({ useHandCursor: true, draggable: true });
      Object.assign(img, { home: [x, y], slot: [p.sx, p.sy], placed: false });
      this.objs.push(tile, img);
    });
  }

  drop(obj) {
    if (!this.running || obj.placed) return;
    const [sx, sy] = obj.slot;
    if (Math.hypot(obj.x - sx, obj.y - sy) < 48) {
      obj.placed = true; obj.setPosition(sx, sy).setDepth(6); pop();
      obj.disableInteractive();
      this.placed += 1;
      if (this.placed >= this.parts.length) {
        chime(); this.suit += 1;
        if (this.suit >= this.suits) return this.win("Battle-ready!");
        this.banner("Next suit!", { size: 24, y: 520, ms: 500, color: "#ffe680" });
        this.time.delayedCall(700, () => this.newSuit());
      }
    } else {
      tock();
      this.clock += 2; // (a wrong place costs a little time)
      this.tweens.add({ targets: obj, x: obj.home[0], y: obj.home[1], duration: 180 });
      obj.setDepth(5);
    }
  }

  start() {}
  tick() {
    this.timer(1 - this.clock / this.limit);
    if (this.clock >= this.limit) this.lose("The horn blew before you were ready!");
  }
}

// ======================================================================
// STACK (sandcastle layers)
// ======================================================================
export class RiftStackScene extends RiftGame {
  constructor() { super("RiftStackScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "tap"; }

  build() {
    this.layers = this.def.layers ?? 12;
    this.addHearts(3);
    this.bar = this.progressBar(152);
    this.BH = 30;
    this.stack = this.add.container(0, 0).setDepth(5);
    const base = this.add.rectangle(W / 2, 720, 210, this.BH, 0xc8a060).setStrokeStyle(3, 0x1d1a14);
    this.stack.add(base);
    this.top = { x: W / 2, w: 210, y: 720 };
    this.count = 0;
    this.input.on("pointerdown", (p) => { if (p.y > 120) this.drop(); });
    this.spawn();
  }

  spawn() {
    const y = this.top.y - this.BH;
    this.moving = { w: this.top.w, y, dir: Math.random() < 0.5 ? 1 : -1, x: 0 };
    this.moving.x = this.moving.dir > 0 ? this.moving.w / 2 : W - this.moving.w / 2;
    this.block = this.add.rectangle(this.moving.x, y + this.stack.y, this.moving.w, this.BH, 0xf4d090).setStrokeStyle(3, 0x1d1a14).setDepth(6);
  }

  start() {}

  drop() {
    if (!this.running || this.ended || !this.moving) return;
    const m = this.moving, t = this.top;
    const left = Math.max(m.x - m.w / 2, t.x - t.w / 2), right = Math.min(m.x + m.w / 2, t.x + t.w / 2);
    const w = right - left;
    if (w <= 4) {
      boom();
      this.block.destroy();
      this.moving = null;
      if (this.hurt("The tower crumbled!")) return;
      this.banner("Missed!", { size: 22, y: 420, ms: 400, color: "#ff8a8a" });
      return this.time.delayedCall(400, () => this.spawn());
    }
    pop();
    const perfect = Math.abs(m.x - t.x) < 5;
    const x = perfect ? t.x : (left + right) / 2, ww = perfect ? t.w : w;
    this.block.destroy();
    const layer = this.add.rectangle(x, m.y, ww, this.BH, this.count % 2 ? 0xf4d090 : 0xe8c080).setStrokeStyle(3, 0x1d1a14);
    this.stack.add(layer);
    if (perfect) this.banner("Perfect!", { size: 20, y: 440, ms: 300, color: "#ffe680" });
    this.top = { x, w: ww, y: m.y };
    this.count += 1;
    this.bar(this.count / this.layers);
    if (this.count >= this.layers) {
      this.moving = null;
      const flag = this.addEmoji("flag", x, m.y - 40, 50);
      this.stack.add(flag);
      return this.win("The judges love it!");
    }
    // the tower sinks down as it grows, so the top stays on screen
    if (m.y + this.stack.y < 480) this.tweens.add({ targets: this.stack, y: this.stack.y + this.BH, duration: 200 });
    this.moving = null;
    this.time.delayedCall(120, () => this.spawn());
  }

  tick(dt) {
    const m = this.moving;
    if (!m) return;
    m.x += m.dir * (170 + this.count * 9) * this.level * dt;
    if (m.x + m.w / 2 > W - 10) { m.x = W - 10 - m.w / 2; m.dir = -1; }
    if (m.x - m.w / 2 < 10) { m.x = 10 + m.w / 2; m.dir = 1; }
    this.block.setPosition(m.x, m.y + this.stack.y);
  }
}
