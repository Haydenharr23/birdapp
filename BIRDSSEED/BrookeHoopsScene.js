// Birdie Brooke's hoops (the BIRDSSEED pack): type "Brooke" in Codes. Grab the
// microphone, drag it, and let go with a flick up to throw it at the hoop (the
// flick's speed and direction are the throw's); sink it 10 times before the
// clock runs out. It can bank off the backboard and bounce on the rim. After
// 4 baskets the hoop starts sliding, and after 7 it slides faster.

import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { FONT } from "../src/game/ui/Common.js";
import { miniBirdKey } from "../src/game/ui/SecretGames.js";
import { chime, pop, tock, whoosh } from "../src/game/ui/Sfx.js";
import SecretScene from "../src/game/scenes/secret/SecretScene.js";

export const BASKETS_TO_WIN = 10;
export const TIME_LIMIT = 60; // seconds
const GRAVITY = 1800;
const RIM_Y = 300;
const RIM_HALF = 50;
const BOARD = { top: 196, bottom: 286, half: 78 };
const MIC_R = 12;
const START = { x: W / 2, y: 720 };
const DRAG_TOP = 470; // the mic can be dragged up to here (not into the hoop)

export default class BrookeHoopsScene extends SecretScene {
  constructor() { super("BrookeHoopsScene"); this.defaultSecret = "brooke"; }

  create() {
    this.frame("Birdie Brooke's Hoops", { bg: 0x3a2414, color: "#ffe8c8", sub: "Grab the mic, drag it, and flick it up to throw" });
    this.paused = false;
    this.baskets = 0;
    this.timeLeft = TIME_LIMIT;
    this.clock = 0;
    this.hoopX = W / 2;
    this.court = this.add.graphics().setDepth(0);
    this.drawCourt();
    this.hoopBack = this.add.graphics().setDepth(2); // the board and the back of the rim (behind the mic)
    this.hoopFront = this.add.graphics().setDepth(6); // the front of the rim and the net (in front of it)
    this.makeMic();
    this.mic = this.add.image(START.x, START.y, "bs-mic").setDepth(4);
    this.flight = null;
    this.scoreText = this.add.text(W / 2, 128, "", { fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color: "#ffffff", stroke: "#000", strokeThickness: 5 }).setOrigin(0.5).setDepth(20);
    this.timeText = this.add.text(W - 16, 128, "", { fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: "#ffe14a", stroke: "#000", strokeThickness: 4 }).setOrigin(1, 0.5).setDepth(20);
    // Birdie Brooke, extra extra extra small, cheering from the corner
    this.brooke = this.add.image(54, 780, miniBirdKey(this, { secret: "secret:bs-birdie-brooke", emoji: "🎤", tint: "#ffb8d8" })).setDepth(5);
    this.brooke.setScale(Math.min(52 / this.brooke.width, 52 / this.brooke.height));
    this.tweens.add({ targets: this.brooke, y: 772, duration: 500, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.hud();
    // grab the mic and throw it
    this.hint = this.add.text(START.x, START.y + 62, "👆 grab the mic", { fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: "#ffe8c8", stroke: "#000", strokeThickness: 4 }).setOrigin(0.5).setDepth(8);
    this.tweens.add({ targets: this.hint, alpha: 0.4, duration: 600, yoyo: true, repeat: -1 });
    this.swipe = null;
    this.input.on("pointerdown", (p) => {
      if (this.flight || this.ended || this.paused || this.dialog) return;
      if (Math.hypot(p.x - this.mic.x, p.y - this.mic.y) > 70) return; // (only by grabbing the mic)
      this.swipe = { id: p.id, grab: { x: this.mic.x - p.x, y: this.mic.y - p.y }, points: [{ x: this.mic.x, y: this.mic.y, t: this.time.now }] };
      this.hint.setVisible(false);
      this.mic.setScale(1.12);
    });
    this.input.on("pointermove", (p) => {
      const sw = this.swipe;
      if (sw?.id !== p.id || !p.isDown) return;
      // the mic follows the finger (kept on the court, below the hoop)
      const x = Math.max(30, Math.min(W - 30, p.x + sw.grab.x));
      const y = Math.max(DRAG_TOP, Math.min(H - 60, p.y + sw.grab.y));
      this.mic.setPosition(x, y);
      sw.points.push({ x, y, t: this.time.now });
      if (sw.points.length > 12) sw.points.shift();
    });
    const up = (p) => { if (this.swipe?.id === p.id) this.release(); };
    this.input.on("pointerup", up);
    this.input.on("pointerupoutside", up);
  }

  makeMic() {
    if (this.textures.exists("bs-mic")) return;
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x1d1a1a, 1); g.fillRoundedRect(19, 30, 14, 44, 6); // handle
    g.fillStyle(0xc8a24a, 1); g.fillRect(17, 28, 18, 6); // gold band
    g.fillStyle(0x9aa0a8, 1); g.fillCircle(26, 18, 17); // the head
    g.lineStyle(1.5, 0x5a5f66, 1);
    for (let k = -12; k <= 12; k += 6) { g.lineBetween(26 + k, 4, 26 + k, 32); g.lineBetween(10, 18 + k, 42, 18 + k); }
    g.lineStyle(3, 0x000000, 1); g.strokeCircle(26, 18, 17);
    g.generateTexture("bs-mic", 52, 78);
    g.destroy();
  }

  drawCourt() {
    const g = this.court;
    g.fillStyle(0x6a3a1c, 1); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) { g.fillStyle(i % 2 ? 0x7a4622 : 0x70401e, 1); g.fillRect(0, 380 + i * 40, W, 40); }
    g.fillStyle(0x24161a, 1); g.fillRect(0, 0, W, 380); // the dark gym wall
    g.lineStyle(3, 0xf3e0c0, 0.8); g.strokeEllipse(W / 2, 640, 260, 90);
    g.lineStyle(3, 0xf3e0c0, 0.6); g.lineBetween(0, 560, W, 560);
  }

