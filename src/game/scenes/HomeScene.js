// The home screen. Each game is a card: icon + title on top (tap to play),
// and a strip underneath with that game's settings:
//   Nest Building — the four birds (tap one to start that bird directly)
//   Birddoku — board size 7×7 … 12×12
//   Preening — board size 7×7 … 12×12
//   Cage Round Up — the four bird levels (tap one to start it directly)
//   Seed Rush — level 1 … 3
//   Bubble Bird Pop — level 1 … 3
//   Retreat — Story Run or Endless
//   Flocking — (no settings; shows the best streak)
//   Color Flock — (no settings; shows the best wave)
//   House Tour — (no settings; shows the best score)
//   Birdination — (no settings; shows the best score)
//   Birditaire — Draw-1 or Draw-3 Klondike
// The list scrolls (drag, or mouse wheel) once there are more cards than fit.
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
import { LEVELS as BUBBLE_LEVELS } from "../logic/BubbleBirdPop.js";
import { WAVES_TO_WIN as WAVES_TO_WIN_CF } from "../logic/ColorFlock.js";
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
  {
    id: "bubble", icon: "icon-bubble-bird-pop", scene: "BubbleBirdPopScene", title: "Bubble Bird Pop", blurb: "Aim, bounce and pop 3 or more\nmatching fruits off the branch.",
    chips: { label: "Level", key: "bubbleLevel", values: BUBBLE_LEVELS.map((l) => l.level), text: (n) => String(n) },
  },
  {
    id: "retreat", icon: "icon-retreat", scene: "RetreatScene", title: "Retreat", blurb: "Run from the giant hand!\nJump, duck, reach the bookshelf.",
    chips: { label: "Mode", key: "retreatMode", values: ["story", "endless"], text: (m) => (m === "story" ? "Story" : "Endless"), wide: true },
  },
  {
    id: "flocking", icon: "icon-flocking", scene: "FlockingScene", title: "Flocking", blurb: "Watch the birds hide, follow\nthe bushes, find the flock.",
    info: () => `3×3 → 5×5 · 10 rounds · Best streak ${getSettings().flockingBest}`,
  },
  {
    id: "colorflock", icon: "icon-color-flock", scene: "ColorFlockScene", title: "Color Flock", blurb: "Hop onto the called colour\nbefore the floor drops away!",
    info: () => `${WAVES_TO_WIN_CF} waves to survive · Best wave ${getSettings().colorFlockBest}`,
  },
  {
    id: "housetour", icon: "icon-house-tour", scene: "HouseTourScene", title: "House Tour", blurb: "Zoom into the dollhouse rooms\nand spot the hiding bird.",
    info: () => `8 rounds · 45 s each · Best ${getSettings().houseTourBest.toLocaleString()}`,
  },
  {
    id: "birdination", icon: "icon-birdination", scene: "BirdinationScene", title: "Birdination", blurb: "A spotlight shows one feature.\nCan you name the bird?",
    info: () => `12 birds · 3 lives · Best ${getSettings().birdinationBest.toLocaleString()}`,
  },
  {
    id: "birditaire", icon: "icon-birditaire", scene: "BirditaireScene", title: "Birditaire", blurb: "Classic Klondike, with a flock\nof custom bird-suit cards.",
    chips: { label: "Draw", key: "birditaireDraw", values: [1, 3], text: (n) => `Draw ${n}` },
  },
];

export default class HomeScene extends Phaser.Scene {
  constructor() {
    super("HomeScene");
  }

  create() {
    const cx = GAME_WIDTH / 2;
    addPastelBackdrop(this);
    addHomeButton(this, () => this.scene.start("TitleScene"), "‹ Title").setScrollFactor(0);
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
    this.add.text(cx, below + 34, "Random levels from every game, back to back", {
      fontFamily: FONT, fontSize: "13px", color: COLORS.inkSoft,
    }).setOrigin(0.5);

    this.addSettingsButton(below + 62);
    this.setupScrolling(below + 62 + 40);
  }

  // ---------- scrolling ----------

