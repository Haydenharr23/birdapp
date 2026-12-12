// A Tear Through Timelines: the very last battle, "BIRDS, FLOCKSEMBLE" (the finale's fifth fight).
// The witch's last spell called every friend Heather ever made to the End of All Things.
//
//   • You play Heather, the Ascended Multiverse Guardian: drag below the Entity to move, hold to fire.
//   • Five friends fly round her and fire on their own. Every few seconds one of them steps back
//     through a portal and the next friend in line steps in: everyone takes a turn.
//   • The Entity fights in three phases, each with new attacks (and a moment where he can't be hurt
//     while he changes). Only Heather can be hit: her Guardian armor holds for a while, but not forever.
//   • Now and then he sends out void echoes: the screen dims, and Heather's spotlight (just above her:
//     move her to steer it) has to hold on each echo for a moment to burn it away before it reaches her.
//   • Hits take her armor first (it slowly mends while she isn't being hit), then her 3 hearts.

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../../src/game/config.js";
import { FONT } from "../../src/game/ui/Common.js";
import { actionMusic } from "../../src/game/ui/Music.js";
import { titleHeatherKey } from "../../src/game/ui/HomeBirds.js";
import { boom, chime, warn, zap } from "../../src/game/ui/Sfx.js";
import { ALLIES, GUARDIAN } from "../PackData.js";
import { charKey, emojiDisc, emojiTex, outfitKey, riftKey } from "../RiftArt.js";
import RiftGame, { clamp, fit } from "../RiftBase.js";

const TOP = 400, BOTTOM = 700; // where Heather can go
const BOSS_Y = 250;
const ON_FIELD = 5; // friends fighting beside her at once
const ROTATE_EVERY = 5; // s: then one steps out and the next steps in
const ARMOR = 12; // Heather's Guardian armor (each hit takes 1)
const MEND_AFTER = 3, MEND_EVERY = 8; // s: armor mends 1 every MEND_EVERY s, once she's gone MEND_AFTER s without a hit
const SPOT_UP = 150, SPOT_R = 72, BURN = 0.6; // the spotlight: how far above Heather, how big, how long it must hold on an echo
const FORMATION = [[-88, 6], [88, 6], [-54, 60], [54, 60], [0, 92]]; // where the friends fly, all round Heather (never in front of her shots)
const FRIEND_SIZE = 40;
const HEARTS = 3; // Heather herself, once the armor is broken
const PHASE_NAMES = { 2: "PHASE 2: THE STORM", 3: "FINAL PHASE: THE ENDING" };
const PHASE_TINT = { 1: null, 2: 0xd8a8ff, 3: 0xff8aa8 };

const label = (scene, x, y, text, size = 14, color = "#ffffff") =>
  scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: "bold", color, stroke: "#000", strokeThickness: 4, align: "center" }).setOrigin(0.5).setDepth(80);
const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const allyKey = (scene, a) => (scene.textures.exists(`pet-${a.id}`) ? `pet-${a.id}` : emojiDisc(scene, a.look[0], a.look[1]));
const color = (hex) => Phaser.Display.Color.HexStringToColor(hex).color;

export class RiftFlockScene extends RiftGame {
  constructor() { super("RiftFlockScene"); }
  // (keyboard, on a computer: arrows fly, space fires; see Keys.js)
  keyMode() { return "drag"; }
  keyDrag() { return { x: this.tx, y: this.ty + 40 }; }
  backdropOpts() { return { groundY: H - 110 }; }

