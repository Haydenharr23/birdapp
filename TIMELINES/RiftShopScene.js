// 🛒 Shop → 🌀 Timelines: the A Tear Through Timelines pack. Before buying:
// what's in it and a Buy button (an Apple in-app purchase in the iPhone app,
// Stripe Checkout on the website; the website also takes the code in Settings →
// 🔑 Codes). Once owned: ▶ Play The End of All Things.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH as W } from "../src/game/config.js";
import { FONT, addButton, addHomeButton, fitText } from "../src/game/ui/Common.js";
import { addPastelBackdrop } from "../src/game/ui/Backdrop.js";
import { addShopTabs } from "../src/game/ui/ShopTabs.js";
import { buyTier, loadPrices, restorePurchases, storeAvailable } from "../src/game/ui/Store.js";
import { buyPackOnWeb, webPaymentsReady } from "../src/game/ui/WebPayments.js";
import { APP_STORE } from "../src/game/Release.js";
import { setSetting } from "../src/game/ui/Settings.js";
import { onPackChange, ownsPack } from "../BIRDSSEED/Owned.js";
import { STORY_FONT, fit } from "./RiftBase.js";
import { riftKey } from "./RiftArt.js";
import { FINALE_GAMES, TIMELINES, TIMELINES_NAME, TIMELINES_WEB_PRICE, TIMELINE_FRIENDS, TIMELINE_PET_SKINS, TIMELINE_SKINS, WORLDS, gamesOf } from "./PackData.js";

const CARD = { x: 16, y: 104, w: W - 32, h: 700 };

export default class RiftShopScene extends Phaser.Scene {
  constructor() { super("RiftShopScene"); }

  init(data) { this.back = data?.back ?? "TitleScene"; }

