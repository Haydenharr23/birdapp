// Bubble Bird Pop — aim and shoot fruit orbs. Heather sits on her perch at the
// bottom; move the pointer (or drag a finger) to aim along the dotted line, then
// release / click to shoot. Space or tapping "Next" swaps the loaded fruit.
// The rules live in logic/BubbleBirdPop.js; this scene draws and animates them.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import {
  D, DANGER_Y, FIELD_WIDTH, LAUNCH, LEVELS, MISSES_BEFORE_DROP, R, ROW_H, SHOTS,
  cellCenter, clampAngle, createGame, getLevel, shoot, swapFruits, traceShot,
} from "../logic/BubbleBirdPop.js";
import { FONT, addHomeButton, confirmLeave, fitText, showDialog } from "../ui/Common.js";
import { feedbackCorrect, feedbackWrong } from "../ui/Feedback.js";
import { playJumpscare } from "../ui/Jumpscare.js";
import { SHADES, addPastelBackdrop, followBackdrop, tone } from "../ui/Backdrop.js";
import { getSettings, setSetting } from "../ui/Settings.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { chirp, pop, tick } from "../ui/Sfx.js";
import { earnPoints, payoutText } from "../ui/Points.js";
import { fitPiece, pieceKey } from "../ui/Pieces.js";

import { numberedName } from "../logic/Difficulty.js";
import { addPlayers } from "../ui/Players.js";
import { buildThemedFruitTextures } from "../ui/FruitArt.js";
import { boardSkin } from "../ui/BoardSkins.js";

const FX = (GAME_WIDTH - FIELD_WIDTH) / 2; // play field's left edge on screen
const FY = 132; // play field's top edge (the branch) on screen
const SHOT_SPEED = 1.5; // px per ms
const FRUIT_SCALE = D / 128;

export default class BubbleBirdPopScene extends Phaser.Scene {
  constructor() {
    super("BubbleBirdPopScene");
  }

  init(data) {
    this.levelNo = data?.level ?? getSettings().bubbleLevel ?? 1;
    this.quick = data?.quick ?? null;
  }

