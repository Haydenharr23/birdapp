// The Aviary: your bird collection, sorted by tier.
//
//   • Tabs along the top: All, Common, Uncommon, Rare, Legendary, Secret
//     (each shows how many you have). The collection scrolls underneath,
//     in sections per tier (drag, flick or mouse wheel).
//   • Common birds are the drawn Birdination birds. Uncommon, rare and
//     legendary are the pet birds from "Unlockable Skins". Secrets are only
//     earned by doing things — no hints, ever.
//   • Three eggs at the bottom, each with its own price and odds
//     (logic/Collection.js EGGS), plus the 8,500 ★ Magic Egg (a random bird
//     egg, and a 1 in 4 chance of the "Egg" secret), bought in packs of 1, 3 or 5 into
//     🥚 The Incubator (the last tab), along with any bird eggs won in daily
//     puzzles. Hatch them one at a time or all back to back; every 3rd copy
//     of a bird (3, 6, 9…) gives 150 ★ back. Tap the egg while it hatches to hurry it along.
//   • Swap: 3 copies of a pet bird's picture → that bird's Swap Egg (you keep
//     one copy), which always hatches one of its pictures you don't have yet.
//   • 🔮 Feather Oracle: a round of Birdination's spotlight on a locked common
//     bird; name it in time and it's yours.
//   • 🔍 Search and filter (under the tabs): type part of a name ("conure",
//     "Herbie", "lutino") and/or show only the birds you have or are missing.
//     Secrets you haven't found never come up in a search.
//   • 🪺 Cage (top right): every bird you own flying around a big cage, a
//     few at a time in a shuffle, like the title screen.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import { FONT, NAME_FONTS, POPUP_ARM_MS, addButton, addHomeButton, fitText, showDialog } from "../ui/Common.js";
import { SHADES, addPastelBackdrop, currentBackdropColor, followBackdrop, tone } from "../ui/Backdrop.js";
import { feedbackCorrect } from "../ui/Feedback.js";
import { chime, chirp, tick, tock } from "../ui/Sfx.js";
import { drawnBird } from "../logic/Birdination.js";
import { DIVINATION, REPEAT_EVERY, REPEAT_REFUND, buyEggs, buyMagicEgg, countOf, divinationOpen, eggCount, openEgg, startDivination, swapForEgg, swapForStars, SWAP_STARS, totalEggs } from "../logic/Wallet.js";
import { checkPackSecrets } from "../../../BIRDSSEED/Pack.js";
import { ownsPack } from "../../../BIRDSSEED/Owned.js";
import { MEMBERS } from "../../../BIRDSSEED/PackData.js";
import { KINDS, cleanQuery, closeBirdSearch, isDrawn, isOtherBird, kindChip, kindLabel, kindMatches, kindOptions, openBirdSearch, searchMatches } from "../ui/BirdFilter.js";
import { CASTLE } from "../../../ONCEUPONASEED/PackData.js";
import { TIMELINES } from "../../../TIMELINES/PackData.js";
import { checkCastleComplete } from "../../../ONCEUPONASEED/Castle.js";
import { ALL_EGGS, EGGS, EGG_PACKS, CRACKED_STARS, MAGIC_EGG, MAGIC_EGG_SECRET, SWAP_COPIES, TIERS, aviarySort, PET_BIRDS, TIER_INFO, birdName, eggById, eggOdds, freshForItem, isSwappable, swapEggOf } from "../logic/Collection.js";
import { eggTexture } from "../ui/Eggs.js";
import { cheatBird, getWallet, isDevMode, keepForReal, saveWallet } from "../ui/Points.js";
import { getSettings, setSetting } from "../ui/Settings.js";
import { fullCollection, itemKey } from "../ui/PetArt.js";
import { SECRET_GAMES, startSecretGame } from "../ui/SecretGames.js";
import { MAX_BOARD_PICKS, boardEligible, boardPicks, isBoardPick, toggleBoardPick } from "../ui/Pieces.js";
import { addHomeBirds, chooseHomeBird, clearHomeBird, isHomeBird } from "../ui/HomeBirds.js";
import { isSupporter } from "../ui/Supporter.js";
import { unlockSecret } from "../ui/Secrets.js";

const COLS = 4;
const GAP = 6;
const CARD_W = Math.floor((GAME_WIDTH - 20 - (COLS - 1) * GAP) / COLS);
const CARD_H = 108;
const LEFT = (GAME_WIDTH - (COLS * CARD_W + (COLS - 1) * GAP)) / 2;
const ART = 66;
const TABS_Y = 120;
const FILTER_Y = 164; // the 🔍 search + Have / Missing row, under the tabs
const VIEW = { top: 186, bottom: 672 }; // the scrolling window
const SHOWS = [["all", "All"], ["have", "Have"], ["missing", "Missing"]];
// 🐦 bird type: every bird, the pet birds' skins, the drawn birds, or one bird's skins only
/** "Other": any bird that isn't a pet bird or a BIRDSSEED member (the castle's friends and monsters, the witch, Bird'dela, secrets like Birdmantha). */
const EGGS_Y = 706;
const ORACLE_Y = 766;
const TABS = ["all", ...TIERS, "secret", "incubator"];
const TIER_ORDER = [...TIERS, "secret"];
const SHOP_EGGS = [...EGGS, MAGIC_EGG]; // the row of eggs to buy at the bottom

const pct = (p) => `${p >= 0.1 ? Math.round(p * 100) : Math.round(p * 1000) / 10}%`;

/** The birds you put in the 🪺 cage (ids). */
const cagePicks = () => getSettings().cageBirds || [];

export default class AviaryScene extends Phaser.Scene {
  constructor() {
    super("AviaryScene");
  }

  /** back: the screen ‹ goes to (the title screen's 🐦 Aviary tile passes "TitleScene"). */
  init(data) { this.back = data?.back ?? "HomeScene"; }