  build() {
    this.heatherKey = outfitKey(this, GUARDIAN, titleHeatherKey(this)); // (the Ascended Multiverse Guardian)
    actionMusic(true);
    this.events.once("shutdown", () => actionMusic(false));
    const d = this.def;
    this.hpMax = Math.round((d.hp ?? 300) * this.level); this.hp = this.hpMax;
    this.hpBar = this.progressBar(140, 0xc88aff);
    this.hpBar(1);
    this.bossLabel = label(this, W / 2, 162, "The Entity · Phase 1 of 3", 13, "#e0c8ff");
    this.boss = fit(this.add.image(W / 2, BOSS_Y, charKey(this, "entity")), 150).setDepth(20);
    this.bossScale = this.boss.scale;
    this.events.on("tl-art", () => { if (this.boss.active) { fit(this.boss.setTexture(charKey(this, "entity")), 150); this.bossScale = this.boss.scale; this.boss.setScale(this.bossScale * this.growth()); } });
    this.lastPhase = 1; this.shieldT = 0;
    // Heather
    this.armor = ARMOR; this.life = HEARTS;
    this.px = W / 2; this.py = 620; this.tx = this.px; this.ty = this.py;
    this.player = fit(this.add.image(this.px, this.py, this.heatherKey), 70).setDepth(30);
    this.nameTag = label(this, this.px, this.py - 52, "Heather", 13, "#ffe680");
    this.armorText = label(this, W / 2, H - 92, "", 15, "#ffe680");
    this.invuln = 0;
    this.firing = false; this.fireT = 0;
    // the friends: five on the field, everyone else waiting their turn
    this.queue = shuffle(ALLIES);
    this.friends = [];
    for (let k = 0; k < ON_FIELD; k++) this.callFriend(k, false);
    this.rotateT = ROTATE_EVERY; this.rotateNext = 0;
    this.nextText = label(this, W / 2, H - 62, "", 12, "#d8c8ff");
    this.bolts = []; this.orbs = []; this.strikes = []; this.beams = []; this.echoes = [];
    this.echoT = 9;
    this.dim = this.add.rectangle(W / 2, H / 2, W, H, 0x05030c, 0).setDepth(26); // (the dark the echoes bring)
    this.lightG = this.add.graphics().setDepth(33);
    this.fx = this.add.graphics().setDepth(15);
    this.attackT = 1.6;
    this.refreshHud();
    this.input.on("pointerdown", (p) => {
      if (!this.running || this.ended || p.y < 120) return;
      this.aim(p); this.firing = true;
    });
    this.input.on("pointermove", (p) => { if (p.isDown && this.firing) this.aim(p); });
    this.input.on("pointerup", () => { this.firing = false; });
    this.bindKey("SPACE", () => { this.firing = true; }, () => { this.firing = false; });
  }

  aim(p) { this.tx = clamp(p.x, 24, W - 24); this.ty = clamp(p.y - 40, TOP, BOTTOM); }
  growth() { return 1 + (this.phase() - 1) * 0.18; }

  refreshHud() {
    this.armorText.setText(`🛡 ${"▮".repeat(Math.max(0, this.armor))}${"▯".repeat(ARMOR - Math.max(0, this.armor))}   ${"❤️".repeat(this.life)}${"🖤".repeat(HEARTS - this.life)}`);
    this.nextText.setText(this.queue.length ? `Next to step in: ${this.queue[0].name}` : "");
  }

  // ---------- the friends ----------

  /** The next friend in line steps through a portal into slot k. */
  callFriend(k, fanfare = true) {
    const a = this.queue.shift();
    if (!a) return;
    const [ox, oy] = FORMATION[k];
    const x = clamp(this.px + ox, 24, W - 24), y = clamp(this.py + oy, TOP, BOTTOM + 60);
    const img = fit(this.add.image(x, y, allyKey(this, a)), FRIEND_SIZE).setDepth(29);
    this.friends[k] = { ally: a, img, x, y, fireT: Math.random() * 0.4, slot: k };
    if (fanfare) {
      const r = this.add.image(x, y, riftKey(this)).setDepth(28).setScale(0.01).setTint(color(a.look[1]));
      this.tweens.add({ targets: r, scale: 80 / r.width, angle: 180, duration: 260, yoyo: true, onComplete: () => r.destroy() });
      const s = img.scale; img.setScale(0.01); this.tweens.add({ targets: img, scale: s, duration: 300, ease: "Back.easeOut" });
      this.banner(`${a.name} steps in!`, { size: 16, y: 450, ms: 600, color: a.look[1] });
      zap();
    }
  }

  /** One friend steps back out (to the end of the line), and the next one steps in. */
  rotate() {
    const k = this.rotateNext;
    this.rotateNext = (k + 1) % ON_FIELD;
    const f = this.friends[k];
    if (!f || !this.queue.length) return;
    this.queue.push(f.ally);
    this.tweens.add({ targets: f.img, scale: 0.01, alpha: 0, angle: 200, duration: 260, onComplete: () => f.img.destroy() });
    this.callFriend(k);
    this.refreshHud();
  }

