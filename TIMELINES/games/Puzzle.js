// A Tear Through Timelines: the puzzle mini-games.
//   RiftPromptsScene — tap the button the prompt asks for, fast (modes: arrows, reverse, block)
//   RiftMemoryScene  — watch a sequence light up, then repeat it (layouts: grid, bars)
//   RiftPipesScene   — turn tiles to join the source to the goal (modes: beam, pipe, water, circuit)
//   RiftMazeScene    — find the way out of a maze; something chases you
//   RiftOrderScene   — tap items in a ticket's order (or sort falling items into carts: mode sort)
//   RiftSpotScene    — tap the one Heather that moves differently
//   RiftJigsawScene  — swap pieces to rebuild a picture
//   RiftChipScene    — chip a path through ice to the core
//   RiftRingsScene   — turn rings until every gap lines up

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../../src/game/config.js";
import { FONT } from "../../src/game/ui/Common.js";
import { note, pop, step, tick as tickSfx, tock, zap, boom, chime } from "../../src/game/ui/Sfx.js";
import RiftGame, { STORY_FONT, clamp, fit, hex, pick } from "../RiftBase.js";

const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const label = (scene, x, y, text, size = 18, color = "#ffffff") =>
  scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: "bold", color, stroke: "#000", strokeThickness: 4, align: "center" }).setOrigin(0.5).setDepth(60);

// ======================================================================
// PROMPTS
// ======================================================================
const ARROWS = { up: "⬆", down: "⬇", left: "⬅", right: "➡" };
const OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };
export class RiftPromptsScene extends RiftGame {
  constructor() { super("RiftPromptsScene"); }

  build() {
    const d = this.def;
    this.mode = d.mode ?? "arrows";
    this.addHearts(3);
    this.bar = this.progressBar(152);
    this.round = 0;
    this.timer = this.progressBar(470, 0xff9a6a);
    if (d.foe) this.foe = this.addEmoji(d.foe, W / 2, 260, 110).setDepth(5);
    else this.door = this.add.rectangle(W / 2, 290, 220, 190, this.look.dark, 0.85).setStrokeStyle(4, 0xe8c25a).setDepth(4);
    this.prompt = this.add.text(W / 2, d.foe ? 380 : 290, "", { fontFamily: STORY_FONT, fontSize: "64px", color: "#ffe680", stroke: "#000", strokeThickness: 7 }).setOrigin(0.5).setDepth(20);
    this.sub = label(this, W / 2, 430, "", 16);
    const dirs = this.mode === "block"
      ? [["high", "HIGH"], ["mid", "MID"], ["low", "LOW"]]
      : [["left", "⬅"], ["up", "⬆"], ["down", "⬇"], ["right", "➡"]];
    this.pads = this.buttons(dirs, (dir) => this.press(dir), { y: 640, size: this.mode === "block" ? 100 : 78 });
    if (this.mode === "block") for (const [code, dir] of [["UP", "high"], ["LEFT", "mid"], ["RIGHT", "mid"], ["DOWN", "low"]]) this.bindKey(code, () => this.press(dir));
  }

  start() { this.nextRound(); }

  nextRound() {
    if (this.round >= this.def.rounds) return this.win(this.def.foe ? (this.mode === "block" ? "You are worthy!" : "Shattered!") : "The door opens!");
    this.round += 1;
    this.bar((this.round - 1) / this.def.rounds);
    const len = this.mode === "arrows" ? 2 + this.round : 3 + Math.floor(this.round / 2);
    const pool = this.mode === "block" ? ["high", "mid", "low"] : Object.keys(ARROWS);
    this.seq = Array.from({ length: len }, () => pick(pool));
    this.at = 0;
    this.banner(`Round ${this.round}`, { size: 24, y: 520, ms: 500, color: this.look.accent });
    this.time.delayedCall(650, () => this.show());
  }

  show() {
    if (this.ended) return;
    const m = this.seq[this.at];
    this.want = this.mode === "reverse" ? OPPOSITE[m] : m;
    this.prompt.setText(this.mode === "block" ? { high: "⤴", mid: "➡", low: "⤵" }[m] : ARROWS[m]).setScale(0.5);
    this.tweens.add({ targets: this.prompt, scale: 1, duration: 140, ease: "Back.easeOut" });
    this.sub.setText(this.mode === "reverse" ? "Tap the OPPOSITE!" : this.mode === "block" ? `A ${m.toUpperCase()} strike!` : `${this.at + 1} / ${this.seq.length}`);
    if (this.foe) this.tweens.add({ targets: this.foe, y: 250, duration: 90, yoyo: true });
    this.limit = this.mode === "reverse" || this.mode === "block" // (a little more time to think backwards, or to read the strike)
      ? Math.max(this.mode === "block" ? 1.05 : 0.95, (this.mode === "block" ? 2 : 1.85) / this.level - this.round * 0.03)
      : Math.max(0.75, (this.mode === "arrows" ? 1.7 : 1.5) / this.level - this.round * 0.04);
    this.left = this.limit;
    this.waiting = true;
  }

  press(dir) {
    if (!this.waiting) return;
    this.waiting = false;
    if (dir !== this.want) return this.miss(this.mode === "block" ? "Wrong block!" : "Wrong one!");
    note(440 + this.at * 60, 0.12);
    this.prompt.setText("✔");
    this.at += 1;
    if (this.at >= this.seq.length) {
      if (this.foe) { boom(); this.cameras.main.shake(120, 0.008); this.tweens.add({ targets: this.foe, angle: 14, duration: 90, yoyo: true }); }
      else chime();
      this.time.delayedCall(380, () => this.nextRound());
    } else this.time.delayedCall(170, () => this.show());
  }

  miss(text) {
    this.waiting = false;
    this.prompt.setText("✖");
    if (this.hurt(this.def.foe ? "Hit! Out of hearts." : "The tumblers slid back.")) return;
    this.banner(text, { size: 22, y: 520, ms: 500, color: "#ff8a8a" });
    this.at = 0; // (the round starts over)
    this.time.delayedCall(800, () => this.show());
  }

  tick(dt) {
    if (!this.waiting) return this.timer(0);
    this.left -= dt;
    this.timer(this.left / this.limit);
    if (this.left <= 0) this.miss("Too slow!");
  }
}

