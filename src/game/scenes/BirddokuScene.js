// Birddoku — bird region puzzle. Place one bird in every row, every column and
// every coloured region; birds can't touch, not even diagonally.
//
// Controls (same as Preening):
//   single tap  — X a square out (tap again to undo)
//   double tap  — place a bird. Wrong square = lose a heart, angry Heather,
//                 permanent bold X. 3 hearts; losing all of them = hateful Heather.

import Phaser from "phaser";
import { GAME_WIDTH } from "../config.js";
import {
  MARK_AUTO, MARK_BIRD, MARK_WRONG, MARK_X, PALETTE, START_HEARTS,
  newBirddokuGame, placeBird, swipeMark, toggleX,
} from "../logic/Birddoku.js";
import { FONT, addHomeButton, confirmLeave, formatTime, showDialog } from "../ui/Common.js";
import { Hearts, feedbackCorrect, feedbackWrong } from "../ui/Feedback.js";
import { playJumpscare } from "../ui/Jumpscare.js";
import { getSettings } from "../ui/Settings.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { addPastelBackdrop } from "../ui/Backdrop.js";
import { earnPoints, payoutText } from "../ui/Points.js";
import { fitPiece, pieceKey } from "../ui/Pieces.js";
import { SKIN_FRAME, boardSkin, regionColour, textureSquare } from "../ui/BoardSkins.js";

const BOARD = 336; // board width in px (cells are BOARD / size, rounded down)
const TOP = 196;
const DOUBLE_TAP_MS = 280;

// Light, cozy theme for this screen
const T = {
  ink: "#3d3529",
  inkSoft: "#5e5444",
  frame: 0xffffff,
  shadow: 0x000000,
  thinLine: 0x5b5348,
  regionLine: 0x4a4238,
  x: 0x5b5348,
  wrong: 0xc0392b,
  pill: 0xffffff,
  pillActive: 0x3d3529,
};

export default class BirddokuScene extends Phaser.Scene {
  constructor() {
    super("BirddokuScene");
  }

  init(data) {
    // Board size: from Quick game, otherwise the one chosen in Settings (6×6 – 10×10; an old bigger pick plays as 10×10)
    this.size = Math.max(6, Math.min(10, data?.size ?? getSettings().birddokuSize));
    this.quick = data?.quick ?? null;
    this.game_ = null;
  }

  create() {
    addPastelBackdrop(this);
    // Big boards take a moment to generate — show a message first, build on the next frame
    const wait = this.add.text(GAME_WIDTH / 2, 400, "Making your puzzle…", {
      fontFamily: FONT, fontSize: "18px", color: T.inkSoft,
    }).setOrigin(0.5);
    this.time.delayedCall(30, () => {
      wait.destroy();
      this.build();
    });
  }

