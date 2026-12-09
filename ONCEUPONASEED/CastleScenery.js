// CastleCrawl's drawn scenery: each floor's room (the halls and the talking
// scenes stand in front of it) and the storybook's castle, drawn in code.

import Phaser from "phaser";
import { GAME_WIDTH as W } from "../src/game/config.js";

const rnd = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

/**
 * A floor's room between y = top and y = bottom: stone walls, its floor and
 * a few things that make it that floor (moss, ovens, a bed, windows, straw).
 */
export function drawRoom(scene, level, top, bottom, depth = 0) {
  const g = scene.add.graphics().setDepth(depth);
  const r = rnd(level * 977);
  const h = bottom - top;
  const floors = [0x2c3326, 0x6a4a30, 0x5a2a44, 0x3a3f4a, 0x5a3a1a];
  const walls = [0x232b20, 0x3a2a20, 0x2e1a34, 0x262a34, 0x3a2016];
  g.fillStyle(floors[level - 1], 1).fillRect(0, top, W, h);
  // flagstones / tiles / carpet
  if (level === 2) {
    for (let y = top; y < bottom; y += 40) for (let x = 0; x < W; x += 40) {
      g.fillStyle(((x + y) / 40) % 2 ? 0xd8cfc0 : 0x8a6a4a, 0.35).fillRect(x, y, 40, 40);
    }
  } else if (level === 3) {
    g.fillStyle(0x8a2a50, 1).fillRect(40, top + 20, W - 80, h - 40);
    g.lineStyle(4, 0xe8b84a, 0.8).strokeRect(52, top + 32, W - 104, h - 64);
    for (let y = top + 60; y < bottom - 40; y += 70) g.fillStyle(0xe8b84a, 0.25).fillCircle(W / 2, y, 14);
  } else {
    for (let y = top; y < bottom; y += 34) {
      const off = ((y - top) / 34) % 2 ? 0 : 26;
      for (let x = -off; x < W; x += 52) {
        g.lineStyle(2, 0x000000, 0.25).strokeRect(x + 1, y + 1, 50, 32);
      }
    }
  }
  // the side walls
  g.fillStyle(walls[level - 1], 1).fillRect(0, top, 26, h).fillRect(W - 26, top, 26, h);
  for (let y = top; y < bottom; y += 22) {
    g.lineStyle(1.5, 0x000000, 0.35).strokeRect(2, y, 22, 22).strokeRect(W - 24, y, 22, 22);
  }
  // torches on the walls
  for (let y = top + 60; y < bottom - 40; y += 180) {
    for (const x of [13, W - 13]) {
      g.fillStyle(0x5a3a1a, 1).fillRect(x - 3, y, 6, 16);
      const flame = scene.add.ellipse(x, y - 4, 12, 18, 0xffa030, 0.95).setDepth(depth + 1);
      scene.add.ellipse(x, y - 2, 6, 10, 0xfff0a0, 1).setDepth(depth + 1);
      scene.tweens.add({ targets: flame, scaleY: 1.25, scaleX: 0.85, duration: 220 + r() * 160, yoyo: true, repeat: -1 });
      const glow = scene.add.circle(x, y, 46, 0xffa030, 0.08).setDepth(depth);
      scene.tweens.add({ targets: glow, alpha: 0.04, duration: 400, yoyo: true, repeat: -1 });
    }
  }
  // what makes each floor itself
  if (level === 1) { // moss and puddles
    for (let k = 0; k < 18; k++) {
      const x = 30 + r() * (W - 60), y = top + r() * h;
      g.fillStyle(0x4f8a3a, 0.35 + r() * 0.3).fillEllipse(x, y, 30 + r() * 50, 12 + r() * 18);
    }
    for (let k = 0; k < 6; k++) g.fillStyle(0x1a2a3a, 0.5).fillEllipse(30 + r() * (W - 60), top + r() * h, 40, 14);
    for (let k = 0; k < 8; k++) { // vines down the walls
      const x = r() < 0.5 ? 6 + r() * 16 : W - 22 + r() * 16, y = top + r() * h;
      g.lineStyle(3, 0x3f7a2a, 0.9).beginPath().moveTo(x, y).lineTo(x + 4, y + 30).lineTo(x - 2, y + 60).strokePath();
    }
  } else if (level === 2) { // ovens and crumbs
    for (const x of [70, W - 70]) {
      g.fillStyle(0x4a3a30, 1).fillRoundedRect(x - 40, top + 6, 80, 54, 10);
      g.fillStyle(0xff7a2a, 0.9).fillRoundedRect(x - 24, top + 24, 48, 26, 8);
    }
    for (let k = 0; k < 30; k++) g.fillStyle(0xf0c27a, 0.6).fillCircle(30 + r() * (W - 60), top + r() * h, 2 + r() * 3);
  } else if (level === 3) { // the royal bed
    g.fillStyle(0x6a1a3a, 1).fillRoundedRect(W / 2 - 80, top + 6, 160, 64, 12);
    g.fillStyle(0xf4e4c1, 1).fillRoundedRect(W / 2 - 70, top + 12, 60, 24, 8).fillRoundedRect(W / 2 + 10, top + 12, 60, 24, 8);
  } else if (level === 4) { // windows of night sky
    for (let y = top + 70; y < bottom - 60; y += 200) for (const x of [56, W - 56]) {
      g.fillStyle(0x0a0e24, 1).fillRoundedRect(x - 16, y, 32, 56, { tl: 16, tr: 16, bl: 0, br: 0 });
      g.fillStyle(0xffffff, 0.8).fillCircle(x - 4, y + 18, 1.5).fillCircle(x + 6, y + 34, 1.2);
    }
  } else if (level === 5) { // straw, bones and embers
    for (let k = 0; k < 60; k++) {
      const x = 30 + r() * (W - 60), y = top + r() * h, a = r() * Math.PI;
      g.lineStyle(2, 0xd8a840, 0.5).beginPath().moveTo(x, y).lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16).strokePath();
    }
    for (let k = 0; k < 14; k++) {
      const e = scene.add.circle(30 + r() * (W - 60), top + r() * h, 2, 0xff7a2a, 0.9).setDepth(depth + 1);
      scene.tweens.add({ targets: e, y: e.y - 40, alpha: 0, duration: 1600 + r() * 1400, repeat: -1, delay: r() * 1500 });
    }
  }
  return g;
}

