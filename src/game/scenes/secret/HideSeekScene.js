// Maysisourus (Maysilee's secret): Maysilee has gone prehistoric and is
// hiding behind the furniture. You never see him move: the lights go out,
// he scurries, and only a tiny bit of him (the tip of his crest or tail)
// peeks over the top or round a side. Tap the furniture he's behind. Find
// him 10 times; every round has less time. A wrong pick or running out of
// time costs one of 3 hearts (and he moves again).

import Phaser from "phaser";
import { GAME_WIDTH } from "../../config.js";
import { FONT } from "../../ui/Common.js";
import { miniBirdKey } from "../../ui/SecretGames.js";
import { feedbackWrong } from "../../ui/Feedback.js";
import { chirp, rustle, warn } from "../../ui/Sfx.js";
import SecretScene from "./SecretScene.js";

export const FINDS_TO_WIN = 10;
/** Seconds to find him in round n (1-based): 9 s, down to 3.5 s. */
export const findTime = (n) => Math.max(3.5, 9 - (n - 1) * 0.6);

// furniture: texture, where it stands (x, bottom y), size
const SPOTS = [
  { key: "hs-couch", x: 110, y: 400, w: 170, h: 100 },
  { key: "hs-plant", x: 300, y: 400, w: 80, h: 150 },
  { key: "hs-shelf", x: 70, y: 600, w: 100, h: 170 },
  { key: "hs-chair", x: 200, y: 600, w: 110, h: 110 },
  { key: "hs-wardrobe", x: 320, y: 600, w: 96, h: 170 },
  { key: "hs-table", x: 100, y: 790, w: 150, h: 90 },
  { key: "hs-dresser", x: 290, y: 790, w: 140, h: 120 },
];

function buildFurniture(scene) {
  const make = (key, w, h, draw) => {
    if (scene.textures.exists(key)) return;
    const t = scene.textures.createCanvas(key, w, h);
    const c = t.getContext();
    c.lineWidth = 4; c.strokeStyle = "#1d1a14"; c.lineJoin = "round";
    draw(c); t.refresh();
  };
  const box = (c, x, y, w, h, col, r = 8) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); c.stroke(); };
  make("hs-couch", 170, 100, (c) => { box(c, 4, 10, 162, 56, "#7a5ab8", 16); box(c, 4, 46, 162, 44, "#6a4aa8", 10); box(c, 2, 30, 26, 62, "#5a3a98"); box(c, 142, 30, 26, 62, "#5a3a98"); });
  make("hs-plant", 80, 150, (c) => { box(c, 18, 100, 44, 46, "#c87a4a", 6); c.fillStyle = "#4a9a3a"; for (const [x, y, r] of [[40, 52, 30], [22, 74, 20], [58, 74, 20], [40, 26, 22]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); } });
  make("hs-shelf", 100, 170, (c) => { box(c, 4, 4, 92, 162, "#8a5a32", 4); for (let i = 0; i < 4; i++) { c.fillStyle = "#5a3a1e"; c.fillRect(10, 12 + i * 38, 80, 30); for (let b = 0; b < 6; b++) { c.fillStyle = ["#e84a5a", "#3a8ae8", "#f2b81a", "#4ab85a"][(b + i) % 4]; c.fillRect(14 + b * 12, 16 + i * 38, 10, 26); } } });
  make("hs-chair", 110, 110, (c) => { box(c, 14, 4, 82, 60, "#d8783a", 14); box(c, 6, 50, 98, 40, "#c8682a", 10); c.fillStyle = "#3a2a1a"; c.fillRect(14, 90, 8, 16); c.fillRect(88, 90, 8, 16); });
  make("hs-wardrobe", 96, 170, (c) => { box(c, 4, 4, 88, 162, "#6a8a9a", 6); box(c, 10, 12, 36, 140, "#7a9aaa", 4); box(c, 50, 12, 36, 140, "#7a9aaa", 4); c.fillStyle = "#1d1a14"; c.fillRect(40, 76, 4, 14); c.fillRect(52, 76, 4, 14); });
  make("hs-table", 150, 90, (c) => { c.fillStyle = "#f6ecd2"; c.beginPath(); c.moveTo(4, 14); c.lineTo(146, 14); c.lineTo(136, 86); c.lineTo(14, 86); c.closePath(); c.fill(); c.stroke(); c.fillStyle = "#e84a5a"; for (let i = 0; i < 5; i++) c.fillRect(18 + i * 26, 30, 12, 12); box(c, 2, 4, 146, 14, "#8a5a32", 4); });
  make("hs-dresser", 140, 120, (c) => { box(c, 4, 4, 132, 112, "#a87a4a", 6); for (let i = 0; i < 3; i++) { box(c, 14, 14 + i * 34, 112, 28, "#c8965a", 4); c.fillStyle = "#3a2a1a"; c.beginPath(); c.arc(70, 28 + i * 34, 4, 0, 7); c.fill(); } });
}

export default class HideSeekScene extends SecretScene {
  constructor() { super("HideSeekScene"); this.defaultSecret = "maysilee"; }

