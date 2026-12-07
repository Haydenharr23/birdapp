// JokerFly (Butterfly's secret): seed pinball. Butterfly rides a perch along the
// bottom of the board. Drag back from the seed to aim, let go to shoot it up into
// the board; while it's in play, slide your finger to move the perch and bounce
// the seed back up (where it lands on the perch sets the angle). Every dish it
// hits scores, and each hit with the same seed raises a multiplier (up to x5).
// The golden jackpot (2,500) sits inside a ring of four HOT pepper dishes with
// wide gaps: hit a HOT one and you lose a heart and the seed. 10,000 points wins.
// 3 hearts, 5 seeds; a seed is only lost when it falls past the perch. A seed
// that stalls on a peg or dish gets a little hop instead of being lost.

import Phaser from "phaser";
import { GAME_WIDTH } from "../../config.js";
import { FONT } from "../../ui/Common.js";
import { miniBirdKey } from "../../ui/SecretGames.js";
import { feedbackWrong } from "../../ui/Feedback.js";
import { pop, tick, chime, flap } from "../../ui/Sfx.js";
import SecretScene from "./SecretScene.js";

export const PINBALL_TARGET = 10000;
export const SEEDS = 5;
export const MAX_MULT = 5;
const FIELD = { left: 14, right: GAME_WIDTH - 14, top: 150, bottom: 830 };
const PERCH = { y: 784, w: 124, h: 12 };
const BALL_R = 9;
const GRAVITY = 520;
const SHOT = 960;     // launch speed
const BOUNCE = 900;   // speed off the perch
const MAX_SPEED = 1150;

/** Multiplier after `hits` dish hits with one seed: x2 at 3 hits, x3 at 6, ... up to x5. */
export const multFor = (hits) => Math.min(MAX_MULT, 1 + Math.floor(hits / 3));

// dishes: points, where, radius (red = takes a heart)
const JACKPOT = { x: GAME_WIDTH / 2, y: 270 };
export const DISHES = [
  { pts: 2500, x: JACKPOT.x, y: JACKPOT.y, r: 22, color: 0xf2c84a, label: "2500" },
  ...[0, 1, 2, 3].map((k) => { const a = Math.PI / 4 + (k / 4) * Math.PI * 2; return { red: true, x: JACKPOT.x + Math.cos(a) * 68, y: JACKPOT.y + Math.sin(a) * 68, r: 13, color: 0xd8281a, label: "HOT" }; }),
  { pts: 500, x: 64, y: 220, r: 26, color: 0xa64ad8, label: "500" },
  { pts: 500, x: GAME_WIDTH - 64, y: 220, r: 26, color: 0xa64ad8, label: "500" },
  { pts: 250, x: 96, y: 400, r: 27, color: 0x3a8ae8, label: "250" },
  { pts: 250, x: GAME_WIDTH - 96, y: 400, r: 27, color: 0x3a8ae8, label: "250" },
  { pts: 250, x: GAME_WIDTH / 2, y: 450, r: 27, color: 0x3a8ae8, label: "250" },
  { pts: 100, x: 56, y: 560, r: 26, color: 0x4ab85a, label: "100" },
  { pts: 100, x: GAME_WIDTH - 56, y: 560, r: 26, color: 0x4ab85a, label: "100" },
  { pts: 100, x: 150, y: 610, r: 26, color: 0x4ab85a, label: "100" },
  { pts: 100, x: GAME_WIDTH - 150, y: 610, r: 26, color: 0x4ab85a, label: "100" },
];
const PEGS = [];
for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
  const x = 50 + c * 58 + (r % 2) * 29, y = 340 + r * 80;
  if (x > FIELD.right - 24 || DISHES.some((d) => Math.hypot(d.x - x, d.y - y) < d.r + 28)) continue;
  PEGS.push({ x, y, r: 6 });
}

export default class PinballScene extends SecretScene {
  constructor() { super("PinballScene"); this.defaultSecret = "butterfly"; }

