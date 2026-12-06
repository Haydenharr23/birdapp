// The Aviary: spend the points earned across every game to collect birds.
// A grid of the 12 birds from Birdination; locked ones are silhouettes with
// their price, unlocked ones show the bird, its name and a fun fact on tap.
// Three ways to get a bird:
//   1. Adopt: tap a locked bird and pay its price.
//   2. 🥚 Hatch an egg: a random bird you don't have yet.
//   3. 🔮 Bird Divination (from 6 birds): a round of Birdination's
//      spotlight game on a locked bird; name it in time and it's yours.
// Prices and payouts live in logic/Wallet.js.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import { FONT, POPUP_ARM_MS, addButton, addHomeButton, showDialog } from "../ui/Common.js";
import { SHADES, addPastelBackdrop, followBackdrop, tone } from "../ui/Backdrop.js";
import { feedbackCorrect } from "../ui/Feedback.js";
import { chime, chirp, tick, tock } from "../ui/Sfx.js";
import { BIRDS } from "../logic/Birdination.js";
import {
  AVIARY, DIVINATION, EGG_COST, REWARD, divinationOpen, hatchEgg, isUnlocked, lockedBirds,
  startDivination, unlockBird,
} from "../logic/Wallet.js";
import { getWallet, saveWallet } from "../ui/Points.js";