/** The storybook's castle: walls, towers with pointed roofs, a gate and one very tall tower. */
export function drawCastle(scene, cx, baseY, s = 1, { night = false, depth = 0 } = {}) {
  const g = scene.add.graphics().setDepth(depth);
  const stone = night ? 0x6a6a80 : 0xb8b0a0, dark = night ? 0x4a4a5c : 0x8a8274, roof = night ? 0x5a2a4a : 0xb8384a;
  const rect = (x, y, w, h, c) => g.fillStyle(c, 1).fillRect(cx + x * s, baseY + y * s, w * s, h * s);
  const roofTri = (x, y, w, h) => g.fillStyle(roof, 1).fillTriangle(cx + x * s, baseY + y * s, cx + (x + w) * s, baseY + y * s, cx + (x + w / 2) * s, baseY + (y - h) * s);
  const crenels = (x, y, w) => { for (let k = 0; k < w; k += 12) rect(x + k, y - 8, 7, 8, stone); };
  // the tall tower (where the princess is kept)
  rect(-22, -260, 44, 260, dark); roofTri(-30, -260, 60, 60);
  g.fillStyle(0xffe680, 1).fillRect(cx - 7 * s, baseY - 230 * s, 14 * s, 20 * s);
  // the main wall and keep
  rect(-110, -90, 220, 90, stone); crenels(-110, -90, 220);
  rect(-60, -150, 120, 60, stone); crenels(-60, -150, 120);
  // side towers
  for (const x of [-140, 100]) { rect(x, -140, 40, 140, dark); roofTri(x - 6, -140, 52, 46); }
  // the gate
  g.fillStyle(0x3a2a1a, 1).fillRoundedRect(cx - 22 * s, baseY - 54 * s, 44 * s, 54 * s, { tl: 22 * s, tr: 22 * s, bl: 0, br: 0 });
  g.lineStyle(2 * s, 0x1a120a, 1);
  for (let k = -16; k <= 16; k += 8) g.lineBetween(cx + k * s, baseY - 50 * s, cx + k * s, baseY);
  // windows
  for (const x of [-80, -40, 30, 70]) g.fillStyle(night ? 0xffe680 : 0x3a3a4a, 1).fillRect(cx + x * s, baseY - 70 * s, 10 * s, 16 * s);
  // flags
  for (const x of [-114, 126, 0]) {
    const top = x === 0 ? -320 : -186;
    g.lineStyle(2 * s, 0x3a2a1a, 1).lineBetween(cx + x * s, baseY + top * s, cx + x * s, baseY + (top + 26) * s);
    g.fillStyle(0xf2d16b, 1).fillTriangle(cx + x * s, baseY + top * s, cx + (x + 20) * s, baseY + (top + 6) * s, cx + x * s, baseY + (top + 12) * s);
  }
  return g;
}