  build() {
    this.game_ = newBirddokuGame(this.size); // 9 in 10 puzzles: one single-square colour (a starting point)
    this.cell = Math.floor(BOARD / this.size);
    this.grid = this.cell * this.size;
    this.left = Math.round((GAME_WIDTH - this.grid) / 2) + 6; // nudge right to leave room for row dots
    this.elapsed = 0;
    this.started = false;
    this.dialog = null;
    this.pendingTap = null;
    this.birdImages = new Map();

    addHomeButton(this, () => this.askHome());
    this.add.text(GAME_WIDTH / 2, 58, "Birddoku", {
      fontFamily: FONT, fontSize: "30px", fontStyle: "bold", color: T.ink,
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, 94, `${this.quick ? "⚡ Quick shuffle · " : ""}${this.size}×${this.size}`, {
      fontFamily: FONT, fontSize: "14px", color: T.inkSoft,
    }).setOrigin(0.5);

    // Hearts + progress
    this.hearts = new Hearts(this, GAME_WIDTH / 2 - 78, 140, START_HEARTS);
    this.progressBg = this.add.graphics();
    this.progressText = this.add.text(GAME_WIDTH / 2 + 84, 140, "", {
      fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: T.ink,
    }).setOrigin(0.5);

    this.drawBoard();
    this.marksLayer = this.add.graphics();
    this.indicators = this.add.graphics();

    // Board input: tap (X), double tap (bird), or swipe across squares to X them out
    this.press = null;
    this.add.zone(this.left + this.grid / 2, TOP + this.grid / 2, this.grid, this.grid).setInteractive()
      .on("pointerdown", (p) => this.onBoardDown(p));
    this.input.on("pointermove", (p) => this.onBoardMove(p));
    this.input.on("pointerup", () => this.onBoardUp());
    this.input.on("pointerupoutside", () => this.onBoardUp());

    const below = TOP + this.grid + 26;
    this.add.text(GAME_WIDTH / 2, below, [
      "One bird in every row, column and color.",
      "Birds can't touch — not even diagonally.",
      "Double-tap to place a bird · tap or swipe to X squares out",
    ].join("\n"), {
      fontFamily: FONT, fontSize: "13px", color: T.inkSoft, align: "center", lineSpacing: 5,
    }).setOrigin(0.5, 0);

    this.addPill(GAME_WIDTH / 2, below + 92, 150, 40, "New puzzle", () => this.askRestart());

    this.redraw();
  }

  // ---------- layout pieces ----------

  /** Rounded pill button. */
  addPill(x, y, w, h, label, onPress, active = false) {
    const g = this.add.graphics();
    g.fillStyle(T.shadow, 0.08);
    g.fillRoundedRect(x - w / 2, y - h / 2 + 2, w, h, h / 2);
    g.fillStyle(active ? T.pillActive : T.pill, 1);
    g.fillRoundedRect(x - w / 2, y - h / 2, w, h, h / 2);
    this.add.text(x, y, label, {
      fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: active ? "#ffffff" : T.ink, align: "center",
    }).setOrigin(0.5);
    this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true }).onTap(onPress);
  }

  drawBoard() {
    const { size, regionOf, colors } = this.game_.puzzle;
    const { cell, grid, left } = this;
    const g = this.add.graphics();

    // Rounded white frame with a soft shadow
    g.fillStyle(T.shadow, 0.1);
    g.fillRoundedRect(left - 10, TOP - 8, grid + 20, grid + 20, 18);
    const skin = boardSkin("birddoku"); // 🎵/🏰 the DLC maps re-dye the board
    g.fillStyle(SKIN_FRAME[skin] ?? T.frame, 1);
    g.fillRoundedRect(left - 10, TOP - 10, grid + 20, grid + 20, 18);

    // Region colours
    for (let i = 0; i < size * size; i++) {
      const c = colors[regionOf[i]];
      const x = left + (i % size) * cell, y = TOP + Math.floor(i / size) * cell;
      g.fillStyle(regionColour(skin, c, PALETTE[c].color), 1);
      g.fillRect(x, y, cell, cell);
      textureSquare(g, skin, x, y, cell, cell, i);
    }

    // Thin cell lines
    g.lineStyle(1, T.thinLine, 0.18);
    for (let k = 1; k < size; k++) {
      g.lineBetween(left + k * cell, TOP, left + k * cell, TOP + grid);
      g.lineBetween(left, TOP + k * cell, left + grid, TOP + k * cell);
    }

    // Crisp region borders
    g.lineStyle(2.5, T.regionLine, 0.85);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const i = r * size + c;
        const x = left + c * cell;
        const y = TOP + r * cell;
        if (c < size - 1 && regionOf[i] !== regionOf[i + 1]) g.lineBetween(x + cell, y, x + cell, y + cell);
        if (r < size - 1 && regionOf[i] !== regionOf[i + size]) g.lineBetween(x, y + cell, x + cell, y + cell);
      }
    }
    g.lineStyle(3, T.regionLine, 1);
    g.strokeRect(left, TOP, grid, grid);
  }

  cx(i) {
    return this.left + (i % this.size) * this.cell + this.cell / 2;
  }

  cy(i) {
    return TOP + Math.floor(i / this.size) * this.cell + this.cell / 2;
  }

  // ---------- input ----------

  /** The board square under a pointer, or -1. */
  cellAt(p) {
    const c = Math.floor((p.x - this.left) / this.cell);
    const r = Math.floor((p.y - TOP) / this.cell);
    return c >= 0 && c < this.size && r >= 0 && r < this.size ? r * this.size + c : -1;
  }

  /** Finger down on the board: could become a tap or a swipe. */
  onBoardDown(p) {
    if (this.game_.status !== "playing" || this.dialog) return;
    const i = this.cellAt(p);
    if (i < 0) return;
    // Starting on one of your own X's erases; otherwise the swipe X's squares out
    this.press = { start: i, last: i, swiping: false, erase: this.game_.marks[i] === MARK_X };
  }

  /** Dragging across squares: X them out (or erase X's), never permanent. */
  onBoardMove(p) {
    const press = this.press;
    if (!press) return;
    const i = this.cellAt(p);
    if (i < 0 || i === press.last) return;
    if (!press.swiping) {
      press.swiping = true;
      this.started = true;
      // A tap still waiting to see if it's a double tap counts as a single tap now
      if (this.pendingTap) {
        const earlier = this.pendingTap;
        earlier.timer.remove(false);
        this.pendingTap = null;
        if (earlier.i !== press.start) this.doX(earlier.i);
      }
      swipeMark(this.game_, press.start, press.erase);
    }
    swipeMark(this.game_, i, press.erase);
    press.last = i;
    this.redraw();
  }

  /** Finger up: if it never moved to another square, it was a tap. */
  onBoardUp() {
    const press = this.press;
    this.press = null;
    if (press && !press.swiping) this.onCellTap(press.start);
  }


  onCellTap(i) {
    if (this.game_.status !== "playing" || this.dialog) return;
    this.started = true;
    if (this.pendingTap && this.pendingTap.i === i) {
      this.pendingTap.timer.remove(false);
      this.pendingTap = null;
      return this.tryBird(i);
    }
    if (this.pendingTap) {
      const earlier = this.pendingTap;
      earlier.timer.remove(false);
      this.pendingTap = null;
      this.doX(earlier.i);
    }
    this.pendingTap = {
      i,
      timer: this.time.delayedCall(DOUBLE_TAP_MS, () => {
        this.pendingTap = null;
        this.doX(i);
      }),
    };
  }

  doX(i) {
    if (toggleX(this.game_, i)) this.redraw();
  }

  tryBird(i) {
    const result = placeBird(this.game_, i);
    if (!result) return;

    if (result === "correct") {
      const bird = fitPiece(this.add.image(this.cx(i), this.cy(i), pieceKey(this, "birddoku", "heather", i)), this.cell * 0.84, this.cell * 0.84);
      const s = bird.scale;
      bird.setScale(s * 1.4);
      this.tweens.add({ targets: bird, scale: s, duration: 200, ease: "Back.easeOut" });
      this.birdImages.set(i, bird);
      feedbackCorrect(this);
    } else {
      feedbackWrong(this, { y: TOP + this.grid / 2 });
      this.hearts.set(this.game_.hearts);
    }
    this.redraw();

    if (this.game_.status === "won") this.win();
    if (this.game_.status === "lost") this.lose();
  }

  // ---------- drawing ----------

  redraw() {
    const { marks, puzzle } = this.game_;
    const { size } = puzzle;
    const g = this.marksLayer;
    g.clear();

    for (let i = 0; i < marks.length; i++) {
      if (marks[i] !== MARK_X && marks[i] !== MARK_WRONG && marks[i] !== MARK_AUTO) continue;
      const wrong = marks[i] === MARK_WRONG;
      const auto = marks[i] === MARK_AUTO; // crossed off by the rules: lighter and thinner than your own X's
      const r = this.cell * (wrong ? 0.28 : auto ? 0.16 : 0.19);
      g.lineStyle(wrong ? Math.max(4, this.cell * 0.1) : auto ? Math.max(2, this.cell * 0.045) : Math.max(2.5, this.cell * 0.06), wrong ? T.wrong : T.x, wrong ? 1 : auto ? 0.6 : 0.9);
      g.lineBetween(this.cx(i) - r, this.cy(i) - r, this.cx(i) + r, this.cy(i) + r);
      g.lineBetween(this.cx(i) - r, this.cy(i) + r, this.cx(i) + r, this.cy(i) - r);
    }

    // Subtle row/column dots: filled once that line has its bird
    const ind = this.indicators;
    ind.clear();
    const rowDone = Array(size).fill(false);
    const colDone = Array(size).fill(false);
    marks.forEach((m, i) => {
      if (m === MARK_BIRD) {
        rowDone[Math.floor(i / size)] = true;
        colDone[i % size] = true;
      }
    });
    for (let k = 0; k < size; k++) {
      const ry = TOP + k * this.cell + this.cell / 2;
      const cxk = this.left + k * this.cell + this.cell / 2;
      for (const [x, y, done] of [[this.left - 20, ry, rowDone[k]], [cxk, TOP - 20, colDone[k]]]) {
        if (done) {
          ind.fillStyle(T.regionLine, 0.75);
          ind.fillCircle(x, y, 4);
        } else {
          ind.lineStyle(1.5, T.regionLine, 0.3);
          ind.strokeCircle(x, y, 4);
        }
      }
    }

    this.updateProgress();
  }

  updateProgress() {
    const placed = this.game_.marks.filter((m) => m === MARK_BIRD).length;
    const label = `${placed} / ${this.size} birds  ·  ${formatTime(this.elapsed)}`;
    this.progressText.setText(label);
    const w = this.progressText.width + 28;
    const x = this.progressText.x;
    const y = this.progressText.y;
    this.progressBg.clear();
    this.progressBg.fillStyle(T.pill, 1);
    this.progressBg.fillRoundedRect(x - w / 2, y - 17, w, 34, 17);
  }

  update(_t, delta) {
    if (!this.game_) return; // still generating
    if (this.started && this.game_.status === "playing" && !this.dialog) {
      this.elapsed += delta;
      this.updateProgress();
    }
  }

  // ---------- end of game ----------

  win() {
    earnPoints(this, { won: true, tier: 1 + (this.size - 6) * 0.75 /* 6×6 → 1 … 10×10 → 4 */, mistakes: START_HEARTS - this.game_.hearts });
    this.time.delayedCall(500, () => {
      showDialog(this, {
        payout: payoutText(this),
        title: "Every bird has a perch!",
        message: `Solved in ${formatTime(this.elapsed)} with ${this.game_.hearts} ♥ left.`,
        primary: { label: this.quick ? "Next level ⚡" : "New puzzle", onPress: () => this.next() },
        secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
        depth: 20,
      });
    });
  }

  lose() {
    const { size, solution } = this.game_.puzzle;
    solution.forEach((c, r) => {
      const i = r * size + c;
      if (!this.birdImages.has(i)) {
        fitPiece(this.add.image(this.cx(i), this.cy(i), pieceKey(this, "birddoku", "heather", i)), this.cell * 0.84, this.cell * 0.84).setAlpha(0.45);
      }
    });
    // Hateful Heather, then "Try again" (same size) or "Return to home"
    this.time.delayedCall(900, () => playJumpscare(this, {
      onRetry: () => this.scene.restart({ size: this.size, quick: this.quick }),
    }));
  }

  /** Next puzzle (a new one, or the next Quick-game level); asks first if this one is in progress. */
  askRestart() {
    if (this.game_.status !== "playing" || !this.started) return this.newPuzzle();
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Start a new puzzle? This one's progress will be lost.",
      () => { this.dialog = null; }, () => this.newPuzzle());
  }

  /** Fresh puzzle of the same game: never hops to another game mid-play. */
  newPuzzle() {
    this.scene.restart({ size: this.size, quick: this.quick });
  }

  next() {
    if (this.quick) startQuickGame(this, this.quick);
    else this.scene.restart({ size: this.size });
  }

  askHome() {
    if (this.game_.status !== "playing" || !this.started) return this.scene.start("HomeScene");
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Your progress on this puzzle will be lost.",
      () => { this.dialog = null; },
      () => this.scene.start("HomeScene"));
  }
}