  create() {
    this.frame("JokerFly", { bg: 0x1e1a2e, sub: "Aim and shoot, then slide to bounce the seed back up" });
    this.addHearts(3);
    const g = this.add.graphics();
    g.fillStyle(0x2e2840, 1).fillRoundedRect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top, 18);
    g.lineStyle(4, 0xf2d16b, 1).strokeRoundedRect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top, 18);
    this.scoreText = this.add.text(20, 136, "", { fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: "#f2d16b" }).setOrigin(0, 1).setDepth(50);
    this.seedText = this.add.text(GAME_WIDTH - 20, 136, "", { fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: "#f3ead8" }).setOrigin(1, 1).setDepth(50);
    this.multText = this.add.text(GAME_WIDTH / 2, FIELD.top + 18, "", { fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#ffe9a8", stroke: "#000", strokeThickness: 4 }).setOrigin(0.5).setDepth(50);
    // dishes and pegs
    this.dishes = DISHES.map((d) => {
      const c = this.add.circle(d.x, d.y, d.r, d.color).setStrokeStyle(4, 0x0d0b08);
      this.add.circle(d.x, d.y, d.r * 0.62, 0xffffff, 0.25);
      this.add.text(d.x, d.y, d.label, { fontFamily: FONT, fontSize: d.red ? "9px" : "12px", fontStyle: "bold", color: "#1d1a14" }).setOrigin(0.5);
      return { ...d, img: c, last: 0 };
    });
    PEGS.forEach((p) => this.add.circle(p.x, p.y, p.r, 0xf6ecd2).setStrokeStyle(2, 0x0d0b08));
    // Butterfly the jester rides the perch
    this.perchX = GAME_WIDTH / 2;
    this.perchTarget = this.perchX;
    this.perch = this.add.rectangle(this.perchX, PERCH.y, PERCH.w, PERCH.h, 0x8a5a32).setStrokeStyle(3, 0x0d0b08).setDepth(25);
    this.jester = this.add.image(this.perchX, PERCH.y + 26, miniBirdKey(this, { secret: "secret:butterfly-1", bird: "Butterfly", emoji: "🃏", tint: "#9ac8ff" })).setDepth(24);
    this.jester.setScale(Math.min(46 / this.jester.width, 46 / this.jester.height));
    this.tweens.add({ targets: this.jester, angle: { from: -8, to: 8 }, duration: 600, yoyo: true, repeat: -1 });
    this.aimLine = this.add.graphics().setDepth(20);
    this.score = 0;
    this.seeds = SEEDS;
    this.hits = 0;
    this.ball = null;
    this.ready = this.add.ellipse(this.perchX, PERCH.y - PERCH.h / 2 - BALL_R - 2, BALL_R * 2, BALL_R * 2.6, 0x3a3226).setStrokeStyle(2, 0xf6ecd2).setDepth(30);
    this.updateHud();
    this.input.on("pointerdown", (p) => {
      if (this.ended || this.paused) return;
      if (this.ball) this.perchTarget = p.x;
      else if (this.seeds > 0) this.aiming = { x: p.x, y: p.y };
    });
    this.input.on("pointermove", (p) => {
      if (this.aiming) this.drawAim(p);
      else if (this.ball && p.isDown) this.perchTarget = p.x;
    });
    this.input.on("pointerup", (p) => { if (this.aiming) this.shoot(p); });
  }

  updateHud() {
    this.scoreText.setText(`${this.score.toLocaleString()} / ${PINBALL_TARGET.toLocaleString()}`);
    this.seedText.setText(`🌻 ${this.seeds} seeds`);
    const m = multFor(this.hits);
    this.multText.setText(this.ball && m > 1 ? `x${m}` : "");
  }

  launchPoint() { return { x: this.perchX, y: PERCH.y - PERCH.h / 2 - BALL_R - 2 }; }

  /** The aim: pull down and away from where you want the seed to go (like a slingshot), or just point up at it. */
  aimAngle(p) {
    const from = this.launchPoint();
    const dx = p.x - this.aiming.x, dy = p.y - this.aiming.y;
    let a = Math.hypot(dx, dy) > 12 ? Math.atan2(-dy, -dx) : Math.atan2(p.y - from.y, p.x - from.x);
    // only upward, not too flat
    if (a > -0.35 && a < Math.PI / 2) a = -0.35;
    if (a >= Math.PI / 2 || a < -Math.PI + 0.35) a = -Math.PI + 0.35;
    return a;
  }

  drawAim(p) {
    const a = this.aimAngle(p), from = this.launchPoint();
    this.aimLine.clear().fillStyle(0xf2d16b, 0.8);
    for (let k = 1; k < 12; k++) this.aimLine.fillCircle(from.x + Math.cos(a) * k * 24, from.y + Math.sin(a) * k * 24, 3);
  }

  shoot(p) {
    const a = this.aimAngle(p), from = this.launchPoint();
    this.aiming = null;
    this.aimLine.clear();
    if (this.seeds <= 0 || this.ball) return;
    this.seeds -= 1;
    this.hits = 0;
    flap();
    this.ready.setVisible(false);
    this.ball = this.add.ellipse(from.x, from.y, BALL_R * 2, BALL_R * 2.6, 0x3a3226).setStrokeStyle(2, 0xf6ecd2).setDepth(30);
    this.ball.vx = Math.cos(a) * SHOT;
    this.ball.vy = Math.sin(a) * SHOT;
    this.ball.slow = 0; // seconds it has barely moved
    this.perchTarget = this.perchX;
    this.updateHud();
  }

  bounce(b, cx, cy, r, kick = 0) {
    const dx = b.x - cx, dy = b.y - cy;
    const d = Math.hypot(dx, dy);
    if (d >= r + BALL_R || d === 0) return false;
    const nx = dx / d, ny = dy / d;
    b.x = cx + nx * (r + BALL_R + 0.5);
    b.y = cy + ny * (r + BALL_R + 0.5);
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) { b.vx -= 1.8 * vn * nx; b.vy -= 1.8 * vn * ny; }
    b.vx += nx * kick; b.vy += ny * kick;
    return true;
  }

  /** The perch: a seed coming down onto it flies back up, angled by where it lands (centre = straight up). */
  hitPerch(b) {
    const top = PERCH.y - PERCH.h / 2;
    if (b.vy <= 0 || b.y + BALL_R < top || b.y - BALL_R > PERCH.y + PERCH.h / 2) return false;
    const off = (b.x - this.perchX) / (PERCH.w / 2 + BALL_R);
    if (Math.abs(off) > 1) return false;
    const a = -Math.PI / 2 + off * 1.05;
    b.y = top - BALL_R - 0.5;
    b.vx = Math.cos(a) * BOUNCE;
    b.vy = Math.sin(a) * BOUNCE;
    this.tweens.add({ targets: this.perch, scaleY: 1.5, duration: 60, yoyo: true });
    tick();
    return true;
  }

  movePerch(dtMs) {
    const half = PERCH.w / 2;
    const target = Phaser.Math.Clamp(this.perchTarget, FIELD.left + half, FIELD.right - half);
    this.perchX += (target - this.perchX) * Math.min(1, (dtMs / 1000) * 22);
    this.perch.x = this.perchX;
    this.jester.x = this.perchX;
    if (!this.ball) this.ready.x = this.perchX;
  }

  update(_, dtMs) {
    if (this.ended || this.paused) return;
    this.movePerch(dtMs);
    const b = this.ball;
    if (!b) return;
    // a few small steps per frame, so a fast seed never skips through a dish
    const steps = 4, dt = Math.min(dtMs, 40) / 1000 / steps;
    for (let s = 0; s < steps && this.ball; s++) {
      b.vy += GRAVITY * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < FIELD.left + BALL_R) { b.x = FIELD.left + BALL_R; b.vx = Math.abs(b.vx) * 0.9; }
      if (b.x > FIELD.right - BALL_R) { b.x = FIELD.right - BALL_R; b.vx = -Math.abs(b.vx) * 0.9; }
      if (b.y < FIELD.top + BALL_R) { b.y = FIELD.top + BALL_R; b.vy = Math.abs(b.vy) * 0.9; }
      this.hitPerch(b);
      for (const p of PEGS) if (this.bounce(b, p.x, p.y, p.r)) tick();
      for (const d of this.dishes) {
        if (!this.bounce(b, d.x, d.y, d.r, 70)) continue;
        if (d.red) return this.burnt(d);
        if (this.time.now - d.last < 250) continue;
        d.last = this.time.now;
        this.scoreDish(d);
        if (!this.ball) return;
      }
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > MAX_SPEED) { b.vx *= MAX_SPEED / speed; b.vy *= MAX_SPEED / speed; }
      // stalled on top of something: give it a hop instead of losing it
      b.slow = speed < 80 ? b.slow + dt : 0;
      if (b.slow > 0.5) { b.slow = 0; b.vy = -520; b.vx = (b.x < GAME_WIDTH / 2 ? 1 : -1) * 160; }
      if (b.y > FIELD.bottom + 20) return this.drain();
    }
    b.rotation = Math.atan2(b.vy, b.vx) + Math.PI / 2;
  }

  scoreDish(d) {
    const mult = multFor(this.hits);
    const pts = d.pts * mult;
    this.hits += 1;
    d.pts >= 2500 ? chime() : pop();
    this.score += pts;
    this.updateHud();
    this.tweens.add({ targets: d.img, scale: 1.25, duration: 70, yoyo: true });
    const label = mult > 1 ? `+${pts.toLocaleString()} (x${mult})` : `+${pts.toLocaleString()}`;
    const t = this.add.text(d.x, d.y - d.r - 6, label, { fontFamily: FONT, fontSize: d.pts >= 2500 ? "22px" : "15px", fontStyle: "bold", color: "#fff", stroke: "#000", strokeThickness: 4 }).setOrigin(0.5).setDepth(40);
    this.tweens.add({ targets: t, y: t.y - 30, alpha: 0, duration: 750, onComplete: () => t.destroy() });
    if (multFor(this.hits) > mult) this.banner(`x${multFor(this.hits)}!`, { color: "#ffe9a8", size: 26, ms: 450 });
    if (this.score >= PINBALL_TARGET) {
      this.ball.destroy(); this.ball = null;
      this.banner("10,000!", { color: "#f2d16b" });
      this.won("Butterfly juggles three seeds and takes a bow. \"Ye olde Jester approves!\"");
    }
  }

  endSeed() {
    this.ball.destroy(); this.ball = null;
    this.hits = 0;
    this.ready.setVisible(this.seeds > 0).setX(this.perchX);
    this.updateHud();
  }

  burnt(d) {
    this.endSeed();
    feedbackWrong(this, { subtle: true });
    this.tweens.add({ targets: d.img, scale: 1.4, duration: 90, yoyo: true });
    this.banner("Too spicy!", { color: "#ff8a5a", size: 28, ms: 500 });
    if (this.loseHeart()) return this.lost("Those hot peppers got the best of you.");
    this.checkOut();
  }

  drain() {
    this.endSeed();
    this.checkOut();
  }

  checkOut() {
    if (this.seeds <= 0 && !this.ended) this.lost(`Out of seeds at ${this.score.toLocaleString()} points.`);
  }
}
