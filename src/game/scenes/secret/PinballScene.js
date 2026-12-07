// JokerFly (Butterfly's secret): seed pinball. Drag back from the launcher to
// aim, let go to shoot a seed up into the board. It bounces off pegs and food
// dishes, and every dish it hits scores its points (100 to 500). The golden
// jackpot dish (2,500) sits inside a ring of four red hot-pepper dishes (with
// gaps a seed fits through): hit a red one and you lose a heart and the seed.
// 10,000 points wins. You have 3 hearts and 30 seeds. A seed that stops
// moving (resting on a peg or dish) drains, so a shot never gets stuck.

import Phaser from "phaser";
import { GAME_WIDTH } from "../../config.js";
import { FONT } from "../../ui/Common.js";
import { miniBirdKey } from "../../ui/SecretGames.js";
import { feedbackWrong } from "../../ui/Feedback.js";
import { pop, tick, chime, flap } from "../../ui/Sfx.js";
import SecretScene from "./SecretScene.js";

export const PINBALL_TARGET = 10000;
export const SEEDS = 30;
const LAUNCH = { x: GAME_WIDTH / 2, y: 780 };
const FIELD = { left: 14, right: GAME_WIDTH - 14, top: 150, bottom: 830 };
const BALL_R = 9;
const GRAVITY = 620;
const SPEED = 980;

// dishes: points, where, radius (red = takes a heart)
const JACKPOT = { x: GAME_WIDTH / 2, y: 260 };
export const DISHES = [
  { pts: 2500, x: JACKPOT.x, y: JACKPOT.y, r: 20, color: 0xf2c84a, label: "2500" },
  ...[0, 1, 2, 3].map((k) => { const a = Math.PI / 4 + (k / 4) * Math.PI * 2; return { red: true, x: JACKPOT.x + Math.cos(a) * 56, y: JACKPOT.y + Math.sin(a) * 56, r: 15, color: 0xd8281a, label: "HOT" }; }),
  { pts: 500, x: 62, y: 230, r: 22, color: 0xa64ad8, label: "500" },
  { pts: 500, x: GAME_WIDTH - 62, y: 230, r: 22, color: 0xa64ad8, label: "500" },
  { pts: 250, x: 100, y: 390, r: 24, color: 0x3a8ae8, label: "250" },
  { pts: 250, x: GAME_WIDTH - 100, y: 390, r: 24, color: 0x3a8ae8, label: "250" },
  { pts: 250, x: GAME_WIDTH / 2, y: 430, r: 24, color: 0x3a8ae8, label: "250" },
  { pts: 100, x: 54, y: 540, r: 24, color: 0x4ab85a, label: "100" },
  { pts: 100, x: GAME_WIDTH - 54, y: 540, r: 24, color: 0x4ab85a, label: "100" },
  { pts: 100, x: 150, y: 590, r: 24, color: 0x4ab85a, label: "100" },
  { pts: 100, x: GAME_WIDTH - 150, y: 590, r: 24, color: 0x4ab85a, label: "100" },
];
const PEGS = [];
for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
  const x = 50 + c * 58 + (r % 2) * 29, y = 320 + r * 70;
  if (x > FIELD.right - 24 || DISHES.some((d) => Math.hypot(d.x - x, d.y - y) < d.r + 26)) continue;
  PEGS.push({ x, y, r: 6 });
}

export default class PinballScene extends SecretScene {
  constructor() { super("PinballScene"); this.defaultSecret = "butterfly"; }