  create() {
    this.frame("Maysisourus", { bg: 0x2a2620, sub: "Find Maysilee behind the furniture" });
    this.addHearts(3);
    buildFurniture(this);
    // a room: wallpaper and a floor
    this.add.rectangle(GAME_WIDTH / 2, 470, GAME_WIDTH, 680, 0xd8c8a8);
    this.add.rectangle(GAME_WIDTH / 2, 820, GAME_WIDTH, 60, 0x8a6a4a);
    for (let x = 20; x < GAME_WIDTH; x += 40) this.add.rectangle(x, 470, 3, 680, 0xc8b898);
    this.info = this.add.text(GAME_WIDTH / 2, 154, "", { fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#3d3529" }).setOrigin(0.5).setDepth(50);
    this.timerBar = this.add.rectangle(20, 176, GAME_WIDTH - 40, 8, 0x9af29a).setOrigin(0, 0.5).setDepth(50);
    // Maysilee (a little green: he's gone dino) sits behind everything
    this.may = this.add.image(-200, -200, miniBirdKey(this, { secret: "secret:maysilee-3", bird: "Maysilee", emoji: "🦖", tint: "#8ad86a" })).setDepth(1);
    if (!this.textures.exists("pet-secret:maysilee-3")) this.may.setTint(0xb8f0a0);
    this.may.setScale(Math.min(90 / this.may.width, 90 / this.may.height));
    this.furniture = SPOTS.map((s, i) => {
      const img = this.add.image(s.x, s.y, s.key).setOrigin(0.5, 1).setDisplaySize(s.w, s.h).setDepth(5).setInteractive({ useHandCursor: true });
      img.on("pointerdown", () => this.pick(i));
      return img;
    });
    this.dark = this.add.rectangle(GAME_WIDTH / 2, 470, GAME_WIDTH, 680, 0x000000, 0).setDepth(40);
    this.found = 0;
    this.spot = -1;
    this.round();
  }

  /** Lights out, he moves (never to the same spot), lights on. */
  async round() {
    if (this.ended) return;
    this.live = false;
    this.info.setText(`Found ${this.found} / ${FINDS_TO_WIN}`);
    this.tweens.add({ targets: this.dark, fillAlpha: 0.97, duration: 250 });
    await this.wait(300);
    rustle();
    let next;
    do next = Phaser.Math.Between(0, SPOTS.length - 1); while (next === this.spot);
    this.spot = next;
    this.hide(next);
    await this.wait(550);
    if (this.ended) return;
    this.tweens.add({ targets: this.dark, fillAlpha: 0, duration: 250 });
    this.limit = findTime(this.found + 1) * 1000;
    this.left = this.limit;
    this.live = true;
  }

  /** Tuck him behind furniture i with only a sliver showing over the top or round a side. */
  hide(i) {
    const s = SPOTS[i];
    const size = Math.min(90, s.w * 0.7, s.h * 0.7); // (never wider than what he hides behind)
    this.may.setScale(1).setScale(Math.min(size / this.may.width, size / this.may.height));
    const h = this.may.displayHeight, w = this.may.displayWidth;
    const peek = 9 + Math.random() * 5; // px showing: not much
    const side = Phaser.Math.RND.pick(["top", "left", "right"]);
    const midY = s.y - s.h / 2;
    if (side === "top") this.may.setPosition(s.x + Phaser.Math.Between(-s.w / 4, s.w / 4), s.y - s.h - peek + h / 2).setAngle(0).setFlipX(Math.random() < 0.5);
    else if (side === "left") this.may.setPosition(s.x - s.w / 2 - peek + w / 2, midY + Phaser.Math.Between(-10, 20)).setAngle(-8).setFlipX(true);
    else this.may.setPosition(s.x + s.w / 2 + peek - w / 2, midY + Phaser.Math.Between(-10, 20)).setAngle(8).setFlipX(false);
  }

  pick(i) {
    if (!this.live || this.ended || this.paused) return;
    this.live = false;
    if (i === this.spot) {
      this.found += 1;
      chirp(1 + this.found / 3);
      this.may.setDepth(20);
      this.tweens.add({ targets: this.may, y: this.may.y - 50, duration: 220, yoyo: true, onComplete: () => this.may.setDepth(1) });
      this.banner("RAWR! Found him!", { color: "#9af29a", size: 28, ms: 450 });
      if (this.found >= FINDS_TO_WIN) { this.info.setText(`Found ${this.found} / ${FINDS_TO_WIN}`); return this.won("\"Rawr.\" Maysilee is a dinosaur now, and he is very proud of it."); }
      this.time.delayedCall(800, () => this.round());
    } else this.miss(i);
  }

  miss(i) {
    feedbackWrong(this, { subtle: true });
    if (i !== undefined) this.tweens.add({ targets: this.furniture[i], x: this.furniture[i].x + 6, duration: 40, yoyo: true, repeat: 3 });
    // show where he was for a beat
    this.may.setDepth(20);
    this.time.delayedCall(500, () => this.may.setDepth(1));
    if (this.loseHeart()) return this.lost("Maysilee is too good at hiding. Rawr.");
    this.time.delayedCall(900, () => this.round());
  }

  update(_, dt) {
    if (!this.live || this.ended || this.paused) return;
    this.left -= dt;
    this.timerBar.width = Math.max(0, (GAME_WIDTH - 40) * (this.left / this.limit));
    this.timerBar.setFillStyle(this.left < 1500 ? 0xff6a5a : 0x9af29a);
    if (this.left <= 0) { this.live = false; warn(); this.banner("Too slow!", { color: "#ffb08a", size: 28, ms: 500 }); this.miss(); }
  }
}