// ======================================================================
// MEMORY
// ======================================================================
const PITCH = [392, 440, 494, 523, 587, 659, 698, 784, 880];
export class RiftMemoryScene extends RiftGame {
  constructor() { super("RiftMemoryScene"); }

  build() {
    const d = this.def;
    this.bars = d.layout === "bars";
    this.addHearts(3);
    this.bar = this.progressBar(152);
    this.round = 0;
    this.tiles = [];
    const n = d.symbols.length;
    if (this.bars) {
      // a xylophone: bars of falling length, each a note
      const bw = Math.min(60, (W - 40) / n - 8);
      d.symbols.forEach((sym, k) => {
        const x = W / 2 + (k - (n - 1) / 2) * (bw + 8);
        const h = 300 - k * 24;
        const color = Phaser.Display.Color.HSVToRGB(k / n, 0.35, 1).color;
        const r = this.add.rectangle(x, 520, bw, h, color).setStrokeStyle(3, 0x1d1a14).setDepth(5).setInteractive({ useHandCursor: true });
        const icon = this.addEmoji(sym, x, 520 - h / 2 + 26, 28).setDepth(6);
        this.tiles.push({ r, icon, base: color, k });
      });
    } else {
      // the hieroglyph floor (a wall of the same symbols above it shows the order)
      const cols = 3, size = 96;
      d.symbols.forEach((sym, k) => {
        const x = W / 2 + ((k % cols) - 1) * (size + 10), y = 400 + Math.floor(k / cols) * (size + 10);
        const r = this.add.rectangle(x, y, size, size, 0xd8b878).setStrokeStyle(3, 0x5a4020).setDepth(5).setInteractive({ useHandCursor: true });
        const icon = this.add.text(x, y, sym, { fontFamily: "serif", fontSize: "48px", color: "#3a2a10" }).setOrigin(0.5).setDepth(6);
        this.tiles.push({ r, icon, base: 0xd8b878, k });
      });
    }
    for (const t of this.tiles) t.r.on("pointerdown", () => this.press(t.k));
    this.status = label(this, W / 2, 230, "", 20, this.look.accent);
    this.hero = this.addHeather(W / 2, this.bars ? 760 : 750, 58).setDepth(7);
  }

  start() { this.nextRound(); }

  flash(k, ms = 380) {
    const t = this.tiles[k];
    t.r.setFillStyle(0xfff6a8);
    this.tweens.add({ targets: [t.r, t.icon], scaleX: 1.08, scaleY: 1.08, duration: ms / 2, yoyo: true });
    note(PITCH[k % PITCH.length], ms / 1000);
    this.time.delayedCall(ms, () => t.r.setFillStyle(t.base));
  }

  nextRound() {
    if (this.round >= this.def.rounds) return this.win(this.bars ? "The lock clicks open!" : "Safe across!");
    this.round += 1;
    this.bar((this.round - 1) / this.def.rounds);
    const anyBar = () => Math.floor(Math.random() * this.tiles.length);
    // extend: the same tune as last time, plus one new note (easier to remember)
    this.seq = this.def.extend && this.seq ? [...this.seq, anyBar()] : Array.from({ length: 2 + this.round }, anyBar);
    this.play();
  }

  play() {
    this.listening = false;
    this.status.setText("Watch…");
    const gap = Math.max(380, 640 / this.level);
    this.seq.forEach((k, i) => this.time.delayedCall(500 + i * gap, () => this.flash(k)));
    this.time.delayedCall(500 + this.seq.length * gap, () => {
      this.listening = true;
      this.at = 0;
      this.status.setText("Your turn!");
    });
  }

  press(k) {
    if (!this.listening || this.ended) return;
    this.flash(k, 240);
    if (k !== this.seq[this.at]) {
      this.listening = false;
      if (this.hurt(this.bars ? "A wrong note!" : "The spikes came up!")) return;
      this.status.setText("Wrong! Watch again…");
      this.time.delayedCall(900, () => this.play());
      return;
    }
    this.at += 1;
    if (this.at >= this.seq.length) {
      this.listening = false;
      this.status.setText("✔");
      this.time.delayedCall(700, () => this.nextRound());
    }
  }
}

// ======================================================================
// PIPES (also mirrors, aqueducts, circuits)
// ======================================================================
const N = 1, E = 2, S = 4, Wd = 8;
const DIRS = [[N, 0, -1, S], [E, 1, 0, Wd], [S, 0, 1, N], [Wd, -1, 0, E]];
const rot = (m, times = 1) => { let r = m; for (let i = 0; i < (times % 4 + 4) % 4; i++) r = ((r << 1) | (r >> 3)) & 15; return r; };
const PIPE_LOOK = {
  beam: { tile: 0x8a6a30, line: 0xffe680, on: 0xffffff, w: 8 },
  pipe: { tile: 0x3a4a3a, line: 0x6a7a6a, on: 0x9cff7a, w: 18 },
  water: { tile: 0xd8ccb8, line: 0x9a8a70, on: 0x4ab0ff, w: 16 },
  circuit: { tile: 0x10102a, line: 0x4a3a6a, on: 0xff7af0, w: 7 },
};
export class RiftPipesScene extends RiftGame {
  constructor() { super("RiftPipesScene"); }

  build() {
    const d = this.def;
    this.mode = d.mode ?? "pipe";
    this.style = PIPE_LOOK[this.mode];
    this.n = this.level > 1.3 ? 6 : 5;
    this.size = Math.floor((W - 40) / this.n);
    this.ox = W / 2 - (this.n * this.size) / 2 + this.size / 2;
    this.oy = 250 + this.size / 2;
    this.makePuzzle();
    this.srcIcon = this.addEmoji(d.source, this.ox - this.size * 0.62, this.oy + this.startRow * this.size, 34).setDepth(8);
    this.sinkIcon = this.addEmoji(d.sink, this.ox + (this.n - 1) * this.size + this.size * 0.62, this.oy + this.endRow * this.size, 34).setDepth(8);
    if (this.mode === "circuit") { this.bar = this.progressBar(152, 0xff7af0); this.limit = 75; }
    if (this.mode === "water") { this.addHearts(3); this.water = -2.5; this.bar = this.progressBar(152, 0x4ab0ff); } // (the water starts flowing a moment after ▶ Begin)
    this.refresh();
  }