  create() {
    this.frame("JokerFly", { bg: 0x1e1a2e, sub: "Drag back from the seed to aim, let go to shoot" });
    this.addHearts(3);
    const g = this.add.graphics();
    g.fillStyle(0x2e2840, 1).fillRoundedRect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top, 18);
    g.lineStyle(4, 0xf2d16b, 1).strokeRoundedRect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top, 18);
    this.scoreText = this.add.text(20, 136, "", { fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: "#f2d16b" }).setOrigin(0, 1).setDepth(50);
    this.seedText = this.add.text(GAME_WIDTH - 20, 136, "", { fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: "#f3ead8" }).setOrigin(1, 1).setDepth(50);
    // dishes and pegs
    this.dishes = DISHES.map((d) => {
      const c = this.add.circle(d.x, d.y, d.r, d.color).setStrokeStyle(4, 0x0d0b08);
      this.add.circle(d.x, d.y, d.r * 0.62, 0xffffff, 0.25);
      this.add.text(d.x, d.y, d.label, { fontFamily: FONT, fontSize: d.red ? "9px" : "11px", fontStyle: "bold", color: "#1d1a14" }).setOrigin(0.5);
      return { ...d, img: c, last: 0 };
    });
    PEGS.forEach((p) => this.add.circle(p.x, p.y, p.r, 0xf6ecd2).setStrokeStyle(2, 0x0d0b08));
    // Butterfly the jester watches from the corner
    const b = this.add.image(GAME_WIDTH - 40, 790, miniBirdKey(this, { secret: "secret:butterfly-1", bird: "Butterfly", emoji: "🃏", tint: "#9ac8ff" }));
    b.setScale(Math.min(60 / b.width, 60 / b.height));
    this.tweens.add({ targets: b, angle: { from: -8, to: 8 }, duration: 600, yoyo: true, repeat: -1 });
    this.launcher = this.add.circle(LAUNCH.x, LAUNCH.y, 22, 0x8a5a32).setStrokeStyle(4, 0x0d0b08);
    this.aimLine = this.add.graphics().setDepth(20);
    this.score = 0;
    this.seeds = SEEDS;
    this.ball = null;
    this.updateHud();
    this.input.on("pointerdown", (p) => { if (!this.ball && !this.ended && !this.paused) this.aiming = { x: p.x, y: p.y }; });
    this.input.on("pointermove", (p) => { if (this.aiming) this.drawAim(p); });
    this.input.on("pointerup", (p) => { if (this.aiming) this.shoot(p); });
  }

  updateHud() {
    this.scoreText.setText(`${this.score.toLocaleString()} / ${PINBALL_TARGET.toLocaleString()}`);
    this.seedText.setText(`🌻 ${this.seeds} seeds`);
  }

  /** The aim: pull down and away from where you want the seed to go (like a slingshot), or just point up at it. */
  aimAngle(p) {
    const dx = p.x - this.aiming.x, dy = p.y - this.aiming.y;
    let a = Math.hypot(dx, dy) > 12 ? Math.atan2(-dy, -dx) : Math.atan2(p.y - LAUNCH.y, p.x - LAUNCH.x);
    // only upward, not too flat
    if (a > -0.25 && a < Math.PI / 2) a = -0.25;
    if (a >= Math.PI / 2 || a < -Math.PI + 0.25) a = -Math.PI + 0.25;
    return a;
  }

  drawAim(p) {
    const a = this.aimAngle(p);
    this.aimLine.clear().fillStyle(0xf2d16b, 0.8);
    for (let k = 1; k < 10; k++) this.aimLine.fillCircle(LAUNCH.x + Math.cos(a) * k * 24, LAUNCH.y + Math.sin(a) * k * 24, 3);
  }

  shoot(p) {
    const a = this.aimAngle(p);
    this.aiming = null;
    this.aimLine.clear();
    if (this.seeds <= 0) return;
    this.seeds -= 1;
    this.updateHud();
    flap();
    this.ball = this.add.ellipse(LAUNCH.x, LAUNCH.y - 24, BALL_R * 2, BALL_R * 2.6, 0x3a3226).setStrokeStyle(2, 0xf6ecd2).setDepth(30);
    this.ball.vx = Math.cos(a) * SPEED;
    this.ball.vy = Math.sin(a) * SPEED;
    this.ball.age = 0;
    this.ball.slow = 0; // seconds it has barely moved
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

  update(_, dtMs) {
    const b = this.ball;
    if (!b || this.ended || this.paused) return;
    // a few small steps per frame, so a fast seed never skips through a dish
    const steps = 4, dt = Math.min(dtMs, 40) / 1000 / steps;
    for (let s = 0; s < steps && this.ball; s++) {
      b.vy += GRAVITY * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.age += dt;
      if (b.x < FIELD.left + BALL_R) { b.x = FIELD.left + BALL_R; b.vx = Math.abs(b.vx) * 0.85; }
      if (b.x > FIELD.right - BALL_R) { b.x = FIELD.right - BALL_R; b.vx = -Math.abs(b.vx) * 0.85; }
      if (b.y < FIELD.top + BALL_R) { b.y = FIELD.top + BALL_R; b.vy = Math.abs(b.vy) * 0.85; }
      for (const p of PEGS) if (this.bounce(b, p.x, p.y, p.r)) tick();
      for (const d of this.dishes) {
        if (!this.bounce(b, d.x, d.y, d.r, 60)) continue;
        if (d.red) return this.burnt(d);
        if (this.time.now - d.last < 350) continue;
        d.last = this.time.now;
        this.scoreDish(d);
      }
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > 1300) { b.vx *= 1300 / speed; b.vy *= 1300 / speed; }
      b.slow = speed < 70 ? b.slow + dt : 0;
      if (b.y > FIELD.bottom + 20 || b.age > 12 || b.slow > 1) return this.drain();
    }
    b.rotation = Math.atan2(b.vy, b.vx) + Math.PI / 2;
  }

  scoreDish(d) {
    d.pts >= 2500 ? chime() : pop();
    this.score += d.pts;
    this.updateHud();
    this.tweens.add({ targets: d.img, scale: 1.25, duration: 70, yoyo: true });
    const t = this.add.text(d.x, d.y - d.r - 6, `+${d.pts}`, { fontFamily: FONT, fontSize: d.pts >= 2500 ? "22px" : "15px", fontStyle: "bold", color: "#fff", stroke: "#000", strokeThickness: 4 }).setOrigin(0.5).setDepth(40);
    this.tweens.add({ targets: t, y: t.y - 30, alpha: 0, duration: 650, onComplete: () => t.destroy() });
    if (this.score >= PINBALL_TARGET) {
      this.ball.destroy(); this.ball = null;
      this.banner("10,000!", { color: "#f2d16b" });
      this.won("Butterfly juggles three seeds and takes a bow. \"Ye olde Jester approves!\"");
    }
  }

  burnt(d) {
    this.ball.destroy(); this.ball = null;
    feedbackWrong(this, { subtle: true });
    this.tweens.add({ targets: d.img, scale: 1.4, duration: 90, yoyo: true });
    this.banner("Too spicy!", { color: "#ff8a5a", size: 28, ms: 500 });
    if (this.loseHeart()) return this.lost("Those hot peppers got the best of you.");
    this.checkOut();
  }

  drain() {
    this.ball.destroy(); this.ball = null;
    this.checkOut();
  }

  checkOut() {
    if (this.seeds <= 0 && !this.ended) this.lost(`Out of seeds at ${this.score.toLocaleString()} points.`);
  }
}
