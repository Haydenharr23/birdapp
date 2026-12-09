// Level 5's room, the top of the tower: Dragonspresso herself. She breathes
// lines of fire down the nest (columns and slanted sweeps, never straight
// across; a warning glow, then the blaze), faster and two at a time as you
// climb: drag to dodge them and work your way up to her. Reach her and strike:
// press the arrows she shows, 10 right in a row, each before its bar runs out
// (quicker as you go). A wrong or late arrow and she throws you back
// down to start the strikes again. Each burn costs a heart (and counts toward Lit Dragonspresso).

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { FONT } from "../src/game/ui/Common.js";
import { boom, tock, warn, whoosh, zap } from "../src/game/ui/Sfx.js";
import CastleBase, { ARROWS, DIRS, addChar } from "./CastleBase.js";
import { drawRoom } from "./CastleScenery.js";
import { partyFor } from "./PackData.js";
import { grantCastle, recordFireHit } from "./Castle.js";

export const STRIKES_TO_WIN = 10;
const TOP = 132, BOTTOM = 800;
const REACH_Y = 330; // get above this to fight her
const HERO = 54;
const HERO_SPEED = 240; // (slower than before: reaching her is the hard part)
/** Seconds for the n-th strike's arrow (0-based): 1.5 s, down to 0.9 s. */
export const strikeTime = (n) => Math.max(0.9, 1.5 - n * 0.07);

export default class CastleDragonScene extends CastleBase {
  constructor() { super("CastleDragonScene"); }

