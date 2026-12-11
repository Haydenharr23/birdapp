// 🛒 Shop (from the title screen): the BIRDSSEED pack (its 💛 Supporter tab is
// scenes/DonateScene.js; the tabs are ui/ShopTabs.js). Before buying: what's
// in it and a Buy button (an Apple in-app purchase in the iPhone app, Stripe
// Checkout on the website; the website also takes the code in Settings →
// 🔑 Codes). Once owned: ▶ Play Grand Birdano.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH as W } from "../src/game/config.js";
import { FONT, addButton, addHomeButton } from "../src/game/ui/Common.js";
import { addPastelBackdrop } from "../src/game/ui/Backdrop.js";
import { addShopTabs } from "../src/game/ui/ShopTabs.js";
import { buyTier, loadPrices, restorePurchases, storeAvailable } from "../src/game/ui/Store.js";
import { buyPackOnWeb, webPaymentsReady } from "../src/game/ui/WebPayments.js";
import { APP_STORE } from "../src/game/Release.js";
import { setSetting } from "../src/game/ui/Settings.js";
import { PACK_WEB_PRICE, onPackChange, ownsPack } from "./Owned.js";
import { PACK, PACK_SECRETS, PACK_SKINS } from "./PackData.js";
import { SONGS } from "./GrandBirdano.js";
import { PACK_PETS } from "./PackArt.js";

const CARD = { x: 16, y: 104, w: W - 32, h: 700 };

export default class ShopScene extends Phaser.Scene {
  constructor() {
    super("ShopScene");
  }

  init(data) {
    this.back = data?.back ?? "TitleScene";
  }

  create() {
    addPastelBackdrop(this);
    addHomeButton(this, () => this.scene.start(this.back), "‹ Back", { big: true });
    addShopTabs(this, "ShopScene", this.back);
    this.add.text(W / 2, 80, "🛒 Shop", { fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: COLORS.ink }).setOrigin(0.5);
    const off = onPackChange(() => this.scene.isActive() && this.scene.restart({ back: this.back }));
    this.events.once("shutdown", off);

    const g = this.add.graphics();
    g.fillStyle(0x1a0f33, 0.96); g.fillRoundedRect(CARD.x, CARD.y, CARD.w, CARD.h, 22);
    g.lineStyle(3, 0x000000, 1); g.strokeRoundedRect(CARD.x, CARD.y, CARD.w, CARD.h, 22);
    g.lineStyle(2, 0xa64dff, 0.8); g.strokeRoundedRect(CARD.x + 6, CARD.y + 6, CARD.w - 12, CARD.h - 12, 18);
    this.add.text(W / 2, CARD.y + 44, "BIRDSSEED", {
      fontFamily: FONT, fontSize: "40px", fontStyle: "bold", color: "#ffffff", stroke: "#a64dff", strokeThickness: 6,
    }).setOrigin(0.5);
    this.add.text(W / 2, CARD.y + 84, "a brand new pack", { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#e8c8ff" }).setOrigin(0.5);

    // the members
    const rare = PACK_PETS.filter((p) => p.tier === "rare" && this.textures.exists(p.key));
    rare.forEach((p, k) => {
      const x = W / 2 + (k - (rare.length - 1) / 2) * 56, y = CARD.y + 140;
      this.add.circle(x, y, 26, 0xffffff, 0.12).setStrokeStyle(2, 0xa64dff);
      const img = this.add.image(x, y, p.key);
      img.setScale(Math.min(50 / img.width, 50 / img.height));
      this.tweens.add({ targets: img, y: y - 4, duration: 700 + k * 90, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    });

    const skins = PACK_SKINS.length;
    const bullets = [
      ["🎹", `New game: Grand Birdano. Piano tiles to ${SONGS.length} bird songs, with 4 modes, combos and speed-ups.`],
      ["🥚", "The BIRDSSEED Egg: win Grand Birdano to earn them (Cockatiel and Cockatoo add Magic Eggs). It's the only egg that hatches the pack's birds."],
      ["🎤", `${skins} new birds: Birda, Birdyella, Birdgan, Birdchae, Birdphia and Birdon, plus 5 Birdy Froot legendaries.`],
      ["✨", `${PACK_SECRETS.length} secret birds and 4 secret mini-games to find, including BIRDSSEED, DEBUT!`],
    ];
    let y = CARD.y + 196;
    for (const [icon, line] of bullets) {
      this.add.text(CARD.x + 26, y, icon, { fontFamily: FONT, fontSize: "22px" });
      const t = this.add.text(CARD.x + 62, y + 2, line, { fontFamily: FONT, fontSize: "15px", color: "#f3e8ff", wordWrap: { width: CARD.w - 84 }, lineSpacing: 2 });
      y += Math.max(54, t.height + 18);
    }

    this.status = this.add.text(W / 2, CARD.y + CARD.h - 28, "", { fontFamily: FONT, fontSize: "13px", color: "#e8c8ff", align: "center", wordWrap: { width: CARD.w - 40 } }).setOrigin(0.5);
    const by = CARD.y + CARD.h - 150;
    if (ownsPack()) {
      this.add.text(W / 2, by - 22, "✓ Owned", { fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#8affc0", padding: { x: 14, y: 6 } }).setOrigin(0.5);
      addButton(this, W / 2, by + 40, "🎹  Play Grand Birdano", () => { setSetting("homeTab", "birdano"); this.scene.start("HomeScene"); } /* (its card, with the other games) */, { primary: true, fontSize: 22, padY: 14, width: 290 });
      this.status.setText("BIRDSSEED Eggs hatch in the Aviary's 🥚 Incubator.");
    } else if (storeAvailable()) {
      const buy = addButton(this, W / 2, by, "Buy BIRDSSEED", () => this.buyApple(), { primary: true, fontSize: 22, padY: 14, width: 290 });
      loadPrices().then((p) => { if (buy.active && p[PACK]) buy.setText(`Buy BIRDSSEED · ${p[PACK]}`); });
      addButton(this, W / 2, by + 70, "Restore purchases", () => this.restore(), { fontSize: 16, width: 220 });
    } else if (webPaymentsReady()) {
      addButton(this, W / 2, by, `Buy BIRDSSEED · $${PACK_WEB_PRICE}`, () => this.buyWeb(), { primary: true, fontSize: 22, padY: 14, width: 290 });
      if (!APP_STORE) this.add.text(W / 2, by + 62, "Have a code? Enter it in ⚙ Settings → 🔑 Codes.", { fontFamily: FONT, fontSize: "14px", color: "#e8c8ff" }).setOrigin(0.5);
    } else {
      this.status.setText("The Shop isn't open right now. Please try again later.");
    }
  }

  async buyApple() {
    if (this.busy) return;
    this.busy = true;
    this.status.setText("Opening the App Store…");
    try {
      const ok = await buyTier(PACK);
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
      if (!owned.includes(PACK)) this.status.setText("No BIRDSSEED purchase found for this Apple ID.");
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
      await buyPackOnWeb();
    } catch (err) {
      this.status.setText(err?.message || "Couldn't open the payment page. Please try again.");
      this.busy = false;
    }
  }
}
