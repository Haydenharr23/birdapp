// Pairing: put one bird next to each cage. Row/column numbers say how many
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
  MARK_BIRD, MARK_WRONG, MARK_X, START_HEARTS,
  createPairingGame, generatePuzzle, lineCells, placeBird, toggleX,
} from "../logic/Pairing.js";
import { FONT, addHomeButton, confirmLeave, formatTime, showDialog } from "../ui/Common.js";

const SIZE = 7;
const CELL = 44;
const CLUE = 30; // width of the row-number column / height of the column-number row
const GRID = CELL * SIZE;
const LEFT = (GAME_WIDTH - (GRID + CLUE)) / 2 + CLUE;
const TOP = 196;
const DOUBLE_TAP_MS = 280; // second tap within this time = double tap
const ART = CELL - 4; // bird / cage image size inside a square

const C = {
  ground: 0xd9cfa8,
  line: 0x5e5340,
  x: 0x7d7259,
  wrong: 0xc0392b,
  clue: "#efe6d2",
  clueDone: "#8cc66d",
  heart: "#e0485a",
  heartLost: "#564a38",
};

export default class PairingScene extends Phaser.Scene {
  constructor() {
    super("PairingScene");
  }

  create() {
    this.game_ = createPairingGame(generatePuzzle({ size: SIZE }));
    this.elapsed = 0;
    this.started = false;
    this.dialog = null;
    this.pendingTap = null; // { i, timer } while waiting to see if a tap becomes a double tap
    this.birdImages = new Map(); // square → bird image

    addHomeButton(this, () => this.askHome());
    this.add.text(GAME_WIDTH / 2, 56, "PAIRING", {
      fontFamily: FONT, fontSize: "30px", fontStyle: "bold", color: COLORS.text,
    }).setOrigin(0.5);

    // Hearts
    this.hearts = Array.from({ length: START_HEARTS }, (_, k) =>
      this.add.text(GAME_WIDTH / 2 + (k - (START_HEARTS - 1) / 2) * 38, 98, "♥", {
        fontFamily: FONT, fontSize: "32px", color: C.heart,
      }).setOrigin(0.5)
    );

    this.statusText = this.add.text(GAME_WIDTH / 2, 136, "", {
      fontFamily: FONT, fontSize: "16px", color: COLORS.muted,
    }).setOrigin(0.5);

    // Board
    const { cages, rowCounts, colCounts } = this.game_.puzzle;
    this.add.rectangle(LEFT + GRID / 2, TOP + GRID / 2, GRID + 6, GRID + 6, C.line);
    const ground = this.add.graphics();
    ground.fillStyle(C.ground, 1);
    for (let i = 0; i < SIZE * SIZE; i++) {
      ground.fillRect(LEFT + (i % SIZE) * CELL + 1, TOP + Math.floor(i / SIZE) * CELL + 1, CELL - 2, CELL - 2);
      if (cages[i]) this.add.image(this.cx(i), this.cy(i), "pairing-cage").setDisplaySize(ART, ART);
    }
    this.xLayer = this.add.graphics();

    // Clue numbers
    this.rowClues = rowCounts.map((n, r) =>
      this.add.text(LEFT - CLUE / 2 - 2, TOP + r * CELL + CELL / 2, String(n), {
        fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: C.clue,
      }).setOrigin(0.5)
    );
    this.colClues = colCounts.map((n, c) =>
      this.add.text(LEFT + c * CELL + CELL / 2, TOP - CLUE / 2 - 2, String(n), {
        fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: C.clue,
      }).setOrigin(0.5)
    );

    this.add.zone(LEFT + GRID / 2, TOP + GRID / 2, GRID, GRID).setInteractive()
      .on("pointerup", (p) => {
        const c = Math.floor((p.x - LEFT) / CELL);
        const r = Math.floor((p.y - TOP) / CELL);
        if (c >= 0 && c < SIZE && r >= 0 && r < SIZE) this.onCellTap(r * SIZE + c);
      });

    this.add.text(GAME_WIDTH / 2, TOP + GRID + 24, [
      "Double-tap to place a bird. Tap to X a square out.",
      "One bird next to each cage — up, down, left or right.",
      "Numbers show how many birds are in each row and column.",
      "Birds can't touch, not even diagonally.",
      "A wrong bird costs a heart.",
    ].join("\n"), {
      fontFamily: FONT, fontSize: "13px", color: COLORS.muted, align: "center", lineSpacing: 5,
    }).setOrigin(0.5, 0);

    this.add.text(GAME_WIDTH / 2, TOP + GRID + 160, "New puzzle", {
      fontFamily: FONT, fontSize: "16px", color: COLORS.text,
      backgroundColor: "#3a3226", padding: { x: 18, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on("pointerup", () => this.askNew());

    this.redraw();
  }

  cx(i) {
    return LEFT + (i % SIZE) * CELL + CELL / 2;
  }

  cy(i) {
    return TOP + Math.floor(i / SIZE) * CELL + CELL / 2;
  }

  // ---------- input ----------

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
      const bird = this.add.image(this.cx(i), this.cy(i), "pairing-bird").setDisplaySize(ART, ART);
      const s = bird.scale;
      bird.setScale(s * 1.4);
      this.tweens.add({ targets: bird, scale: s, duration: 200, ease: "Back.easeOut" });
      this.birdImages.set(i, bird);
    } else {
      this.cameras.main.shake(180, 0.006);
      this.flashAngry();
      const heart = this.hearts[this.game_.hearts];
      heart.setColor(C.heartLost);
      this.tweens.add({ targets: heart, scale: 1.5, duration: 120, yoyo: true });
    }
    this.redraw();

    if (this.game_.status === "won") this.win();
    if (this.game_.status === "lost") this.lose();
  }

  /** Angry Heather pops up over the board, tinted red, then fades away. */
  flashAngry() {
    const img = this.add.image(GAME_WIDTH / 2, TOP + GRID / 2, "pairing-angry")
      .setDepth(15)
      .setTint(0xff4d4d)
      .setDisplaySize(260, 260);
    const full = img.scale;
    img.setScale(full * 0.6).setAlpha(0);
    this.tweens.add({
      targets: img, scale: full, alpha: 1, duration: 150, ease: "Back.easeOut",
      onComplete: () => {
        this.tweens.add({ targets: img, alpha: 0, duration: 350, delay: 450, onComplete: () => img.destroy() });
      },
    });
  }

  // ---------- drawing ----------

  redraw() {
    const { marks, puzzle } = this.game_;
    const g = this.xLayer;
    g.clear();

    for (let i = 0; i < marks.length; i++) {
      if (marks[i] !== MARK_X && marks[i] !== MARK_WRONG) continue;
      const wrong = marks[i] === MARK_WRONG;
      const r = wrong ? CELL * 0.3 : CELL * 0.2;
      g.lineStyle(wrong ? 6 : 2.5, wrong ? C.wrong : C.x, 1);
      g.lineBetween(this.cx(i) - r, this.cy(i) - r, this.cx(i) + r, this.cy(i) + r);
      g.lineBetween(this.cx(i) - r, this.cy(i) + r, this.cx(i) + r, this.cy(i) - r);
    }

    // Clue turns green once its line has all its birds
    const birds = marks.map((m) => m === MARK_BIRD);
    for (let k = 0; k < SIZE; k++) {
      const inRow = lineCells(SIZE, k, true).filter((i) => birds[i]).length;
      const inCol = lineCells(SIZE, k, false).filter((i) => birds[i]).length;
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
    if (this.started && this.game_.status === "playing" && !this.dialog) {
      this.elapsed += delta;
      this.updateStatus();
    }
  }

  // ---------- end of game ----------

  win() {
    this.time.delayedCall(500, () => {
      showDialog(this, {
        title: "Every bird is paired!",
        message: `Solved in ${formatTime(this.elapsed)} with ${this.game_.hearts} ♥ left.`,
        primary: { label: "New puzzle", onPress: () => this.scene.restart() },
        secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
        depth: 20,
      });
    });
  }

  lose() {
    // Show where the remaining birds were, then the dialog
    this.game_.puzzle.solution.forEach((isBird, i) => {
      if (isBird && !this.birdImages.has(i)) {
        this.add.image(this.cx(i), this.cy(i), "pairing-bird").setDisplaySize(ART, ART).setAlpha(0.45);
      }
    });
    this.time.delayedCall(1600, () => {
      showDialog(this, {
        title: "Out of hearts",
        message: "The faded birds show where they belonged.",
        primary: { label: "New puzzle", onPress: () => this.scene.restart() },
        secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
        depth: 20,
      });
    });
  }

  askNew() {
    if (this.game_.status !== "playing" || !this.started) return this.scene.restart();
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Start a new puzzle? This one's progress will be lost.",
      () => { this.dialog = null; },
      () => this.scene.restart());
  }

  askHome() {
    if (this.game_.status !== "playing" || !this.started) return this.scene.start("HomeScene");
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Your progress on this puzzle will be lost.",
      () => { this.dialog = null; },
      () => this.scene.start("HomeScene"));
  }
}
