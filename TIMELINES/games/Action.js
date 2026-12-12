// A Tear Through Timelines: the action mini-games. Each is one kind of game,
// themed by its timeline and the game's options (PackData.js WORLDS[].games).
//   RiftRunScene   — side-on run: tap to jump, swipe down to duck (modes: flip, melt; gaps; a chaser behind)
//   RiftLanesScene — top-down, three lanes: swipe/tap left or right (modes: race, swim, surf)
//   RiftSneakScene — hold to move, let go when watched (modes: guards, heist, lasers)
//   RiftArenaScene — drag to dodge a boss (modes: shoot, charge, reflect)
//   RiftAimScene   — drag to aim all round; shots fire by themselves (mode: lantern)
//   RiftHopScene   — hop up rows (modes: road, sink, shards, debris, illusion, crack)

import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../../src/game/config.js";
import { FONT } from "../../src/game/ui/Common.js";
import { pop, step, whoosh, zap, boom, flap } from "../../src/game/ui/Sfx.js";
import RiftGame, { clamp, fit, hex, pick } from "../RiftBase.js";
import { emojiTex } from "../RiftArt.js";

// ======================================================================
// RUN
// ======================================================================
/** Ancient Egypt's obstacles, drawn (they have no emoji): a fallen obelisk, a broken column, a carved stone lintel. */
function egyptTex(scene, name) {
  const key = `run-${name}`;
  if (scene.textures.exists(key)) return key;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const SAND = 0xd8b070, EDGE = 0x6a4a20, GOLD = 0xf2c84a, INK = 0x7a5420;
  if (name === "obelisk") { // lying on its side, tip pointing at Heather
    g.fillStyle(SAND).fillPoints([{ x: 96, y: 8 }, { x: 22, y: 12 }, { x: 4, y: 24 }, { x: 22, y: 36 }, { x: 96, y: 40 }], true);
    g.fillStyle(GOLD).fillTriangle(22, 12, 4, 24, 22, 36);
    g.lineStyle(3, EDGE).strokePoints([{ x: 96, y: 8 }, { x: 22, y: 12 }, { x: 4, y: 24 }, { x: 22, y: 36 }, { x: 96, y: 40 }], true);
    g.fillStyle(INK); for (let x = 32; x < 90; x += 14) { g.fillCircle(x, 19, 2.5); g.fillRect(x - 3, 26, 6, 2); g.fillRect(x - 1, 29, 2, 5); }
    g.generateTexture(key, 100, 44);
  } else if (name === "column") { // a broken lotus column
    g.fillStyle(SAND).fillRect(10, 14, 36, 50).fillStyle(0xc89a58).fillRect(10, 14, 8, 50);
    g.fillStyle(0x2a8a8a).fillRect(8, 50, 40, 6).fillStyle(0xb8402a).fillRect(8, 40, 40, 4);
    g.fillStyle(SAND).fillPoints([{ x: 10, y: 14 }, { x: 18, y: 6 }, { x: 26, y: 12 }, { x: 34, y: 2 }, { x: 46, y: 10 }, { x: 46, y: 14 }], true);
    g.lineStyle(3, EDGE).strokeRect(10, 14, 36, 50).fillStyle(0xc89a58).fillRect(4, 62, 48, 6);
    g.generateTexture(key, 56, 70);
  } else if (name === "lintel") { // a carved slab swinging on two ropes: duck!
    g.fillStyle(0x9a7a40).fillRect(2, 2, 116, 46).fillStyle(SAND).fillRect(6, 6, 108, 38);
    g.lineStyle(3, EDGE).strokeRect(2, 2, 116, 46);
    g.fillStyle(0x2a8a8a).fillRect(6, 6, 108, 5).fillStyle(0xb8402a).fillRect(6, 39, 108, 5);
    g.fillStyle(INK); // (an eye of Horus and some glyphs)
    g.fillEllipse(60, 25, 22, 10).fillStyle(SAND).fillCircle(60, 25, 3).fillStyle(INK).fillRect(64, 30, 3, 8);
    for (const x of [20, 34, 86, 100]) { g.fillCircle(x, 19, 3); g.fillRect(x - 4, 26, 8, 2); g.fillRect(x - 1, 29, 2, 7); }
    g.generateTexture(key, 120, 50);
  }
  g.destroy();
  return key;
}

const HIGH_BOTTOM = 40; // how far above the ground hanging things stop: a duck (34 tall) fits under, a stand (62) doesn't

export class RiftRunScene extends RiftGame {
  constructor() { super("RiftRunScene"); }
  backdropOpts() { return { groundY: 640 }; }

  build() {
    const d = this.def;
    this.flip = d.mode === "flip";
    this.melt = d.mode === "melt";
    this.GROUND = 640;
    this.CEIL = 250;
    if (this.flip) this.add.rectangle(W / 2, (this.CEIL + 150) / 2, W, this.CEIL - 150, this.look.ground).setDepth(1);
    this.addHearts(3);
    this.bar = this.progressBar(152);
    this.bar(0);
    this.hx = 120;
    this.feet = this.GROUND; this.vy = 0; this.side = 1; // (1: floor, -1: ceiling — the flip mode)
    this.hero = this.addHeather(this.hx, this.GROUND, 62).setOrigin(0.5, 1).setDepth(10);
    this.heroScale = this.hero.scale;
    if (d.chaser) {
      this.chaser = this.addEmoji(d.chaser, 34, this.GROUND - 40, 84).setDepth(9);
      this.chaserX = 34;
    }
    this.items = [];
    this.dist = 0;
    this.nextSpawn = 300;
    this.invuln = 0;
    this.speed = 300 * this.level * (this.def.pace ?? 1);
    this.swipes({
      onTap: (p) => this.tap(p),
      onSwipe: (dir) => { if (dir === "down") this.duck(); else if (dir === "up") this.tap(null); else this.tap(null); },
    });
  }

  start() { this.banner("Run!", { color: this.look.accent, y: 400 }); }

  tap(p) {
    if (!this.running) return;
    if (this.flip) { this.side *= -1; flap(); return; }
    if (this.melt && p) {
      const wall = this.items.find((it) => it.kind === "wall" && !it.melted && it.x > this.hx && it.x - this.hx < 300);
      if (wall) { wall.melted = true; zap(); this.beam(wall); return; }
    }
    if (this.feet >= this.GROUND - 1) { this.vy = -880; flap(); }
  }
  duck() { if (this.running && !this.flip) { this.duckUntil = this.time.now + 600; whoosh(); } }

