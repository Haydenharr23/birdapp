// A Tear Through Timelines: the timing and aiming mini-games.
//   RiftLaunchScene — drag back and let go to throw / shoot (modes: stones, arrows)
//   RiftClashScene  — tap on the beat (modes: volley, parry, mash)
//   RiftWhackScene  — tap what pops up (mode forge: the glowing spots on hot iron)

import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../../src/game/config.js";
import { FONT } from "../../src/game/ui/Common.js";
import { boom, chime, flap, note, pop, tock, whoosh, zap } from "../../src/game/ui/Sfx.js";
import RiftGame, { clamp, fit, pick } from "../RiftBase.js";
import { charKey } from "../RiftArt.js";

const label = (scene, x, y, text, size = 18, color = "#ffffff") =>
  scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: "bold", color, stroke: "#000", strokeThickness: 4, align: "center" }).setOrigin(0.5).setDepth(60);

// ======================================================================
// LAUNCH
// ======================================================================
export class RiftLaunchScene extends RiftGame {
  constructor() { super("RiftLaunchScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "free"; }
  backdropOpts() { return { groundY: this.def.mode === "arrows" ? 760 : 700 }; }

  build() {
    const d = this.def;
    this.arrows = d.mode === "arrows";
    this.G = this.arrows ? 260 : 900;
    this.from = this.arrows ? { x: W / 2, y: 690 } : { x: 54, y: 640 };
    this.hero = this.addHeather(this.from.x, this.from.y + 34, 56).setDepth(6);
    this.ammoLeft = this.arrows ? 8 : d.targets + 5;
    this.ammoText = label(this, W - 60, 178, "", 16);
    this.bar = this.progressBar(152);
    this.got = 0;
    this.aimG = this.add.graphics().setDepth(20);
    this.shots = [];
    if (this.arrows) {
      // the drawbridge, held up by two swinging ropes
      this.add.rectangle(W / 2, 250, 230, 34, 0x7a5a30).setStrokeStyle(3, 0x3a2a10).setDepth(3);
      this.ropes = [{ ax: 110, ay: 270, phase: 0 }, { ax: 280, ay: 270, phase: 1.7 }].map((r) => ({ ...r, len: 170, cut: false }));
      this.ropeG = this.add.graphics().setDepth(4);
    } else {
      this.targetsList = Array.from({ length: d.targets }, (_, k) => 140 + ((k * 47 + Math.random() * 40) % 220));
      this.add.rectangle(W / 2 + 40, 715, W - 80, 40, 0x1a1410).setDepth(2); // (the tar)
      if (d.lurker) { // (something big swims in the murky lagoon below the tar: only ever seen in the water)
        const L = 66, R = W - 14, T = 742, B = H - 8;
        const pool = this.add.graphics().setDepth(1.8);
        pool.fillStyle(0x5a4020, 1).fillRoundedRect(L - 6, T - 4, R - L + 12, B - T + 8, 18);
        pool.fillGradientStyle(0x2a8a8a, 0x2a8a8a, 0x0e3a40, 0x0e3a40, 1).fillRoundedRect(L, T, R - L, B - T, 14);
        for (let k = 0; k < 7; k++) { const x = L + 20 + Math.random() * (R - L - 60), y = T + 10 + Math.random() * (B - T - 20); pool.lineStyle(2, 0xbff4f0, 0.35).lineBetween(x, y, x + 18 + Math.random() * 16, y); }
        const m = this.addEmoji(d.lurker, L + 60, T + 46, 96).setDepth(1.9);
        const shape = this.make.graphics({}, false).fillRoundedRect(L, T, R - L, B - T, 14);
        m.setMask(shape.createGeometryMask());
        // back and forth along the lagoon, rising to the surface now and then
        const swim = (toRight) => {
          if (!m.active) return;
          m.setFlipX(toRight); // (the picture faces left)
          this.tweens.add({ targets: m, x: toRight ? R - 60 : L + 60, duration: 2600, ease: "Sine.easeInOut", onComplete: () => swim(!toRight) });
        };
        swim(true);
        this.tweens.add({ targets: m, y: T + 30, duration: 1300, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      }
      this.spot = this.add.ellipse(0, 714, 56, 20, 0xffe680, 0.6).setStrokeStyle(3, 0xffffff).setDepth(3);
      this.tweens.add({ targets: this.spot, alpha: 0.3, duration: 500, yoyo: true, repeat: -1 });
      this.nextTarget();
    }
    this.updateAmmo();
    this.input.on("pointerdown", (p) => { if (this.running && !this.ended && p.y > 200) this.pull = { x: p.x, y: p.y }; });
    this.input.on("pointermove", (p) => { if (this.pull && p.isDown) this.drawAim(p); });
    this.input.on("pointerup", (p) => { if (this.pull) this.release(p); });
  }

  nextTarget() {
    const x = this.targetsList[this.got];
    if (x != null) this.spot.setPosition(x, 714);
  }

  updateAmmo() { this.ammoText.setText(`${this.def.ammo} × ${this.ammoLeft}`); }

  velocity(p) {
    const dx = this.pull.x - p.x, dy = this.pull.y - p.y;
    const k = this.arrows ? 5.2 : 4.2;
    const max = this.arrows ? 760 : 620;
    let vx = dx * k, vy = dy * k;
    const len = Math.hypot(vx, vy);
    if (len > max) { vx *= max / len; vy *= max / len; }
    return { vx, vy };
  }

  drawAim(p) {
    const { vx, vy } = this.velocity(p);
    const g = this.aimG.clear().fillStyle(0xffffff, 0.8);
    let x = this.from.x, y = this.from.y, v = vy;
    for (let i = 0; i < 14; i++) { x += vx * 0.045; y += v * 0.045; v += this.G * 0.045; g.fillCircle(x, y, 3.2 - i * 0.15); }
  }

  release(p) {
    const { vx, vy } = this.velocity(p);
    this.pull = null;
    this.aimG.clear();
    if (Math.hypot(vx, vy) < 120 || this.ammoLeft <= 0 || this.ended) return;
    this.ammoLeft -= 1;
    this.updateAmmo();
    this.arrows ? whoosh() : flap();
    this.shots.push({ x: this.from.x, y: this.from.y, vx, vy, sprite: this.addEmoji(this.arrows ? "➶" : "🪨", this.from.x, this.from.y, this.arrows ? 34 : 30).setDepth(10) });
  }

  start() {}

  ropeEnd(r) {
    const a = Math.sin(this.clock * 1.6 * this.level + r.phase) * 0.45;
    return { x: r.ax + Math.sin(a) * r.len, y: r.ay + Math.cos(a) * r.len };
  }

  tick(dt) {
    if (this.arrows) {
      const g = this.ropeG.clear();
      for (const r of this.ropes) {
        if (r.cut) continue;
        const e = this.ropeEnd(r);
        g.lineStyle(6, 0xc8a060, 1).lineBetween(r.ax, r.ay, e.x, e.y);
        g.fillStyle(0x7a5a30, 1).fillCircle(e.x, e.y, 10);
      }
    }
    for (const s of this.shots) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += this.G * dt;
      s.sprite.setPosition(s.x, s.y).setRotation(Math.atan2(s.vy, s.vx) + (this.arrows ? Math.PI / 4 : 0));
      if (this.arrows) {
        for (const r of this.ropes) {
          if (r.cut || s.gone) continue;
          const e = this.ropeEnd(r);
          if (distToSeg(s.x, s.y, r.ax, r.ay, e.x, e.y) < 14) {
            r.cut = true; s.gone = true; zap();
            this.got += 1; this.bar(this.got / 2);
            this.banner("Snip!", { size: 24, y: 420, ms: 400, color: "#ffe680" });
            if (this.got >= 2) { boom(); this.cameras.main.shake(300, 0.012); return this.win("The drawbridge falls!"); }
          }
        }
        if (s.y < 120 || s.x < -30 || s.x > W + 30 || s.y > H) s.gone = true;
      } else if (s.y >= 712 && s.vy > 0) {
        s.gone = true;
        const x = this.targetsList[this.got];
        if (Math.abs(s.x - x) < 30) {
          pop(); this.got += 1; this.bar(this.got / this.def.targets);
          this.add.ellipse(x, 714, 54, 18, 0x8a8a8a).setStrokeStyle(2, 0xffffff).setDepth(4);
          if (this.got >= this.def.targets) return this.win("Bridge built!");
          this.nextTarget();
        } else tock();
      } else if (s.x > W + 30) s.gone = true;
    }
    this.shots = this.shots.filter((s) => { if (s.gone) s.sprite.destroy(); return !s.gone; });
    if (this.ammoLeft <= 0 && !this.shots.length && !this.ended) this.lose(this.arrows ? "Out of arrows!" : "Out of stones!");
  }
}

function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

// ======================================================================
// CLASH
// ======================================================================
export class RiftClashScene extends RiftGame {
  constructor() { super("RiftClashScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "tap"; }

  build() {
    const d = this.def;
    this.mode = d.mode;
    this.hitY = 620;
    this.hero = this.addHeather(W / 2, 700, 76).setDepth(6);
    this.input.on("pointerdown", (p) => { if (p.y > 120) this.tap(); });
    if (this.mode === "volley") {
      this.us = 0; this.them = 0;
      this.net = this.add.rectangle(W / 2, 420, W - 40, 6, 0xffffff).setDepth(3);
      this.foes = [this.addEmoji("Beach Bird", W / 2 - 80, 260, 60), this.addEmoji("Beach Bird", W / 2 + 80, 260, 60)].map((f) => f.setDepth(5).setFlipX(true));
      this.score = label(this, W / 2, 170, "", 26, "#ffe680");
      this.ring = this.add.circle(W / 2, this.hitY, 34).setStrokeStyle(5, 0xffffff, 0.9).setDepth(4);
      this.ball = this.addEmoji("🏐", W / 2, 200, 40).setDepth(7);
      this.touches = 0;
      this.showScore();
    }
    if (this.mode === "parry") {
      this.addHearts(3);
      this.bar = this.progressBar(152, 0xff7af0);
      this.hits = 0;
      this.foe = this.addEmoji(d.foe, W / 2, 260, 130).setDepth(5);
      this.ring = this.add.circle(W / 2, this.hitY, 46).setStrokeStyle(6, 0x9ff4ff, 0.9).setDepth(4);
      this.bolts = [];
      this.boltIn = 1;
    }
    if (this.mode === "mash") {
      this.p = 0.5;
      this.foe = this.addEmoji(d.foe, W / 2, 230, 130).setDepth(5);
      this.beamG = this.add.graphics().setDepth(3);
      // a golden ring shrinks onto the clash point; tap as it meets the faint target ring for a big push
      this.ring = this.add.circle(W / 2, 470, 50).setStrokeStyle(6, 0xffe680, 0.9).setDepth(8).setVisible(false);
      this.target = this.add.circle(W / 2, 470, 50).setStrokeStyle(3, 0xffffff, 0.35).setDepth(7);
      this.pulseIn = 1.5;
      if (this.worldN >= 11) this.witch = fit(this.add.image(W / 2 + 110, 700, charKey(this, "witch")), 72).setDepth(6); // (Ye Locked Away Witch's own picture)
    }
  }

  start() { if (this.mode === "volley") this.serve(); }

  // --- volley ---
  showScore() { this.score.setText(`You ${this.us}  ·  ${this.them} Them`); }
  serve() {
    this.ball.setPosition(W / 2 + (Math.random() - 0.5) * 120, 240);
    this.flight = { t: 0, T: Math.max(0.75, 1.3 / this.level - this.us * 0.02), from: { x: this.ball.x, y: 240 }, to: { x: W / 2, y: this.hitY } };
    this.touches = 0;
  }
  volleyTick(dt) {
    const f = this.flight;
    if (!f) return;
    f.t += dt;
    const k = f.t / f.T;
    this.ball.setPosition(f.from.x + (f.to.x - f.from.x) * k, f.from.y + (f.to.y - f.from.y) * k - Math.sin(Math.PI * clamp(k, 0, 1)) * 140);
    this.ring.setScale(1 + Math.max(0, 1 - k) * 1.5).setAlpha(k > 0.85 && k < 1.12 ? 1 : 0.5);
    if (k > 1.2) {
      this.flight = null; tock();
      this.them += 1; this.showScore();
      this.banner("Missed!", { size: 24, y: 520, ms: 400, color: "#ff8a8a" });
      if (this.them >= this.def.points) return this.lose("They won the match!");
      this.time.delayedCall(700, () => this.serve());
    }
  }
  volleyTap() {
    const f = this.flight;
    if (!f) return;
    const k = f.t / f.T;
    if (k < 0.82 || k > 1.15) return; // (too early: nothing yet)
    this.touches += 1; pop();
    const word = ["Bump!", "Set!", "SPIKE!"][this.touches - 1];
    this.banner(word, { size: 22, y: 540, ms: 300, color: "#ffe680" });
    if (this.touches < 3) {
      // the ball pops up and comes down again (a little quicker)
      this.flight = { t: 0, T: f.T * 0.8, from: { x: this.ball.x, y: this.ball.y }, to: { x: W / 2 + (Math.random() - 0.5) * 30, y: this.hitY } };
      return;
    }
    // the spike: does it get past them? (the faster the touch, the better)
    this.flight = null;
    const tx = pick(this.foes).x;
    this.tweens.add({
      targets: this.ball, x: tx + (Math.random() < 0.5 ? -60 : 60), y: 300, duration: 220, onComplete: () => {
        const blocked = Math.random() < 0.12 * this.level;
        if (blocked) { this.them += 1; this.banner("Blocked!", { size: 22, y: 520, ms: 400, color: "#ff8a8a" }); }
        else { this.us += 1; chime(); this.banner("Point!", { size: 24, y: 520, ms: 400, color: "#9cff7a" }); }
        this.showScore();
        if (this.us >= this.def.points) return this.win("Match point! You win!");
        if (this.them >= this.def.points) return this.lose("They won the match!");
        this.time.delayedCall(700, () => this.serve());
      },
    });
  }

  // --- parry ---
  parryTick(dt, time) {
    this.boltIn -= dt;
    if (this.boltIn <= 0) {
      this.boltIn = Math.max(0.55, (1.5 - this.hits * 0.06) / this.level);
      const x = W / 2 + (Math.random() - 0.5) * 40;
      this.bolts.push({ y: 320, x, v: (260 + Math.random() * 120) * this.level, sprite: this.add.circle(x, 320, 12, 0xff7af0).setStrokeStyle(3, 0xffffff).setDepth(7) });
      zap();
    }
    for (const b of this.bolts) {
      if (b.back) { b.y -= 900 * dt; if (b.y < 280) { b.gone = true; this.hits += 1; boom(); this.bar(this.hits / this.def.hits); this.foe.setTint(0xffffff); this.time.delayedCall(90, () => this.foe.clearTint()); if (this.hits >= this.def.hits) return this.win("The mech's core is fried!"); } }
      else { b.y += b.v * dt; if (b.y > this.hitY + 46) { b.gone = true; if (this.hurt("Zapped!")) return; } }
      b.sprite.setY(b.y);
    }
    this.bolts = this.bolts.filter((b) => { if (b.gone) b.sprite.destroy(); return !b.gone; });
    this.ring.setStrokeStyle(6, this.bolts.some((b) => !b.back && Math.abs(b.y - this.hitY) < 48) ? 0xffffff : 0x9ff4ff, 0.9);
  }
  parryTap() {
    const b = this.bolts.filter((q) => !q.back).sort((a, c) => c.y - a.y)[0];
    if (!b) return;
    if (Math.abs(b.y - this.hitY) < 52) { b.back = true; b.sprite.setFillStyle(0x9ff4ff); note(880, 0.1); }
    else if (b.y < this.hitY - 52) tock(); // (too early: wasted swing, no harm)
  }

  // --- mash: push the beam back ---
  mashTick(dt) {
    const push = (this.def.hard ? 0.085 : 0.06) * this.level;
    this.p -= push * dt;
    this.pulseIn -= dt;
    if (this.pulseIn <= 0 && !this.pulse) { this.pulse = { t: 0 }; this.ring.setVisible(true); }
    if (this.pulse) {
      this.pulse.t += dt;
      const sweet = this.pulse.t > 0.7 && this.pulse.t < 0.95;
      this.ring.setScale(2.4 - this.pulse.t * 1.6).setStrokeStyle(sweet ? 8 : 6, sweet ? 0xffffff : 0xffe680, 1);
      this.target.setStrokeStyle(sweet ? 5 : 3, 0xffe680, sweet ? 1 : 0.35);
      if (this.pulse.t > 1.0) { this.pulse = null; this.ring.setVisible(false); this.target.setStrokeStyle(3, 0xffffff, 0.35); this.pulseIn = 1.2 + Math.random(); }
    }
    this.p = clamp(this.p, 0, 1);
    // the beam: light from Heather (bottom) meets the dark (top) at a point
    const meet = 640 - this.p * 360;
    this.beamG.clear()
      .fillStyle(0x1a0a2a, 0.95).fillRect(W / 2 - 34, 280, 68, Math.max(0, meet - 280))
      .fillStyle(0xfff2a8, 0.95).fillRect(W / 2 - 34, meet, 68, 640 - meet)
      .fillStyle(0xffffff, 1).fillCircle(W / 2, meet, 30 + Math.sin(this.clock * 30) * 5);
    this.ring.setY(meet); this.target.setY(meet); // (the rings sit on the clash point, wherever the beams meet)
    if (this.p >= 1) return this.win(this.worldN >= 11 ? "The darkness breaks!" : "The Heart is yours!");
    if (this.p <= 0) return this.lose("The darkness pushed through…");
  }
  mashTap() {
    let gain = 0.022;
    if (this.pulse && this.pulse.t > 0.7 && this.pulse.t < 0.95) { gain = 0.09; this.pulse = null; this.ring.setVisible(false); this.target.setStrokeStyle(3, 0xffffff, 0.35); this.pulseIn = 1 + Math.random(); chime(); this.cameras.main.flash(90, 255, 240, 160); this.banner("PERFECT PUSH!", { size: 20, y: 700, ms: 350, color: "#ffe680" }); }
    else pop();
    this.p += gain;
  }

  tap() {
    if (!this.running || this.ended || this.paused || this.dialog) return;
    if (this.mode === "volley") this.volleyTap();
    if (this.mode === "parry") this.parryTap();
    if (this.mode === "mash") this.mashTap();
  }

  tick(dt, time) {
    if (this.mode === "volley") this.volleyTick(dt);
    if (this.mode === "parry") this.parryTick(dt, time);
    if (this.mode === "mash") this.mashTick(dt);
  }
}

// ======================================================================
// WHACK
// ======================================================================
export class RiftWhackScene extends RiftGame {
  constructor() { super("RiftWhackScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "snap"; }
  keyTargets() { return (this.forge ? this.spots : this.holes).map((h) => ({ x: h.x, y: h.y, w: this.forge ? 60 : 100, h: this.forge ? 60 : 100 })); }

  build() {
    const d = this.def;
    this.forge = d.mode === "forge";
    this.bar = this.progressBar(152);
    this.hits = 0;
    this.heat = 1;
    this.heatBar = this.progressBar(178, 0xff6a2a);
    this.hero = this.addHeather(W / 2, 760, 56).setDepth(6);
    if (this.forge) {
      // a big key on the anvil (placeholder: drawn)
      this.add.rectangle(W / 2, 600, 300, 60, 0x4a4a4a).setStrokeStyle(4, 0x1a1a1a).setDepth(2); // (the anvil)
      const g = this.add.graphics().setDepth(3);
      g.fillStyle(0xd85a2a, 1).fillCircle(110, 420, 60).fillRect(150, 400, 190, 40).fillRect(290, 440, 22, 50).fillRect(250, 440, 22, 36);
      g.fillStyle(0x3a1a0a, 1).fillCircle(110, 420, 24);
      this.spots = [[90, 370], [150, 450], [70, 450], [190, 420], [240, 420], [300, 420], [300, 470], [260, 460], [130, 380]].map(([x, y]) => ({ x, y }));
    } else {
      this.holes = [];
      for (let k = 0; k < 6; k++) {
        const x = W / 2 + ((k % 3) - 1) * 120, y = 340 + Math.floor(k / 3) * 190;
        this.holes.push({ x, y, shell: this.addEmoji(d.hide, x, y + 30, 90).setDepth(3) });
      }
    }
    this.up = [];
    this.spawnIn = 0.6;
    this.input.on("pointerdown", (p) => this.tap(p));
  }

  start() {}

  tap(p) {
    if (!this.running || this.ended || p.y < 200) return;
    const t = this.up.find((u) => Math.hypot(u.x - p.x, u.y - p.y) < (this.forge ? 34 : 54));
    if (!t) return;
    t.done = true;
    this.hits += 1;
    this.bar(this.hits / this.def.hits);
    if (this.forge) { note(1200 + Math.random() * 200, 0.08); this.heat = Math.min(1, this.heat + 0.12); this.cameras.main.shake(60, 0.004); }
    else { boom(); this.addEmoji("🥥", t.x, t.y - 20, 34).setDepth(9).setAlpha(0.9); }
    const spr = t.sprite;
    this.tweens.add({ targets: spr, scale: 0, duration: 120, onComplete: () => spr.destroy() });
    if (this.hits >= this.def.hits) this.win(this.forge ? "The key is forged!" : "Bonk! The crab gives up!");
  }

  tick(dt) {
    // the iron cools / the clock runs
    this.heat -= dt * (this.forge ? 0.07 : 0.03) * this.level;
    this.heatBar(this.heat);
    if (this.heat <= 0) return this.lose(this.forge ? "The iron went cold!" : "The crab got away!");
    this.spawnIn -= dt;
    const max = this.forge ? 2 : 1;
    if (this.spawnIn <= 0 && this.up.filter((u) => !u.done).length < max) {
      this.spawnIn = (this.forge ? 0.5 : 0.75) / this.level;
      const free = this.forge ? this.spots : this.holes;
      const at = pick(free.filter((h) => !this.up.some((u) => !u.done && u.at === h)));
      if (at) {
        const sprite = this.forge
          ? this.add.circle(at.x, at.y, 20, 0xffe680).setStrokeStyle(4, 0xffffff).setDepth(5)
          : this.addEmoji(this.def.target, at.x, at.y, 76).setDepth(4);
        const full = sprite.scale;
        sprite.setScale(0);
        this.tweens.add({ targets: sprite, scale: full, duration: 120 });
        this.up.push({ at, x: at.x, y: at.y, sprite, life: (this.forge ? 1.3 : 1.0) / this.level });
      }
    }
    for (const u of this.up) {
      if (u.done) continue;
      u.life -= dt;
      if (u.life <= 0) { u.done = true; const s = u.sprite; this.tweens.add({ targets: s, scale: 0, duration: 120, onComplete: () => s.destroy() }); }
    }
    this.up = this.up.filter((u) => !u.done);
  }
}
