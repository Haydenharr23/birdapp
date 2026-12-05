// Seed Rush — match-3 on a cozy wooden bird-feeding board.
// Drag a treat onto a neighbour (or tap one, then a neighbour) to swap them.
// The rules live in logic/SeedRush.js; this scene draws and animates them.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import { LEVELS, createGame, makeMove } from "../logic/SeedRush.js";
import { FONT, addHomeButton, confirmLeave, showDialog } from "../ui/Common.js";
import { feedbackCorrect, feedbackWrong } from "../ui/Feedback.js";
import { playJumpscare } from "../ui/Jumpscare.js";
import { addPastelBackdrop } from "../ui/Backdrop.js";
import { getSettings, setSetting } from "../ui/Settings.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { boom, chirp, pop, tick, zap } from "../ui/Sfx.js";

const CELL = 42;
const TOP = 196;
const DRAG_START = 16; // px a drag must travel before it counts as a swap
const SWAP_MS = 150;

// Warm wood board
const WOOD_DARK = 0x6e4524;
const WOOD = 0x9a6a3c;
const SHAVINGS = 0xeed6a6;
const CELL_A = 0xf6e3b9;
const CELL_B = 0xead19d;

// Colours of the little hull bits that fly off each treat when it pops
const HULLS = [
  [0x3d3f45, 0xf0efe8], [0xf2c94c, 0xc99a1e], [0x9cc77a, 0xdfe8c0],
  [0xf6efdc, 0xddd0b0], [0xb3122b, 0xe6475b], [0xd9a866, 0xb07d3d],
];

export default class SeedRushScene extends Phaser.Scene {
  constructor() {
    super("SeedRushScene");
  }

  init(data) {
    this.levelNo = data?.level ?? getSettings().seedRushLevel;
    this.quick = data?.quick ?? null;
  }

  create() {
    addPastelBackdrop(this);
    this.state = createGame({ level: this.levelNo });
    this.rows = this.state.rows;
    this.cols = this.state.cols;
    this.left = Math.round((GAME_WIDTH - this.cols * CELL) / 2);
    this.busy = false;
    this.selected = null;
    this.press = null;
    this.ended = false;
    this.dialog = null;
    this.shownScore = 0;
    this.sprites = new Map(); // tile id → { box, image, mark }

    // HUD
    addHomeButton(this, () => this.askHome());
    this.muteButton = this.add.text(GAME_WIDTH - 14, 14, "", {
      fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: COLORS.text,
      backgroundColor: "#3a3226", padding: { x: 10, y: 6 },
    }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true })
      .onTap(() => { setSetting("sfx", !getSettings().sfx); this.updateMute(); });
    this.updateMute();
    this.add.text(GAME_WIDTH / 2, 58, "Seed Rush", {
      fontFamily: FONT, fontSize: "30px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 92, `${this.quick ? "⚡ Quick game · " : ""}Level ${this.levelNo}`, {
      fontFamily: FONT, fontSize: "15px", color: COLORS.inkSoft,
    }).setOrigin(0.5);
    this.scoreBar = this.add.graphics();
    this.scoreText = this.add.text(this.left, 150, "", {
      fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0, 0.5);
    this.movesText = this.add.text(this.left + this.cols * CELL, 150, "", {
      fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(1, 0.5);

    this.drawBoard();

    // Tiles live in a masked layer, so new ones slide in from the top edge of the board
    this.tileLayer = this.add.container(0, 0).setDepth(2);
    const maskShape = this.make.graphics({ add: false });
    maskShape.fillStyle(0xffffff);
    maskShape.fillRect(this.left, TOP, this.cols * CELL, this.rows * CELL);
    this.tileLayer.setMask(maskShape.createGeometryMask());
    this.selectRing = this.add.graphics().setDepth(3);
    this.fxLayer = this.add.container(0, 0).setDepth(5);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) this.addSprite(this.state.board[r][c], r, c);
    }

    // Help + level chips
    const below = TOP + this.rows * CELL + 22;
    this.add.text(GAME_WIDTH / 2, below, [
      "Swap neighbouring treats to line up 3 or more.",
      "4 in a line → Line Shredder · 5 or an L/T → Seed Bomb",
    ].join("\n"), {
      fontFamily: FONT, fontSize: "13px", color: COLORS.inkSoft, align: "center", lineSpacing: 5,
    }).setOrigin(0.5, 0);
    this.addLevelChips(below + 70);

    // Input: drag a treat onto a neighbour, or tap one then a neighbour
    this.add.zone(this.left + (this.cols * CELL) / 2, TOP + (this.rows * CELL) / 2, this.cols * CELL, this.rows * CELL)
      .setInteractive().on("pointerdown", (p) => this.onDown(p));
    this.input.on("pointermove", (p) => this.onMove(p));
    this.input.on("pointerup", () => this.onUp());
    this.input.on("pointerupoutside", () => this.onUp());

    this.updateHud();
  }