  create() {
    addPastelBackdrop(this);
    addHomeButton(this, () => this.scene.start(this.back), "‹ Back", { big: true });
    addShopTabs(this, "RiftShopScene", this.back);
    this.add.text(W / 2, 80, "🛒 Shop", { fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: COLORS.ink }).setOrigin(0.5);
    const off = onPackChange(() => this.scene.isActive() && this.scene.restart({ back: this.back }));
    this.events.once("shutdown", off);

    const g = this.add.graphics();
    g.fillStyle(0x0e0a1c, 0.97); g.fillRoundedRect(CARD.x, CARD.y, CARD.w, CARD.h, 22);
    g.lineStyle(3, 0x000000, 1); g.strokeRoundedRect(CARD.x, CARD.y, CARD.w, CARD.h, 22);
    g.lineStyle(2, 0x9a6aff, 0.9); g.strokeRoundedRect(CARD.x + 6, CARD.y + 6, CARD.w - 12, CARD.h - 12, 18);
    fitText(this.add.text(W / 2, CARD.y + 46, TIMELINES_NAME, { fontFamily: STORY_FONT, fontSize: "32px", color: "#d8b8ff", stroke: "#0a0614", strokeThickness: 5 }).setOrigin(0.5), CARD.w - 28, 50, 20);
    this.add.text(W / 2, CARD.y + 84, "a brand new pack · the sequel to Once Upon a Seed...", { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: "#e8e0ff" }).setOrigin(0.5);
    // ten rifts, one per timeline
    WORLDS.forEach((w, k) => {
      const x = W / 2 + (k - 4.5) * 34, y = CARD.y + 138;
      const r = fit(this.add.image(x, y, riftKey(this)).setTint(w.rift === 0x14101e ? 0x5a4a8a : w.rift), 38);
      this.tweens.add({ targets: r, y: y - 4, duration: 700 + k * 70, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    });
    const gameCount = WORLDS.reduce((n, w) => n + gamesOf(w).length, 0) + FINALE_GAMES.length;
    const bullets = [
      ["🌀", "Torn from her cage and dropped at the edge of existence, Heather must team up with an olde foe and get the Rift Engine running before every timeline goes dark."],
      ["🏛️", "Ten timelines to brave: Ancient Egypt, Monster World, Rome, the Prehistoric World, Water World, Cyber World, the Void and more."],
      ["🎲", `${gameCount} mini-games, a boss in every timeline, and a five-part showdown with the Entity that ends with all your friends in BIRDS, FLOCKSEMBLE.`],
      ["✨", `${TIMELINE_SKINS.length} secret Heather skins, ${TIMELINE_FRIENDS.length} friends, and ${TIMELINE_PET_SKINS.length - TIMELINE_FRIENDS.length} monster, dinosaur and boss skins from the Multiversal Egg.`],
    ];
    let y = CARD.y + 194;
    for (const [icon, line] of bullets) {
      this.add.text(CARD.x + 26, y, icon, { fontFamily: FONT, fontSize: "22px" });
      const t = this.add.text(CARD.x + 62, y + 2, line, { fontFamily: FONT, fontSize: "14.5px", color: "#f4e4c1", wordWrap: { width: CARD.w - 84 }, lineSpacing: 2 });
      y += Math.max(52, t.height + 16);
    }

    this.status = this.add.text(W / 2, CARD.y + CARD.h - 28, "", { fontFamily: FONT, fontSize: "13px", color: "#f4e4c1", align: "center", wordWrap: { width: CARD.w - 40 } }).setOrigin(0.5);
    const by = CARD.y + CARD.h - 140;
    if (ownsPack(TIMELINES)) {
      this.add.text(W / 2, by - 22, "✓ Owned", { fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#8affc0", padding: { x: 14, y: 6 } }).setOrigin(0.5);
      addButton(this, W / 2, by + 40, "🌀  Play The End of All Things", () => { setSetting("homeTab", "timelines"); this.scene.start("HomeScene"); }, { primary: true, fontSize: 22, padY: 14, width: 290 });
    } else if (storeAvailable()) {
      const buy = addButton(this, W / 2, by, "Buy A Tear Through Timelines", () => this.buyApple(), { primary: true, fontSize: 20, padY: 14, width: 330 });
      loadPrices().then((p) => { if (buy.active && p[TIMELINES]) buy.setText(`Buy A Tear Through Timelines · ${p[TIMELINES]}`); });
      addButton(this, W / 2, by + 70, "Restore purchases", () => this.restore(), { fontSize: 16, width: 220 });
    } else if (webPaymentsReady()) {
      addButton(this, W / 2, by, `Buy A Tear Through Timelines · $${TIMELINES_WEB_PRICE}`, () => this.buyWeb(), { primary: true, fontSize: 18, padY: 14, width: 340 });
      if (!APP_STORE) this.add.text(W / 2, by + 62, "Have a code? Enter it in ⚙ Settings → 🔑 Codes.", { fontFamily: FONT, fontSize: "14px", color: "#f4e4c1" }).setOrigin(0.5);
    } else {
      this.status.setText("The Shop isn't open right now. Please try again later.");
    }
  }

  async buyApple() {
    if (this.busy) return;
    this.busy = true;
    this.status.setText("Opening the App Store…");
    try {
      const ok = await buyTier(TIMELINES);
      this.status.setText(ok ? "" : "No problem, nothing was bought.");
    } catch {
      this.status.setText("The purchase didn't go through. Please try again.");
    }
    this.busy = false;
  }

  async restore() {
    if (this.busy) return;
    this.busy = true;
    this.status.setText("Checking your purchases…");
    try {
      const owned = await restorePurchases();
      if (!owned.includes(TIMELINES)) this.status.setText("No A Tear Through Timelines purchase found for this Apple ID.");
    } catch {
      this.status.setText("Couldn't reach the App Store. Please try again.");
    }
    this.busy = false;
  }

  async buyWeb() {
    if (this.busy) return;
    this.busy = true;
    this.status.setText("Opening the secure payment page…");
    try {
      await buyPackOnWeb(TIMELINES);
    } catch (err) {
      this.status.setText(err?.message || "Couldn't open the payment page. Please try again.");
      this.busy = false;
    }
  }
}