  create() {
    // bewitched: the witch fight's middle (CastleWitchScene at half health): the same fight against Bewitched Dragonspresso,
    // with the witch flying above, shooting; slay her → her skin, and back to finish the witch
    this.bewitched = !!this.startData?.bewitched;
    const name = this.bewitched ? "Bewitched Dragonspresso" : "Dragonspresso";
    this.frame(name, { bg: this.bewitched ? 0x142a14 : 0x2a1410, sub: this.bewitched ? "Dodge her fire and the witch's bolts · reach her · strike each arrow in time" : "Drag to dodge her fire and reach her · then strike each arrow before its bar runs out" });
    drawRoom(this, 5, TOP, BOTTOM);
    this.addHearts(this.bewitched ? 6 : 5); // (bewitched: the witch fight's hearts)
    if (this.bewitched && !this.diff.tower && this.startData.hearts > 0) this.setHearts(this.startData.hearts); // (carried over from the witch fight)
    this.dragon = addChar(this, this.bewitched ? "bewitched-dragonspresso" : "dragonspresso", W / 2, 230, 170).setDepth(20);
    this.bolts = [];
    if (this.bewitched) {
      this.witchFoe = { x: 60, y: TOP + 50, t: 0, fireT: 2 };
      this.witchImg = addChar(this, "evil-witch", this.witchFoe.x, this.witchFoe.y, 70).setDepth(21);
    }
    this.tweens.add({ targets: this.dragon, y: 220, duration: 1200, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.hero = { x: W / 2, y: BOTTOM - 60, tx: W / 2, ty: BOTTOM - 60, invuln: 0 };
    this.heroImg = addChar(this, partyFor(5).heather, this.hero.x, this.hero.y, HERO).setDepth(25);
    this.fires = [];
    this.phase = "approach";
    this.strikes = 0;
    this.progressText = this.add.text(W / 2, BOTTOM + 20, "", { fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: "#ffd0a0" }).setOrigin(0.5).setDepth(60);
    this.input.on("pointerdown", (p) => { if (p.y > TOP && this.phase === "approach") this.drag = { px: p.x, py: p.y, hx: this.hero.tx, hy: this.hero.ty }; });
    this.input.on("pointermove", (p) => {
      if (!this.drag || !p.isDown || this.phase !== "approach") return;
      this.hero.tx = Phaser.Math.Clamp(this.drag.hx + (p.x - this.drag.px) * 1.25, 30, W - 30);
      this.hero.ty = Phaser.Math.Clamp(this.drag.hy + (p.y - this.drag.py) * 1.25, REACH_Y - 40, BOTTOM - 30);
    });
    this.input.on("pointerup", () => { this.drag = null; });
    this.pad = this.addArrowPad(H - 74, (d) => this.strike(d));
    this.pad.setVisible(false);
    this.keyTimer = this.addKeyTimer(W / 2, 410);
    this.prompt = this.add.text(W / 2, 360, "", { fontFamily: FONT, fontSize: "72px", fontStyle: "bold", color: "#fff2a8", stroke: "#000", strokeThickness: 8 }).setOrigin(0.5).setDepth(80).setVisible(false);
    this.updateText();
    boom();
    this.banner(this.bewitched ? "Bewitched Dragonspresso riseth!" : "Dragonspresso awaketh!", { size: 32, ms: 1000, color: this.bewitched ? "#8aff8a" : "#ffb070" });
    this.fireT = 1.6;
    this.time.delayedCall(1000, () => { this.running = true; });
  }

  updateText() {
    this.progressText.setText(this.phase === "approach" ? `Reach ${this.bewitched ? "Bewitched Dragonspresso" : "Dragonspresso"}!` : `Strikes: ${this.strikes} / ${this.diff.strikes ?? STRIKES_TO_WIN} in a row`);
  }

  update(_, ms) {
    if (!this.running || this.ended || this.paused) return;
    const dt = Math.min(ms / 1000, 0.05);
    const h = this.hero;
    if (this.phase === "approach") {
      const dx = h.tx - h.x, dy = h.ty - h.y, d = Math.hypot(dx, dy);
      if (d > 1) { const s = Math.min(HERO_SPEED * dt, d); h.x += (dx / d) * s; h.y += (dy / d) * s; }
      if (h.y < REACH_Y) this.startStrikes();
      this.fireT -= dt;
      if (this.fireT <= 0) {
        // the closer thou art, the fiercer she burneth: quicker, and two lines at once near the top
        const near = 1 - Phaser.Math.Clamp((h.y - REACH_Y) / (BOTTOM - REACH_Y), 0, 1);
        this.breathe();
        if (near > 0.45 && Math.random() < 0.55) this.time.delayedCall(160, () => this.phase === "approach" && this.breathe(true));
        this.fireT = ((0.95 - near * 0.35) + Math.random() * 0.45) * this.diff.fire;
      }
    }
    if (this.phase === "strike" && this.keyTimer.tick()) this.strike(null); // (too slow: same as a wrong arrow)
    if (h.invuln > 0) { h.invuln -= dt; this.heroImg.setAlpha(Math.floor(h.invuln * 12) % 2 ? 0.35 : 1); } else this.heroImg.setAlpha(1);
    this.heroImg.setPosition(h.x, h.y);
    // fire: warning, then blazing
    for (const f of this.fires) {
      f.t += dt;
      if (f.state === "warn" && f.t >= f.warn) { f.state = "burn"; f.t = 0; this.blaze(f); }
      else if (f.state === "burn") {
        if (this.phase === "approach" && h.invuln <= 0 && this.inFire(f, h.x, h.y)) this.burned();
        if (f.t >= 0.55) { f.state = "done"; f.parts.forEach((p) => this.tweens.add({ targets: p, alpha: 0, duration: 200, onComplete: () => p.destroy() })); }
      }
    }
    this.fires = this.fires.filter((f) => f.state !== "done");
    if (this.bewitched) this.witchAttack(dt);
  }

  /** Bewitched: the witch flies along the top and shoots at Heather the whole time. */
  witchAttack(dt) {
    const w = this.witchFoe, h = this.hero;
    w.t += dt;
    w.x = W / 2 + Math.sin(w.t * 0.7) * (W / 2 - 50);
    w.y = TOP + 50 + Math.sin(w.t * 1.6) * 18;
    this.witchImg.setPosition(w.x, w.y);
    w.fireT -= dt;
    if (w.fireT <= 0) {
      w.fireT = (this.phase === "strike" ? 2.2 : 1.6) * this.diff.fire;
      const a = Phaser.Math.Angle.Between(w.x, w.y, h.x, h.y);
      const obj = this.add.circle(w.x, w.y, 9, 0x9a3aff).setStrokeStyle(3, 0xe8c8ff).setDepth(22);
      this.bolts.push({ x: w.x, y: w.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, obj });
    }
    for (const b of this.bolts) {
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.obj.setPosition(b.x, b.y);
      if (h.invuln <= 0 && Math.hypot(b.x - h.x, b.y - h.y) < HERO * 0.42) { b.gone = true; this.zapped(); }
      if (b.x < -30 || b.x > W + 30 || b.y < TOP - 30 || b.y > BOTTOM + 30) b.gone = true;
      if (b.gone) b.obj.destroy();
    }
    this.bolts = this.bolts.filter((b) => !b.gone);
  }

  /** Bewitched: hit by one of the witch's bolts. */
  zapped() {
    if (this.ended) return;
    this.hero.invuln = 1.1;
    zap();
    if (this.loseHeart(this.diff.hit)) {
      this.running = false;
      this.pad.setVisible(false);
      this.defeat("The witch's magic hath bested thee… Try again, brave knight!");
    }
  }

  /** A new line of fire: a column down the nest, or a slanted sweep from her mouth (no rows straight across). second: the other kind, beside the first. */
  breathe(second = false) {
    const h = this.hero;
    const f = { t: 0, state: "warn", warn: 0.72, parts: [] };
    const col = second ? this.lastKind !== "col" : Math.random() < 0.6;
    if (col) { f.kind = "col"; f.x = Phaser.Math.Clamp(h.x + Phaser.Math.Between(-30, 30) + (second ? Phaser.Math.Between(-90, 90) : 0), 30, W - 30); f.w = 66; }
    else { f.kind = "slant"; f.a = Phaser.Math.Angle.Between(W / 2, 260, h.x + (second ? Phaser.Math.Between(-60, 60) : 0), h.y); f.w = 60; }
    this.lastKind = f.kind;
    const g = this.add.graphics().setDepth(15);
    g.fillStyle(0xff3a1a, 0.22).lineStyle(2, 0xff6a3a, 0.8);
    this.shape(g, f, true);
    this.tweens.add({ targets: g, alpha: 0.5, duration: 140, yoyo: true, repeat: 2 });
    f.parts.push(g);
    this.fires.push(f);
    tock(true);
  }

  shape(g, f) {
    if (f.kind === "col") { g.fillRect(f.x - f.w / 2, REACH_Y - 60, f.w, BOTTOM - REACH_Y + 60); g.strokeRect(f.x - f.w / 2, REACH_Y - 60, f.w, BOTTOM - REACH_Y + 60); }
    else {
      const len = 900, c = Math.cos(f.a), s = Math.sin(f.a), nx = -s * f.w / 2, ny = c * f.w / 2;
      const x1 = W / 2, y1 = 260, x2 = x1 + c * len, y2 = y1 + s * len;
      g.fillPoints([{ x: x1 + nx, y: y1 + ny }, { x: x2 + nx, y: y2 + ny }, { x: x2 - nx, y: y2 - ny }, { x: x1 - nx, y: y1 - ny }], true);
    }
  }

  blaze(f) {
    whoosh();
    const g = this.add.graphics().setDepth(16);
    g.fillStyle(0xff7a1a, 0.85);
    this.shape(g, f);
    const core = this.add.graphics().setDepth(17);
    core.fillStyle(0xfff0a0, 0.8);
    this.shape(core, { ...f, w: f.w * 0.4 });
    this.tweens.add({ targets: this.dragon, scale: this.dragon.scale * 1.08, duration: 120, yoyo: true });
    f.parts.forEach((p) => p.destroy());
    f.parts = [g, core];
  }

  inFire(f, x, y) {
    const r = HERO * 0.3;
    if (f.kind === "col") return Math.abs(x - f.x) < f.w / 2 + r && y > REACH_Y - 60;
    const c = Math.cos(f.a), s = Math.sin(f.a);
    const px = x - W / 2, py = y - 260;
    const along = px * c + py * s, across = Math.abs(-px * s + py * c);
    return along > 0 && across < f.w / 2 + r;
  }

  burned() {
    const h = this.hero;
    h.invuln = 1.2;
    zap();
    recordFireHit();
    const flame = this.add.text(h.x, h.y - 30, "🔥", { fontSize: "34px" }).setOrigin(0.5).setDepth(30);
    this.tweens.add({ targets: flame, y: h.y - 80, alpha: 0, duration: 600, onComplete: () => flame.destroy() });
    // knocked back down a bit
    h.ty = Math.min(BOTTOM - 30, h.y + 170); h.y = Math.min(BOTTOM - 30, h.y + 80);
    if (this.loseHeart(this.diff.hit)) { // (her fire: half a heart; a whole one from Cockatiel)
      this.running = false;
      this.defeat("Thou art toast… and not the good kind. Try again, brave knight!");
    }
  }

  startStrikes() {
    this.phase = "strike";
    this.strikes = 0;
    this.fires.forEach((f) => f.parts.forEach((p) => p.destroy()));
    this.fires = [];
    this.pad.setVisible(true);
    this.banner("Strike!", { size: 40, y: 450, ms: 600, color: "#fff2a8" });
    this.updateText();
    this.time.delayedCall(500, () => this.nextPrompt());
  }

  nextPrompt() {
    if (this.ended || this.phase !== "strike") return;
    this.want = Phaser.Utils.Array.GetRandom(DIRS);
    this.prompt.setText(ARROWS[this.want]).setVisible(true).setScale(0.3);
    this.tweens.add({ targets: this.prompt, scale: 1, duration: 160, ease: "Back.easeOut" });
    this.promptAt = this.time.now;
    this.keyTimer.start(strikeTime(this.strikes) * this.diff.keyTime);
  }

  strike(dir) {
    if (this.phase !== "strike" || this.ended || !this.want) return;
    this.keyTimer.stop();
    if (dir === this.want) {
      this.want = null;
      this.strikes += 1;
      this.updateText();
      tock();
      const slash = this.add.text(this.dragon.x + Phaser.Math.Between(-40, 40), this.dragon.y + Phaser.Math.Between(-30, 30), "⚔️", { fontSize: "48px" }).setOrigin(0.5).setDepth(40);
      this.tweens.add({ targets: slash, scale: 1.6, alpha: 0, angle: 90, duration: 300, onComplete: () => slash.destroy() });
      this.dragon.setTintFill(0xffffff);
      this.time.delayedCall(80, () => this.dragon.clearTint());
      this.prompt.setVisible(false);
      if (this.strikes >= (this.diff.strikes ?? STRIKES_TO_WIN)) return this.slain();
      this.time.delayedCall(220, () => this.nextPrompt());
    } else {
      warn(); boom();
      this.want = null;
      this.prompt.setVisible(false);
      this.banner(dir ? "She knocketh thee back!" : "Too slow! She knocketh thee back!", { size: 26, y: 450, ms: 700, color: "#ff8a6a" });
      this.cameras.main.shake(300, 0.012);
      this.pad.setVisible(false);
      this.phase = "approach";
      const h = this.hero;
      h.ty = BOTTOM - 60;
      h.y = Math.max(h.y, REACH_Y + 90); // (out of reach at once: no striking again until she's climbed back up)
      this.tweens.add({ targets: h, y: BOTTOM - 60, duration: 500, ease: "Cubic.easeOut" });
      h.invuln = 1;
      this.updateText();
    }
  }

  slain() {
    this.running = false;
    this.pad.setVisible(false);
    boom();
    this.tweens.killTweensOf(this.dragon);
    this.tweens.add({ targets: this.dragon, y: this.dragon.y + 60, angle: 25, alpha: 0.4, duration: 1200, ease: "Cubic.easeIn" });
    this.cameras.main.shake(800, 0.015);
    if (this.bewitched) return this.bewitchedSlain();
    this.victory("Dragonspresso is slain!", { room: true });
  }

  /** Bewitched Dragonspresso slain: her skin, then back to the witch (at half health, furious) with the hearts that are left. */
  bewitchedSlain() {
    if (this.ended) return;
    this.ended = true;
    this.bolts.forEach((b) => b.obj.destroy());
    this.bolts = [];
    this.banner("Bewitched Dragonspresso is slain!", { color: "#8aff8a", size: 32, ms: 1300 });
    this.time.delayedCall(700, () => grantCastle(["bewitched-dragonspresso"]));
    const back = this.startData.back ?? { run: this.run, level: 5 };
    this.time.delayedCall(1900, () => this.scene.start("CastleWitchScene", { ...back, run: this.run, resume: { stage: "final" }, hearts: this.heartsLeft }));
  }
}
