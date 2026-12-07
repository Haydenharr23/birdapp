// Baldnary (Canariana's secret): Espresso is after Canariana's strawberries.
// A strawberry drops somewhere on the table and Espresso comes for it. Tap
// the berry (or anywhere) to send Heather flying there: get Heather onto it
// before Espresso does and the berry is saved. Save 10 berries to win.
// Espresso gets faster every berry. Each berry she steals costs a heart (3).
//
// Every berry is fair: Espresso starts far enough away that a quick tap
// always gets Heather there first, with less and less time to spare.

import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT } from "../../config.js";
import { FONT } from "../../ui/Common.js";
import { miniBirdKey } from "../../ui/SecretGames.js";
import { titleHeatherKey } from "../../ui/HomeBirds.js";
import { feedbackWrong } from "../../ui/Feedback.js";
import { chirp, flap, pop } from "../../ui/Sfx.js";
import SecretScene from "./SecretScene.js";
import { buildBerryTexture } from "../../ui/BerryArt.js";

export const BERRIES_TO_WIN = 10;
const ARENA = { left: 30, right: GAME_WIDTH - 30, top: 190, bottom: 790 };
const HEATHER_SPEED = 380; // px/s
/** Espresso's speed and the spare time a quick tap gets, for the nth berry (0-based). */
export const espressoFor = (n) => ({ speed: 110 + n * 15, spare: Math.max(1.1, 2.6 - n * 0.17) });

export { buildBerryTexture };

export default class BerryScene extends SecretScene {
  constructor() { super("BerryScene"); this.defaultSecret = "canariana"; }

