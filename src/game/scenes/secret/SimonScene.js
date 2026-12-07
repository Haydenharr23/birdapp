// Lovin (Puffin's secret): the flock flew off and Puffin is heartbroken.
// A light-up memory game: 5 coloured lights around Sad Puffin flash a pattern,
// one light longer every level. Repeat it. Pass all 10 levels and the flock
// flies home to him. A wrong light costs one of 3 hearts (and shows the
// pattern again); lose all 3 and the flock stays away.

import { GAME_WIDTH } from "../../config.js";
import { FONT } from "../../ui/Common.js";
import { miniBirdKey } from "../../ui/SecretGames.js";
import { sadPuffinKey } from "../../ui/PetArt.js";
import { boardPool } from "../../ui/Pieces.js";
import { feedbackWrong } from "../../ui/Feedback.js";
import { chirp, note } from "../../ui/Sfx.js";
import SecretScene from "./SecretScene.js";

export const SIMON_LEVELS = 10;
const LIGHTS = [
  { color: 0xe84a5a, lit: 0xff9aa6, f: 523 },
  { color: 0xf2b81a, lit: 0xffe68a, f: 587 },
  { color: 0x4ab85a, lit: 0xa6f2b0, f: 659 },
  { color: 0x3a8ae8, lit: 0x9ac8ff, f: 784 },
  { color: 0xa64ad8, lit: 0xdcaaff, f: 880 },
];
const CX = GAME_WIDTH / 2;
const CY = 470;
const RING = 140;

export default class SimonScene extends SecretScene {
  constructor() { super("SimonScene"); this.defaultSecret = "puffin"; }

  create() {
    this.frame("Lovin", { bg: 0x1a2236, sub: "Repeat the lights to call the flock home" });
    this.addHearts(3);
    this.levelText = this.add.text(CX, 160, "", { fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: "#f3ead8" }).setOrigin(0.5);
    this.say = this.add.text(CX, 196, "", { fontFamily: FONT, fontSize: "15px", color: "#c8d4ea" }).setOrigin(0.5);
    // Sad Puffin in the middle
    this.puffin = this.add.image(CX, CY, sadPuffinKey(this) ?? miniBirdKey(this, { bird: "Puffin", emoji: "🥺", tint: "#8ab0e8" }));
    this.puffin.setScale(Math.min(150 / this.puffin.width, 150 / this.puffin.height));
    this.tweens.add({ targets: this.puffin, y: CY + 6, duration: 1400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    // the five lights
    this.lights = LIGHTS.map((L, i) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / LIGHTS.length;
      const x = CX + Math.cos(a) * RING, y = CY + Math.sin(a) * RING;
      const glow = this.add.circle(x, y, 54, L.lit, 0.0);
      const c = this.add.circle(x, y, 42, L.color).setStrokeStyle(5, 0x0d0b08).setInteractive({ useHandCursor: true });
      c.on("pointerdown", () => this.press(i));
      return { c, glow, ...L };
    });
    this.pattern = [];
    this.level = 0;
    this.nextLevel();
  }

  async nextLevel() {
    this.level += 1;
    if (this.level > SIMON_LEVELS) return this.flockReturns();
    this.pattern.push(Math.floor(Math.random() * LIGHTS.length));
    this.levelText.setText(`Level ${this.level} / ${SIMON_LEVELS}`);
    await this.showPattern();
  }

  async showPattern() {
    this.listening = false;
    this.say.setText("Watch…");
    await this.wait(700);
    const gap = Math.max(260, 560 - this.level * 26); // a little quicker every level
    for (const i of this.pattern) {
      if (this.ended || !this.scene.isActive()) return;
      this.flash(i, gap * 0.75);
      await this.wait(gap);
    }
    this.step = 0;
    this.listening = true;
    this.say.setText("Your turn!");
  }

  flash(i, ms = 300) {
    const L = this.lights[i];
    note(L.f, ms / 1000);
    L.c.setFillStyle(L.lit);
    L.glow.setAlpha(0.6);
    this.time.delayedCall(ms, () => { L.c.setFillStyle(L.color); L.glow.setAlpha(0); });
  }

  press(i) {
    if (!this.listening || this.ended || this.paused) return;
    this.flash(i, 220);
    if (this.pattern[this.step] !== i) {
      this.listening = false;
      feedbackWrong(this, { subtle: true });
      if (this.loseHeart()) {
        this.say.setText("The flock stayed away…");
        return this.lost("Puffin's flock is still out there. Try calling them again.");
      }
      this.say.setText("Not quite… watch again.");
      this.time.delayedCall(900, () => this.showPattern());
      return;
    }
    this.step += 1;
    if (this.step >= this.pattern.length) {
      this.listening = false;
      chirp(1 + this.level / 2);
      this.say.setText(this.level === SIMON_LEVELS ? "That's everyone!" : "A friend heard you!");
      this.friendFlies(this.level);
      this.time.delayedCall(900, () => this.nextLevel());
    }
  }

  /** One of the flock flies back in and perches near Puffin. */
  friendFlies(n) {
    const keys = boardPool().map((i) => i.key).filter((k) => this.textures.exists(k));
    const key = keys.length ? keys[n % keys.length] : miniBirdKey(this, { bird: "Heather" });
    const a = Math.PI * 0.15 + (n / SIMON_LEVELS) * Math.PI * 0.7;
    const tx = CX + Math.cos(a) * 170 * (n % 2 ? 1 : -1), ty = 700 + (n % 3) * 30;
    const b = this.add.image(n % 2 ? GAME_WIDTH + 60 : -60, 620, key).setDepth(5);
    b.setScale(Math.min(56 / b.width, 56 / b.height)).setFlipX(n % 2 === 1);
    this.tweens.add({ targets: b, x: tx, y: ty, duration: 600, ease: "Quad.easeOut" });
  }

  flockReturns() {
    this.levelText.setText("The flock is home!");
    this.say.setText("");
    // Puffin perks right up
    const happy = miniBirdKey(this, { secret: "secret:puffin-1", bird: "Puffin", emoji: "🐧", tint: "#f2d16b" }); // Lovin
    this.puffin.setTexture(happy);
    this.puffin.setScale(Math.min(150 / this.puffin.width, 150 / this.puffin.height));
    this.tweens.add({ targets: this.puffin, angle: { from: -10, to: 10 }, duration: 160, yoyo: true, repeat: 5 });
    this.won("Puffin is surrounded by his flock again, and he's never been happier.");
  }
}