  beam(wall) {
    const g = this.add.graphics().setDepth(12);
    g.lineStyle(10, 0xff9a3a, 0.8).lineBetween(this.hx + 20, this.feet - 34, wall.x, this.GROUND - 60);
    g.lineStyle(4, 0xffffff, 1).lineBetween(this.hx + 20, this.feet - 34, wall.x, this.GROUND - 60);
    this.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
    this.tweens.add({ targets: wall.sprite, alpha: 0.12, scaleY: 0.2, duration: 260 });
  }

  spawn() {
    const d = this.def;
    const r = Math.random();
    let kind = "block";
    if (this.flip) kind = "block";
    else if (this.melt) kind = r < 0.55 ? "wall" : "block";
    else if (d.gaps && r < 0.4) kind = "pit";
    else if ((d.chaser || d.high) && r < (d.highChance ?? (d.high ? 0.45 : 0.28))) kind = "high";
    const side = this.flip ? (Math.random() < 0.5 ? 1 : -1) : 1;
    const it = { kind, x: W + 60, side, w: kind === "pit" ? 90 + Math.random() * 40 : 44 };
    if (kind === "pit") {
      it.sprite = this.add.rectangle(it.x + it.w / 2, this.GROUND + 100, it.w, 200, this.look.dark).setDepth(2);
    } else if (kind === "wall") {
      it.sprite = this.add.rectangle(it.x, this.GROUND - 70, 40, 140, 0xbfefff).setStrokeStyle(3, 0x5ab0e0).setDepth(8);
    } else if (kind === "high") {
      // (it hangs from above, down to just over a ducking Heather's head: jumping won't clear it)
      const y = this.GROUND - HIGH_BOTTOM - 22;
      it.sprite = d.overhead === "lintel" ? this.add.image(it.x, y, egyptTex(this, "lintel")).setDisplaySize(84, 36).setDepth(8)
        : this.addEmoji(d.mode === "flip" ? "🔻" : d.chaser === "🌑" ? "🖤" : "🪨", it.x, y, 46).setDepth(8);
      it.rope = this.add.graphics().setDepth(7);
    } else {
      const y = side === 1 ? this.GROUND - 22 : this.CEIL + 22;
      const what = pick(d.obstacles ?? ["🪨"]);
      it.sprite = (["obelisk", "column"].includes(what) ? fit(this.add.image(it.x, this.GROUND, egyptTex(this, what)), 56).setOrigin(0.5, 1) : this.addEmoji(what, it.x, y, 48)).setDepth(8).setFlipY(side === -1);
    }
    this.items.push(it);
  }

  tick(dt, time) {
    const px = this.speed * dt;
    this.dist += px / 10;
    this.bar(this.dist / this.def.goal);
    if (this.dist >= this.def.goal) return this.win("Made it!");
    // spawn
    this.nextSpawn -= px;
    if (this.nextSpawn <= 0) { this.spawn(); this.nextSpawn = (280 + Math.random() * 220) * (this.def.pace ?? 1) ** 0.5 / Math.sqrt(this.level); }
    // Heather
    const ducking = time < (this.duckUntil ?? 0);
    if (this.flip) {
      const target = this.side === 1 ? this.GROUND : this.CEIL;
      this.feet += (target - this.feet) * Math.min(1, dt * 14);
      this.hero.setFlipY(this.side === -1).setOrigin(0.5, this.side === 1 ? 1 : 0).setY(this.feet);
    } else {
      this.vy += 2500 * dt;
      this.feet = Math.min(this.GROUND, this.feet + this.vy * dt);
      if (this.feet >= this.GROUND) this.vy = 0;
      this.hero.setY(this.feet).setScale(this.heroScale, this.heroScale * (ducking ? 0.55 : 1));
    }
    this.hero.setAlpha(time < this.invuln ? (Math.floor(time / 80) % 2 ? 0.3 : 1) : 1);
    if (this.chaser) {
      this.chaserX += (Math.max(34, this.chaserX - 4 * dt) - this.chaserX);
      this.chaser.setPosition(this.chaserX + Math.sin(this.clock * 8) * 3, this.GROUND - 40 + Math.sin(this.clock * 5) * 4);
    }
    // obstacles
    const top = this.feet - (ducking ? 34 : 62);
    for (const it of this.items) {
      it.x -= px;
      if (it.kind === "pit") it.sprite.setX(it.x + it.w / 2); else it.sprite.setX(it.x);
      if (it.rope) it.rope.clear().lineStyle(3, 0x5a3a1a, 1).lineBetween(it.x - 22, 200, it.x - 22, it.sprite.y - 14).lineBetween(it.x + 22, 200, it.x + 22, it.sprite.y - 14);
      if (it.hit || time < this.invuln) continue;
      let hit = false;
      if (it.kind === "pit") hit = this.feet >= this.GROUND - 1 && this.hx > it.x + 14 && this.hx < it.x + it.w - 14;
      else if (Math.abs(it.x - this.hx) < 34) {
        if (this.flip) hit = it.side === this.side;
        else if (it.kind === "high") hit = top < this.GROUND - HIGH_BOTTOM; // (only a duck gets under)
        else if (it.kind === "wall") hit = !it.melted;
        else hit = this.feet > this.GROUND - 46;
      }
      if (hit) {
        it.hit = true;
        this.invuln = time + 1100;
        if (it.kind === "pit") { this.feet = this.GROUND - 120; this.vy = -500; }
        if (this.chaser) this.chaserX = Math.min(this.hx - 50, this.chaserX + 22);
        if (this.hurt(this.def.chaserName ? `Caught by ${this.def.chaserName}!` : "Ouch! Try again.")) return;
      }
    }
    this.items = this.items.filter((it) => { if (it.x < -160) { it.sprite.destroy(); it.rope?.destroy(); return false; } return true; });
  }
}

// ======================================================================
// LANES
// ======================================================================
const LANES = [100, 195, 290];
export class RiftLanesScene extends RiftGame {
  constructor() { super("RiftLanesScene"); }
  backdropOpts() { return { groundY: 170, props: false }; }

