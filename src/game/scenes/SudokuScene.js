// Sudoku: tap a square, then tap a number. Every number is checked right away:
//   right → it locks in (screech)
//   wrong → costs a heart, angry Heather + hiss, and the number flashes red
// 3 hearts per puzzle.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import { PEERS, START_HEARTS, colOf, createSudokuGame, enterNumber, makePuzzle, rowOf } from "../logic/Sudoku.js";
import { FONT, addHomeButton, confirmLeave, formatTime, showDialog } from "../ui/Common.js";
import { Hearts, feedbackCorrect, feedbackWrong } from "../ui/Feedback.js";
import { playJumpscare } from "../ui/Jumpscare.js";

const CELL = 40;
const GRID = CELL * 9;
const LEFT = (GAME_WIDTH - GRID) / 2;
const TOP = 158;

const C = {
  paper: 0xefe6d2,
  peer: 0xdcd0b4, // same row / column / box as the selected square
  same: 0xc9dcb0, // same number as the selected square
  selected: 0xf2d16b,
  thin: 0x8a7e66,
  thick: 0x2a241b,
  given: "#2a241b",
  entered: "#2b5d80",
  wrong: "#c0392b",
  revealed: "#9a8f78",
};

export default class SudokuScene extends Phaser.Scene {
  constructor() {
    super("SudokuScene");
  }

  create() {
    this.game_ = createSudokuGame(makePuzzle());
    this.selected = null;
    this.elapsed = 0;
    this.started = false;
    this.dialog = null;
    this.revealed = new Set(); // squares filled in after losing

    addHomeButton(this, () => this.askHome());
    this.add.text(GAME_WIDTH / 2, 56, "SUDOKU", {
      fontFamily: FONT, fontSize: "30px", fontStyle: "bold", color: COLORS.text,
    }).setOrigin(0.5);
    this.hearts = new Hearts(this, GAME_WIDTH / 2, 96, START_HEARTS);
    this.timeText = this.add.text(GAME_WIDTH / 2, 130, "", {
      fontFamily: FONT, fontSize: "16px", color: COLORS.muted,
    }).setOrigin(0.5);

    // Board: paper, highlights, numbers, then grid lines on top
    this.add.rectangle(LEFT + GRID / 2, TOP + GRID / 2, GRID + 8, GRID + 8, C.thick);
    this.cellsLayer = this.add.graphics();
    this.numbers = this.game_.grid.map((_, i) =>
      this.add.text(LEFT + colOf(i) * CELL + CELL / 2, TOP + rowOf(i) * CELL + CELL / 2, "", {
        fontFamily: FONT, fontSize: "24px",
      }).setOrigin(0.5)
    );
    this.drawGridLines();

    this.add.zone(LEFT + GRID / 2, TOP + GRID / 2, GRID, GRID).setInteractive()
      .on("pointerup", (p) => {
        const c = Math.floor((p.x - LEFT) / CELL);
        const r = Math.floor((p.y - TOP) / CELL);
        if (c >= 0 && c < 9 && r >= 0 && r < 9) this.select(r * 9 + c);
      });

    this.buildNumberPad(TOP + GRID + 26);

    // Keyboard on desktop: digits and arrow keys
    this.input.keyboard?.on("keydown", (e) => this.onKey(e));

    this.redraw();
  }

  buildNumberPad(top) {
    const w = 62;
    const h = 56;
    const gap = 8;
    for (let n = 1; n <= 9; n++) {
      const row = n <= 5 ? 0 : 1;
      const inRow = row === 0 ? 5 : 4;
      const k = row === 0 ? n - 1 : n - 6;
      const left = (GAME_WIDTH - (inRow * w + (inRow - 1) * gap)) / 2;
      const x = left + k * (w + gap) + w / 2;
      const y = top + row * (h + gap) + h / 2;
      const bg = this.add.rectangle(x, y, w, h, COLORS.boardBg).setStrokeStyle(2, 0x564a38)
        .setInteractive({ useHandCursor: true })
        .on("pointerdown", () => bg.setFillStyle(0x564a38))
        .on("pointerout", () => bg.setFillStyle(COLORS.boardBg))
        .on("pointerup", () => {
          bg.setFillStyle(COLORS.boardBg);
          this.enter(n);
        });
      this.add.text(x, y, String(n), {
        fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color: COLORS.text,
      }).setOrigin(0.5);
    }

    this.hintText = this.add.text(GAME_WIDTH / 2, top + 2 * (h + gap) + 22, "Tap a square, then a number. A wrong number costs a heart.", {
      fontFamily: FONT, fontSize: "13px", color: COLORS.muted, align: "center", wordWrap: { width: GAME_WIDTH - 40 },
    }).setOrigin(0.5, 0);
  }

