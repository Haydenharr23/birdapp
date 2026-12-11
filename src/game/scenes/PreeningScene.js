// Preening: put one bird next to each cage. Row/column numbers say how many
// birds go in each line. Birds can't touch, not even diagonally.
//
// Controls:
//   single tap  — X a square out (tap again to undo)
//   double tap  — place a bird. A wrong square costs a heart, shakes the
//                 screen, flashes an angry (red-tinted) Heather, and gets a
//                 permanent bold X. 3 hearts per puzzle.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import {
  MARK_AUTO, MARK_BIRD, MARK_WRONG, MARK_X, START_HEARTS,
  createPreeningGame, generatePuzzle, lineCells, placeBird, swipeMark, toggleX,
} from "../logic/Preening.js";
import { FONT, addHomeButton, confirmLeave, formatTime, showDialog } from "../ui/Common.js";
import { Hearts, feedbackCorrect, feedbackWrong } from "../ui/Feedback.js";
import { playJumpscare } from "../ui/Jumpscare.js";
import { getSettings } from "../ui/Settings.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { SHADES, addPastelBackdrop, currentBackdropColor, tone } from "../ui/Backdrop.js";
import { boardSkin, paintSquare } from "../ui/BoardSkins.js";
import { earnPoints, payoutText } from "../ui/Points.js";
import { fitPiece, pieceKey } from "../ui/Pieces.js";

const CLUE = 30; // width of the row-number column / height of the column-number row
const TOP = 196;
const DOUBLE_TAP_MS = 280; // second tap within this time = double tap

const C = {
  // Board squares are a darker shade of the background (like the home screen
  // cards), separated by black lines — see drawGround()
  line: 0x000000,
  x: 0xf1ece2, // light X so it shows on the darker squares
  wrong: 0xff5a5a,
  clue: COLORS.ink,
  clueDone: "#2e7d32", // dark green — readable on every pastel
};

export default class PreeningScene extends Phaser.Scene {
  constructor() {
    super("PreeningScene");
  }

  init(data) {
    // Board size: from Quick game, otherwise the one chosen in Settings (7×7 – 12×12)
    this.size = data?.size ?? getSettings().preeningSize;
    this.quick = data?.quick ?? null;
    this.cell = Math.min(48, Math.floor((GAME_WIDTH - 24 - CLUE) / this.size));
    this.grid = this.cell * this.size;
    this.left = (GAME_WIDTH - (this.grid + CLUE)) / 2 + CLUE;
    this.art = this.cell - 4; // bird / cage image size inside a square
  }

