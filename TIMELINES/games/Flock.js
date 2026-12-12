// A Tear Through Timelines: the very last battle, "BIRDS, FLOCKSEMBLE" (the finale's fifth fight).
// The witch's last spell called every friend Heather ever made to the End of All Things.
//
//   • Drag anywhere below the Entity to move; hold your finger down to fire.
//   • Along the bottom: Heather, and five friends at a time. Tap one to swap them in.
//     Friends hit harder than Heather (that's why they came).
//   • The Entity's orbs and lightning only hurt whoever you're playing. Each friend has
//     3 hearts; knocked out, they're gone for good, and the next friend in line steps
//     through a portal into their place, until there's nobody left to call.
//   • Heather wears the Guardian (the witch's last gift): she barely takes damage. If even
//     her armor breaks, the battle is lost.
// Plays like BIRDSSEED, DEBUT!, but with everyone rotating through.

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../../src/game/config.js";
import { FONT } from "../../src/game/ui/Common.js";
import { actionMusic } from "../../src/game/ui/Music.js";
import { titleHeatherKey } from "../../src/game/ui/HomeBirds.js";
import { boom, chime, pop, warn, zap } from "../../src/game/ui/Sfx.js";
import { ALLIES, GUARDIAN } from "../PackData.js";
import { charKey, emojiDisc, outfitKey, riftKey } from "../RiftArt.js";
import RiftGame, { clamp, fit } from "../RiftBase.js";

const TOP = 400, BOTTOM = 700; // where the one you're playing can go
const BOSS_Y = 250;
const SLOTS = 5; // friends on the team at once
const FRIEND_HEARTS = 3;
const ARMOR = 20; // Heather's Guardian armor (each hit takes 1)
const BAR_Y = H - 62; // the team buttons

const label = (scene, x, y, text, size = 14, color = "#ffffff") =>
  scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: "bold", color, stroke: "#000", strokeThickness: 4, align: "center" }).setOrigin(0.5).setDepth(80);
const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const allyKey = (scene, a) => (scene.textures.exists(`pet-${a.id}`) ? `pet-${a.id}` : emojiDisc(scene, a.look[0], a.look[1]));

export class RiftFlockScene extends RiftGame {
  constructor() { super("RiftFlockScene"); }
  // (keyboard, on a computer: see Keys.js)
  keyMode() { return "drag"; }
  keyDrag() { return { x: this.tx, y: this.ty + 40 }; }
  backdropOpts() { return { groundY: H - 110 }; }

  build() {
    // Heather in the Guardian
    this.heatherKey = outfitKey(this, GUARDIAN, titleHeatherKey(this));
    actionMusic(true);
    this.events.once("shutdown", () => actionMusic(false));
    const d = this.def;
    this.hpMax = Math.round((d.hp ?? 90) * this.level); this.hp = this.hpMax;
    this.hpBar = this.progressBar(140, 0xc88aff);
    this.hpBar(1);
    label(this, W / 2, 162, "The Entity", 13, "#e0c8ff");
    this.boss = fit(this.add.image(W / 2, BOSS_Y, charKey(this, "entity")), 150).setDepth(20);
    this.bossScale = this.boss.scale;
    this.events.on("tl-art", () => { if (this.boss.active) { fit(this.boss.setTexture(charKey(this, "entity")), 150); this.bossScale = this.boss.scale; } });
    // the team: Heather, then five friends; everyone else waits in line
    this.queue = shuffle(ALLIES);
    this.team = [{ heather: true, name: "Heather", hp: ARMOR, max: ARMOR }];
    for (let k = 0; k < SLOTS; k++) this.team.push(this.nextFriend());
    this.active = 0;
    this.px = W / 2; this.py = 620; this.tx = this.px; this.ty = this.py;
    this.player = this.add.image(this.px, this.py, this.heatherKey).setDepth(30);
    fit(this.player, 70);
    this.nameTag = label(this, this.px, this.py - 52, "Heather", 13, "#ffe680");
    this.invuln = 0;
    this.firing = false; this.fireT = 0;
    this.bolts = []; this.orbs = []; this.strikes = [];
    this.fx = this.add.graphics().setDepth(15);
    this.attackT = 1.6;
    this.buildBar();
    this.reserveText = label(this, W / 2, BAR_Y - 52, "", 12, "#d8c8ff");
    this.refreshBar();
    this.input.on("pointerdown", (p) => { if (p.y < BAR_Y - 40 && p.y > 120) { this.aim(p); this.firing = true; } });
    this.input.on("pointermove", (p) => { if (p.isDown && this.firing) this.aim(p); });
    this.input.on("pointerup", () => { this.firing = false; });
  }

  nextFriend() {
    const a = this.queue.shift();
    return a ? { ally: a, name: a.name, hp: FRIEND_HEARTS, max: FRIEND_HEARTS } : null;
  }

  aim(p) { this.tx = clamp(p.x, 24, W - 24); this.ty = clamp(p.y - 40, TOP, BOTTOM); }

  // ---------- the team buttons ----------

