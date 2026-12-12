// The places inside each timeline: as Heather moves through a world, the backdrop changes with her
// (the story's place, and the mini-game played there: def.inside). Drawn shapes only, like Scenery.js.
//
// Each area: draw(g, { groundY, top, props, look }). "Full" areas paint the whole screen (an inside);
// the others keep the world's sky and draw their own ground.

import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";

const rnd = (a, b) => a + Math.random() * (b - a);
const range = (n) => Array.from({ length: n }, (_, k) => k);
const glow = (g, x, y, r, color, alpha = 0.25) => { for (let k = 4; k >= 1; k--) g.fillStyle(color, alpha / k).fillCircle(x, y, r * (1 + k * 0.35)); };
const stars = (g, top, bottom, n = 60) => { for (let k = 0; k < n; k++) g.fillStyle(0xffffff, rnd(0.3, 0.9)).fillCircle(rnd(0, W), rnd(top, bottom), rnd(0.6, 1.8)); };
const floor = (g, gy, color) => { if (gy < H) g.fillStyle(color, 1).fillRect(0, gy, W, H - gy); };
const fill = (g, top, color) => g.fillStyle(color, 1).fillRect(0, top, W, H - top);
const grad = (g, top, a, b) => g.fillGradientStyle(a, a, b, b, 1).fillRect(0, top, W, H - top);
const bricks = (g, top, bottom, a, b, w = 60, h = 30, alpha = 1) => {
  for (let y = top, row = 0; y < bottom; y += h, row++) for (let x = -(row % 2) * (w / 2); x < W; x += w) g.fillStyle(row % 3 ? a : b, alpha).fillRect(x + 2, y + 2, w - 4, h - 4);
};
const torch = (g, x, y, color = 0xff8a2a) => {
  glow(g, x, y - 14, 40, color, 0.3);
  g.fillStyle(0x3a2410, 1).fillRect(x - 3, y - 6, 6, 22).fillStyle(color, 1).fillEllipse(x, y - 14, 12, 18).fillStyle(0xffe680, 1).fillEllipse(x, y - 11, 6, 10);
};
const awning = (g, x, y, w, a, b) => { for (let k = 0; k < 6; k++) g.fillStyle(k % 2 ? a : b, 1).fillTriangle(x + (k * w) / 6, y, x + ((k + 1) * w) / 6, y, x + ((k + 0.5) * w) / 6, y + 16).fillRect(x + (k * w) / 6, y - 14, w / 6, 14); };
const crowd = (g, x0, x1, y0, y1, colors, alpha = 0.8) => { for (let y = y0; y < y1; y += 12) for (let x = x0 + (y % 24 ? 6 : 0); x < x1; x += 12) g.fillStyle(colors[Math.floor(Math.random() * colors.length)], alpha).fillCircle(x + rnd(-2, 2), y, 4); };
const cracks = (g, n, top, bottom, color, alpha) => { for (let k = 0; k < n; k++) { let x = rnd(0, W), y = rnd(top, bottom); for (let s = 0; s < 4; s++) { const nx = x + rnd(-20, 20), ny = y + rnd(6, 22); g.lineStyle(2, color, alpha).lineBetween(x, y, nx, ny); x = nx; y = ny; } } };
const icicles = (g, y, color = 0xd8f4ff) => { for (let x = 6; x < W; x += rnd(14, 26)) { const l = rnd(18, 60); g.fillStyle(color, 0.9).fillTriangle(x - 6, y, x + 6, y, x, y + l); } };