  create() {
    try { checkCastleComplete(); } catch (e) { console.error(e); } // (Ye Olde ThereBirdfore, once every other pack skin and secret is in)
    // Phaser reuses this scene object on every visit, so last visit's (destroyed) cards, filter row and tween
    // are still attached here. Clear them first: the backdrop watcher paints straight away, and painting the
    // old, destroyed filter row crashed create() and froze the Aviary on every visit after the first.
    this.cards = [];
    this.eggCards = [];
    this.filterRow = null;
    this.tabs = null;
    this.tabStats = null;
    this.incubatorPulse = null;
    this.pendingTap = null;
    this.lastTabTap = null;
    this.lastBarTap = null;
    const cx = GAME_WIDTH / 2;
    addPastelBackdrop(this);
    addHomeButton(this, () => this.scene.start(this.back), this.back === "HomeScene" ? undefined : "‹ Back");
    this.add.text(cx, 40, "Aviary", { fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: COLORS.ink }).setOrigin(0.5);
    this.add.text(GAME_WIDTH - 14, 14, "🪺 Cage", {
      fontFamily: FONT, fontSize: "17px", fontStyle: "bold", color: COLORS.text, backgroundColor: "#3a3226", padding: { x: 12, y: 10 },
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).onTap(() => this.openCage());
    this.balance = this.add.text(cx, 78, "", {
      fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b", padding: { x: 12, y: 5 },
    }).setOrigin(0.5);
    this.dialog = null;
    this.items = fullCollection();
    this.tab = TABS.includes(getSettings().aviaryTab) ? getSettings().aviaryTab : "all";

    // the scrolling collection
    this.grid = this.add.container(0, 0);
    const maskShape = this.make.graphics({ add: false });
    maskShape.fillStyle(0xffffff, 1).fillRect(0, VIEW.top, GAME_WIDTH, VIEW.bottom - VIEW.top);
    this.grid.setMask(maskShape.createGeometryMask());
    this.scrollBar = this.add.graphics();
    this.scroll = 0;
    this.velocity = 0;
    this.setupScrolling();

    this.buildTabs();
    this.query = ""; // 🔍 what's typed in the search (not saved)
    this.show = SHOWS.some(([v]) => v === getSettings().aviaryShow) ? getSettings().aviaryShow : "all";
    this.kind = getSettings().aviaryKind ?? "all";
    if (!this.kindOk(this.kind)) this.kind = "all";
    this.buildFilterRow();
    this.events.once("shutdown", () => this.closeSearch());
    // the Incubator tab bobs while eggs are waiting there (and you're not looking at it), so nobody loses their eggs
    const inc = this.tabs.find((t) => t.t === "incubator");
    this.incubatorPulse = this.tweens.add({ targets: [inc.label, inc.count], scale: 1.18, duration: 420, yoyo: true, repeat: -1, ease: "Sine.easeInOut", paused: true });
    this.eggButtons = SHOP_EGGS.map((egg, i) => this.eggButton(egg, cx + (i - (SHOP_EGGS.length - 1) / 2) * 94));
    this.oracleButton = this.add.text(cx, ORACLE_Y, "", {
      fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: "#f6ecff", backgroundColor: "#5a3a7a",
      padding: { x: 6, y: 9 }, fixedWidth: 300, align: "center",
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => this.askDivination());
    this.footer = this.add.text(cx, 808, "", { fontFamily: FONT, fontSize: "12px", color: COLORS.inkSoft, align: "center" }).setOrigin(0.5, 0);
    this.buildGrid();
    this.refresh();
  }

  // ---------- tier tabs ----------

  buildTabs() {
    const w = (GAME_WIDTH - 20 - (TABS.length - 1) * 4) / TABS.length;
    this.tabs = TABS.map((t, i) => {
      const x = 10 + i * (w + 4) + w / 2;
      const g = this.add.graphics();
      const label = fitText(this.add.text(x, TABS_Y - 7, t === "all" ? "All" : t === "incubator" ? "Incubator" : TIER_INFO[t].name, {
        fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: "#ffffff",
      }).setOrigin(0.5), w - 4, 14, 7);
      const count = this.add.text(x, TABS_Y + 8, "", { fontFamily: FONT, fontSize: "11px", color: "#ffffff" }).setOrigin(0.5);
      this.add.zone(x, TABS_Y, w, 40).setInteractive({ useHandCursor: true }).onTap(() => {
        if (this.dialog) return;
        // dev mode: a double-tap on a tab unlocks every bird in it
        if (isDevMode() && t !== "incubator") {
          const now = this.time.now;
          if (this.lastTabTap?.t === t && now - this.lastTabTap.at < 350) { this.lastTabTap = null; return this.cheatTab(t); }
          this.lastTabTap = { t, at: now };
        }
        if (this.tab === t) return;
        tick();
        this.tab = t;
        setSetting("aviaryTab", t);
        this.buildGrid();
        this.refresh();
      });
      return { t, x, w, g, label, count };
    });
    // ONE watcher repaints the tabs, the filter row and every card as the background fades. (Each card used to
    // have its own, never removed while you stayed here, and each re-read the whole save: with ~265 birds and a
    // grid rebuilt on every tab tap and search, that piled up into thousands a frame and froze the Aviary.)
    followBackdrop(this, (bg) => {
      this.bg = bg;
      this.paintTabs();
      if (this.filterRow) this.paintFilterColors();
      for (const c of this.cards ?? []) if (c.shown) c.paint(bg); // (hidden cards catch up when they scroll into view: cull())
      for (const c of this.eggCards ?? []) if (c.shown) c.paint(bg);
    });
  }

  /** Tab colours. Counts and the egg total come from refresh() (tabStats), so a repaint never reads the save. */
  paintTabs() {
    const stats = this.tabStats ?? { counts: {}, eggs: 0 };
    for (const tab of this.tabs ?? []) {
      const on = tab.t === this.tab;
      const waiting = tab.t === "incubator" && !on && stats.eggs > 0; // (eggs to hatch: lit up gold and bobbing)
      const color = tab.t === "all" ? 0xf2d16b : tab.t === "incubator" ? 0xf6ecd2 : TIER_INFO[tab.t].color;
      tab.g.clear().fillStyle(on ? color : waiting ? 0xf2d16b : tone(this.bg ?? 0xb8d8c8, SHADES.strip), 1)
        .fillRoundedRect(tab.x - tab.w / 2, TABS_Y - 19, tab.w, 38, 9)
        .lineStyle(on ? 2.5 : 1.5, 0x000000, on ? 1 : 0.5).strokeRoundedRect(tab.x - tab.w / 2, TABS_Y - 19, tab.w, 38, 9);
      tab.count.setText(tab.t === "incubator" ? `🥚${stats.eggs}` : stats.counts[tab.t] ?? "");
      const ink = on || waiting ? "#1d1a14" : "#ffffff";
      tab.label.setColor(ink); tab.count.setColor(ink);
      if (tab.t === "incubator" && this.incubatorPulse) {
        if (waiting) this.incubatorPulse.resume();
        else { this.incubatorPulse.pause(); tab.label.setScale(1); tab.count.setScale(1); }
      }
    }
  }

  // ---------- 🔍 search and filter ----------

  buildFilterRow() {
    const left = 10, right = GAME_WIDTH - 10, chipW = 54, kindW = 66, gap = 4;
    const searchW = right - left - SHOWS.length * (chipW + gap) - (kindW + gap);
    this.filterRow = this.add.container(0, 0);
    // the search pill: tap to type; ✕ clears it
    this.searchBg = this.add.graphics();
    this.searchText = this.add.text(left + 12, FILTER_Y, "", { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#1d1a14" }).setOrigin(0, 0.5);
    const searchZone = this.add.zone(left + searchW / 2, FILTER_Y, searchW, 34).setInteractive({ useHandCursor: true }).onTap(() => { if (!this.dialog) this.openSearch(); });
    this.clearSearch = this.add.text(left + searchW - 8, FILTER_Y, "✕", { fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#1d1a14", padding: { x: 8, y: 4 } })
      .setOrigin(1, 0.5).setInteractive({ useHandCursor: true }).onTap(() => { if (!this.dialog) { tick(); this.setQuery(""); } });
    this.searchW = searchW;
    // All · Have · Missing
    this.showChips = SHOWS.map(([v, label], k) => {
      const x = left + searchW + gap + k * (chipW + gap) + chipW / 2;
      const g = this.add.graphics();
      const t = this.add.text(x, FILTER_Y, label, { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: "#1d1a14" }).setOrigin(0.5);
      const zone = this.add.zone(x, FILTER_Y, chipW, 34).setInteractive({ useHandCursor: true }).onTap(() => {
        if (this.dialog || this.show === v) return;
        tick();
        this.show = v;
        setSetting("aviaryShow", v);
        this.buildGrid(); this.refresh();
      });
      return { v, x, g, t, zone };
    });
    // 🐦 Type ▾: pick a kind of bird
    const kx = right - kindW / 2;
    this.kindChip = { x: kx, w: kindW, g: this.add.graphics(), t: this.add.text(kx, FILTER_Y, "", { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: "#1d1a14" }).setOrigin(0.5) };
    const kindZone = this.add.zone(kx, FILTER_Y, kindW, 34).setInteractive({ useHandCursor: true }).onTap(() => { if (!this.dialog) this.askKind(); });
    this.filterRow.add([this.searchBg, searchZone, this.searchText, this.clearSearch, ...this.showChips.flatMap((c) => [c.g, c.t, c.zone]), this.kindChip.g, this.kindChip.t, kindZone]);
    this.paintFilterRow();
  }

  paintFilterRow() {
    const incubator = this.tab === "incubator";
    this.filterRow.setVisible(!incubator); // (the Incubator holds eggs, not birds)
    if (incubator) return;
    const searching = !!this.query;
    this.searchText.setFontSize(14).setText(searching ? `🔍 "${this.query}"` : "🔍 Search birds…").setAlpha(searching ? 1 : 0.6);
    fitText(this.searchText, this.searchW - (searching ? 46 : 20), 26, 10);
    this.clearSearch.setVisible(searching);
    this.paintFilterColors();
  }

  /** The filter row's colours only (cheap: the backdrop watcher calls this as the colour fades). */
  paintFilterColors() {
    if (this.tab === "incubator") return;
    const strip = tone(this.bg ?? 0xb8d8c8, SHADES.strip);
    const searching = !!this.query;
    this.searchBg.clear().fillStyle(searching ? 0xf2d16b : 0xfbf8f2, 1).fillRoundedRect(10, FILTER_Y - 16, this.searchW, 32, 16)
      .lineStyle(1.5, 0x000000, 0.6).strokeRoundedRect(10, FILTER_Y - 16, this.searchW, 32, 16);
    for (const c of this.showChips) {
      const on = c.v === this.show;
      c.g.clear().fillStyle(on ? 0xf2d16b : strip, 1).fillRoundedRect(c.x - 27, FILTER_Y - 16, 54, 32, 10)
        .lineStyle(on ? 2 : 1.5, 0x000000, on ? 0.9 : 0.45).strokeRoundedRect(c.x - 27, FILTER_Y - 16, 54, 32, 10);
      c.t.setColor(on ? "#1d1a14" : "#ffffff");
    }
    const k = this.kindChip, on = this.kind !== "all";
    k.g.clear().fillStyle(on ? 0xf2d16b : strip, 1).fillRoundedRect(k.x - k.w / 2, FILTER_Y - 16, k.w, 32, 10)
      .lineStyle(on ? 2 : 1.5, 0x000000, on ? 0.9 : 0.45).strokeRoundedRect(k.x - k.w / 2, FILTER_Y - 16, k.w, 32, 10);
    k.t.setFontSize(13).setText(kindChip(this.kind)).setColor(on ? "#1d1a14" : "#ffffff");
    fitText(k.t, k.w - 8, 13, 8);
  }

  /** The bird types you can filter by: all, pets, drawn, each pet bird (and the BIRDSSEED birds once you own the pack). */
  kindOptions() { return kindOptions(); }

  kindOk(kind) { return this.kindOptions().includes(kind); }

  /** Does a bird belong to the chosen type? */
  kindMatches(item) { return kindMatches(this.kind, item); }

  /** The 🐦 Type picker: a grid of bird types. */
  askKind() {
    tick();
    const cx = GAME_WIDTH / 2;
    const box = this.add.container(0, 0).setDepth(30);
    this.dialog = box;
    const close = () => { box.destroy(); this.dialog = null; };
    box.add(this.add.rectangle(cx, 422, GAME_WIDTH, 844, 0x0d0b08, 0.82).setInteractive());
    box.add(this.add.text(cx, 110, "🐦 Bird type", { fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color: COLORS.text }).setOrigin(0.5));
    const opts = this.kindOptions();
    const n = opts.filter((k) => k in KINDS).length; // (All · Pets · Drawn · BIRDSSEED get a full-width row each)
    const colW = 172, rowH = 50, top = 170;
    opts.forEach((kind, i) => {
      const label = kindLabel(kind); // (Other sits with the birds, last)
      const col = i < n ? -1 : (i - n) % 2, row = i < n ? i : n + Math.floor((i - n) / 2);
      // the kinds (All · Pets · Drawn · BIRDSSEED) sit on their own, full width; the birds go two to a row
      const x = col === -1 ? cx : cx + (col === 0 ? -1 : 1) * (colW / 2 + 4);
      const b = addButton(this, x, top + row * rowH + (i < n ? 0 : 8), label, () => {
        close();
        if (this.kind === kind) return;
        this.kind = kind;
        setSetting("aviaryKind", kind);
        this.buildGrid(); this.refresh();
      }, { primary: kind === this.kind, fontSize: 16, padY: 9, width: col === -1 ? colW * 2 + 8 : colW, armDelay: POPUP_ARM_MS });
      box.add(b);
    });
    const rows = n + Math.ceil((opts.length - n) / 2);
    box.add(addButton(this, cx, top + rows * rowH + 24, "Close", close, { fontSize: 17, armDelay: POPUP_ARM_MS }));
  }

  setQuery(q) {
    const next = cleanQuery(q);
    if (next === this.query) return;
    this.query = next;
    this.buildGrid(); this.refresh();
  }

  /** Does a bird pass the search and the Have / Missing filter? (unfound secrets never match a search) */
  matches(item, owned) {
    const have = owned.includes(item.id);
    if (!this.kindMatches(item)) return false;
    if (this.show === "have" && !have) return false;
    if (this.show === "missing" && have) return false;
    return searchMatches(item, this.query, have);
  }

  /** The search box: a real text field over the game (the iPhone keyboard needs one), filtering as you type (ui/BirdFilter.js). */
  openSearch() {
    tick();
    openBirdSearch({ value: this.query, onChange: (v) => this.setQuery(v), onDone: (v) => { if (this.sys.isActive()) this.setQuery(v); } });
  }

  closeSearch() { closeBirdSearch(); }

  // ---------- the collection grid ----------

  buildGrid() {
    this.grid.removeAll(true);
    this.cards = [];
    this.eggCards = [];
    if (this.filterRow) this.paintFilterRow();
    if (this.tab === "incubator") return this.buildIncubator();
    const tiers = this.tab === "all" ? TIER_ORDER : [this.tab];
    const owned = getWallet().birds;
    const filtering = !!this.query.trim() || this.show !== "all";
    let y = VIEW.top + 6;
    let shown = 0;
    for (const tier of tiers) {
      const all = this.items.filter((i) => i.tier === tier);
      const list = aviarySort(all.filter((i) => this.matches(i, owned))); // (Heather, Canariana, Espresso… then the rest)
      if (filtering && !list.length && this.tab === "all") continue; // (searching everything: skip tiers with no matches)
      shown += list.length;
      y = this.sectionHeader(tier, all, y);
      if (!list.length) {
        this.grid.add(this.add.text(GAME_WIDTH / 2, y + 22, filtering ? "No matches here." : `No ${TIER_INFO[tier].name.toLowerCase()} birds here.`, {
          fontFamily: FONT, fontSize: "13px", fontStyle: "italic", color: COLORS.inkSoft,
        }).setOrigin(0.5));
        y += 52;
        continue;
      }
      list.forEach((item, i) => this.cards.push(this.addCard(item, LEFT + (i % COLS) * (CARD_W + GAP), y + Math.floor(i / COLS) * (CARD_H + GAP))));
      y += Math.ceil(list.length / COLS) * (CARD_H + GAP) + 8;
    }
    if (filtering && !shown && this.tab === "all") {
      this.grid.add(this.add.text(GAME_WIDTH / 2, y + 40, this.query.trim() ? `No birds match "${this.query.trim()}".` : this.show === "have" ? "You don't have any birds yet!" : "You've found every bird. Wow!", {
        fontFamily: FONT, fontSize: "14px", fontStyle: "italic", color: COLORS.inkSoft, align: "center", wordWrap: { width: GAME_WIDTH - 40 },
      }).setOrigin(0.5));
      y += 80;
    }
    this.maxScroll = Math.max(0, y - VIEW.bottom);
    this.setScroll(0);
  }

  sectionHeader(tier, list, y) {
    const info = TIER_INFO[tier];
    const wallet = getWallet();
    const g = this.add.graphics();
    g.fillStyle(info.color, 1).fillRoundedRect(LEFT, y, GAME_WIDTH - LEFT * 2, 28, 9).lineStyle(2, 0x000000, 1).strokeRoundedRect(LEFT, y, GAME_WIDTH - LEFT * 2, 28, 9);
    const owned = list.filter((i) => wallet.birds.includes(i.id)).length;
    const blurb = { common: "drawn birds & colour morphs", uncommon: "drawn & pet birds", rare: "pet birds", legendary: "pet birds", secret: "earned, never hatched" }[tier];
    this.grid.add([g,
      this.add.text(LEFT + 12, y + 14, `${info.name.toUpperCase()}  ·  ${owned}/${list.length}`, { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#1d1a14" }).setOrigin(0, 0.5),
      this.add.text(GAME_WIDTH - LEFT - 12, y + 14, blurb, { fontFamily: FONT, fontSize: "11px", color: "#1d1a14" }).setOrigin(1, 0.5),
    ]);
    // dev mode: a double-tap on the tier bar unlocks every bird in that tier
    const zone = this.add.zone(GAME_WIDTH / 2, y + 14, GAME_WIDTH - LEFT * 2, 28).setInteractive().onTap((p) => {
      if (this.dialog || !isDevMode() || p.y < VIEW.top || p.y > VIEW.bottom) return;
      const now = this.time.now;
      if (this.lastBarTap?.tier === tier && now - this.lastBarTap.at < 350) { this.lastBarTap = null; return this.cheatTab(tier); }
      this.lastBarTap = { tier, at: now };
    });
    this.grid.add(zone);
    return y + 36;
  }

  addCard(item, x, y) {
    const info = TIER_INFO[item.tier];
    const g = this.add.graphics();
    const img = this.add.image(x + CARD_W / 2, y + 5 + ART / 2, itemKey(this, item));
    img.setScale(Math.min(ART / img.width, ART / img.height));
    const name = this.add.text(x + CARD_W / 2, y + ART + 8, item.name, {
      fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: "#ffffff", align: "center", wordWrap: { width: CARD_W - 8 },
    }).setOrigin(0.5, 0);
    const card = { item, x, y, g, img, name, bg: this.bg ?? currentBackdropColor(), owned: false };
    // (owned is set by refresh(); the scene's one backdrop watcher calls paint as the colour fades)
    card.paint = (bg = card.bg) => {
      card.bg = bg;
      g.clear();
      g.fillStyle(tone(bg, card.owned ? SHADES.card : SHADES.strip), 1).fillRoundedRect(x, y, CARD_W, CARD_H, 12);
      g.lineStyle(item.tier === "common" ? 2 : 3.5, item.tier === "common" ? 0x000000 : info.color, 1).strokeRoundedRect(x, y, CARD_W, CARD_H, 12);
    };
    const zone = this.add.zone(x + CARD_W / 2, y + CARD_H / 2, CARD_W, CARD_H).setInteractive({ useHandCursor: true })
      .onTap((p) => { if (p.y >= VIEW.top && p.y <= VIEW.bottom && card.heldFrom !== p.downTime) this.cardTapped(card); }); // ignore cards scrolled out of view
    // dev mode: a long press on a bird unlocked by double-tap keeps it for good
    zone.on("pointerdown", (p) => {
      if (!isDevMode() || this.dialog || p.y < VIEW.top || p.y > VIEW.bottom) return;
      const timer = this.time.delayedCall(650, () => {
        zone.off("pointermove", moved);
        if (!p.isDown || Math.hypot(p.x - p.downX, p.y - p.downY) > 14) return;
        card.heldFrom = p.downTime; // (so letting go isn't also a tap)
        this.pendingTap?.timer.remove(); this.pendingTap = null;
        this.keepBird(card);
      });
      const moved = (q) => { if (Math.hypot(q.x - q.downX, q.y - q.downY) > 14) { timer.remove(); zone.off("pointermove", moved); } };
      zone.on("pointermove", moved);
    });
    card.parts = [g, img, name, zone];
    card.shown = true;
    this.grid.add(card.parts);
    return card;
  }

  eggButton(egg, x) {
    return this.add.text(x, EGGS_Y, "", {
      fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: egg.id === "magic" ? "#f6ecff" : "#1d1a14",
      backgroundColor: { speckled: "#f6ecd2", golden: "#f2c84a", rainbow: "#e8b8f0", magic: "#5a3a7a" }[egg.id],
      padding: { x: 2, y: 8 }, fixedWidth: 90, align: "center", lineSpacing: 2,
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => (egg.id === "magic" ? this.askBuyMagic() : this.askBuy(egg)));
  }

  refresh() {
    const wallet = getWallet();
    this.balance.setText(`★ ${wallet.points.toLocaleString()} points`);
    SHOP_EGGS.forEach((egg, i) => {
      this.eggButtons[i].setText(`${egg.emoji} ${egg.name.replace(" Egg", "")}\n${egg.cost.toLocaleString()} ★`);
      this.eggButtons[i].setAlpha(wallet.points >= egg.cost ? 1 : 0.55);
    });
    const open = divinationOpen(wallet, this.items);
    this.oracleButton.setText(wallet.birds.length < DIVINATION.MIN_BIRDS
      ? `🔮 Feather Oracle · 🔒 at ${DIVINATION.MIN_BIRDS} birds (${wallet.birds.length}/${DIVINATION.MIN_BIRDS})`
      : open ? `🔮 Feather Oracle · ${DIVINATION.COST} ★ a try` : "🔮 Feather Oracle · every bird found!");
    this.oracleButton.setAlpha(open && wallet.points >= DIVINATION.COST ? 1 : 0.6);
    const have = new Set(wallet.birds);
    const counts = { all: `${this.items.filter((i) => have.has(i.id)).length}/${this.items.length}` };
    for (const t of TIER_ORDER) { const list = this.items.filter((i) => i.tier === t); counts[t] = `${list.filter((i) => have.has(i.id)).length}/${list.length}`; }
    this.tabStats = { counts, eggs: totalEggs(wallet) };
    for (const c of this.cards) {
      const owned = have.has(c.item.id);
      c.owned = owned;
      if (owned) c.img.clearTint().setAlpha(1);
      else c.img.setTintFill(0x1d1a14).setAlpha(0.55);
      const n = countOf(wallet, c.item.id);
      const label = owned ? `${c.item.name}${n > 1 ? ` ×${n}` : ""}` : c.item.tier === "secret" ? "✨ Secret" : "🔒 Locked";
      if (label !== c.label) { // (re-fitting ~265 names on every refresh was slow: only when a label changes)
        c.label = label;
        c.name.setFontSize(11).setText(label);
        fitText(c.name, CARD_W - 8, 26, 8); // (long names shrink to fit the card)
      }
      c.paint();
    }
    for (const c of this.eggCards ?? []) c.paint();
    this.paintTabs();
    const got = this.items.filter((i) => wallet.birds.includes(i.id)).length;
    const reps = wallet.repeats || 0;
    this.footer.setText(`${got}/${this.items.length} collected · ${reps} repeat${reps === 1 ? "" : "s"} · ${wallet.earned.toLocaleString()} ★ earned · ${wallet.perfects} perfect`);
  }

  /** A tap on a card. In dev mode, wait a moment to see if it's a double-tap (= unlock it until the app reloads). */
  cardTapped(card) {
    if (this.dialog) return;
    if (!isDevMode()) return this.tapCard(card);
    if (this.pendingTap?.card === card) {
      this.pendingTap.timer.remove();
      this.pendingTap = null;
      return this.cheat(card);
    }
    this.pendingTap?.timer.remove();
    this.pendingTap = { card, timer: this.time.delayedCall(300, () => { this.pendingTap = null; this.tapCard(card); }) };
  }

  /** Dev mode, a long press on a bird unlocked by double-tap: it's yours for good (stays after a reload, and after dev mode ends). */
  keepBird(card) {
    const { item } = card;
    const wallet = getWallet();
    if (!wallet.birds.includes(item.id)) { tick(); return this.toast(`Double-tap ${item.name} to unlock it first, then long-press to keep it.`); }
    if (!wallet.cheated?.includes(item.id)) { tick(); return this.toast(`You already have ${item.name} for good.`); }
    saveWallet(keepForReal(wallet, item.id));
    chime();
    this.toast(`🛠 ${item.name} added to your Aviary for good`);
    this.refresh();
  }

  /** Dev mode: unlock every bird in a tab until the app reloads. */
  cheatTab(t) {
    const items = this.items.filter((i) => t === "all" || i.tier === t);
    const n = items.filter((i) => cheatBird(i.id)).length;
    if (n) chime(); else tick();
    this.toast(n ? `🛠 Unlocked ${n} bird${n === 1 ? "" : "s"} (until you reload)` : "You already have every bird here.");
    this.refresh();
  }

  /** Dev mode: unlock this bird until the app reloads. */
  cheat(card) {
    const { item } = card;
    if (!cheatBird(item.id)) return this.toast(`You already have ${item.name}.`);
    chime();
    this.toast(`🛠 ${item.name} unlocked (until you reload)`);
    this.refresh();
  }

  tapCard(card) {
    if (this.dialog) return;
    const { item } = card;
    const wallet = getWallet();
    const close = () => { this.dialog?.destroy(); this.dialog = null; };
    if (!wallet.birds.includes(item.id)) {
      tick();
      if (item.supporterOnly) return this.toast(isSupporter() ? "💛 A supporter bird! It hatches from eggs." : "💛 A supporter bird: supporters can hatch it from eggs. Tap 💛 on the home screen to see how.");
      if (item.tier === "secret") return this.toast("✨ A secret bird. Nobody's telling how to find it.");
      if (item.needsSecret && !wallet.birds.includes(item.needsSecret)) return this.toast("✨ This one only hatches once you've found a certain secret bird…");
      if (item.variantOf) return this.toast("A colour morph! It only hatches from eggs.");
      if (item.drawn) return this.toast("Hatch an egg or ask the 🔮 Feather Oracle to get this bird!");
      if (item.pack === TIMELINES && item.friend) return this.toast("🌀 A Timelines friend! Beat the story, then replay its very last battle to bring one home.");
      if (item.pack === TIMELINES) return this.toast("🌀 A Timelines skin! It hatches from the Multiversal Egg: replay any level at the End of All Things for a 50% chance at one.");
      if (item.pack === CASTLE) return this.toast("🏰 A CastleCrawl skin! Win it in the castle: free friends, beat floors and replay rooms.");
      if (item.pack) return this.toast(`A BIRDSSEED bird! Only the BIRDSSEED Egg hatches it: win Grand Birdano to earn them.`);
      return this.toast(`A ${TIER_INFO[item.tier].name.toLowerCase()} bird!${item.eggOnly ? ` Only hatches from the ${item.bird} Egg.` : ` Rainbow Eggs and ${item.bird ? `the ${item.bird} Egg` : "bird eggs"} have the best odds.`}`);
    }
    chirp(2);
    const bird = item.drawn || item.barn ? drawnBird(item.id) : null; // (a drawn bird, colour morph or barn bird: its fact)
    // secrets: their description, then how you found it
    const found = item.tier === "secret" && item.found ? `🔍 How you found it: ${item.found}` : "";
    const about = bird ? bird.fact
      : item.descriptionOnly ? item.description
      : item.description ? `✨ ${item.description}`
      : found ? "" : `${TIER_INFO[item.tier].name} ${item.bird ? birdName(item.bird) : ""}`.trim();
    const message = [about, found].filter(Boolean).join("\n\n");
    // Pet birds can float on the home screen (one of each kind); a Heather becomes your default Heather (title screen + games)
    // takes the big spot in the middle instead
    const floats = item.url && item.bird && !item.drawn && item.tier !== "common";
    const heather = item.bird === "Heather";
    const onHome = floats && isHomeBird(item);
    const secondary = !floats ? undefined
      : onHome && heather ? { label: "↺ Back to classic Heather", onPress: () => { clearHomeBird("Heather"); chime(); close(); this.toast("Classic Heather is your default Heather again."); } }
      : onHome ? { label: "🏠 Floating on home ✓", onPress: close }
      : { label: heather ? "⭐ Make my default Heather" : "🏠 Float on home screen", onPress: () => {
        chooseHomeBird(item); chime(); close();
        this.toast(heather ? `${item.name} is your default Heather: on the title screen and watching your games!` : `${item.name} is floating on the home screen!`);
      } };
    // Settings → "Shuffle only my picks": pick up to 10 birds for the any-bird boards here
    const picking = getSettings().shufflePicksOnly && boardEligible(item);
    const picked = picking && isBoardPick(item);
    const primary = !picking ? { label: "Lovely!", onPress: close }
      : { label: picked ? `📌 On my boards ✓ (${boardPicks().length}/${MAX_BOARD_PICKS})` : `📌 Pick for my boards (${boardPicks().length}/${MAX_BOARD_PICKS})`, onPress: () => {
        if (!toggleBoardPick(item)) { tick(); close(); return this.toast(`You've picked ${MAX_BOARD_PICKS} already. Unpick one first.`); }
        chime(); close();
        this.toast(picked ? `${item.name} is off your boards.` : `${item.name} will be on your Birddoku, Preening and Flocking boards!`);
      } };
    this.dialog = showDialog(this, { title: item.name, message, primary, secondary: secondary ?? (picking ? { label: "Lovely!", onPress: close } : undefined), depth: 30, titleStyle: NAME_FONTS[item.nameFont] });
    const img = this.add.image(GAME_WIDTH / 2, 422 - 190, itemKey(this, item));
    img.setScale(Math.min(170 / img.width, 170 / img.height));
    this.dialog.add(img);
    // 🪺 put this bird in the cage (or take it out), like picking who floats on the home screen
    const inCage = cagePicks().includes(item.id);
    this.dialog.add(this.add.text(22, 130, inCage ? "🪺 In my cage ✓" : "🪺 Put in my cage", {
      fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: inCage ? "#1d1a14" : COLORS.text,
      backgroundColor: inCage ? "#f2d16b" : "#3a3226", padding: { x: 10, y: 7 },
    }).setInteractive({ useHandCursor: true }).onTap(() => {
      const picks = cagePicks();
      setSetting("cageBirds", inCage ? picks.filter((id) => id !== item.id) : [...picks, item.id]);
      chime(); close();
      this.toast(inCage ? `${item.name} is out of your cage.` : `${item.name} is in your cage! (${picks.length + 1} picked)`);
    }));
    // 🎮 a secret you own: replay its mini-game (top right; secrets are never board picks, so the ✕ never sits there)
    const replay = item.tier === "secret" && Object.keys(SECRET_GAMES).find((k) => SECRET_GAMES[k].secret === item.id);
    if (replay) {
      this.dialog.add(this.add.text(GAME_WIDTH - 22, 130, "🎮 Replay mini-game", {
        fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#c88ae8", padding: { x: 10, y: 7 },
      }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).onTap(() => { chime(); close(); startSecretGame(replay, this); }));
    }
    // 🥚 Swap: 3 copies of a pet bird's picture → its bird's Swap Egg, always a picture of that bird you don't have
    // (a pack's bird → that pack's Swap Egg, always a pack skin you don't have)
    if (isSwappable(item)) {
      const n = countOf(wallet, item.id);
      const packName = item.pack === CASTLE ? "Castle" : item.pack === TIMELINES ? "Timelines" : item.pack ? "BIRDSSEED" : null;
      const egg = swapEggOf(item), who = packName ?? birdName(item.bird);
      const left = freshForItem(item, this.items, { supporter: isSupporter(), owned: wallet.birds }).length;
      const ready = n >= SWAP_COPIES;
      // (maxed out: every bird that egg could hatch is already yours, so the copies trade for ★ instead)
      const maxed = left === 0;
      const swapText = maxed
        ? `⭐ Trade ${SWAP_COPIES} for ${SWAP_STARS} ★ (${Math.min(n, SWAP_COPIES)}/${SWAP_COPIES})`
        : `🥚 Swap ${SWAP_COPIES} for a ${packName ?? item.bird} Egg (${Math.min(n, SWAP_COPIES)}/${SWAP_COPIES})`;
      const swap = addButton(this, GAME_WIDTH / 2, 422 + 172, swapText, () => {
        if (maxed) {
          if (n < SWAP_COPIES) { tick(); return this.toast(`You have every ${who} bird an egg can hatch! Get ${SWAP_COPIES} of ${item.name} to trade them for ${SWAP_STARS} ★.`); }
          const paid = swapForStars(getWallet(), item);
          if (!paid) return tick();
          saveWallet(paid);
          chime(); close();
          this.refresh();
          return this.toast(`You kept one ${item.name} and got ${SWAP_STARS} ★!`);
        }
        if (n < SWAP_COPIES) { tick(); return this.toast(`Get ${SWAP_COPIES} of ${item.name} to swap them for a ${egg.name} that always hatches a ${who} bird you don't have.`); }
        const next = swapForEgg(getWallet(), item);
        if (!next) return tick();
        saveWallet(next);
        chime(); close();
        this.toast(`You kept one ${item.name}. The ${egg.name} hatches a ${who} bird you don't have yet!`);
        this.flyToIncubator(egg, () => this.showTab("incubator"));
      }, { fontSize: 16, armDelay: POPUP_ARM_MS });
      if (!ready) swap.setAlpha(0.55);
      this.dialog.add(swap);
    }
    if (picking && secondary) { // (both buttons are taken, so a ✕ to just close)
      this.dialog.add(this.add.text(GAME_WIDTH - 22, 130, "✕", { fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color: COLORS.text, padding: { x: 8, y: 4 } })
        .setOrigin(1, 0).setInteractive({ useHandCursor: true }).onTap(close));
    }
  }

  // ---------- scrolling ----------

  setupScrolling() {
    const inView = (p) => p.y >= VIEW.top && p.y <= VIEW.bottom;
    this.input.on("pointerdown", (p) => {
      if (this.dialog || !inView(p)) return;
      this.drag = { y: p.y, scroll: this.scroll, lastY: p.y, lastT: this.time.now };
      this.velocity = 0;
    });
    this.input.on("pointermove", (p) => {
      if (!this.drag || !p.isDown) return;
      this.setScroll(this.drag.scroll - (p.y - this.drag.y));
      const dt = Math.max(1, this.time.now - this.drag.lastT);
      this.velocity = (this.drag.lastY - p.y) / dt; // px per ms
      this.drag.lastY = p.y; this.drag.lastT = this.time.now;
    });
    const release = () => {
      if (this.drag && this.time.now - this.drag.lastT > 80) this.velocity = 0; // held still before letting go
      this.drag = null;
    };
    this.input.on("pointerup", release);
    this.input.on("pointerupoutside", release);
    this.input.on("wheel", (_p, _objs, _dx, dy) => { if (!this.dialog) this.setScroll(this.scroll + dy); });
  }

  setScroll(value) {
    this.scroll = Phaser.Math.Clamp(value, 0, this.maxScroll ?? 0);
    this.grid.y = -this.scroll;
    const h = VIEW.bottom - VIEW.top;
    const bar = Math.max(40, (h * h) / (h + (this.maxScroll ?? 0)));
    const y = VIEW.top + (this.maxScroll ? (this.scroll / this.maxScroll) * (h - bar) : 0);
    this.scrollBar.clear();
    if (this.maxScroll) this.scrollBar.fillStyle(0x000000, 0.35).fillRoundedRect(GAME_WIDTH - 6, y, 4, bar, 2);
    this.cull();
  }

  /**
   * Only cards in (or near) the scrolling window are drawn. The mask hides the rest, but Phaser still drew
   * them every frame, and on the first visit the iPhone had to upload every bird's picture and name to the
   * graphics chip at once: with ~265 birds that could freeze the Aviary for a while.
   */
  cull() {
    const top = this.scroll + VIEW.top - CARD_H * 2, bottom = this.scroll + VIEW.bottom + CARD_H * 2;
    for (const c of [...(this.cards ?? []), ...(this.eggCards ?? [])]) {
      const on = c.y + CARD_H >= top && c.y <= bottom;
      if (on === c.shown) continue;
      c.shown = on;
      for (const o of c.parts) o.setVisible(on);
      if (on && this.bg !== undefined && c.bg !== this.bg) c.paint(this.bg); // (the background moved on while it was hidden)
    }
  }

  /** Bring a card into the middle of the view. */
  scrollToCard(card) {
    this.setScroll(card.y - VIEW.top - (VIEW.bottom - VIEW.top - CARD_H) / 2);
  }

  update(_t, delta) {
    if (this.drag || Math.abs(this.velocity) < 0.02) return;
    this.setScroll(this.scroll + this.velocity * delta); // a flick keeps gliding…
    this.velocity *= Math.pow(0.995, delta); // …and slows down
    if (this.scroll <= 0 || this.scroll >= this.maxScroll) this.velocity = 0;
  }

  // ---------- eggs ----------

  /** Buy a pack of a standard egg: 1, 3 or 5 go into the Incubator. */
  askBuy(egg) {
    if (this.dialog) return;
    const wallet = getWallet();
    if (wallet.points < egg.cost) { tick(); return this.toast(`A ${egg.name} costs ${egg.cost.toLocaleString()} ★. You need ${(egg.cost - wallet.points).toLocaleString()} more.`); }
    const odds = eggOdds(egg, this.items, { supporter: isSupporter(), owned: getWallet().birds });
    const lines = Object.entries(odds).map(([t, p]) => `${TIER_INFO[t].name} ${pct(p)}`).join(" · ");
    const cx = GAME_WIDTH / 2;
    const box = this.add.container(0, 0).setDepth(30);
    this.dialog = box;
    const close = () => { box.destroy(); this.dialog = null; };
    box.add(this.add.rectangle(cx, 422, GAME_WIDTH, 844, 0x0d0b08, 0.82).setInteractive());
    const img = this.add.image(cx, 196, eggTexture(this, egg)).setScale(0.72);
    box.add(img);
    box.add(fitText(this.add.text(cx, 290, `${egg.emoji} ${egg.name}`, { fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: COLORS.text }).setOrigin(0.5), GAME_WIDTH - 40, 40, 16));
    box.add(fitText(this.add.text(cx, 350, `${lines}\nBought eggs wait in the 🥚 Incubator tab (top right) until you tap them to hatch. Every 3rd copy of a bird gives ${REPEAT_REFUND} ★ back.`, {
      fontFamily: FONT, fontSize: "15px", color: COLORS.muted, align: "center", wordWrap: { width: GAME_WIDTH - 40 },
    }).setOrigin(0.5), GAME_WIDTH - 40, 60, 11));
    EGG_PACKS.forEach((n, k) => {
      const cost = egg.cost * n;
      const b = addButton(this, cx, 430 + k * 62, `Buy ${n} · ${cost.toLocaleString()} ★`, () => {
        const next = buyEggs(getWallet(), egg, n);
        if (!next) { tick(); return this.toast(`You need ${(cost - getWallet().points).toLocaleString()} more ★ for ${n}.`); }
        saveWallet(next);
        chime();
        close();
        this.toast(`${n === 1 ? `A ${egg.name} is` : `${n} ${egg.name}s are`} in the 🥚 Incubator! Tap an egg to hatch it.`);
        this.flyToIncubator(egg, () => this.showTab("incubator"));
      }, { primary: k === 0, armDelay: POPUP_ARM_MS });
      if (wallet.points < cost) b.setAlpha(0.5);
      box.add(b);
    });
    box.add(addButton(this, cx, 430 + EGG_PACKS.length * 62 + 6, "Not now", close, { fontSize: 17, armDelay: POPUP_ARM_MS }));
  }

  /** The Magic Egg: a random bird egg into the Incubator, and a 1 in 4 chance of the "Egg" secret. */
  askBuyMagic() {
    if (this.dialog) return;
    const egg = MAGIC_EGG;
    const wallet = getWallet();
    if (wallet.points < egg.cost) { tick(); return this.toast(`A ${egg.name} costs ${egg.cost.toLocaleString()} ★. You need ${(egg.cost - wallet.points).toLocaleString()} more.`); }
    const cx = GAME_WIDTH / 2;
    const box = this.add.container(0, 0).setDepth(30);
    this.dialog = box;
    const close = () => { box.destroy(); this.dialog = null; };
    box.add(this.add.rectangle(cx, 422, GAME_WIDTH, 844, 0x0d0b08, 0.82).setInteractive());
    box.add(this.add.image(cx, 196, eggTexture(this, egg)).setScale(0.72));
    box.add(fitText(this.add.text(cx, 290, `${egg.emoji} ${egg.name}`, { fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: COLORS.text }).setOrigin(0.5), GAME_WIDTH - 40, 40, 16));
    box.add(fitText(this.add.text(cx, 350, "Turns into a random bird's egg, ready in 🥚 The Incubator.\nIt's said there's something more inside, sometimes.", {
      fontFamily: FONT, fontSize: "15px", color: COLORS.muted, align: "center", wordWrap: { width: GAME_WIDTH - 40 },
    }).setOrigin(0.5), GAME_WIDTH - 40, 60, 11));
    box.add(addButton(this, cx, 430, `Buy · ${egg.cost.toLocaleString()} ★`, () => {
      const res = buyMagicEgg(getWallet());
      if (!res) { tick(); return this.toast(`You need ${(egg.cost - getWallet().points).toLocaleString()} more ★.`); }
      saveWallet(res.wallet);
      chime();
      close();
      this.toast(`✨ It turned into ${/^[aeiou]/i.test(res.egg.bird) ? "an" : "a"} ${res.egg.name}! It's in the 🥚 Incubator: tap it to hatch.`);
      if (res.secret) unlockSecret(MAGIC_EGG_SECRET);
      this.flyToIncubator(res.egg, () => this.showTab("incubator"));
    }, { primary: true, armDelay: POPUP_ARM_MS }));
    box.add(addButton(this, cx, 498, "Not now", close, { fontSize: 17, armDelay: POPUP_ARM_MS }));
  }

  /** An egg flies from the middle of the screen into the 🥚 Incubator tab, so you see where it went. */
  flyToIncubator(egg, done) {
    const tab = this.tabs.find((t) => t.t === "incubator");
    const img = this.add.image(GAME_WIDTH / 2, 300, eggTexture(this, egg)).setScale(0.6).setDepth(45);
    this.tweens.add({
      targets: img, x: tab.x, y: TABS_Y, scale: 0.12, duration: 520, ease: "Cubic.easeIn",
      onComplete: () => { img.destroy(); tock(); this.tweens.add({ targets: [tab.label, tab.count], scale: 1.35, duration: 110, yoyo: true }); done?.(); },
    });
  }

  showTab(t) {
    this.tab = t;
    setSetting("aviaryTab", t);
    this.buildGrid();
    this.refresh();
  }

  // ---------- 🥚 The Incubator ----------

  buildIncubator() {
    const wallet = getWallet();
    let y = VIEW.top + 6;
    const total = totalEggs(wallet);
    const g = this.add.graphics();
    g.fillStyle(0xf6ecd2, 1).fillRoundedRect(LEFT, y, GAME_WIDTH - LEFT * 2, 28, 9).lineStyle(2, 0x000000, 1).strokeRoundedRect(LEFT, y, GAME_WIDTH - LEFT * 2, 28, 9);
    this.grid.add([g,
      this.add.text(LEFT + 12, y + 14, `THE INCUBATOR  ·  ${total} egg${total === 1 ? "" : "s"}`, { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#1d1a14" }).setOrigin(0, 0.5),
      this.add.text(GAME_WIDTH - LEFT - 12, y + 14, total ? "tap an egg to hatch it" : "waiting to hatch", { fontFamily: FONT, fontSize: "11px", color: "#1d1a14" }).setOrigin(1, 0.5),
    ]);
    y += 36;
    const kinds = ALL_EGGS.filter((e) => eggCount(wallet, e.id) > 0);
    if (!kinds.length) {
      this.grid.add(this.add.text(GAME_WIDTH / 2, y + 40, "No eggs yet!\nBuy eggs below, or finish a game's 📅 daily puzzle\n(mistakes are fine) for a bird egg.", {
        fontFamily: FONT, fontSize: "14px", fontStyle: "italic", color: COLORS.inkSoft, align: "center",
      }).setOrigin(0.5));
      this.maxScroll = 0;
      return this.setScroll(0);
    }
    const all = this.add.text(GAME_WIDTH / 2, y + 22, `🐣 Hatch all ${total} back to back`, {
      fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b", padding: { x: 14, y: 9 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap((p) => { if (!this.dialog && p.y >= VIEW.top && p.y <= VIEW.bottom) this.hatchQueue(this.allEggIds()); });
    this.grid.add(all);
    y += 52;
    kinds.forEach((egg, i) => this.eggCards.push(this.addEggCard(egg, LEFT + (i % COLS) * (CARD_W + GAP), y + Math.floor(i / COLS) * (CARD_H + GAP))));
    y += Math.ceil(kinds.length / COLS) * (CARD_H + GAP) + 8;
    this.maxScroll = Math.max(0, y - VIEW.bottom);
    this.setScroll(0);
  }

  /** Every egg in the Incubator, one id per egg (standard eggs first). */
  allEggIds() {
    const wallet = getWallet();
    return ALL_EGGS.flatMap((e) => Array(eggCount(wallet, e.id)).fill(e.id));
  }

  addEggCard(egg, x, y) {
    const g = this.add.graphics();
    const img = this.add.image(x + CARD_W / 2, y + 5 + ART / 2, eggTexture(this, egg));
    img.setScale(Math.min(ART / img.width, ART / img.height));
    const name = fitText(this.add.text(x + CARD_W / 2, y + ART + 8, `${egg.name.replace(" Egg", "")} ×${eggCount(getWallet(), egg.id)}`, {
      fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: "#ffffff", align: "center", wordWrap: { width: CARD_W - 8 },
    }).setOrigin(0.5, 0), CARD_W - 8, 26, 8);
    const card = { egg, x, y, g, bg: this.bg ?? currentBackdropColor() };
    card.paint = (bg = card.bg) => {
      card.bg = bg;
      g.clear().fillStyle(tone(bg, SHADES.card), 1).fillRoundedRect(x, y, CARD_W, CARD_H, 12);
      g.lineStyle(3, egg.bird ? 0xf2b81a : 0x000000, 1).strokeRoundedRect(x, y, CARD_W, CARD_H, 12);
    };
    card.paint();
    const zone = this.add.zone(x + CARD_W / 2, y + CARD_H / 2, CARD_W, CARD_H).setInteractive({ useHandCursor: true })
      .onTap((p) => { if (p.y >= VIEW.top && p.y <= VIEW.bottom) this.askOpen(egg); });
    card.parts = [g, img, name, zone];
    card.shown = true;
    this.grid.add(card.parts);
    return card;
  }

  /** Tap an egg in the Incubator: see its odds, then hatch one or all of that kind. */
  askOpen(egg) {
    if (this.dialog) return;
    tick();
    const n = eggCount(getWallet(), egg.id);
    const odds = eggOdds(egg, this.items, { supporter: isSupporter(), owned: getWallet().birds });
    const lines = Object.entries(odds).map(([t, p]) => `${TIER_INFO[t].name} ${pct(p)}`).join(" · ");
    const close = () => { this.dialog?.destroy(); this.dialog = null; };
    this.dialog = showDialog(this, {
      title: `${egg.name} ×${n}`,
      message: egg.cracked ? `From a perfect Quick shuffle game.\nCommon bird 25% · Nothing 25% · ${CRACKED_STARS} ★ 49.4%\nRare bird 0.5% · Legendary bird 0.1%` : `${egg.fresh ? `Always a ${birdName(egg.bird)} you don't have yet!\n` : egg.bird ? `Only ${birdName(egg.bird)} birds hatch from this egg.\n` : ""}${lines}\nEvery 3rd copy of a bird gives ${REPEAT_REFUND} ★ back.`,
      primary: { label: "🐣 Hatch one", onPress: () => { close(); this.hatchQueue([egg.id]); } },
      secondary: n > 1 ? { label: `Hatch all ${n}`, onPress: () => { close(); this.hatchQueue(Array(n).fill(egg.id)); } } : { label: "Not yet", onPress: close },
      depth: 30,
    });
    const img = this.add.image(GAME_WIDTH / 2, 422 - 190, eggTexture(this, egg)).setScale(0.9);
    this.dialog.add(img);
  }

  /** Hatch eggs from the Incubator one after another. */
  hatchQueue(ids) {
    if (!ids.length) return;
    const [id, ...rest] = ids;
    const egg = eggById(id);
    const res = openEgg(getWallet(), Math.random, id, this.items, { supporter: isSupporter() });
    if (!res) return this.toast(egg.bird ? `No ${birdName(egg.bird)} birds to hatch yet!` : "That egg won't hatch right now.");
    saveWallet(keepForReal(res.wallet, res.id)); // (hatching a dev-cheated bird makes it yours for real)
    if (egg.pack) checkPackSecrets(); // (every Birdy Froot skin → WILD BIRD TOUR)
    if (res.cracked) return this.crackedReveal(egg, res, rest);
    const item = this.items.find((i) => i.id === res.id);
    const info = TIER_INFO[item.tier];
    const cx = GAME_WIDTH / 2;
    const cy = 360;
    const box = this.add.container(0, 0).setDepth(50);
    this.dialog = box;
    const dim = this.add.rectangle(cx, 422, GAME_WIDTH, 844, 0x0d0b08, 0.85).setInteractive();
    box.add(dim);
    const prompt = this.add.text(cx, 170, "Something's stirring…", { fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: COLORS.text }).setOrigin(0.5);
    const hurry = this.add.text(cx, 470, "Tap the egg to hatch it faster!", { fontFamily: FONT, fontSize: "14px", color: COLORS.muted }).setOrigin(0.5);
    box.add([prompt, hurry]);

    // The egg, in a container so it wobbles around its middle
    const shellBox = this.add.container(cx, cy);
    const shell = this.add.image(0, 0, eggTexture(this, egg));
    shell.setScale(156 / shell.height);
    const crack = this.add.graphics();
    shellBox.add([shell, crack]);
    box.add(shellBox);

    // Each tap hurries the whole hatch along
    const speed = (k) => { this.tweens.timeScale = k; this.time.timeScale = k; };
    dim.on("pointerdown", () => {
      if (!shellBox.scene || !hurry.scene) return;
      speed(Math.min(8, this.tweens.timeScale + 2));
      tock();
    });
    this.events.once("shutdown", () => speed(1));

    const crackLine = (pts) => {
      crack.lineStyle(4, 0x3a2614, 1);
      crack.beginPath(); crack.moveTo(pts[0][0], pts[0][1]);
      pts.slice(1).forEach(([x, y]) => crack.lineTo(x, y));
      crack.strokePath();
    };
    const wobble = (delay, angle, then) => this.tweens.add({
      targets: shellBox, angle: { from: -angle, to: angle }, duration: 90, yoyo: true, repeat: 2, delay,
      onStart: () => tock(), onComplete: () => { shellBox.angle = 0; then?.(); },
    });
    wobble(350, 6, () => crackLine([[-50, -6], [-28, -20], [-12, 0], [6, -18]]));
    wobble(1100, 10, () => crackLine([[6, -18], [22, 2], [40, -14], [56, -2]]));
    wobble(1850, 15, () => {
      speed(1);
      hurry.destroy();
      // Pop! The shell bursts and the bird appears
      chime();
      this.tweens.add({ targets: shellBox, scale: 1.4, alpha: 0, duration: 220, onComplete: () => shellBox.destroy() });
      const flash = this.add.circle(cx, cy, 30, item.tier === "common" ? 0xfff6d6 : info.color, 1);
      box.add(flash);
      this.tweens.add({ targets: flash, radius: 170, alpha: 0, duration: 520, onComplete: () => flash.destroy() });
      const img = this.add.image(cx, cy, itemKey(this, item));
      const full = Math.min(190 / img.width, 190 / img.height);
      img.setScale(full * 0.1);
      box.add(img);
      this.tweens.add({ targets: img, scale: full, duration: 520, ease: "Back.easeOut" });
      chirp(4);
      this.time.delayedCall(200, () => chirp(6));
      prompt.setText(res.repeat ? `Another ${item.name}!` : `It's ${item.drawn || item.barn ? "a " : ""}${item.name}!`);
      box.add(this.add.text(cx, 212, `${info.name.toUpperCase()}${item.tier === "legendary" ? " ✨" : ""}`, {
        fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: info.css, stroke: "#000000", strokeThickness: 4,
      }).setOrigin(0.5));
      const n = countOf(res.wallet, item.id);
      const fact = drawnBird(item.id)?.fact ?? "A new pet bird for your aviary!";
      box.add(this.add.text(cx, cy + 128, res.repeat ? (res.refund ? `A repeat! You have ${n} now.\n+${res.refund.toLocaleString()} ★ back for collecting ${n}!` : `A repeat! You have ${n} now.\n${REPEAT_EVERY - (n % REPEAT_EVERY)} more for ${REPEAT_REFUND} ★ back.`) : fact, {
        fontFamily: FONT, fontSize: "15px", color: COLORS.muted, align: "center", wordWrap: { width: GAME_WIDTH - 60 },
      }).setOrigin(0.5, 0));
      if (rest.length) {
        box.add(addButton(this, cx, 640, `Next egg ▸ (${rest.length} left)`, () => { box.destroy(); this.dialog = null; this.hatchQueue(rest); }, { primary: true, armDelay: POPUP_ARM_MS }));
        box.add(addButton(this, cx, 704, "Stop for now", () => { box.destroy(); this.dialog = null; this.buildGrid(); this.refresh(); }, { fontSize: 17, armDelay: POPUP_ARM_MS }));
        return feedbackCorrect(this);
      }
      box.add(addButton(this, cx, 640, res.repeat ? "Nice!" : "Welcome to the flock!", () => {
        box.destroy(); this.dialog = null;
        if (this.tab === "incubator") { this.buildGrid(); this.refresh(); return; }
        // show it in its tier's section
        if (this.tab !== "all" && this.tab !== item.tier) { this.tab = "all"; setSetting("aviaryTab", "all"); this.buildGrid(); }
        this.refresh();
        const card = this.cards.find((c) => c.item.id === item.id);
        if (!card) return;
        this.scrollToCard(card);
        const s = card.img.scale;
        card.img.setScale(s * 0.6);
        this.tweens.add({ targets: card.img, scale: s, duration: 380, ease: "Back.easeOut" });
      }, { primary: true, armDelay: POPUP_ARM_MS }));
      feedbackCorrect(this);
    });
  }

  /** A Cracked Egg that held no bird: a wobble, then empty shell or ★. */
  crackedReveal(egg, res, rest) {
    const cx = GAME_WIDTH / 2;
    const cy = 360;
    const box = this.add.container(0, 0).setDepth(50);
    this.dialog = box;
    box.add(this.add.rectangle(cx, 422, GAME_WIDTH, 844, 0x0d0b08, 0.85).setInteractive());
    const prompt = this.add.text(cx, 170, "Something's rattling…", { fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: COLORS.text }).setOrigin(0.5);
    box.add(prompt);
    const shellBox = this.add.container(cx, cy);
    const shell = this.add.image(0, 0, eggTexture(this, egg));
    shell.setScale(156 / shell.height);
    shellBox.add(shell);
    box.add(shellBox);
    this.tweens.add({
      targets: shellBox, angle: { from: -10, to: 10 }, duration: 90, yoyo: true, repeat: 4, delay: 300,
      onStart: () => tock(),
      onComplete: () => {
        shellBox.angle = 0;
        const stars = res.cracked === "stars";
        this.tweens.add({ targets: shellBox, scale: 1.3, alpha: 0, duration: 220, onComplete: () => shellBox.destroy() });
        if (stars) {
          chime();
          const t = this.add.text(cx, cy, `+${res.stars} ★`, { fontFamily: FONT, fontSize: "56px", fontStyle: "bold", color: "#ffe14a", stroke: "#000000", strokeThickness: 7 }).setOrigin(0.5).setScale(0.2);
          box.add(t);
          this.tweens.add({ targets: t, scale: 1, duration: 420, ease: "Back.easeOut" });
          prompt.setText("Stars inside!");
        } else {
          prompt.setText("Nothing inside…");
          box.add(this.add.text(cx, cy, "Just a bit of shell.\nBetter luck next egg!", { fontFamily: FONT, fontSize: "18px", color: COLORS.muted, align: "center" }).setOrigin(0.5));
        }
        this.refresh();
        if (rest.length) {
          box.add(addButton(this, cx, 640, `Next egg ▸ (${rest.length} left)`, () => { box.destroy(); this.dialog = null; this.hatchQueue(rest); }, { primary: true, armDelay: POPUP_ARM_MS }));
          box.add(addButton(this, cx, 704, "Stop for now", () => { box.destroy(); this.dialog = null; this.buildGrid(); this.refresh(); }, { fontSize: 17, armDelay: POPUP_ARM_MS }));
        } else {
          box.add(addButton(this, cx, 640, stars ? "Nice!" : "OK", () => { box.destroy(); this.dialog = null; this.buildGrid(); this.refresh(); }, { primary: true, armDelay: POPUP_ARM_MS }));
        }
        if (stars) feedbackCorrect(this);
      },
    });
  }

  // ---------- 🪺 the cage ----------

  /** All your birds flying around a big cage, a few at a time, in a shuffle. */
  openCage() {
    if (this.dialog) return;
    const wallet = getWallet();
    const owned = this.items.filter((i) => wallet.birds.includes(i.id) && this.textures.exists(itemKey(this, i)) && itemKey(this, i) !== "secret-placeholder")
      .map((i) => ({ ...i, key: itemKey(this, i) }));
    if (!owned.length) { tick(); return this.toast("Your cage is empty! Hatch some eggs first."); }
    // the birds you put in the cage (tap a bird → 🪺), or all of them until you pick any
    const picks = cagePicks();
    const chosen = owned.filter((i) => picks.includes(i.id));
    const birds = chosen.length ? chosen : owned;
    chirp(3);
    const cx = GAME_WIDTH / 2;
    const cage = { left: 26, right: GAME_WIDTH - 26, top: 240, bottom: 700 };
    const parts = [];
    const keep = (o, depth) => { parts.push(o.setDepth(depth)); return o; };
    keep(this.add.rectangle(cx, 422, GAME_WIDTH, 844, 0x0d0b08, 0.88).setInteractive(), 40);
    keep(this.add.text(cx, 28, "🪺 Your cage", { fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: COLORS.text }).setOrigin(0.5), 43);
    keep(this.add.text(cx, 58, chosen.length ? `${birds.length} bird${birds.length === 1 ? "" : "s"} you picked, taking turns to stretch their wings`
      : `All ${birds.length} of your birds.\nTap a bird, then 🪺, to choose who's in here.`, {
      fontFamily: FONT, fontSize: "14px", color: COLORS.muted, align: "center", wordWrap: { width: GAME_WIDTH - 30 },
    }).setOrigin(0.5, 0).setY(48), 43);
    // inside: a soft backdrop-coloured glow, then perches, then the birds, then the bars in front
    const inside = keep(this.add.graphics(), 40.5);
    const domeR = (cage.right - cage.left) / 2;
    const domeY = cage.top + 40;
    inside.fillStyle(tone(currentBackdropColor(), 0.62), 1);
    inside.fillRect(cage.left, domeY, cage.right - cage.left, cage.bottom - domeY);
    inside.slice(cx, domeY, domeR, Math.PI, 0, false).fillPath();
    inside.fillStyle(0x8a5a2b, 1);
    [[0.32, 0.12, 0.55], [0.58, 0.45, 0.88], [0.82, 0.1, 0.5]].forEach(([fy, a, b]) => {
      const y = domeY + (cage.bottom - domeY) * fy;
      inside.fillRoundedRect(cage.left + (cage.right - cage.left) * a, y, (cage.right - cage.left) * (b - a), 8, 4);
    });
    const maskShape = this.make.graphics({ add: false });
    maskShape.fillStyle(0xffffff, 1).fillRect(cage.left, domeY - domeR, cage.right - cage.left, cage.bottom - domeY + domeR);
    const mask = maskShape.createGeometryMask();
    const flock = addHomeBirds(this, {
      left: cage.left, width: cage.right - cage.left, items: birds, depth: 41, mask, max: Math.min(5, birds.length), gap: [700, 2000],
      lanes: { top: domeY - 40, bottom: cage.bottom - 60, size: 84 },
    });
    const bars = keep(this.add.graphics(), 42);
    bars.lineStyle(3, 0xd9c7a0, 1);
    for (let x = cage.left; x <= cage.right + 0.5; x += (cage.right - cage.left) / 14) {
      // each bar runs from the base up to where it meets the dome
      const dx = x - cx;
      const top = domeY - Math.sqrt(Math.max(0, domeR * domeR - dx * dx));
      bars.lineBetween(x, top, x, cage.bottom);
    }
    bars.lineStyle(4, 0xd9c7a0, 1);
    bars.beginPath(); bars.arc(cx, domeY, domeR, Math.PI, 0, false); bars.strokePath();
    [0.35, 0.7].forEach((f) => { const y = domeY + (cage.bottom - domeY) * f; bars.lineBetween(cage.left, y, cage.right, y); });
    bars.fillStyle(0xd9c7a0, 1).fillCircle(cx, domeY - domeR - 10, 10); // the hook
    bars.fillStyle(0x6a4a2a, 1).fillRoundedRect(cage.left - 10, cage.bottom - 4, cage.right - cage.left + 20, 22, 8); // the base
    bars.lineStyle(2, 0x000000, 1).strokeRoundedRect(cage.left - 10, cage.bottom - 4, cage.right - cage.left + 20, 22, 8);
    const close = () => { flock.stop(); parts.forEach((o) => o.destroy()); maskShape.destroy(); this.dialog = null; };
    keep(addButton(this, cx, 772, "Back to the Aviary", close, { primary: true, armDelay: POPUP_ARM_MS }), 43);
    this.dialog = { destroy: close };
  }

  // ---------- 🔮 Feather Oracle ----------

  askDivination() {
    if (this.dialog) return;
    const wallet = getWallet();
    if (wallet.birds.length < DIVINATION.MIN_BIRDS) {
      tick();
      return this.toast(`The Feather Oracle opens once you have ${DIVINATION.MIN_BIRDS} birds (${wallet.birds.length}/${DIVINATION.MIN_BIRDS}).`);
    }
    if (!divinationOpen(wallet, this.items)) { tick(); return this.toast("The Oracle has no more birds to show you!"); }
    if (wallet.points < DIVINATION.COST) { tick(); return this.toast(`The Feather Oracle costs ${DIVINATION.COST} ★. Keep playing!`); }
    const close = () => { this.dialog?.destroy(); this.dialog = null; };
    this.dialog = showDialog(this, {
      title: "The Feather Oracle",
      message: `Spend ${DIVINATION.COST} ★: a spotlight shows a bird you don't have (common, uncommon or rare).\nName it in time and it joins your aviary!`,
      primary: { label: "🔮 Into the spotlight", onPress: () => { close(); this.divine(); } },
      secondary: { label: "Not yet", onPress: close },
      depth: 30,
    });
  }

  /** Pay, pick a locked bird, and play it in the Birdination spotlight. */
  divine() {
    const res = startDivination(getWallet(), Math.random, this.items);
    if (!res) return;
    saveWallet(res.wallet);
    this.scene.start("BirdinationScene", { divination: { id: res.id, unlock: res.unlock, choices: res.choices } });
  }

  toast(text) {
    const t = this.add.text(GAME_WIDTH / 2, 824, text, {
      fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#fbe9c6", backgroundColor: "#3a2614", padding: { x: 12, y: 7 },
      align: "center", wordWrap: { width: GAME_WIDTH - 40 },
    }).setOrigin(0.5).setDepth(40);
    this.tweens.add({ targets: t, alpha: 0, delay: 2200, duration: 400, onComplete: () => t.destroy() });
  }
}
