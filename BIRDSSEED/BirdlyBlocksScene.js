// Everything Birdly (the BIRDSSEED pack's secret): a falling-block puzzle where
// everything is green. Rules in BIRDSSEED/BirdlyBlocks.js. Set off, as before,
// by tapping Birdly's green tile in a Grand Birdano run.
//
// Touch: drag left / right on the well to slide the block, tap it to turn it,
// swipe down to drop it. The buttons along the bottom do the same.
// Clear 10 rows to win Birdly.

import { GAME_WIDTH as W } from "../src/game/config.js";
import { FONT } from "../src/game/ui/Common.js";
import { miniBirdKey } from "../src/game/ui/SecretGames.js";
import { pop, tick, warn } from "../src/game/ui/Sfx.js";
import SecretScene from "../src/game/scenes/secret/SecretScene.js";
import { COLS, LINES_TO_WIN, ROWS, SHAPES, bag, cellsOf, dropDistance, emptyBoard, fallSeconds, fits, lock, moved, spawn, turned } from "./BirdlyBlocks.js";

const CELL = 27;
const BOARD = { x: 14, y: 150 };
const PANEL_X = BOARD.x + COLS * CELL + 14;
const BUTTONS_Y = 750;
// a shade of green for each block
const GREENS = [0x3cdc5a, 0x8cd84a, 0x22b37a, 0x5ae8a0, 0x1f9a3a, 0xb6f05a, 0x2fcf9a];

export default class BirdlyBlocksScene extends SecretScene {
  constructor() { super("BirdlyBlocksScene"); this.defaultSecret = "birdly"; }

