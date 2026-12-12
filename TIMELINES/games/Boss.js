// A Tear Through Timelines: the big fights.
//   RiftBossScene    — every timeline's boss battle: dodge its attacks, strike it when it's dizzy
//   RiftSealScene    — the finale: slash across the rifts before the monsters climb out
//   RiftCollideScene — the finale: ten quick challenges, one from each timeline, faster and faster

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../../src/game/config.js";
import { FONT } from "../../src/game/ui/Common.js";
import { boom, chime, flap, pop, tock, warn, whoosh, zap } from "../../src/game/ui/Sfx.js";
import { WORLDS } from "../PackData.js";
import { hasPicture, riftKey } from "../RiftArt.js";
import RiftGame, { STORY_FONT, clamp, fit, pick } from "../RiftBase.js";

const label = (scene, x, y, text, size = 16, color = "#ffffff") =>
  scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: "bold", color, stroke: "#000", strokeThickness: 4, align: "center" }).setOrigin(0.5).setDepth(60);
const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ======================================================================
// BOSS
// ======================================================================
const TOP = 420, BOTTOM = 780; // where Heather can go
const HOME_Y = 262; // where the boss hovers

export class RiftBossScene extends RiftGame {
  constructor() { super("RiftBossScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "drag"; }
  keyDrag() { return { x: this.tx, y: this.ty + 30 }; }
  keyAction() { this.press({ x: this.bx, y: this.by }); }
  backdropOpts() { return { groundY: H - 40 }; }

  build() {
    const d = this.def;
    this.addHearts(4);
    this.hpMax = d.hp ?? 6; this.hp = this.hpMax;
    this.hpBar = this.progressBar(152, 0xff5a5a);
    this.hpBar(1);
    this.nameText = label(this, W / 2, 178, d.bossName.replace(/^the /, "The "), 14, "#ffd0d0");
    // the boss
    this.bx = W / 2; this.by = HOME_Y;
    // (until there's a real picture: Shattered Heather is Heather's own, darkened; other placeholders get the boss's tint)
    this.darkHeather = d.boss === "Shattered Heather" && !hasPicture(d.boss);
    this.bossTint = this.darkHeather ? 0x6a2a5a : hasPicture(d.boss) ? null : d.tint ?? null;
    this.bossImg = this.darkHeather ? fit(this.add.image(this.bx, this.by, this.heatherKey), 140).setFlipX(true) : this.addEmoji(d.boss, this.bx, this.by, 140);
    if (this.bossTint) this.bossImg.setTint(this.bossTint);
    this.bossImg.setDepth(20);
    this.bossScale = this.bossImg.scale;
    this.stars = label(this, this.bx, this.by - 80, "", 26).setDepth(25);
    // Heather
    this.hx = W / 2; this.hy = 700; this.tx = this.hx; this.ty = this.hy;
    this.hero = this.addHeather(this.hx, this.hy, 52).setDepth(30);
    this.invuln = 0;
    // attacks
    this.shots = []; this.hazards = [];
    this.hazG = this.add.graphics().setDepth(15);
    this.state = "intro"; this.stateT = 1.2; this.queue = []; this.windowHits = 0;
    // play area line
    this.add.rectangle(W / 2, TOP - 30, W, 2, 0xffffff, 0.15).setDepth(2);
    this.input.on("pointerdown", (p) => this.press(p));
    this.input.on("pointermove", (p) => { if (p.isDown && !this.onBoss(p)) this.aim(p); });
    label(this, W / 2, H - 18, "Drag to dodge · Tap it when it's dizzy 💫", 12);
  }

  onBoss(p) { return Math.hypot(p.x - this.bx, p.y - this.by) < 78; }
  onDecoy(p) { return (this.decoys ?? []).some((d) => Math.hypot(p.x - d.x, p.y - d.y) < 70); }
  aim(p) { this.tx = clamp(p.x, 22, W - 22); this.ty = clamp(p.y - 30, TOP, BOTTOM); }

  press(p) {
    if (!this.running || this.ended || p.y < 120) return;
    if (this.state === "dizzy" && !this.onBoss(p) && this.onDecoy(p)) { // (Shattered Heather: a reflection!)
      tock(); this.banner("Just a reflection!", { size: 20, y: 380, ms: 500, color: "#ff9a8a" }); this.stateT = Math.min(this.stateT, 0.15); return;
    }
    if (this.onBoss(p)) {
      if (this.state === "dizzy") this.strike();
      else { tock(); this.banner("Not yet! Wait till it's dizzy", { size: 16, y: 380, ms: 400 }); }
      return;
    }
    this.aim(p);
  }

  /** A feather flies from Heather into the boss. */
  strike() {
    if (this.windowHits >= 2) return;
    this.windowHits += 1;
    flap();
    const f = this.addEmoji(this.def.ammo ?? "🪶", this.hx, this.hy, 36).setDepth(40); // (something from this world)
    this.tweens.add({
      targets: f, x: this.bx, y: this.by, angle: 360, duration: 220, onComplete: () => {
        f.destroy();
        if (this.ended) return;
        boom(); this.cameras.main.shake(120, 0.008);
        this.hp -= 1; this.hpBar(this.hp / this.hpMax);
        this.bossImg.setTintFill(0xffffff);
        this.time.delayedCall(90, () => { if (this.bossTint) this.bossImg.setTint(this.bossTint); else this.bossImg.clearTint(); });
        this.banner(pick(["POW!", "WHAM!", "Take that!", "BONK!"]), { size: 26, y: this.by + 90, ms: 350, color: "#ffe680" });
        if (this.hp <= 0) return this.defeat();
        // (angrier as it weakens)
        const phase = this.phase();
        if (phase !== this.lastPhase) { this.lastPhase = phase; this.time.delayedCall(400, () => !this.ended && this.banner(phase === 3 ? "It's furious!" : "It's getting angry!", { size: 22, y: 380, ms: 700, color: "#ff9a8a" })); }
      },
    });
  }

  defeat() {
    this.clearAttacks(); this.clearDecoys(); this.darkness?.destroy();
    this.stars.setText("");
    this.tweens.add({ targets: this.bossImg, angle: 540, scale: 0, alpha: 0, duration: 1100, ease: "Quad.easeIn" });
    this.win(`${this.def.bossName.replace(/^the /, "The ")} is defeated!`);
  }

  phase() { return this.hp <= this.hpMax / 3 ? 3 : this.hp <= (this.hpMax * 2) / 3 ? 2 : 1; }
  speed() { return this.level * (1 + (this.phase() - 1) * 0.16); }

  start() { this.lastPhase = 1; this.banner(this.def.title, { size: 30, y: 380, ms: 900, color: "#ffd0d0" }); warn(); }

  tick(dt, time) {
    // Heather
    this.slowT = Math.max(0, (this.slowT ?? 0) - dt);
    const follow = this.def.gimmick === "ice" ? 2.6 : this.slowT > 0 ? 3 : 14; // (slippery ice / wobbly legs after a roar)
    this.hx += (this.tx - this.hx) * Math.min(1, dt * follow);
    this.hy += (this.ty - this.hy) * Math.min(1, dt * follow);
    this.gimmickTick(dt, time);
    this.hero.setPosition(this.hx, this.hy).setAlpha(time < this.invuln ? (Math.floor(time / 80) % 2 ? 0.3 : 1) : 1);
    // the boss's moods
    this.stateT -= dt;
    if (this.state === "intro" && this.stateT <= 0) this.nextAttack();
    else if (this.state === "attack" && this.stateT <= 0) { if (this.queue.length) this.nextAttack(); else this.getDizzy(); }
    else if (this.state === "dizzy" && this.stateT <= 0) { this.state = "attack"; this.stars.setText(""); this.clearDecoys(); this.queue = this.makeCombo(); this.nextAttack(); }
    if (this.state === "dizzy") {
      this.by += (HOME_Y + 50 - this.by) * Math.min(1, dt * 4);
      this.bossImg.setAngle(Math.sin(this.clock * 9) * 12);
    } else if (!this.charging) {
      this.bx = clamp(W / 2 + (this.glitchOff ?? 0) + Math.sin(this.clock * 0.9) * 100, 60, W - 60);
      this.by += (HOME_Y + Math.sin(this.clock * 2) * 8 - this.by) * Math.min(1, dt * 4);
      this.bossImg.setAngle(Math.sin(this.clock * 2) * 4);
    }
    this.bossImg.setPosition(this.bx, this.by);
    this.stars.setPosition(this.bx, this.by - 82).setAngle(Math.sin(this.clock * 6) * 15);
    this.moveShots(dt, time);
    this.drawHazards(dt, time);
    if (this.charging && Math.hypot(this.hx - this.bx, this.hy - this.by) < 60) this.hit(time, "Trampled!");
  }

  makeCombo() { const n = 1 + this.phase(); return Array.from({ length: n }, () => pick(this.def.patterns)); }

  nextAttack() {
    if (!this.queue.length) this.queue = this.makeCombo();
    this.state = "attack";
    const p = this.queue.shift();
    this.stateT = this[`atk_${p}`]() / Math.sqrt(this.speed());
  }

  getDizzy() {
    this.state = "dizzy"; this.windowHits = 0;
    this.stateT = 2.6 / Math.sqrt(this.level);
    this.stars.setText("💫 ⭐ 💫");
    chime();
    if (this.def.gimmick === "decoy") {
      // she splits into three: only one is really her (the real one keeps the dizzy stars)
      const slots = Phaser.Utils.Array.Shuffle([80, W / 2, W - 80]);
      this.bx = slots[0];
      this.decoys = slots.slice(1).map((x) => {
        const img = this.add.image(x, HOME_Y + 50, this.bossImg.texture.key, this.bossImg.frame.name).setScale(this.bossScale).setFlipX(this.bossImg.flipX).setDepth(19);
        if (this.bossTint) img.setTint(this.bossTint);
        return img;
      });
      this.cameras.main.flash(120, 220, 230, 255);
    }
  }

  clearDecoys() { for (const d of this.decoys ?? []) d.destroy(); this.decoys = []; }

  /** Each boss's own twist (def.gimmick), every frame. */
  gimmickTick(dt, time) {
    const gm = this.def.gimmick, fx = (this.fxG ??= this.add.graphics().setDepth(16)).clear();
    this.gimT = (this.gimT ?? 3) - dt;
    const due = this.gimT <= 0 && this.state !== "intro";
    if (gm === "wind") {
      // the sandstorm: a wind that pushes Heather sideways, and shifts
      this.windDir ??= 1;
      if (due) { this.gimT = 4 + Math.random() * 2; this.windDir *= -1; this.banner(this.windDir > 0 ? "The wind shifts → !" : "← The wind shifts!", { size: 18, y: 600, ms: 600, color: "#ffe6a0" }); }
      this.tx = clamp(this.tx + this.windDir * 70 * dt, 22, W - 22);
      for (let k = 0; k < 10; k++) { const x = ((this.clock * 300 * this.windDir + k * 97) % (W + 80) + W + 80) % (W + 80) - 40, y = TOP + ((k * 61) % (BOTTOM - TOP)); fx.lineStyle(2, 0xfff0c8, 0.5).lineBetween(x, y, x - this.windDir * 40, y); }
    } else if (gm === "minions" && due) {
      // the Monster King sends one of his monsters after her
      this.gimT = 5 + Math.random() * 2;
      const fromLeft = Math.random() < 0.5;
      this.shot(fromLeft ? -20 : W + 20, BOTTOM - Math.random() * 200, fromLeft ? 80 : -80, 0, { home: 6, life: 7, size: 44, icon: this.def.minion, spin: 0 });
      this.banner("A minion!", { size: 16, y: 600, ms: 500, color: "#c8ff8a" });
    } else if (gm === "trumpet" && due) {
      // TOOT! the blast shoves Heather back toward the bottom
      this.gimT = 6 + Math.random() * 2;
      this.banner("📯 TOOOOT!", { size: 24, y: 380, ms: 600, color: "#ffe6a0" }); warn(); this.cameras.main.shake(200, 0.006);
      this.ty = clamp(this.ty + 140, TOP, BOTTOM);
    } else if (gm === "roar") {
      // ROAR! the ground shakes and Heather's legs go wobbly for a moment
      if (due) { this.gimT = 6 + Math.random() * 2; this.slowT = 1.4; this.banner("ROOOAR!", { size: 26, y: 380, ms: 700, color: "#ffb08a" }); warn(); this.cameras.main.shake(400, 0.01); }
    } else if (gm === "ink") {
      // the Kraken squirts ink: a cloud that hides part of the arena for a while
      if (due) { this.gimT = 5 + Math.random() * 2; this.inks = [...(this.inks ?? []), { x: 60 + Math.random() * (W - 120), y: TOP + Math.random() * (BOTTOM - TOP), t: 3.2 }]; }
      for (const k of this.inks ?? []) { k.t -= dt; fx.fillStyle(0x0a0a1a, 0.86 * Math.min(1, k.t)).fillCircle(k.x, k.y, 90).fillCircle(k.x + 50, k.y - 30, 50).fillCircle(k.x - 50, k.y + 30, 55); }
      this.inks = (this.inks ?? []).filter((k) => k.t > 0);
      fx.setDepth(36);
    } else if (gm === "glitch" && due && this.state !== "dizzy" && !this.charging) {
      // MAINFRAME glitches to somewhere else on the screen
      this.gimT = 3 + Math.random() * 1.5;
      this.glitchOff = (Math.random() - 0.5) * 160; zap();
      this.cameras.main.flash(80, 120, 255, 255);
    } else if (gm === "dark") {
      // the dark: only a pool of light round Heather
      if (!this.darkness) {
        this.darkness = this.add.rectangle(W / 2, H / 2, W, H, 0x05030c, 0.7).setDepth(34);
        this.lightG = this.make.graphics({ add: false });
        this.darkness.setMask(this.lightG.createGeometryMask().setInvertAlpha(true));
      }
      this.lightG.clear().fillStyle(0xffffff, 1).fillCircle(this.hx, this.hy, 170).fillCircle(this.bx, this.by, 80);
    }
  }

  hit(time, msg = "Ouch!") {
    if (time < this.invuln || this.ended) return;
    this.invuln = time + 1100;
    if (this.hurt(msg)) this.clearAttacks();
  }

  clearAttacks() {
    this.shots.forEach((s) => s.sprite.destroy()); this.shots = [];
    this.hazards = []; this.hazG.clear(); this.charging = false;
  }

  shot(x, y, vx, vy, opts = {}) {
    const sprite = this.addEmoji(opts.icon ?? pick(this.def.shots), x, y, opts.size ?? 34).setDepth(18);
    if (this.def.shotTint && !opts.icon) sprite.setTint(this.def.shotTint);
    this.shots.push({ x, y, vx, vy, r: opts.r ?? 15, home: opts.home ?? 0, life: opts.life ?? 6, sprite, spin: opts.spin ?? 4 });
  }

  moveShots(dt, time) {
    for (const s of this.shots) {
      if (s.home > 0) {
        s.home -= dt;
        const a = Math.atan2(this.hy - s.y, this.hx - s.x), sp = Math.hypot(s.vx, s.vy);
        const cur = Math.atan2(s.vy, s.vx), turn = Phaser.Math.Angle.Wrap(a - cur);
        const na = cur + clamp(turn, -2.4 * dt, 2.4 * dt);
        s.vx = Math.cos(na) * sp; s.vy = Math.sin(na) * sp;
      }
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      s.sprite.setPosition(s.x, s.y).setAngle(s.sprite.angle + s.spin);
      if (Math.hypot(s.x - this.hx, s.y - this.hy) < s.r + 16) { s.dead = true; this.hit(time); }
      if (s.life <= 0 || s.y > H + 40 || s.x < -60 || s.x > W + 60 || s.y < 60) s.dead = true;
    }
    this.shots = this.shots.filter((s) => { if (s.dead) s.sprite.destroy(); return !s.dead; });
  }

  /** Beams (horizontal) and slams (vertical): a warning, then they fire. */
  drawHazards(dt, time) {
    const g = this.hazG.clear();
    for (const z of this.hazards) {
      z.t += dt;
      const firing = z.t >= z.warn && z.t < z.warn + z.fire;
      const blinkOn = Math.floor(z.t * 14) % 2;
      if (z.kind === "breath") {
        // (a wedge from the dragon's mouth; the warning shows where it starts)
        const f = clamp((z.t - z.warn) / z.fire, 0, 1), ang = z.t < z.warn ? z.from : z.from + (z.to - z.from) * f, len = 640, half = 0.2;
        const ox = this.bx, oy = this.by + 40;
        if (z.t < z.warn) { // (the whole stretch it will burn, so you can get to the safe side)
          const lo = Math.min(z.from, z.to) - half, hi = Math.max(z.from, z.to) + half;
          g.fillStyle(0x5aff5a, blinkOn ? 0.22 : 0.08).slice(ox, oy, len, lo, hi).fillPath();
          g.fillStyle(0x5aff5a, blinkOn ? 0.35 : 0.15).slice(ox, oy, len, ang - half, ang + half).fillPath();
        }
        else if (firing) {
          g.fillStyle(0x2ad84a, 0.55).slice(ox, oy, len, ang - half, ang + half).fillPath();
          g.fillStyle(0xb8ffb0, 0.7).slice(ox, oy, len, ang - half * 0.4, ang + half * 0.4).fillPath();
          const ha = Math.atan2(this.hy - oy, this.hx - ox);
          if (Math.abs(Phaser.Math.Angle.Wrap(ha - ang)) < half + 0.04) this.hit(time, "Scorched by green fire!");
        }
        continue;
      }
      if (z.kind === "beam") {
        if (z.t < z.warn) g.lineStyle(2, 0xff4a4a, blinkOn ? 0.8 : 0.3).lineBetween(0, z.y, W, z.y);
        else if (firing) { g.fillStyle(0xff4a4a, 0.45).fillRect(0, z.y - 18, W, 36); g.fillStyle(0xffffff, 0.9).fillRect(0, z.y - 5, W, 10); if (Math.abs(this.hy - z.y) < 26) this.hit(time, "Zapped!"); }
      } else {
        if (z.t < z.warn) { g.fillStyle(0xff4a4a, blinkOn ? 0.35 : 0.15).fillRect(z.x - 30, TOP - 20, 60, BOTTOM - TOP + 60); }
        else if (firing) { g.fillStyle(0xffd27a, 0.85).fillRect(z.x - 30, this.by, 60, BOTTOM + 40 - this.by); g.fillStyle(0xffffff, 0.6).fillRect(z.x - 10, this.by, 20, BOTTOM + 40 - this.by); if (Math.abs(this.hx - z.x) < 44) this.hit(time, "Crushed!"); }
        if (firing && !z.shook) { z.shook = true; this.cameras.main.shake(90, 0.006); boom(); }
      }
    }
    this.hazards = this.hazards.filter((z) => z.t < z.warn + z.fire);
  }

  // ----- the attacks: each starts itself and returns how long it lasts (s) -----

  atk_rain() {
    const n = 7 + this.phase() * 3, m = this.speed();
    for (let k = 0; k < n; k++) this.time.delayedCall(k * 190 / m, () => { if (!this.ended) this.shot(20 + Math.random() * (W - 40), TOP - 70, 0, 260 * m); });
    return 1.0 + n * 0.19;
  }

  atk_ring() {
    const m = this.speed(), waves = this.phase() >= 2 ? 2 : 1;
    for (let w = 0; w < waves; w++) this.time.delayedCall(w * 700, () => {
      if (this.ended) return;
      zap();
      const n = 13, gap = Math.floor(Math.random() * (n - 3)) + 1;
      for (let k = 0; k < n; k++) {
        if (k === gap || k === gap + 1) continue; // (a way through)
        const a = Math.PI * (0.12 + (0.76 * k) / (n - 1));
        this.shot(this.bx, this.by + 30, Math.cos(a) * 210 * m, Math.sin(a) * 210 * m);
      }
    });
    return 1.8 + waves * 0.7;
  }

  atk_beam() {
    const m = this.speed(), n = this.phase() >= 2 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const y = k === 0 ? clamp(this.hy, TOP, BOTTOM) : TOP + Math.random() * (BOTTOM - TOP);
      this.hazards.push({ kind: "beam", y, t: -k * 0.5, warn: 1.0 / m, fire: 0.4 });
    }
    return 1.9 + n * 0.4;
  }

  atk_slam() {
    const m = this.speed(), n = 1 + this.phase();
    for (let k = 0; k < n; k++) {
      const x = k === 0 ? clamp(this.hx, 30, W - 30) : 30 + Math.random() * (W - 60);
      this.hazards.push({ kind: "slam", x, t: -k * 0.35, warn: 0.9 / m, fire: 0.35 });
    }
    return 1.6 + n * 0.35;
  }

  atk_chase() {
    const m = this.speed(), n = 2 + this.phase();
    for (let k = 0; k < n; k++) this.time.delayedCall(k * 280, () => { if (!this.ended) this.shot(this.bx + (k - n / 2) * 30, this.by + 30, (Math.random() - 0.5) * 100, 150 * m, { home: 2.6, life: 4.2, size: 38 }); });
    return 3.2 + n * 0.28;
  }

  atk_charge() {
    const m = this.speed();
    this.charging = true;
    const x = clamp(this.hx, 50, W - 50);
    this.hazards.push({ kind: "slam", x, t: 0, warn: 0.9 / m, fire: 0 }); // (only the warning lane: the boss itself is the hit)
    this.tweens.add({ targets: this, bx: x, duration: 600 / m });
    this.time.delayedCall(900 / m, () => {
      if (this.ended) return;
      whoosh();
      this.tweens.add({
        targets: this, by: BOTTOM, duration: 380 / m, ease: "Quad.easeIn", yoyo: true, hold: 200,
        onYoyo: () => { this.cameras.main.shake(140, 0.01); boom(); },
        onComplete: () => { this.charging = false; },
      });
    });
    return 2.4 / Math.sqrt(m) + 0.4;
  }

  /** Dragonspresso's green fire breath: a cone of flame that sweeps across the arena. */
  atk_breath() {
    // it only sweeps part of the way across (shown while it warns), so the far side is always safe
    const m = this.speed(), fromLeft = Math.random() < 0.5;
    const a = 0.25, b = Math.PI - 0.25, reach = (b - a) * (0.5 + Math.random() * 0.15);
    const from = fromLeft ? a : b, to = fromLeft ? a + reach : b - reach;
    this.hazards.push({ kind: "breath", t: 0, warn: 1.1 / m, fire: 1.3 / Math.sqrt(m), from, to });
    warn();
    return 2.8 / Math.sqrt(m) + 0.3;
  }

  atk_sweep() {
    const m = this.speed(), fromLeft = Math.random() < 0.5;
    const gapY = TOP + 40 + Math.random() * (BOTTOM - TOP - 120);
    for (let y = TOP - 10; y <= BOTTOM + 20; y += 38) {
      if (Math.abs(y - gapY) < 62) continue;
      this.shot(fromLeft ? -30 : W + 30, y, (fromLeft ? 1 : -1) * 170 * m, 0, { life: 4, spin: 0 });
    }
    return 2.6;
  }
}

// ======================================================================
// SEAL (slash across the rifts)
// ======================================================================
export class RiftSealScene extends RiftGame {
  constructor() { super("RiftSealScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "free"; }
  get keySpeed() { return 520; }

  build() {
    this.addHearts(3);
    this.bar = this.progressBar(152, 0xd8b8ff);
    this.sealed = 0; this.deck = null;
    this.rifts = []; this.spawnIn = 0.5;
    this.trail = []; this.trailG = this.add.graphics().setDepth(50);
    this.hero = this.addHeather(W / 2, 800, 46).setDepth(30);
    this.input.on("pointerdown", (p) => { this.trail = [{ x: p.x, y: p.y, t: this.clock }]; });
    this.input.on("pointermove", (p) => { if (p.isDown) this.slash(p); });
    label(this, W / 2, 196, "Slash straight across a rift to seal it!", 13, "#d8b8ff");
  }

  free() {
    for (let tries = 0; tries < 30; tries++) {
      const x = 70 + Math.random() * (W - 140), y = 270 + Math.random() * 440;
      if (this.rifts.every((r) => Math.hypot(r.x - x, r.y - y) > 130)) return { x, y };
    }
    return null;
  }

  spawn() {
    const at = this.free();
    if (!at) return;
    const rift = fit(this.add.image(at.x, at.y, riftKey(this)), 90).setTint(pick([0x9a6aff, 0xff7af0, 0x2ae8ff, 0xffe680])).setDepth(10);
    const full = rift.scale;
    rift.setScale(0);
    this.tweens.add({ targets: rift, scale: full, duration: 300, ease: "Back.easeOut" });
    if (!this.deck?.length) this.deck = Phaser.Utils.Array.Shuffle([...this.def.foes]); // (each monster once before any repeats)
    const foe = this.addEmoji(this.deck.pop(), at.x, at.y, 64).setDepth(11).setScale(0);
    this.rifts.push({ ...at, rift, foe, grow: 0, time: 3.6 / this.level, inside: null });
    zap();
  }

  /** The finger went in one side of a rift and out the other: sealed. */
  slash(p) {
    this.trail.push({ x: p.x, y: p.y, t: this.clock });
    if (!this.running || this.ended) return;
    for (const r of this.rifts) {
      if (r.done) continue;
      const d = Math.hypot(p.x - r.x, p.y - r.y);
      if (d < 48 && !r.inside) r.inside = { x: p.x, y: p.y };
      else if (d >= 48 && r.inside) {
        const across = Math.hypot(p.x - r.inside.x, p.y - r.inside.y);
        r.inside = null;
        if (across > 50) this.seal(r);
      }
    }
  }

  seal(r) {
    r.done = true; pop(); chime();
    this.sealed += 1; this.bar(this.sealed / this.def.seals);
    this.tweens.add({ targets: [r.rift, r.foe], scale: 0, alpha: 0, angle: 180, duration: 260, onComplete: () => { r.rift.destroy(); r.foe.destroy(); } });
    if (this.sealed >= this.def.seals) this.win("Every rift is sealed!");
  }

  start() {}

  tick(dt) {
    this.spawnIn -= dt;
    const most = 1 + Math.min(3, Math.floor(this.sealed / 4));
    if (this.spawnIn <= 0 && this.rifts.filter((r) => !r.done).length < most) { this.spawn(); this.spawnIn = (1.1 - Math.min(0.5, this.sealed * 0.03)) / this.level; }
    for (const r of this.rifts) {
      if (r.done) continue;
      r.grow += dt / r.time;
      r.foe.setScale((Math.min(1, r.grow) * 64) / r.foe.width + 0.001).setY(r.y - r.grow * 20);
      if (r.grow >= 1) {
        r.done = true;
        this.tweens.add({ targets: [r.rift, r.foe], alpha: 0, duration: 300, onComplete: () => { r.rift.destroy(); r.foe.destroy(); } });
        if (this.hurt("A monster got through!")) return;
      }
    }
    this.rifts = this.rifts.filter((r) => !r.done || r.rift.active);
    // the slash trail
    this.trail = this.trail.filter((q) => this.clock - q.t < 0.18);
    const g = this.trailG.clear();
    for (let k = 1; k < this.trail.length; k++) g.lineStyle(6, 0xffffff, k / this.trail.length).lineBetween(this.trail[k - 1].x, this.trail[k - 1].y, this.trail[k].x, this.trail[k].y);
  }
}

// ======================================================================
// COLLIDE (ten quick challenges, one from each timeline)
// ======================================================================
// Each timeline's challenge kind: tap the artifact, mash, swipe the opposite way,
// catch the bouncing artifact, dodge, swipe the way shown.
const KINDS = ["tap", "mash", "opposite", "catch", "dodge", "swipe", "tap", "dodge", "catch", "mash"];
const ARROW = { up: "⬆", down: "⬇", left: "⬅", right: "➡" };
const OPP = { up: "down", down: "up", left: "right", right: "left" };

export class RiftCollideScene extends RiftGame {
  constructor() { super("RiftCollideScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return { tap: "snap", catch: "tap", mash: "tap", dodge: "arrow", swipe: "arrow", opposite: "arrow" }[this.kind] ?? "none"; }
  keyTap() { return this.kind === "catch" && this.catchImg?.active ? { x: this.catchImg.x, y: this.catchImg.y } : { x: W / 2, y: 500 }; } // (catch: any key grabs it)
  keyArrow(dir, down) { if (down && this.kind !== "dodge") this.swiped(dir); }
  backdropOpts() { return { groundY: H, props: false }; }

  build() {
    this.addHearts(5);
    this.bar = this.progressBar(152, 0xffe680);
    this.round = -1;
    this.bg = this.add.graphics().setDepth(1);
    this.layer = this.add.container(0, 0).setDepth(20);
    this.prompt = this.add.text(W / 2, 220, "", { fontFamily: STORY_FONT, fontSize: "30px", color: "#ffffff", stroke: "#000", strokeThickness: 6, align: "center" }).setOrigin(0.5).setDepth(60);
    this.worldText = label(this, W / 2, 182, "", 14, "#ffe680");
    this.timerG = this.add.graphics().setDepth(55);
    this.hero = this.addHeather(W / 2, 700, 50).setDepth(30).setVisible(false);
    let from = null;
    this.input.on("pointerdown", (p) => { from = { x: p.x, y: p.y }; this.press(p); });
    this.input.on("pointermove", (p) => { if (p.isDown && this.kind === "dodge") this.hx = clamp(p.x, 24, W - 24); });
    this.input.on("pointerup", (p) => {
      if (!from) return;
      const dx = p.x - from.x, dy = p.y - from.y;
      from = null;
      if (Math.hypot(dx, dy) > 40) this.swiped(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
    });
  }

  start() { this.nextRound(); }

  nextRound() {
    this.round += 1;
    this.layer.removeAll(true);
    this.hero.setVisible(false);
    this.drops = [];
    if (this.round >= 10) { this.prompt.setText(""); this.worldText.setText(""); return this.win("Ten worlds, all answered!"); }
    this.bar(this.round / 10);
    const w = WORLDS[this.round];
    this.world = w;
    this.bg.clear().fillGradientStyle(w.sky[0], w.sky[0], w.sky[1], w.sky[1], 1).fillRect(0, 240, W, H - 240);
    this.worldText.setText(`${this.round + 1}. ${w.name}`);
    this.kind = KINDS[this.round];
    this.limit = Math.max(1.9, 3.6 - this.round * 0.17) / Math.sqrt(this.level);
    this.left = this.limit; this.live = false;
    this.setUp();
    this.cameras.main.flash(120, 255, 255, 255);
    whoosh();
    this.live = true;
  }

  setUp() {
    const w = this.world, k = this.kind;
    this.prompt.setFontSize(30);
    if (k === "tap") {
      this.prompt.setText(`TAP THE ${w.artifact.toUpperCase()}!`).setFontSize(w.artifact.length > 14 ? 20 : 26);
      const icons = shuffle([w.artifact, ...shuffle(WORLDS.filter((o) => o !== w).map((o) => o.artifact)).slice(0, 5)]);
      icons.forEach((icon, i) => {
        const img = this.addEmoji(icon, 80 + (i % 3) * 115, 400 + Math.floor(i / 3) * 170, 76).setInteractive({ useHandCursor: true });
        img.on("pointerdown", () => { if (!this.live) return; icon === w.artifact ? this.pass() : this.fail("Wrong one!"); });
        this.layer.add(img);
      });
    } else if (k === "mash") {
      this.need = 12; this.prompt.setText(`MASH! ×${this.need}`);
      this.mashImg = this.addEmoji(w.artifact, W / 2, 500, 140);
      this.layer.add(this.mashImg);
    } else if (k === "swipe" || k === "opposite") {
      this.dir = pick(Object.keys(ARROW));
      this.prompt.setText(k === "swipe" ? "SWIPE!" : "SWIPE THE OPPOSITE WAY!").setFontSize(k === "swipe" ? 30 : 22);
      this.layer.add(this.add.text(W / 2, 480, ARROW[this.dir], { fontFamily: FONT, fontSize: "130px", color: k === "opposite" ? "#ff9a8a" : "#ffffff", stroke: "#000", strokeThickness: 8 }).setOrigin(0.5));
    } else if (k === "catch") {
      this.need = 3; this.prompt.setText("CATCH IT ×3!");
      this.catcher = { x: W / 2, y: 480, vx: 175 * this.level, vy: 135 * this.level };
      this.catchImg = this.addEmoji(w.artifact, W / 2, 480, 86);
      // (a generous round target: a near miss still counts)
      const r = Math.max(this.catchImg.width, this.catchImg.height) * 0.75;
      this.catchImg.setInteractive({ hitArea: new Phaser.Geom.Circle(this.catchImg.width / 2, this.catchImg.height / 2, r), hitAreaCallback: Phaser.Geom.Circle.Contains, useHandCursor: true });
      this.catchImg.on("pointerdown", () => { if (!this.live) return; pop(); this.need -= 1; this.catcher.vx *= 0.9; this.catcher.vy *= 0.9; this.prompt.setText(`CATCH IT ×${this.need}!`); if (this.need <= 0) this.pass(); });
      this.layer.add(this.catchImg);
    } else if (k === "dodge") {
      this.prompt.setText("DODGE!");
      this.hx = W / 2; this.hero.setPosition(this.hx, 720).setVisible(true);
      this.dropIn = 0;
    }
  }

  press(p) {
    if (!this.running || this.ended || !this.live || this.kind !== "mash" || p.y < 260) return;
    this.need -= 1; tock();
    this.mashImg.setScale(this.mashImg.scale * 1.06);
    this.prompt.setText(`MASH! ×${Math.max(0, this.need)}`);
    if (this.need <= 0) this.pass();
  }

  swiped(d) {
    if (!this.running || this.ended || !this.live) return;
    if (this.kind === "swipe") d === this.dir ? this.pass() : this.fail("Wrong way!");
    else if (this.kind === "opposite") d === OPP[this.dir] ? this.pass() : this.fail("The OTHER way!");
  }

  pass() { this.live = false; chime(); this.banner("✓", { size: 60, y: 480, ms: 250, color: "#9cff7a" }); this.time.delayedCall(450, () => !this.ended && this.nextRound()); }

  fail(msg) {
    if (!this.live) return;
    this.live = false;
    if (this.hurt(msg)) return;
    this.time.delayedCall(650, () => !this.ended && this.nextRound());
  }

  tick(dt, time) {
    if (!this.live) return;
    this.left -= dt;
    const g = this.timerG.clear();
    g.fillStyle(0x000000, 0.5).fillRect(30, 250, W - 60, 10).fillStyle(this.left < 1 ? 0xff5a5a : 0xffffff, 1).fillRect(30, 250, (W - 60) * clamp(this.left / this.limit, 0, 1), 10);
    if (this.kind === "dodge") {
      this.hx = clamp(this.hx + this.arrowsHeld().x * 380 * dt, 24, W - 24);
      this.hero.setX(this.hx);
      this.dropIn -= dt;
      if (this.dropIn <= 0) { this.dropIn = 0.28 / this.level; const x = 20 + Math.random() * (W - 40); const s = this.addEmoji("☄️", x, 280, 40); this.layer.add(s); this.drops.push({ x, y: 280, s }); }
      for (const d of this.drops) {
        d.y += 520 * this.level * dt; d.s.setY(d.y);
        if (!d.hit && Math.abs(d.y - 720) < 30 && Math.abs(d.x - this.hx) < 34) { d.hit = true; return this.fail("Hit!"); }
      }
      if (this.left <= 0) return this.pass(); // (survived)
    }
    if (this.kind === "catch") {
      const c = this.catcher;
      c.x += c.vx * dt; c.y += c.vy * dt;
      if (c.x < 40 || c.x > W - 40) c.vx *= -1;
      if (c.y < 320 || c.y > 760) c.vy *= -1;
      c.x = clamp(c.x, 40, W - 40); c.y = clamp(c.y, 320, 760);
      this.catchImg.setPosition(c.x, c.y);
    }
    if (this.left <= 0) this.fail("Too slow!");
  }
}