  makePuzzle() {
    const n = this.n;
    // a winding path from the left edge to the right edge, then the rest random
    let path;
    do {
      this.startRow = Math.floor(Math.random() * n);
      path = this.walk(0, this.startRow, new Set());
    } while (!path || path.length < n + 3);
    const last = path[path.length - 1];
    this.endRow = last[1];
    const need = Array.from({ length: n }, () => Array(n).fill(0));
    path.forEach(([x, y], i) => {
      const prev = i === 0 ? [x - 1, y] : path[i - 1];
      const next = i === path.length - 1 ? [x + 1, y] : path[i + 1];
      for (const [x2, y2] of [prev, next]) for (const [bit, dx, dy] of DIRS) if (x + dx === x2 && y + dy === y2) need[y][x] |= bit;
    });
    const shapes = [N | S, N | E, N | E | S];
    this.cells = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const base = need[y][x] || rot(pick(shapes), Math.floor(Math.random() * 4));
      const turns = Math.floor(Math.random() * 4);
      const c = { x, y, base, turns, onPath: !!need[y][x] };
      const px = this.ox + x * this.size, py = this.oy + y * this.size;
      c.bg = this.add.rectangle(px, py, this.size - 4, this.size - 4, this.style.tile).setStrokeStyle(2, 0x000000, 0.5).setDepth(3).setInteractive({ useHandCursor: true });
      c.g = this.add.graphics().setDepth(4).setPosition(px, py);
      c.bg.on("pointerdown", () => this.turn(c));
      this.cells.push(c);
    }
    // (never start solved)
    if (this.connected().done) for (const c of this.cells) if (c.onPath) c.turns += 1;
  }

  walk(x, y, seen) {
    seen.add(`${x},${y}`);
    if (x === this.n - 1 && Math.random() < 0.6) return [[x, y]];
    const opts = shuffle(DIRS).filter(([, dx, dy]) => {
      const nx = x + dx, ny = y + dy;
      return nx >= 0 && ny >= 0 && nx < this.n && ny < this.n && !seen.has(`${nx},${ny}`);
    });
    for (const [, dx, dy] of opts) {
      const rest = this.walk(x + dx, y + dy, seen);
      if (rest) return [[x, y], ...rest];
    }
    if (x === this.n - 1) return [[x, y]];
    seen.delete(`${x},${y}`);
    return null;
  }

  mask(c) { return rot(c.base, c.turns); }
  cell(x, y) { return this.cells[y * this.n + x]; }

  turn(c) {
    if (!this.running || this.ended) return;
    if (this.mode === "water" && this.wet?.has(c)) return tock(); // (the water's already through that one)
    c.turns = (c.turns + 1) % 4;
    tickSfx();
    this.tweens.add({ targets: c.g, angle: { from: -90, to: 0 }, duration: 110 });
    this.refresh();
    if (this.connected().done) { chime(); this.time.delayedCall(250, () => this.win(this.mode === "beam" ? "The seal glows!" : this.mode === "circuit" ? "Firewall down!" : "It's flowing!")); }
  }

  /** The tiles joined to the source: lit, with how many steps each is from it (depth), and whether it reaches the sink. */
  connected() {
    const lit = new Set(), depth = new Map();
    let done = false;
    const queue = [[0, this.startRow, Wd, 0]];
    while (queue.length) {
      const [x, y, from, d] = queue.shift();
      const c = this.cell(x, y);
      if (!c) continue;
      const m = this.mask(c);
      if (!(m & from) || lit.has(c)) continue;
      lit.add(c); depth.set(c, d);
      for (const [bit, dx, dy, back] of DIRS) {
        if (!(m & bit)) continue;
        if (x === this.n - 1 && bit === E && y === this.endRow) done = true;
        queue.push([x + dx, y + dy, back, d + 1]);
      }
    }
    return { lit, depth, done };
  }

  refresh() {
    const { lit, depth } = this.connected();
    const r = this.size / 2 - 2;
    if (this.mode === "water") this.wet = new Set([...lit].filter((c) => depth.get(c) < this.water));
    for (const c of this.cells) {
      const m = this.mask(c), on = this.mode === "water" ? this.wet.has(c) : lit.has(c);
      const g = c.g.clear();
      g.lineStyle(this.style.w, on ? this.style.on : this.mode === "water" && lit.has(c) ? 0xbfe4ff : this.style.line, 1);
      for (const [bit, dx, dy] of DIRS) if (m & bit) g.lineBetween(0, 0, dx * r, dy * r);
      g.fillStyle(on ? this.style.on : this.style.line, 1).fillCircle(0, 0, this.style.w / 2 + 1);
      if (this.mode === "beam") g.fillStyle(0xe8d8a8, 0.35).fillCircle(0, 0, r * 0.45);
    }
  }

  /** Aqueduct: the water creeps along the channels one tile at a time. Run out of channel and it spills! */
  flow(dt) {
    const before = Math.floor(this.water);
    this.water += dt / (2.6 / this.level);
    const { depth, done } = this.connected();
    const reach = Math.max(-1, ...depth.values()) + 1; // (how far the joined channels go)
    this.bar(Math.max(0, this.water) / (this.n * 2));
    if (Math.floor(this.water) !== before) this.refresh();
    if (done && this.water >= reach) return; // (it got there: turn() wins)
    if (this.water >= reach + 0.6 && !done) {
      if (this.hurt("The water spilled everywhere!")) return;
      this.banner("Spill! The water drains back…", { size: 18, ms: 700, color: "#bfe4ff" });
      this.water = -2;
      this.refresh();
    }
  }

  start() {}
  tick(dt) {
    if (this.mode === "water") return this.flow(dt);
    if (this.mode !== "circuit") return;
    this.bar(1 - this.clock / this.limit);
    if (this.clock >= this.limit) this.lose("The countdown ran out!");
  }
}

// ======================================================================
// MAZE
// ======================================================================
const MUM_WAIT = 3.5;  // seconds before the Mummy wakes (and after he catches you)
const MUM_STEP = 0.7;  // seconds per Mummy step (faster in later worlds)
const WALKER = 0.45;   // a steady player's pace, for checking each maze is fair
const STEPS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

