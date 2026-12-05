// The home screen. Each game is a card: icon + title on top (tap to play),
// and a strip underneath with that game's settings:
//   Nest Building — the four birds (tap one to start that bird directly)
//   Birddoku — board size 7×7 … 12×12
//   Preening — board size 7×7 … 12×12
//   Cage Round Up — the four bird levels (tap one to start it directly)
//   Seed Rush — level 1 … 3
// Every strip ends with a ⚡ button: a Quick game that shuffles just that game.
// Below the cards: Quick game, and ⚙ Settings (sound effects, music, background colour).
// The cards are a darker shade of whatever the background is showing (so they
// follow it as it rotates), with a black outline.

import Phaser from "phaser";
import { COLORS, DIFFICULTIES, GAME_WIDTH, GAME_HEIGHT } from "../config.js";
import { FONT, addButton, addHomeButton } from "../ui/Common.js";
import { PUZZLE_SIZES, getSettings, setSetting } from "../ui/Settings.js";
import { LEVELS as ROUNDUP_LEVELS } from "../logic/CageRoundUp.js";
import { LEVELS as SEED_RUSH_LEVELS } from "../logic/SeedRush.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { openSettingsPanel } from "../ui/SettingsPanel.js";
import {
  SHADES, addPastelBackdrop, currentBackdropColor, tone,
} from "../ui/Backdrop.js";

// Card colours: target brightnesses for the current background colour (shared with the Preening board)
const HEADER_SHADE = SHADES.card;
const HEADER_HOVER = SHADES.cardHover;
const STRIP_SHADE = SHADES.strip;
const CHIP_SHADE = SHADES.chip;
const ON_CARD = "#ffffff"; // text on the cards
const ON_CARD_SOFT = "#f1ece2";

const CARD_W = GAME_WIDTH - 40;
const HEADER_H = 70; // title + picture
const STRIP_H = 40; // settings strip
const CARD_H = HEADER_H + STRIP_H;
const CARD_GAP = 8;
const ICON = 54;
const LEFT = (GAME_WIDTH - CARD_W) / 2;

const sizeChips = (key) => ({ label: "Size", key, values: PUZZLE_SIZES, text: (n) => `${n}×${n}` });

const GAMES = [
  { id: "nest", icon: "icon-nest-building", scene: "NestBuildingMenuScene", title: "Nest Building", blurb: "Move pieces, build combos,\nand keep the wind away.", birds: DIFFICULTIES },
  { id: "birddoku", icon: "icon-birddoku", scene: "BirddokuScene", title: "Birddoku", blurb: "One bird in every row,\ncolumn and color.", chips: sizeChips("birddokuSize") },
  { id: "preening", icon: "icon-preening", scene: "PreeningScene", title: "Preening", blurb: "Put one bird by every cage.\nNo two birds can touch.", chips: sizeChips("preeningSize") },
  {
    id: "roundup", icon: "icon-cage-round-up", scene: "CageRoundUpScene", title: "Cage Round Up", blurb: "Tap to flap Heather through\nthe branches, home to her cage.",
    birds: ROUNDUP_LEVELS,
  },
  {
    id: "seedrush", icon: "icon-seed-rush", scene: "SeedRushScene", title: "Seed Rush", blurb: "Swap treats to line up 3 or more.\nCascades, shredders and bombs!",
    chips: { label: "Level", key: "seedRushLevel", values: SEED_RUSH_LEVELS.map((l) => l.level), text: (n) => String(n) },
  },
];

export default class HomeScene extends Phaser.Scene {
  constructor() {
    super("HomeScene");
  }

