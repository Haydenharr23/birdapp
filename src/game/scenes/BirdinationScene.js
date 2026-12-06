// Birdination — the curtain opens on a dark stage; a narrow spotlight shows one
// feature of a bird for 5 seconds. Pick the species from 4 choices.
// The rules live in logic/Birdination.js; the birds are drawn in ui/BirdArt.js.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import {
  ART_SIZE, LIVES, SPOT_TIME, TOTAL_ROUNDS, answer, birdById, createGame, nextQuestion, spotlightAt,
} from "../logic/Birdination.js";
import { FONT, addHomeButton, confirmLeave, showDialog } from "../ui/Common.js";
import { Hearts, feedbackCorrect, feedbackWrong } from "../ui/Feedback.js";
import { playJumpscare } from "../ui/Jumpscare.js";
import { addPastelBackdrop } from "../ui/Backdrop.js";
import { getSettings, setSetting } from "../ui/Settings.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { buildBirdinationTextures } from "../ui/BirdArt.js";
import { chime, chirp, tick, trill, whoosh } from "../ui/Sfx.js";
import { earnPoints } from "../ui/Points.js";

const FRAME = 300; // on-screen size of the stage
const FX = (GAME_WIDTH - FRAME) / 2;
const FY = 140;
const ART_SCALE = FRAME / ART_SIZE;
const SPOT_HOLE = 46; // the bn-spot hole is clear to r 30 and fades out by 52; this sizes it so ~focal.r shows
const CHOICE_Y = 514;

export default class BirdinationScene extends Phaser.Scene {
  constructor() {
    super("BirdinationScene");
  }

  init(data) {
    this.quick = data?.quick ?? null;
  }

  create() {
    addPastelBackdrop(this);
    buildBirdinationTextures(this);
    this.state = createGame();
    this.ended = false;
    this.dialog = null;
    this.phase = "curtain"; // curtain → spot → reveal

    // HUD
    addHomeButton(this, () => this.askHome());
    this.muteButton = this.add.text(GAME_WIDTH - 14, 14, "", {
      fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: COLORS.text,
      backgroundColor: "#3a3226", padding: { x: 10, y: 6 },
    }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true })
      .onTap(() => { setSetting("sfx", !getSettings().sfx); this.updateMute(); });
    this.updateMute();
    this.add.text(GAME_WIDTH / 2, 50, "Birdination", {
      fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);
    const hud = { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: COLORS.ink };
    this.roundText = this.add.text(16, 96, "", hud).setOrigin(0, 0.5);
    this.scoreText = this.add.text(GAME_WIDTH - 16, 96, "", hud).setOrigin(1, 0.5);
    this.hearts = new Hearts(this, GAME_WIDTH / 2, 96, LIVES);
    this.hearts.icons.forEach((h) => h.setFontSize(24));

    // Stage: dark frame, the bird, the spotlight overlay, curtains
    const g = this.add.graphics();
    g.fillStyle(0x3a1a12, 1);
    g.fillRoundedRect(FX - 12, FY - 12, FRAME + 24, FRAME + 24, 12);
    g.fillStyle(0xd9a84a, 1);
    g.fillRoundedRect(FX - 6, FY - 6, FRAME + 12, FRAME + 12, 8);
    g.fillStyle(0x000000, 1);
    g.fillRect(FX, FY, FRAME, FRAME);
    this.stage = this.add.container(0, 0);
    const mask = this.make.graphics({ add: false });
    mask.fillStyle(0xffffff); mask.fillRect(FX, FY, FRAME, FRAME);
    this.stage.setMask(mask.createGeometryMask());
    this.birdImg = this.add.image(FX, FY, "bn-cockatiel").setOrigin(0).setScale(ART_SCALE);
    this.spot = this.add.image(0, 0, "bn-spot");
    this.stage.add([this.birdImg, this.spot]);
    this.curtains = this.makeCurtains(mask);
    this.timerBar = this.add.graphics();

    // Answer buttons (2 × 2)
    this.choiceButtons = [0, 1, 2, 3].map((k) => {
      const w = 172, h = 54;
      const x = GAME_WIDTH / 2 + (k % 2 ? 1 : -1) * (w / 2 + 5);
      const y = CHOICE_Y + Math.floor(k / 2) * (h + 10);
      const bg = this.add.graphics();
      const label = this.add.text(x, y, "", {
        fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: COLORS.text, align: "center", wordWrap: { width: w - 16 },
      }).setOrigin(0.5);
      const zone = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
      const btn = { k, x, y, w, h, bg, label, zone, id: null };
      zone.onTap(() => this.choose(btn));
      return btn;
    });

    // Reveal area
    this.revealName = this.add.text(GAME_WIDTH / 2, 654, "", {
      fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: COLORS.ink, align: "center",
    }).setOrigin(0.5);
    this.revealFact = this.add.text(GAME_WIDTH / 2, 680, "", {
      fontFamily: FONT, fontSize: "14px", color: COLORS.inkSoft, align: "center", wordWrap: { width: GAME_WIDTH - 40 }, lineSpacing: 3,
    }).setOrigin(0.5, 0);
    this.nextButton = this.add.text(GAME_WIDTH / 2, 790, "Next bird ▶", {
      fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b", padding: { x: 20, y: 10 },
    }).setOrigin(0.5).setVisible(false).setInteractive({ useHandCursor: true }).onTap(() => this.next());

    this.startRound();
  }