  /** Drag (or mouse-wheel) the menu up and down when it's taller than the screen. */
  setupScrolling(contentBottom) {
    const cam = this.cameras.main;
    const maxScroll = Math.max(0, contentBottom + 16 - GAME_HEIGHT);
    cam.setScroll(0, Phaser.Math.Clamp(this.registry.get("homeScroll") ?? 0, 0, maxScroll));
    if (!maxScroll) return;
    const settingsOpen = () => !!this.__settingsBox?.scene;
    const scrollTo = (y) => {
      cam.scrollY = Phaser.Math.Clamp(y, 0, maxScroll);
      this.registry.set("homeScroll", cam.scrollY);
    };
    let drag = null;
    let velocity = 0;
    this.input.on("pointerdown", (p) => {
      if (settingsOpen()) return;
      drag = { startY: p.y, scroll: cam.scrollY, lastY: p.y, lastT: performance.now(), moving: false };
      velocity = 0;
    });
    this.input.on("pointermove", (p) => {
      if (!drag || !p.isDown || settingsOpen()) return;
      if (!drag.moving && Math.abs(p.y - drag.startY) < 8) return;
      drag.moving = true;
      const now = performance.now();
      velocity = (drag.lastY - p.y) / Math.max(1, now - drag.lastT);
      drag.lastY = p.y;
      drag.lastT = now;
      scrollTo(drag.scroll + (drag.startY - p.y));
    });
    const release = () => { drag = null; };
    this.input.on("pointerup", release);
    this.input.on("pointerupoutside", release);
    this.input.on("wheel", (_p, _over, _dx, dy) => { if (!settingsOpen()) { velocity = 0; scrollTo(cam.scrollY + dy); } });
    // A flick keeps gliding for a moment
    this.events.on("update", (_t, dt) => {
      if (drag || Math.abs(velocity) < 0.02) return;
      scrollTo(cam.scrollY + velocity * dt);
      velocity *= Math.pow(0.94, dt / 16);
    });

    // Scrollbar on the right edge
    const trackH = GAME_HEIGHT - 120;
    const thumbH = Math.max(40, trackH * (GAME_HEIGHT / (GAME_HEIGHT + maxScroll)));
    const bar = this.add.graphics().setScrollFactor(0).setDepth(20);
    this.events.on("update", () => {
      bar.clear();
      if (settingsOpen()) return;
      const y = 100 + (trackH - thumbH) * (cam.scrollY / maxScroll);
      bar.fillStyle(0x000000, 0.28);
      bar.fillRoundedRect(GAME_WIDTH - 9, y, 5, thumbH, 3);
    });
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
    else if (game.info) {
      this.add.text(LEFT + 12, stripY, game.info(), {
        fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: ON_CARD_SOFT,
      }).setOrigin(0, 0.5);
    } else this.addBirdChips(game, stripY);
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
    if (key === "icon-birdination") {
      // A toucan's beak in a spotlight on a dark stage
      const g = this.add.graphics();
      g.fillStyle(0x9a1a2a, 1);
      g.fillRoundedRect(x - ICON / 2, y - ICON / 2, ICON, ICON, 12);
      g.fillStyle(0x000000, 1);
      g.fillRect(x - ICON / 2 + 7, y - ICON / 2 + 4, ICON - 14, ICON - 8);
      const img = this.add.image(x - 48, y - 26, "bn-toucan").setOrigin(0).setDisplaySize(70, 70); // beak under the spotlight
      const m = this.make.graphics({ add: false });
      m.fillStyle(0xffffff); m.fillCircle(x + 2, y + 2, 15);
      img.setMask(m.createGeometryMask());
      return;
    }
    if (key === "icon-house-tour") {
      // A tiny pastel dollhouse
      const g = this.add.graphics();
      g.fillStyle(0xd6f0ff, 1);
      g.fillRoundedRect(x - ICON / 2, y - ICON / 2, ICON, ICON, 12);
      g.fillStyle(0xf2a7c3, 1);
      g.fillTriangle(x, y - 24, x - 22, y - 6, x + 22, y - 6);
      g.fillStyle(0xfff6ee, 1);
      g.fillRect(x - 18, y - 6, 36, 28);
      [[0xbfe1f7, -16, -4], [0xd9c6f2, 1, -4], [0xf7c6d0, -16, 6], [0xc4ecd6, 1, 6]].forEach(([c, dx, dy]) => {
        g.fillStyle(c, 1);
        g.fillRect(x + dx, y + dy, 15, 9);
      });
      g.fillStyle(0xffd4b8, 1);
      g.fillRect(x - 16, y + 16, 32, 5);
      g.lineStyle(1.5, 0x3d2a3a, 1);
      g.strokeRect(x - 18, y - 6, 36, 28);
      g.fillStyle(0x4fc3c8, 1);
      g.fillCircle(x + 9, y + 10, 2.5); // the hiding bird
      return;
    }
    if (key === "icon-color-flock") {
      // A 3×3 patch of coloured tiles over the sky, Heather on the safe one
      const g = this.add.graphics();
      g.fillStyle(0x9fd3f5, 1);
      g.fillRoundedRect(x - ICON / 2, y - ICON / 2, ICON, ICON, 12);
      [0, 1, 2, 3, 0, 4, 5, 2, 1].forEach((col, k) => {
        if (k === 6) return; // a gap where a tile fell
        this.add.image(x - 16 + (k % 3) * 16, y - 14 + Math.floor(k / 3) * 14, `cf-tile-${col}`).setDisplaySize(15, 15);
      });
      this.add.image(x, y - 2, "heather").setOrigin(0.5, 0.9).setDisplaySize(22, 22);
      return;
    }
    if (key === "icon-flocking") {
      // A little grid of bushes with Heather peeking out of one
      const g = this.add.graphics();
      g.fillStyle(0xdcefc4, 1);
      g.fillRoundedRect(x - ICON / 2, y - ICON / 2, ICON, ICON, 12);
      for (let k = 0; k < 4; k++) {
        this.add.image(x - 12 + (k % 2) * 24, y - 10 + Math.floor(k / 2) * 24, "fl-bush").setDisplaySize(24, 24);
      }
      this.add.image(x + 12, y - 20, "heather").setDisplaySize(22, 22);
      return;
    }
    if (key === "icon-retreat") {
      // Heather dashing towards a little bookshelf, the hand behind her
      const g = this.add.graphics();
      g.fillStyle(0xf6e7cf, 1);
      g.fillRoundedRect(x - ICON / 2, y - ICON / 2, ICON, ICON, 12);
      g.fillStyle(0xc08a55, 1);
      g.fillRoundedRect(x - ICON / 2, y + 14, ICON, ICON / 2 - 14, { tl: 0, tr: 0, bl: 12, br: 12 });
      this.add.image(x + 18, y + 14, "rt-shelf").setOrigin(0.5, 1).setDisplaySize(18, 38);
      this.add.image(x - ICON / 2 + 1, y - 2, "rt-hand").setOrigin(0, 0.5).setDisplaySize(24, 16);
      this.add.image(x - 2, y + 15, "heather").setOrigin(0.5, 1).setDisplaySize(26, 26);
      return;
    }
    if (key === "icon-bubble-bird-pop") {
      // A little cluster of fruit orbs on a sky tile
      const g = this.add.graphics();
      g.fillStyle(0xbcd9ee, 1);
      g.fillRoundedRect(x - ICON / 2, y - ICON / 2, ICON, ICON, 12);
      g.fillStyle(0x9a6a3c, 1);
      g.fillRoundedRect(x - ICON / 2, y - ICON / 2, ICON, 8, { tl: 12, tr: 12, bl: 0, br: 0 });
      [[-13, -11, 0], [0, -11, 1], [13, -11, 3], [-6.5, 1, 5], [6.5, 1, 2], [0, 16, 4]].forEach(([dx, dy, f]) =>
        this.add.image(x + dx, y + dy, `fruit-${f}`).setDisplaySize(15, 15));
      return;
    }
    if (key === "icon-birditaire") {
      // A fan of Aces on the perch-wood table
      const g = this.add.graphics();
      g.fillStyle(0x6e4524, 1);
      g.fillRoundedRect(x - ICON / 2, y - ICON / 2, ICON, ICON, 10);
      g.fillStyle(0xe9cf9a, 1);
      g.fillRoundedRect(x - ICON / 2 + 4, y - ICON / 2 + 4, ICON - 8, ICON - 8, 7);
      ["ravens", "orioles", "blue-jays", "cardinals"].forEach((suit, k) => {
        this.add.image(x - 12 + k * 8, y + 2, `card-${suit}-1`).setDisplaySize(22, 31).setAngle(-24 + k * 16);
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
  addChoiceChips({ label, key, values, text, wide = false }, y) {
    this.add.text(LEFT + 12, y, label, {
      fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: ON_CARD_SOFT,
    }).setOrigin(0, 0.5);
    const startX = LEFT + 56;
    const room = LEFT + CARD_W - 12 - 36 - 6 - startX; // up to the ⚡ button
    const gap = 4;
    const chipW = Math.min(wide ? 84 : 46, (room - gap * (values.length - 1)) / values.length);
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
    addButton(this, GAME_WIDTH / 2, y + 8, "⚙ Settings", () => {
      this.cameras.main.setScroll(0, 0); // the panel is drawn for the top of the menu
      openSettingsPanel(this);
    }, { fontSize: 17 });
  }

  /** Repaint the cards whenever the background colour changes. */
  update() {
    const bg = currentBackdropColor();
    if (bg === this.lastBackdrop) return;
    this.lastBackdrop = bg;
    this.repaints.forEach((paint) => paint(bg));
  }
}
