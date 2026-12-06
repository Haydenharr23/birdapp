// The Aviary: spend the points earned across every game to collect birds.
// A grid of the 12 birds from Birdination; locked ones are silhouettes with
// their price, unlocked ones show the bird, its name and a fun fact on tap.
// Prices and payouts live in logic/Wallet.js.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import { FONT, addHomeButton, showDialog } from "../ui/Common.js";
import { SHADES, addPastelBackdrop, followBackdrop, tone } from "../ui/Backdrop.js";
import { feedbackCorrect } from "../ui/Feedback.js";
import { chirp, tick } from "../ui/Sfx.js";
import { BIRDS } from "../logic/Birdination.js";
import { AVIARY, REWARD, isUnlocked, unlockBird } from "../logic/Wallet.js";
import { getWallet, saveWallet } from "../ui/Points.js";

const COLS = 3;
const CARD_W = 116;
const CARD_H = 146;
const GAP = 8;
const LEFT = (GAME_WIDTH - (COLS * CARD_W + (COLS - 1) * GAP)) / 2;
const TOP = 112;
const ART = 92;

export default class AviaryScene extends Phaser.Scene {
  constructor() {
    super("AviaryScene");
  }

  create() {
    const cx = GAME_WIDTH / 2;
    addPastelBackdrop(this);
    addHomeButton(this, () => this.scene.start("HomeScene"));
    this.add.text(cx, 40, "Aviary", { fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: COLORS.ink }).setOrigin(0.5);
    this.balance = this.add.text(cx, 76, "", {
      fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b", padding: { x: 12, y: 5 },
    }).setOrigin(0.5);
    this.dialog = null;
    this.cards = AVIARY.map((entry, i) => this.addCard(entry, i));

    const minWin = REWARD.WIN_BASE + REWARD.PER_TIER;
    const maxWin = REWARD.WIN_BASE + REWARD.PER_TIER * 4;
    this.footer = this.add.text(cx, TOP + 4 * (CARD_H + GAP) + 10, "", {
      fontFamily: FONT, fontSize: "13px", color: COLORS.inkSoft, align: "center", lineSpacing: 4,
    }).setOrigin(0.5, 0);
    this.howTo = `Win any game for ${minWin}–${maxWin} ★ (harder levels pay more).\nEven a loss pays a few ★ for how far you got.`;
    this.refresh();
  }

  addCard(entry, i) {
    const bird = BIRDS.find((b) => b.id === entry.id);
    const x = LEFT + (i % COLS) * (CARD_W + GAP);
    const y = TOP + Math.floor(i / COLS) * (CARD_H + GAP);
    const g = this.add.graphics();
    const img = this.add.image(x + CARD_W / 2, y + 8 + ART / 2, `bn-${bird.id}`).setDisplaySize(ART, ART);
    const name = this.add.text(x + CARD_W / 2, y + ART + 14, bird.name, {
      fontFamily: FONT, fontSize: "12px", fontStyle: "bold", color: "#ffffff", align: "center", wordWrap: { width: CARD_W - 10 },
    }).setOrigin(0.5, 0);
    const card = { entry, bird, x, y, g, img, name, bg: 0 };
    card.paint = (bg = card.bg) => {
      card.bg = bg;
      const wallet = getWallet();
      const owned = isUnlocked(wallet, entry.id);
      const affordable = !owned && wallet.points >= entry.cost;
      g.clear();
      g.fillStyle(tone(bg, owned ? SHADES.card : SHADES.strip), 1);
      g.fillRoundedRect(x, y, CARD_W, CARD_H, 14);
      g.lineStyle(affordable ? 3 : 2, affordable ? 0xf2d16b : 0x000000, 1);
      g.strokeRoundedRect(x, y, CARD_W, CARD_H, 14);
    };
    followBackdrop(this, (bg) => card.paint(bg));
    this.add.zone(x + CARD_W / 2, y + CARD_H / 2, CARD_W, CARD_H).setInteractive({ useHandCursor: true })
      .onTap(() => this.tapCard(card));
    return card;
  }

  refresh() {
    const wallet = getWallet();
    this.balance.setText(`★ ${wallet.points.toLocaleString()} points`);
    for (const c of this.cards) {
      const owned = isUnlocked(wallet, c.entry.id);
      if (owned) c.img.clearTint().setAlpha(1);
      else c.img.setTintFill(0x1d1a14).setAlpha(0.55);
      c.name.setText(owned ? c.bird.name : `🔒 ${c.entry.cost.toLocaleString()} ★`);
      c.paint();
    }
    const got = wallet.birds.length;
    this.footer.setText(`${got}/${AVIARY.length} birds collected · ${wallet.earned.toLocaleString()} ★ earned in all\n${this.howTo}`);
  }

  tapCard(card) {
    if (this.dialog) return;
    const wallet = getWallet();
    const close = () => { this.dialog?.destroy(); this.dialog = null; };
    if (isUnlocked(wallet, card.entry.id)) {
      chirp(2);
      this.dialog = showDialog(this, {
        title: card.bird.name,
        message: card.bird.fact,
        primary: { label: "Lovely!", onPress: close },
        depth: 30,
      });
      this.dialog.add(this.add.image(GAME_WIDTH / 2, 422 - 190, `bn-${card.bird.id}`).setDisplaySize(170, 170));
      return;
    }
    if (wallet.points < card.entry.cost) {
      tick();
      this.toast(`You need ${(card.entry.cost - wallet.points).toLocaleString()} more ★. Keep playing!`);
      return;
    }
    this.dialog = showDialog(this, {
      title: "Adopt this bird?",
      message: `Spend ${card.entry.cost.toLocaleString()} ★ to add the ${card.bird.name} to your aviary.`,
      primary: { label: "Adopt", onPress: () => { close(); this.adopt(card); } },
      secondary: { label: "Not yet", onPress: close },
      depth: 30,
    });
  }

  adopt(card) {
    const next = unlockBird(getWallet(), card.entry.id);
    if (!next) return;
    saveWallet(next);
    feedbackCorrect(this);
    chirp(4);
    this.refresh();
    card.img.setScale(card.img.scale * 0.6);
    this.tweens.add({ targets: card.img, scale: card.img.scale / 0.6, duration: 380, ease: "Back.easeOut" });
    this.toast(`Welcome to the flock, ${card.bird.name}!`);
  }

  toast(text) {
    const t = this.add.text(GAME_WIDTH / 2, 824, text, {
      fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#fbe9c6", backgroundColor: "#3a2614", padding: { x: 12, y: 7 },
      align: "center", wordWrap: { width: GAME_WIDTH - 40 },
    }).setOrigin(0.5).setDepth(40);
    this.tweens.add({ targets: t, alpha: 0, delay: 1800, duration: 400, onComplete: () => t.destroy() });
  }
}