// Heather starts top-left, the way out is bottom-right, and the Mummy wakes in his tomb in the middle.
export class RiftMazeScene extends RiftGame {
  constructor() { super("RiftMazeScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "none"; }

  build() {
    const d = this.def;
    this.n = d.size % 2 ? d.size : d.size + 1;
    this.cs = Math.floor((W - 30) / this.n);
    this.ox = W / 2 - (this.n * this.cs) / 2 + this.cs / 2;
    this.oy = 200 + this.cs / 2;
    this.addHearts(3);
    const n = this.n, cs = this.cs;
    // (the paths run along the even squares, so the tomb in the middle is one: 4 on a 9×9 maze)
    this.mid = Math.floor(n / 2) & ~1;
    this.home = { x: 0, y: 0 };
    this.exit = { x: n - 1, y: n - 1 };
    this.mumHome = { x: this.mid, y: this.mid };
    this.mumStep = MUM_STEP / this.level;
    // only mazes where a steady walker gets out before the Mummy can cut her off
    for (let tries = 0; tries < 80; tries++) { this.grid = this.carve(); if (this.fair()) break; }
    // the maze, with a stone frame and a doorway out at the bottom right
    const g = this.add.graphics().setDepth(2);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      g.fillStyle(this.grid[y][x] ? 0xe8d0a0 : 0x5a4020, 1).fillRect(this.px(x) - cs / 2, this.py(y) - cs / 2, cs, cs);
    }
    const L = this.ox - cs / 2, T = this.oy - cs / 2, R = L + n * cs, B = T + n * cs;
    g.lineStyle(6, 0x3a2810, 1).lineBetween(L, T, R, T).lineBetween(L, T, L, B).lineBetween(R, T, R, B).lineBetween(L, B, R - cs, B);
    // the tomb the Mummy climbs out of
    g.fillStyle(0x8a6a3a, 1).fillRoundedRect(this.px(this.mid) - cs * 0.42, this.py(this.mid) - cs * 0.42, cs * 0.84, cs * 0.84, 6);
    // the way out: a glowing doorway
    this.exitGlow = this.add.circle(this.px(this.exit.x), this.py(this.exit.y), cs * 0.55, 0x8aff8a, 0.5).setDepth(3);
    this.tweens.add({ targets: this.exitGlow, scale: 1.35, alpha: 0.15, duration: 700, yoyo: true, repeat: -1 });
    this.goal = this.addEmoji(d.goalIcon ?? "🚪", this.px(this.exit.x), this.py(this.exit.y), cs * 0.9).setDepth(4);
    label(this, this.px(this.exit.x) - 6, B + 14, "EXIT ⬆", 12, "#8aff8a");
    label(this, L + 22, T - 14, "START", 11, "#ffe680");
    // the glowing squares Heather can walk to
    this.hintG = this.add.graphics().setDepth(3);
    this.pos = { ...this.home };
    this.mum = { ...this.mumHome };
    this.hero = this.addHeather(this.px(0), this.py(0), cs * 1.05).setDepth(6);
    this.chaser = this.addEmoji(d.chaser, this.px(this.mum.x), this.py(this.mum.y), cs * 1.05).setDepth(5);
    this.zzz = label(this, 0, 0, "💤", 16).setDepth(7);
    label(this, W / 2, B + 44, "Get Heather to the 🚪 EXIT before the Mummy wakes up!\nTap a glowing square, swipe, or use the arrows.", 12, "#fff2c8");
    this.swipes({ onSwipe: (dir) => this.walk(dir, 1), onTap: (p) => this.tapTo(p), top: 190 });
    this.buttons([["left", "⬅"], ["up", "⬆"], ["down", "⬇"], ["right", "➡"]], (dir) => this.walk(dir, 1), { y: H - 62, size: 70 });
    this.walkId = 0;
    this.sleep();
    this.drawHints();
  }

  px(x) { return this.ox + x * this.cs; }
  py(y) { return this.oy + y * this.cs; }
  open(x, y) { return x >= 0 && y >= 0 && x < this.n && y < this.n && this.grid[y][x]; }

  /** The Mummy lies back down in his tomb for a moment. */
  sleep() { this.mumIn = MUM_WAIT; this.awake = false; this.zzz.setVisible(true); }

  /** Shortest-path steps back to (sx, sy) from everywhere: Map(key → the square one step closer). */
  paths(sx, sy, grid = this.grid) {
    const n = this.n, open = (x, y) => x >= 0 && y >= 0 && x < n && y < n && grid[y][x];
    const prev = new Map([[sy * n + sx, null]]), q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = (y + dy) * n + x + dx;
        if (open(x + dx, y + dy) && !prev.has(k)) { prev.set(k, [x, y]); q.push([x + dx, y + dy]); }
      }
    }
    return prev;
  }

  /** Can someone who knows the way, taking a step every WALKER seconds, get out before the Mummy reaches her? */
  fair() {
    const n = this.n, e = this.exit, toExit = this.paths(e.x, e.y);
    const route = [];
    for (let c = toExit.get(this.home.y * n + this.home.x); c; c = toExit.get(c[1] * n + c[0])) route.push(c);
    if (!route.length) return false;
    let p = [this.home.x, this.home.y], mum = [this.mumHome.x, this.mumHome.y], walk = WALKER, mumIn = MUM_WAIT, i = 0;
    for (let t = 0; t < 60; t += 0.01) {
      walk -= 0.01; mumIn -= 0.01;
      if (walk <= 0) { walk = WALKER; p = route[i++]; if (i === route.length) return true; }
      if (mumIn <= 0) { mumIn = this.mumStep; mum = this.paths(p[0], p[1]).get(mum[1] * n + mum[0]) ?? mum; }
      if (Math.abs(mum[0] - p[0]) + Math.abs(mum[1] - p[1]) <= 1) return false; // (too close: caught, or about to be)
    }
    return false;
  }

  /** A maze on the even squares (true = open), carved by a random walk, with extra gaps for loops. */
  carve() {
    const n = this.n, grid = Array.from({ length: n }, () => Array(n).fill(false));
    const stack = [[0, 0]];
    grid[0][0] = true;
    while (stack.length) {
      const [x, y] = stack[stack.length - 1];
      const next = shuffle([[2, 0], [-2, 0], [0, 2], [0, -2]]).find(([dx, dy]) => x + dx >= 0 && y + dy >= 0 && x + dx < n && y + dy < n && !grid[y + dy][x + dx]);
      if (!next) { stack.pop(); continue; }
      grid[y + next[1] / 2][x + next[0] / 2] = true;
      grid[y + next[1]][x + next[0]] = true;
      stack.push([x + next[0], y + next[1]]);
    }
    // (each opens a wall between two paths: a loop, so there's a way around the Mummy)
    for (let k = 0; k < n * 2; k++) { const x = 1 + Math.floor(Math.random() * (n - 2)), y = 1 + Math.floor(Math.random() * (n - 2)); if ((x + y) % 2) grid[y][x] = true; }
    return grid;
  }

  /** How many open squares Heather could walk in a straight line that way. */
  reach(dir) {
    const [dx, dy] = STEPS[dir];
    let k = 0;
    while (this.open(this.pos.x + dx * (k + 1), this.pos.y + dy * (k + 1))) k += 1;
    return k;
  }

  drawHints() {
    const g = this.hintG.clear(), cs = this.cs;
    if (this.ended) return;
    for (const dir of Object.keys(STEPS)) {
      const [dx, dy] = STEPS[dir];
      for (let k = 1; k <= this.reach(dir); k++) {
        const x = this.px(this.pos.x + dx * k), y = this.py(this.pos.y + dy * k);
        g.fillStyle(0xffe680, 0.6).fillRoundedRect(x - cs / 2 + 3, y - cs / 2 + 3, cs - 6, cs - 6, 6).lineStyle(2, 0xffb02a, 0.9).strokeRoundedRect(x - cs / 2 + 3, y - cs / 2 + 3, cs - 6, cs - 6, 6);
      }
    }
  }

  /** A tap on a glowing square: walk straight there. */
  tapTo(p) {
    if (!this.running || this.ended) return;
    const x = Math.round((p.x - this.ox) / this.cs), y = Math.round((p.y - this.oy) / this.cs);
    if (x < 0 || y < 0 || x >= this.n || y >= this.n) return;
    const dx = x - this.pos.x, dy = y - this.pos.y;
    if ((dx && dy) || (!dx && !dy)) return tock();
    const dir = dx > 0 ? "right" : dx < 0 ? "left" : dy > 0 ? "down" : "up";
    const steps = Math.abs(dx + dy);
    if (steps > this.reach(dir)) return tock();
    this.walk(dir, steps);
  }

  /** Walk some squares one way, a step at a time (a new walk, or getting caught, stops it). */
  walk(dir, steps) {
    const id = ++this.walkId;
    for (let k = 0; k < steps; k++) this.time.delayedCall(k * 110, () => { if (id === this.walkId) this.move(dir); });
  }

  move(dir) {
    if (!this.running || this.ended) return;
    const [dx, dy] = STEPS[dir];
    if (!this.open(this.pos.x + dx, this.pos.y + dy)) return;
    this.pos.x += dx; this.pos.y += dy;
    step();
    this.tweens.add({ targets: this.hero, x: this.px(this.pos.x), y: this.py(this.pos.y), duration: 90 });
    this.drawHints();
    if (this.pos.x === this.exit.x && this.pos.y === this.exit.y) { this.hintG.clear(); return this.win("You found the way out!"); }
    this.checkCaught();
  }

  /** The chaser takes one step along the shortest path to Heather. */
  chase() {
    const nextStep = this.paths(this.pos.x, this.pos.y).get(this.mum.y * this.n + this.mum.x);
    if (nextStep) { this.mum = { x: nextStep[0], y: nextStep[1] }; this.tweens.add({ targets: this.chaser, x: this.px(this.mum.x), y: this.py(this.mum.y), duration: 160 }); }
    this.checkCaught();
  }

  checkCaught() {
    if (this.ended || this.mum.x !== this.pos.x || this.mum.y !== this.pos.y) return;
    this.walkId += 1;
    if (this.hurt("The Mummy got you!")) return;
    this.banner("Caught! Back to the start", { size: 24, color: "#ff8a8a", ms: 700 });
    this.pos = { ...this.home }; this.mum = { ...this.mumHome };
    this.tweens.killTweensOf([this.hero, this.chaser]);
    this.hero.setPosition(this.px(this.pos.x), this.py(this.pos.y));
    this.chaser.setPosition(this.px(this.mum.x), this.py(this.mum.y));
    this.sleep();
    this.drawHints();
  }

  start() { this.banner("Find the way out! 🚪", { size: 26, y: 420, ms: 900, color: "#fff2c8" }); }

  tick(dt) {
    this.mumIn -= dt;
    if (!this.awake) {
      this.zzz.setPosition(this.chaser.x + 16, this.chaser.y - 22 - Math.sin(this.clock * 3) * 4);
      if (this.mumIn <= 0) { this.awake = true; this.zzz.setVisible(false); this.banner("The Mummy is awake!", { size: 20, y: 420, ms: 600, color: "#ff9a8a" }); }
      return;
    }
    if (this.mumIn <= 0) { this.mumIn = this.mumStep; this.chase(); }
  }
}

