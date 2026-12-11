// 🛒 Shop → 🏰 Castle: the Once Upon a Seed... pack. Before buying: what's in
// it and a Buy button (an Apple in-app purchase in the iPhone app, Stripe
// Checkout on the website; the website also takes the code in Settings →
// 🔑 Codes). Once owned: ▶ Play CastleCrawl.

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
import { STORY_FONT, addChar } from "./CastleBase.js";
import { CASTLE, CASTLE_NAME, CASTLE_SECRETS, CASTLE_SKINS, CASTLE_WEB_PRICE } from "./PackData.js";

const CARD = { x: 16, y: 104, w: W - 32, h: 700 };

export default class CastleShopScene extends Phaser.Scene {
  constructor() { super("CastleShopScene"); }

  init(data) { this.back = data?.back ?? "TitleScene"; }

  create() {
    addPastelBackdrop(this);
    addHomeButton(this, () => this.scene.start(this.back), "‹ Back", { big: true });
    addShopTabs(this, "CastleShopScene", this.back);
    this.add.text(W / 2, 80, "🛒 Shop", { fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: COLORS.ink }).setOrigin(0.5);
    const off = onPackChange(() => this.scene.isActive() && this.scene.restart({ back: this.back }));
    this.events.once("shutdown", off);

    const g = this.add.graphics();
    g.fillStyle(0x1e1226, 0.97); g.fillRoundedRect(CARD.x, CARD.y, CARD.w, CARD.h, 22);
    g.lineStyle(3, 0x000000, 1); g.strokeRoundedRect(CARD.x, CARD.y, CARD.w, CARD.h, 22);
    g.lineStyle(2, 0xe8b84a, 0.85); g.strokeRoundedRect(CARD.x + 6, CARD.y + 6, CARD.w - 12, CARD.h - 12, 18);
    fitText(this.add.text(W / 2, CARD.y + 46, CASTLE_NAME, { fontFamily: STORY_FONT, fontSize: "36px", color: "#f2d16b", stroke: "#2a1008", strokeThickness: 5 }).setOrigin(0.5), CARD.w - 28, 50, 20);
    this.add.text(W / 2, CARD.y + 84, "a brand new pack", { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#f4e4c1" }).setOrigin(0.5);
    // the heroes and villains
    ["doin-time", "princess-canariana", "dragonspresso", "ancient-witch", "blacksmith", "moss-monster"].forEach((slug, k) => {
      const x = W / 2 + (k - 2.5) * 56, y = CARD.y + 138;
      const img = addChar(this, slug, x, y, 50);
      this.tweens.add({ targets: img, y: y - 4, duration: 700 + k * 90, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    });
    const bullets = [
      ["🏰", "New game: CastleCrawl. A storybook dungeon crawler: free Heather from the dungeon, fight up 5 floors of the castle, and save Princess Canariana from Dragonspresso."],
      ["🎲", "7 room mini-games: forge a sword, sort the pantry, tend the princess's garden, climb the tower, sing the secret song, and face Dragonspresso herself."],
      ["🛡️", `${CASTLE_SKINS.length} new skins: the friends you free and the monsters you beat. Every one is won in the castle.`],
      ["✨", `${CASTLE_SECRETS.length} secret birds, a secret ending, and a secret mini-game to find.`],
    ];
    let y = CARD.y + 194;
    for (const [icon, line] of bullets) {
      this.add.text(CARD.x + 26, y, icon, { fontFamily: FONT, fontSize: "22px" });
      const t = this.add.text(CARD.x + 62, y + 2, line, { fontFamily: FONT, fontSize: "14.5px", color: "#f4e4c1", wordWrap: { width: CARD.w - 84 }, lineSpacing: 2 });
      y += Math.max(52, t.height + 16);
    }

    this.status = this.add.text(W / 2, CARD.y + CARD.h - 28, "", { fontFamily: FONT, fontSize: "13px", color: "#f4e4c1", align: "center", wordWrap: { width: CARD.w - 40 } }).setOrigin(0.5);
    const by = CARD.y + CARD.h - 140;
    if (ownsPack(CASTLE)) {
      this.add.text(W / 2, by - 22, "✓ Owned", { fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#8affc0", padding: { x: 14, y: 6 } }).setOrigin(0.5);
      addButton(this, W / 2, by + 40, "🏰  Play CastleCrawl", () => { setSetting("homeTab", "castle"); this.scene.start("HomeScene"); }, { primary: true, fontSize: 22, padY: 14, width: 290 });
    } else if (storeAvailable()) {
      const buy = addButton(this, W / 2, by, "Buy Once Upon a Seed...", () => this.buyApple(), { primary: true, fontSize: 20, padY: 14, width: 300 });
      loadPrices().then((p) => { if (buy.active && p[CASTLE]) buy.setText(`Buy Once Upon a Seed... · ${p[CASTLE]}`); });
      addButton(this, W / 2, by + 70, "Restore purchases", () => this.restore(), { fontSize: 16, width: 220 });
    } else if (webPaymentsReady()) {
      addButton(this, W / 2, by, `Buy Once Upon a Seed... · $${CASTLE_WEB_PRICE}`, () => this.buyWeb(), { primary: true, fontSize: 20, padY: 14, width: 310 });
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
      const ok = await buyTier(CASTLE);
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
      if (!owned.includes(CASTLE)) this.status.setText("No Once Upon a Seed... purchase found for this Apple ID.");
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
      await buyPackOnWeb(CASTLE);
    } catch (err) {
      this.status.setText(err?.message || "Couldn't open the payment page. Please try again.");
      this.busy = false;
    }
  }
}
