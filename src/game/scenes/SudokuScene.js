// Sudoku: tap a square, then tap a number. Clashing numbers turn red.
// Fill every square with no clashes to win.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import { PEERS, colOf, findConflicts, isSolved, makePuzzle, rowOf } from "../logic/Sudoku.js";
import { FONT, addButton, addHomeButton, confirmLeave, formatTime, showDialog } from "../ui/Common.js";

const CELL = 40;
const GRID = CELL * 9;
const LEFT = (GAME_WIDTH - GRID) / 2;
const TOP = 140;

const C = {
  paper: 0xefe6d2,
  peer: 0xdcd0b4, // same row / column / box as the selected square
  same: 0xc9dcb0, // same number as the selected square
  selected: 0xf2d16b,
  thin: 0x8a7e66,
  thick: 0x2a241b,
  given: "#2a241b",
  entered: "#2b5d80",
  conflict: "#c0392b",
};

export default class SudokuScene extends Phaser.Scene {
  constructor() {
    super("SudokuScene");
  }

  create() {
    const { puzzle } = makePuzzle();
    this.grid = puzzle.slice();
    this.given = puzzle.map((n) => n !== 0);
    this.selected = null;
    this.elapsed = 0;
    this.done = false;
    this.dialog = null;

    addHomeButton(this, () => this.askHome());
    this.add.text(GAME_WIDTH / 2, 62, "SUDOKU", {
      fontFamily: FONT, fontSize: "30px", fontStyle: "bold", color: COLORS.text,
    }).setOrigin(0.5);
    this.timeText = this.add.text(GAME_WIDTH / 2, 102, "", {
      fontFamily: FONT, fontSize: "17px", color: COLORS.muted,
    }).setOrigin(0.5);

    // Board: paper, highlights, numbers, then grid lines on top
    this.add.rectangle(LEFT + GRID / 2, TOP + GRID / 2, GRID + 8, GRID + 8, C.thick);
    this.cellsLayer = this.add.graphics();
    this.numbers = this.grid.map((_, i) =>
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

    this.buildNumberPad(TOP + GRID + 30);

    // Keyboard on desktop: digits, Backspace/Delete, arrow keys
    this.input.keyboard?.on("keydown", (e) => this.onKey(e));

    this.redraw();
  }

  buildNumberPad(top) {
    const w = 62;
    const h = 56;
    const gap = 8;
    const left = (GAME_WIDTH - (5 * w + 4 * gap)) / 2;
    const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
    keys.forEach((n, k) => {
      const x = left + (k % 5) * (w + gap) + w / 2;
      const y = top + Math.floor(k / 5) * (h + gap) + h / 2;
      const bg = this.add.rectangle(x, y, w, h, COLORS.boardBg).setStrokeStyle(2, 0x564a38)
        .setInteractive({ useHandCursor: true })
        .on("pointerdown", () => bg.setFillStyle(0x564a38))
        .on("pointerout", () => bg.setFillStyle(COLORS.boardBg))
        .on("pointerup", () => {
          bg.setFillStyle(COLORS.boardBg);
          this.enter(n);
        });
      this.add.text(x, y, n === 0 ? "⌫" : String(n), {
        fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color: COLORS.text,
      }).setOrigin(0.5);
    });

    this.hintText = this.add.text(GAME_WIDTH / 2, top + 2 * (h + gap) + 26, "Tap a square, then a number.", {
      fontFamily: FONT, fontSize: "15px", color: COLORS.muted,
    }).setOrigin(0.5);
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
    if (this.done || this.dialog) return;
    this.selected = i;
    this.redraw();
  }

  /** Put number n (0 = erase) in the selected square. */
  enter(n) {
    if (this.done || this.dialog || this.selected === null) return;
    if (this.given[this.selected]) {
      this.hintText.setText("That number is part of the puzzle — it can't be changed.");
      return;
    }
    this.grid[this.selected] = n;
    this.hintText.setText(n === 0 ? "Erased." : "Tap a square, then a number.");
    this.redraw();
    if (isSolved(this.grid)) this.win();
  }

  onKey(e) {
    if (e.key >= "1" && e.key <= "9") return this.enter(Number(e.key));
    if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") return this.enter(0);
    const moves = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 };
    if (moves[e.key] !== undefined) {
      const next = (this.selected ?? 40) + moves[e.key];
      if (next >= 0 && next < 81) this.select(next);
    }
  }

  redraw() {
    const g = this.cellsLayer;
    g.clear();
    const conflicts = findConflicts(this.grid);
    const sel = this.selected;
    const selValue = sel !== null ? this.grid[sel] : 0;
    const peers = sel !== null ? new Set(PEERS[sel]) : new Set();

    for (let i = 0; i < 81; i++) {
      let color = C.paper;
      if (peers.has(i)) color = C.peer;
      if (selValue && this.grid[i] === selValue) color = C.same;
      if (i === sel) color = C.selected;
      g.fillStyle(color, 1);
      g.fillRect(LEFT + colOf(i) * CELL, TOP + rowOf(i) * CELL, CELL, CELL);

      const n = this.grid[i];
      const text = this.numbers[i];
      text.setText(n ? String(n) : "");
      text.setColor(conflicts.has(i) ? C.conflict : this.given[i] ? C.given : C.entered);
      text.setFontStyle(this.given[i] ? "bold" : "normal");
    }
  }

  update(_t, delta) {
    if (!this.done && !this.dialog) this.elapsed += delta;
    this.timeText.setText(`Time ${formatTime(this.elapsed)}`);
  }

  win() {
    this.done = true;
    this.selected = null;
    this.redraw();
    this.time.delayedCall(300, () => {
      showDialog(this, {
        title: "Solved!",
        message: `You finished the puzzle in ${formatTime(this.elapsed)}.`,
        primary: { label: "New puzzle", onPress: () => this.scene.restart() },
        secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
        depth: 20,
      });
    });
  }

  askHome() {
    const started = this.grid.some((n, i) => n !== 0 && !this.given[i]);
    if (this.done || !started) return this.scene.start("HomeScene");
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Your progress on this puzzle will be lost.",
      () => { this.dialog = null; },
      () => this.scene.start("HomeScene"));
  }
}

