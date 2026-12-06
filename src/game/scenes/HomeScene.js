// The home screen (game menu). A tab for every game sits along the top in two
// rows of six; the selected game gets a page underneath with:
//   - a big logo and the game's name
//   - "Birdscription": what the game is about
//   - Modes & options: that game's settings (board size, level, bird, draw…)
//   - ▶ Play and ⚡ Quick (a Quick game that shuffles just this game)
//   - Rules: how to play, in a few short bullets
// At the bottom: ⚡ Quick game across every game. ⚙ Settings is top-right.
// The selected tab is remembered (setting "homeTab"). The page and tabs are a
// darker shade of whatever the background is showing, so they follow it as it
// rotates, with a black outline.

import Phaser from "phaser";
import { COLORS, DIFFICULTIES, GAME_WIDTH } from "../config.js";
import { FONT, addHomeButton } from "../ui/Common.js";
import { PUZZLE_SIZES, getSettings, setSetting } from "../ui/Settings.js";
import { LEVELS as ROUNDUP_LEVELS } from "../logic/CageRoundUp.js";
import { LEVELS as SEED_RUSH_LEVELS } from "../logic/SeedRush.js";
import { LEVELS as BUBBLE_LEVELS } from "../logic/BubbleBirdPop.js";
import { WAVES_TO_WIN as WAVES_TO_WIN_CF } from "../logic/ColorFlock.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { openSettingsPanel } from "../ui/SettingsPanel.js";
import { getWallet } from "../ui/Points.js";
import { BIRDINATION_UNLOCK, birdinationUnlocked } from "../logic/Wallet.js";
import { SHADES, addPastelBackdrop, currentBackdropColor, tone } from "../ui/Backdrop.js";

const PAGE_SHADE = SHADES.card;
const TAB_SHADE = SHADES.strip;
const CHIP_SHADE = SHADES.chip;
const ON_CARD = "#ffffff";
const ON_CARD_SOFT = "#f1ece2";
const YELLOW = 0xf2d16b;

const TAB_W = 58;
const TAB_H = 54;
const TAB_GAP = 4;
const TABS_LEFT = (GAME_WIDTH - (6 * TAB_W + 5 * TAB_GAP)) / 2;
const TABS_TOP = 62;
const PAGE = { x: 12, y: TABS_TOP + 2 * TAB_H + TAB_GAP + 10, w: GAME_WIDTH - 24 };
PAGE.h = 780 - PAGE.y;
const PAD = 18; // page padding
const INNER_W = PAGE.w - PAD * 2;
const LOGO = 120;

const sizeChips = (key) => ({ label: "Size", key, values: PUZZLE_SIZES, text: (n) => `${n}×${n}` });