  buildBar() {
    const n = this.team.length, size = 56, gap = 6, left = W / 2 - (n * size + (n - 1) * gap) / 2 + size / 2;
    this.slots = this.team.map((_, k) => {
      const x = left + k * (size + gap);
      const bg = this.add.rectangle(x, BAR_Y, size, size, 0x1a1028, 0.92).setStrokeStyle(3, 0x6a5a9a).setDepth(70).setInteractive({ useHandCursor: true });
      const img = this.add.image(x, BAR_Y - 4, this.heatherKey).setDepth(71);
      const pips = this.add.text(x, BAR_Y + 22, "", { fontFamily: FONT, fontSize: "10px", color: "#ff8a9a", stroke: "#000", strokeThickness: 3 }).setOrigin(0.5).setDepth(72);
      bg.on("pointerdown", () => this.swap(k));
      this.bindKey(["ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE"][k], () => this.swap(k));
      return { x, bg, img, pips };
    });
  }

  refreshBar() {
    this.team.forEach((m, k) => {
      const s = this.slots[k];
      if (!m) { s.img.setVisible(false); s.pips.setText("—"); s.bg.setFillStyle(0x0a0614, 0.6).setStrokeStyle(2, 0x3a2a4a); return; }
      s.img.setVisible(true).setTexture(m.heather ? this.heatherKey : allyKey(this, m.ally));
      fit(s.img, 42);
      s.pips.setText(m.heather ? `🛡 ${m.hp}` : "♥".repeat(m.hp));
      s.bg.setFillStyle(k === this.active ? 0x4a3a7a : 0x1a1028, 0.92).setStrokeStyle(3, k === this.active ? 0xffe680 : 0x6a5a9a);
    });
    this.reserveText.setText(this.queue.length ? `${this.queue.length} more friend${this.queue.length === 1 ? "" : "s"} waiting to step in` : "Everyone's here!");
  }

  swap(k) {
    if (!this.running || this.ended || this.paused || !this.team[k] || k === this.active) return;
    this.active = k;
    pop();
    const m = this.team[k];
    this.player.setTexture(m.heather ? this.heatherKey : allyKey(this, m.ally));
    fit(this.player, 70);
    this.nameTag.setText(m.name).setColor(m.heather ? "#ffe680" : m.ally.look[1]);
    this.tweens.add({ targets: this.player, scale: { from: this.player.scale * 1.4, to: this.player.scale }, duration: 200 });
    this.refreshBar();
  }

  // ---------- the battle ----------

  start() {
    this.banner("BIRDS, FLOCKSEMBLE!", { size: 34, y: 380, ms: 1100, color: "#ffe680" });
    this.cameras.main.shake(500, 0.012);
    boom();
  }

  phase() { return this.hp <= this.hpMax / 3 ? 3 : this.hp <= (this.hpMax * 2) / 3 ? 2 : 1; }

  tick(dt, time) {
    // move
    this.px += (this.tx - this.px) * Math.min(1, dt * 14);
    this.py += (this.ty - this.py) * Math.min(1, dt * 14);
    this.player.setPosition(this.px, this.py).setAlpha(time < this.invuln ? (Math.floor(time / 80) % 2 ? 0.35 : 1) : 1);
    this.nameTag.setPosition(this.px, this.py - 50);
    // the Entity drifts
    const bx = W / 2 + Math.sin(this.clock * 0.7) * 90, by = BOSS_Y + Math.sin(this.clock * 1.6) * 10;
    this.boss.setPosition(bx, by);
    // fire
    this.fireT -= dt;
    const m = this.team[this.active];
    if (this.firing && this.fireT <= 0) {
      this.fireT = m.heather ? 0.22 : 0.16;
      const bolt = this.add.circle(this.px, this.py - 30, m.heather ? 6 : 8, m.heather ? 0xffe680 : Phaser.Display.Color.HexStringToColor(m.ally.look[1]).color).setDepth(25);
      bolt.dmg = m.heather ? 1 : 2;
      this.bolts.push(bolt);
    }
    for (const b of this.bolts) {
      b.y -= 720 * dt;
      if (Math.abs(b.x - bx) < 62 && Math.abs(b.y - by) < 60) { b.hit = true; this.damage(b.dmg); }
    }
    this.bolts = this.bolts.filter((b) => { if (b.hit || b.y < 120) { b.destroy(); return false; } return true; });
    // the Entity attacks
    this.attackT -= dt;
    if (this.attackT <= 0) this.attack(bx, by);
    this.moveOrbs(dt, time);
    this.drawStrikes(dt, time);
  }

  damage(n) {
    if (this.ended) return;
    this.hp = Math.max(0, this.hp - n);
    this.hpBar(this.hp / this.hpMax);
    this.boss.setTintFill(0xffffff);
    this.time.delayedCall(60, () => this.boss.active && this.boss.clearTint());
    if (this.hp <= 0) return this.defeat();
    const phase = this.phase();
    if (phase !== this.lastPhase) { this.lastPhase = phase; this.banner(phase === 3 ? "He's breaking apart! Keep going!" : "He's weakening!", { size: 20, y: 380, ms: 800, color: "#ffe680" }); }
  }