  // ---------- the battle ----------

  start() {
    this.banner("BIRDS, FLOCKSEMBLE!", { size: 34, y: 380, ms: 1100, color: "#ffe680" });
    this.cameras.main.shake(500, 0.012);
    boom();
  }

  phase() { return this.hp <= this.hpMax / 3 ? 3 : this.hp <= (this.hpMax * 2) / 3 ? 2 : 1; }

  tick(dt, time) {
    // Heather
    this.px += (this.tx - this.px) * Math.min(1, dt * 14);
    this.py += (this.ty - this.py) * Math.min(1, dt * 14);
    this.player.setPosition(this.px, this.py).setAlpha(time < this.invuln ? (Math.floor(time / 80) % 2 ? 0.35 : 1) : 1);
    this.nameTag.setPosition(this.px, this.py - 50);
    // the Entity drifts (wider and faster each phase)
    const ph = this.phase();
    const bx = W / 2 + Math.sin(this.clock * (0.6 + ph * 0.15)) * (80 + ph * 15), by = BOSS_Y + Math.sin(this.clock * 1.6) * 10;
    this.bx = bx; this.by = by;
    this.boss.setPosition(bx, by).setAngle(this.shieldT > 0 ? Math.sin(this.clock * 30) * 6 : 0);
    this.shieldT = Math.max(0, this.shieldT - dt);
    // Heather fires while you hold
    this.fireT -= dt;
    if (this.firing && this.fireT <= 0) { this.fireT = 0.2; this.shoot(this.px, this.py - 30, 7, 0xffe680); }
    // the friends follow her in formation and fire on their own
    for (const f of this.friends) {
      if (!f) continue;
      const [ox, oy] = FORMATION[f.slot];
      f.x += (clamp(this.px + ox, 24, W - 24) - f.x) * Math.min(1, dt * 5);
      f.y += (clamp(this.py + oy, TOP, BOTTOM + 70) - f.y) * Math.min(1, dt * 5);
      f.img.setPosition(f.x, f.y + Math.sin(this.clock * 4 + f.slot) * 4);
      f.fireT -= dt;
      if (f.fireT <= 0) { f.fireT = 0.5; this.shoot(f.x, f.y - 24, 6, color(f.ally.look[1])); }
    }
    this.rotateT -= dt;
    if (this.rotateT <= 0) { this.rotateT = ROTATE_EVERY; this.rotate(); }
    this.echoTick(dt, time);
    this.mend(dt);
    // bolts
    for (const b of this.bolts) {
      b.y -= 720 * dt;
      if (Math.abs(b.x - bx) < 62 * this.growth() && Math.abs(b.y - by) < 60 * this.growth()) { b.hit = true; this.damage(1); }
    }
    this.bolts = this.bolts.filter((b) => { if (b.hit || b.y < 120) { b.destroy(); return false; } return true; });
    // the Entity attacks
    this.attackT -= dt;
    if (this.attackT <= 0 && this.shieldT <= 0) this.attack(bx, by);
    this.moveOrbs(dt, time);
    this.drawHazards(dt, time);
  }

  // ---------- void echoes ----------