  create() {
    // Heather launches (her picker on the game's page); Wednesday watches from the corner
    addPlayers(this, "bubble", { watcher: [342, 784, 122, { flip: true, depth: 2.5 }] });
    this.mistakes = 0; // wrong moves this game: fewer = more ★ points for a win
    // 🎵/🏰 the DLC maps shoot their own orbs (notes, picks, drums… / shields, crowns, gems…), and hang them from a truss or a stone ledge
    this.skin = boardSkin("bubble");
    this.orbs = buildThemedFruitTextures(this, this.skin);
    addPastelBackdrop(this);
    this.state = createGame({ level: this.levelNo });
    this.busy = false;
    this.ended = false;
    this.dialog = null;
    this.aim = Math.PI / 2;
    this.aiming = false;
    this.sprites = new Map(); // orb id → image

    // HUD
    addHomeButton(this, () => this.askHome());
    this.muteButton = this.add.text(GAME_WIDTH - 14, 14, "", {
      fontFamily: FONT, fontSize: "22px", color: COLORS.text, // big, easy-to-hit 🔊 / 🔇
      backgroundColor: "#3a3226", padding: { x: 0, y: 7 }, fixedWidth: 50, align: "center",
    }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true })
      .onTap(() => { setSetting("sfx", !getSettings().sfx); this.updateMute(); });
    this.updateMute();
    // (sized to fit between ‹ Home and the 🔊 / ↻ buttons)
    fitText(this.add.text(GAME_WIDTH / 2, 54, "Bubble Bird Pop", {
      fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5), 2 * (GAME_WIDTH / 2 - 108), 34, 16);
    this.add.text(GAME_WIDTH / 2, 84, `${this.quick ? "⚡ Quick shuffle · " : ""}${numberedName(this.levelNo)}${getLevel(this.levelNo).hardcore ? " · one mistake ends it" : ""}`, {
      fontFamily: FONT, fontSize: "14px", color: COLORS.inkSoft,
    }).setOrigin(0.5);
    const hud = { fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: COLORS.ink };
    this.scoreText = this.add.text(FX, 112, "", hud).setOrigin(0, 0.5);
    this.shotsText = this.add.text(FX + FIELD_WIDTH, 112, "", hud).setOrigin(1, 0.5);
    this.dropText = this.add.text(GAME_WIDTH / 2, 112, "", { ...hud, fontSize: "12px", color: COLORS.inkSoft }).setOrigin(0.5);

    this.drawField();
    this.branch = this.add.graphics().setDepth(1);
    this.orbLayer = this.add.container(FX, FY).setDepth(2);
    this.aimDots = this.add.graphics().setDepth(3);
    this.fxLayer = this.add.container(0, 0).setDepth(6);
    for (const [k, orb] of this.state.grid) {
      const [r, c] = k.split(",").map(Number);
      this.addOrb(orb, r, c);
    }
    this.drawBranch();

    // Heather on her perch, the loaded fruit, and the Next preview
    const lx = FX + LAUNCH.x;
    const ly = FY + LAUNCH.y;
    const perch = this.add.graphics().setDepth(2);
    perch.fillStyle(0x6e4524, 1);
    perch.fillRoundedRect(lx - 70, ly + 40, 140, 10, 5);
    perch.fillStyle(0x9a6a3c, 1);
    perch.fillRoundedRect(lx - 70, ly + 40, 140, 5, 3);
    this.heather = fitPiece(this.add.image(lx - 34, ly + 14, pieceKey(this, "bubble")), 60, 60).setDepth(3);
    this.loaded = this.add.image(lx, ly, `${this.orbs}0`).setScale(FRUIT_SCALE).setDepth(4);
    this.add.text(lx + 92, ly - 6, "Next", { fontFamily: FONT, fontSize: "12px", fontStyle: "bold", color: COLORS.ink })
      .setOrigin(0.5);
    this.nextImage = this.add.image(lx + 92, ly + 22, `${this.orbs}0`).setScale(FRUIT_SCALE * 0.8).setDepth(4);
    // Tap anywhere on the launcher strip (the label, the loaded fruit or Next) to swap:
    // one big target, above everything else there
    this.add.zone(FX + FIELD_WIDTH / 2, ly + 14, FIELD_WIDTH, 76).setDepth(20)
      .setInteractive({ useHandCursor: true }).onTap(() => this.swap());
    this.add.text(lx - 112, ly + 8, "Tap\nto swap", {
      fontFamily: FONT, fontSize: "11px", color: COLORS.inkSoft, align: "center",
    }).setOrigin(0.5);
    this.addLevelChips(ly + 74);

    // Input: aim with the pointer, shoot on release
    const field = this.add.zone(FX + FIELD_WIDTH / 2, FY + (LAUNCH.y - 30) / 2, FIELD_WIDTH, LAUNCH.y - 30)
      .setInteractive();
    field.on("pointerdown", (p) => { if (this.canAct()) { this.aiming = true; this.aimAt(p); } });
    this.input.on("pointermove", (p) => {
      if (!this.canAct()) return;
      if (this.aiming || (!p.isDown && p.y < FY + LAUNCH.y - 20)) this.aimAt(p);
    });
    this.input.on("pointerup", (p) => {
      if (!this.aiming) return;
      this.aiming = false;
      if (this.canAct() && p.y < FY + LAUNCH.y - 20) this.fire();
    });
    this.input.keyboard?.on("keydown-SPACE", () => this.swap());

    this.updateHud();
    this.drawAim();
  }

  canAct() {
    return !this.busy && !this.ended && !this.dialog;
  }

  // ---------- drawing ----------