  makeCurtains() {
    const make = (side) => {
      const c = this.add.graphics().setDepth(5);
      const w = FRAME / 2 + 14;
      c.fillStyle(0x9a1a2a, 1);
      c.fillRect(0, 0, w, FRAME + 24);
      for (let x = 6; x < w; x += 16) {
        c.fillStyle(0x7a1020, 1); c.fillRect(x, 0, 5, FRAME + 24);
        c.fillStyle(0xb8303e, 1); c.fillRect(x + 7, 0, 3, FRAME + 24);
      }
      c.fillStyle(0xd9a84a, 1); c.fillRect(0, FRAME + 16, w, 8); // gold fringe
      c.y = FY - 12;
      c.closedX = side < 0 ? FX - 12 : FX + FRAME / 2 - 2;
      c.openX = side < 0 ? FX - 12 - w + 16 : FX + FRAME + 12 - 16;
      c.x = c.closedX;
      const m = this.make.graphics({ add: false });
      m.fillStyle(0xffffff); m.fillRect(FX - 12, FY - 12, FRAME + 24, FRAME + 24);
      c.setMask(m.createGeometryMask());
      return c;
    };
    return [make(-1), make(1)];
  }

  // ---------- rounds ----------

  startRound() {
    const st = this.state;
    const q = st.question;
    const bird = birdById(q.id);
    this.phase = "curtain";
    this.birdImg.setTexture(`bn-${bird.id}`);
    this.spot.setAlpha(1);
    this.elapsed = 0;
    this.placeSpot(bird, 0);
    this.revealName.setText("");
    this.revealFact.setText("Watch the spotlight…");
    this.nextButton.setVisible(false);
    q.choices.forEach((id, k) => {
      const b = this.choiceButtons[k];
      b.id = id;
      b.label.setText(birdById(id).name);
      this.paintChoice(b, "idle");
    });
    this.updateHud();
    // Curtains part
    whoosh();
    this.curtains.forEach((c) => this.tweens.add({ targets: c, x: c.openX, duration: 650, ease: "Cubic.easeInOut" }));
    this.time.delayedCall(650, () => { if (!this.ended) { this.phase = "spot"; chime(); } });
  }

  placeSpot(bird, elapsed) {
    const s = spotlightAt(bird, elapsed);
    this.spot.setPosition(FX + s.x * ART_SCALE, FY + s.y * ART_SCALE);
    this.spot.setScale((s.r * ART_SCALE) / SPOT_HOLE);
  }

