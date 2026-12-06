// The Aviary: your bird collection, sorted by tier.
//
//   • Tabs along the top: All, Common, Uncommon, Rare, Legendary, Secret
//     (each shows how many you have). The collection scrolls underneath,
//     in sections per tier (drag, flick or mouse wheel).
//   • Common birds are the drawn Birdination birds. Uncommon, rare and
//     legendary are the pet birds from "Unlockable Skins". Secrets are only
//     earned by doing things — no hints, ever.
//   • Three eggs at the bottom, each with its own price and odds
//     (logic/Collection.js EGGS); a repeat refunds the egg. Tap the egg
//     while it hatches to hurry it along.
//   • 🔮 Feather Oracle: a round of Birdination's spotlight on a locked common
//     bird; name it in time and it's yours.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import { FONT, POPUP_ARM_MS, addButton, addHomeButton, fitText, showDialog } from "../ui/Common.js";
import { SHADES, addPastelBackdrop, followBackdrop, tone } from "../ui/Backdrop.js";
import { feedbackCorrect } from "../ui/Feedback.js";
import { chime, chirp, tick, tock } from "../ui/Sfx.js";
import { BIRDS } from "../logic/Birdination.js";
import { DIVINATION, countOf, divinationOpen, hatchEgg, startDivination } from "../logic/Wallet.js";
import { EGGS, GAME_NAMES, TIERS, TIER_INFO, eggOdds } from "../logic/Collection.js";
import { cheatBird, getWallet, isDevMode, keepForReal, saveWallet } from "../ui/Points.js";
import { getSettings, setSetting } from "../ui/Settings.js";
import { fullCollection, itemKey } from "../ui/PetArt.js";
import { gamesFor } from "../ui/Pieces.js";
import { chooseHomeBird, clearHomeBird, isHomeBird } from "../ui/HomeBirds.js";

const COLS = 4;
const GAP = 6;
const CARD_W = Math.floor((GAME_WIDTH - 20 - (COLS - 1) * GAP) / COLS);
const CARD_H = 108;
const LEFT = (GAME_WIDTH - (COLS * CARD_W + (COLS - 1) * GAP)) / 2;
const ART = 66;
const TABS_Y = 120;
const VIEW = { top: 148, bottom: 672 }; // the scrolling window
const EGGS_Y = 706;
const ORACLE_Y = 766;
const TABS = ["all", ...TIERS, "secret"];
const TIER_ORDER = [...TIERS, "secret"];

const pct = (p) => `${p >= 0.1 ? Math.round(p * 100) : Math.round(p * 1000) / 10}%`;

export default class AviaryScene extends Phaser.Scene {
  constructor() {
    super("AviaryScene");
  }