/** Rolling hills and a sky (day or night) for the storybook pages. */
export function drawLandscape(scene, x, y, w, h, { night = false, depth = 0 } = {}) {
  const g = scene.add.graphics().setDepth(depth);
  g.fillGradientStyle(night ? 0x141a3a : 0x8fd0f2, night ? 0x141a3a : 0x8fd0f2, night ? 0x3a2a5a : 0xf2e2c0, night ? 0x3a2a5a : 0xf2e2c0, 1);
  g.fillRect(x, y, w, h);
  if (night) {
    const r = rnd(7);
    for (let k = 0; k < 30; k++) g.fillStyle(0xffffff, 0.5 + r() * 0.5).fillCircle(x + r() * w, y + r() * h * 0.6, 0.8 + r() * 1.2);
    g.fillStyle(0xfff6d0, 1).fillCircle(x + w * 0.8, y + h * 0.18, 18);
  } else {
    g.fillStyle(0xfff2a0, 1).fillCircle(x + w * 0.82, y + h * 0.16, 20);
  }
  g.fillStyle(night ? 0x24402a : 0x6ab04a, 1).fillEllipse(x + w * 0.25, y + h, w * 0.9, h * 0.5);
  g.fillStyle(night ? 0x2e5034 : 0x7cc05a, 1).fillEllipse(x + w * 0.8, y + h, w * 0.8, h * 0.42);
  return g;
}

/** A soft, shimmering "astral" look for the witch's projection: see-through, bobbing and glowing. */
export function astral(scene, img) {
  img.setAlpha(0.72).setTint(0x9be8ff);
  const glow = scene.add.circle(img.x, img.y, img.displayWidth * 0.62, 0x9be8ff, 0.18).setDepth(img.depth - 1);
  scene.tweens.add({ targets: [img, glow], y: img.y - 10, duration: 1300, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  scene.tweens.add({ targets: img, alpha: 0.5, duration: 700, yoyo: true, repeat: -1 });
  scene.tweens.add({ targets: glow, scale: 1.15, alpha: 0.08, duration: 900, yoyo: true, repeat: -1 });
  const sparkle = scene.time.addEvent({
    delay: 180, loop: true, callback: () => {
      if (!img.active) return sparkle.remove();
      const s = scene.add.circle(img.x + Phaser.Math.Between(-40, 40), img.y + Phaser.Math.Between(-40, 40), Phaser.Math.Between(1, 3), 0xdffaff, 0.9).setDepth(img.depth + 1);
      scene.tweens.add({ targets: s, y: s.y - 30, alpha: 0, duration: 900, onComplete: () => s.destroy() });
    },
  });
  img.once("destroy", () => { glow.destroy(); sparkle.remove(); });
  return glow;
}