  paintChoice(b, mode) {
    const colors = { idle: 0x3a3226, right: 0x3fae4a, wrong: 0xd0443a, dim: 0x6a6258 };
    b.bg.clear();
    b.bg.fillStyle(colors[mode], 1);
    b.bg.fillRoundedRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 12);
    b.bg.lineStyle(2, 0x000000, 1);
    b.bg.strokeRoundedRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 12);
    b.label.setAlpha(mode === "dim" ? 0.6 : 1);
  }

  update(_t, delta) {
    if (this.phase !== "spot" || this.ended || this.dialog) return;
    this.elapsed += delta / 1000;
    const bird = birdById(this.state.question.id);
    this.placeSpot(bird, this.elapsed);
    const left = Math.max(0, SPOT_TIME - this.elapsed);
    const before = Math.ceil(left + delta / 1000);
    if (Math.ceil(left) !== before && left > 0 && left <= 3) tick();
    this.drawTimer(left);
    if (left <= 0) this.resolve(null);
  }

  drawTimer(left) {
    const g = this.timerBar;
    g.clear();
    const p = left / SPOT_TIME;
    const y = FY + FRAME + 22;
    g.fillStyle(0x000000, 0.2); g.fillRoundedRect(FX, y, FRAME, 8, 4);
    g.fillStyle(p > 0.5 ? 0xf2d16b : p > 0.25 ? 0xf2a03a : 0xe5484d, 1);
    if (p > 0) g.fillRoundedRect(FX, y, Math.max(8, FRAME * p), 8, 4);
  }

  choose(b) {
    if (this.phase !== "spot" || this.ended || this.dialog) return;
    this.resolve(b.id, b);
  }

  /** Answer (choice null = time ran out), then reveal the whole bird. */
  resolve(choice, button) {
    const st = this.state;
    const left = Math.max(0, SPOT_TIME - this.elapsed);
    const res = answer(st, choice, left);
    this.phase = "reveal";
    const bird = birdById(res.answer);
    // light up the whole stage
    this.tweens.add({ targets: this.spot, alpha: 0, duration: 450 });
    for (const b of this.choiceButtons) this.paintChoice(b, b.id === res.answer ? "right" : b === button ? "wrong" : "dim");
    this.revealName.setText(res.correct ? `✔ ${bird.name}!` : choice ? `✘ It was a ${bird.name}` : `⏰ Time! It was a ${bird.name}`);
    this.revealName.setColor(res.correct ? "#2a7a34" : "#b0332a");
    this.revealFact.setText(`Spotlight: ${bird.feature}.\n${bird.fact}`);
    if (res.correct) {
      chirp(2 + Math.min(st.streak, 4));
      this.floatText(`+${res.points}${st.streak > 1 ? `  🔥${st.streak}` : ""}`);
    } else {
      feedbackWrong(this, { subtle: true });
    }
    this.drawTimer(0);
    this.updateHud();
    if (res.lost) {
      this.ended = true;
      earnPoints(this, { won: false, progress: this.state.correct / 12 });
      this.saveBest();
      this.time.delayedCall(2200, () => playJumpscare(this, { onRetry: () => this.scene.restart({ quick: this.quick }) }));
      return;
    }
    if (res.won) {
      this.ended = true;
      this.time.delayedCall(1800, () => this.win());
      return;
    }
    this.nextButton.setVisible(true);
  }

  next() {
    if (this.phase !== "reveal" || this.ended) return;
    this.nextButton.setVisible(false);
    // curtains close, swap the bird, open again
    whoosh();
    this.curtains.forEach((c) => this.tweens.add({ targets: c, x: c.closedX, duration: 450, ease: "Cubic.easeInOut" }));
    this.phase = "curtain";
    this.time.delayedCall(500, () => {
      nextQuestion(this.state);
      this.startRound();
    });
  }

  floatText(text) {
    const t = this.add.text(GAME_WIDTH / 2, FY + FRAME / 2, text, {
      fontFamily: FONT, fontSize: "30px", fontStyle: "bold", color: "#ffffff", stroke: "#3d3529", strokeThickness: 6,
    }).setOrigin(0.5).setDepth(8);
    this.tweens.add({ targets: t, y: t.y - 50, alpha: 0, delay: 500, duration: 700, onComplete: () => t.destroy() });
  }

  updateHud() {
    const st = this.state;
    this.roundText.setText(`${this.quick ? "⚡ " : ""}Bird ${st.round}/${TOTAL_ROUNDS}`);
    this.scoreText.setText(`Score ${st.score.toLocaleString()}`);
    this.hearts.set(st.lives);
  }

  updateMute() {
    this.muteButton.setText(getSettings().sfx ? "🔊 Sound" : "🔇 Muted");
  }

  saveBest() {
    if (this.state.score > getSettings().birdinationBest) setSetting("birdinationBest", this.state.score);
  }

  win() {
    earnPoints(this, { won: true, tier: 2 });
    this.saveBest();
    feedbackCorrect(this);
    this.time.delayedCall(250, () => trill());
    const st = this.state;
    this.time.delayedCall(700, () => showDialog(this, {
      title: "Bird Expert!",
      message: `${st.correct} of ${TOTAL_ROUNDS} birds named · best streak ${st.bestStreak}\n${st.score.toLocaleString()} points`,
      primary: this.quick
        ? { label: "Next game ⚡", onPress: () => startQuickGame(this, this.quick) }
        : { label: "Play Again", onPress: () => this.scene.restart() },
      secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
      depth: 30,
    }));
  }

  askHome() {
    if (this.ended || (this.state.round === 1 && !this.state.question.answered)) return this.scene.start("HomeScene");
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Your progress in this game will be lost.",
      () => { this.dialog = null; },
      () => this.scene.start("HomeScene"));
  }
}