  drawHoop() {
    const x = this.hoopX;
    const b = this.hoopBack;
    b.clear();
    b.fillStyle(0x3a3a3a, 1); b.fillRect(x - 4, BOARD.bottom, 8, 90); // the pole
    b.fillStyle(0xffffff, 1); b.fillRect(x - BOARD.half, BOARD.top, BOARD.half * 2, BOARD.bottom - BOARD.top);
    b.lineStyle(4, 0x000000, 1); b.strokeRect(x - BOARD.half, BOARD.top, BOARD.half * 2, BOARD.bottom - BOARD.top);
    b.lineStyle(4, 0xe0602a, 1); b.strokeRect(x - 28, BOARD.bottom - 44, 56, 38);
    b.lineStyle(6, 0xb84a1a, 1); b.beginPath(); b.arc(x, RIM_Y, RIM_HALF, Math.PI, 0); b.strokePath(); // (seen from below: the back half)
    const f = this.hoopFront;
    f.clear();
    f.lineStyle(2, 0xffffff, 0.85);
    for (let k = -4; k <= 4; k++) f.lineBetween(x + k * 12, RIM_Y + 4, x + k * 7, RIM_Y + 56);
    for (let r = 1; r <= 3; r++) f.lineBetween(x - RIM_HALF + r * 6, RIM_Y + r * 16, x + RIM_HALF - r * 6, RIM_Y + r * 16);
    f.lineStyle(7, 0xff6a2a, 1); f.lineBetween(x - RIM_HALF, RIM_Y, x + RIM_HALF, RIM_Y);
  }

  hud() {
    this.scoreText.setText(`🎤 ${this.baskets} / ${BASKETS_TO_WIN}`);
    this.timeText.setText(`${Math.ceil(this.timeLeft)}s`);
  }

  /**
   * Let go of the mic: a flick up throws it (how fast and which way the mic was
   * moving as you let go); anything else drops it back in your hand.
   */
  release() {
    const pts = this.swipe.points;
    this.swipe = null;
    const now = this.time.now;
    const recent = pts.filter((q) => now - q.t < 120);
    const a = recent.length > 1 ? recent[0] : pts.at(-2) ?? pts[0], b = pts.at(-1);
    const dt = Math.max(0.016, (b.t - a.t) / 1000);
    const sx = (b.x - a.x) / dt, sy = (b.y - a.y) / dt;
    if (sy > -250 || now - b.t > 150) return this.resetMic(); // (not thrown: back to the start)
    // a gentle flick only just reaches the rim; a strong one sails high and banks in
    const power = Math.min(1, Math.max(0, (-sy - 250) / 1800));
    const rise = b.y - RIM_Y; // how far below the rim it's thrown from
    const vy = -Math.sqrt(2 * GRAVITY * (rise + 20 + power * 260));
    this.flight = { x: b.x, y: b.y, vx: Math.max(-300, Math.min(300, sx * 0.2)), vy, spin: sx * 0.002, scored: false, rimHits: 0, t: 0, from: b.y };
    whoosh();
  }

