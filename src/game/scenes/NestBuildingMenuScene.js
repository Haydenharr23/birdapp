// Nest difficulty chooser — opened from the home screen. Each difficulty is a bird.

import Phaser from "phaser";
import { COLORS, DIFFICULTIES, GAME_WIDTH } from "../config.js";
import { addButton, addHomeButton } from "../ui/Common.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { addPastelBackdrop } from "../ui/Backdrop.js";

const FONT = "system-ui, sans-serif";
const CARD_W = GAME_WIDTH - 48;
const CARD_H = 104;
const CARD_GAP = 16;

export default class NestBuildingMenuScene extends Phaser.Scene {
  constructor() {
    super("NestBuildingMenuScene");
  }

  create() {
    const cx = GAME_WIDTH / 2;
    addPastelBackdrop(this);
    addHomeButton(this, () => this.scene.start("HomeScene"));

    this.add.text(cx, 80, "NEST BUILDING", {
      fontFamily: FONT, fontSize: "36px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);
    this.add.text(cx, 132, "Choose your bird", {
      fontFamily: FONT, fontSize: "20px", color: COLORS.inkSoft,
    }).setOrigin(0.5);

    const top = 186;
    DIFFICULTIES.forEach((d, i) => this.addCard(d, cx, top + i * (CARD_H + CARD_GAP) + CARD_H / 2));

    // Quick game: a random bird every level
    const below = top + DIFFICULTIES.length * (CARD_H + CARD_GAP) + 18;
    addButton(this, cx, below + 6, "⚡ Quick game", () => startQuickGame(this, "nest"), { primary: true, fontSize: 19 });
    this.add.text(cx, below + 44, "A random bird every level", {
      fontFamily: FONT, fontSize: "13px", color: COLORS.inkSoft,
    }).setOrigin(0.5);
  }

  addCard(d, cx, cy) {
    const left = cx - CARD_W / 2;
    const card = this.add.graphics();
    const draw = (hover) => {
      card.clear();
      card.fillStyle(hover ? 0x4a4030 : COLORS.boardBg, 1);
      card.fillRoundedRect(left, cy - CARD_H / 2, CARD_W, CARD_H, 16);
      card.lineStyle(3, d.color, hover ? 1 : 0.6);
      card.strokeRoundedRect(left, cy - CARD_H / 2, CARD_W, CARD_H, 16);
    };
    draw(false);

    // Placeholder bird badge (swap for real bird art later)
    this.add.circle(left + 46, cy, 26, d.color);
    this.add.text(left + 46, cy, d.bird[0], {
      fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color: "#1d1a14",
    }).setOrigin(0.5);

    this.add.text(left + 88, cy - 26, d.bird, {
      fontFamily: FONT, fontSize: "24px", fontStyle: "bold", color: COLORS.text,
    }).setOrigin(0, 0.5);
    this.add.text(left + 88, cy + 4, d.hints ? d.level : `${d.level} · no hints`, {
      fontFamily: FONT, fontSize: "16px", color: Phaser.Display.Color.IntegerToColor(d.color).rgba,
    }).setOrigin(0, 0.5);
    const rule = d.missPenalty
      ? `${d.boardSize}×${d.boardSize} · Reach ${d.target} · 1/combo · −${d.missPenalty}/miss`
      : `${d.boardSize}×${d.boardSize} board · Reach ${d.target} · 1 point/square`;
    this.add.text(left + 88, cy + 28, rule, {
      fontFamily: FONT, fontSize: "14px", color: COLORS.muted,
    }).setOrigin(0, 0.5);

    // Whole card is the button
    this.add.zone(cx, cy, CARD_W, CARD_H).setInteractive({ useHandCursor: true })
      .on("pointerover", () => draw(true))
      .on("pointerout", () => draw(false))
      .on("pointerup", () => {
        this.registry.set("difficulty", d.id);
        this.scene.start("NestBuildingScene", { difficulty: d.id });
      });
  }
}