  create() {
    const cx = GAME_WIDTH / 2;
    addPastelBackdrop(this);
    addHomeButton(this, () => this.scene.start("TitleScene"), "‹ Title");
    this.repaints = []; // card / chip painters that depend on the background colour
    this.lastBackdrop = null;
    this.add.text(cx, 36, "Falling Feathers", {
      fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);
    this.add.text(cx, 62, "Choose a game", {
      fontFamily: FONT, fontSize: "14px", color: COLORS.inkSoft,
    }).setOrigin(0.5);

    const top = 84;
    GAMES.forEach((g, i) => this.addCard(g, top + i * (CARD_H + CARD_GAP)));

    const below = top + GAMES.length * (CARD_H + CARD_GAP) + 18;
    addButton(this, cx, below, "⚡ Quick game", () => startQuickGame(this, "all"), { primary: true, fontSize: 20 });
    this.add.text(cx, below + 34, "Random levels from all five games, back to back", {
      fontFamily: FONT, fontSize: "13px", color: COLORS.inkSoft,
    }).setOrigin(0.5);

    this.addSettingsButton(below + 62);
  }

  // ---------- game cards ----------

  addCard(game, top) {
    const card = this.add.graphics();
    let hover = false;
    const draw = (bg) => {
      card.clear();
      // Header (tap to play) — a darker shade of the background
      card.fillStyle(tone(bg, hover ? HEADER_HOVER : HEADER_SHADE), 1);
      card.fillRoundedRect(LEFT, top, CARD_W, CARD_H, 18);
      // Settings strip: darker still, along the bottom
      card.fillStyle(tone(bg, STRIP_SHADE), 1);
      card.fillRoundedRect(LEFT, top + HEADER_H, CARD_W, STRIP_H, { tl: 0, tr: 0, bl: 18, br: 18 });
      card.lineStyle(1.5, 0x000000, 0.35);
      card.lineBetween(LEFT, top + HEADER_H, LEFT + CARD_W, top + HEADER_H);
      // Black outline
      card.lineStyle(3, 0x000000, 1);
      card.strokeRoundedRect(LEFT, top, CARD_W, CARD_H, 18);
    };
    this.repaints.push(draw);

    const midY = top + HEADER_H / 2;
    this.addIcon(game.icon, LEFT + 12 + ICON / 2, midY);
    this.add.text(LEFT + 80, midY - 16, game.title, {
      fontFamily: FONT, fontSize: game.title.length > 14 ? "18px" : "20px", fontStyle: "bold", color: ON_CARD,
    }).setOrigin(0, 0.5);
    this.add.text(LEFT + 80, midY + 12, game.blurb, {
      fontFamily: FONT, fontSize: "12px", color: ON_CARD_SOFT, lineSpacing: 1,
    }).setOrigin(0, 0.5);

    // Only the header starts the game, so the strip's buttons don't
    this.add.zone(LEFT + CARD_W / 2, midY, CARD_W, HEADER_H).setInteractive({ useHandCursor: true })
      .on("pointerover", () => { hover = true; draw(currentBackdropColor()); })
      .on("pointerout", () => { hover = false; draw(currentBackdropColor()); })
      .onTap(() => this.scene.start(game.scene));

    const stripY = top + HEADER_H + STRIP_H / 2;
    if (game.chips) this.addChoiceChips(game.chips, stripY);
    else this.addBirdChips(game, stripY);
    this.addQuickChip(game.id, stripY);
  }

  /** The game's icon (art/Icons) — or, if it's missing, a drawn placeholder. */
  addIcon(key, x, y) {
    if (this.textures.exists(key)) {
      this.add.image(x, y, key).setDisplaySize(ICON, ICON);
      return;
    }
    if (key === "icon-seed-rush") {
      // Four Seed Rush treats on a wooden tile
      const g = this.add.graphics();
      g.fillStyle(0x6e4524, 1);
      g.fillRoundedRect(x - ICON / 2, y - ICON / 2, ICON, ICON, 10);
      g.fillStyle(0xeed6a6, 1);
      g.fillRoundedRect(x - ICON / 2 + 4, y - ICON / 2 + 4, ICON - 8, ICON - 8, 7);
      [0, 4, 1, 2].forEach((kind, k) => {
        this.add.image(x - 12 + (k % 2) * 24, y - 12 + Math.floor(k / 2) * 24, `seed-${kind}`).setDisplaySize(22, 22);
      });
      return;
    }
    const g = this.add.graphics();
    g.fillStyle(0xbcd9ee, 1);
    g.fillRoundedRect(x - ICON / 2, y - ICON / 2, ICON, ICON, 14);
    g.fillStyle(0x7a5230, 1);
    g.fillRect(x + 12, y - ICON / 2, 9, 18); // a branch
    g.fillStyle(0x6aa84f, 1);
    g.fillCircle(x + 16, y - ICON / 2 + 20, 8);
    this.add.image(x + 15, y + 12, "cage").setDisplaySize(34, 34);
    this.add.image(x - 12, y - 4, "heather").setDisplaySize(40, 40).setAngle(-12);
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
      .onTap(() => startQuickGame(this, pool));
  }

  /** A labelled row of chips (board sizes, stages…); tapping one saves it. */
  addChoiceChips({ label, key, values, text }, y) {
    this.add.text(LEFT + 12, y, label, {
      fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: ON_CARD_SOFT,
    }).setOrigin(0, 0.5);
    const startX = LEFT + 56;
    const room = LEFT + CARD_W - 12 - 36 - 6 - startX; // up to the ⚡ button
    const gap = 4;
    const chipW = Math.min(46, (room - gap * (values.length - 1)) / values.length);
    const chips = values.map((size, k) => {
      const x = startX + k * (chipW + gap) + chipW / 2;
      const g = this.add.graphics();
      const t = this.add.text(x, y, text(size), {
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
        c.g.fillStyle(on ? 0xf2d16b : tone(bg, CHIP_SHADE), 1);
        c.g.fillRoundedRect(c.x - chipW / 2, y - 15, chipW, 30, 10);
        c.g.lineStyle(1.5, 0x000000, on ? 0.9 : 0.4);
        c.g.strokeRoundedRect(c.x - chipW / 2, y - 15, chipW, 30, 10);
        c.t.setColor(on ? "#1d1a14" : ON_CARD);
      }
    };
    chips.forEach((c) => c.zone.onTap(() => { setSetting(key, c.size); paint(); }));
    this.repaints.push(paint);
  }

  /** The four bird levels (Nest Building / Cage Round Up); tapping one starts it straight away. */
  addBirdChips(game, y) {
    const birds = game.birds;
    const gap = 6;
    const room = CARD_W - 24 - 36 - gap; // leave space for the ⚡ button
    const chipW = (room - gap * (birds.length - 1)) / birds.length;
    birds.forEach((d, k) => {
      const x = LEFT + 12 + k * (chipW + gap) + chipW / 2;
      const g = this.add.graphics();
      this.repaints.push((bg) => {
        g.clear();
        g.fillStyle(tone(bg, CHIP_SHADE), 1);
        g.fillRoundedRect(x - chipW / 2, y - 15, chipW, 30, 10);
        g.lineStyle(2, d.color, 1);
        g.strokeRoundedRect(x - chipW / 2, y - 15, chipW, 30, 10);
      });
      this.add.text(x, y, d.bird, {
        fontFamily: FONT, fontSize: "12px", fontStyle: "bold", color: ON_CARD,
      }).setOrigin(0.5);
      this.add.zone(x, y, chipW, 34).setInteractive({ useHandCursor: true })
        .onTap(() => {
          if (game.id === "nest") {
            this.registry.set("difficulty", d.id);
            this.scene.start("NestBuildingScene", { difficulty: d.id });
          } else {
            setSetting("roundupLevel", d.id);
            this.scene.start("CageRoundUpScene", { level: d.id });
          }
        });
    });
  }

  // ---------- settings ----------

  /** "⚙ Settings" button under Quick game. */
  addSettingsButton(y) {
    addButton(this, GAME_WIDTH / 2, y + 8, "⚙ Settings", () => openSettingsPanel(this), { fontSize: 17 });
  }

  /** Repaint the cards whenever the background colour changes. */
  update() {
    const bg = currentBackdropColor();
    if (bg === this.lastBackdrop) return;
    this.lastBackdrop = bg;
    this.repaints.forEach((paint) => paint(bg));
  }
}