// ======================================================================
// ORDER (tickets), or SORT (falling items into carts)
// ======================================================================
export class RiftOrderScene extends RiftGame {
  constructor() { super("RiftOrderScene"); }

  build() {
    const d = this.def;
    this.sort = d.mode === "sort";
    this.addHearts(3);
    this.bar = this.progressBar(152);
    this.served = 0;
    this.customer = this.addEmoji(d.customer, W / 2, 230, 84).setDepth(5);
    if (this.sort) return this.buildSort();
    this.timer = this.progressBar(178, 0xff9a6a);
    this.ticketG = this.add.graphics().setDepth(6);
    this.ticket = [];
    this.tray = [];
    const cols = 3, size = 96;
    d.items.forEach((item, k) => {
      const x = W / 2 + ((k % cols) - 1) * (size + 14), y = 560 + Math.floor(k / cols) * (size + 14);
      const bg = this.add.rectangle(x, y, size, size, 0xfff6e0).setStrokeStyle(3, 0x1d1a14).setDepth(5).setInteractive({ useHandCursor: true });
      this.addEmoji(item, x, y, 62).setDepth(6);
      bg.on("pointerdown", () => this.pick(item, bg));
    });
    this.hero = this.addHeather(50, 450, 52).setDepth(7);
  }

  start() { if (this.sort) this.drop(); else this.newOrder(); }

