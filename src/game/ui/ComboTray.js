// The tray of combos under the board. Draws each combo small, and handles the
// visuals of picking one up / returning it / swapping in a new one.

import { CELL_SIZE, CELL_GAP, COLORS, GAME_WIDTH } from "../config.js";
import { shapeBounds } from "../logic/Combos.js";
import { createPieceSprite } from "./PieceArt.js";
import { SHADES, followBackdrop, tone } from "./Backdrop.js";

const MAX_TRAY_SCALE = 0.36;
const MARGIN = 16;

export default class ComboTray {
  constructor(scene, combos, top, height, cell = CELL_SIZE) {
    this.scene = scene;
    this.cell = cell; // dragged combos are drawn at the board's cell size
    this.step = cell + CELL_GAP;
    this.items = new Map(); // combo id → { combo, container, home, slot, trayScale }

    // the tray takes the backdrop's colour, darkened (ui/Backdrop.js), like every panel
    const bg = scene.add.graphics();
    followBackdrop(scene, (color) => {
      if (!bg.scene) return;
      bg.clear().fillStyle(tone(color, SHADES.card), 1).fillRoundedRect(MARGIN, top, GAME_WIDTH - MARGIN * 2, height, 16);
      bg.lineStyle(2, 0x000000, 0.8).strokeRoundedRect(MARGIN, top, GAME_WIDTH - MARGIN * 2, height, 16);
    });

    // Up to 4 combos sit in one row; more wrap onto two rows
    const cols = combos.length <= 4 ? combos.length : Math.ceil(combos.length / 2);
    const rows = Math.ceil(combos.length / cols);
    const slotW = (GAME_WIDTH - MARGIN * 2) / cols;
    const slotH = height / rows;
    this.slots = combos.map((_, i) => ({
      x: MARGIN + slotW * (i % cols),
      y: top + slotH * Math.floor(i / cols),
      w: slotW,
      h: slotH,
    }));

    combos.forEach((combo, i) => this.addItem(combo, i));
  }

  /** Draw a combo into tray slot `index`. */
  addItem(combo, index) {
    const slot = this.slots[index];
    const home = { x: slot.x + slot.w / 2, y: slot.y + slot.h / 2 };
    const { w, h } = shapeBounds(combo);
    // Shrink big shapes so they fit their slot
    const trayScale = Math.min(MAX_TRAY_SCALE, (slot.w - 14) / (w * this.step), (slot.h - 14) / (h * this.step));

    const container = this.scene.add.container(home.x, home.y).setScale(trayScale).setDepth(5);
    for (const cell of combo.cells) {
      const g = createPieceSprite(this.scene, cell.type, this.cell);
      const local = this.cellLocal({ combo }, cell);
      g.setPosition(local.x, local.y);
      container.add(g);
    }

    const item = { combo, container, home, slot, trayScale };
    this.items.set(combo.id, item);
    return item;
  }

  /** The combo whose slot contains the point, or null. */
  hitTest(px, py) {
    for (const item of this.items.values()) {
      const s = item.slot;
      if (px >= s.x && px <= s.x + s.w && py >= s.y && py <= s.y + s.h) return item;
    }
    return null;
  }

  /** Position of a block inside its combo's container, at full size. */
  cellLocal(item, cell) {
    const { w, h } = shapeBounds(item.combo);
    return { x: (cell.dx - (w - 1) / 2) * this.step, y: (cell.dy - (h - 1) / 2) * this.step };
  }

  /** The block of the combo closest to a screen point (the one the finger grabbed). */
  nearestCell(item, px, py) {
    const { container } = item;
    const lx = (px - container.x) / container.scale;
    const ly = (py - container.y) / container.scale;
    let best = null;
    let bestDist = Infinity;
    for (const cell of item.combo.cells) {
      const p = this.cellLocal(item, cell);
      const d = (p.x - lx) ** 2 + (p.y - ly) ** 2;
      if (d < bestDist) {
        bestDist = d;
        best = cell;
      }
    }
    return best;
  }

  returnHome(item) {
    item.container.setDepth(5);
    this.scene.tweens.add({
      targets: item.container,
      x: item.home.x,
      y: item.home.y,
      scale: item.trayScale,
      duration: 200,
      ease: "Quad.easeOut",
    });
  }

  /** Remove a matched combo and pop a new one into the same slot. */
  replace(item, newCombo, index) {
    this.items.delete(item.combo.id);
    this.scene.tweens.add({
      targets: item.container,
      scale: 0,
      alpha: 0,
      duration: 220,
      ease: "Back.easeIn",
      onComplete: () => item.container.destroy(),
    });

    const fresh = this.addItem(newCombo, index);
    fresh.container.setScale(0);
    this.scene.tweens.add({
      targets: fresh.container,
      scale: fresh.trayScale,
      duration: 280,
      delay: 260,
      ease: "Back.easeOut",
    });
  }
}