  drawGridLines() {
    const g = this.add.graphics();
    for (let k = 0; k <= 9; k++) {
      const thick = k % 3 === 0;
      g.lineStyle(thick ? 3 : 1, thick ? C.thick : C.thin, 1);
      g.lineBetween(LEFT + k * CELL, TOP, LEFT + k * CELL, TOP + GRID);
      g.lineBetween(LEFT, TOP + k * CELL, LEFT + GRID, TOP + k * CELL);
    }
  }

  select(i) {
    if (this.game_.status !== "playing" || this.dialog) return;
    this.selected = i;
    this.redraw();
  }

  /** Try number n in the selected square. */
  enter(n) {
    if (this.game_.status !== "playing" || this.dialog || this.selected === null) return;
    const i = this.selected;
    if (this.game_.grid[i] !== 0) {
      this.hintText.setText(this.game_.given[i] ? "That number is part of the puzzle." : "That square is already solved.");
      return;
    }
    this.started = true;
    const result = enterNumber(this.game_, i, n);

    if (result === "correct") {
      feedbackCorrect(this);
      this.hintText.setText("Correct!");
      this.redraw();
      const t = this.numbers[i];
      t.setScale(1.5);
      this.tweens.add({ targets: t, scale: 1, duration: 200, ease: "Back.easeOut" });
    } else if (result === "wrong") {
      feedbackWrong(this, { y: TOP + GRID / 2 });
      this.hearts.set(this.game_.hearts);
      this.hintText.setText(`${n} doesn't go there.`);
      // Flash the wrong number in red, then clear it
      const t = this.numbers[i];
      t.setText(String(n)).setColor(C.wrong).setFontStyle("bold");
      this.time.delayedCall(700, () => this.redraw());
    }

    if (this.game_.status === "won") this.win();
    if (this.game_.status === "lost") this.lose();
  }

  onKey(e) {
    if (e.key >= "1" && e.key <= "9") return this.enter(Number(e.key));
    const moves = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 };
    if (moves[e.key] !== undefined) {
      const next = (this.selected ?? 40) + moves[e.key];
      if (next >= 0 && next < 81) this.select(next);
    }
  }

  redraw() {
    const g = this.cellsLayer;
    g.clear();
    const { grid, given, solution } = this.game_;
    const sel = this.selected;
    const selValue = sel !== null ? grid[sel] : 0;
    const peers = sel !== null ? new Set(PEERS[sel]) : new Set();

    for (let i = 0; i < 81; i++) {
      let color = C.paper;
      if (peers.has(i)) color = C.peer;
      if (selValue && grid[i] === selValue) color = C.same;
      if (i === sel) color = C.selected;
      g.fillStyle(color, 1);
      g.fillRect(LEFT + colOf(i) * CELL, TOP + rowOf(i) * CELL, CELL, CELL);

      const text = this.numbers[i];
      if (this.revealed.has(i)) {
        text.setText(String(solution[i])).setColor(C.revealed).setFontStyle("normal");
      } else {
        text.setText(grid[i] ? String(grid[i]) : "");
        text.setColor(given[i] ? C.given : C.entered);
        text.setFontStyle(given[i] ? "bold" : "normal");
      }
    }
  }

  update(_t, delta) {
    if (this.started && this.game_.status === "playing" && !this.dialog) this.elapsed += delta;
    this.timeText.setText(`Time ${formatTime(this.elapsed)}`);
  }

  win() {
    this.selected = null;
    this.redraw();
    this.time.delayedCall(400, () => {
      showDialog(this, {
        title: "Solved!",
        message: `You finished the puzzle in ${formatTime(this.elapsed)} with ${this.game_.hearts} ♥ left.`,
        primary: { label: "New puzzle", onPress: () => this.scene.restart() },
        secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
        depth: 20,
      });
    });
  }

  lose() {
    // Fill in the answer in grey, then the dialog
    this.selected = null;
    this.game_.grid.forEach((n, i) => { if (n === 0) this.revealed.add(i); });
    this.time.delayedCall(800, () => this.redraw());
    this.time.delayedCall(900, () => playJumpscare(this, () => {
      showDialog(this, {
        title: "Out of hearts",
        message: "The grey numbers show the answer.",
        primary: { label: "New puzzle", onPress: () => this.scene.restart() },
        secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
        depth: 20,
      });
    }));
  }

  askHome() {
    if (this.game_.status !== "playing" || !this.started) return this.scene.start("HomeScene");
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Your progress on this puzzle will be lost.",
      () => { this.dialog = null; },
      () => this.scene.start("HomeScene"));
  }
}