export const GAMES = [
  {
    id: "nest", tab: "Nest", icon: "icon-nest-building", scene: "NestBuildingMenuScene", title: "Nest Building",
    blurb: "Shuffle feathers, paper, straw and sticks into matching combos and build your nest before the wind blows it away. Tap a bird below to start at that level.",
    birds: DIFFICULTIES,
    rules: [
      "Feathers move diagonally, paper up and down, straw side to side. Sticks only move when shoved, and seeds never move.",
      "Drag a combo from the tray onto pieces that all match it to score a point per square. Seeds count as any piece and add a bonus.",
      "Reach your bird's target score to win.",
      "Wait 15 seconds without moving and the wind starts. Place a combo within 10 seconds or it takes the nest.",
    ],
  },
  {
    id: "birddoku", tab: "Birddoku", icon: "icon-birddoku", scene: "BirddokuScene", title: "Birddoku",
    blurb: "A logic puzzle for bird brains (the good kind). Seat one Heather in every row, column and color region.",
    chips: sizeChips("birddokuSize"),
    rules: [
      "Place exactly one bird in every row, every column and every color region.",
      "No two birds can touch, not even diagonally.",
      "Double-tap to place a bird. Tap or swipe to X squares out.",
      "A wrong bird costs one of 3 hearts. Lose all 3 and the game is over.",
    ],
  },
  {
    id: "preening", tab: "Preening", icon: "icon-preening", scene: "PreeningScene", title: "Preening",
    blurb: "Tuck one bird beside every cage without anyone bumping wings. The numbers on the edges keep everyone in line.",
    chips: sizeChips("preeningSize"),
    rules: [
      "Every cage gets exactly one bird right next to it: up, down, left or right.",
      "The numbers along the edge say how many birds go in that row or column.",
      "No two birds can touch, not even diagonally.",
      "Double-tap to place a bird, tap or swipe to X squares. A wrong bird costs one of 3 hearts.",
    ],
  },
  {
    id: "roundup", tab: "Round Up", icon: "icon-cage-round-up", scene: "CageRoundUpScene", title: "Cage Round Up",
    blurb: "Flap Heather through the perches and home to her cage. It's a flight of fancy, so don't wing it. Tap a bird to start that level.",
    birds: ROUNDUP_LEVELS,
    rules: [
      "Tap to flap. Gravity pulls Heather back down.",
      "Fly through the gaps between the perches and into the open cage at the end.",
      "Hitting a perch, the ground or the ceiling, or missing the cage, costs a heart.",
      "Each bird is faster, with narrower gaps. Macaw adds gusts of wind.",
    ],
  },
  {
    id: "seedrush", tab: "Seed Rush", icon: "icon-seed-rush", scene: "SeedRushScene", title: "Seed Rush",
    blurb: "Swap treats on the feeding board to line up 3 or more. Set off shredders and seed bombs for a seriously seedy score.",
    chips: { label: "Level", key: "seedRushLevel", values: SEED_RUSH_LEVELS.map((l) => l.level), text: (n) => `Level ${n}` },
    rules: [
      "Swap two neighboring treats to line up 3 or more of the same kind.",
      "4 in a line makes a Line Shredder. 5 in a line, or an L or T shape, makes a Seed Bomb.",
      "Cascades score more each round.",
      "Reach the target score within 25 moves to win.",
    ],
  },
  {
    id: "bubble", tab: "Bubble", icon: "icon-bubble-bird-pop", scene: "BubbleBirdPopScene", title: "Bubble Bird Pop",
    blurb: "Aim, bounce off the walls and pop clusters of matching fruit off the branch. A very fruitful afternoon.",
    chips: { label: "Level", key: "bubbleLevel", values: BUBBLE_LEVELS.map((l) => l.level), text: (n) => `Level ${n}` },
    rules: [
      "Aim with the dotted line and release to shoot. Tap the next fruit to swap it.",
      "3 or more touching fruits of the same kind pop. Anything left hanging falls for double points.",
      "Every 6 shots without a pop, the branch drops a row.",
      "Clear every fruit to win. Run out of shots, or let fruit cross the danger perch, and you lose.",
    ],
  },
  {
    id: "retreat", tab: "Retreat", icon: "icon-retreat", scene: "RetreatScene", title: "Retreat",
    blurb: "A giant hand is chasing Heather through the house! Jump, duck and fly the coop all the way to the bookshelf.",
    chips: { label: "Mode", key: "retreatMode", values: ["story", "endless"], text: (m) => (m === "story" ? "Story Run" : "Endless"), wide: true },
    rules: [
      "Tap the room to jump. Hold it longer to jump higher.",
      "Hold the Duck button to slip under lamps and curtains.",
      "Hitting anything costs one of 3 feathers, and the hand gets closer.",
      "Story Run ends safe at the bookshelf at 1,500 m. Endless keeps your best distance.",
    ],
  },
  {
    id: "flocking", tab: "Flocking", icon: "icon-flocking", scene: "FlockingScene", title: "Flocking",
    blurb: "Birds hop into bushes, the bushes shuffle, and you point out where the flock went. Keep a bird's-eye view.",
    info: () => `3×3 → 5×5 · 10 rounds · Best streak ${getSettings().flockingBest}`,
    rules: [
      "Watch which bushes the birds hop into.",
      "The bushes swap places, more of them and faster each round.",
      "Tap the bushes the birds are in. An empty bush costs one of 3 hearts.",
      "Find the whole flock in all 10 rounds to win.",
    ],
  },
  {
    id: "colorflock", tab: "Color Flock", icon: "icon-color-flock", scene: "ColorFlockScene", title: "Color Flock",
    blurb: "A color is called and the clock is ticking. Birds of a feather stand together, on the right tiles.",
    info: () => `${WAVES_TO_WIN_CF} waves to survive · Best wave ${getSettings().colorFlockBest}`,
    rules: [
      "Tap a tile next to Heather to hop there.",
      "When the countdown hits zero, every tile that isn't the called color falls away.",
      "Be standing on the right color, or Heather falls too.",
      "Later waves bring less time, fewer safe tiles and gusts of wind. Survive all 12 to win.",
    ],
  },
  {
    id: "housetour", tab: "House Tour", icon: "icon-house-tour", scene: "HouseTourScene", title: "House Tour",
    blurb: "A little bird is hiding somewhere in the dollhouse. Zoom into the rooms and find it. A real game of hide and tweet.",
    info: () => `8 rounds · 45 s each · 3 hearts · Best ${getSettings().houseTourBest.toLocaleString()}`,
    rules: [
      "Tap a room to zoom in for 4 seconds. Press and hold on the bird to pick it.",
      "Picking furniture that isn't hiding the bird costs one of 3 hearts. Quick taps are always safe.",
      "Each round has 45 seconds, so look fast.",
      "Find the bird in all 8 rounds to win.",
      "Never enter through the back door.",
    ],
  },
  {
    id: "birdination", tab: "Birdination", icon: "icon-birdination", scene: "BirdinationScene", title: "Birdination",
    blurb: "A spotlight shows just one feature of a bird. Name that bird before the light gives it away.",
    // Opens once you've collected enough birds in the Aviary
    locked: () => !birdinationUnlocked(getWallet()),
    info: () => (birdinationUnlocked(getWallet())
      ? `10 birds · 3 hearts · Best ${getSettings().birdinationBest.toLocaleString()}`
      : `🔒 Collect ${BIRDINATION_UNLOCK} Aviary birds to play (${getWallet().birds.length}/${BIRDINATION_UNLOCK})`),
    rules: [
      `Unlocks once you've collected ${BIRDINATION_UNLOCK} birds in the Aviary.`,
      "The quiz uses the birds in your Aviary.",
      "The spotlight shows one feature, and slowly widens the longer you wait.",
      "Each new bird gets a smaller spotlight than the last.",
      "Pick the bird from 4 choices. Faster answers and streaks score more.",
      "A wrong pick or running out of time costs one of 3 hearts.",
      "Name all 10 birds to win.",
    ],
  },
  {
    id: "birditaire", tab: "Birditaire", icon: "icon-birditaire", scene: "BirditaireScene", title: "Birditaire",
    blurb: "Classic Klondike solitaire with cockatiel photo cards. Send every bird home to roost.",
    chips: { label: "Draw", key: "birditaireDraw", values: [1, 3], text: (n) => `Draw ${n}`, wide: true },
    rules: [
      "Build the columns down: each card goes on one rank higher in a different color.",
      "Only a King (or a run led by one) can fill an empty column.",
      "Build each color up from Ace to King on the four piles at the top.",
      "Tap the stock to draw. Tap a card to auto-move it, or drag it.",
    ],
  },
];

