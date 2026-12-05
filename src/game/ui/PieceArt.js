// Placeholder art for the four pieces. Each type has its own SHAPE and colour,
// so they're distinguishable without relying on colour alone.
// Replace this file when real artwork exists — nothing else depends on it.

import { COLORS } from "../config.js";

/** Draw a piece of `type` centred at (0, 0) into a Phaser Graphics object. */
export function drawPiece(g, type, size) {
  const r = size * 0.32;
  const color = COLORS.pieces[type];
  g.clear();

  // Tile behind the symbol
  g.fillStyle(0x2a241b, 1);
  g.fillRoundedRect(-size / 2, -size / 2, size, size, 10);

  g.lineStyle(size * 0.13, color, 1);

  switch (type) {
    case "X":
      g.lineBetween(-r, -r, r, r);
      g.lineBetween(-r, r, r, -r);
      break;
    case "O":
      g.strokeCircle(0, 0, r);
      break;
    case "L":
      g.beginPath();
      g.moveTo(-r * 0.6, -r);
      g.lineTo(-r * 0.6, r);
      g.lineTo(r, r);
      g.strokePath();
      break;
    case "T":
      // Anchored tile: a T on a slightly lighter tile with a ring, so it reads as "fixed"
      g.lineStyle(3, color, 0.5);
      g.strokeRoundedRect(-size / 2 + 4, -size / 2 + 4, size - 8, size - 8, 8);
      g.lineStyle(size * 0.13, color, 1);
      g.lineBetween(-r, -r * 0.8, r, -r * 0.8);
      g.lineBetween(0, -r * 0.8, 0, r);
      break;
    case "V":
      g.beginPath();
      g.moveTo(-r, -r * 0.8);
      g.lineTo(0, r);
      g.lineTo(r, -r * 0.8);
      g.strokePath();
      break;
  }
}