  defeat() {
    this.clearAll();
    this.cameras.main.flash(600, 255, 255, 255);
    boom();
    this.tweens.add({ targets: this.boss, scale: this.bossScale * 1.6, alpha: 0, angle: 30, duration: 1200, ease: "Quad.easeIn" });
    this.win("The Entity is defeated!");
  }

  attack(bx, by) {
    const ph = this.phase(), lv = this.level;
    this.attackT = (2.1 - ph * 0.35) / Math.sqrt(lv);
    if (Math.random() < 0.5) {
      // a fan of dark orbs, aimed roughly at whoever you're playing
      const n = 2 + ph, base = Math.atan2(this.py - by, this.px - bx);
      for (let k = 0; k < n; k++) {
        const a = base + (k - (n - 1) / 2) * 0.34;
        const o = this.add.circle(bx, by + 40, 13, 0x2a0a3a).setStrokeStyle(3, 0xc88aff).setDepth(22);
        o.vx = Math.cos(a) * 210 * Math.sqrt(lv); o.vy = Math.sin(a) * 210 * Math.sqrt(lv);
        this.orbs.push(o);
      }
      zap();
    } else {
      // dark lightning: a warning stripe, then the strike
      const n = ph >= 3 ? 2 : 1;
      for (let k = 0; k < n; k++) this.strikes.push({ x: k === 0 ? clamp(this.px + (Math.random() - 0.5) * 80, 30, W - 30) : 30 + Math.random() * (W - 60), t: 0, warn: 0.85 / Math.sqrt(lv), hit: false });
      warn();
    }
  }

  moveOrbs(dt, time) {
    for (const o of this.orbs) {
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (Math.hypot(o.x - this.px, o.y - this.py) < 32) { o.gone = true; this.hit(time); }
      if (o.y > H || o.x < -20 || o.x > W + 20) o.gone = true;
    }
    this.orbs = this.orbs.filter((o) => { if (o.gone) { o.destroy(); return false; } return true; });
  }

  drawStrikes(dt, time) {
    this.fx.clear();
    for (const s of this.strikes) {
      s.t += dt;
      if (s.t < s.warn) { this.fx.fillStyle(0xc88aff, 0.12 + 0.18 * (s.t / s.warn)).fillRect(s.x - 26, 300, 52, BOTTOM - 260); continue; }
      this.fx.fillStyle(0xe8d0ff, 0.9).fillRect(s.x - 16, 300, 32, BOTTOM - 260);
      this.fx.fillStyle(0x8a3aff, 0.6).fillRect(s.x - 26, 300, 52, BOTTOM - 260);
      if (!s.hit) { s.hit = true; boom(); if (Math.abs(this.px - s.x) < 34) this.hit(time); }
    }
    this.strikes = this.strikes.filter((s) => s.t < s.warn + 0.25);
  }

  /** Whoever you're playing is hit. */
  hit(time) {
    if (this.ended || time < this.invuln) return;
    this.invuln = time + 900;
    const m = this.team[this.active];
    m.hp -= 1;
    this.cameras.main.shake(m.heather ? 90 : 140, m.heather ? 0.004 : 0.008);
    if (m.heather) { chime(); this.banner("Barely a scratch!", { size: 16, y: this.py - 80, ms: 300, color: "#ffe680" }); }
    else warn();
    if (m.hp <= 0) {
      if (m.heather) { this.refreshBar(); return this.lose("Even the Guardian's armor broke… Try again!"); }
      this.knockedOut(this.active);
    }
    this.refreshBar();
  }

  /** A friend is out of the fight for good: the next in line steps through a portal into their place. */
  knockedOut(k) {
    const gone = this.team[k];
    this.banner(`${gone.name} is out!`, { size: 20, y: 380, ms: 700, color: "#ff9a8a" });
    const next = this.nextFriend();
    this.team[k] = next;
    const s = this.slots[k];
    if (next) {
      const r = this.add.image(s.x, BAR_Y - 4, riftKey(this)).setDepth(73).setScale(0.01).setTint(Phaser.Display.Color.HexStringToColor(next.ally.look[1]).color);
      this.tweens.add({ targets: r, scale: 70 / r.width, angle: 180, duration: 300, yoyo: true, onComplete: () => r.destroy() });
      this.time.delayedCall(500, () => !this.ended && this.banner(`${next.name} steps in!`, { size: 18, y: 420, ms: 700, color: next.ally.look[1] }));
      zap();
    }
    // (back to Heather, or the newcomer if there is one)
    this.active = next ? k : 0;
    const m = this.team[this.active];
    this.player.setTexture(m.heather ? this.heatherKey : allyKey(this, m.ally));
    fit(this.player, 70);
    this.nameTag.setText(m.name).setColor(m.heather ? "#ffe680" : m.ally.look[1]);
  }

  clearAll() {
    for (const o of [...this.orbs, ...this.bolts]) o.destroy();
    this.orbs = []; this.bolts = []; this.strikes = [];
    this.fx.clear();
  }
}