  build() {
    const d = this.def;
    this.mode = d.mode ?? "dodge";
    // the track: three lanes
    const g = this.add.graphics().setDepth(1);
    const trackColor = { race: 0xc8a878, swim: 0x1a6aa0, surf: 0x2a9ad0 }[this.mode] ?? this.look.ground;
    g.fillStyle(trackColor, 1).fillRect(40, 170, W - 80, H - 170);
    this.stripes = this.add.graphics().setDepth(1);
    this.addHearts(3);
    this.bar = this.progressBar(152);
    this.lane = 1;
    this.hero = this.addHeather(LANES[1], 700, 62).setDepth(10);
    this.items = [];
    this.spawnIn = 0.8;
    this.timeLeft = d.goal * 0.5;
    this.total = this.timeLeft;
    this.speed = 340 * this.level;
    this.slowUntil = 0; this.boostUntil = 0; this.invuln = 0;
    this.stripeY = 0;
    if (this.mode === "race") {
      this.rivals = [0, 1, 2].map((k) => ({ r: -90 - k * 70, lane: k, rate: 0.98 + k * 0.03, sprite: this.addEmoji("Rival Chariot Racer", LANES[k], 600, 50).setDepth(9) }));
      this.placeText = this.add.text(W - 20, 128, "", { fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#fff", stroke: "#000", strokeThickness: 4 }).setOrigin(1, 0.5).setDepth(60);
    }
    if (this.mode === "swim") {
      this.air = 1;
      this.airBar = this.progressBar(176, 0x9ff4ff);
    }
    if (this.mode === "surf") {
      this.tricks = 0;
      this.trickText = this.add.text(W - 20, 128, "🌊 0", { fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#fff", stroke: "#000", strokeThickness: 4 }).setOrigin(1, 0.5).setDepth(60);
    }
    this.swipes({
      onSwipe: (dir) => { if (dir === "left") this.move(-1); else if (dir === "right") this.move(1); },
      onTap: (p) => this.move(p.x < W / 2 ? -1 : 1),
    });
  }

  start() { this.banner("Go!", { color: this.look.accent, y: 400 }); }

  move(d) {
    const to = clamp(this.lane + d, 0, 2);
    if (to === this.lane) return;
    this.lane = to;
    step();
    this.tweens.add({ targets: this.hero, x: LANES[to], duration: 110, ease: "Quad.easeOut" });
  }

  spawn() {
    const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
    const n = Math.random() < 0.35 * this.level ? 2 : 1;
    for (let k = 0; k < n; k++) this.items.push({ kind: "bad", lane: lanes[k], y: -40, sprite: this.addEmoji(pick(this.def.obstacles), LANES[lanes[k]], -40, 52).setDepth(8) });
    const free = lanes[2];
    const good = this.mode === "race" ? (Math.random() < 0.55 ? "⚡" : null) : this.mode === "swim" ? (Math.random() < 0.6 ? "🫧" : null) : this.mode === "surf" ? (Math.random() < 0.6 ? "🌊" : null) : null;
    if (good) this.items.push({ kind: "good", icon: good, lane: free, y: -110, sprite: this.addEmoji(good, LANES[free], -110, 46).setDepth(7) });
  }

  factor(time) { return time < this.slowUntil ? 0.6 : time < this.boostUntil ? 1.5 : 1; }

  tick(dt, time) {
    const f = this.factor(time);
    const v = this.speed * f * dt;
    this.timeLeft -= dt;
    this.bar(1 - this.timeLeft / this.total);
    // the track scrolls
    this.stripeY = (this.stripeY + v) % 80;
    this.stripes.clear().fillStyle(0xffffff, 0.35);
    for (let y = 170 - 80 + this.stripeY; y < H; y += 80) { this.stripes.fillRect(146, y, 4, 40); this.stripes.fillRect(240, y, 4, 40); }
    this.spawnIn -= dt * f;
    if (this.spawnIn <= 0) { this.spawn(); this.spawnIn = (0.75 + Math.random() * 0.4) / this.level; }
    this.hero.setAlpha(time < this.invuln ? (Math.floor(time / 80) % 2 ? 0.35 : 1) : 1);
    for (const it of this.items) {
      it.y += v;
      it.sprite.setY(it.y);
      if (it.done || it.lane !== this.lane || Math.abs(it.y - 700) > 40) continue;
      it.done = true;
      if (it.kind === "good") {
        it.sprite.destroy(); pop();
        if (it.icon === "⚡") { this.boostUntil = time + 2000; this.banner("Boost!", { size: 20, y: 560, ms: 400, color: "#ffe14a" }); }
        if (it.icon === "🫧") this.air = Math.min(1, this.air + 0.4);
        if (it.icon === "🌊") { this.tricks += 1; this.trickText.setText(`🌊 ${this.tricks}`); this.banner(pick(["Flip!", "Rad!", "Tubular!", "Spin!"]), { size: 20, y: 560, ms: 400, color: "#9ff4ea" }); }
      } else if (time >= this.invuln) {
        this.invuln = time + 1000;
        this.slowUntil = time + 1200;
        if (this.hurt(this.mode === "race" ? "Crashed out of the race!" : "Knocked out!")) return;
      }
    }
    this.items = this.items.filter((it) => { if (it.y > H + 60 || (it.done && it.kind === "good")) { if (it.y > H + 60) it.sprite.destroy(); return it.y <= H + 60 && !(it.done && it.kind === "good"); } return true; });
    if (this.mode === "swim") {
      this.air -= dt / 9;
      this.airBar(this.air);
      if (this.air <= 0) { this.air = 0.6; if (this.hurt("Out of air!")) return; }
    }
    if (this.mode === "race") {
      for (const r of this.rivals) {
        r.r += (f - r.rate) * this.speed * dt * 0.35;
        r.sprite.setPosition(LANES[r.lane], 700 + r.r).setVisible(700 + r.r > 160 && 700 + r.r < H + 30);
      }
      const place = 1 + this.rivals.filter((r) => r.r < 0).length;
      this.placeText.setText(["", "🥇 1st", "🥈 2nd", "🥉 3rd", "4th"][place]);
      this.place = place;
    }
    if (this.timeLeft <= 0) {
      if (this.mode === "race" && this.place > 1) return this.lose(`You finished ${["", "1st", "2nd", "3rd", "4th"][this.place]}. Grab more boosts!`);
      this.win(this.mode === "race" ? "First place!" : this.mode === "surf" ? `${this.tricks} tricks!` : "Made it!");
    }
  }
}

// ======================================================================
// SNEAK
// ======================================================================
export class RiftSneakScene extends RiftGame {
  constructor() { super("RiftSneakScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "tap"; }
  backdropOpts() { return { groundY: 230, props: false }; }

  build() {
    const d = this.def;
    this.mode = d.mode ?? "guards";
    const g = this.add.graphics().setDepth(1);
    g.fillStyle(this.mode === "lasers" ? 0x10102a : this.mode === "heist" ? 0x5a4a2a : 0x2a2234, 1).fillRect(110, 230, W - 220, H - 290);
    g.lineStyle(3, 0x000000, 0.6).strokeRect(110, 230, W - 220, H - 290);
    this.addHearts(3);
    this.bar = this.progressBar(152, 0x9cff7a);
    this.progress = 0;
    this.goal = d.goal ?? 10;
    // the watcher at the top
    const watcher = this.mode === "lasers" ? "📡" : d.guard;
    this.guard = this.addEmoji(watcher, W / 2, 250, 80).setDepth(6);
    this.eye = this.add.text(W / 2 + 46, 214, "", { fontSize: "28px" }).setOrigin(0.5).setDepth(7);
    this.cone = this.add.graphics().setDepth(5);
    // hiding spots / laser lines along the path
    this.spots = [];
    if (this.mode === "guards") for (let k = 0; k < 4; k++) this.spots.push(this.addEmoji(pick(d.hide), k % 2 ? W - 76 : 76, 360 + k * 100, 46).setDepth(3));
    if (this.mode === "lasers") this.laserYs = [340, 440, 540, 640];
    this.lasers = this.add.graphics().setDepth(4);
    this.hero = this.addHeather(W / 2, 740, 56).setDepth(8);
    if (this.mode === "heist") this.egg = this.addEmoji("🥚", W / 2, 300, 40).setDepth(7);
    this.state = "safe"; this.stateLeft = 2;
    this.holding = false;
    this.input.on("pointerdown", (p) => { if (p.y > 120) this.holding = true; });
    this.input.on("pointerup", () => { this.holding = false; });
    this.hint = this.add.text(W / 2, H - 40, "Hold to move · let go to hide", { fontFamily: FONT, fontSize: "14px", color: "#ffffff", stroke: "#000", strokeThickness: 3 }).setOrigin(0.5).setDepth(60);
  }

  start() {}

  nextState() {
    const L = this.level;
    const lasers = this.mode === "lasers";
    if (this.state === "safe") { this.state = "warn"; this.stateLeft = lasers ? 0.45 : 0.8 / L; }
    else if (this.state === "warn") { this.state = "watch"; this.stateLeft = lasers ? 1.1 : 1 + Math.random() * 1; }
    else { this.state = "safe"; this.stateLeft = lasers ? 1.4 / L : 1.1 + Math.random() * 1.6 / L; }
  }

  tick(dt, time) {
    this.stateLeft -= dt;
    if (this.stateLeft <= 0) this.nextState();
    const watching = this.state === "watch";
    const moving = this.holding;
    if (moving) this.progress = Math.min(this.goal, this.progress + dt * 1.25);
    this.bar(this.progress / this.goal);
    const f = this.progress / this.goal;
    // where Heather is on the path (or the egg, coming out of the nest)
    if (this.mode === "heist") { this.egg.setY(300 + f * 380); this.hero.setY(740); this.hero.setAngle(moving ? Math.sin(this.clock * 20) * 4 : 0); }
    else this.hero.setY(740 - f * 420).setAngle(moving ? Math.sin(this.clock * 14) * 6 : 0);
    // the watcher
    this.eye.setText(this.state === "safe" ? (this.mode === "lasers" ? "" : "💤") : this.state === "warn" ? "❗" : "👁️");
    this.cone.clear();
    if (this.mode !== "lasers" && (watching || this.state === "warn")) {
      this.cone.fillStyle(this.mode === "heist" ? 0xff6a4a : 0xfff27a, watching ? 0.32 : 0.1).fillTriangle(W / 2, 270, 112, H - 70, W - 112, H - 70);
    }
    this.lasers.clear();
    if (this.mode === "lasers") for (const y of this.laserYs) {
      if (watching) { this.lasers.lineStyle(6, 0xff2a4a, 0.9).lineBetween(110, y, W - 110, y); this.lasers.lineStyle(2, 0xffffff, 1).lineBetween(110, y, W - 110, y); }
      else if (this.state === "warn") this.lasers.lineStyle(2, 0xff2a4a, Math.floor(this.clock * 12) % 2 ? 0.6 : 0.15).lineBetween(110, y, W - 110, y);
    }
    if (watching && moving && time > (this.invuln ?? 0)) {
      this.invuln = time + 900;
      this.progress = Math.max(0, this.progress - 1.6);
      this.holding = false;
      boom();
      if (this.hurt(this.mode === "heist" ? "The Pterodactyl woke up!" : this.mode === "lasers" ? "Alarm tripped!" : "Spotted!")) return;
      this.banner(this.mode === "heist" ? "Too loud!" : "Spotted!", { size: 24, y: 420, color: "#ff8a8a", ms: 600 });
    }
    if (this.progress >= this.goal) this.win(this.mode === "heist" ? "Got the egg!" : "Slipped through!");
  }
}

// ======================================================================
// ARENA
// ======================================================================
export class RiftArenaScene extends RiftGame {
  constructor() { super("RiftArenaScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "drag"; }
  keyDrag() { return { x: this.tx, y: this.ty + 60 }; }
  keyAction() {
    if (this.mode !== "shoot") return;
    const b = this.bosses.filter((q) => !q.down).sort((a, c) => Math.abs(a.x - this.hx) - Math.abs(c.x - this.hx))[0];
    if (b) this.throwAt(b);
  }
  backdropOpts() { return { groundY: 470 }; }

  build() {
    const d = this.def;
    this.mode = d.mode ?? "dodge";
    this.addHearts(3);
    this.bar = this.progressBar(152, 0xff9a6a);
    this.area = { top: this.mode === "charge" ? 560 : 500, bottom: this.mode === "charge" ? 700 : 790 };
    this.hx = W / 2; this.hy = 680; this.tx = this.hx; this.ty = this.hy;
    this.hero = this.addHeather(this.hx, this.hy, 58).setDepth(10);
    this.shots = [];
    this.waves = [];
    this.hits = 0;
    this.invuln = 0;
    this.attackIn = 1.2;
    if (this.mode === "shoot") {
      this.bosses = [0, 1, 2].map((k) => ({ x: 80 + k * 115, base: 80 + k * 115, sprite: this.addEmoji(d.boss, 80 + k * 115, 230, 58).setDepth(6), down: 0 }));
    } else {
      this.boss = this.addEmoji(d.boss, W / 2, 240, this.mode === "reflect" ? 150 : 110).setDepth(6);
    }
    if (this.mode === "charge") {
      this.pillars = [70, 195, 320].map((x) => ({ x, hp: 2, sprite: this.add.rectangle(x, 770, 54, 110, 0xf0ead8).setStrokeStyle(3, 0x8a8070).setDepth(4) }));
      this.lion = { state: "idle", x: W / 2, y: 240, t: 0 };
      this.warnG = this.add.graphics().setDepth(3);
    }
    if (this.mode === "reflect") this.shield = this.add.circle(this.hx, this.hy, 40, 0xffe680, 0.18).setStrokeStyle(3, 0xffe680, 0.9).setDepth(9);
    // drag to move; in the food fight, a tap on a bandit throws an apple
    this.input.on("pointerdown", (p) => {
      if (!this.running) return;
      if (this.mode === "shoot") {
        const b = this.bosses.find((q) => !q.down && Math.hypot(q.x - p.x, 230 - p.y) < 46);
        if (b) return this.throwAt(b);
      }
      this.dragging = true; this.aim(p);
    });
    this.input.on("pointermove", (p) => { if (this.dragging && p.isDown) this.aim(p); });
    this.input.on("pointerup", () => { this.dragging = false; });
  }

  aim(p) { this.tx = clamp(p.x, 30, W - 30); this.ty = clamp(p.y - 60, this.area.top, this.area.bottom); }
  start() {}

  throwAt(b) {
    const apple = this.addEmoji("🍎", this.hx, this.hy - 30, 30).setDepth(11);
    flap();
    this.tweens.add({
      targets: apple, x: b.x, y: 230, duration: 280, onComplete: () => {
        apple.destroy();
        if (b.down) return;
        b.down = 3.5; pop(); this.hits += 1; // (a hit bandit is frozen stiff for a few seconds: no throwing)
        b.sprite.setTint(0x9ad8ff).setAlpha(0.75);
        b.ice = this.addEmoji("🧊", b.x + 22, 206, 26).setDepth(7);
        this.bar(this.hits / this.def.hits);
        if (this.hits >= this.def.hits) this.win("Bandits beaten!");
      },
    });
  }

  fire(x, y, kind = "bad", icon = null) {
    const a = Math.atan2(this.hy - y, this.hx - x) + (Math.random() - 0.5) * 0.15;
    const v = (kind === "orb" ? 200 : 290) * this.level;
    const sprite = kind === "orb" ? this.add.circle(x, y, 16, 0x9a6aff).setStrokeStyle(3, 0xffffff).setDepth(8)
      : icon ? this.addEmoji(icon, x, y, 38).setDepth(8) : this.add.star(x, y, 4, 6, 18, 0xff3a4a).setDepth(8);
    this.shots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, kind, sprite });
  }

  tick(dt, time) {
    const d = this.def;
    this.hx += (this.tx - this.hx) * Math.min(1, dt * 16);
    this.hy += (this.ty - this.hy) * Math.min(1, dt * 16);
    this.hero.setPosition(this.hx, this.hy).setAlpha(time < this.invuln ? (Math.floor(time / 80) % 2 ? 0.3 : 1) : 1);
    this.shield?.setPosition(this.hx, this.hy);
    // the boss moves and attacks
    if (this.boss && this.mode !== "charge") this.boss.setPosition(W / 2 + Math.sin(this.clock * 0.9) * 110, 240 + Math.sin(this.clock * 1.7) * 14);
    if (this.mode === "dodge") {
      this.bar(this.clock / d.survive);
      if (this.clock >= d.survive) { this.boss.setAngle(20); return this.win(`${d.bossName[0].toUpperCase()}${d.bossName.slice(1)} is dizzy!`); }
      this.attackIn -= dt;
      if (this.attackIn <= 0) {
        this.attackIn = 1.0 / this.level;
        this.fire(this.boss.x, this.boss.y + 40, "bad", pick(d.shots));
        if (Math.random() < 0.28) this.waves.push({ y: this.area.top + Math.random() * (this.area.bottom - this.area.top), t: 0, g: this.add.graphics().setDepth(7) });
      }
    }
    if (this.mode === "shoot") {
      for (const b of this.bosses) {
        if (!b.down) b.x = b.base + Math.sin(this.clock * 1.3 + b.base) * 40; // (frozen ones stand still)
        if (b.down > 0) { b.down -= dt; if (b.down <= 0) { b.down = 0; b.sprite.clearTint().setAlpha(1); b.ice?.destroy(); b.ice = null; } }
        b.sprite.setPosition(b.x, 230);
      }
      this.attackIn -= dt;
      if (this.attackIn <= 0) {
        this.attackIn = 1.15 / this.level;
        const up = this.bosses.filter((b) => !b.down);
        if (up.length) { const b = pick(up); this.fire(b.x, 260, "bad", pick(d.shots)); }
      }
    }
    if (this.mode === "reflect") {
      this.attackIn -= dt;
      if (this.attackIn <= 0) {
        this.attackIn = 0.85 / this.level / (d.pace ?? 1);
        this.orbIn = (this.orbIn ?? 1) - 1;
        if (this.orbIn <= 0) { this.orbIn = 2; this.fire(this.boss.x, this.boss.y + 50, "orb"); } else this.fire(this.boss.x, this.boss.y + 50, "bad");
      }
      this.bar(this.hits / d.hits);
    }
    if (this.mode === "charge") this.tickLion(dt, time);
    // shots
    for (const s of this.shots) {
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.sprite.setPosition(s.x, s.y);
      if (s.kind === "back") {
        if (this.boss && Math.hypot(s.x - this.boss.x, s.y - this.boss.y) < 70) {
          s.gone = true; this.hits += 1; boom(); this.cameras.main.flash(160, 255, 240, 200);
          this.boss.setTint(0xffffff); this.time.delayedCall(120, () => this.boss?.clearTint());
          this.bar(this.hits / d.hits);
          if (this.hits >= d.hits) return this.win("Direct hit!");
        }
        continue;
      }
      if (Math.hypot(s.x - this.hx, s.y - this.hy) < 32) {
        if (s.kind === "orb") { s.kind = "back"; s.vx = (this.boss.x - s.x) * 1.6; s.vy = (this.boss.y - s.y) * 1.6; s.sprite.setFillStyle(0xffe680); zap(); continue; }
        if (time >= this.invuln) { s.gone = true; this.invuln = time + 1000; if (this.hurt(`Hit by ${d.bossName}!`)) return; }
      }
    }
    this.shots = this.shots.filter((s) => { const out = s.gone || s.y > H + 40 || s.y < 100 || s.x < -40 || s.x > W + 40; if (out) s.sprite.destroy(); return !out; });
    // shockwaves (warn, then sweep)
    for (const w of this.waves) {
      w.t += dt;
      w.g.clear();
      if (w.t < 0.8) w.g.fillStyle(0xffffff, Math.floor(w.t * 10) % 2 ? 0.22 : 0.08).fillRect(0, w.y - 22, W, 44);
      else { w.g.fillStyle(0xffd27a, 0.7).fillRect(0, w.y - 22, W, 44); if (!w.hit && Math.abs(this.hy - w.y) < 40 && time >= this.invuln) { w.hit = true; this.invuln = time + 1000; if (this.hurt("Caught by the shockwave!")) return; } }
    }
    this.waves = this.waves.filter((w) => { if (w.t > 1.1) { w.g.destroy(); return false; } return true; });
  }

  // the marble lion: picks where you are, warns, charges straight down; a pillar in its path breaks it a bit
  tickLion(dt, time) {
    const L = this.lion;
    L.t += dt;
    this.warnG.clear();
    if (L.state === "idle" && L.t > 1.6 / this.level) { L.state = "warn"; L.t = 0; L.x = this.hx; }
    if (L.state === "warn") {
      this.boss.setPosition(L.x, 240 + Math.sin(this.clock * 30) * 3);
      this.warnG.fillStyle(0xff4a4a, Math.floor(L.t * 10) % 2 ? 0.25 : 0.1).fillRect(L.x - 40, 280, 80, H - 280);
      if (L.t > 0.9 / this.level) { L.state = "charge"; L.t = 0; L.y = 240; whoosh(); }
    }
    if (L.state === "charge") {
      L.y += 900 * dt;
      this.boss.setPosition(L.x, L.y);
      if (!L.hitHer && Math.abs(L.y - this.hy) < 40 && Math.abs(L.x - this.hx) < 46 && time >= this.invuln) { L.hitHer = true; this.invuln = time + 1000; if (this.hurt("Trampled by the lion!")) return; }
      const pillar = this.pillars.find((p) => p.hp > 0 && Math.abs(p.x - L.x) < 52);
      if (pillar && L.y > 700) {
        pillar.hp -= 1; this.hits += 1; boom(); this.cameras.main.shake(200, 0.012);
        pillar.sprite.setFillStyle(pillar.hp ? 0xc8bca8 : 0x6a6458).setAlpha(pillar.hp ? 1 : 0.4);
        this.banner("CRASH!", { size: 26, y: 420, color: "#ffe680", ms: 500 });
        this.bar(this.hits / this.def.hits);
        if (this.hits >= this.def.hits) return this.win("The lion broke apart!");
        L.state = "back"; L.t = 0;
      } else if (L.y > H - 40) { L.state = "back"; L.t = 0; }
    }
    if (L.state === "back") {
      L.y += (240 - L.y) * Math.min(1, dt * 4);
      this.boss.setPosition(L.x, L.y);
      if (Math.abs(L.y - 240) < 6) { L.state = "idle"; L.t = 0; L.hitHer = false; }
    }
    if (!this.pillars.some((p) => p.hp > 0) && this.hits < this.def.hits) this.lose("No pillars left!");
  }
}

// ======================================================================
// AIM
// ======================================================================
export class RiftAimScene extends RiftGame {
  constructor() { super("RiftAimScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "none"; }

  build() {
    this.lantern = this.def.mode === "lantern";
    this.cx = W / 2; this.cy = 480;
    this.addHearts(3);
    this.bar = this.progressBar(152, this.lantern ? 0xfff2a8 : 0xff7af0);
    this.add.circle(this.cx, this.cy, 46, this.lantern ? 0x2a2040 : 0x2a1a4a, 0.9).setStrokeStyle(3, this.lantern ? 0xfff2a8 : 0xff7af0).setDepth(5);
    this.hero = this.addHeather(this.cx, this.cy, 64).setDepth(6);
    this.gun = this.add.graphics().setDepth(7);
    this.angle = -Math.PI / 2;
    this.enemies = []; this.bolts = [];
    this.kills = 0; this.spawnIn = 0.6; this.fireIn = 0;
    const aim = (p) => { if (p.y > 120) this.angle = Math.atan2(p.y - this.cy, p.x - this.cx); };
    this.input.on("pointerdown", aim);
    this.input.on("pointermove", (p) => { if (p.isDown) aim(p); });
  }
  start() {}

  tick(dt) {
    this.angle += this.arrowsHeld().x * 3.4 * dt; // (← → turn, on a computer)
    // aim line / lantern cone
    const g = this.gun.clear();
    if (this.lantern) {
      g.fillStyle(0xfff2a8, 0.28).slice(this.cx, this.cy, 280, this.angle - 0.38, this.angle + 0.38).fillPath();
    } else {
      g.lineStyle(8, 0xff7af0, 1).lineBetween(this.cx, this.cy, this.cx + Math.cos(this.angle) * 62, this.cy + Math.sin(this.angle) * 62);
      this.fireIn -= dt;
      if (this.fireIn <= 0) {
        this.fireIn = 0.16;
        this.bolts.push({ x: this.cx + Math.cos(this.angle) * 62, y: this.cy + Math.sin(this.angle) * 62, vx: Math.cos(this.angle) * 700, vy: Math.sin(this.angle) * 700, sprite: this.add.circle(0, 0, 6, 0xffffff).setStrokeStyle(3, 0xff7af0).setDepth(8) });
      }
    }
    // enemies come in from all round
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnIn = Math.max(0.35, (1.05 - this.kills * 0.012) / this.level);
      const a = Math.random() * Math.PI * 2;
      const r = 330;
      this.enemies.push({ x: this.cx + Math.cos(a) * r, y: this.cy + Math.sin(a) * r, hp: this.lantern ? 0.5 : 1, v: (55 + Math.random() * 30) * this.level, sprite: this.addEmoji(this.def.enemy, 0, 0, 42).setDepth(6) });
    }
    for (const e of this.enemies) {
      const a = Math.atan2(this.cy - e.y, this.cx - e.x);
      e.x += Math.cos(a) * e.v * dt; e.y += Math.sin(a) * e.v * dt;
      e.sprite.setPosition(e.x, e.y);
      if (this.lantern) {
        const ea = Math.atan2(e.y - this.cy, e.x - this.cx);
        let diff = Math.abs(((ea - this.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        if (diff < 0.4 && Math.hypot(e.x - this.cx, e.y - this.cy) < 290) { e.hp -= dt; e.sprite.setAlpha(0.4 + e.hp); }
      }
      if (Math.hypot(e.x - this.cx, e.y - this.cy) < 42) { e.dead = true; if (this.hurt(this.lantern ? "The shadows closed in!" : "The drones overloaded the lift!")) return; }
      if (e.hp <= 0 && !e.dead) { e.dead = true; this.kill(e); }
    }
    for (const b of this.bolts) {
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.sprite.setPosition(b.x, b.y);
      const e = this.enemies.find((q) => !q.dead && Math.hypot(q.x - b.x, q.y - b.y) < 26);
      if (e) { e.dead = true; b.gone = true; this.kill(e); }
    }
    this.bolts = this.bolts.filter((b) => { const out = b.gone || b.x < -20 || b.x > W + 20 || b.y < 110 || b.y > H + 20; if (out) b.sprite.destroy(); return !out; });
    this.enemies = this.enemies.filter((e) => { if (e.dead) { this.tweens.add({ targets: e.sprite, scale: 0, alpha: 0, duration: 160, onComplete: () => e.sprite.destroy() }); return false; } return true; });
    if (this.kills >= this.def.kills && !this.ended) this.win(this.lantern ? "Shadows banished!" : "All drones down!");
  }

  kill() { this.kills += 1; pop(); this.bar(this.kills / this.def.kills); }
}

// ======================================================================
// HOP (rows from the bottom up)
// ======================================================================
const ROW_H = 76;
const COLS = 5;
const colX = (c) => 55 + c * 70;
export class RiftHopScene extends RiftGame {
  constructor() { super("RiftHopScene"); }
  backdropOpts() { return { groundY: H, props: false }; }

  build() {
    const d = this.def;
    this.mode = d.mode;
    this.static = ["illusion", "crack"].includes(this.mode);
    this.rowsN = Math.round(d.rows);
    this.addHearts(3);
    this.bar = this.progressBar(152);
    this.layer = this.add.container(0, 0).setDepth(2);
    // (a band behind the title and hearts, so the rows scroll under it)
    this.add.rectangle(W / 2, 0, W, 330, this.look.dark, 0.92).setOrigin(0.5, 0).setDepth(40).setScale(1, 0.5);
    this.rows = [];
    this.buildRows();
    this.r = 0; this.c = 2; this.hx = colX(2); this.checkpoint = 0;
    this.hero = this.addHeather(this.hx, 0, 54).setDepth(10);
    this.placeHero(true);
    this.swipes({
      onTap: () => this.hop(1, 0),
      onSwipe: (dir) => (dir === "up" ? this.hop(1, 0) : dir === "down" ? this.hop(-1, 0) : this.hop(0, dir === "left" ? -1 : 1)),
    });
    this.hint = this.add.text(W / 2, H - 22, "Tap to hop · swipe ← → to step", { fontFamily: FONT, fontSize: "13px", color: "#fff", stroke: "#000", strokeThickness: 3 }).setOrigin(0.5).setDepth(60);
  }
  start() {}

  rowY(r) { return 720 - r * ROW_H; }
  safeRow(r) { return r === 0 || r === this.rowsN + 1 || (r % 4 === 0 && !this.static) || (this.static && r % 4 === 0); }

  buildRows() {
    const d = this.def, L = this.level, look = this.look;
    let path = 2;
    for (let r = 0; r <= this.rowsN + 1; r++) {
      const y = this.rowY(r);
      const row = { r, y, items: [], kind: "safe" };
      this.rows.push(row);
      const bg = this.add.rectangle(W / 2, y, W, ROW_H, 0x000000, 0);
      this.layer.add(bg);
      if (this.safeRow(r)) {
        bg.setFillStyle(r === this.rowsN + 1 ? 0xffe680 : look.ground, r === this.rowsN + 1 ? 0.5 : 0.9);
        if (r === this.rowsN + 1) this.layer.add(this.add.text(W / 2, y, "✨ GOAL ✨", { fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: "#3a2a10" }).setOrigin(0.5));
        continue;
      }
      if (this.mode === "road") {
        row.kind = r % 2 ? "road" : "safe";
        if (row.kind === "safe") { bg.setFillStyle(0x2a2a4a, 0.9); continue; }
        bg.setFillStyle(0x14142a, 0.95);
        row.dir = r % 4 === 1 ? 1 : -1; row.speed = (90 + Math.random() * 90) * L;
        const n = 2 + Math.floor(Math.random() * 2);
        for (let k = 0; k < n; k++) { const s = this.addEmoji(pick(["hover-car-red", "hover-car-blue", "hover-car-yellow"]), 0, y, 50).setFlipX(row.dir < 0); this.layer.add(s); row.items.push({ x: k * (W / n) + Math.random() * 40, w: 56, sprite: s }); }
      } else if (this.static) {
        row.kind = "tiles";
        bg.setFillStyle(this.mode === "crack" ? 0x1a4a7a : 0x1a1a3a, 0.95);
        // a path that wanders up, then some extra tiles
        // (where the path steps sideways, its old column stays real glass too: hop up, then step across.
        // Without it, almost half the bridges had no way over.)
        const was = path;
        path = clamp(path + (Math.random() < 0.5 ? 0 : Math.random() < 0.5 ? -1 : 1), 0, COLS - 1);
        const real = new Set([path, was]);
        for (let c = 0; c < COLS; c++) if (Math.random() < (d.extraReal ?? 0.35)) real.add(c);
        row.path = path;
        for (let c = 0; c < COLS; c++) {
          const isReal = real.has(c);
          const fake = this.mode === "illusion" && !isReal && Math.random() < (d.fakes ?? 0.75);
          if (!isReal && !fake) continue;
          const color = this.mode === "crack" ? 0xeaf6ff : 0xc8d0ff;
          const t = this.add.rectangle(colX(c), y - 4, 60, 44, color, 0.95).setStrokeStyle(2, 0xffffff, 0.8);
          this.layer.add(t);
          // the illusion's tell: only real glass has a reflection in the water below
          if (this.mode === "illusion" && isReal) this.layer.add(this.add.rectangle(colX(c), y + 26, 52, 10, 0xc8d0ff, d.tell ?? 0.35));
          row.items.push({ c, real: isReal, sprite: t, cracked: false });
        }
      } else {
        row.kind = "plat";
        bg.setFillStyle(this.mode === "sink" ? 0xd8501a : this.mode === "shards" ? 0x06040c : 0x140a24, 0.95);
        row.dir = r % 2 ? 1 : -1;
        row.speed = (this.mode === "debris" ? 80 + Math.random() * 70 : this.mode === "shards" ? 30 : 50 + Math.random() * 50) * L;
        const n = 3;
        for (let k = 0; k < n; k++) {
          const w = this.mode === "debris" ? 86 : 104;
          const color = this.mode === "sink" ? 0x4a3a32 : this.mode === "shards" ? pick([0xe0b060, 0xc8bca8, 0x9be8ff, 0x8ac060]) : pick([0xe0b060, 0xff2ad8, 0xbfefff, 0x8a8274]);
          const s = this.add.rectangle(0, y, w, 46, color).setStrokeStyle(2, 0xffffff, 0.6);
          this.layer.add(s);
          row.items.push({ x: k * (W / n) + 30, w, sprite: s, phase: Math.random() * 4, sinkAt: 0 });
        }
      }
    }
    if (this.mode === "debris") this.sweeps = [];
  }

  placeHero(snap) {
    const y = this.rowY(this.r);
    const target = clamp(620 - y, -9999, 9999); // (scroll: keep Heather low on screen)
    this.layer.y = snap ? target : this.layer.y;
    this.scrollTo = target;
    this.hero.setPosition(this.hx, y + this.layer.y - 6);
  }

  hop(dr, dc) {
    if (!this.running || this.falling) return;
    const r = clamp(this.r + dr, 0, this.rowsN + 1);
    if (this.static) {
      const c = clamp(this.c + dc, 0, COLS - 1);
      if (r === this.r && c === this.c) return;
      // the floe you leave cracks (thin ice)
      if (this.mode === "crack") { const left = this.tileAt(this.r, this.c); if (left) { left.cracked = true; left.sprite.setFillStyle(0x7aa8c8, 0.6); } }
      this.r = r; this.c = c; this.hx = colX(c);
    } else {
      this.r = r;
      this.hx = clamp(this.hx + dc * 64, 24, W - 24);
    }
    step();
    this.bar(this.r / (this.rowsN + 1));
    this.tweens.add({ targets: this.hero, scale: this.hero.scale * 1.15, duration: 70, yoyo: true });
    this.land();
  }

  tileAt(r, c) { return this.rows[r]?.items.find((t) => t.c === c) ?? null; }

  /** Heather just landed: is it solid? */
  land() {
    const row = this.rows[this.r];
    if (this.r === this.rowsN + 1) return this.win("Made it across!");
    if (this.safeRow(this.r)) { this.checkpoint = this.r; this.onItem = null; return; }
    if (row.kind === "safe") { this.onItem = null; return; }
    if (row.kind === "road") return; // (cars are checked every frame)
    if (row.kind === "tiles") {
      const t = this.tileAt(this.r, this.c);
      if (!t || !t.real || t.cracked) return this.fall(t && !t.real ? "That one was an illusion!" : "Splash!");
      return;
    }
    const item = row.items.find((it) => this.solid(it) && Math.abs(it.x - this.hx) < it.w / 2 + 6);
    if (!item) return this.fall(this.mode === "sink" ? "Into the lava!" : "Into the void!");
    this.onItem = item;
    if (this.mode === "sink" && !item.sinkAt) item.sinkAt = this.clock + 1.3 / this.level;
  }

  solid(it) {
    if (it.sunk) return false;
    if (this.mode === "shards") { const t = (this.clock + it.phase) % 4.2; return t < 3.0; }
    return true;
  }

  fall(message) {
    if (this.falling) return;
    this.falling = true;
    this.tweens.add({ targets: this.hero, scale: 0.01, angle: 200, duration: 360 });
    this.time.delayedCall(420, () => {
      this.falling = false;
      if (this.hurt(message)) return;
      this.r = this.checkpoint; this.c = 2; this.hx = colX(2); this.onItem = null;
      // (thin ice: the cracked floes freeze over again)
      for (const row of this.rows) for (const t of row.items) if (t.cracked) { t.cracked = false; t.sprite.setFillStyle(0xeaf6ff, 0.95); }
      this.hero.setScale(1).setAngle(0); fit(this.hero, 54);
      this.placeHero(false);
      this.bar(this.r / (this.rowsN + 1));
    });
  }

  tick(dt) {
    // scroll toward Heather
    this.layer.y += (this.scrollTo - this.layer.y) * Math.min(1, dt * 8);
    const want = 620 - this.rowY(this.r);
    this.scrollTo = want;
    for (const row of this.rows) {
      if (row.kind === "road" || row.kind === "plat") {
        for (const it of row.items) {
          it.x += row.dir * row.speed * dt;
          if (it.x > W + it.w) it.x = -it.w; else if (it.x < -it.w) it.x = W + it.w;
          it.sprite.setX(it.x);
          if (row.kind === "plat") {
            if (this.mode === "sink" && it.sinkAt && this.clock > it.sinkAt) { it.sunk = true; it.sprite.setAlpha(0.15); if (this.clock > it.sinkAt + 2.5) { it.sunk = false; it.sinkAt = 0; it.sprite.setAlpha(1); } }
            if (this.mode === "shards") it.sprite.setAlpha(this.solid(it) ? ((this.clock + it.phase) % 4.2 > 2.4 ? 0.5 : 1) : 0.08);
          }
        }
      }
    }
    if (this.falling) { this.hero.setY(this.rowY(this.r) + this.layer.y - 6); return; }
    const row = this.rows[this.r];
    if (row.kind === "plat" && this.onItem) {
      this.hx += row.dir * row.speed * dt;
      if (!this.solid(this.onItem)) return this.fall(this.mode === "sink" ? "The stone sank!" : "The shard faded away!");
      if (this.hx < 10 || this.hx > W - 10) return this.fall("Swept away!");
    }
    if (row.kind === "road" && row.items.some((it) => Math.abs(it.x - this.hx) < 38)) { zap(); return this.fall("Hit by a hover-car!"); }
    // the Entity's tendrils sweep a row now and then (the finale's climb)
    if (this.mode === "debris") {
      this.sweepIn = (this.sweepIn ?? 2) - dt;
      if (this.sweepIn <= 0) {
        this.sweepIn = 2.4 / this.level;
        const r = clamp(this.r + (Math.random() < 0.6 ? 0 : 1), 1, this.rowsN);
        if (!this.safeRow(r)) this.sweeps.push({ r, t: 0, g: this.add.graphics().setDepth(9) }); // (the safe rows are a place to catch your breath)
      }
      for (const s of this.sweeps) {
        s.t += dt;
        const y = this.rowY(s.r) + this.layer.y;
        s.g.clear().fillStyle(s.t < 0.9 ? 0xffffff : 0x2a0a3a, s.t < 0.9 ? (Math.floor(s.t * 10) % 2 ? 0.2 : 0.06) : 0.85).fillRect(0, y - ROW_H / 2, W, ROW_H);
        if (s.t >= 0.9 && !s.hit && s.r === this.r) { s.hit = true; return this.fall("A shadow tendril swept you off!"); }
      }
      this.sweeps = this.sweeps.filter((s) => { if (s.t > 1.3) { s.g.destroy(); return false; } return true; });
    }
    this.hero.setPosition(this.hx, this.rowY(this.r) + this.layer.y - 6);
  }
}
