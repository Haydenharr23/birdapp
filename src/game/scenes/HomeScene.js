// The home screen. Each game is a card: icon + title on top (tap to play),
// and a strip underneath with that game's settings:
//   Nest Building — the four birds (tap one to start that bird directly)
//   Birddoku — board size 7×7 … 12×12
//   Preening — board size 7×7 … 12×12
// Every strip ends with a ⚡ button: a Quick game that shuffles just that game.
// Below the cards: Quick game, and the background colour picker.
// The cards are a darker shade of whatever the background is showing (so they
// follow it as it rotates), with a black outline.

import Phaser from "phaser";
import { COLORS, DIFFICULTIES, GAME_WIDTH } from "../config.js";
import { FONT, addButton } from "../ui/Common.js";
import { PUZZLE_SIZES, getSettings, setSetting } from "../ui/Settings.js";
import { startQuickGame } from "../ui/QuickGame.js";
import {
  BACKDROP_COLORS, SHADES, addPastelBackdrop, currentBackdropColor, getBackdropChoice, setBackdropChoice, shade,
} from "../ui/Backdrop.js";

// Card colours, as multiples of the current background colour (shared with the Preening board)
const HEADER_SHADE = SHADES.card;
const HEADER_HOVER = SHADES.cardHover;
const STRIP_SHADE = SHADES.strip;
const CHIP_SHADE = SHADES.chip;
const ON_CARD = "#ffffff"; // text on the cards
const ON_CARD_SOFT = "#f1ece2";

const CARD_W = GAME_WIDTH - 40;
const HEADER_H = 100; // title + picture
const STRIP_H = 52; // settings strip
const CARD_H = HEADER_H + STRIP_H;
const CARD_GAP = 12;
const LEFT = (GAME_WIDTH - CARD_W) / 2;

const GAMES = [
  { id: "nest", scene: "MenuScene", title: "Nest Building", blurb: "Move pieces, build combos,\nand keep the wind away.", color: 0x8cc66d },
  { id: "birddoku", scene: "BirddokuScene", title: "Birddoku", blurb: "One bird in every row,\ncolumn and color.", color: 0x6fb3d9, sizeKey: "birddokuSize" },
  { id: "preening", scene: "PreeningScene", title: "Preening", blurb: "Put one bird by every cage.\nNo two birds can touch.", color: 0xe0735a, sizeKey: "preeningSize" },
];

export default class HomeScene extends Phaser.Scene {
  constructor() {
    super("HomeScene");
  }