  drawField() {
    // the field: a darker shade of the background (like Preening), following it
    const g = this.add.graphics();
    const dy = FY + DANGER_Y;
    followBackdrop(this, (bg) => {
      g.clear();
      g.fillStyle(tone(bg, SHADES.card), 1);
      g.fillRoundedRect(FX - 6, FY - 6, FIELD_WIDTH + 12, LAUNCH.y + 62, 16);
      g.lineStyle(3, 0x000000, 1);
      g.strokeRoundedRect(FX - 6, FY - 6, FIELD_WIDTH + 12, LAUNCH.y + 62, 16);
      // danger perch line
      g.fillStyle(0xff8a78, 0.3);
      g.fillRect(FX, dy, FIELD_WIDTH, 4);
      g.lineStyle(2, 0xff8a78, 0.9);
      for (let x = FX; x < FX + FIELD_WIDTH; x += 16) g.lineBetween(x, dy, x + 8, dy);
    });
    this.add.text(FX + FIELD_WIDTH - 4, dy + 6, "danger perch", {
      fontFamily: FONT, fontSize: "10px", fontStyle: "bold", color: "#ffc2b8",
    }).setOrigin(1, 0);
  }

  /** The branch the fruit hangs from; it grows down as the ceiling drops. */
  drawBranch() {
    const h = this.state.ceiling * ROW_H;
    const g = this.branch;
    g.clear();
    if (this.skin === "music") { // a black lighting truss with little stage lamps
      g.fillStyle(0x24222b, 1); g.fillRect(FX - 6, FY - 6, FIELD_WIDTH + 12, h + 6);
      g.lineStyle(2, 0x8a8794, 1); g.lineBetween(FX - 6, FY + h - 4, FX + FIELD_WIDTH + 6, FY + h - 4);
      for (let x = FX + 10; x < FX + FIELD_WIDTH; x += 46) { g.fillStyle(0xfff1a8, 1); g.fillCircle(x, FY + h - 1, 4); }
      return;
    }
    if (this.skin === "castle") { // a stone ledge with ivy
      g.fillStyle(0xb8b0a0, 1); g.fillRect(FX - 6, FY - 6, FIELD_WIDTH + 12, h + 6);
      g.fillStyle(0x8a8274, 1); g.fillRect(FX - 6, FY + h - 4, FIELD_WIDTH + 12, 4);
      g.fillStyle(0x4f8a3a, 1);
      for (let x = FX + 10; x < FX + FIELD_WIDTH; x += 46) g.fillEllipse(x, FY + h - 2, 14, 8);
      return;
    }
    g.fillStyle(0x9a6a3c, 1);
    g.fillRect(FX - 6, FY - 6, FIELD_WIDTH + 12, h + 6);
    g.fillStyle(0x6e4524, 1);
    g.fillRect(FX - 6, FY + h - 4, FIELD_WIDTH + 12, 4);
    g.fillStyle(0x5f9a3a, 1);
    for (let x = FX + 10; x < FX + FIELD_WIDTH; x += 46) g.fillEllipse(x, FY + h - 2, 18, 8);
  }

  addOrb(orb, r, c) {
    const p = cellCenter(this.state, r, c);
    const img = this.add.image(p.x, p.y, `${this.orbs}${orb.fruit}`).setScale(FRUIT_SCALE);
    this.orbLayer.add(img);
    this.sprites.set(orb.id, img);
    return img;
  }

  aimAt(p) {
    const angle = Math.atan2(FY + LAUNCH.y - p.y, p.x - (FX + LAUNCH.x));
    this.aim = clampAngle(angle);
    this.drawAim();
  }

  drawAim() {
    const g = this.aimDots;
    g.clear();
    if (this.ended || getLevel(this.levelNo).hardcore) return; // (Cockatoo: no aim line, no landing spot)
    const t = traceShot(this.state, this.aim);
    let carry = 0;
    g.fillStyle(0xffffff, 0.75);
    for (let i = 1; i < t.path.length; i++) {
      const a = t.path[i - 1];
      const b = t.path[i];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      for (let s = carry; s < len; s += 14) {
        const k = s / len;
        g.fillCircle(FX + a.x + (b.x - a.x) * k, FY + a.y + (b.y - a.y) * k, 2.6);
      }
      carry = (carry + 14 - (len % 14)) % 14;
    }
    g.lineStyle(2, 0xffffff, 0.45);
    g.strokeCircle(FX + t.stop.x, FY + t.stop.y, R - 2);
  }