  newOrder() {
    if (this.served >= this.def.orders) return this.win(this.def.customer === "Bouncer" ? "He's stuffed!" : "Perfect!");
    this.want = Array.from({ length: this.def.ticket }, () => pick(this.def.items));
    this.at = 0;
    this.limit = Math.max(4.5, (3 + this.def.ticket * 1.9) / this.level);
    this.left = this.limit;
    this.drawTicket();
  }

  drawTicket() {
    for (const i of this.ticket) i.destroy();
    this.ticket = [];
    const n = this.want.length, gap = 64, x0 = W / 2 - ((n - 1) * gap) / 2;
    this.ticketG.clear().fillStyle(0xfffaf0, 1).fillRoundedRect(x0 - 44, 300, (n - 1) * gap + 88, 84, 10).lineStyle(3, 0x1d1a14).strokeRoundedRect(x0 - 44, 300, (n - 1) * gap + 88, 84, 10);
    this.want.forEach((item, k) => {
      const img = this.addEmoji(item, x0 + k * gap, 342, 48).setDepth(7).setAlpha(k < this.at ? 0.25 : 1);
      this.ticket.push(img);
      if (k < this.at) this.ticket.push(this.add.text(x0 + k * gap, 342, "✔", { fontSize: "30px", color: "#2a9a3a" }).setOrigin(0.5).setDepth(8));
    });
  }

  pick(item, bg) {
    if (!this.running || this.ended || !this.want) return;
    this.tweens.add({ targets: bg, scale: 0.9, duration: 60, yoyo: true });
    if (item !== this.want[this.at]) {
      if (this.hurt("Wrong order! Out of hearts.")) return;
      this.banner("Not that one!", { size: 22, y: 440, ms: 400, color: "#ff8a8a" });
      return;
    }
    pop();
    this.at += 1;
    this.drawTicket();
    if (this.at >= this.want.length) {
      this.served += 1; chime();
      this.bar(this.served / this.def.orders);
      this.tweens.add({ targets: this.customer, scale: this.customer.scale * 1.15, duration: 120, yoyo: true });
      this.want = null;
      this.time.delayedCall(350, () => this.newOrder());
    }
  }

  // --- sort: the treats fall from the top; tap the cart they go on ---
  buildSort() {
    this.carts = this.def.items.map((item, k) => {
      const x = W / 2 + (k - 1) * 122;
      const bg = this.add.rectangle(x, 700, 108, 90, 0x8a5a2a).setStrokeStyle(4, 0x3a2010).setDepth(5).setInteractive({ useHandCursor: true });
      this.addEmoji(item, x, 690, 50).setDepth(6);
      this.add.text(x, 760, "🛞   🛞", { fontSize: "20px" }).setOrigin(0.5).setDepth(6);
      bg.on("pointerdown", () => this.toCart(k, bg));
      return { x, item };
    });
  }

  drop() {
    if (this.ended) return;
    if (this.served >= this.def.orders) return this.win("The square is clear!");
    const k = Math.floor(Math.random() * this.carts.length);
    this.falling = { k, y: 280, sprite: this.addEmoji(this.carts[k].item, W / 2, 280, 58).setDepth(8), v: (150 + this.served * 6) * this.level };
  }

  toCart(k, bg) {
    if (!this.running || !this.falling) return;
    this.tweens.add({ targets: bg, scaleY: 0.9, duration: 60, yoyo: true });
    const f = this.falling;
    this.falling = null;
    if (k !== f.k) {
      f.sprite.destroy();
      if (this.hurt("Wrong cart!")) return;
      return this.time.delayedCall(300, () => this.drop());
    }
    pop();
    this.served += 1;
    this.bar(this.served / this.def.orders);
    this.tweens.add({ targets: f.sprite, x: this.carts[k].x, y: 680, scale: 0.2, duration: 160, onComplete: () => { f.sprite.destroy(); this.drop(); } });
  }

  tick(dt) {
    if (this.sort) {
      const f = this.falling;
      if (!f) return;
      f.y += f.v * dt;
      f.sprite.setY(f.y);
      if (f.y > 630) { this.falling = null; f.sprite.destroy(); if (this.hurt("Splat! It hit the ground.")) return; this.drop(); }
      return;
    }
    if (!this.want) return;
    this.left -= dt;
    this.timer(this.left / this.limit);
    if (this.left <= 0) {
      if (this.hurt("Too slow! Out of hearts.")) return;
      this.banner("Too slow!", { size: 22, y: 440, ms: 400, color: "#ff8a8a" });
      this.newOrder();
    }
  }
}

// ======================================================================
// SPOT THE ROGUE REFLECTION
// ======================================================================
export class RiftSpotScene extends RiftGame {
  constructor() { super("RiftSpotScene"); }

  build() {
    this.addHearts(3);
    this.bar = this.progressBar(152);
    this.timer = this.progressBar(178, 0xff9a6a);
    this.round = 0;
    this.cols = 4; this.rows = 6;
    this.cell = 80;
    this.mirrors = [];
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      const x = W / 2 + (c - (this.cols - 1) / 2) * this.cell, y = 250 + r * this.cell;
      this.add.rectangle(x, y, this.cell - 6, this.cell - 6, 0x2a2a4a).setStrokeStyle(2, 0xc8c8e8).setDepth(2);
      const img = this.addHeather(x, y, this.cell - 18).setDepth(3).setInteractive({ useHandCursor: true });
      img.baseScale = img.scale;
      const m = { img, x, y };
      img.on("pointerdown", () => this.tap(m));
      this.mirrors.push(m);
    }
  }

  start() { this.nextRound(); }

  nextRound() {
    if (this.round >= this.def.rounds) return this.win("Gotcha, Evil Heather!");
    this.round += 1;
    this.bar((this.round - 1) / this.def.rounds);
    this.rogue = pick(this.mirrors);
    // how the rogue differs: first a lot, later only a little
    const kinds = ["flip", "late", "spin", "late", "slow", "late"];
    this.kind = kinds[(this.round - 1) % kinds.length];
    this.offset = Math.max(0.6, 1.7 - this.round * 0.18);
    this.limit = 14 / this.level;
    this.left = this.limit;
    this.live = true;
  }

  tap(m) {
    if (!this.running || !this.live) return;
    if (m === this.rogue) {
      this.live = false; zap();
      this.cameras.main.flash(120, 255, 200, 220);
      m.img.setTint(0xff6a8a);
      this.time.delayedCall(450, () => { m.img.clearTint(); this.nextRound(); });
    } else if (this.hurt("That was only you…")) return;
  }

  tick(dt) {
    const t = this.clock * 2.4;
    for (const m of this.mirrors) {
      let a = Math.sin(t) * 14, s = 1 + Math.sin(t * 2) * 0.06, fx = false;
      if (m === this.rogue && this.live) {
        if (this.kind === "flip") fx = true;
        if (this.kind === "late") { a = Math.sin(t - this.offset) * 14; s = 1 + Math.sin((t - this.offset) * 2) * 0.06; }
        if (this.kind === "spin") a = -a;
        if (this.kind === "slow") { a = Math.sin(t * 0.7) * 14; }
      }
      m.img.setAngle(a).setScale(m.img.baseScale * s).setFlipX(fx);
    }
    if (!this.live) return;
    this.left -= dt;
    this.timer(this.left / this.limit);
    if (this.left <= 0) {
      this.live = false;
      if (this.hurt("She slipped away!")) return;
      this.nextRound();
      this.round -= 1; // (the same round again)
      this.bar((this.round - 1) / this.def.rounds);
    }
  }
}