const COLS = 3;
const CARD_W = 116;
const CARD_H = 132;
const GAP = 8;
const LEFT = (GAME_WIDTH - (COLS * CARD_W + (COLS - 1) * GAP)) / 2;
const TOP = 112;
const ART = 80;
const ACTIONS_Y = TOP + 4 * (CARD_H + GAP) + 26; // the egg / divination buttons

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
    const best = Math.round(maxWin * REWARD.PERFECT_MULT);
    // The other two ways to get a bird
    this.eggButton = this.actionButton(cx - 91, "", () => this.askHatch());
    this.divButton = this.actionButton(cx + 91, "", () => this.askDivination());

    this.footer = this.add.text(cx, ACTIONS_Y + 34, "", {
      fontFamily: FONT, fontSize: "13px", color: COLORS.inkSoft, align: "center", lineSpacing: 3,
      wordWrap: { width: GAME_WIDTH - 24 },
    }).setOrigin(0.5, 0);
    this.howTo = `Wins earn ★. Harder levels pay more; a perfect game pays up to ${best} ★.`;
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

  actionButton(x, label, onPress) {
    return this.add.text(x, ACTIONS_Y, label, {
      fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b",
      padding: { x: 4, y: 8 }, fixedWidth: 172, align: "center", lineSpacing: 2,
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(onPress);
  }

  refresh() {
    const wallet = getWallet();
    this.balance.setText(`★ ${wallet.points.toLocaleString()} points`);
    const left = lockedBirds(wallet).length;
    this.eggButton.setText(left ? `🥚 Hatch an egg\n${EGG_COST} ★` : "🥚 Hatch an egg\nAll hatched!");
    this.eggButton.setAlpha(left && wallet.points >= EGG_COST ? 1 : 0.55);
    const open = divinationOpen(wallet);
    this.divButton.setText(wallet.birds.length < DIVINATION.MIN_BIRDS
      ? `🔮 Bird Divination\n🔒 at ${DIVINATION.MIN_BIRDS} birds (${wallet.birds.length}/${DIVINATION.MIN_BIRDS})`
      : open ? `🔮 Bird Divination\n${DIVINATION.COST} ★ a try` : "🔮 Bird Divination\nAll found!");
    this.divButton.setAlpha(open && wallet.points >= DIVINATION.COST ? 1 : 0.55);
    for (const c of this.cards) {
      const owned = isUnlocked(wallet, c.entry.id);
      if (owned) c.img.clearTint().setAlpha(1);
      else c.img.setTintFill(0x1d1a14).setAlpha(0.55);
      c.name.setText(owned ? c.bird.name : `🔒 ${c.entry.cost.toLocaleString()} ★`);
      c.paint();
    }
    const got = wallet.birds.length;
    this.footer.setText(`${got}/${AVIARY.length} birds · ${wallet.earned.toLocaleString()} ★ earned · ${wallet.perfects} perfect game${wallet.perfects === 1 ? "" : "s"}\n${this.howTo}`);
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

  // ---------- 🥚 hatch an egg ----------

  askHatch() {
    if (this.dialog) return;
    const wallet = getWallet();
    if (!lockedBirds(wallet).length) { tick(); return this.toast("Every bird has hatched. What a flock!"); }
    if (wallet.points < EGG_COST) { tick(); return this.toast(`An egg costs ${EGG_COST} ★. You need ${(EGG_COST - wallet.points).toLocaleString()} more.`); }
    const close = () => { this.dialog?.destroy(); this.dialog = null; };
    this.dialog = showDialog(this, {
      title: "Hatch an egg?",
      message: `Spend ${EGG_COST} ★ on a mystery egg.\nIt always hatches a bird you don't have yet.`,
      primary: { label: "🥚 Hatch it!", onPress: () => { close(); this.hatch(); } },
      secondary: { label: "Not yet", onPress: close },
      depth: 30,
    });
  }

  hatch() {
    const res = hatchEgg(getWallet());
    if (!res) return;
    saveWallet(res.wallet);
    const bird = BIRDS.find((b) => b.id === res.id);
    const cx = GAME_WIDTH / 2;
    const cy = 360;
    const box = this.add.container(0, 0).setDepth(50);
    this.dialog = box;
    box.add(this.add.rectangle(cx, 422, GAME_WIDTH, 844, 0x0d0b08, 0.85).setInteractive());
    const prompt = this.add.text(cx, 170, "Something's stirring…", {
      fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: COLORS.text,
    }).setOrigin(0.5);
    box.add(prompt);

    // The egg: speckled, in a container so it wobbles around its middle
    const egg = this.add.container(cx, cy);
    const shell = this.add.graphics();
    shell.fillStyle(0xfdf3dc, 1); shell.fillEllipse(0, 0, 124, 156);
    shell.fillStyle(0x9cc7e6, 1);
    [[-30, -40, 9], [22, -52, 6], [34, -6, 10], [-38, 18, 7], [6, 34, 9], [-8, -10, 5], [28, 44, 6]]
      .forEach(([x, y, r]) => shell.fillCircle(x, y, r));
    shell.lineStyle(4, 0x000000, 1); shell.strokeEllipse(0, 0, 124, 156);
    const crack = this.add.graphics();
    egg.add([shell, crack]);
    box.add(egg);

    const crackLine = (pts) => {
      crack.lineStyle(4, 0x3a2614, 1);
      crack.beginPath(); crack.moveTo(pts[0][0], pts[0][1]);
      pts.slice(1).forEach(([x, y]) => crack.lineTo(x, y));
      crack.strokePath();
    };
    const wobble = (delay, angle, then) => this.tweens.add({
      targets: egg, angle: { from: -angle, to: angle }, duration: 90, yoyo: true, repeat: 2, delay,
      onStart: () => tock(), onComplete: () => { egg.angle = 0; then?.(); },
    });
    wobble(350, 6, () => crackLine([[-50, -6], [-28, -20], [-12, 0], [6, -18]]));
    wobble(1100, 10, () => crackLine([[6, -18], [22, 2], [40, -14], [56, -2]]));
    wobble(1850, 15, () => {
      // Pop! The shell bursts and the bird appears
      chime();
      this.tweens.add({ targets: egg, scale: 1.4, alpha: 0, duration: 220, onComplete: () => egg.destroy() });
      const flash = this.add.circle(cx, cy, 30, 0xfff6d6, 1);
      box.add(flash);
      this.tweens.add({ targets: flash, radius: 170, alpha: 0, duration: 520, onComplete: () => flash.destroy() });
      const img = this.add.image(cx, cy, `bn-${bird.id}`).setDisplaySize(190, 190);
      const full = img.scale;
      img.setScale(0.1);
      box.add(img);
      this.tweens.add({ targets: img, scale: full, duration: 520, ease: "Back.easeOut" });
      chirp(4);
      this.time.delayedCall(200, () => chirp(6));
      prompt.setText(`It's a ${bird.name}!`);
      box.add(this.add.text(cx, cy + 128, bird.fact, {
        fontFamily: FONT, fontSize: "15px", color: COLORS.muted, align: "center", wordWrap: { width: GAME_WIDTH - 60 },
      }).setOrigin(0.5, 0));
      box.add(addButton(this, cx, 640, "Welcome to the flock!", () => {
        box.destroy(); this.dialog = null; this.refresh();
        const card = this.cards.find((c) => c.entry.id === bird.id);
        card.img.setScale(card.img.scale * 0.6);
        this.tweens.add({ targets: card.img, scale: card.img.scale / 0.6, duration: 380, ease: "Back.easeOut" });
      }, { primary: true, armDelay: POPUP_ARM_MS }));
      feedbackCorrect(this);
    });
  }

  // ---------- 🔮 bird divination ----------

  askDivination() {
    if (this.dialog) return;
    const wallet = getWallet();
    if (wallet.birds.length < DIVINATION.MIN_BIRDS) {
      tick();
      return this.toast(`Bird Divination opens once you have ${DIVINATION.MIN_BIRDS} birds (${wallet.birds.length}/${DIVINATION.MIN_BIRDS}).`);
    }
    if (!divinationOpen(wallet)) { tick(); return this.toast("You've found every bird!"); }
    if (wallet.points < DIVINATION.COST) { tick(); return this.toast(`A divination costs ${DIVINATION.COST} ★. Keep playing!`); }
    const close = () => { this.dialog?.destroy(); this.dialog = null; };
    this.dialog = showDialog(this, {
      title: "Bird Divination",
      message: `Spend ${DIVINATION.COST} ★: a spotlight shows a bird you don't have.\nName it in time and it joins your aviary!`,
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
    this.tweens.add({ targets: t, alpha: 0, delay: 1800, duration: 400, onComplete: () => t.destroy() });
  }
}
