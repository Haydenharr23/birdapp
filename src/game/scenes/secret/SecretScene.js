// The shared frame of the secret mini-games that have their own screen
// (ui/SecretGames.js): a title, a "‹ Quit" button, hearts, and the win/lose
// hand-off. Each mini-game extends SecretScene and calls this.won() / this.lost().

import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT } from "../../config.js";
import { FONT, addHomeButton, confirmLeave, fitText } from "../../ui/Common.js";
import { Hearts } from "../../ui/Feedback.js";
import { secretLost, secretWon } from "../../ui/SecretGames.js";
import { trill } from "../../ui/Sfx.js";

export default class SecretScene extends Phaser.Scene {
  init(data) {
    this.secretGame = data?.secretGame ?? this.defaultSecret;
    this.ended = false;
    this.dialog = null;
  }

  /** Background colour + a title line. */
  frame(title, { bg = 0x1d1a2a, color = "#f3ead8", sub = "" } = {}) {
    this.cameras.main.setBackgroundColor(bg);
    addHomeButton(this, () => this.askQuit(), "‹ Quit");
    // (the title fits between ‹ Quit and the ↻ button, so a long one never runs into them; the line under it fits the screen)
    this.titleText = fitText(this.add.text(GAME_WIDTH / 2, 56, title, { fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color }).setOrigin(0.5).setDepth(50), GAME_WIDTH - 2 * 100, 36, 16);
    this.subText = fitText(this.add.text(GAME_WIDTH / 2, 86, sub, { fontFamily: FONT, fontSize: "14px", color, align: "center" }).setOrigin(0.5).setAlpha(0.85).setDepth(50), GAME_WIDTH - 24, 36, 10);
    this.events.once("shutdown", () => { this.tweens.killAll(); this.time.removeAllEvents(); });
  }

  addHearts(n = 3, y = 118) {
    this.heartsLeft = n;
    this.hearts = new Hearts(this, GAME_WIDTH / 2, y, n);
    this.hearts.icons.forEach((i) => i.setDepth(50));
    return this.hearts;
  }

  /** Lose a heart (returns true when they're all gone). */
  loseHeart() {
    this.heartsLeft = Math.max(0, this.heartsLeft - 1);
    this.hearts?.set(this.heartsLeft);
    this.cameras.main.shake(140, 0.006);
    return this.heartsLeft <= 0;
  }

  /** A big word that pops in the middle and fades ("Round 2!", "Zap!"). */
  banner(text, { color = "#ffffff", size = 34, y = GAME_HEIGHT / 2, ms = 900 } = {}) {
    const t = this.add.text(GAME_WIDTH / 2, y, text, {
      fontFamily: FONT, fontSize: `${size}px`, fontStyle: "bold", color, stroke: "#000", strokeThickness: 6, align: "center",
    }).setOrigin(0.5).setDepth(900).setScale(0.4).setAlpha(0);
    this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 220, ease: "Back.easeOut" });
    this.tweens.add({ targets: t, alpha: 0, delay: ms, duration: 300, onComplete: () => t.destroy() });
    return t;
  }

  won(closing = "") {
    if (this.ended) return;
    this.ended = true;
    trill();
    this.time.delayedCall(700, () => secretWon(this, this.secretGame, closing));
  }

  lost(message = "") {
    if (this.ended) return;
    this.ended = true;
    this.time.delayedCall(700, () => { this.dialog = secretLost(this, this.secretGame, message); });
  }

  askQuit() {
    if (this.ended) return this.scene.start("HomeScene");
    if (this.dialog) return;
    this.paused = true;
    this.dialog = confirmLeave(this, "The secret won't wait for you…",
      () => { this.dialog = null; this.paused = false; },
      () => this.scene.start("HomeScene"));
    this.dialog.setDepth(9000);
  }

  wait(ms) {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }
}