  update(time, delta) {
    if (!this.mic) return;
    const dt = Math.min(delta, 50) / 1000;
    if (this.ended || this.paused || this.dialog) return;
    this.clock += dt;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    // the hoop slides after 4 baskets, faster after 7
    const slide = this.baskets >= 7 ? [2.0, 112] : this.baskets >= 4 ? [1.2, 86] : [0, 0];
    this.hoopX = W / 2 + Math.sin(this.clock * slide[0]) * slide[1];
    this.drawHoop();
    const f = this.flight;
    if (f) {
      f.t += dt;
      const prevY = f.y;
      f.vy += GRAVITY * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (f.x < 20 || f.x > W - 20) { f.vx *= -0.6; f.x = Math.max(20, Math.min(W - 20, f.x)); }
      // banked off the backboard (going up, over the board)
      if (f.vy < 0 && f.y < BOARD.bottom - 10 && f.y > BOARD.top - 30 && Math.abs(f.x - this.hoopX) < BOARD.half && f.y < RIM_Y) {
        f.vy = Math.abs(f.vy) * 0.25;
        f.vx *= 0.5;
        tock();
      }
      // coming down through the rim
      if (!f.scored && f.vy > 0 && prevY < RIM_Y && f.y >= RIM_Y) {
        const off = f.x - this.hoopX;
        if (Math.abs(off) < RIM_HALF - MIC_R) this.basket(f);
        else if (Math.abs(off) < RIM_HALF + MIC_R && f.rimHits < 3) {
          f.rimHits += 1;
          f.vy = -Math.abs(f.vy) * 0.42;
          f.vx += Math.sign(off) * 110 - off * 1.5;
          f.y = RIM_Y - 1;
          tock(f.rimHits % 2 === 0);
        }
      }
      // depth: the mic shrinks as it flies toward the hoop, and goes behind the rim's front once it's up there
      const up = Math.max(0, Math.min(1, (f.from - f.y) / Math.max(1, f.from - RIM_Y)));
      const far = Math.max(up, f.t > 0.45 ? 1 : 0);
      this.mic.setPosition(f.x, f.y).setScale(1 - 0.45 * far).setAngle(this.mic.angle + f.spin * 60);
      this.mic.setDepth(f.vy > 0 && f.y > RIM_Y - 20 && Math.abs(f.x - this.hoopX) < RIM_HALF + 10 ? 4 : 7);
      if (f.y > H + 60 || (f.scored && f.t - f.scoredAt > 0.9)) this.resetMic();
    }
    if (this.timeLeft <= 0 && !this.ended) {
      this.hud();
      return this.lost(`${this.baskets} of ${BASKETS_TO_WIN}. Brooke wants a rematch. Petite!`);
    }
    this.hud();
  }

  basket(f) {
    f.scored = true;
    f.scoredAt = f.t;
    f.vx *= 0.2;
    f.vy = 160;
    this.baskets += 1;
    chime();
    this.tweens.add({ targets: this.brooke, y: 730, duration: 160, yoyo: true });
    const msg = ["Swish!", "Petite!", "EXTRA SMALL!", "Nothing but net!", "Brooke approves"][this.baskets % 5];
    this.banner(this.baskets >= BASKETS_TO_WIN ? "10!" : msg, { color: "#ffe14a", size: 30, y: 440, ms: 600 });
    if (this.baskets === 4 || this.baskets === 7) this.time.delayedCall(700, () => this.banner("The hoop's moving!", { color: "#ffb8d8", size: 22, y: 500 }));
    this.hud();
    if (this.baskets >= BASKETS_TO_WIN) this.won("Birdie Brooke takes a tiny, tiny bow.");
  }

  resetMic() {
    this.flight = null;
    this.hint?.setVisible(this.baskets === 0);
    this.mic.setPosition(START.x, START.y).setScale(0.6).setAngle(0).setDepth(4);
    this.tweens.add({ targets: this.mic, scale: 1, duration: 160, ease: "Back.easeOut" });
    pop();
  }
}