  updateHud() {
    const s = this.state;
    this.scoreText.setText(`Score ${s.score.toLocaleString()}`);
    this.shotsText.setText(`Shots ${s.shotsLeft}`);
    this.shotsText.setColor(s.shotsLeft <= 5 ? "#b0473a" : COLORS.ink);
    const left = MISSES_BEFORE_DROP - s.misses;
    this.dropText.setText(`Branch drops in ${left}`);
    this.dropText.setColor(left <= 2 ? "#b0473a" : COLORS.inkSoft);
    this.loaded.setTexture(`${this.orbs}${s.current}`);
    this.nextImage.setTexture(`${this.orbs}${s.next}`);
  }

  updateMute() {
    this.muteButton.setText(getSettings().sfx ? "🔊" : "🔇");
  }

  addLevelChips(y) {
    // Canary · Parakeet · Cockatiel · Cockatoo (logic/Difficulty.js numberedName)
    LEVELS.forEach((lv, k) => {
      const on = lv.level === this.levelNo;
      this.add.text(GAME_WIDTH / 2 + (k - (LEVELS.length - 1) / 2) * 88, y, numberedName(lv.level), {
        fontFamily: FONT, fontSize: "13px", fontStyle: "bold",
        color: on ? "#1d1a14" : COLORS.text, backgroundColor: on ? "#f2d16b" : "#3a3226",
        padding: { x: 0, y: 7 }, fixedWidth: 82, align: "center",
      }).setOrigin(0.5).setInteractive({ useHandCursor: true })
        .onTap(() => lv.level !== this.levelNo && this.askRestart(lv.level));
    });
  }


  // ---------- playing ----------

  swap() {
    if (!this.canAct()) return;
    if (swapFruits(this.state)) {
      tick();
      this.updateHud();
      this.tweens.add({ targets: [this.loaded, this.nextImage], scale: "*=1.15", duration: 80, yoyo: true });
    }
  }

  async fire() {
    this.busy = true;
    this.aimDots.clear();
    const res = shoot(this.state, this.aim);
    if (!res) { this.busy = false; return; }
    chirp(1);

    // Fly the fruit along its (bouncing) path
    const flyer = this.add.image(0, 0, `${this.orbs}${res.fruit}`).setScale(FRUIT_SCALE);
    this.orbLayer.add(flyer);
    this.loaded.setVisible(false);
    for (let i = 1; i < res.trace.path.length; i++) {
      const a = res.trace.path[i - 1];
      const b = res.trace.path[i];
      flyer.setPosition(a.x, a.y);
      const ms = Math.max(16, Math.hypot(b.x - a.x, b.y - a.y) / SHOT_SPEED);
      await this.tweenTo(flyer, { x: b.x, y: b.y, duration: ms });
      if (i < res.trace.path.length - 1) tick();
    }
    // Snap into its cell
    // (if the branch is about to drop, everything is still drawn one row higher)
    const lift = res.ceilingDropped ? ROW_H : 0;
    const snap = cellCenter(this.state, res.cell.r, res.cell.c);
    snap.y -= lift;
    await this.tweenTo(flyer, { x: snap.x, y: snap.y, duration: 60 });
    flyer.destroy();
    const placed = this.addOrb({ id: res.id, fruit: res.fruit }, res.cell.r, res.cell.c);
    placed.y -= lift;
    this.loaded.setVisible(true);

    // Pops
    if (res.popped.length) {
      res.popped.forEach((o, k) => {
        const img = this.sprites.get(o.id);
        this.sprites.delete(o.id);
        if (!img) return;
        this.time.delayedCall(k * 40, () => {
          pop();
          this.burst(FX + img.x, FY + img.y, o.fruit);
          this.tweens.add({ targets: img, scale: FRUIT_SCALE * 1.4, alpha: 0, duration: 160, onComplete: () => img.destroy() });
        });
      });
      chirp(Math.min(4, 1 + Math.floor(res.popped.length / 3)));
      await this.wait(res.popped.length * 40 + 120);
    }
    // Orphans fall
    if (res.dropped.length) {
      res.dropped.forEach((o, k) => {
        const img = this.sprites.get(o.id);
        this.sprites.delete(o.id);
        if (!img) return;
        this.tweens.add({
          targets: img, y: img.y + 520, angle: Phaser.Math.Between(-90, 90), alpha: 0.2,
          duration: 650, delay: k * 25, ease: "Quad.easeIn", onComplete: () => img.destroy(),
        });
      });
      this.time.delayedCall(200, () => chirp(3));
    }
    if (res.points) this.floatText(`+${res.points}`, FX + snap.x, FY + snap.y);

    // Branch drops a row
    if (res.ceilingDropped) {
      this.mistakes += 1; // 6 shots in a row without a pop
      feedbackWrong(this, { subtle: true });
      this.drawBranch();
      const all = [...this.sprites.values()];
      this.tweens.add({ targets: all, y: `+=${ROW_H}`, duration: 260, ease: "Back.easeOut" });
      this.cameras.main.shake(180, 0.006);
      await this.wait(280);
    }

    this.updateHud();
    if (this.state.status === "won") return this.win();
    if (this.state.status === "lost") return this.lose();
    if (res.ceilingDropped && getLevel(this.levelNo).hardcore) return this.lose(); // Cockatoo: no mistakes
    this.busy = false;
    this.drawAim();
  }

