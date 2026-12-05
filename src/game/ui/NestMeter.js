// Score grid at the top of the screen: one square per point needed to win.
// Squares fill in (with a little pop) as the player scores, until it's full.

import { COLORS } from "../config.js";

const COLS = 25;
const GAP = 2;

export default class NestMeter {
  constructor(scene, x, y, width, target, color) {
    this.scene = scene;
    this.color = color;
    this.filled = 0;

    const size = (width - (COLS - 1) * GAP) / COLS;
    const rows = Math.ceil(target / COLS);
    this.height = rows * (size + GAP) - GAP;

    this.squares = [];
    this.lit = []; // is each square currently coloured in?
    this.pending = []; // queued fill animations
    for (let i = 0; i < target; i++) {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const sq = scene.add.rectangle(
        x + col * (size + GAP) + size / 2,
        y + row * (size + GAP) + size / 2,
        size, size, COLORS.cell
      );
      this.squares.push(sq);
      this.lit.push(false);
    }
  }

  /**
   * Show `points` filled squares (extra points past the target are ignored).
   * Going up fills squares one by one; going down (a penalty) empties them with a red flash.
   */
  setValue(points) {
    const target = Math.max(0, Math.min(points, this.squares.length));
    // Finish any fills still queued, so every "lit" square really is coloured
    this.pending.forEach((e) => e.remove(true));
    this.pending = [];

    // Empty squares above the new value
    for (let i = target; i < this.squares.length; i++) {
      if (!this.lit[i]) continue;
      this.lit[i] = false;
      const sq = this.squares[i];
      sq.setFillStyle(COLORS.matchBad);
      this.scene.time.delayedCall(250, () => {
        if (!this.lit[i]) sq.setFillStyle(COLORS.cell);
      });
    }

    // Fill squares up to the new value, one after another
    let delay = 0;
    for (let i = 0; i < target; i++) {
      if (this.lit[i]) continue;
      this.lit[i] = true;
      const sq = this.squares[i];
      this.pending.push(this.scene.time.delayedCall(delay, () => {
        sq.setFillStyle(this.color);
        sq.setScale(1.7);
        this.scene.tweens.add({ targets: sq, scale: 1, duration: 220, ease: "Back.easeOut" });
      }));
      delay += 45;
    }
    this.filled = target;
  }
}