  create() {
    addPastelBackdrop(this);
    this.game_ = createPreeningGame(generatePuzzle({ size: this.size }));
    this.elapsed = 0;
    this.started = false;
    this.dialog = null;
    this.pendingTap = null; // { i, timer } while waiting to see if a tap becomes a double tap
    this.birdImages = new Map(); // square → bird image

    addHomeButton(this, () => this.askHome());
    this.add.text(GAME_WIDTH / 2, 56, "PREENING", {
      fontFamily: FONT, fontSize: "30px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, 86, `${this.quick ? "⚡ Quick shuffle · " : ""}${this.size}×${this.size}`, {
      fontFamily: FONT, fontSize: "13px", color: COLORS.inkSoft,
    }).setOrigin(0.5);
    this.hearts = new Hearts(this, GAME_WIDTH / 2, 116, START_HEARTS);

    this.statusText = this.add.text(GAME_WIDTH / 2, 150, "", {
      fontFamily: FONT, fontSize: "16px", color: COLORS.inkSoft,
    }).setOrigin(0.5);

    // Board
    const { cages, rowCounts, colCounts } = this.game_.puzzle;
    this.add.rectangle(this.left + this.grid / 2, TOP + this.grid / 2, this.grid + 6, this.grid + 6, C.line);
    this.ground = this.add.graphics();
    this.lastBackdrop = null;
    this.drawGround(currentBackdropColor());
    for (let i = 0; i < this.size * this.size; i++) {
      if (cages[i]) this.add.image(this.cx(i), this.cy(i), "cage").setDisplaySize(this.art, this.art);
    }
    this.xLayer = this.add.graphics();

    // Clue numbers
    this.rowClues = rowCounts.map((n, r) =>
      this.add.text(this.left - CLUE / 2 - 2, TOP + r * this.cell + this.cell / 2, String(n), {
        fontFamily: FONT, fontSize: `${Math.max(13, Math.min(20, Math.round(this.cell * 0.45)))}px`, fontStyle: "bold", color: C.clue,
      }).setOrigin(0.5)
    );
    this.colClues = colCounts.map((n, c) =>
      this.add.text(this.left + c * this.cell + this.cell / 2, TOP - CLUE / 2 - 2, String(n), {
        fontFamily: FONT, fontSize: `${Math.max(13, Math.min(20, Math.round(this.cell * 0.45)))}px`, fontStyle: "bold", color: C.clue,
      }).setOrigin(0.5)
    );

    // Board input: tap (X), double tap (bird), or swipe across squares to X them out
    this.press = null;
    this.add.zone(this.left + this.grid / 2, TOP + this.grid / 2, this.grid, this.grid).setInteractive()
      .on("pointerdown", (p) => this.onBoardDown(p));
    this.input.on("pointermove", (p) => this.onBoardMove(p));
    this.input.on("pointerup", () => this.onBoardUp());
    this.input.on("pointerupoutside", () => this.onBoardUp());

    this.add.text(GAME_WIDTH / 2, TOP + this.grid + 24, [
      "Double-tap to place a bird. Tap or swipe to X squares out.",
      "One bird next to each cage — up, down, left or right.",
      "Numbers show how many birds are in each row and column.",
      "Birds can't touch, not even diagonally.",
      "A wrong bird costs a heart.",
    ].join("\n"), {
      fontFamily: FONT, fontSize: "13px", color: COLORS.inkSoft, align: "center", lineSpacing: 5,
    }).setOrigin(0.5, 0);

    this.add.text(GAME_WIDTH / 2, TOP + this.grid + 160, "New puzzle", {
      fontFamily: FONT, fontSize: "16px", color: COLORS.text,
      backgroundColor: "#3a3226", padding: { x: 18, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => this.askNew());

    this.redraw();
  }

  /** Board squares in a darker shade of the background colour showing now. */
  drawGround(bg) {
    this.lastBackdrop = bg;
    const g = this.ground;
    g.clear();
    const skin = boardSkin("preening"); // 🎵 stage boards / 🏰 flagstones on the DLC maps
    this.xColor = skin ? 0x2a1e14 : C.x; // (those boards are light: dark ink X's)
    g.fillStyle(tone(bg, SHADES.card), 1);
    for (let i = 0; i < this.size * this.size; i++) {
      const x = this.left + (i % this.size) * this.cell + 1, y = TOP + Math.floor(i / this.size) * this.cell + 1;
      if (skin) paintSquare(g, skin, x, y, this.cell - 2, this.cell - 2, i + Math.floor(i / this.size));
      else g.fillRect(x, y, this.cell - 2, this.cell - 2);
    }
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


  /** Tell single taps from double taps on the same square. */
  onCellTap(i) {
    if (this.game_.status !== "playing" || this.dialog) return;
    this.started = true;

    if (this.pendingTap && this.pendingTap.i === i) {
      // Second tap on the same square → double tap
      this.pendingTap.timer.remove(false);
      this.pendingTap = null;
      return this.tryBird(i);
    }
    if (this.pendingTap) {
      // Tapped a different square: the earlier tap was a single tap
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
      const bird = fitPiece(this.add.image(this.cx(i), this.cy(i), pieceKey(this, "preening", "heather", i)), this.art, this.art);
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
    const g = this.xLayer;
    g.clear();

    for (let i = 0; i < marks.length; i++) {
      if (marks[i] !== MARK_X && marks[i] !== MARK_WRONG && marks[i] !== MARK_AUTO) continue;
      const wrong = marks[i] === MARK_WRONG;
      const auto = marks[i] === MARK_AUTO; // crossed off by the rules: lighter and thinner than your own X's
      const r = this.cell * (wrong ? 0.3 : auto ? 0.17 : 0.2);
      g.lineStyle(wrong ? Math.max(3.5, this.cell * 0.13) : auto ? Math.max(2, this.cell * 0.05) : Math.max(2.5, this.cell * 0.065), wrong ? C.wrong : this.xColor ?? C.x, wrong ? 1 : auto ? 0.7 : 1);
      g.lineBetween(this.cx(i) - r, this.cy(i) - r, this.cx(i) + r, this.cy(i) + r);
      g.lineBetween(this.cx(i) - r, this.cy(i) + r, this.cx(i) + r, this.cy(i) - r);
    }

    // Clue turns green once its line has all its birds
    const birds = marks.map((m) => m === MARK_BIRD);
    for (let k = 0; k < this.size; k++) {
      const inRow = lineCells(this.size, k, true).filter((i) => birds[i]).length;
      const inCol = lineCells(this.size, k, false).filter((i) => birds[i]).length;
      this.rowClues[k].setColor(inRow === puzzle.rowCounts[k] ? C.clueDone : C.clue);
      this.colClues[k].setColor(inCol === puzzle.colCounts[k] ? C.clueDone : C.clue);
    }
    this.updateStatus();
  }

  updateStatus() {
    const placed = this.game_.marks.filter((m) => m === MARK_BIRD).length;
    const needed = this.game_.puzzle.cages.filter(Boolean).length;
    this.statusText.setText(`Birds ${placed}/${needed}  ·  ${formatTime(this.elapsed)}`);
  }

  update(_t, delta) {
    // Follow the background as it rotates
    const bg = currentBackdropColor();
    if (bg !== this.lastBackdrop) this.drawGround(bg);

    if (this.started && this.game_.status === "playing" && !this.dialog) {
      this.elapsed += delta;
      this.updateStatus();
    }
  }

  // ---------- end of game ----------

  win() {
    earnPoints(this, { won: true, tier: 1 + (this.size - 7) * 0.6, mistakes: START_HEARTS - this.game_.hearts });
    this.time.delayedCall(500, () => {
      showDialog(this, {
        payout: payoutText(this),
        title: "Every bird is paired!",
        message: `Solved in ${formatTime(this.elapsed)} with ${this.game_.hearts} ♥ left.`,
        primary: { label: this.quick ? "Next level ⚡" : "New puzzle", onPress: () => this.next() },
        secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
        depth: 20,
      });
    });
  }

  lose() {
    // Show where the remaining birds were, then hateful Heather, then the dialog
    this.game_.puzzle.solution.forEach((isBird, i) => {
      if (isBird && !this.birdImages.has(i)) {
        fitPiece(this.add.image(this.cx(i), this.cy(i), pieceKey(this, "preening", "heather", i)), this.art, this.art).setAlpha(0.45);
      }
    });
    // Hateful Heather, then "Try again" (same size) or "Return to home"
    this.time.delayedCall(900, () => playJumpscare(this, {
      onRetry: () => this.scene.restart({ size: this.size, quick: this.quick }),
    }));
  }

  askNew() {
    if (this.game_.status !== "playing" || !this.started) return this.newPuzzle();
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Start a new puzzle? This one's progress will be lost.",
      () => { this.dialog = null; },
      () => this.newPuzzle());
  }

  /** A new puzzle of the same size, or the next Quick-game level. */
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
