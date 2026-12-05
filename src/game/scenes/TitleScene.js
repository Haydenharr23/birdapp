// The start-up title screen: "Falling Feathers", Heather, and three buttons —
// Play (the game menu), Quick shuffle (all four games) and Settings.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH, GAME_HEIGHT } from "../config.js";
import { FONT, addButton } from "../ui/Common.js";
import { BACKDROP_COLORS, addPastelBackdrop, currentBackdropColor, tone } from "../ui/Backdrop.js";
import { openSettingsPanel } from "../ui/SettingsPanel.js";
import { startQuickGame } from "../ui/QuickGame.js";

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super("TitleScene");
  }

  create() {
    const cx = GAME_WIDTH / 2;
    addPastelBackdrop(this);

    // Feathers drifting down behind everything
    this.feathers = Array.from({ length: 16 }, () => ({
      x: Math.random() * GAME_WIDTH,
      y: Math.random() * GAME_HEIGHT,
      speed: 20 + Math.random() * 30,
      sway: Math.random() * Math.PI * 2,
      size: 14 + Math.random() * 16,
      color: BACKDROP_COLORS[Math.floor(Math.random() * BACKDROP_COLORS.length)].color,
    }));
    this.featherLayer = this.add.graphics();

    // Title
    this.title = this.add.text(cx, 150, "Falling\nFeathers", {
      fontFamily: FONT, fontSize: "56px", fontStyle: "bold", color: COLORS.ink,
      align: "center", lineSpacing: -6, stroke: "#ffffff", strokeThickness: 8,
    }).setOrigin(0.5);
    this.add.text(cx, 262, "Four little bird games", {
      fontFamily: FONT, fontSize: "17px", color: COLORS.inkSoft,
    }).setOrigin(0.5);

    // Heather, bobbing gently
    this.heather = this.add.image(cx, 400, "heather").setDisplaySize(170, 170);

    // Buttons
    addButton(this, cx, 560, "▶  Play", () => this.scene.start("HomeScene"), { primary: true, fontSize: 26 });
    addButton(this, cx, 640, "⚡ Quick shuffle", () => startQuickGame(this, "all"), { fontSize: 19 });
    this.add.text(cx, 680, "All four games, back to back", {
      fontFamily: FONT, fontSize: "13px", color: COLORS.inkSoft,
    }).setOrigin(0.5);
    addButton(this, cx, 736, "⚙ Settings", () => openSettingsPanel(this), { fontSize: 17 });
  }

  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    this.heather.y = 400 + Math.sin(time / 600) * 10;
    this.heather.setAngle(Math.sin(time / 900) * 4);

    // Feathers (one that matches the background colour exactly is drawn darker, so it still shows)
    const g = this.featherLayer;
    g.clear();
    const bg = currentBackdropColor();
    for (const f of this.feathers) {
      f.y += f.speed * dt;
      f.sway += dt;
      if (f.y > GAME_HEIGHT + 20) {
        f.y = -20;
        f.x = Math.random() * GAME_WIDTH;
      }
      const x = f.x + Math.sin(f.sway) * 18;
      g.fillStyle(f.color === bg ? tone(f.color, 0.6) : f.color, 0.9);
      g.fillEllipse(x, f.y, f.size * 0.38, f.size);
      g.lineStyle(1.5, 0x3d3529, 0.35);
      g.strokeEllipse(x, f.y, f.size * 0.38, f.size);
      g.lineStyle(1.2, 0xffffff, 0.9);
      g.lineBetween(x, f.y - f.size * 0.45, x, f.y + f.size * 0.5);
    }
  }
}
