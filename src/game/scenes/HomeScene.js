// The home screen: pick one of the three games.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import { FONT } from "../ui/Common.js";

const CARD_W = GAME_WIDTH - 48;
const CARD_H = 150;
const CARD_GAP = 22;

const GAMES = [
  { scene: "MenuScene", title: "Nest", blurb: "Move pieces, build combos,\nand keep the wind away.", color: 0x8cc66d, icon: "nest" },
  { scene: "SudokuScene", title: "Sudoku", blurb: "The classic 9×9\nnumber puzzle.", color: 0x6fb3d9, icon: "sudoku" },
  { scene: "PairingScene", title: "Pairing", blurb: "Put one bird by every cage.\nNo two birds can touch.", color: 0xe0735a, icon: "pairing" },
];

export default class HomeScene extends Phaser.Scene {
  constructor() {
    super("HomeScene");
  }

  create() {
    const cx = GAME_WIDTH / 2;
    this.add.text(cx, 84, "Choose a game", {
      fontFamily: FONT, fontSize: "32px", fontStyle: "bold", color: COLORS.text,
    }).setOrigin(0.5);

    const top = 150;
    GAMES.forEach((g, i) => this.addCard(g, cx, top + i * (CARD_H + CARD_GAP) + CARD_H / 2));
  }

  addCard(game, cx, cy) {
    const left = cx - CARD_W / 2;
    const card = this.add.graphics();
    const draw = (hover) => {
      card.clear();
      card.fillStyle(hover ? 0x4a4030 : COLORS.boardBg, 1);
      card.fillRoundedRect(left, cy - CARD_H / 2, CARD_W, CARD_H, 18);
      card.lineStyle(3, game.color, hover ? 1 : 0.6);
      card.strokeRoundedRect(left, cy - CARD_H / 2, CARD_W, CARD_H, 18);
    };
    draw(false);

    this.drawIcon(game.icon, left + 70, cy, game.color);

    this.add.text(left + 132, cy - 30, game.title, {
      fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: COLORS.text,
    }).setOrigin(0, 0.5);
    this.add.text(left + 132, cy + 18, game.blurb, {
      fontFamily: FONT, fontSize: "15px", color: COLORS.muted, lineSpacing: 4,
    }).setOrigin(0, 0.5);

    this.add.zone(cx, cy, CARD_W, CARD_H).setInteractive({ useHandCursor: true })
      .on("pointerover", () => draw(true))
      .on("pointerout", () => draw(false))
      .on("pointerup", () => this.scene.start(game.scene));
  }

  drawIcon(kind, x, y, color) {
    if (kind === "nest") {
      // 2×2 of the real piece tiles
      const types = ["X", "O", "L", "T"];
      types.forEach((t, i) => {
        this.add.image(x - 21 + (i % 2) * 42, y - 21 + Math.floor(i / 2) * 42, `piece-${t}`).setDisplaySize(40, 40);
      });
    } else if (kind === "sudoku") {
      const g = this.add.graphics();
      const size = 84;
      g.fillStyle(0xefe6d2, 1);
      g.fillRoundedRect(x - size / 2, y - size / 2, size, size, 8);
      g.lineStyle(1, 0x8a7e66, 1);
      for (let k = 1; k < 9; k++) {
        const p = -size / 2 + (size / 9) * k;
        g.lineBetween(x + p, y - size / 2, x + p, y + size / 2);
        g.lineBetween(x - size / 2, y + p, x + size / 2, y + p);
      }
      g.lineStyle(3, 0x3a3226, 1);
      for (let k = 1; k < 3; k++) {
        const p = -size / 2 + (size / 3) * k;
        g.lineBetween(x + p, y - size / 2, x + p, y + size / 2);
        g.lineBetween(x - size / 2, y + p, x + size / 2, y + p);
      }
      this.add.text(x, y, "9", { fontFamily: FONT, fontSize: "34px", fontStyle: "bold", color: "#2b5d80" }).setOrigin(0.5);
    } else {
      // Mini 3×3 pairing board: cages with a bird beside each (birds don't touch)
      const cell = 28;
      const layout = ["cage", "bird", "", "", "", "", "", "bird", "cage"];
      const g = this.add.graphics();
      layout.forEach((v, k) => {
        const cx = x - cell + (k % 3) * cell;
        const cy = y - cell + Math.floor(k / 3) * cell;
        g.fillStyle(0xd9cfa8, 1);
        g.fillRect(cx - cell / 2 + 1, cy - cell / 2 + 1, cell - 2, cell - 2);
        if (v) this.add.image(cx, cy, `pairing-${v}`).setDisplaySize(cell - 2, cell - 2);
      });
    }
  }
}