// ======================================================================
// JIGSAW (swap two pieces)
// ======================================================================
export class RiftJigsawScene extends RiftGame {
  constructor() { super("RiftJigsawScene"); }

  picture() {
    const key = `tl-jig-${this.worldN}`;
    if (this.textures.exists(key)) return key;
    const size = 330;
    const tex = this.textures.createCanvas(key, size, size);
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size * 0.7);
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.4, "#c8c8ff"); g.addColorStop(1, "#d23a4a");
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    for (let k = 0; k < 12; k++) {
      ctx.save(); ctx.translate(size / 2, size / 2); ctx.rotate((k * Math.PI) / 6);
      ctx.fillStyle = k % 2 ? "rgba(255,90,140,.55)" : "rgba(90,200,255,.55)";
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(40, 150); ctx.lineTo(-40, 150); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.lineWidth = 18; ctx.strokeStyle = "#c8b060"; ctx.strokeRect(9, 9, size - 18, size - 18);
    ctx.font = "120px 'Apple Color Emoji','Segoe UI Emoji',sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("🪞", size / 2, size / 2 + 8);
    tex.refresh();
    return key;
  }

  build() {
    this.n = this.def.grid ?? 3;
    this.addHearts(3);
    this.timer = this.progressBar(152, 0xff9a6a);
    const key = this.picture();
    const tex = this.textures.get(key);
    const size = 330, ps = size / this.n;
    this.ps = ps;
    this.ox = W / 2 - size / 2 + ps / 2;
    this.oy = 260 + ps / 2;
    this.add.rectangle(W / 2, 260 + size / 2, size + 12, size + 12, 0x000000, 0.5).setDepth(1);
    // a small guide of the finished picture
    fit(this.add.image(W / 2, 680, key), 110).setDepth(2).setAlpha(0.9);
    label(this, W / 2, 750, "the mirror frame", 12, "#ffffff");
    this.pieces = [];
    for (let k = 0; k < this.n * this.n; k++) {
      const frame = `p${k}`;
      if (!tex.has(frame)) tex.add(frame, 0, (k % this.n) * ps, Math.floor(k / this.n) * ps, ps, ps);
      const img = this.add.image(0, 0, key, frame).setDepth(3).setInteractive({ useHandCursor: true });
      const p = { k, img, at: k };
      img.on("pointerdown", () => this.select(p));
      this.pieces.push(p);
    }
    this.scramble();
    this.sel = this.add.rectangle(0, 0, ps, ps).setStrokeStyle(5, 0xffe680).setDepth(4).setVisible(false);
    this.limit = 70 / this.level;
  }

  scramble() {
    let order;
    do order = shuffle(this.pieces.map((p) => p.k)); while (order.every((v, i) => v === i));
    this.pieces.forEach((p, i) => { p.at = order[i]; this.place(p, false); });
  }

  place(p, anim = true) {
    const x = this.ox + (p.at % this.n) * this.ps, y = this.oy + Math.floor(p.at / this.n) * this.ps;
    if (anim) this.tweens.add({ targets: p.img, x, y, duration: 150 }); else p.img.setPosition(x, y);
  }

  select(p) {
    if (!this.running || this.ended) return;
    if (!this.picked) { this.picked = p; this.sel.setPosition(p.img.x, p.img.y).setVisible(true); tickSfx(); return; }
    const a = this.picked;
    this.picked = null; this.sel.setVisible(false);
    if (a === p) return;
    [a.at, p.at] = [p.at, a.at];
    this.place(a); this.place(p); pop();
    if (this.pieces.every((q) => q.at === q.k)) this.time.delayedCall(200, () => this.win("The frame is whole!"));
  }

  start() {}
  tick() {
    this.timer(1 - this.clock / this.limit);
    if (this.clock >= this.limit) {
      this.clock = 0;
      if (this.hurt("The chamber shifted too many times!")) return;
      this.banner("The chamber shifts!", { size: 24, color: "#ff8a8a", ms: 600 });
      this.cameras.main.shake(250, 0.01);
      // (two pieces swap back out of place)
      const right = this.pieces.filter((q) => q.at === q.k);
      if (right.length >= 2) { const [a, b] = shuffle(right); [a.at, b.at] = [b.at, a.at]; this.place(a); this.place(b); }
    }
  }
}

// ======================================================================
// ICE-CHIP PUZZLE
// ======================================================================
export class RiftChipScene extends RiftGame {
  constructor() { super("RiftChipScene"); }

  build() {
    this.cols = 6; this.rows = 8;
    this.cs = 58;
    this.ox = W / 2 - (this.cols * this.cs) / 2 + this.cs / 2;
    this.oy = 230 + this.cs / 2;
    this.addHearts(3);
    this.chipsText = label(this, W / 2, 178, "", 16, "#bfefff");
    this.layout();
  }