  echoTick(dt, time) {
    if (!this.echoes.length && this.shieldT <= 0) {
      this.echoT -= dt;
      if (this.echoT <= 0) this.sendEchoes();
    }
    // Heather's spotlight, just above her (she steers it by moving)
    const sx = this.px, sy = this.py - SPOT_UP, g = this.lightG.clear();
    if (this.echoes.length) {
      g.fillStyle(0xfff2b0, 0.16).fillTriangle(this.px - 10, this.py - 30, sx - SPOT_R, sy, sx + SPOT_R, sy);
      g.fillStyle(0xfff8d8, 0.28).fillCircle(sx, sy, SPOT_R).lineStyle(2, 0xffffff, 0.6).strokeCircle(sx, sy, SPOT_R);
    }
    for (const e of this.echoes) {
      // they drift in toward Heather, swaying
      const dx = this.px - e.x, dy = this.py - e.y, d = Math.hypot(dx, dy) || 1;
      e.x += (dx / d) * e.speed * dt + Math.cos(this.clock * 2 + e.seed) * 40 * dt;
      e.y += (dy / d) * e.speed * dt;
      e.img.setPosition(e.x, e.y); e.eyes.setPosition(e.x, e.y - 6);
      // in the spotlight long enough, it burns away (out of it, it slowly recovers)
      if (Math.hypot(e.x - sx, e.y - sy) < SPOT_R) {
        e.burn += dt;
        e.img.setTint(0xfff2b0).setAlpha(0.9 - (e.burn / BURN) * 0.6);
        g.lineStyle(4, 0xffffff, 0.9).beginPath().arc(e.x, e.y, 34, -Math.PI / 2, -Math.PI / 2 + (e.burn / BURN) * Math.PI * 2).strokePath();
        if (e.burn >= BURN) this.shine(e);
      } else { e.burn = Math.max(0, e.burn - dt * 0.5); e.img.clearTint().setAlpha(0.9); }
      if (!e.gone && d < 34) { this.banish(e, false); this.hit(time); }
    }
    this.echoes = this.echoes.filter((e) => !e.gone);
    // the screen dims while any echo is out
    const want = this.echoes.length ? 0.72 : 0;
    this.dim.setAlpha(this.dim.alpha + (want - this.dim.alpha) * Math.min(1, dt * 3));
  }

  sendEchoes() {
    const ph = this.phase(), n = 2 + ph;
    this.echoT = 12 - ph * 2;
    this.banner("Void echoes! Hold your spotlight on them!", { size: 17, y: 440, ms: 1100, color: "#d8c8ff" });
    warn();
    for (let k = 0; k < n; k++) {
      const x = 30 + ((k + Math.random() * 0.6) / n) * (W - 60), y = 290 + Math.random() * 70;
      const img = fit(this.add.image(x, y, emojiTex(this, "Shadow Echo", 96)), 58).setDepth(31).setAlpha(0);
      this.tweens.add({ targets: img, alpha: 0.9, duration: 400 });
      const eyes = this.add.container(x, y - 6, [this.add.circle(0, 6, 30, 0x9a6aff, 0.12).setStrokeStyle(2, 0xc88aff, 0.7), this.add.circle(-8, 0, 3.5, 0xff3a4a), this.add.circle(8, 0, 3.5, 0xff3a4a)]).setDepth(32);
      this.echoes.push({ x, y, img, eyes, speed: (52 + Math.random() * 22) * Math.sqrt(this.level), seed: Math.random() * 6, burn: 0 });
    }
  }

  /** The spotlight has burned an echo away. */
  shine(e) {
    if (e.gone) return;
    const flash = this.add.circle(e.x, e.y, 40, 0xfff8d8, 0.8).setDepth(33);
    this.tweens.add({ targets: flash, scale: 1.8, alpha: 0, duration: 300, onComplete: () => flash.destroy() });
    chime();
    this.banish(e, true);
    if (!this.echoes.some((q) => !q.gone)) this.banner("The light's back!", { size: 16, y: 440, ms: 500, color: "#fff2b0" });
  }

  banish(e, lit) {
    e.gone = true; e.eyes.destroy();
    this.tweens.add({ targets: e.img, alpha: 0, scale: e.img.scale * (lit ? 1.6 : 0.5), duration: 250, onComplete: () => e.img.destroy() });
  }

  shoot(x, y, r, c) { this.bolts.push(this.add.circle(x, y, r, c).setStrokeStyle(2, 0xffffff, 0.8).setDepth(25)); }

  damage(n) {
    if (this.ended || this.shieldT > 0) return; // (changing phase: nothing gets through)
    this.hp = Math.max(0, this.hp - n);
    this.hpBar(this.hp / this.hpMax);
    this.boss.setTintFill(0xffffff);
    this.time.delayedCall(50, () => { if (this.boss.active) { const t = PHASE_TINT[this.phase()]; if (t) this.boss.setTint(t); else this.boss.clearTint(); } });
    if (this.hp <= 0) return this.defeat();
    const ph = this.phase();
    if (ph !== this.lastPhase) this.newPhase(ph);
  }