  create() {
    this.frame("Everything Birdly", { bg: 0x062010, color: "#d8ffd8", sub: "Fill whole rows to clear them · clear 10 to win" });
    this.paused = false;
    this.board = emptyBoard();
    this.queue = [...bag(), ...bag()];
    this.lines = 0;
    this.fallIn = fallSeconds(0);
    this.g = this.add.graphics().setDepth(2);
    this.piece = this.nextPiece();

    // the side panel: what's next, rows cleared, and Birdly
    this.add.text(PANEL_X, BOARD.y, "NEXT", { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: "#9affb0" });
    this.add.text(PANEL_X, BOARD.y + 120, "ROWS", { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: "#9affb0" });
    this.linesText = this.add.text(PANEL_X, BOARD.y + 138, "", { fontFamily: FONT, fontSize: "24px", fontStyle: "bold", color: "#ffffff" });
    const birdly = this.add.image(PANEL_X + 40, BOARD.y + 300, miniBirdKey(this, { secret: "secret:bs-birdly", emoji: "🟢", tint: "#3cdc5a" })).setDepth(3);
    birdly.setScale(Math.min(76 / birdly.width, 76 / birdly.height));
    this.tweens.add({ targets: birdly, y: birdly.y - 6, duration: 800, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.add.text(PANEL_X + 40, BOARD.y + 350, "Birdly", { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: "#9affb0" }).setOrigin(0.5);

    this.buildButtons();
    this.setupTouch();
    this.banner("Everything's green!", { color: "#3cdc5a", y: 420 });
    this.draw();
  }

  nextPiece() {
    if (this.queue.length < 7) this.queue.push(...bag());
    return spawn(this.queue.shift());
  }

  get playing() { return !this.ended && !this.paused && !this.dialog; }

  // ---------- controls ----------

  buildButtons() {
    const actions = [["◀", () => this.slide(-1)], ["⟳", () => this.turn()], ["▶", () => this.slide(1)], ["⤓", () => this.hardDrop()]];
    actions.forEach(([label, fn], k) => {
      const x = W / 2 + (k - 1.5) * 88;
      const b = this.add.text(x, BUTTONS_Y, label, {
        fontFamily: FONT, fontSize: "30px", fontStyle: "bold", color: "#06200f", backgroundColor: "#3cdc5a",
        padding: { x: 0, y: 12 }, fixedWidth: 76, align: "center",
      }).setOrigin(0.5).setDepth(10).setInteractive({ useHandCursor: true });
      b.on("pointerdown", () => { if (this.playing) fn(); });
    });
  }

  /** On the well: drag sideways to slide (a cell at a time), tap to turn, swipe down to drop. */
  setupTouch() {
    const inWell = (p) => p.x >= BOARD.x - 10 && p.x <= BOARD.x + COLS * CELL + 10 && p.y >= BOARD.y && p.y <= BOARD.y + ROWS * CELL;
    this.input.on("pointerdown", (p) => { this.drag = inWell(p) ? { x: p.x, y: p.y, at: p.downTime, slid: false } : null; });
    this.input.on("pointermove", (p) => {
      const d = this.drag;
      if (!d || !p.isDown || !this.playing) return;
      while (p.x - d.x > CELL * 0.8) { this.slide(1); d.x += CELL * 0.8; d.slid = true; }
      while (d.x - p.x > CELL * 0.8) { this.slide(-1); d.x -= CELL * 0.8; d.slid = true; }
    });
    this.input.on("pointerup", (p) => {
      const d = this.drag;
      this.drag = null;
      if (!d || !this.playing) return;
      const dy = p.y - d.y;
      if (dy > 70 && Math.abs(p.x - d.x) < dy) this.hardDrop();
      else if (!d.slid && Math.abs(dy) < 16 && p.upTime - d.at < 350) this.turn();
    });
  }

  slide(dx) {
    const next = moved(this.board, this.piece, dx, 0);
    if (next) { this.piece = next; tick(); this.draw(); }
  }

  turn() {
    const next = turned(this.board, this.piece);
    if (next) { this.piece = next; pop(); this.draw(); }
  }

  hardDrop() {
    this.piece = { ...this.piece, y: this.piece.y + dropDistance(this.board, this.piece) };
    this.settle();
  }

  // ---------- falling ----------

  update(_time, delta) {
    if (!this.piece || !this.playing) return;
    this.fallIn -= Math.min(delta, 60) / 1000;
    if (this.fallIn > 0) return;
    this.fallIn = fallSeconds(this.lines);
    const next = moved(this.board, this.piece, 0, 1);
    if (next) { this.piece = next; this.draw(); } else this.settle();
  }

  /** The block lands: lock it in, clear rows, bring the next one (or lose if it has no room). */
  settle() {
    const { board, cleared } = lock(this.board, this.piece);
    this.board = board;
    this.fallIn = fallSeconds(this.lines);
    if (cleared) {
      this.lines += cleared;
      this.cameras.main.flash(120, 60, 220, 90);
      this.banner(cleared >= 4 ? "BIRDLY!" : cleared > 1 ? `${cleared} rows!` : "Row!", { color: "#9affb0", size: cleared >= 4 ? 40 : 26, y: 420, ms: 500 });
      if (this.lines >= LINES_TO_WIN) { this.piece = null; this.draw(); return this.won("Everything Birdly. Everything green."); }
    }
    this.piece = this.nextPiece();
    if (!fits(this.board, this.piece)) {
      warn();
      this.draw();
      this.piece = null;
      return this.lost("The blocks reached the top. Birdly's still green with envy…");
    }
    this.draw();
  }

  // ---------- drawing ----------

  block(g, x, y, color, alpha = 1, size = CELL) {
    g.fillStyle(color, alpha); g.fillRoundedRect(x + 1, y + 1, size - 2, size - 2, 5);
    if (alpha < 1) return;
    g.fillStyle(0xffffff, 0.28); g.fillRoundedRect(x + 4, y + 3, size - 10, 5, 2); // a shine
    g.fillStyle(0x06200f, 0.55); g.fillCircle(x + size / 2, y + size / 2 + 2, size * 0.09); // a seed
  }

  draw() {
    const g = this.g;
    g.clear();
    // the well
    g.fillStyle(0x0b2e16, 1); g.fillRoundedRect(BOARD.x - 4, BOARD.y - 4, COLS * CELL + 8, ROWS * CELL + 8, 10);
    g.lineStyle(1, 0x1f5a2e, 0.6);
    for (let c = 1; c < COLS; c++) g.lineBetween(BOARD.x + c * CELL, BOARD.y, BOARD.x + c * CELL, BOARD.y + ROWS * CELL);
    for (let r = 1; r < ROWS; r++) g.lineBetween(BOARD.x, BOARD.y + r * CELL, BOARD.x + COLS * CELL, BOARD.y + r * CELL);
    g.lineStyle(3, 0x3cdc5a, 1); g.strokeRoundedRect(BOARD.x - 4, BOARD.y - 4, COLS * CELL + 8, ROWS * CELL + 8, 10);
    // what's landed
    this.board.forEach((row, y) => row.forEach((s, x) => { if (s !== null) this.block(g, BOARD.x + x * CELL, BOARD.y + y * CELL, GREENS[s]); }));
    if (this.piece) {
      // where it'll land (a faint outline), then the block
      const d = dropDistance(this.board, this.piece);
      for (const [x, y] of cellsOf({ ...this.piece, y: this.piece.y + d })) if (y >= 0) this.block(g, BOARD.x + x * CELL, BOARD.y + y * CELL, GREENS[this.piece.shape], 0.22);
      for (const [x, y] of cellsOf(this.piece)) if (y >= 0) this.block(g, BOARD.x + x * CELL, BOARD.y + y * CELL, GREENS[this.piece.shape]);
    }
    // next
    const next = this.queue[0];
    const small = 18;
    for (const [x, y] of SHAPES[next]) this.block(g, PANEL_X + x * small, BOARD.y + 26 + y * small, GREENS[next], 1, small);
    this.linesText?.setText(`${this.lines} / ${LINES_TO_WIN}`);
  }
}