export const AREAS = {
  // ---------------------------------------------------------------- 1 Ancient Egypt
  /** The pyramid's great stone door, the sandstorm howling behind. */
  "pyramid-door": { n: 1, draw(g, { groundY: gy, top }) {
    const base = gy;
    g.fillStyle(0xd8a858, 1).fillTriangle(-120, base, W / 2, top + 120, W + 120, base);
    g.fillStyle(0xb88838, 1).fillTriangle(W / 2, top + 120, W + 120, base, W / 2 + 40, base);
    for (let k = 1; k < 14; k++) { const y = top + 120 + ((base - top - 120) * k) / 14, half = ((W / 2 + 120) * k) / 14; g.lineStyle(2, 0x8a6020, 0.35).lineBetween(W / 2 - half, y, W / 2 + half, y); }
    // the door: a dark slab in a carved frame, a scarab above
    const dw = 130, dh = 190, dx = W / 2 - dw / 2, dy = base - dh;
    g.fillStyle(0x8a6428, 1).fillRect(dx - 16, dy - 20, dw + 32, dh + 20).fillStyle(0x4a3010, 1).fillRect(dx, dy, dw, dh);
    g.lineStyle(3, 0xffd24a, 0.6).strokeRect(dx + 10, dy + 10, dw - 20, dh - 20);
    g.fillStyle(0x2a8a8a, 0.9).fillEllipse(W / 2, dy - 34, 46, 30).fillStyle(0xffd24a, 1).fillCircle(W / 2, dy - 52, 8);
    g.lineStyle(4, 0x2a8a8a, 0.9).lineBetween(W / 2 - 22, dy - 34, W / 2 - 44, dy - 44).lineBetween(W / 2 + 22, dy - 34, W / 2 + 44, dy - 44);
    floor(g, gy, 0xe8c078);
    // blowing sand
    for (let k = 0; k < 40; k++) { const x = rnd(-40, W), y = rnd(top + 100, H); g.lineStyle(2, 0xfff0c8, rnd(0.15, 0.45)).lineBetween(x, y, x + rnd(30, 80), y + rnd(-4, 4)); }
  } },

  // ---------------------------------------------------------------- 2 Monster World
  /** The roaring monster street market. */
  "monster-market": { n: 2, draw(g, { groundY: gy, top }) {
    stars(g, top, gy - 200, 40);
    g.fillStyle(0xc8ff8a, 1).fillCircle(80, top + 190, 26); glow(g, 80, top + 190, 40, 0xb8ff7a, 0.3);
    // crooked houses
    for (const [x, w, h, tilt] of [[0, 80, 260, 6], [70, 90, 220, -8], [150, 70, 280, 4], [220, 90, 240, -5], [300, 100, 270, 7]]) {
      g.fillStyle(0x24163a, 1).fillPoints([{ x, y: gy }, { x: x + tilt, y: gy - h }, { x: x + w + tilt, y: gy - h + 10 }, { x: x + w, y: gy }], true);
      g.fillStyle(0x3a2458, 1).fillTriangle(x + tilt - 6, gy - h, x + w + tilt + 6, gy - h + 10, x + w / 2 + tilt, gy - h - 40);
      for (let j = 0; j < 3; j++) g.fillStyle(0xffd24a, 0.8).fillRect(x + 14 + (j % 2) * 34, gy - h + 40 + j * 54, 14, 18);
    }
    // stalls with striped awnings, lanterns strung between
    for (const [x, a, b] of [[10, 0xd23a4a, 0xf0e0c0], [140, 0x6a3ab8, 0xc8ff8a], [270, 0xe87a2a, 0x2a2438]]) {
      g.fillStyle(0x5a3a2a, 1).fillRect(x, gy - 46, 110, 46).fillRect(x + 4, gy - 110, 6, 64).fillRect(x + 100, gy - 110, 6, 64);
      awning(g, x - 4, gy - 110, 118, a, b);
      for (let k = 0; k < 5; k++) g.fillStyle([0x8aff5a, 0xff6a9a, 0xffd24a][k % 3], 1).fillCircle(x + 16 + k * 20, gy - 52, 7);
    }
    g.lineStyle(2, 0x1a1028, 1).lineBetween(0, gy - 170, W, gy - 150);
    for (let k = 0; k < 9; k++) { const x = 20 + k * 44, y = gy - 168 + k * 2.2; glow(g, x, y + 8, 12, 0xffa040, 0.3); g.fillStyle(0xff8a2a, 1).fillEllipse(x, y + 8, 12, 14); }
    floor(g, gy, 0x2a2438);
    if (gy < H) for (let k = 0; k < 40; k++) g.fillStyle(0x4a4458, 0.6).fillEllipse(rnd(0, W), rnd(gy + 6, H), rnd(12, 20), rnd(6, 9));
  } },

  /** Under the coliseum: a dripping brick sewer with a slime channel. */
  sewer: { n: 2, full: true, draw(g, { groundY: gy, top }) {
    fill(g, top, 0x14201a);
    bricks(g, top, H, 0x2a3a2a, 0x223222, 56, 28);
    // the great arch of the tunnel and its dark mouth
    g.fillStyle(0x0a120c, 1).fillEllipse(W / 2, top + 420, 330, 420);
    g.lineStyle(12, 0x3a4a3a, 1).strokeEllipse(W / 2, top + 420, 330, 420);
    // pipes along the walls, dripping
    for (const [y, c] of [[top + 170, 0x6a7a5a], [top + 260, 0x8a5a3a]]) { g.fillStyle(c, 1).fillRect(0, y, W, 14).fillStyle(0x000000, 0.25).fillRect(0, y + 10, W, 4); for (let x = 30; x < W; x += 90) g.fillStyle(c, 1).fillRect(x, y - 4, 10, 22); }
    for (let k = 0; k < 10; k++) g.fillStyle(0x8aff5a, 0.6).fillEllipse(rnd(0, W), rnd(top + 190, top + 300), 4, 7);
    // the slime channel
    const wy = Math.min(gy, H - 120);
    g.fillStyle(0x2a5a1a, 1).fillRect(0, wy, W, H - wy);
    for (let k = 0; k < 20; k++) g.fillStyle(0x8aff5a, rnd(0.15, 0.35)).fillEllipse(rnd(0, W), rnd(wy + 8, H), rnd(20, 60), 5);
    g.fillStyle(0x3a4a3a, 1).fillRect(0, wy - 10, W, 12);
  } },

  /** The monster coliseum: tiers of glowing monster eyes, torches and a sand floor. */
  "monster-arena": { n: 2, draw(g, { groundY: gy, top }) {
    stars(g, top, top + 200, 30);
    g.fillStyle(0xc8ff8a, 1).fillCircle(W - 60, top + 180, 22);
    const sy = gy - 230;
    g.fillStyle(0x2a1a3a, 1).fillRect(0, sy, W, gy - sy);
    for (let t = 0; t < 4; t++) {
      const y = sy + t * 54;
      g.fillStyle(t % 2 ? 0x3a2450 : 0x321e48, 1).fillRect(0, y, W, 54);
      for (let x = 8; x < W; x += 16) if (Math.random() < 0.7) g.fillStyle(0xffe02a, 0.8).fillCircle(x + rnd(-3, 3), y + 22, 2.2).fillCircle(x + 5 + rnd(-3, 3), y + 22, 2.2); // (monster eyes)
    }
    for (const x of [30, W / 2, W - 30]) { g.fillStyle(0x4a3a5a, 1).fillRect(x - 10, sy - 40, 20, 40); torch(g, x, sy - 44, 0x8aff5a); }
    g.fillStyle(0x1a1028, 1).fillRect(0, gy - 16, W, 16);
    floor(g, gy, 0xc8a878);
    if (gy < H) for (let k = 0; k < 20; k++) g.fillStyle(0xa88858, 0.5).fillEllipse(rnd(0, W), rnd(gy + 8, H), rnd(10, 30), 5);
  } },

  // ---------------------------------------------------------------- 3 Mirror Dimension
  /** A floating courtyard ringed with warped mirrors. */
  "mirror-court": { n: 3, draw(g, { groundY: gy, top }) {
    stars(g, top, gy, 40);
    for (let k = 0; k < 7; k++) {
      const a = Math.PI + (k / 6) * Math.PI, x = W / 2 + Math.cos(a) * 180, y = gy - 80 + Math.sin(a) * 130, s = 0.7 + Math.random() * 0.5;
      g.fillStyle(0x8a7a5a, 1).fillEllipse(x, y, 54 * s, 96 * s);
      g.fillGradientStyle(0x9aa8c8, 0x3a4a6a, 0x6a7898, 0x2a3450, 1).fillEllipse(x, y, 44 * s, 86 * s);
      g.lineStyle(2, 0xffffff, 0.4).lineBetween(x - 8 * s, y - 30 * s, x + 4 * s, y + 30 * s);
    }
    // the floating island of floor
    g.fillStyle(0x3a3a5a, 1).fillPoints([{ x: -20, y: gy }, { x: W + 20, y: gy }, { x: W - 60, y: gy + 60 }, { x: W / 2, y: gy + 110 }, { x: 60, y: gy + 60 }], true);
    if (gy < H) { g.fillStyle(0xe8e0f0, 1).fillRect(0, gy, W, H - gy); for (let y = gy; y < H; y += 40) for (let x = (y / 40) % 2 ? 0 : 40; x < W; x += 80) g.fillStyle(0x2a2440, 1).fillRect(x, y, 40, 40); }
  } },

  /** The spinning prism chamber: beams of split light and upside-down stairs. */
  prism: { n: 3, full: true, draw(g, { top }) {
    grad(g, top, 0x0a0818, 0x1a1030);
    const colors = [0xff4a4a, 0xffa02a, 0xffe02a, 0x4aff7a, 0x4ab8ff, 0x9a6aff];
    for (const [x, y] of [[90, top + 260], [W - 80, top + 480]]) {
      colors.forEach((c, k) => g.lineStyle(6, c, 0.35).lineBetween(x, y, x + (k - 2.5) * 90 + (x < W / 2 ? 200 : -200), y + 500));
      g.fillStyle(0xe8f0ff, 0.85).fillTriangle(x - 30, y + 26, x + 30, y + 26, x, y - 26);
    }
    // stairs that go every which way
    for (const [x, y, flip] of [[40, top + 150, 1], [W - 140, top + 210, -1], [120, top + 600, 1]]) for (let k = 0; k < 5; k++) g.fillStyle(0x6a6a9a, 0.8).fillRect(x + k * 20, y + flip * k * 14, 22, 8);
    stars(g, top, H, 40);
  } },

  /** The Grand Kaleidoscope: a turning wheel of coloured glass round the Shard of Truth. */
  kaleido: { n: 3, full: true, draw(g, { top }) {
    fill(g, top, 0x0c0a1a);
    const cx = W / 2, cy = top + 380, colors = [0xd23a4a, 0x2a8ad8, 0xffd24a, 0x4ad88a, 0xb86aff, 0xff8ad8];
    for (let ring = 4; ring >= 1; ring--) for (let k = 0; k < 12; k++) {
      const a0 = (k / 12) * Math.PI * 2 + ring * 0.13, a1 = ((k + 1) / 12) * Math.PI * 2 + ring * 0.13, r = ring * 80;
      g.fillStyle(colors[(k + ring) % colors.length], 0.22 + ring * 0.03).fillTriangle(cx, cy, cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r);
    }
    for (let k = 0; k < 24; k++) { const x = rnd(0, W), y = rnd(top + 120, H), s = rnd(6, 14); g.fillStyle(colors[k % 6], 0.5).fillTriangle(x, y - s, x + s * 0.6, y + s * 0.5, x - s * 0.5, y + s * 0.3); }
    glow(g, cx, cy, 30, 0xffffff, 0.35);
  } },

  // ---------------------------------------------------------------- 4 Ancient Rome
  /** The busiest market in Rome: stalls, amphorae and fruit. */
  "rome-market": { n: 4, draw(g, { groundY: gy, top }) {
    g.fillStyle(0xfff4d0, 1).fillCircle(60, top + 180, 26);
    // houses with terracotta roofs behind
    for (let x = -10; x < W; x += 80) { const h = rnd(140, 220); g.fillStyle([0xe8c8a0, 0xf0d8b8, 0xd8b088][Math.floor(x / 80) % 3], 1).fillRect(x, gy - h, 76, h); g.fillStyle(0xb8582a, 1).fillTriangle(x - 6, gy - h, x + 82, gy - h, x + 38, gy - h - 30); g.fillStyle(0x6a4a2a, 0.7).fillRect(x + 26, gy - h + 40, 22, 30); }
    for (const [x, a] of [[0, 0xd23a4a], [130, 0x2a6ab8], [260, 0x2a8a3a]]) {
      g.fillStyle(0x8a5a2a, 1).fillRect(x + 6, gy - 44, 116, 44).fillRect(x + 8, gy - 104, 5, 60).fillRect(x + 114, gy - 104, 5, 60);
      awning(g, x + 2, gy - 104, 124, a, 0xf8f0e0);
      for (let k = 0; k < 5; k++) g.fillStyle([0xff8a2a, 0x8a2a8a, 0xffe02a, 0x6ac83a][k % 4], 1).fillCircle(x + 20 + k * 22, gy - 50, 7);
    }
    for (const x of [124, 254]) { g.fillStyle(0xc8784a, 1).fillEllipse(x, gy - 14, 22, 30).fillRect(x - 4, gy - 34, 8, 8); }
    floor(g, gy, 0xc8b898);
    if (gy < H) for (let k = 0; k < 40; k++) g.fillStyle(0x8a7a6a, 0.35).fillEllipse(rnd(0, W), rnd(gy + 8, H), rnd(10, 18), rnd(5, 8));
  } },

  /** At the Colosseum gates: great arches, banners and racks of armour. */
  "colosseum-gates": { n: 4, draw(g, { groundY: gy, top }) {
    const wy = gy - 330;
    g.fillStyle(0xd8c098, 1).fillRect(0, wy, W, gy - wy);
    for (let t = 0; t < 3; t++) for (let k = 0; k < 4; k++) { const x = 20 + k * 96, y = wy + 30 + t * 100; g.fillStyle(0x6a5030, 0.85).fillRoundedRect(x, y, 66, 84, { tl: 33, tr: 33, bl: 0, br: 0 }); g.fillStyle(0xe8d0a8, 1).fillRect(x - 12, y - 6, 8, 92); }
    for (const x of [70, W - 70]) { g.fillStyle(0xb8202a, 1).fillRect(x - 18, wy + 10, 36, 110).fillTriangle(x - 18, wy + 120, x + 18, wy + 120, x, wy + 140); g.fillStyle(0xffd24a, 1).fillCircle(x, wy + 50, 9); }
    // the armour rack
    g.fillStyle(0x6a4a2a, 1).fillRect(110, gy - 90, 170, 8).fillRect(116, gy - 90, 6, 90).fillRect(268, gy - 90, 6, 90);
    for (let k = 0; k < 4; k++) { const x = 136 + k * 40; g.fillStyle(0xc8a040, 1).fillEllipse(x, gy - 110, 26, 30); g.fillStyle(0xd23a4a, 1).fillEllipse(x, gy - 128, 8, 18); }
    floor(g, gy, 0xc8b088);
  } },

  /** The Hippodrome: a long sand track, packed stands, the spina and its obelisk. */
  hippodrome: { n: 4, draw(g, { groundY: gy, top }) {
    g.fillStyle(0xfff4d0, 1).fillCircle(W - 60, top + 170, 24);
    const sy = gy - 200;
    g.fillStyle(0xd8c098, 1).fillRect(0, sy, W, 200);
    for (let t = 0; t < 4; t++) g.fillStyle(t % 2 ? 0xc8a878 : 0xd0b080, 1).fillRect(0, sy + t * 40, W, 40);
    crowd(g, 0, W, sy + 10, sy + 150, [0xd23a4a, 0xf8f0e0, 0x2a6ab8, 0xffd24a, 0x8a5a3a]);
    for (let x = 0; x < W; x += 60) { g.fillStyle(0xb8202a, 1).fillRect(x, sy - 20, 30, 24); }
    // the spina with its obelisk
    g.fillStyle(0xe8dcc8, 1).fillRect(0, gy - 40, W, 14);
    g.fillStyle(0xd8c8a8, 1).fillPoints([{ x: 180, y: gy - 40 }, { x: 186, y: gy - 150 }, { x: 192, y: gy - 160 }, { x: 198, y: gy - 150 }, { x: 204, y: gy - 40 }], true);
    floor(g, gy, 0xe0c890);
    if (gy < H) for (let k = 0; k < 6; k++) g.lineStyle(2, 0xc8a870, 0.6).lineBetween(0, gy + 20 + k * 30, W, gy + 20 + k * 30);
  } },

  /** Inside the Colosseum: curved tiers of cheering Romans and the sand of the arena. */
  colosseum: { n: 4, draw(g, { groundY: gy, top }) {
    const sy = gy - 300;
    // the velarium (sun awnings) at the top
    for (let k = 0; k < 8; k++) g.fillStyle(k % 2 ? 0xd23a4a : 0xf0e0c0, 0.9).fillTriangle((k * W) / 8, top + 130, ((k + 1) * W) / 8, top + 130, ((k + 0.5) * W) / 8, top + 170);
    for (let t = 0; t < 5; t++) {
      const y = sy + t * 56;
      g.fillStyle(t % 2 ? 0xc8a878 : 0xd8b888, 1).fillEllipse(W / 2, y + 260, W * 2.2 - t * 60, 540);
    }
    crowd(g, 0, W, sy + 10, gy - 40, [0xd23a4a, 0xf8f0e0, 0x2a6ab8, 0xffd24a, 0x8a5a3a, 0x6a3a8a], 0.7);
    g.fillStyle(0x8a6a40, 1).fillRect(0, gy - 24, W, 24);
    // the Emperor's box
    g.fillStyle(0xb8202a, 1).fillRect(W / 2 - 50, sy + 40, 100, 50).fillStyle(0xffd24a, 1).fillRect(W / 2 - 50, sy + 36, 100, 6);
    floor(g, gy, 0xe0c890);
  } },

  // ---------------------------------------------------------------- 5 Prehistoric World
  /** The bubbling tar pit, ringed by giant ferns. */
  tarpit: { n: 5, draw(g, { groundY: gy, top }) {
    for (let k = 0; k < 4; k++) g.fillStyle(0x6a5a5a, 0.18).fillCircle(280 + k * 10, top + 220 - k * 24, 22 + k * 6);
    for (let k = 0; k < 7; k++) { const x = k * 64, h = rnd(140, 260); g.fillStyle(0x6a4a2a, 1).fillRect(x + 20, gy - h, 10, h); g.fillStyle([0x2a6a22, 0x3a7a2a][k % 2], 1).fillEllipse(x + 25, gy - h, 90, 50); }
    floor(g, gy, 0x5a4a2a);
    const ty = gy < H ? gy + 40 : H - 140;
    g.fillStyle(0x1a1410, 1).fillEllipse(W / 2, ty + 60, W * 1.1, 150);
    for (let k = 0; k < 10; k++) g.fillStyle(0x3a3028, 0.9).fillCircle(rnd(40, W - 40), ty + rnd(20, 100), rnd(4, 12));
    for (const [x, y] of [[70, ty + 30], [310, ty + 50]]) { g.lineStyle(5, 0xe8dcc8, 0.8).lineBetween(x, y, x + 30, y - 20).lineBetween(x + 10, y + 4, x + 40, y - 10); } // (old bones)
  } },

  /** Up the foothills: a roaring river of molten lava. */
  lava: { n: 5, draw(g, { groundY: gy, top }) {
    g.fillGradientStyle(0x3a1a1a, 0x3a1a1a, 0x8a3a1a, 0x8a3a1a, 0.6).fillRect(0, top, W, gy - top);
    for (let k = 0; k < 6; k++) g.fillStyle(0x2a2020, 0.35).fillCircle(rnd(0, W), top + rnd(120, 300), rnd(30, 60));
    g.fillStyle(0x3a2a24, 1).fillPoints([{ x: 0, y: gy }, { x: 0, y: gy - 120 }, { x: 120, y: gy - 200 }, { x: 260, y: gy - 150 }, { x: W, y: gy - 230 }, { x: W, y: gy }], true);
    floor(g, gy, 0x2a1a14);
    const ly = gy < H ? gy + 30 : H - 160;
    g.fillStyle(0xff5a1a, 1).fillRect(0, ly, W, 110);
    for (let k = 0; k < 24; k++) g.fillStyle([0xffd24a, 0xff8a2a][k % 2], 0.8).fillEllipse(rnd(0, W), ly + rnd(8, 100), rnd(20, 50), 6);
    glow(g, W / 2, ly + 50, 120, 0xff6a2a, 0.2);
  } },

  /** The volcano's rim: a glowing crater, ash in the air. */
  volcano: { n: 5, draw(g, { groundY: gy, top }) {
    g.fillGradientStyle(0x2a1414, 0x2a1414, 0x6a2a14, 0x6a2a14, 0.75).fillRect(0, top, W, gy - top);
    for (let k = 0; k < 10; k++) g.fillStyle(0x4a3a3a, 0.3).fillCircle(rnd(0, W), top + rnd(100, 340), rnd(30, 70));
    glow(g, W / 2, gy - 40, 140, 0xff6a2a, 0.3);
    g.fillStyle(0xff7a2a, 1).fillEllipse(W / 2, gy - 30, 300, 60).fillStyle(0xffd24a, 0.8).fillEllipse(W / 2, gy - 30, 180, 30);
    g.fillStyle(0x3a2420, 1).fillPoints([{ x: 0, y: gy - 80 }, { x: 60, y: gy - 50 }, { x: 40, y: gy }, { x: 0, y: gy }], true).fillPoints([{ x: W, y: gy - 90 }, { x: W - 70, y: gy - 50 }, { x: W - 40, y: gy }, { x: W, y: gy }], true);
    floor(g, gy, 0x2a1a14);
    for (let k = 0; k < 40; k++) g.fillStyle(0xff8a2a, rnd(0.3, 0.8)).fillCircle(rnd(0, W), rnd(top + 100, gy), rnd(1, 2.5)); // (embers)
    if (gy < H) cracks(g, 8, gy + 10, H, 0xff6a2a, 0.6);
  } },

  // ---------------------------------------------------------------- 6 Frozen World
  /** The slope below the ice citadel, snow ready to slide. */
  "snow-slope": { n: 6, draw(g, { groundY: gy, top }) {
    g.fillStyle(0xd8ecff, 1).fillPoints([{ x: 0, y: gy }, { x: 0, y: top + 260 }, { x: W, y: top + 140 }, { x: W, y: gy }], true);
    // the citadel at the top of the slope
    const cx = W - 90, cy = top + 160;
    g.fillStyle(0x9ad8ff, 1).fillRect(cx - 40, cy - 60, 80, 70).fillTriangle(cx - 50, cy - 60, cx - 20, cy - 60, cx - 35, cy - 120).fillTriangle(cx + 20, cy - 60, cx + 50, cy - 60, cx + 35, cy - 110).fillTriangle(cx - 12, cy - 60, cx + 12, cy - 60, cx, cy - 140);
    for (let k = 0; k < 12; k++) g.fillStyle(0xffffff, 0.8).fillCircle(rnd(0, W), top + 200 + rnd(0, 120), rnd(10, 26)); // (snow starting to slide)
    for (const [x, h] of [[30, 80], [80, 60], [W - 40, 70]]) { g.fillStyle(0x1a4a4a, 1).fillTriangle(x - h / 3, gy, x + h / 3, gy, x, gy - h); g.fillStyle(0xffffff, 0.9).fillTriangle(x - h / 6, gy - h / 2, x + h / 6, gy - h / 2, x, gy - h); }
    floor(g, gy, 0xf0f8ff);
    for (let k = 0; k < 50; k++) g.fillStyle(0xffffff, rnd(0.4, 0.9)).fillCircle(rnd(0, W), rnd(top, H), rnd(1, 2.5));
  } },

  /** The silent ice caverns: blue walls, icicles, frozen monsters in the ice. */
  icecave: { n: 6, full: true, draw(g, { groundY: gy, top }) {
    grad(g, top, 0x0e2a4a, 0x2a6a9a);
    for (let k = 0; k < 9; k++) g.fillStyle([0x4a8ac8, 0x6aaee0][k % 2], 0.35).fillPoints([{ x: rnd(-40, W), y: top + rnd(100, 600) }, { x: rnd(0, W), y: top + rnd(100, 600) }, { x: rnd(0, W), y: top + rnd(100, 600) }], true);
    // shadows of frozen monsters in the walls
    for (const [x, y] of [[60, top + 330], [W - 60, top + 300], [W / 2, top + 220]]) { g.fillStyle(0x0a1a2a, 0.35).fillEllipse(x, y, 70, 90).fillCircle(x, y - 54, 22); g.fillStyle(0xffffff, 0.5).fillCircle(x - 8, y - 56, 3).fillCircle(x + 8, y - 56, 3); }
    icicles(g, top + 110);
    if (gy < H) { g.fillStyle(0xc8e8ff, 1).fillRect(0, gy, W, H - gy); cracks(g, 6, gy + 10, H, 0xffffff, 0.6); }
  } },

  // ---------------------------------------------------------------- 7 Water World
  /** Under the sea: shafts of sunlight, coral, kelp, fish and bubbles. */
  underwater: { n: 7, full: true, draw(g, { groundY: gy, top }) {
    grad(g, top, 0x2ab8d8, 0x0a3a6a);
    for (let k = 0; k < 6; k++) { const x = rnd(-40, W); g.fillStyle(0xffffff, 0.06).fillTriangle(x, top, x + 50, top, x + 160, H); } // (light shafts)
    // the sandy floor with coral and swaying kelp
    const fy = gy < H ? gy : H - 50;
    g.fillStyle(0xe8d098, 1).fillRect(0, fy, W, H - fy);
    for (const x of [20, 90, 300, 360]) { for (let k = 0; k < 8; k++) g.fillStyle(0x2a8a4a, 0.9).fillEllipse(x + Math.sin(k) * 8, fy - 20 - k * 30, 14, 36); }
    for (const [x, c] of [[150, 0xff6a8a], [210, 0xffa02a], [260, 0xb86aff]]) for (let k = 0; k < 5; k++) g.fillStyle(c, 1).fillCircle(x + (k - 2) * 9, fy - 10 - Math.abs(k - 2) * -6 - k * 4, 9);
    // fish and bubbles
    for (let k = 0; k < 6; k++) { const x = rnd(30, W - 30), y = rnd(top + 160, fy - 120), c = [0xffd24a, 0xff8a2a, 0x2ae8ff][k % 3]; g.fillStyle(c, 0.85).fillEllipse(x, y, 22, 12).fillTriangle(x + 10, y, x + 20, y - 7, x + 20, y + 7); }
    for (let k = 0; k < 30; k++) g.lineStyle(1.5, 0xffffff, rnd(0.3, 0.7)).strokeCircle(rnd(0, W), rnd(top + 100, fy), rnd(2, 6));
  } },

  // ---------------------------------------------------------------- 8 Cyber World
  /** A skyscraper balcony: glass doors, rain and neon signs. */
  "cyber-balcony": { n: 8, draw(g, { groundY: gy, top }) {
    stars(g, top, top + 200, 30);
    g.fillStyle(0x140a30, 1).fillRect(0, top + 120, W, gy - top - 120);
    for (let x = 0; x < W; x += 65) { g.fillStyle(0x1e1448, 1).fillRect(x + 4, top + 130, 57, gy - top - 140); g.lineStyle(2, 0x2ae8ff, 0.5).strokeRect(x + 4, top + 130, 57, gy - top - 140); }
    for (const [x, y, c, w] of [[40, top + 200, 0xff2ad8, 90], [250, top + 260, 0x2ae8ff, 110]]) { glow(g, x + w / 2, y + 12, 40, c, 0.25); g.fillStyle(c, 0.85).fillRoundedRect(x, y, w, 24, 6); }
    g.fillStyle(0x3a3a5a, 1).fillRect(0, gy - 60, W, 6); for (let x = 6; x < W; x += 24) g.fillStyle(0x3a3a5a, 1).fillRect(x, gy - 60, 4, 60);
    floor(g, gy, 0x1a1a2e);
    for (let k = 0; k < 60; k++) { const x = rnd(0, W), y = rnd(top, H); g.lineStyle(1, 0x9ad8ff, 0.35).lineBetween(x, y, x - 4, y + 16); } // (rain)
  } },

  /** The central shaft: rails, cables and flashing lights rushing past. */
  "cyber-shaft": { n: 8, full: true, draw(g, { top }) {
    grad(g, top, 0x0a0420, 0x1a0a3a);
    for (const x of [40, W - 40]) { g.fillStyle(0x3a3a5a, 1).fillRect(x - 10, top, 20, H - top); for (let y = top; y < H; y += 60) g.fillStyle(0xff2a4a, 0.8).fillCircle(x, y + 30, 4); }
    for (const x of [110, 170, 230, 290]) g.lineStyle(2, 0x2ae8ff, 0.25).lineBetween(x, top, x + rnd(-10, 10), H);
    for (let y = top + 80; y < H; y += 140) g.lineStyle(3, 0xff2ad8, 0.4).lineBetween(0, y, W, y);
    for (let k = 0; k < 20; k++) g.fillStyle(0x2ae8ff, 0.3).fillRect(rnd(0, W), rnd(top, H), 2, rnd(20, 60)); // (speed streaks)
  } },

  /** The server vault: racks of blinking servers and a glowing floor. */
  vault: { n: 8, full: true, draw(g, { groundY: gy, top }) {
    fill(g, top, 0x0a0a1a);
    for (let x = 0; x < W; x += 78) {
      g.fillStyle(0x1a1a30, 1).fillRect(x + 6, top + 140, 66, 460).lineStyle(2, 0x2ae8ff, 0.4).strokeRect(x + 6, top + 140, 66, 460);
      for (let y = top + 156; y < top + 590; y += 16) { g.fillStyle(0x24243e, 1).fillRect(x + 12, y, 54, 10); g.fillStyle([0x2aff8a, 0x2ae8ff, 0xff2ad8][Math.floor(Math.random() * 3)], Math.random() < 0.6 ? 0.9 : 0.2).fillCircle(x + 58, y + 5, 2); }
    }
    if (gy < H) { g.fillStyle(0x0a0420, 1).fillRect(0, gy, W, H - gy); for (let k = -6; k <= 6; k++) g.lineStyle(2, 0x2ae8ff, 0.4).lineBetween(W / 2 + k * 30, gy, W / 2 + k * 90, H); for (let k = 0; k < 5; k++) g.lineStyle(2, 0xff2ad8, 0.4).lineBetween(0, gy + k * k * 8, W, gy + k * k * 8); }
  } },

  // ---------------------------------------------------------------- 9 Another Featherhold
  /** The armory: cold stone, a dead forge, an anvil and racks of blades. */
  armory: { n: 9, full: true, draw(g, { groundY: gy, top }) {
    fill(g, top, 0x2a2a30);
    bricks(g, top, H, 0x4a4a52, 0x42424a, 60, 30);
    const fx = W / 2, fy = Math.min(gy, H - 60) - 10;
    g.fillStyle(0x3a3a40, 1).fillRect(fx - 80, fy - 160, 160, 160).fillStyle(0x141418, 1).fillRoundedRect(fx - 50, fy - 110, 100, 90, { tl: 40, tr: 40, bl: 0, br: 0 });
    for (let k = 0; k < 6; k++) g.fillStyle(0x5a5a60, 0.6).fillCircle(fx - 30 + k * 12, fy - 26, 6); // (cold ashes)
    for (const x of [40, W - 40]) { g.fillStyle(0x6a4a2a, 1).fillRect(x - 24, fy - 200, 48, 6); for (let k = 0; k < 3; k++) { g.fillStyle(0xc8c8d0, 1).fillRect(x - 16 + k * 14, fy - 194, 4, 80); g.fillStyle(0x8a6a3a, 1).fillRect(x - 19 + k * 14, fy - 120, 10, 4); } }
    if (gy < H) { g.fillStyle(0x3a3a40, 1).fillRect(0, gy, W, H - gy); for (let y = gy, r = 0; y < H; y += 40, r++) for (let x = -(r % 2) * 45; x < W; x += 90) g.lineStyle(2, 0x1a1a20, 0.6).strokeRect(x, y, 90, 40); }
  } },

  /** The great hall: banners, the long feast table, a chandelier and the rafters. */
  "castle-hall": { n: 9, full: true, draw(g, { groundY: gy, top }) {
    fill(g, top, 0x3a2a24);
    bricks(g, top + 200, H, 0x6a5a4a, 0x625244, 64, 32);
    for (let k = 0; k < 4; k++) g.fillStyle(0x4a2a14, 1).fillRect(0, top + 130 + k * 22, W, 10); // (rafters)
    for (let k = 0; k < 5; k++) g.fillStyle(0x4a2a14, 1).fillRect(20 + k * 88, top + 120, 10, 100);
    for (const [x, c] of [[50, 0x6a4a8a], [W / 2, 0xd23a4a], [W - 50, 0x6a4a8a]]) { g.fillStyle(c, 1).fillRect(x - 22, top + 230, 44, 120).fillTriangle(x - 22, top + 350, x + 22, top + 350, x, top + 372); g.fillStyle(0xffd24a, 1).fillCircle(x, top + 280, 9); }
    // the chandelier
    g.lineStyle(2, 0x2a1a10, 1).lineBetween(W / 2, top + 130, W / 2, top + 190);
    g.fillStyle(0x8a6a3a, 1).fillEllipse(W / 2, top + 196, 120, 14);
    for (let k = 0; k < 5; k++) torch(g, W / 2 - 48 + k * 24, top + 190, 0xffa040);
    const ty = Math.min(gy, H - 80) - 20;
    g.fillStyle(0x6a4422, 1).fillRect(20, ty - 20, W - 40, 22).fillRect(40, ty, 10, 30).fillRect(W - 50, ty, 10, 30);
    for (let k = 0; k < 7; k++) g.fillStyle([0xffd24a, 0xd23a4a, 0xf0e0c0][k % 3], 1).fillCircle(50 + k * 48, ty - 26, 9);
    if (gy < H) { g.fillStyle(0x5a4030, 1).fillRect(0, gy, W, H - gy); g.fillStyle(0xb8202a, 0.85).fillRect(W / 2 - 50, gy, 100, H - gy); }
  } },

  /** The castle courtyard, the keep's roof torn off above. */
  courtyard: { n: 9, draw(g, { groundY: gy, top }) {
    const wy = gy - 220;
    g.fillStyle(0x9a9aa8, 1).fillRect(0, wy, W, 220);
    for (let x = 0; x < W; x += 30) g.fillStyle(0x9a9aa8, 1).fillRect(x, wy - 16, 18, 16);
    bricks(g, wy, gy, 0xa8a8b4, 0x9a9aa8, 50, 24, 0.6);
    // the keep, its roof ripped away
    g.fillStyle(0x8a8a98, 1).fillRect(W / 2 - 60, wy - 150, 120, 160);
    g.fillStyle(0x6a6a78, 1).fillPoints([{ x: W / 2 - 60, y: wy - 150 }, { x: W / 2 - 30, y: wy - 176 }, { x: W / 2 - 10, y: wy - 150 }, { x: W / 2 + 20, y: wy - 168 }, { x: W / 2 + 60, y: wy - 150 }], true);
    g.fillStyle(0x2a2a34, 1).fillRoundedRect(W / 2 - 22, wy - 40, 44, 50, { tl: 22, tr: 22, bl: 0, br: 0 });
    for (const x of [60, W - 60]) { g.fillStyle(0x6a4a8a, 1).fillRect(x - 16, wy + 20, 32, 80).fillTriangle(x - 16, wy + 100, x + 16, wy + 100, x, wy + 116); }
    floor(g, gy, 0x8a8a8a);
    if (gy < H) for (let k = 0; k < 40; k++) g.fillStyle(0x6a6a6a, 0.5).fillEllipse(rnd(0, W), rnd(gy + 6, H), rnd(12, 20), rnd(6, 9));
  } },

  // ---------------------------------------------------------------- 10 The Void
  /** A silent obsidian bridge across the dark, shadows circling. */
  "void-bridge": { n: 10, full: true, draw(g, { groundY: gy, top }) {
    fill(g, top, 0x05030c); stars(g, top, H, 50);
    for (let k = 0; k < 8; k++) g.fillStyle(0x000000, 0.5).fillEllipse(rnd(0, W), rnd(top + 150, H - 100), rnd(60, 120), rnd(30, 60)); // (circling shadows)
    for (let k = 0; k < 8; k++) g.fillStyle(0xff2a4a, 0.5).fillCircle(rnd(0, W), rnd(top + 150, H - 100), 2);
    const by = gy < H ? gy : H - 100;
    g.fillStyle(0x1a1424, 1).fillPoints([{ x: W / 2 - 30, y: top + 220 }, { x: W / 2 + 30, y: top + 220 }, { x: W / 2 + 160, y: by }, { x: W / 2 - 160, y: by }], true);
    g.fillStyle(0x2a2238, 1).fillRect(0, by, W, H - by);
    for (let k = 0; k < 6; k++) g.lineStyle(2, 0x9a6aff, 0.3).lineBetween(W / 2 - 30 - k * 22, top + 220 + k * 70, W / 2 + 30 + k * 22, top + 220 + k * 70);
  } },

  /** The great cosmic lock: a ring of nine sockets in the dark. */
  "void-lock": { n: 10, full: true, draw(g, { groundY: gy, top }) {
    fill(g, top, 0x05030c); stars(g, top, H, 70);
    const cx = W / 2, cy = top + 330;
    glow(g, cx, cy, 120, 0x9a6aff, 0.18);
    g.lineStyle(14, 0x3a2a5a, 1).strokeCircle(cx, cy, 130).lineStyle(4, 0xc88aff, 0.7).strokeCircle(cx, cy, 130);
    for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k / 9) * Math.PI * 2; g.fillStyle(0x140c24, 1).fillCircle(cx + Math.cos(a) * 130, cy + Math.sin(a) * 130, 16); g.lineStyle(2, 0xc88aff, 0.8).strokeCircle(cx + Math.cos(a) * 130, cy + Math.sin(a) * 130, 16); }
    if (gy < H) { g.fillStyle(0x1a1424, 1).fillRect(0, gy, W, H - gy); g.lineStyle(2, 0x9a6aff, 0.4).lineBetween(0, gy, W, gy); }
  } },

  /** A path of pure light winding to the Heart of the Multiverse, tendrils rising from below. */
  "void-light": { n: 10, full: true, draw(g, { groundY: gy, top }) {
    fill(g, top, 0x05030c); stars(g, top, H, 60);
    const hx = W / 2, hy = top + 190;
    glow(g, hx, hy, 50, 0xffffff, 0.35); g.fillStyle(0xfff8e0, 1).fillCircle(hx, hy, 18);
    const pts = range(12).map((k) => ({ x: W / 2 + Math.sin(k * 0.9) * 90, y: H - k * ((H - hy - 20) / 11) }));
    for (let k = 0; k < pts.length - 1; k++) { g.lineStyle(28 - k * 1.8, 0xfff2b0, 0.5).lineBetween(pts[k].x, pts[k].y, pts[k + 1].x, pts[k + 1].y); g.lineStyle(6, 0xffffff, 0.8).lineBetween(pts[k].x, pts[k].y, pts[k + 1].x, pts[k + 1].y); }
    for (const x of [30, 90, W - 90, W - 30]) { let px = x, py = H; for (let s = 0; s < 8; s++) { const nx = px + rnd(-20, 20), ny = py - rnd(30, 60); g.lineStyle(12 - s, 0x1a0a2a, 1).lineBetween(px, py, nx, ny); px = nx; py = ny; } }
  } },
};