  burst(x, y, fruit) {
    const tint = [0x4a5ad0, 0xe3263f, 0xf6e3a0, 0x6fc23a, 0xf0a83a, 0xe0217f][fruit];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const bit = this.add.circle(x, y, 3.5, tint).setDepth(6);
      this.tweens.add({
        targets: bit, x: x + Math.cos(a) * 30, y: y + Math.sin(a) * 30, alpha: 0, duration: 380,
        onComplete: () => bit.destroy(),
      });
    }
  }

  floatText(text, x, y) {
    const t = this.add.text(x, y, text, {
      fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#ffffff", stroke: "#3d3529", strokeThickness: 4,
    }).setOrigin(0.5).setDepth(7);
    this.tweens.add({ targets: t, y: y - 40, alpha: 0, duration: 900, onComplete: () => t.destroy() });
  }

  tweenTo(target, props) {
    return new Promise((resolve) => this.tweens.add({ targets: target, ...props, onComplete: resolve }));
  }

  wait(ms) {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  // ---------- end of a level ----------

  win() {
    if (this.ended) return;
    this.ended = true;
    earnPoints(this, { won: true, tier: this.levelNo, mistakes: this.mistakes });
    this.aimDots.clear();
    feedbackCorrect(this);
    const next = LEVELS.find((l) => l.level === this.levelNo + 1);
    this.time.delayedCall(500, () => {
      showDialog(this, {
        payout: payoutText(this),
        title: "Branch Cleared!",
        message: `${this.state.score.toLocaleString()} points with ${this.state.shotsLeft} shots to spare.`,
        primary: this.quick
          ? { label: "Next game ⚡", onPress: () => startQuickGame(this, this.quick) }
          : next
            ? { label: "Next Level", onPress: () => { setSetting("bubbleLevel", next.level); this.scene.restart({ level: next.level }); } }
            : { label: "Play Again", onPress: () => this.scene.restart({ level: this.levelNo }) },
        secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
        depth: 20,
      });
    });
  }

  lose() {
    if (this.ended) return;
    this.ended = true;
    this.aimDots.clear();
    this.time.delayedCall(600, () => playJumpscare(this, {
      onRetry: () => this.scene.restart({ level: this.levelNo, quick: this.quick }),
    }));
  }

  started() {
    return this.state.shotsLeft < this.state.shots;
  }

  askRestart(level) {
    const go = () => {
      setSetting("bubbleLevel", level);
      this.scene.restart({ level });
    };
    if (!this.started() || this.ended) return go();
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Switch level? This game's progress will be lost.",
      () => { this.dialog = null; }, go);
  }

  askHome() {
    if (!this.started() || this.ended) return this.scene.start("HomeScene");
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Your progress in this game will be lost.",
      () => { this.dialog = null; },
      () => this.scene.start("HomeScene"));
  }
}