  // ---------- drawing ----------

  /** Wooden frame, a pine-shaving floor, and a soft checkerboard of cells. */
  drawBoard() {
    const w = this.cols * CELL;
    const h = this.rows * CELL;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.18);
    g.fillRoundedRect(this.left - 14, TOP - 12, w + 28, h + 28, 18);
    g.fillStyle(WOOD_DARK, 1);
    g.fillRoundedRect(this.left - 14, TOP - 14, w + 28, h + 28, 18);
    g.fillStyle(WOOD, 1);
    g.fillRoundedRect(this.left - 9, TOP - 9, w + 18, h + 18, 14);
    // wood grain on the frame
    g.lineStyle(1.5, WOOD_DARK, 0.35);
    for (let k = 0; k < 6; k++) {
      g.lineBetween(this.left - 6, TOP - 6 + k * 1.2, this.left + w + 6, TOP - 6 + k * 1.2 + (k % 2));
      g.lineBetween(this.left - 6, TOP + h + 3 + k, this.left + w + 6, TOP + h + 3 + k);
    }
    g.fillStyle(SHAVINGS, 1);
    g.fillRect(this.left, TOP, w, h);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        g.fillStyle((r + c) % 2 ? CELL_A : CELL_B, 0.9);
        g.fillRect(this.left + c * CELL + 1, TOP + r * CELL + 1, CELL - 2, CELL - 2);
      }
    }
    // pine shavings: little curls scattered over the floor
    const rnd = new Phaser.Math.RandomDataGenerator(["seed-rush-shavings"]);
    for (let k = 0; k < 70; k++) {
      const x = this.left + rnd.between(4, w - 4);
      const y = TOP + rnd.between(4, h - 4);
      g.lineStyle(1.4, rnd.pick([0xd8b77c, 0xf9ebc9, 0xc9a368]), 0.7);
      g.beginPath();
      g.arc(x, y, rnd.between(3, 7), rnd.realInRange(0, 3), rnd.realInRange(3.5, 6));
      g.strokePath();
    }
    g.lineStyle(2.5, WOOD_DARK, 1);
    g.strokeRect(this.left, TOP, w, h);
  }

  pos(r, c) {
    return { x: this.left + c * CELL + CELL / 2, y: TOP + r * CELL + CELL / 2 };
  }

  addSprite(tile, r, c) {
    const { x, y } = this.pos(r, c);
    const box = this.add.container(x, y);
    const image = this.add.image(0, 0, `seed-${tile.kind}`).setDisplaySize(CELL * 0.86, CELL * 0.86);
    box.add(image);
    const s = { box, image, mark: null };
    this.sprites.set(tile.id, s);
    this.tileLayer.add(box);
    if (tile.special) this.setMark(tile.id, tile.special, false);
    return s;
  }

  /** Lay the Line Shredder / Seed Bomb marking over a treat. */
  setMark(id, special, animate = true) {
    const s = this.sprites.get(id);
    if (!s) return;
    s.mark?.destroy();
    s.mark = this.add.image(0, 0, `seed-${special}`).setDisplaySize(CELL * 0.96, CELL * 0.96);
    s.box.add(s.mark);
    if (animate) {
      s.box.setScale(1.5);
      this.tweens.add({ targets: s.box, scale: 1, duration: 260, ease: "Back.easeOut" });
    }
  }

  updateHud() {
    const { target, movesLeft } = this.state;
    const p = Math.min(1, this.shownScore / target);
    const x = this.left;
    const w = this.cols * CELL;
    this.scoreBar.clear();
    this.scoreBar.fillStyle(0xffffff, 0.6);
    this.scoreBar.fillRoundedRect(x, 118, w, 12, 6);
    this.scoreBar.fillStyle(p >= 1 ? 0x2e7d32 : 0xd99a2b, 1);
    this.scoreBar.fillRoundedRect(x, 118, Math.max(12, w * p), 12, 6);
    this.scoreBar.lineStyle(1.5, 0x000000, 0.6);
    this.scoreBar.strokeRoundedRect(x, 118, w, 12, 6);
    this.scoreText.setText(`Score ${this.shownScore.toLocaleString()} / ${target.toLocaleString()}`);
    this.movesText.setText(`Moves ${movesLeft}`).setColor(movesLeft <= 5 ? "#c0392b" : COLORS.ink);
  }

  updateMute() {
    this.muteButton.setText(getSettings().sfx ? "🔊 Sound" : "🔇 Muted");
  }

  /** Level 1 · 2 · 3 chips under the board. */
  addLevelChips(y) {
    this.add.text(GAME_WIDTH / 2 - 112, y, "Level", {
      fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0, 0.5);
    LEVELS.forEach((lv, k) => {
      const x = GAME_WIDTH / 2 - 30 + k * 56;
      const on = lv.level === this.levelNo;
      this.add.text(x, y, String(lv.level), {
        fontFamily: FONT, fontSize: "15px", fontStyle: "bold",
        color: on ? "#1d1a14" : COLORS.text, backgroundColor: on ? "#f2d16b" : "#3a3226",
        padding: { x: 16, y: 8 },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true })
        .onTap(() => lv.level !== this.levelNo && this.askRestart(lv.level));
    });
  }

  // ---------- input ----------

  cellAt(p) {
    const c = Math.floor((p.x - this.left) / CELL);
    const r = Math.floor((p.y - TOP) / CELL);
    return r >= 0 && r < this.rows && c >= 0 && c < this.cols ? { r, c } : null;
  }

  onDown(p) {
    if (this.busy || this.ended || this.dialog) return;
    const cell = this.cellAt(p);
    if (cell) this.press = { ...cell, x: p.x, y: p.y };
  }

  /** Dragging far enough toward a neighbour swaps with it. */
  onMove(p) {
    const press = this.press;
    if (!press) return;
    const dx = p.x - press.x;
    const dy = p.y - press.y;
    if (Math.hypot(dx, dy) < DRAG_START) return;
    this.press = null;
    const to = Math.abs(dx) > Math.abs(dy)
      ? { r: press.r, c: press.c + Math.sign(dx) }
      : { r: press.r + Math.sign(dy), c: press.c };
    if (to.r < 0 || to.r >= this.rows || to.c < 0 || to.c >= this.cols) return;
    this.clearSelection();
    this.trySwap(press, to);
  }

  /** A tap: select a treat, or swap with the selected one if it's a neighbour. */
  onUp() {
    const press = this.press;
    this.press = null;
    if (!press || this.busy) return;
    const sel = this.selected;
    if (sel && Math.abs(sel.r - press.r) + Math.abs(sel.c - press.c) === 1) {
      this.clearSelection();
      this.trySwap(sel, press);
    } else if (sel && sel.r === press.r && sel.c === press.c) {
      this.clearSelection();
    } else {
      this.select(press);
    }
  }

  select(cell) {
    this.selected = { r: cell.r, c: cell.c };
    const { x, y } = this.pos(cell.r, cell.c);
    this.selectRing.clear();
    this.selectRing.lineStyle(4, 0xffffff, 1);
    this.selectRing.strokeRoundedRect(x - CELL / 2 + 2, y - CELL / 2 + 2, CELL - 4, CELL - 4, 8);
    this.selectRing.lineStyle(2, 0x6e4524, 1);
    this.selectRing.strokeRoundedRect(x - CELL / 2 + 4, y - CELL / 2 + 4, CELL - 8, CELL - 8, 6);
  }

  clearSelection() {
    this.selected = null;
    this.selectRing.clear();
  }

  // ---------- moves ----------

  async trySwap(a, b) {
    if (this.busy || this.ended) return;
    this.busy = true;
    const idA = this.state.board[a.r][a.c].id;
    const idB = this.state.board[b.r][b.c].id;
    const sA = this.sprites.get(idA);
    const sB = this.sprites.get(idB);
    const pa = this.pos(a.r, a.c);
    const pb = this.pos(b.r, b.c);
    tick();

    const result = makeMove(this.state, a, b);
    await this.tweenTo([[sA.box, pb], [sB.box, pa]], SWAP_MS, "Quad.easeInOut");

    if (!result.valid) {
      // No match: bounce back, and a little angry Heather in the corner (game keeps going)
      feedbackWrong(this, { subtle: true });
      await this.tweenTo([[sA.box, pa], [sB.box, pb]], SWAP_MS + 60, "Back.easeOut");
      this.busy = false;
      return;
    }

    this.updateHud(); // moves left
    for (const step of result.steps) await this.playStep(step);
    if (result.shuffled) await this.playShuffle();
    this.shownScore = this.state.score;
    this.updateHud();
    this.busy = false;

    if (this.state.status === "won") this.win();
    else if (this.state.status === "lost") this.lose();
  }

  /** Tween several objects to positions at once; resolves when all are done. */
  tweenTo(pairs, duration, ease) {
    return new Promise((resolve) => {
      if (!pairs.length) return resolve();
      let left = pairs.length;
      for (const [obj, p] of pairs) {
        this.tweens.add({
          targets: obj, x: p.x, y: p.y, duration, ease,
          onComplete: () => { if (--left === 0) resolve(); },
        });
      }
    });
  }

  wait(ms) {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  /** One cascade round: specials go off, treats pop, new specials appear, then tiles fall and refill. */
  async playStep(step) {
    // Specials going off
    for (const a of step.activations) {
      this.blastEffect(a);
      if (a.special === "bomb") boom();
      else zap();
    }
    // Pop!
    pop();
    chirp(step.round);
    let sx = 0;
    let sy = 0;
    for (const { r, c, tile } of step.cleared) {
      const s = this.sprites.get(tile.id);
      const { x, y } = this.pos(r, c);
      sx += x;
      sy += y;
      this.burst(x, y, tile.kind);
      if (!s) continue;
      this.sprites.delete(tile.id);
      this.tweens.add({
        targets: s.box, scale: 1.25, duration: 70, yoyo: false,
        onComplete: () => this.tweens.add({
          targets: s.box, scale: 0, alpha: 0, duration: 120, ease: "Quad.easeIn",
          onComplete: () => s.box.destroy(),
        }),
      });
    }
    for (const cr of step.created) this.setMark(cr.id, cr.special);

    // Points popup
    this.shownScore += step.points;
    this.updateHud();
    const n = Math.max(1, step.cleared.length);
    this.floatText(sx / n, sy / n, `+${step.points}${step.round > 1 ? `\nCascade ×${step.round}` : ""}`);

    await this.wait(210);

    // Fall + refill
    const pairs = [];
    let longest = 0;
    for (const f of step.falls) {
      const s = this.sprites.get(f.id);
      if (!s) continue;
      pairs.push([s.box, this.pos(f.toR, f.c)]);
      longest = Math.max(longest, f.toR - f.fromR);
    }
    for (const sp of step.spawned) {
      const s = this.addSprite(sp.tile, sp.fromR, sp.c);
      pairs.push([s.box, this.pos(sp.r, sp.c)]);
      longest = Math.max(longest, sp.r - sp.fromR);
    }
    await this.tweenTo(pairs, 200 + longest * 55, "Bounce.easeOut");
  }

  /** Line streak or ring for a special going off. */
  blastEffect(a) {
    const { x, y } = this.pos(a.r, a.c);
    const g = this.add.graphics().setDepth(6);
    const w = this.cols * CELL;
    const h = this.rows * CELL;
    if (a.special === "row" || a.special === "col") {
      g.fillStyle(0xffffff, 0.9);
      if (a.special === "row") g.fillRect(this.left, y - 6, w, 12);
      else g.fillRect(x - 6, TOP, 12, h);
      this.tweens.add({ targets: g, alpha: 0, duration: 380, ease: "Quad.easeIn", onComplete: () => g.destroy() });
    } else {
      g.lineStyle(6, 0xffb340, 1);
      g.strokeCircle(0, 0, CELL * 0.6);
      g.setPosition(x, y);
      this.tweens.add({ targets: g, scale: 2.8, alpha: 0, duration: 420, ease: "Quad.easeOut", onComplete: () => g.destroy() });
    }
  }

  /** Seed-hull bits flying off a popped treat. */
  burst(x, y, kind) {
    const [a, b] = HULLS[kind];
    for (let i = 0; i < 6; i++) {
      const bit = this.add.ellipse(x, y, 7, 4, i % 2 ? a : b).setDepth(6).setAngle(Math.random() * 180);
      const ang = Math.random() * Math.PI * 2;
      const dist = 14 + Math.random() * 20;
      this.tweens.add({
        targets: bit,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist + 14,
        angle: bit.angle + 180,
        alpha: 0,
        duration: 420 + Math.random() * 160,
        ease: "Quad.easeOut",
        onComplete: () => bit.destroy(),
      });
    }
  }

  floatText(x, y, text) {
    const t = this.add.text(x, y, text, {
      fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: "#ffffff",
      stroke: "#6e4524", strokeThickness: 5, align: "center",
    }).setOrigin(0.5).setDepth(7);
    this.tweens.add({ targets: t, y: y - 44, alpha: 0, duration: 900, ease: "Quad.easeOut", onComplete: () => t.destroy() });
  }

  /** No moves left on the board: shuffle the treats (shown by rebuilding the sprites). */
  async playShuffle() {
    this.floatText(GAME_WIDTH / 2, TOP + (this.rows * CELL) / 2, "No moves — shuffling!");
    for (const s of this.sprites.values()) this.tweens.add({ targets: s.box, scale: 0, duration: 180 });
    await this.wait(200);
    for (const s of this.sprites.values()) s.box.destroy();
    this.sprites.clear();
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const s = this.addSprite(this.state.board[r][c], r, c);
        s.box.setScale(0);
        this.tweens.add({ targets: s.box, scale: 1, duration: 220, ease: "Back.easeOut", delay: (r + c) * 12 });
      }
    }
    await this.wait(420);
  }

  // ---------- end of a level ----------

  win() {
    if (this.ended) return;
    this.ended = true;
    feedbackCorrect(this);
    const next = LEVELS.find((l) => l.level === this.levelNo + 1);
    this.time.delayedCall(500, () => {
      showDialog(this, {
        title: "Level Complete!",
        message: `${this.state.score.toLocaleString()} points with ${this.state.movesLeft} moves to spare.`,
        primary: this.quick
          ? { label: "Next level ⚡", onPress: () => startQuickGame(this, this.quick) }
          : next
            ? { label: "Next Level", onPress: () => { setSetting("seedRushLevel", next.level); this.scene.restart({ level: next.level }); } }
            : { label: "Play Again", onPress: () => this.scene.restart({ level: this.levelNo }) },
        secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
        depth: 20,
      });
    });
  }

  lose() {
    if (this.ended) return;
    this.ended = true;
    // Out of moves: hateful Heather, then Try again / Return to home
    this.time.delayedCall(600, () => playJumpscare(this, {
      onRetry: () => this.scene.restart({ level: this.levelNo, quick: this.quick }),
    }));
  }

  askRestart(level) {
    const go = () => {
      setSetting("seedRushLevel", level);
      this.scene.restart({ level });
    };
    const started = this.state.movesLeft < LEVELS.find((l) => l.level === this.levelNo).moves;
    if (!started || this.ended) return go();
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Switch level? This game's progress will be lost.",
      () => { this.dialog = null; }, go);
  }

  askHome() {
    const started = this.state.movesLeft < LEVELS.find((l) => l.level === this.levelNo).moves;
    if (!started || this.ended) return this.scene.start("HomeScene");
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Your progress in this game will be lost.",
      () => { this.dialog = null; },
      () => this.scene.start("HomeScene"));
  }
}
