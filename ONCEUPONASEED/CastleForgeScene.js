// Level 1's room, the Armory: mend the blacksmith's sword. Kinks glow hot
// along the blade: tap each one while it's still glowing to hammer it flat.
// A kink that cools before it's struck, or a strike on a straight part of the
// blade, costs a heart. Hammer out 12 kinks to free the blacksmith.

import Phaser from "phaser";
import { GAME_WIDTH as W } from "../src/game/config.js";
import { FONT } from "../src/game/ui/Common.js";
import { boom, tock, warn } from "../src/game/ui/Sfx.js";
import CastleBase, { SERIF, addChar } from "./CastleBase.js";

export const KINKS_TO_WIN = 12;
const BLADE = { x: 46, y: 420, w: 270, h: 46 };

export default class CastleForgeScene extends CastleBase {
  constructor() { super("CastleForgeScene"); }

  create() {
    this.frame("The Armory", { bg: 0x1e1410, sub: "Tap each glowing kink before it cooleth, to hammer the blade straight" });
    this.addHearts(3);
    // the forge glowing behind
    const g = this.add.graphics();
    g.fillStyle(0x3a2418, 1).fillRect(0, 140, W, 700);
    g.fillStyle(0x2a1a10, 1).fillRoundedRect(30, 170, W - 60, 150, 16);
    const fire = this.add.ellipse(W / 2, 290, 220, 60, 0xff7a2a, 0.7);
    this.tweens.add({ targets: fire, scaleY: 1.3, alpha: 0.5, duration: 400, yoyo: true, repeat: -1 });
    this.add.ellipse(W / 2, 296, 140, 30, 0xfff0a0, 0.8);
    // racks of weapons
    for (let k = 0; k < 6; k++) this.add.text(44 + k * 60, 200, ["🗡️", "🪓", "🛡️", "⚔️", "🔱", "🏹"][k], { fontSize: "30px" }).setOrigin(0.5).setAlpha(0.8);
    // the anvil
    g.fillStyle(0x2e2e34, 1).fillRect(90, 480, 210, 40).fillRect(140, 520, 110, 70).fillRect(110, 590, 170, 26);
    g.fillStyle(0x45454e, 1).fillTriangle(300, 480, 350, 480, 300, 505);
    // the trapped blacksmith, watching
    this.smith = addChar(this, "blacksmith", W - 70, 640, 100);
    const bars = this.add.graphics();
    bars.lineStyle(5, 0x3a3a40, 1);
    for (let x = -50; x <= 50; x += 16) bars.lineBetween(W - 70 + x, 580, W - 70 + x, 700);
    this.add.text(84, 650, "\"Strike true, good knight!\"", { fontFamily: SERIF, fontSize: "15px", fontStyle: "italic", color: "#f4e4c1", wordWrap: { width: 200 } });
    // the sword
    this.blade = this.add.graphics();
    this.drawSword();
    this.kinks = [];
    this.fixed = 0;
    this.countText = this.add.text(W / 2, 760, "", { fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#f4e4c1" }).setOrigin(0.5);
    this.updateCount();
    this.hammer = this.add.text(0, 0, "🔨", { fontSize: "48px" }).setOrigin(0.3, 0.8).setVisible(false).setDepth(20);
    this.input.on("pointerdown", (p) => this.strike(p.x, p.y));
    this.banner("Mend the sword!", { size: 34, ms: 900 });
    this.time.delayedCall(1300, () => { this.running = true; this.spawnKink(); });
  }

  drawSword() {
    const g = this.blade, b = BLADE;
    g.clear();
    g.fillStyle(0xcfd6de, 1).fillRect(b.x, b.y, b.w, b.h);
    g.fillTriangle(b.x + b.w, b.y, b.x + b.w + 40, b.y + b.h / 2, b.x + b.w, b.y + b.h);
    g.fillStyle(0xe8eef4, 1).fillRect(b.x, b.y + 6, b.w, 8);
    g.lineStyle(2, 0x5a6470, 1).strokeRect(b.x, b.y, b.w, b.h);
    g.fillStyle(0xb8862a, 1).fillRect(b.x - 14, b.y - 18, 14, b.h + 36); // the crossguard
    g.fillStyle(0x6a3a1a, 1).fillRect(b.x - 54, b.y + 10, 40, b.h - 20); // the grip
    g.fillStyle(0xe8b84a, 1).fillCircle(b.x - 58, b.y + b.h / 2, 10); // the pommel
  }

  updateCount() { this.countText.setText(`Kinks hammered: ${this.fixed} / ${this.diff.kinks ?? KINKS_TO_WIN}`); }

  spawnKink() {
    if (!this.running || this.ended) return;
    const prog = this.fixed / (this.diff.kinks ?? KINKS_TO_WIN);
    const life = Phaser.Math.Linear(2.25, 1.2, prog) * this.diff.time; // seconds it stays hot (a tad shorter than it used to be)
    let x;
    for (let tries = 0; tries < 10; tries++) {
      x = BLADE.x + 20 + Math.random() * (BLADE.w - 40);
      if (this.kinks.every((k) => Math.abs(k.x - x) > 46)) break;
    }
    const y = BLADE.y + BLADE.h / 2;
    const glow = this.add.ellipse(x, y, 40, 54, 0xff7a2a, 0.95).setDepth(5);
    const core = this.add.ellipse(x, y, 18, 30, 0xfff0a0, 1).setDepth(6);
    const bump = this.add.triangle(x, BLADE.y - 6, -14, 8, 14, 8, 0, -10, 0xff9a4a).setDepth(5);
    const k = { x, y, glow, core, bump, life, left: life };
    this.kinks.push(k);
    this.tweens.add({ targets: [glow], scale: 1.15, duration: 250, yoyo: true, repeat: -1 });
    // the next one: sooner as you go, and sometimes two at once
    const gap = Phaser.Math.Linear(1300, 640, prog) * this.diff.time; // (a little quicker than before)
    this.time.delayedCall(gap, () => this.spawnKink());
  }

  update(_, ms) {
    if (!this.running || this.ended || this.paused) return;
    const dt = ms / 1000;
    for (const k of [...this.kinks]) {
      k.left -= dt;
      const f = Math.max(0, k.left / k.life);
      const col = Phaser.Display.Color.Interpolate.ColorWithColor({ r: 120, g: 120, b: 130 }, { r: 255, g: 122, b: 42 }, 100, f * 100);
      k.glow.setFillStyle(Phaser.Display.Color.GetColor(col.r, col.g, col.b), 0.5 + f * 0.45);
      k.core.setAlpha(f);
      if (k.left <= 0) {
        this.removeKink(k);
        warn();
        this.banner("It cooled!", { size: 26, y: 360, ms: 500, color: "#9ab" });
        if (this.loseHeart()) this.fail();
      }
    }
  }

  removeKink(k) {
    [k.glow, k.core, k.bump].forEach((o) => o.destroy());
    this.kinks = this.kinks.filter((x) => x !== k);
  }

  strike(x, y) {
    if (!this.running || this.ended || this.paused || y < 130) return;
    // the hammer comes down where you tapped
    this.hammer.setPosition(x, y).setVisible(true).setAngle(-40);
    this.tweens.add({ targets: this.hammer, angle: 10, duration: 90, yoyo: true, onComplete: () => this.hammer.setVisible(false) });
    const onBlade = x > BLADE.x - 10 && x < BLADE.x + BLADE.w + 40 && y > BLADE.y - 50 && y < BLADE.y + BLADE.h + 50;
    if (!onBlade) return;
    const k = this.kinks.find((q) => Math.abs(q.x - x) < 28); // (you have to hit a bit closer)
    if (k) {
      tock();
      for (let s = 0; s < 8; s++) {
        const sp = this.add.circle(k.x, k.y, 3, 0xffd04a).setDepth(10);
        this.tweens.add({ targets: sp, x: k.x + Phaser.Math.Between(-60, 60), y: k.y + Phaser.Math.Between(-70, 10), alpha: 0, duration: 380, onComplete: () => sp.destroy() });
      }
      this.removeKink(k);
      this.fixed += 1;
      this.updateCount();
      this.tweens.add({ targets: this.smith, y: this.smith.y - 12, duration: 120, yoyo: true });
      if (this.fixed >= (this.diff.kinks ?? KINKS_TO_WIN)) this.win();
    } else {
      boom();
      this.banner("Thou hast bent it!", { size: 24, y: 360, ms: 500, color: "#ff8a6a" });
      if (this.loseHeart()) this.fail();
    }
  }

  win() {
    this.running = false;
    this.kinks.forEach((k) => [k.glow, k.core, k.bump].forEach((o) => o.destroy()));
    const shine = this.add.rectangle(BLADE.x, BLADE.y, 30, BLADE.h, 0xffffff, 0.8).setOrigin(0).setDepth(8);
    this.tweens.add({ targets: shine, x: BLADE.x + BLADE.w, alpha: 0, duration: 600 });
    this.victory("The blade is true!", { room: true });
  }

  fail() {
    this.running = false;
    this.defeat("The sword is ruined… The blacksmith sigheth, and hands thee another.");
  }
}