  /** The Entity changes: a moment where he can't be hurt, then harder attacks. */
  newPhase(ph) {
    this.lastPhase = ph;
    this.shieldT = 2.6;
    this.attackT = 2.8;
    this.clearAttacks();
    this.bossLabel.setText(`The Entity · Phase ${ph} of 3`);
    this.banner(PHASE_NAMES[ph], { size: 24, y: 380, ms: 1600, color: ph === 3 ? "#ff8aa8" : "#e0c8ff" });
    this.cameras.main.shake(700, 0.014); this.cameras.main.flash(300, 80, 0, 120);
    boom(); warn();
    this.tweens.add({ targets: this.boss, scale: this.bossScale * this.growth(), duration: 900, ease: "Back.easeOut" });
    this.boss.setTint(PHASE_TINT[ph]);
    this.time.delayedCall(1700, () => !this.ended && this.banner(ph === 3 ? "Everyone, together! NOW!" : "Hold the line!", { size: 18, y: 430, ms: 800, color: "#ffe680" }));
  }

  defeat() {
    this.clearAttacks();
    for (const b of this.bolts) b.destroy();
    this.bolts = [];
    this.cameras.main.flash(600, 255, 255, 255);
    boom();
    this.tweens.add({ targets: this.boss, scale: this.bossScale * 2, alpha: 0, angle: 30, duration: 1200, ease: "Quad.easeIn" });
    this.win("The Entity is defeated!");
  }

  attack(bx, by) {
    const ph = this.phase(), lv = Math.sqrt(this.level);
    this.attackT = (2.0 - ph * 0.38) / lv;
    const moves = ["fan", "strike", ...(ph >= 2 ? ["spiral", "beam"] : []), ...(ph >= 3 ? ["homing", "wall"] : [])];
    const move = moves[Math.floor(Math.random() * moves.length)];
    if (move === "fan") {
      // a fan of dark orbs at Heather
      const n = 2 + ph, base = Math.atan2(this.py - by, this.px - bx);
      for (let k = 0; k < n; k++) { const a = base + (k - (n - 1) / 2) * 0.32; this.orb(bx, by + 40, Math.cos(a) * 220 * lv, Math.sin(a) * 220 * lv); }
      zap();
    } else if (move === "strike") {
      // dark lightning: a warning stripe, then the strike
      for (let k = 0; k < ph; k++) this.strikes.push({ x: k === 0 ? clamp(this.px + (Math.random() - 0.5) * 80, 30, W - 30) : 30 + Math.random() * (W - 60), t: -k * 0.25, warn: 0.8 / lv, hit: false });
      warn();
    } else if (move === "spiral") {
      // a turning ring of orbs (with gaps to slip through)
      const turn = Math.random() * Math.PI;
      for (let w = 0; w < 2; w++) this.time.delayedCall(w * 450, () => {
        if (this.ended || this.shieldT > 0) return;
        for (let k = 0; k < 14; k++) { if (k % 5 === 0) continue; const a = turn + w * 0.22 + (k / 14) * Math.PI * 2; this.orb(this.bx, this.by, Math.cos(a) * 170 * lv, Math.sin(a) * 170 * lv); }
        zap();
      });
      this.attackT += 0.6;
    } else if (move === "beam") {
      // a beam right across Heather's row
      this.beams.push({ y: clamp(this.py, TOP, BOTTOM), t: 0, warn: 0.9 / lv, fire: 0.45, hit: false });
      warn();
    } else if (move === "homing") {
      // orbs that chase her for a while
      for (let k = 0; k < 3; k++) this.time.delayedCall(k * 250, () => !this.ended && this.shieldT <= 0 && this.orb(this.bx + (k - 1) * 40, this.by + 40, (k - 1) * 80, 160 * lv, 2.4));
      zap();
    } else {
      // a wall of orbs from the top, one gap to fly through
      const gap = 1 + Math.floor(Math.random() * 6);
      for (let k = 0; k < 9; k++) if (k !== gap && k !== gap + 1) this.orb(20 + k * ((W - 40) / 8), 300, 0, 190 * lv);
      warn();
      this.attackT += 0.4;
    }
  }

  orb(x, y, vx, vy, home = 0) {
    const o = this.add.circle(x, y, 13, 0x2a0a3a).setStrokeStyle(3, this.phase() === 3 ? 0xff8aa8 : 0xc88aff).setDepth(22);
    Object.assign(o, { vx, vy, home });
    this.orbs.push(o);
  }