  layout() {
    for (const o of this.objs ?? []) o.destroy();
    this.objs = [];
    const { cols, rows } = this;
    // a safe path that winds from the bottom up to the core: on most rows it wanders sideways
    // a few cells first, and the red ice packs in round it, so there's no going straight up
    const start = { x: Math.floor(cols / 2), y: rows - 1 };
    const path = new Set([`${start.x},${start.y}`]);
    let x = start.x, y = start.y, last = 0;
    while (y > 0) {
      if (Math.random() < 0.8) {
        let dir = last ? -last : Math.random() < 0.5 ? -1 : 1; // (zig one way, then zag back)
        if (x + dir < 0 || x + dir >= cols) dir = -dir;
        const run = 1 + Math.floor(Math.random() * 3);
        for (let k = 0; k < run && x + dir >= 0 && x + dir < cols; k++) { x += dir; path.add(`${x},${y}`); }
        last = dir;
      }
      y -= 1;
      path.add(`${x},${y}`);
    }
    const core = { x, y: 0 };
    this.cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const onPath = path.has(`${c},${r}`);
      const cell = { c, r, open: c === start.x && r === start.y, red: !onPath && Math.random() < 0.72, core: c === core.x && r === core.y };
      const px = this.ox + c * this.cs, py = this.oy + r * this.cs;
      cell.bg = this.add.rectangle(px, py, this.cs - 4, this.cs - 4, cell.open ? 0x0e2234 : cell.red ? 0xf0b0b0 : 0xd8f0ff).setStrokeStyle(2, cell.red ? 0xd02020 : 0x7ab0d8).setDepth(3).setInteractive({ useHandCursor: true });
      cell.bg.on("pointerdown", () => this.chip(cell));
      this.objs.push(cell.bg);
      if (cell.red) this.objs.push(this.add.text(px, py, "⚡", { fontSize: "22px" }).setOrigin(0.5).setDepth(4));
      if (cell.core) this.objs.push(this.addEmoji("💠", px, py, 40).setDepth(5));
      this.cells.push(cell);
    }
    // monster cages beside the red ice
    for (const cell of this.cells) if (cell.red && Math.random() < 0.3) this.objs.push(this.addEmoji("Frozen Monster", this.ox + cell.c * this.cs + 16, this.oy + cell.r * this.cs - 16, 20).setDepth(4));
    this.hero = this.addHeather(this.ox + start.x * this.cs, this.oy + start.y * this.cs, 44).setDepth(6);
    this.objs.push(this.hero);
    this.chips = path.size - 1 + 2;
    this.chipsText.setText(`⛏ ${this.chips} chips left`);
  }

  at(c, r) { return this.cells.find((q) => q.c === c && q.r === r); }

  chip(cell) {
    if (!this.running || this.ended || cell.open) return;
    const next = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => this.at(cell.c + dx, cell.r + dy)?.open);
    if (!next) { this.banner("Chip next to an open space", { size: 16, y: 720, ms: 400 }); return; }
    if (cell.red) {
      boom(); cell.bg.setFillStyle(0xff4a4a);
      if (this.hurt("The cages cracked open!")) return;
      this.banner("The cages rattle! Start over.", { size: 20, color: "#ff8a8a", ms: 700 });
      return this.time.delayedCall(900, () => this.layout());
    }
    cell.open = true; zap();
    cell.bg.setFillStyle(0x0e2234);
    this.chips -= 1;
    this.chipsText.setText(`⛏ ${this.chips} chips left`);
    this.tweens.add({ targets: this.hero, x: cell.bg.x, y: cell.bg.y, duration: 120 });
    if (cell.core) return this.win("The Frostfire Core!");
    if (this.chips <= 0) {
      if (this.hurt("Your pick broke!")) return;
      this.time.delayedCall(500, () => this.layout());
    }
  }
}

// ======================================================================
// FREQUENCY RINGS
// ======================================================================
export class RiftRingsScene extends RiftGame {
  constructor() { super("RiftRingsScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "snap"; }
  keyTargets() { return this.radii.map((r) => ({ x: this.cx, y: this.cy - r, w: 40, h: 40 })); }

  build() {
    this.cx = W / 2; this.cy = 470;
    this.radii = [60, 100, 140, 180];
    this.timer = this.progressBar(152, 0xd8c8ff);
    this.limit = 80 / this.level;
    // the beam from the top
    this.beam = this.add.graphics().setDepth(2);
    this.g = this.add.graphics().setDepth(3);
    this.angles = this.radii.map(() => 1 + Math.floor(Math.random() * 7)); // in eighths (0 = lined up)
    this.shown = [...this.angles];
    this.addHeather(this.cx, this.cy, 64).setDepth(4);
    label(this, W / 2, 700, "Turning a ring nudges the next one out, too", 13, "#d8c8ff");
    this.input.on("pointerdown", (p) => {
      if (!this.running || this.ended) return;
      const d = Math.hypot(p.x - this.cx, p.y - this.cy);
      const k = this.radii.findIndex((r) => Math.abs(d - r) < 20);
      if (k >= 0) this.turn(k);
    });
  }

  turn(k) {
    this.angles[k] = (this.angles[k] + 1) % 8;
    if (k + 1 < this.radii.length) this.angles[k + 1] = (this.angles[k + 1] + 7) % 8;
    note(300 + k * 120, 0.15);
    if (this.angles.every((a) => a === 0)) { chime(); this.time.delayedCall(350, () => this.win("The gate opens!")); }
  }

  start() {}
  tick(dt) {
    this.timer(1 - this.clock / this.limit);
    if (this.clock >= this.limit && !this.ended) return this.lose("The frequency faded…");
    this.g.clear();
    this.radii.forEach((r, k) => {
      // ease toward the target angle
      let diff = this.angles[k] - this.shown[k];
      if (diff > 4) diff -= 8; if (diff < -4) diff += 8;
      this.shown[k] += diff * Math.min(1, dt * 12);
      const a = -Math.PI / 2 + (this.shown[k] * Math.PI) / 4;
      const on = this.angles[k] === 0;
      this.g.lineStyle(14, on ? 0xd8c8ff : 0x5a4a8a, 1).beginPath().arc(this.cx, this.cy, r, a + 0.32, a + Math.PI * 2 - 0.32).strokePath();
    });
    const lined = this.angles.findIndex((a) => a !== 0);
    const reach = lined < 0 ? this.cy : this.cy - this.radii[this.radii.length - 1 - [...this.angles].reverse().findIndex((a) => a !== 0)];
    this.beam.clear().fillStyle(0xd8c8ff, 0.25 + Math.sin(this.clock * 6) * 0.08).fillRect(this.cx - 10, 180, 20, Math.max(0, reach - 180));
  }
}