/** A black outline that hugs an icon's rounded corners (icons are cut with a
 *  40/256 corner radius). */
function iconBorder(g, x, y, size, width) {
  g.lineStyle(width, 0x000000, 1);
  g.strokeRoundedRect(x - size / 2, y - size / 2, size, size, (size * 40) / 256);
  return g;
}

export default class HomeScene extends Phaser.Scene {
  constructor() {
    super("HomeScene");
  }

  create() {
    const cx = GAME_WIDTH / 2;
    addPastelBackdrop(this);
    addHomeButton(this, () => this.scene.start("TitleScene"), "‹ Title", { big: true });
    this.add.text(GAME_WIDTH - 14, 14, "⚙", {
      fontFamily: FONT, fontSize: "24px", fontStyle: "bold", color: COLORS.text,
      backgroundColor: "#3a3226", padding: { x: 0, y: 4 }, fixedWidth: 46, align: "center", // fixedWidth includes padding
    }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true }).onTap(() => openSettingsPanel(this));
    this.add.text(cx, 34, "Falling Feathers", {
      fontFamily: FONT, fontSize: "22px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);

    this.repaints = []; // painters that depend on the background colour (tabs)
    this.pageRepaints = []; // the same, for the current page (rebuilt on tab change)
    this.lastBackdrop = null;
    this.buildLogos();

    const saved = getSettings().homeTab;
    this.selected = GAMES.some((g) => g.id === saved) ? saved : GAMES[0].id;
    this.lockBadges = []; // updaters for locked tabs (fresh each visit)
    this.tabs = GAMES.map((g, i) => this.addTab(g, i));

    // Bottom: Quick game across everything, and the Aviary (with your points)
    const qy = 812;
    this.add.text(cx - 91, qy, "⚡ Quick game", {
      fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#1d1a14",
      backgroundColor: "#f2d16b", padding: { x: 6, y: 13 }, fixedWidth: 166, align: "center",
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => startQuickGame(this, "all"));
    this.aviaryButton = this.add.text(cx + 91, qy, `🐦 Aviary ★ ${getWallet().points.toLocaleString()}`, {
      fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: ON_CARD,
      backgroundColor: "#3a3226", padding: { x: 6, y: 14 }, fixedWidth: 166, align: "center",
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => this.scene.start("AviaryScene"));

    this.showPage(this.selected);
  }

  /** After Settings → Dev mode adds ★. */
  refreshWallet() {
    this.aviaryButton?.setText(`🐦 Aviary ★ ${getWallet().points.toLocaleString()}`);
    this.lockBadges?.forEach((update) => update());
    this.showPage(this.selected); // e.g. Birdination's locked / unlocked page
  }

  // ---------- logos ----------

  /** Big logos need crisp art: icons are loaded at 256 px. If Birditaire's
   *  icon ever fails to load, one is composed from the photo Aces instead. */
  buildLogos() {
    const key = "home-logo-birditaire";
    if (this.textures.exists("icon-birditaire") || this.textures.exists(key)) return;
    const tex = this.textures.createCanvas(key, 256, 256);
    const ctx = tex.getContext();
    const round = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
    ctx.fillStyle = "#6e4524"; round(0, 0, 256, 256, 44); ctx.fill();
    ctx.fillStyle = "#e9cf9a"; round(14, 14, 228, 228, 32); ctx.fill();
    ["dark", "orange", "light", "yellow"].forEach((suit, k) => {
      const src = this.textures.exists(`card-${suit}-1`) ? this.textures.get(`card-${suit}-1`).getSourceImage() : null;
      if (!src) return;
      ctx.save();
      ctx.translate(128 + (k - 1.5) * 34, 150);
      ctx.rotate(((-24 + k * 16) * Math.PI) / 180);
      ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 8;
      ctx.drawImage(src, -45, -120, 90, 160);
      ctx.restore();
    });
    tex.refresh();
  }

  logoKey(game) {
    if (this.textures.exists(game.icon)) return game.icon;
    if (this.textures.exists(`home-logo-${game.id}`)) return `home-logo-${game.id}`;
    return "heather";
  }

  // ---------- tabs ----------

  addTab(game, i) {
    const x = TABS_LEFT + (i % 6) * (TAB_W + TAB_GAP);
    const y = TABS_TOP + Math.floor(i / 6) * (TAB_H + TAB_GAP);
    const g = this.add.graphics();
    this.add.image(x + TAB_W / 2, y + 20, this.logoKey(game)).setDisplaySize(32, 32);
    iconBorder(this.add.graphics(), x + TAB_W / 2, y + 20, 32, 1.5);
    const label = this.add.text(x + TAB_W / 2, y + 44, game.tab, {
      fontFamily: FONT, fontSize: "10px", fontStyle: "bold", color: ON_CARD,
    }).setOrigin(0.5);
    if (label.width > TAB_W - 4) label.setFontSize(9);
    if (game.locked) {
      const badge = this.add.text(x + TAB_W - 4, y + 4, "🔒", { fontFamily: FONT, fontSize: "13px" }).setOrigin(1, 0);
      this.lockBadges.push(() => badge.setVisible(game.locked()));
      badge.setVisible(game.locked());
    }
    const paint = (bg = currentBackdropColor()) => {
      const on = this.selected === game.id;
      g.clear();
      g.fillStyle(on ? YELLOW : tone(bg, TAB_SHADE), 1);
      g.fillRoundedRect(x, y, TAB_W, TAB_H, 10);
      g.lineStyle(on ? 2.5 : 1.5, 0x000000, on ? 1 : 0.5);
      g.strokeRoundedRect(x, y, TAB_W, TAB_H, 10);
      label.setColor(on ? "#1d1a14" : ON_CARD);
    };
    this.repaints.push(paint);
    this.add.zone(x + TAB_W / 2, y + TAB_H / 2, TAB_W, TAB_H).setInteractive({ useHandCursor: true })
      .onTap(() => {
        if (this.selected === game.id) return;
        this.selected = game.id;
        setSetting("homeTab", game.id);
        this.tabs.forEach((p) => p());
        this.showPage(game.id);
      });
    return paint;
  }

  // ---------- the game's page ----------

  showPage(id) {
    const game = GAMES.find((g) => g.id === id);
    this.page?.destroy(true);
    this.pageRepaints = [];
    const page = (this.page = this.add.container(0, 0));
    const add = (o) => { page.add(o); return o; };
    const cx = GAME_WIDTH / 2;
    const left = PAGE.x + PAD;

    // panel
    const panel = add(this.add.graphics());
    this.pageRepaints.push((bg) => {
      panel.clear();
      panel.fillStyle(tone(bg, PAGE_SHADE), 1);
      panel.fillRoundedRect(PAGE.x, PAGE.y, PAGE.w, PAGE.h, 20);
      panel.lineStyle(3, 0x000000, 1);
      panel.strokeRoundedRect(PAGE.x, PAGE.y, PAGE.w, PAGE.h, 20);
    });

    // logo + name
    let y = PAGE.y + 14;
    add(this.add.image(cx, y + LOGO / 2, this.logoKey(game)).setDisplaySize(LOGO, LOGO));
    iconBorder(add(this.add.graphics()), cx, y + LOGO / 2, LOGO, 3);
    y += LOGO + 8;
    add(this.add.text(cx, y, game.title, {
      fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color: ON_CARD, stroke: "#00000055", strokeThickness: 2,
    }).setOrigin(0.5, 0));
    y += 40;

    const heading = (text) => {
      add(this.add.text(left, y, text.toUpperCase(), {
        fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: "#fff3c4", letterSpacing: 1.5,
      }));
      y += 17;
    };

    // Birdscription
    heading("Birdscription");
    const blurb = add(this.add.text(left, y, game.blurb, {
      fontFamily: FONT, fontSize: "14px", color: ON_CARD, lineSpacing: 2, wordWrap: { width: INNER_W },
    }));
    y += blurb.height + 14;

    // Modes & options
    heading(game.info ? "Details" : "Modes & options");
    if (game.chips) this.addChoiceChips(game.chips, y + 15, add);
    else if (game.birds) this.addBirdChips(game, y + 15, add);
    else add(this.add.text(left, y + 15, game.info(), { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: ON_CARD_SOFT }).setOrigin(0, 0.5));
    y += 34 + 12;

    // Play + Quick
    const btnH = 48;
    const playW = INNER_W - 110;
    if (game.locked?.()) {
      this.pageButton(add, left, y, INNER_W, btnH, "🔒 Collect birds in the Aviary", 0x3a3226, ON_CARD, () => this.scene.start("AviaryScene"));
    } else {
      this.pageButton(add, left, y, playW, btnH, "▶ Play", YELLOW, "#1d1a14", () => this.scene.start(game.scene));
      this.pageButton(add, left + playW + 10, y, 100, btnH, "⚡ Quick", 0x3a3226, ON_CARD, () => startQuickGame(this, game.id));
    }
    y += btnH + 16;

    // Rules
    heading("Rules");
    const bottom = PAGE.y + PAGE.h - 12;
    let size = 14;
    let rules;
    do {
      rules?.destroy();
      rules = add(this.add.text(left, y, game.rules.map((r) => `•  ${r}`).join("\n"), {
        fontFamily: FONT, fontSize: `${size}px`, color: ON_CARD_SOFT, lineSpacing: 3, wordWrap: { width: INNER_W },
      }));
      size -= 0.5;
    } while (y + rules.height > bottom && size >= 10);

    this.pageRepaints.forEach((p) => p(currentBackdropColor()));
  }

  pageButton(add, x, y, w, h, label, fill, color, onPress) {
    const g = add(this.add.graphics());
    g.fillStyle(fill, 1); g.fillRoundedRect(x, y, w, h, 12);
    g.lineStyle(2, 0x000000, 0.9); g.strokeRoundedRect(x, y, w, h, 12);
    add(this.add.text(x + w / 2, y + h / 2, label, { fontFamily: FONT, fontSize: "19px", fontStyle: "bold", color }).setOrigin(0.5));
    add(this.add.zone(x + w / 2, y + h / 2, w, h).setInteractive({ useHandCursor: true }).onTap(onPress));
  }

  /** A labelled row of chips (board sizes, levels…); tapping one saves it. */
  addChoiceChips({ label, key, values, text, wide = false }, y, add) {
    const left = PAGE.x + PAD;
    add(this.add.text(left, y, label, { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: ON_CARD_SOFT }).setOrigin(0, 0.5));
    const startX = left + 48;
    const room = PAGE.x + PAGE.w - PAD - startX;
    const gap = 5;
    const chipW = Math.min(wide ? 110 : 76, (room - gap * (values.length - 1)) / values.length);
    const chips = values.map((v, k) => {
      const x = startX + k * (chipW + gap) + chipW / 2;
      const g = add(this.add.graphics());
      const t = add(this.add.text(x, y, text(v), { fontFamily: FONT, fontSize: "12px", fontStyle: "bold", color: ON_CARD }).setOrigin(0.5));
      const zone = add(this.add.zone(x, y, chipW + 4, 42).setInteractive({ useHandCursor: true }));
      return { v, x, g, t, zone };
    });
    let bg = currentBackdropColor();
    const paint = (newBg = bg) => {
      bg = newBg;
      const current = getSettings()[key];
      for (const c of chips) {
        const on = c.v === current;
        c.g.clear();
        c.g.fillStyle(on ? YELLOW : tone(bg, CHIP_SHADE), 1);
        c.g.fillRoundedRect(c.x - chipW / 2, y - 17, chipW, 34, 10);
        c.g.lineStyle(1.5, 0x000000, on ? 0.9 : 0.4);
        c.g.strokeRoundedRect(c.x - chipW / 2, y - 17, chipW, 34, 10);
        c.t.setColor(on ? "#1d1a14" : ON_CARD);
      }
    };
    chips.forEach((c) => c.zone.onTap(() => { setSetting(key, c.v); paint(); }));
    this.pageRepaints.push(paint);
  }

  /** The four bird levels (Nest Building / Cage Round Up); tapping one starts it straight away. */
  addBirdChips(game, y, add) {
    const birds = game.birds;
    const gap = 6;
    const chipW = (INNER_W - gap * (birds.length - 1)) / birds.length;
    birds.forEach((d, k) => {
      const x = PAGE.x + PAD + k * (chipW + gap) + chipW / 2;
      const g = add(this.add.graphics());
      this.pageRepaints.push((bg) => {
        g.clear();
        g.fillStyle(tone(bg, CHIP_SHADE), 1);
        g.fillRoundedRect(x - chipW / 2, y - 17, chipW, 34, 10);
        g.lineStyle(2, d.color, 1);
        g.strokeRoundedRect(x - chipW / 2, y - 17, chipW, 34, 10);
      });
      add(this.add.text(x, y, d.bird, { fontFamily: FONT, fontSize: "12px", fontStyle: "bold", color: ON_CARD }).setOrigin(0.5));
      add(this.add.zone(x, y, chipW + 4, 42).setInteractive({ useHandCursor: true }).onTap(() => {
        if (game.id === "nest") {
          this.registry.set("difficulty", d.id);
          this.scene.start("NestBuildingScene", { difficulty: d.id });
        } else {
          setSetting("roundupLevel", d.id);
          this.scene.start("CageRoundUpScene", { level: d.id });
        }
      }));
    });
  }

  /** Repaint whenever the background colour changes. */
  update() {
    const bg = currentBackdropColor();
    if (bg === this.lastBackdrop) return;
    this.lastBackdrop = bg;
    this.repaints.forEach((paint) => paint(bg));
    this.pageRepaints.forEach((paint) => paint(bg));
  }
}