  moveOrbs(dt, time) {
    for (const o of this.orbs) {
      if (o.home > 0) {
        o.home -= dt;
        const sp = Math.hypot(o.vx, o.vy), cur = Math.atan2(o.vy, o.vx), want = Math.atan2(this.py - o.y, this.px - o.x);
        const na = cur + clamp(Phaser.Math.Angle.Wrap(want - cur), -2.2 * dt, 2.2 * dt);
        o.vx = Math.cos(na) * sp; o.vy = Math.sin(na) * sp;
      }
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (Math.hypot(o.x - this.px, o.y - this.py) < 30) { o.gone = true; this.hit(time); }
      if (o.y > H || o.y < 100 || o.x < -20 || o.x > W + 20) o.gone = true;
    }
    this.orbs = this.orbs.filter((o) => { if (o.gone) { o.destroy(); return false; } return true; });
  }

  drawHazards(dt, time) {
    const g = this.fx.clear();
    for (const s of this.strikes) {
      s.t += dt;
      if (s.t < 0) continue;
      if (s.t < s.warn) { g.fillStyle(0xc88aff, 0.12 + 0.18 * (s.t / s.warn)).fillRect(s.x - 26, 300, 52, BOTTOM - 260); continue; }
      g.fillStyle(0xe8d0ff, 0.9).fillRect(s.x - 16, 300, 32, BOTTOM - 260).fillStyle(0x8a3aff, 0.6).fillRect(s.x - 26, 300, 52, BOTTOM - 260);
      if (!s.hit) { s.hit = true; boom(); if (Math.abs(this.px - s.x) < 34) this.hit(time); }
    }
    this.strikes = this.strikes.filter((s) => s.t < s.warn + 0.25);
    for (const b of this.beams) {
      b.t += dt;
      if (b.t < b.warn) { g.lineStyle(2, 0xff8aa8, Math.floor(b.t * 14) % 2 ? 0.8 : 0.3).lineBetween(0, b.y, W, b.y); continue; }
      g.fillStyle(0x8a3aff, 0.5).fillRect(0, b.y - 20, W, 40).fillStyle(0xffffff, 0.9).fillRect(0, b.y - 6, W, 12);
      if (!b.hit && Math.abs(this.py - b.y) < 28) { b.hit = true; this.hit(time); }
    }
    this.beams = this.beams.filter((b) => b.t < b.warn + b.fire);
  }

  /** Her armor slowly mends while she isn't being hit. */
  mend(dt) {
    this.sinceHit = (this.sinceHit ?? 99) + dt;
    if (this.armor >= ARMOR || this.sinceHit < MEND_AFTER) { this.mendT = 0; return; }
    this.mendT = (this.mendT ?? 0) + dt;
    if (this.mendT < MEND_EVERY) return;
    this.mendT = 0; this.armor += 1; this.refreshHud();
    this.banner("+1 🛡", { size: 16, y: this.py - 80, ms: 400, color: "#9cff7a" });
  }

  /** Heather is hit: her armor takes it. */
  hit(time) {
    if (this.ended || time < this.invuln) return;
    this.invuln = time + 1000;
    this.sinceHit = 0;
    this.cameras.main.shake(120, 0.007);
    if (this.armor > 0) {
      // the armor takes it first…
      this.armor -= 1; chime();
      this.banner(this.armor === 0 ? "The armor broke! Careful!" : this.armor <= 3 ? "The armor's cracking!" : "The armor holds!", { size: 16, y: this.py - 80, ms: this.armor === 0 ? 900 : 400, color: this.armor <= 3 ? "#ff9a8a" : "#ffe680" });
    } else {
      // …then Heather herself
      this.life -= 1; warn(); this.cameras.main.flash(120, 255, 60, 60);
      this.banner(this.life > 0 ? "Ouch! Heather's hurt!" : "", { size: 16, y: this.py - 80, ms: 500, color: "#ff8a8a" });
    }
    this.refreshHud();
    if (this.life <= 0) { this.clearAttacks(); this.lose("Heather's out of hearts… Try again!"); }
  }

  clearAttacks() {
    for (const e of this.echoes ?? []) if (!e.gone) this.banish(e, true);
    this.echoes = [];
    for (const o of this.orbs) o.destroy();
    this.orbs = []; this.strikes = []; this.beams = [];
    this.fx.clear();
  }
}