  create() {
    const cx = GAME_WIDTH / 2;
    addPastelBackdrop(this);
    addHomeButton(this, () => this.scene.start("HomeScene"));
    this.add.text(cx, 40, "Aviary", { fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: COLORS.ink }).setOrigin(0.5);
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
    this.eggButtons = EGGS.map((egg, i) => this.eggButton(egg, cx + (i - 1) * 124));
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
    const w = (GAME_WIDTH - 20 - 5 * 4) / 6;
    this.tabs = TABS.map((t, i) => {
      const x = 10 + i * (w + 4) + w / 2;
      const g = this.add.graphics();
      const label = this.add.text(x, TABS_Y - 7, t === "all" ? "All" : TIER_INFO[t].name, {
        fontFamily: FONT, fontSize: t === "uncommon" || t === "legendary" ? "9.5px" : "11px", fontStyle: "bold", color: "#ffffff",
      }).setOrigin(0.5);
      const count = this.add.text(x, TABS_Y + 8, "", { fontFamily: FONT, fontSize: "11px", color: "#ffffff" }).setOrigin(0.5);
      this.add.zone(x, TABS_Y, w, 40).setInteractive({ useHandCursor: true }).onTap(() => {
        if (this.dialog) return;
        // dev mode: a double-tap on a tab unlocks every bird in it
        if (isDevMode()) {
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
    followBackdrop(this, (bg) => { this.bg = bg; this.paintTabs(); });
  }

  paintTabs() {
    const wallet = getWallet();
    for (const tab of this.tabs ?? []) {
      const on = tab.t === this.tab;
      const color = tab.t === "all" ? 0xf2d16b : TIER_INFO[tab.t].color;
      tab.g.clear().fillStyle(on ? color : tone(this.bg ?? 0xb8d8c8, SHADES.strip), 1)
        .fillRoundedRect(tab.x - tab.w / 2, TABS_Y - 19, tab.w, 38, 9)
        .lineStyle(on ? 2.5 : 1.5, 0x000000, on ? 1 : 0.5).strokeRoundedRect(tab.x - tab.w / 2, TABS_Y - 19, tab.w, 38, 9);
      const list = tab.t === "all" ? this.items : this.items.filter((i) => i.tier === tab.t);
      tab.count.setText(`${list.filter((i) => wallet.birds.includes(i.id)).length}/${list.length}`);
      const ink = on ? "#1d1a14" : "#ffffff";
      tab.label.setColor(ink); tab.count.setColor(ink);
    }
  }

  // ---------- the collection grid ----------

  buildGrid() {
    this.grid.removeAll(true);
    this.cards = [];
    const tiers = this.tab === "all" ? TIER_ORDER : [this.tab];
    let y = VIEW.top + 6;
    for (const tier of tiers) {
      const list = this.items.filter((i) => i.tier === tier);
      y = this.sectionHeader(tier, list, y);
      if (!list.length) {
        this.grid.add(this.add.text(GAME_WIDTH / 2, y + 22, `No ${TIER_INFO[tier].name.toLowerCase()} birds yet. They're on their way!`, {
          fontFamily: FONT, fontSize: "13px", fontStyle: "italic", color: COLORS.inkSoft,
        }).setOrigin(0.5));
        y += 52;
        continue;
      }
      list.forEach((item, i) => this.cards.push(this.addCard(item, LEFT + (i % COLS) * (CARD_W + GAP), y + Math.floor(i / COLS) * (CARD_H + GAP))));
      y += Math.ceil(list.length / COLS) * (CARD_H + GAP) + 8;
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
    const blurb = { common: "the drawn birds", uncommon: "pet birds", rare: "pet birds", legendary: "pet birds", secret: "earned, never hatched" }[tier];
    this.grid.add([g,
      this.add.text(LEFT + 12, y + 14, `${info.name.toUpperCase()}  ·  ${owned}/${list.length}`, { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#1d1a14" }).setOrigin(0, 0.5),
      this.add.text(GAME_WIDTH - LEFT - 12, y + 14, blurb, { fontFamily: FONT, fontSize: "11px", color: "#1d1a14" }).setOrigin(1, 0.5),
    ]);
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
    const card = { item, x, y, g, img, name, bg: 0 };
    card.paint = (bg = card.bg) => {
      card.bg = bg;
      const owned = getWallet().birds.includes(item.id);
      g.clear();
      g.fillStyle(tone(bg, owned ? SHADES.card : SHADES.strip), 1).fillRoundedRect(x, y, CARD_W, CARD_H, 12);
      g.lineStyle(item.tier === "common" ? 2 : 3.5, item.tier === "common" ? 0x000000 : info.color, 1).strokeRoundedRect(x, y, CARD_W, CARD_H, 12);
    };
    followBackdrop(this, (bg) => { if (g.scene) card.paint(bg); });
    const zone = this.add.zone(x + CARD_W / 2, y + CARD_H / 2, CARD_W, CARD_H).setInteractive({ useHandCursor: true })
      .onTap((p) => { if (p.y >= VIEW.top && p.y <= VIEW.bottom) this.cardTapped(card); }); // ignore cards scrolled out of view
    this.grid.add([g, img, name, zone]);
    return card;
  }

  eggButton(egg, x) {
    return this.add.text(x, EGGS_Y, "", {
      fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#1d1a14",
      backgroundColor: { speckled: "#f6ecd2", golden: "#f2c84a", rainbow: "#e8b8f0" }[egg.id],
      padding: { x: 2, y: 8 }, fixedWidth: 118, align: "center", lineSpacing: 2,
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => this.askHatch(egg));
  }

  refresh() {
    const wallet = getWallet();
    this.balance.setText(`★ ${wallet.points.toLocaleString()} points`);
    EGGS.forEach((egg, i) => {
      this.eggButtons[i].setText(`${egg.emoji} ${egg.name.replace(" Egg", "")}\n${egg.cost.toLocaleString()} ★`);
      this.eggButtons[i].setAlpha(wallet.points >= egg.cost ? 1 : 0.55);
    });
    const open = divinationOpen(wallet);
    this.oracleButton.setText(wallet.birds.length < DIVINATION.MIN_BIRDS
      ? `🔮 Feather Oracle · 🔒 at ${DIVINATION.MIN_BIRDS} birds (${wallet.birds.length}/${DIVINATION.MIN_BIRDS})`
      : open ? `🔮 Feather Oracle · ${DIVINATION.COST} ★ a try` : "🔮 Feather Oracle · all common birds found!");
    this.oracleButton.setAlpha(open && wallet.points >= DIVINATION.COST ? 1 : 0.6);
    for (const c of this.cards) {
      const owned = wallet.birds.includes(c.item.id);
      if (owned) c.img.clearTint().setAlpha(1);
      else c.img.setTintFill(0x1d1a14).setAlpha(0.55);
      const n = countOf(wallet, c.item.id);
      c.name.setFontSize(11).setText(owned ? `${c.item.name}${n > 1 ? ` ×${n}` : ""}` : c.item.tier === "secret" ? "✨ Secret" : "🔒 Locked");
      fitText(c.name, CARD_W - 8, 26, 8); // (long names shrink to fit the card)
      c.paint();
    }
    this.paintTabs();
    const got = this.items.filter((i) => wallet.birds.includes(i.id)).length;
    const reps = wallet.repeats || 0;
    this.footer.setText(`${got}/${this.items.length} collected · ${reps} repeat${reps === 1 ? "" : "s"} · ${wallet.earned.toLocaleString()} ★ earned · ${wallet.perfects} perfect`);
  }

  /** A tap on a card. In dev mode, wait a moment to see if it's a double-tap (= unlock it). */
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
      if (item.tier === "secret") return this.toast("✨ A secret bird. Nobody's telling how to find it.");
      if (item.tier === "common") return this.toast("Hatch an egg or ask the 🔮 Feather Oracle to get this bird!");
      return this.toast(`A ${TIER_INFO[item.tier].name.toLowerCase()} bird! Golden and Rainbow eggs have the best odds.`);
    }
    chirp(2);
    const bird = BIRDS.find((b) => b.id === item.id);
    const games = item.url ? gamesFor(item) : [];
    const message = bird ? bird.fact
      : item.descriptionOnly ? item.description
      : (item.description ? `✨ ${item.description}` : `${TIER_INFO[item.tier].name} ${item.bird ?? ""}`.trim())
        + (games.length ? `\nUse this bird in: ${games.map((g) => GAME_NAMES[g]).join(", ")}.` : "");
    // Pet birds can float on the home screen (one of each kind); a Heather
    // takes the big spot in the middle instead
    const floats = item.url && item.bird && item.tier !== "common";
    const heather = item.bird === "Heather";
    const onHome = floats && isHomeBird(item);
    const secondary = !floats ? undefined
      : onHome && heather ? { label: "↺ Classic home Heather", onPress: () => { clearHomeBird("Heather"); chime(); close(); this.toast("Classic Heather is back on the home screen."); } }
      : onHome ? { label: "🏠 Floating on home ✓", onPress: close }
      : { label: heather ? "🏠 Use on home screen" : "🏠 Float on home screen", onPress: () => {
        chooseHomeBird(item); chime(); close();
        this.toast(heather ? `${item.name} is now the home screen's Heather!` : `${item.name} is floating on the home screen!`);
      } };
    this.dialog = showDialog(this, { title: item.name, message, primary: { label: "Lovely!", onPress: close }, secondary, depth: 30 });
    const img = this.add.image(GAME_WIDTH / 2, 422 - 190, itemKey(this, item));
    img.setScale(Math.min(170 / img.width, 170 / img.height));
    this.dialog.add(img);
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

  askHatch(egg) {
    if (this.dialog) return;
    const wallet = getWallet();
    if (wallet.points < egg.cost) { tick(); return this.toast(`A ${egg.name} costs ${egg.cost.toLocaleString()} ★. You need ${(egg.cost - wallet.points).toLocaleString()} more.`); }
    const odds = eggOdds(egg, this.items);
    const lines = Object.entries(odds).map(([t, p]) => `${TIER_INFO[t].name} ${pct(p)}`).join(" · ");
    const missing = TIERS.filter((t) => !(t in odds)).map((t) => TIER_INFO[t].name);
    const close = () => { this.dialog?.destroy(); this.dialog = null; };
    this.dialog = showDialog(this, {
      title: `${egg.emoji} ${egg.name}?`,
      message: `Spend ${egg.cost.toLocaleString()} ★ on a mystery egg.\n${lines}`
        + (missing.length ? `\n(${missing.join(", ")} birds are coming soon.)` : "")
        + `\nA repeat gives your ${egg.cost.toLocaleString()} ★ back.`,
      primary: { label: "Hatch it!", onPress: () => { close(); this.hatch(egg); } },
      secondary: { label: "Not yet", onPress: close },
      depth: 30,
    });
  }

  hatch(egg) {
    const res = hatchEgg(getWallet(), Math.random, egg, this.items);
    if (!res) return;
    saveWallet(keepForReal(res.wallet, res.id)); // (hatching a dev-cheated bird makes it yours for real)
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
    const shell = this.add.graphics();
    if (egg.id === "rainbow") {
      [0xf26a6a, 0xf2a24a, 0xf2d84a, 0x6ac86a, 0x5aa0e8, 0xa07ae0].forEach((c, k) => {
        shell.fillStyle(c, 1);
        shell.fillEllipse(0, 0, 124 - k * 14, 156 - k * 17);
      });
    } else {
      shell.fillStyle(egg.id === "golden" ? 0xf2c84a : 0xfdf3dc, 1); shell.fillEllipse(0, 0, 124, 156);
      shell.fillStyle(egg.id === "golden" ? 0xfff2b0 : 0x9cc7e6, 1);
      [[-30, -40, 9], [22, -52, 6], [34, -6, 10], [-38, 18, 7], [6, 34, 9], [-8, -10, 5], [28, 44, 6]].forEach(([x, y, r]) => shell.fillCircle(x, y, r));
    }
    shell.lineStyle(4, 0x000000, 1); shell.strokeEllipse(0, 0, 124, 156);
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
      prompt.setText(res.repeat ? `Another ${item.name}!` : `It's ${item.tier === "common" ? "a " : ""}${item.name}!`);
      box.add(this.add.text(cx, 212, `${info.name.toUpperCase()}${item.tier === "legendary" ? " ✨" : ""}`, {
        fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: info.css, stroke: "#000000", strokeThickness: 4,
      }).setOrigin(0.5));
      const n = countOf(res.wallet, item.id);
      const fact = BIRDS.find((b) => b.id === item.id)?.fact ?? "A new pet bird for your aviary!";
      box.add(this.add.text(cx, cy + 128, res.repeat ? `A repeat! You have ${n} now.\n+${res.refund.toLocaleString()} ★ back, enough for a re-hatch.` : fact, {
        fontFamily: FONT, fontSize: "15px", color: COLORS.muted, align: "center", wordWrap: { width: GAME_WIDTH - 60 },
      }).setOrigin(0.5, 0));
      box.add(addButton(this, cx, 640, res.repeat ? "Nice!" : "Welcome to the flock!", () => {
        box.destroy(); this.dialog = null;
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

  // ---------- 🔮 Feather Oracle ----------

  askDivination() {
    if (this.dialog) return;
    const wallet = getWallet();
    if (wallet.birds.length < DIVINATION.MIN_BIRDS) {
      tick();
      return this.toast(`The Feather Oracle opens once you have ${DIVINATION.MIN_BIRDS} birds (${wallet.birds.length}/${DIVINATION.MIN_BIRDS}).`);
    }
    if (!divinationOpen(wallet)) { tick(); return this.toast("You've found every common bird!"); }
    if (wallet.points < DIVINATION.COST) { tick(); return this.toast(`The Feather Oracle costs ${DIVINATION.COST} ★. Keep playing!`); }
    const close = () => { this.dialog?.destroy(); this.dialog = null; };
    this.dialog = showDialog(this, {
      title: "The Feather Oracle",
      message: `Spend ${DIVINATION.COST} ★: a spotlight shows a common bird you don't have.\nName it in time and it joins your aviary!`,
      primary: { label: "🔮 Into the spotlight", onPress: () => { close(); this.divine(); } },
      secondary: { label: "Not yet", onPress: close },
      depth: 30,
    });
  }

  /** Pay, pick a locked bird, and play it in the Birdination spotlight. */
  divine() {
    const res = startDivination(getWallet());
    if (!res) return;
    saveWallet(res.wallet);
    this.scene.start("BirdinationScene", { divination: { id: res.id, choices: res.choices } });
  }

  toast(text) {
    const t = this.add.text(GAME_WIDTH / 2, 824, text, {
      fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#fbe9c6", backgroundColor: "#3a2614", padding: { x: 12, y: 7 },
      align: "center", wordWrap: { width: GAME_WIDTH - 40 },
    }).setOrigin(0.5).setDepth(40);
    this.tweens.add({ targets: t, alpha: 0, delay: 2200, duration: 400, onComplete: () => t.destroy() });
  }
}