  create() {
    this.frame("Baldnary", { bg: 0x2a1e22, sub: "Get Heather to each berry before Espresso does" });
    this.addHearts(3);
    buildBerryTexture(this);
    // a checked picnic cloth
    const g = this.add.graphics();
    for (let r = 0; r < 12; r++) for (let c = 0; c < 7; c++) {
      g.fillStyle((r + c) % 2 ? 0xf6ecd2 : 0xe8a0a8, 1);
      g.fillRect(ARENA.left - 10 + c * 50, ARENA.top - 10 + r * 52, 50, 52);
    }
    g.lineStyle(4, 0x0d0b08, 1).strokeRect(ARENA.left - 10, ARENA.top - 10, 350, 620);
    this.savedText = this.add.text(GAME_WIDTH / 2, 152, "", { fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#f3ead8" }).setOrigin(0.5);
    // Canariana cheering from the corner
    const can = this.add.image(GAME_WIDTH - 44, 168, miniBirdKey(this, { secret: "secret:canariana-1", bird: "Canariana", emoji: "🐤", tint: "#f2d16b" })).setDepth(30);
    can.setScale(Math.min(70 / can.width, 70 / can.height));
    this.tweens.add({ targets: can, angle: { from: -6, to: 6 }, duration: 700, yoyo: true, repeat: -1 });
    this.heather = this.add.image(GAME_WIDTH / 2, ARENA.bottom - 60, titleHeatherKey(this)).setDepth(20);
    this.heather.setScale(Math.min(76 / this.heather.width, 76 / this.heather.height));
    this.espresso = this.add.image(-100, -100, miniBirdKey(this, { bird: "Espresso", emoji: "☕", tint: "#a8865a" })).setDepth(21);
    this.espresso.setScale(Math.min(76 / this.espresso.width, 76 / this.espresso.height));
    this.berry = this.add.image(-100, -100, "berry").setDepth(10).setScale(0.55);
    this.target = null; // where Heather is flying
    this.saved = 0;
    this.n = 0;
    this.input.on("pointerdown", (p) => {
      if (this.ended || this.paused || !this.live) return;
      this.target = { x: Phaser.Math.Clamp(p.x, ARENA.left, ARENA.right), y: Phaser.Math.Clamp(p.y, ARENA.top, ARENA.bottom) };
      this.heather.setFlipX(this.target.x < this.heather.x);
      flap();
    });
    this.updateHud();
    this.time.delayedCall(700, () => this.dropBerry());
  }

  updateHud() { this.savedText.setText(`🍓 ${this.saved} / ${BERRIES_TO_WIN} saved`); }

  dropBerry() {
    if (this.ended) return;
    const { speed, spare } = espressoFor(this.n);
    // a berry not too close to Heather
    let bx, by;
    do {
      bx = Phaser.Math.Between(ARENA.left + 30, ARENA.right - 30);
      by = Phaser.Math.Between(ARENA.top + 30, ARENA.bottom - 30);
    } while (Phaser.Math.Distance.Between(bx, by, this.heather.x, this.heather.y) < 140);
    this.berry.setPosition(bx, by).setScale(0).setAlpha(1);
    this.tweens.add({ targets: this.berry, scale: 0.55, duration: 220, ease: "Back.easeOut" });
    pop();
    // Espresso starts exactly far enough away to be fair
    const heatherTime = Phaser.Math.Distance.Between(bx, by, this.heather.x, this.heather.y) / HEATHER_SPEED;
    const want = speed * (heatherTime + spare);
    let ex = bx, ey = by;
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * Math.PI * 2;
      ex = bx + Math.cos(a) * want; ey = by + Math.sin(a) * want;
      if (ex > ARENA.left - 20 && ex < ARENA.right + 20 && ey > ARENA.top - 20 && ey < ARENA.bottom + 20) break;
    }
    this.espressoSpeed = speed * (want / Math.max(1, Phaser.Math.Distance.Between(ex, ey, bx, by))); // (clamped: same arrival time)
    this.espresso.setPosition(ex, ey).setAlpha(0);
    this.tweens.add({ targets: this.espresso, alpha: 1, duration: 150 });
    this.espresso.setFlipX(bx < ex);
    this.live = true;
  }

  update(_, dtMs) {
    if (this.ended || this.paused || !this.live) return;
    const dt = dtMs / 1000;
    if (this.target) {
      const d = Phaser.Math.Distance.Between(this.heather.x, this.heather.y, this.target.x, this.target.y);
      const stepLen = HEATHER_SPEED * dt;
      if (d <= stepLen) { this.heather.setPosition(this.target.x, this.target.y); this.target = null; }
      else {
        this.heather.x += ((this.target.x - this.heather.x) / d) * stepLen;
        this.heather.y += ((this.target.y - this.heather.y) / d) * stepLen;
      }
    }
    const de = Phaser.Math.Distance.Between(this.espresso.x, this.espresso.y, this.berry.x, this.berry.y);
    const eStep = this.espressoSpeed * dt;
    if (de > eStep) {
      this.espresso.x += ((this.berry.x - this.espresso.x) / de) * eStep;
      this.espresso.y += ((this.berry.y - this.espresso.y) / de) * eStep;
    }
    if (Phaser.Math.Distance.Between(this.heather.x, this.heather.y, this.berry.x, this.berry.y) < 30) return this.saveBerry();
    if (de <= Math.max(eStep, 24)) this.stolen();
  }

  saveBerry() {
    this.live = false;
    this.saved += 1;
    this.n += 1;
    chirp(1 + this.saved / 3);
    this.updateHud();
    this.tweens.add({ targets: this.berry, y: this.berry.y - 40, alpha: 0, duration: 300 });
    this.tweens.add({ targets: this.espresso, alpha: 0, x: this.espresso.x + (this.espresso.x < GAME_WIDTH / 2 ? -80 : 80), duration: 350 }); // she slinks off
    if (this.saved >= BERRIES_TO_WIN) {
      this.banner("All the berries are safe!", { color: "#ff8a9a", size: 28 });
      return this.won("\"My hero! My berries! …Okay, maybe I'm a little bald. But my berries are safe!\"");
    }
    this.banner(this.saved >= BERRIES_TO_WIN - 3 ? "She's getting faster!" : "Saved!", { color: "#9af29a", size: 28, ms: 500 });
    this.time.delayedCall(800, () => this.dropBerry());
  }

  stolen() {
    this.live = false;
    this.n += 1; // (she still speeds up)
    feedbackWrong(this, { subtle: true });
    this.tweens.add({ targets: this.berry, scale: 0, duration: 200 });
    this.banner("Espresso got it!", { color: "#ffb08a", size: 28, ms: 600 });
    if (this.loseHeart()) return this.lost("Espresso ate too many strawberries. Canariana Grande is not amused.");
    this.time.delayedCall(1000, () => this.dropBerry());
  }
}
