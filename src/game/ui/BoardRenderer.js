// Draws the board from game state and animates moves.
// It never decides what's legal — it only displays what the logic says.

import { CELL_SIZE, CELL_GAP, COLORS, MOVE_DURATION } from "../config.js";
import { SHADES, currentBackdropColor, followBackdrop, tone } from "./Backdrop.js";

// Cell size varies with the board (bigger boards = smaller cells); CELL_SIZE is the 5×5 default.
import { findPiece } from "../logic/Board.js";
import { DIRECTIONS, getAffectedCells, getLineCells, getTargetCell } from "../logic/MovementRules.js";
import { createPieceSprite } from "./PieceArt.js";

const ARROW_HIT_RADIUS = 26;

// Arrow angle (radians) for each direction; arrows are drawn pointing right.
const ARROW_ANGLE = {
  right: 0,
  downLeft: (3 * Math.PI) / 4,
  down: Math.PI / 2,
  left: Math.PI,
  up: -Math.PI / 2,
  upRight: -Math.PI / 4,
  upLeft: (-3 * Math.PI) / 4,
  downRight: Math.PI / 4,
};

export default class BoardRenderer {
  constructor(scene, size, originX, originY, cell = CELL_SIZE) {
    this.scene = scene;
    this.cell = cell; // width of one square in px
    this.step = cell + CELL_GAP; // distance from one square to the next
    this.size = size;
    this.originX = originX; // screen position of cell (0, 0)'s centre
    this.originY = originY;
    this.sprites = new Map(); // piece id → Graphics
    this.displaced = []; // sprites moved by an in-progress drag: { g, home }

    const span = size * this.step - CELL_GAP;
    const left = originX - this.cell / 2;
    const top = originY - this.cell / 2;

    // Board background + empty cell slots
    // Like Preening: the slots are a darker shade of the background colour
    // (following it as it rotates) inside a darker frame with a black outline.
    this.bg = scene.add.graphics();
    this.cellsLayer = scene.add.graphics().setDepth(0);
    followBackdrop(scene, (bgColor) => {
      this.bg.clear();
      this.bg.fillStyle(tone(bgColor, SHADES.chip), 1);
      this.bg.fillRoundedRect(left - 10, top - 10, span + 20, span + 20, 16);
      this.bg.lineStyle(3, 0x000000, 1);
      this.bg.strokeRoundedRect(left - 10, top - 10, span + 20, span + 20, 16);
      this.cellsLayer.clear();
      this.cellsLayer.fillStyle(tone(bgColor, SHADES.card), 1);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const { sx, sy } = this.toScreen(x, y);
          this.cellsLayer.fillRoundedRect(sx - this.cell / 2, sy - this.cell / 2, this.cell, this.cell, 10);
        }
      }
    });

    this.highlight = scene.add.graphics().setDepth(1); // cells a move would affect
    this.piecesLayer = scene.add.container(0, 0).setDepth(2);
    this.overlay = scene.add.graphics().setDepth(3); // selection ring + arrows
    this.previewLayer = scene.add.graphics().setDepth(8); // combo drop outline (above dragged combo)
    this.hintLayer = scene.add.graphics().setDepth(2.5); // where a grabbed combo matches (above pieces)
    this.hintTween = null;

    // Clip pieces to the board so wrapping pieces slide out of / into view
    const maskShape = scene.make.graphics({ add: false });
    maskShape.fillStyle(0xffffff);
    maskShape.fillRect(left - 6, top - 6, span + 12, span + 12);
    this.piecesLayer.setMask(maskShape.createGeometryMask());
  }

  toScreen(x, y) {
    return { sx: this.originX + x * this.step, sy: this.originY + y * this.step };
  }

  /** Convert a screen point to a cell, or null if outside the board. */
  toCell(px, py) {
    const x = Math.round((px - this.originX) / this.step);
    const y = Math.round((py - this.originY) / this.step);
    if (x < 0 || y < 0 || x >= this.size || y >= this.size) return null;
    const { sx, sy } = this.toScreen(x, y);
    if (Math.abs(px - sx) > this.cell / 2 + CELL_GAP || Math.abs(py - sy) > this.cell / 2 + CELL_GAP) return null;
    return { x, y };
  }

  /** Unit vector for a direction, plus the screen distance of one step that way. */
  unit(dir) {
    const { dx, dy } = DIRECTIONS[dir];
    const len = Math.hypot(dx, dy);
    return { ux: dx / len, uy: dy / len, dist: this.step * len };
  }

  /** Create sprites for every piece and place them instantly. */
  build(board) {
    this.piecesLayer.removeAll(true);
    this.sprites.clear();
    for (let y = 0; y < board.size; y++) {
      for (let x = 0; x < board.size; x++) {
        const piece = board.cells[y][x];
        const g = createPieceSprite(this.scene, piece.type, this.cell);
        const { sx, sy } = this.toScreen(x, y);
        g.setPosition(sx, sy);
        this.piecesLayer.add(g);
        this.sprites.set(piece.id, g);
      }
    }
  }

  // ---------- selection + arrows ----------

  /** Where the arrow for `dir` is drawn. Diagonal arrows sit on the cell corner, outside the piece. */
  arrowPoint(cell, dir) {
    const { dx, dy } = DIRECTIONS[dir];
    const { sx, sy } = this.toScreen(cell.x, cell.y);
    return { ax: sx + dx * this.cell * 0.62, ay: sy + dy * this.cell * 0.62 };
  }

  /** The direction whose arrow is under (px, py), or null. */
  arrowAt(cell, directions, px, py) {
    for (const dir of directions) {
      const { ax, ay } = this.arrowPoint(cell, dir);
      if (Math.hypot(px - ax, py - ay) <= ARROW_HIT_RADIUS) return dir;
    }
    return null;
  }

  /** Show the selected piece, the cells its moves affect, and tappable arrows. */
  showSelection(board, selected, directions, mode) {
    this.clearSelection();
    if (!selected) return;

    this.highlight.fillStyle(tone(currentBackdropColor(), 0.64), 1);
    for (const dir of directions) {
      for (const c of getAffectedCells(board, selected.x, selected.y, dir, mode)) {
        const { sx, sy } = this.toScreen(c.x, c.y);
        this.highlight.fillRoundedRect(sx - this.cell / 2, sy - this.cell / 2, this.cell, this.cell, 10);
      }
    }

    const { sx, sy } = this.toScreen(selected.x, selected.y);
    this.overlay.lineStyle(4, COLORS.selected, 1);
    this.overlay.strokeRoundedRect(sx - this.cell / 2 - 2, sy - this.cell / 2 - 2, this.cell + 4, this.cell + 4, 12);

    for (const dir of directions) {
      const { ax, ay } = this.arrowPoint(selected, dir);
      this.drawArrow(ax, ay, ARROW_ANGLE[dir]);
    }
  }

  drawArrow(x, y, angle) {
    const s = 11;
    const pts = [
      { x: s, y: 0 },
      { x: -s * 0.7, y: -s * 0.8 },
      { x: -s * 0.7, y: s * 0.8 },
    ].map((p) => ({
      x: x + p.x * Math.cos(angle) - p.y * Math.sin(angle),
      y: y + p.x * Math.sin(angle) + p.y * Math.cos(angle),
    }));
    this.overlay.fillStyle(COLORS.arrow, 1);
    this.overlay.lineStyle(2, 0x1d1a14, 1);
    this.overlay.fillTriangle(pts[0].x, pts[0].y, pts[1].x, pts[1].y, pts[2].x, pts[2].y);
    this.overlay.strokeTriangle(pts[0].x, pts[0].y, pts[1].x, pts[1].y, pts[2].x, pts[2].y);
  }

  clearSelection() {
    this.highlight.clear();
    this.overlay.clear();
  }

  // ---------- dragging a grid piece ----------

  /**
   * While the player drags a piece: slide it `amount` pixels toward `dir`.
   * In swap mode the neighbour slides the opposite way; in shove mode the
   * whole line slides along with it.
   */
  previewDrag(board, from, dir, amount, mode) {
    this.resetDrag(false);
    const { ux, uy } = this.unit(dir);
    const move = (cell, sign) => {
      const g = this.sprites.get(board.cells[cell.y][cell.x].id);
      const home = this.toScreen(cell.x, cell.y);
      g.setPosition(home.sx + ux * amount * sign, home.sy + uy * amount * sign);
      this.displaced.push({ g, home });
    };

    if (mode === "shove") {
      for (const c of getLineCells(board, from.x, from.y, dir)) move(c, 1);
    } else {
      move(from, 1);
      const t = getTargetCell(board, from.x, from.y, dir, mode);
      if (t) move(t, -1);
    }
  }

  /** Put dragged pieces back where they belong (animated or instantly). */
  resetDrag(animate = true) {
    for (const { g, home } of this.displaced) {
      if (animate) {
        this.scene.tweens.add({ targets: g, x: home.sx, y: home.sy, duration: 150, ease: "Quad.easeOut" });
      } else {
        g.setPosition(home.sx, home.sy);
      }
    }
    this.displaced = [];
  }

  /** The drag turned into a real move — the move animation takes over from here. */
  commitDrag() {
    this.displaced = [];
  }

  // ---------- combo preview ----------

  /** Outline where a dragged combo would land: green = match, red = no match. */
  showPreview(cells, valid) {
    this.previewLayer.clear();
    this.previewLayer.lineStyle(4, valid ? COLORS.matchGood : COLORS.matchBad, 1);
    for (const c of cells) {
      const { sx, sy } = this.toScreen(c.x, c.y);
      this.previewLayer.strokeRoundedRect(sx - this.cell / 2, sy - this.cell / 2, this.cell, this.cell, 10);
    }
  }

  clearPreview() {
    this.previewLayer.clear();
  }

  /** Pulse a highlight over every place the grabbed combo currently matches. */
  showMatchHints(cellGroups) {
    this.clearMatchHints();
    for (const cells of cellGroups) {
      for (const c of cells) {
        const { sx, sy } = this.toScreen(c.x, c.y);
        this.hintLayer.fillStyle(COLORS.matchGood, 0.3);
        this.hintLayer.fillRoundedRect(sx - this.cell / 2, sy - this.cell / 2, this.cell, this.cell, 10);
        this.hintLayer.lineStyle(3, COLORS.matchGood, 1);
        this.hintLayer.strokeRoundedRect(sx - this.cell / 2 + 2, sy - this.cell / 2 + 2, this.cell - 4, this.cell - 4, 9);
      }
    }
    this.hintLayer.setAlpha(1);
    this.hintTween = this.scene.tweens.add({
      targets: this.hintLayer, alpha: 0.35, duration: 500, yoyo: true, repeat: -1, ease: "Sine.easeInOut",
    });
  }

  clearMatchHints() {
    this.hintTween?.remove();
    this.hintTween = null;
    this.hintLayer.clear();
  }

  /** Brief flash over cells (green for a match by default). */
  flashCells(cells, color = COLORS.matchGood) {
    const g = this.scene.add.graphics().setDepth(4);
    g.fillStyle(color, 0.75);
    for (const c of cells) {
      const { sx, sy } = this.toScreen(c.x, c.y);
      g.fillRoundedRect(sx - this.cell / 2, sy - this.cell / 2, this.cell, this.cell, 10);
    }
    this.scene.tweens.add({ targets: g, alpha: 0, duration: 700, ease: "Quad.easeIn", onComplete: () => g.destroy() });
  }

  // ---------- clearing + refilling after a match ----------

  /** Shrink and remove the sprites of matched pieces. */
  removePieces(ids) {
    for (const id of ids) {
      const g = this.sprites.get(id);
      if (!g) continue;
      this.sprites.delete(id);
      this.scene.tweens.add({ targets: g, scale: 0, alpha: 0, duration: 160, ease: "Quad.easeIn", onComplete: () => g.destroy() });
    }
  }

  /** Create sprites for new pieces, parked above the board (hidden by the mask). */
  spawnPieces(spawned) {
    for (const { piece, x, startY } of spawned) {
      const g = createPieceSprite(this.scene, piece.type, this.cell);
      const { sx, sy } = this.toScreen(x, startY);
      g.setPosition(sx, sy);
      this.piecesLayer.add(g);
      this.sprites.set(piece.id, g);
    }
  }

  /** Let every sprite fall to its spot on the board. Calls onComplete when all have landed. */
  settle(board, onComplete) {
    // T's stay put — draw them on top so falling pieces pass behind them
    for (const row of board.cells) {
      for (const piece of row) {
        if (piece.type === "T" || piece.type === "berry") this.piecesLayer.bringToTop(this.sprites.get(piece.id));
      }
    }

    let remaining = 0;
    const done = () => {
      remaining -= 1;
      if (remaining === 0) onComplete();
    };
    for (const [id, g] of this.sprites) {
      const pos = findPiece(board, id);
      const { sx, sy } = this.toScreen(pos.x, pos.y);
      if (g.x === sx && g.y === sy) continue;
      remaining += 1;
      const cellsToFall = Math.abs(sy - g.y) / this.step;
      this.scene.tweens.add({
        targets: g, x: sx, y: sy,
        duration: 220 + 70 * cellsToFall,
        ease: "Bounce.easeOut",
        onComplete: done,
      });
    }
    if (remaining === 0) onComplete();
  }

  // ---------- move animation ----------

  /**
   * Animate from oldBoard to newBoard after a move in `direction`.
   * Tweens start from wherever sprites currently are (so a drag flows into it).
   * Pieces that wrap slide off one edge and back in from the other.
   */
  animateMove(oldBoard, newBoard, direction, onComplete) {
    const { dx, dy } = DIRECTIONS[direction];
    let remaining = 0;
    const done = () => {
      remaining -= 1;
      if (remaining === 0) onComplete();
    };

    for (const [id, g] of this.sprites) {
      const from = findPiece(oldBoard, id);
      const to = findPiece(newBoard, id);
      if (from.x === to.x && from.y === to.y) continue;

      remaining += 1;
      const end = this.toScreen(to.x, to.y);
      const wrapped = Math.abs(to.x - from.x) > 1 || Math.abs(to.y - from.y) > 1;

      if (!wrapped) {
        this.scene.tweens.add({ targets: g, x: end.sx, y: end.sy, duration: MOVE_DURATION, ease: "Quad.easeInOut", onComplete: done });
      } else {
        // Slide out past the edge, jump to just outside the far edge, slide in.
        const out = this.toScreen(from.x + dx, from.y + dy);
        const back = this.toScreen(to.x - dx, to.y - dy);
        this.scene.tweens.add({
          targets: g, x: out.sx, y: out.sy, duration: MOVE_DURATION / 2, ease: "Quad.easeIn",
          onComplete: () => {
            g.setPosition(back.sx, back.sy);
            this.scene.tweens.add({ targets: g, x: end.sx, y: end.sy, duration: MOVE_DURATION / 2, ease: "Quad.easeOut", onComplete: done });
          },
        });
      }
    }

    if (remaining === 0) onComplete();
  }
}