  create() {
    const cx = GAME_WIDTH / 2;
    addPastelBackdrop(this);
    this.repaints = []; // card / chip painters that depend on the background colour
    this.lastBackdrop = null;
    this.add.text(cx, 40, "Falling Feathers", {
      fontFamily: FONT, fontSize: "32px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);
    this.add.text(cx, 74, "Choose a game", {
      fontFamily: FONT, fontSize: "15px", color: COLORS.inkSoft,
    }).setOrigin(0.5);

    const top = 98;
    GAMES.forEach((g, i) => this.addCard(g, top + i * (CARD_H + CARD_GAP)));

    const below = top + GAMES.length * (CARD_H + CARD_GAP) + 22;
    addButton(this, cx, below, "⚡ Quick game", () => startQuickGame(this, "all"), { primary: true, fontSize: 20 });
    this.add.text(cx, below + 38, "Random levels from all three games, back to back", {
      fontFamily: FONT, fontSize: "13px", color: COLORS.inkSoft,
    }).setOrigin(0.5);

    this.addBackdropPicker(below + 88);
  }

  // ---------- game cards ----------

  addCard(game, top) {
    const card = this.add.graphics();
    let hover = false;
    const draw = (bg) => {
      card.clear();
      // Header (tap to play) — a darker shade of the background
      card.fillStyle(shade(bg, hover ? HEADER_HOVER : HEADER_SHADE), 1);
      card.fillRoundedRect(LEFT, top, CARD_W, CARD_H, 18);
      // Settings strip: darker still, along the bottom
      card.fillStyle(shade(bg, STRIP_SHADE), 1);
      card.fillRoundedRect(LEFT, top + HEADER_H, CARD_W, STRIP_H, { tl: 0, tr: 0, bl: 18, br: 18 });
      card.lineStyle(1.5, 0x000000, 0.35);
      card.lineBetween(LEFT, top + HEADER_H, LEFT + CARD_W, top + HEADER_H);
      // Black outline
      card.lineStyle(3, 0x000000, 1);
      card.strokeRoundedRect(LEFT, top, CARD_W, CARD_H, 18);
    };
    this.repaints.push(draw);

    const midY = top + HEADER_H / 2;
    this.add.image(LEFT + 56, midY, `icon-${game.id}`).setDisplaySize(80, 80);
    this.add.text(LEFT + 110, midY - 22, game.title, {
      fontFamily: FONT, fontSize: "25px", fontStyle: "bold", color: ON_CARD,
    }).setOrigin(0, 0.5);
    this.add.text(LEFT + 110, midY + 16, game.blurb, {
      fontFamily: FONT, fontSize: "14px", color: ON_CARD_SOFT, lineSpacing: 3,
    }).setOrigin(0, 0.5);

    // Only the header starts the game, so the strip's buttons don't
    this.add.zone(LEFT + CARD_W / 2, midY, CARD_W, HEADER_H).setInteractive({ useHandCursor: true })
      .on("pointerover", () => { hover = true; draw(currentBackdropColor()); })
      .on("pointerout", () => { hover = false; draw(currentBackdropColor()); })
      .on("pointerup", () => this.scene.start(game.scene));

    const stripY = top + HEADER_H + STRIP_H / 2;
    if (game.sizeKey) this.addSizeChips(game.sizeKey, stripY);
    else this.addBirdChips(stripY);
    this.addQuickChip(game.id, stripY);
  }

  /** ⚡ at the end of the strip: Quick game for just this game. */
  addQuickChip(pool, y) {
    const w = 36;
    const x = LEFT + CARD_W - 12 - w / 2;
    const g = this.add.graphics();
    g.fillStyle(0xf2d16b, 1);
    g.fillRoundedRect(x - w / 2, y - 15, w, 30, 10);
    g.lineStyle(1.5, 0x000000, 0.9);
    g.strokeRoundedRect(x - w / 2, y - 15, w, 30, 10);
    this.add.text(x, y, "⚡", { fontFamily: FONT, fontSize: "16px" }).setOrigin(0.5);
    this.add.zone(x, y, w + 4, 34).setInteractive({ useHandCursor: true })
      .on("pointerup", () => startQuickGame(this, pool));
  }

  /** "Size" + chips 7×7 … 12×12; tapping one saves it as that game's board size. */
  addSizeChips(key, y) {
    this.add.text(LEFT + 12, y, "Size", {
      fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: ON_CARD_SOFT,
    }).setOrigin(0, 0.5);
    const chipW = 38;
    const gap = 4;
    const startX = LEFT + 52;
    const chips = PUZZLE_SIZES.map((size, k) => {
      const x = startX + k * (chipW + gap) + chipW / 2;
      const g = this.add.graphics();
      const t = this.add.text(x, y, `${size}×${size}`, {
        fontFamily: FONT, fontSize: "12px", fontStyle: "bold", color: ON_CARD,
      }).setOrigin(0.5);
      const zone = this.add.zone(x, y, chipW, 34).setInteractive({ useHandCursor: true });
      return { size, x, g, t, zone };
    });
    let bg = currentBackdropColor();
    const paint = (newBg = bg) => {
      bg = newBg;
      const current = getSettings()[key];
      for (const c of chips) {
        const on = c.size === current;
        c.g.clear();
        c.g.fillStyle(on ? 0xf2d16b : shade(bg, CHIP_SHADE), 1);
        c.g.fillRoundedRect(c.x - chipW / 2, y - 15, chipW, 30, 10);
        c.g.lineStyle(1.5, 0x000000, on ? 0.9 : 0.4);
        c.g.strokeRoundedRect(c.x - chipW / 2, y - 15, chipW, 30, 10);
        c.t.setColor(on ? "#1d1a14" : ON_CARD);
      }
    };
    chips.forEach((c) => c.zone.on("pointerup", () => { setSetting(key, c.size); paint(); }));
    this.repaints.push(paint);
  }

  /** The four Nest birds; tapping one starts that bird straight away. */
  addBirdChips(y) {
    const gap = 6;
    const room = CARD_W - 24 - 36 - gap; // leave space for the ⚡ button
    const chipW = (room - gap * (DIFFICULTIES.length - 1)) / DIFFICULTIES.length;
    DIFFICULTIES.forEach((d, k) => {
      const x = LEFT + 12 + k * (chipW + gap) + chipW / 2;
      const g = this.add.graphics();
      this.repaints.push((bg) => {
        g.clear();
        g.fillStyle(shade(bg, CHIP_SHADE), 1);
        g.fillRoundedRect(x - chipW / 2, y - 15, chipW, 30, 10);
        g.lineStyle(2, d.color, 1);
        g.strokeRoundedRect(x - chipW / 2, y - 15, chipW, 30, 10);
      });
      this.add.text(x, y, d.bird, {
        fontFamily: FONT, fontSize: "12px", fontStyle: "bold", color: ON_CARD,
      }).setOrigin(0.5);
      this.add.zone(x, y, chipW, 34).setInteractive({ useHandCursor: true })
        .on("pointerup", () => {
          this.registry.set("difficulty", d.id);
          this.scene.start("GameScene", { difficulty: d.id });
        });
    });
  }

  // ---------- background picker ----------

  /** Swatches: "rotate" (default) plus each pastel as a fixed colour. */
  addBackdropPicker(y) {
    const cx = GAME_WIDTH / 2;
    this.add.text(cx, y, "Background", {
      fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);

    const options = ["rotate", ...BACKDROP_COLORS.map((_, k) => k)];
    const r = 17;
    const gap = 12;
    const startX = cx - ((options.length - 1) * (2 * r + gap)) / 2;
    const rowY = y + 36;
    const xOf = (k) => startX + k * (2 * r + gap);

    options.forEach((opt, k) => {
      const x = xOf(k);
      const g = this.add.graphics();
      if (opt === "rotate") {
        // A little pie of every colour = "rotate through them all"
        const n = BACKDROP_COLORS.length;
        BACKDROP_COLORS.forEach((c, j) => {
          g.fillStyle(c.color, 1);
          g.beginPath();
          g.slice(x, rowY, r, (j / n) * Math.PI * 2 - Math.PI / 2, ((j + 1) / n) * Math.PI * 2 - Math.PI / 2, false);
          g.fillPath();
        });
      } else {
        g.fillStyle(BACKDROP_COLORS[opt].color, 1);
        g.fillCircle(x, rowY, r);
      }
      g.lineStyle(1.5, 0x3d3529, 0.35);
      g.strokeCircle(x, rowY, r);
      if (opt === "rotate") {
        this.add.text(x, rowY, "↻", { fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: COLORS.ink }).setOrigin(0.5);
      }
      this.add.zone(x, rowY, 2 * r + 6, 2 * r + 6).setInteractive({ useHandCursor: true })
        .on("pointerup", () => { setBackdropChoice(opt); paint(); });
    });

    const ring = this.add.graphics();
    const label = this.add.text(cx, rowY + 32, "", {
      fontFamily: FONT, fontSize: "12px", color: COLORS.inkSoft,
    }).setOrigin(0.5);

    const paint = () => {
      const current = getBackdropChoice();
      const k = Math.max(0, options.indexOf(current));
      ring.clear();
      ring.lineStyle(3, 0x3d3529, 1);
      ring.strokeCircle(xOf(k), rowY, r + 5);
      label.setText(current === "rotate" ? "Rotating through all colors" : BACKDROP_COLORS[current]?.name ?? "");
    };
    paint();
  }

  /** Repaint the cards whenever the background colour changes. */
  update() {
    const bg = currentBackdropColor();
    if (bg === this.lastBackdrop) return;
    this.lastBackdrop = bg;
    this.repaints.forEach((paint) => paint(bg));
  }
}
