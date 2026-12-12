// A Tear Through Timelines: each world's scenery, drawn behind every mini-game.
// Sky things (sun, moon, stars, aurora…) always; the skyline and the ground's details when the
// game has room for them (props). Everything is kept a little soft so the game on top stays clear.
//
//   drawScenery(scene, g, look, { groundY, top, props, inside })
//     inside: "tomb" — inside the pyramid (the Mummy Maze and the Sphinx)

import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";

import { AREAS } from "./Areas.js";

const rnd = (a, b) => a + Math.random() * (b - a);
const range = (n) => Array.from({ length: n }, (_, k) => k);

/** A soft round glow: rings fading out. */
function glow(g, x, y, r, color, alpha = 0.25) {
  for (let k = 6; k >= 1; k--) g.fillStyle(color, (alpha * (7 - k)) / 12).fillCircle(x, y, r * (0.6 + k * 0.18));
}

/** A rolling line of hills/dunes from x=0 to W, filled down to `bottom`. */
function hills(g, baseY, amp, waves, color, alpha = 1, bottom = H, phase = rnd(0, 6)) {
  const pts = [{ x: 0, y: bottom }];
  for (let x = 0; x <= W; x += 10) pts.push({ x, y: baseY - amp * (0.5 + 0.5 * Math.sin((x / W) * Math.PI * waves + phase)) });
  pts.push({ x: W, y: bottom });
  g.fillStyle(color, alpha).fillPoints(pts, true);
}

function stars(g, top, bottom, n = 60) {
  for (let k = 0; k < n; k++) g.fillStyle(0xffffff, rnd(0.15, 0.8)).fillCircle(rnd(0, W), rnd(top, bottom), rnd(0.4, 1.8));
}

function palm(g, x, y, h, trunk = 0x8a5a2a, leaf = 0x3a8a3a, alpha = 1) {
  for (let k = 0; k < 8; k++) g.fillStyle(trunk, alpha).fillEllipse(x + Math.sin(k * 0.4) * 4, y - (k * h) / 8, 12 - k * 0.5, h / 7);
  const tx = x + Math.sin(3.2) * 4, ty = y - h;
  for (const a of [-2.6, -2.0, -1.3, -0.6, 0.0]) {
    const ex = tx + Math.cos(a) * 46, ey = ty + Math.sin(a) * 20 + 14;
    g.fillStyle(leaf, alpha).fillTriangle(tx, ty, ex, ey, tx + Math.cos(a) * 20, ty + Math.sin(a) * 12 - 4);
    g.fillStyle(leaf, alpha).fillTriangle(tx, ty, ex, ey, tx + Math.cos(a) * 26, ty + Math.sin(a) * 6 + 8);
  }
}

function pine(g, x, y, h, color, snow = false, alpha = 1) {
  for (let k = 0; k < 3; k++) {
    const w = h * (0.5 - k * 0.12), yy = y - k * h * 0.28;
    g.fillStyle(color, alpha).fillTriangle(x - w / 2, yy, x + w / 2, yy, x, yy - h * 0.42);
    if (snow) g.fillStyle(0xffffff, alpha * 0.9).fillTriangle(x - w / 5, yy - h * 0.3, x + w / 5, yy - h * 0.3, x, yy - h * 0.42);
  }
  g.fillStyle(0x4a3020, alpha).fillRect(x - 3, y, 6, h * 0.1);
}

/** Little hieroglyph marks in a band (ink on stone). */
function glyphs(g, x0, x1, y, color, alpha = 0.7) {
  for (let x = x0; x < x1; x += 15) {
    g.fillStyle(color, alpha);
    switch (Math.floor(Math.random() * 6)) {
      case 0: g.fillEllipse(x, y, 10, 5); g.fillRect(x + 2, y + 3, 2, 5); break; // eye
      case 1: g.fillTriangle(x - 4, y + 5, x + 4, y + 5, x, y - 5); break; // pyramid
      case 2: g.fillCircle(x, y - 2, 3); g.fillRect(x - 1, y, 2, 7); g.fillRect(x - 4, y + 1, 8, 2); break; // ankh
      case 3: g.fillRect(x - 4, y - 4, 8, 2); g.fillRect(x - 4, y + 2, 8, 2); break; // water lines
      case 4: g.fillEllipse(x, y + 1, 9, 6); g.fillRect(x - 5, y - 4, 2, 4); break; // bird-ish
      default: g.fillCircle(x, y, 3.5); // sun disc
    }
  }
}

// ---------------------------------------------------------------- the worlds

const SCENES = {
  egypt(g, { groundY: gy, props }) {
    glow(g, W - 80, 170, 60, 0xfff2b0, 0.45);
    g.fillStyle(0xfff4c8, 1).fillCircle(W - 80, 170, 34);
    for (const [x, y] of [[70, 200], [96, 214], [250, 236]]) { g.lineStyle(2, 0x6a4a20, 0.35).lineBetween(x - 8, y, x, y - 4).lineBetween(x, y - 4, x + 8, y); } // birds
    if (!props) return;
    hills(g, gy - 50, 30, 2.4, 0xf0c070, 0.55, gy);
    // the pyramids of Giza: a lit face and a shadowed face each
    for (const [x, s] of [[70, 150], [196, 210], [318, 120]]) {
      const top = gy - s * 0.62, base = gy - 6;
      g.fillStyle(0xe8b860, 1).fillTriangle(x - s / 2, base, x, top, x + s * 0.08, base);
      g.fillStyle(0xb88838, 1).fillTriangle(x + s * 0.08, base, x, top, x + s / 2, base);
      g.fillStyle(0xfff0b0, 0.9).fillTriangle(x - s * 0.06, top + s * 0.07, x, top, x + s * 0.06, top + s * 0.07); // gold capstone
      for (let k = 1; k < 6; k++) g.lineStyle(1, 0x8a6020, 0.25).lineBetween(x - (s / 2) * (k / 6), top + (base - top) * (k / 6), x + (s / 2) * (k / 6), top + (base - top) * (k / 6));
    }
    // an obelisk and some palms by the Nile
    g.fillStyle(0xd8a858, 1).fillPoints([{ x: 140, y: gy }, { x: 146, y: gy - 92 }, { x: 150, y: gy - 100 }, { x: 154, y: gy - 92 }, { x: 160, y: gy }], true);
    g.fillStyle(0xfff0b0, 1).fillTriangle(146, gy - 92, 150, gy - 100, 154, gy - 92);
    glyphs(g, 150, 151, gy - 70, 0x6a4a20, 0.5); glyphs(g, 150, 151, gy - 45, 0x6a4a20, 0.5);
    g.fillStyle(0x3aa8c8, 0.7).fillRect(0, gy - 6, W, 8).fillStyle(0xffffff, 0.35).fillRect(30, gy - 4, 40, 2).fillRect(210, gy - 3, 60, 2);
    palm(g, 28, gy, 96, 0x8a5a2a, 0x3a8a3a);
    palm(g, W - 26, gy, 80, 0x8a5a2a, 0x2f7a32);
    // sand ripples and stones
    for (let k = 0; k < 14; k++) g.lineStyle(2, 0xc89040, 0.35).lineBetween(rnd(0, W), gy + rnd(14, H - gy), rnd(0, W), gy + rnd(14, H - gy));
    for (let k = 0; k < 10; k++) g.fillStyle(0xb88838, 0.5).fillEllipse(rnd(0, W), rnd(gy + 10, H), rnd(6, 16), rnd(3, 6));
  },

  /** Inside the pyramid: carved sandstone, painted friezes, torches and columns. */
  tomb(g, { groundY: gy, top }) {
    g.fillStyle(0x4a3418, 1).fillRect(0, top, W, H - top);
    // stone blocks
    for (let y = top, row = 0; y < gy; y += 34, row++) for (let x = -(row % 2) * 30; x < W; x += 60) {
      g.fillStyle(row % 3 ? 0x6a4a22 : 0x725026, 1).fillRect(x + 2, y + 2, 56, 30);
      g.fillStyle(0x000000, 0.12).fillRect(x + 2, y + 26, 56, 6);
    }
    // painted friezes: a red and teal band with glyphs
    for (const y of [top + 150, top + 420]) {
      if (y > gy - 20) continue;
      g.fillStyle(0xb8402a, 0.8).fillRect(0, y - 16, W, 4).fillStyle(0x2a8a8a, 0.8).fillRect(0, y + 14, W, 4);
      g.fillStyle(0xd8b070, 0.55).fillRect(0, y - 12, W, 26);
      glyphs(g, 10, W, y, 0x3a2410, 0.7);
    }
    // a great faded Eye of Horus
    const ey = top + 300;
    g.lineStyle(5, 0x2a1a08, 0.25).strokeEllipse(W / 2, ey, 150, 60).fillStyle(0x2a1a08, 0.25).fillCircle(W / 2, ey, 20);
    g.lineStyle(5, 0x2a1a08, 0.25).lineBetween(W / 2 - 10, ey + 30, W / 2 - 20, ey + 70).lineBetween(W / 2 + 40, ey + 26, W / 2 + 70, ey + 60);
    // lotus columns down each side
    for (const x of [14, W - 14]) {
      g.fillStyle(0xc8a060, 1).fillRect(x - 12, top, 24, gy - top).fillStyle(0x000000, 0.15).fillRect(x + 4, top, 8, gy - top);
      for (let y = top + 40; y < gy; y += 90) g.fillStyle(0x2a8a8a, 0.9).fillRect(x - 13, y, 26, 5).fillStyle(0xb8402a, 0.9).fillRect(x - 13, y + 7, 26, 3);
    }
    // torches with warm glows
    for (const [x, y] of [[44, top + 210], [W - 44, top + 210], [44, top + 520], [W - 44, top + 520]]) {
      if (y > gy - 30) continue;
      glow(g, x, y - 16, 46, 0xffa040, 0.35);
      g.fillStyle(0x3a2410, 1).fillRect(x - 3, y - 6, 6, 22).fillStyle(0xff8a2a, 1).fillEllipse(x, y - 14, 12, 18).fillStyle(0xffe680, 1).fillEllipse(x, y - 11, 6, 10);
    }
    // the floor: big worn flagstones
    if (gy < H) {
      g.fillStyle(0x5a3e1c, 1).fillRect(0, gy, W, H - gy);
      for (let y = gy, r = 0; y < H; y += 40, r++) for (let x = -(r % 2) * 45; x < W; x += 90) g.lineStyle(2, 0x2a1a08, 0.45).strokeRect(x, y, 90, 40);
    }
    // a little sand drifted in the corners
    g.fillStyle(0xd8b070, 0.3).fillEllipse(0, gy, 140, 40).fillEllipse(W, gy, 120, 36);
  },

  monster(g, { groundY: gy, top, props }) {
    stars(g, top, gy, 50);
    glow(g, 300, 200, 56, 0xfff0c8, 0.35);
    g.fillStyle(0xfff4d8, 1).fillCircle(300, 200, 36).fillStyle(0xe8dcc0, 1).fillCircle(290, 192, 6).fillCircle(310, 210, 4);
    // bats against the moon
    for (const [x, y] of [[270, 190], [320, 220], [120, 160], [160, 240]]) g.fillStyle(0x120a1e, 1).fillTriangle(x - 10, y - 4, x, y + 2, x - 4, y + 4).fillTriangle(x + 10, y - 4, x, y + 2, x + 4, y + 4).fillCircle(x, y + 1, 3);
    if (!props) return;
    hills(g, gy - 60, 40, 1.6, 0x241838, 1, gy);
    // the haunted castle on its hill
    const cx = 110, cy = gy - 70;
    g.fillStyle(0x160c24, 1).fillRect(cx - 50, cy - 70, 100, 80).fillRect(cx - 62, cy - 120, 26, 130).fillRect(cx + 36, cy - 104, 24, 114);
    g.fillTriangle(cx - 68, cy - 120, cx - 30, cy - 120, cx - 49, cy - 160).fillTriangle(cx + 30, cy - 104, cx + 66, cy - 104, cx + 48, cy - 140);
    for (const [x, y] of [[cx - 50, cy - 100], [cx - 20, cy - 50], [cx + 10, cy - 50], [cx + 48, cy - 80]]) g.fillStyle(0xffd24a, 0.85).fillRect(x - 4, y - 6, 8, 12);
    // dead trees and gravestones
    const tree = (x, s) => {
      g.lineStyle(6 * s, 0x0e0818, 1).lineBetween(x, gy, x, gy - 90 * s);
      g.lineStyle(3 * s, 0x0e0818, 1).lineBetween(x, gy - 60 * s, x - 30 * s, gy - 90 * s).lineBetween(x, gy - 74 * s, x + 26 * s, gy - 104 * s).lineBetween(x - 18 * s, gy - 78 * s, x - 22 * s, gy - 100 * s);
    };
    tree(W - 40, 1.2); tree(240, 0.8);
    if (gy < H) for (const x of [170, 205, 300, 350]) { g.fillStyle(0x4a4458, 1).fillRoundedRect(x - 10, gy - 4, 20, 28, { tl: 10, tr: 10, bl: 0, br: 0 }); g.fillStyle(0x2a2438, 1).fillRect(x - 5, gy + 6, 10, 2).fillRect(x - 1, gy + 2, 2, 10); }
    // fog
    for (let k = 0; k < 5; k++) g.fillStyle(0xc8b8e8, 0.06).fillEllipse(rnd(0, W), gy - rnd(-10, 30), rnd(160, 260), 30);
  },

  mirror(g, { groundY: gy, top, props }) {
    stars(g, top, gy, 30);
    // shards drifting in the air
    for (let k = 0; k < 14; k++) {
      const x = rnd(0, W), y = rnd(top + 150, gy - 40), s = rnd(6, 16);
      g.fillStyle(k % 2 ? 0xd8e0f0 : 0xd23a4a, rnd(0.15, 0.4)).fillTriangle(x, y - s, x + s * 0.6, y + s * 0.5, x - s * 0.5, y + s * 0.3);
    }
    if (!props) return;
    // tall ornate mirrors along the hall
    for (const [x, w, h] of [[48, 60, 190], [W / 2, 80, 240], [W - 48, 60, 190]]) {
      const y0 = gy - h;
      g.fillStyle(0x8a7a5a, 1).fillRoundedRect(x - w / 2 - 6, y0 - 6, w + 12, h + 6, { tl: w / 2, tr: w / 2, bl: 0, br: 0 });
      g.fillGradientStyle(0x3a4a6a, 0x9aa8c8, 0x2a3450, 0x6a7898, 1).fillRect(x - w / 2, y0 + w / 2, w, h - w / 2);
      g.fillStyle(0x6a7898, 1).fillCircle(x, y0 + w / 2, w / 2 - 0.5);
      g.lineStyle(2, 0xffffff, 0.35).lineBetween(x - w / 4, y0 + 30, x - w / 4 + 10, gy - 30);
      g.fillStyle(0xd23a4a, 1).fillCircle(x, y0 - 2, 6);
    }
    // a black-and-white checker floor in perspective
    if (gy < H) for (let r = 0; r < 8; r++) for (let c = -4; c < 12; c++) {
      const y0 = gy + (r * r * (H - gy)) / 64, y1 = gy + ((r + 1) * (r + 1) * (H - gy)) / 64;
      const sx = (y) => 1 + ((y - gy) / (H - gy)) * 1.5;
      const x0a = W / 2 + (c * 50 - W / 2) * sx(y0), x1a = W / 2 + ((c + 1) * 50 - W / 2) * sx(y0), x0b = W / 2 + (c * 50 - W / 2) * sx(y1), x1b = W / 2 + ((c + 1) * 50 - W / 2) * sx(y1);
      if ((r + c) % 2) g.fillStyle(0xe8e0f0, 0.25).fillPoints([{ x: x0a, y: y0 }, { x: x1a, y: y0 }, { x: x1b, y: y1 }, { x: x0b, y: y1 }], true);
    }
  },

  rome(g, { groundY: gy, props }) {
    glow(g, 70, 180, 50, 0xfff0c0, 0.4);
    g.fillStyle(0xfff4d0, 1).fillCircle(70, 180, 28);
    for (const [x, y, w] of [[200, 200, 90], [300, 240, 70]]) g.fillStyle(0xffffff, 0.6).fillEllipse(x, y, w, w * 0.3).fillEllipse(x + w * 0.25, y - 8, w * 0.6, w * 0.3);
    if (!props) return;
    hills(g, gy - 40, 40, 1.4, 0x9ab86a, 0.7, gy);
    // the Colosseum: three tiers of arches
    const cx = 250, cw = 210, base = gy - 4;
    g.fillStyle(0xd8c098, 1).fillRect(cx - cw / 2, base - 96, cw, 96);
    g.fillStyle(0xc8a878, 1).fillRect(cx - cw / 2 + cw * 0.65, base - 110, cw * 0.35, 110); // (the broken-down side)
    for (let t = 0; t < 3; t++) for (let k = 0; k < 9; k++) {
      const x = cx - cw / 2 + 12 + k * 23, y = base - 22 - t * 32;
      g.fillStyle(0x6a5030, 0.8).fillRoundedRect(x, y - 10, 13, 22, { tl: 6, tr: 6, bl: 0, br: 0 });
    }
    // a temple: steps, columns and a pediment
    const tx = 60;
    g.fillStyle(0xf0e8d8, 1).fillRect(tx - 50, gy - 14, 100, 14).fillRect(tx - 44, gy - 82, 88, 8);
    for (let k = 0; k < 5; k++) g.fillStyle(0xf0e8d8, 1).fillRect(tx - 40 + k * 19, gy - 74, 9, 60);
    g.fillStyle(0xe8dcc8, 1).fillTriangle(tx - 50, gy - 82, tx + 50, gy - 82, tx, gy - 110);
    // cypress trees
    for (const x of [130, 365, 382]) g.fillStyle(0x2a5a2a, 1).fillEllipse(x, gy - 40, 16, 84);
    // cobbles
    if (gy < H) for (let k = 0; k < 40; k++) g.fillStyle(0x8a7a6a, 0.35).fillEllipse(rnd(0, W), rnd(gy + 8, H), rnd(10, 18), rnd(5, 8));
  },

  prehistoric(g, { groundY: gy, props }) {
    if (!props) { for (let k = 0; k < 4; k++) g.fillStyle(0x8a6a4a, 0.08).fillEllipse(rnd(0, W), rnd(200, 600), 200, 60); return; }
    // the volcano, smoking and glowing
    const vx = 270;
    for (let k = 0; k < 6; k++) g.fillStyle(0x6a5a5a, 0.18).fillCircle(vx + k * 10 - 20, gy - 230 - k * 26, 22 + k * 6);
    glow(g, vx, gy - 196, 40, 0xff6a2a, 0.4);
    g.fillStyle(0x5a3a2a, 1).fillPoints([{ x: vx - 130, y: gy }, { x: vx - 24, y: gy - 196 }, { x: vx + 24, y: gy - 196 }, { x: vx + 130, y: gy }], true);
    g.fillStyle(0xff7a2a, 1).fillPoints([{ x: vx - 24, y: gy - 196 }, { x: vx + 24, y: gy - 196 }, { x: vx + 8, y: gy - 150 }, { x: vx + 14, y: gy - 110 }, { x: vx - 4, y: gy - 150 }], true);
    hills(g, gy - 30, 30, 2, 0x3a6a2a, 1, gy);
    // a long-neck dinosaur grazing in the distance
    const dx = 80, dy = gy - 34;
    g.fillStyle(0x2a4a22, 1).fillEllipse(dx, dy, 70, 30).fillRect(dx - 26, dy, 8, 26).fillRect(dx + 18, dy, 8, 26);
    g.lineStyle(9, 0x2a4a22, 1).lineBetween(dx + 26, dy - 6, dx + 52, dy - 60).lineBetween(dx - 30, dy, dx - 62, dy + 8);
    g.fillStyle(0x2a4a22, 1).fillEllipse(dx + 58, dy - 62, 18, 10);
    // giant ferns
    const fern = (x, s, color) => { for (const a of [-2.6, -2.1, -1.57, -1.0, -0.5]) { const ex = x + Math.cos(a) * 60 * s, ey = gy + Math.sin(a) * 60 * s; g.lineStyle(4 * s, color, 1).lineBetween(x, gy, ex, ey); for (let k = 1; k < 6; k++) { const px = x + (ex - x) * (k / 6), py = gy + (ey - gy) * (k / 6); g.fillStyle(color, 1).fillEllipse(px, py, 14 * s, 6 * s); } } };
    fern(20, 1.1, 0x2a7a2a); fern(W - 20, 1, 0x3a8a2a); fern(170, 0.7, 0x2a6a22);
    if (gy < H) for (let k = 0; k < 12; k++) g.fillStyle(0x4a3a20, 0.3).fillEllipse(rnd(0, W), rnd(gy + 10, H), rnd(10, 24), rnd(4, 8));
  },

  frozen(g, { groundY: gy, top, props }) {
    // the aurora
    for (let b = 0; b < 3; b++) {
      const pts = range(41).map((k) => ({ x: (k * W) / 40, y: top + 190 + b * 26 + Math.sin(k * 0.35 + b) * 22 }));
      for (let k = 0; k < pts.length - 1; k++) g.lineStyle(14 - b * 3, [0x6affc8, 0x7ad8ff, 0xc88aff][b], 0.18).lineBetween(pts[k].x, pts[k].y, pts[k + 1].x, pts[k + 1].y);
    }
    stars(g, top, gy - 100, 30);
    if (!props) { for (let k = 0; k < 40; k++) g.fillStyle(0xffffff, rnd(0.3, 0.8)).fillCircle(rnd(0, W), rnd(top, H), rnd(1, 2.5)); return; }
    // snowy mountains
    for (const [x, w, h, c] of [[90, 260, 220, 0x6a8ab0], [290, 300, 260, 0x5a7aa0], [W, 200, 170, 0x7a9ac0]]) {
      g.fillStyle(c, 1).fillTriangle(x - w / 2, gy, x, gy - h, x + w / 2, gy);
      g.fillStyle(0xffffff, 0.95).fillPoints([{ x: x - w * 0.12, y: gy - h * 0.76 }, { x, y: gy - h }, { x: x + w * 0.12, y: gy - h * 0.76 }, { x: x + w * 0.05, y: gy - h * 0.8 }, { x: x - w * 0.03, y: gy - h * 0.72 }], true);
    }
    hills(g, gy - 18, 20, 2, 0xe8f4ff, 1, gy);
    for (const [x, h] of [[30, 90], [62, 70], [W - 34, 100], [210, 60]]) pine(g, x, gy, h, 0x1a4a4a, true);
    // snowflakes and ice cracks
    for (let k = 0; k < 40; k++) g.fillStyle(0xffffff, rnd(0.3, 0.8)).fillCircle(rnd(0, W), rnd(top, gy), rnd(1, 2.5));
    if (gy < H) for (let k = 0; k < 6; k++) { const x = rnd(0, W), y = rnd(gy + 10, H); g.lineStyle(1.5, 0xffffff, 0.5).lineBetween(x, y, x + rnd(-30, 30), y + rnd(5, 20)).lineBetween(x, y, x + rnd(-30, 30), y - rnd(0, 8)); }
  },

  beach(g, { groundY: gy, props }) {
    glow(g, W - 70, 180, 56, 0xfff0a0, 0.45);
    g.fillStyle(0xfff8c8, 1).fillCircle(W - 70, 180, 32);
    for (const [x, y, w] of [[90, 200, 100], [230, 250, 70]]) g.fillStyle(0xffffff, 0.7).fillEllipse(x, y, w, w * 0.3).fillEllipse(x + w * 0.25, y - 8, w * 0.6, w * 0.3);
    for (const [x, y] of [[150, 290], [180, 300], [60, 320]]) g.lineStyle(2, 0x2a3a4a, 0.5).lineBetween(x - 8, y, x, y - 4).lineBetween(x, y - 4, x + 8, y);
    if (!props) return;
    // the sea: bands of blue with sparkles, and a little island
    const sea = gy - 70;
    g.fillGradientStyle(0x2ab8d8, 0x2ab8d8, 0x1a8ab8, 0x1a8ab8, 1).fillRect(0, sea, W, gy - sea);
    for (let k = 0; k < 18; k++) { const x = rnd(0, W), y = sea + rnd(6, 64); g.lineStyle(2, 0xffffff, 0.45).lineBetween(x, y, x + rnd(10, 24), y); }
    g.fillStyle(0xf0d898, 1).fillEllipse(110, sea + 4, 90, 18);
    palm(g, 110, sea, 50, 0x8a5a2a, 0x2a8a3a);
    // a sailboat
    g.fillStyle(0x8a4a2a, 1).fillPoints([{ x: 250, y: sea + 18 }, { x: 290, y: sea + 18 }, { x: 282, y: sea + 26 }, { x: 258, y: sea + 26 }], true);
    g.fillStyle(0xffffff, 1).fillTriangle(268, sea + 16, 268, sea - 22, 288, sea + 14);
    // the shore: foam, sand, shells and a starfish
    g.fillStyle(0xffffff, 0.8).fillEllipse(W / 2, gy, W * 1.2, 10);
    if (gy < H) {
      for (let k = 0; k < 8; k++) g.fillStyle(0xffd8e8, 0.7).fillEllipse(rnd(0, W), rnd(gy + 16, H), 10, 7);
      const sx = 330, sy = gy + 40;
      g.fillStyle(0xff8a5a, 0.85); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5; g.fillTriangle(sx, sy, sx + Math.cos(a - 0.3) * 6, sy + Math.sin(a - 0.3) * 6, sx + Math.cos(a) * 16, sy + Math.sin(a) * 16); g.fillTriangle(sx, sy, sx + Math.cos(a + 0.3) * 6, sy + Math.sin(a + 0.3) * 6, sx + Math.cos(a) * 16, sy + Math.sin(a) * 16); }
    }
  },

  cyber(g, { groundY: gy, top, props }) {
    stars(g, top, gy - 200, 40);
    // a striped synthwave sun
    const sy = gy - 150;
    glow(g, W / 2, sy, 80, 0xff2ad8, 0.3);
    // (row by row, yellow to pink, with gaps cut across its lower half)
    for (let y = sy - 70; y < sy + 70; y += 2) {
      const f = (y - sy + 70) / 140, half = Math.sqrt(Math.max(0, 70 * 70 - (y - sy) * (y - sy)));
      if (y > sy + 6 && (y - sy) % 12 < 2 + (y - sy) / 14) continue;
      const c = ((0xff << 16) | (Math.round(0xe0 - f * (0xe0 - 0x2a)) << 8) | Math.round(0x2a + f * (0xd8 - 0x2a)));
      g.fillStyle(c, 1).fillRect(W / 2 - half, y, half * 2, 2);
    }
    if (!props) return;
    // the skyline, windows lit in neon
    for (let k = 0; k < 10; k++) {
      const bw = rnd(28, 52), bh = rnd(100, 300), x = k * 42 - 10;
      g.fillStyle(0x140a30, 1).fillRect(x, gy - bh, bw, bh);
      g.lineStyle(1, [0xff2ad8, 0x2ae8ff][k % 2], 0.6).strokeRect(x, gy - bh, bw, bh);
      for (let j = 0; j < bh / 18 - 1; j++) for (let i = 0; i < bw / 10 - 1; i++) if (Math.random() < 0.45) g.fillStyle([0xff2ad8, 0x2ae8ff, 0xffe02a][(i + j + k) % 3], 0.55).fillRect(x + 5 + i * 10, gy - bh + 10 + j * 18, 4, 5);
      if (k % 3 === 0) g.lineStyle(2, 0x2ae8ff, 0.7).lineBetween(x + bw / 2, gy - bh, x + bw / 2, gy - bh - 24);
    }
    // the neon grid floor
    if (gy < H) {
      g.fillStyle(0x0a0420, 1).fillRect(0, gy, W, H - gy);
      for (let k = 0; k < 8; k++) { const y = gy + ((k * k) / 49) * (H - gy); g.lineStyle(2, 0xff2ad8, 0.55).lineBetween(0, y, W, y); }
      for (let k = -8; k <= 8; k++) g.lineStyle(2, 0x2ae8ff, 0.45).lineBetween(W / 2 + k * 20, gy, W / 2 + k * 90, H);
    }
  },

  village(g, { groundY: gy, props }) {
    glow(g, 80, 170, 46, 0xfff0c0, 0.4);
    g.fillStyle(0xfff4d0, 1).fillCircle(80, 170, 26);
    for (const [x, y, w] of [[220, 190, 100], [330, 240, 70]]) g.fillStyle(0xffffff, 0.75).fillEllipse(x, y, w, w * 0.3).fillEllipse(x + w * 0.25, y - 8, w * 0.6, w * 0.3);
    if (!props) return;
    hills(g, gy - 70, 40, 1.3, 0x8ac06a, 1, gy);
    // the castle of Featherhold far away on its hill (the hill drawn right under it, so it never floats)
    const cx = 300, cy = gy - 96;
    g.fillStyle(0x7ab45a, 1).fillEllipse(cx, cy + 80, 240, 160);
    g.fillStyle(0x9a9aa8, 1).fillRect(cx - 34, cy - 30, 68, 34).fillRect(cx - 42, cy - 52, 16, 56).fillRect(cx + 26, cy - 52, 16, 56);
    g.fillStyle(0x6a4a8a, 1).fillTriangle(cx - 46, cy - 52, cx - 22, cy - 52, cx - 34, cy - 74).fillTriangle(cx + 22, cy - 52, cx + 46, cy - 52, cx + 34, cy - 74);
    g.fillStyle(0xd23a4a, 1).fillTriangle(cx - 34, cy - 74, cx - 34, cy - 86, cx - 22, cy - 80);
    hills(g, gy - 30, 24, 2.2, 0x6aa84a, 1, gy);
    // a windmill and a thatched cottage
    const mx = 70;
    g.fillStyle(0xe8d8b8, 1).fillPoints([{ x: mx - 16, y: gy }, { x: mx - 10, y: gy - 70 }, { x: mx + 10, y: gy - 70 }, { x: mx + 16, y: gy }], true);
    g.fillStyle(0x8a5a3a, 1).fillTriangle(mx - 13, gy - 70, mx + 13, gy - 70, mx, gy - 86);
    for (const a of [0.4, 0.4 + Math.PI / 2, 0.4 + Math.PI, 0.4 + (3 * Math.PI) / 2]) { g.lineStyle(4, 0x6a4a2a, 1).lineBetween(mx, gy - 72, mx + Math.cos(a) * 44, gy - 72 + Math.sin(a) * 44); g.fillStyle(0xf8f0e0, 0.9).fillTriangle(mx + Math.cos(a) * 14, gy - 72 + Math.sin(a) * 14, mx + Math.cos(a) * 44, gy - 72 + Math.sin(a) * 44, mx + Math.cos(a + 0.3) * 40, gy - 72 + Math.sin(a + 0.3) * 40); }
    const hx = 180;
    g.fillStyle(0xf0e0c0, 1).fillRect(hx - 30, gy - 34, 60, 34).fillStyle(0xc8a050, 1).fillTriangle(hx - 38, gy - 32, hx + 38, gy - 32, hx, gy - 66);
    g.fillStyle(0x6a4a2a, 1).fillRect(hx - 6, gy - 20, 12, 20).fillStyle(0x8ad8ff, 1).fillRect(hx + 12, gy - 26, 10, 8);
    // a fence and wheat
    for (let x = 220; x < W; x += 22) g.fillStyle(0x8a6a3a, 1).fillRect(x, gy - 22, 4, 22);
    g.fillStyle(0x8a6a3a, 1).fillRect(220, gy - 16, W - 220, 3).fillRect(220, gy - 8, W - 220, 3);
    if (gy < H) for (let k = 0; k < 26; k++) { const x = rnd(0, W), y = rnd(gy + 10, H); g.lineStyle(2, 0xd8b048, 0.8).lineBetween(x, y, x + 2, y - 14); g.fillStyle(0xe8c058, 0.9).fillEllipse(x + 2, y - 16, 4, 8); }
  },

  void(g, { groundY: gy, top, props }) {
    stars(g, top, H, 90);
    // swirling nebulae
    for (let k = 0; k < 7; k++) g.fillStyle([0x3a1a6a, 0x5a2a8a, 0x1a2a6a][k % 3], 0.18).fillEllipse(rnd(0, W), rnd(top + 150, gy), rnd(160, 300), rnd(50, 110));
    // a distant spiral galaxy
    for (let k = 0; k < 90; k++) { const a = k * 0.25, r = k * 0.7; g.fillStyle(0xd8b8ff, 0.4).fillCircle(300 + Math.cos(a) * r, 230 + Math.sin(a) * r * 0.45, 1.4); }
    if (!props) return;
    // floating islands of broken rock
    for (const [x, y, s] of [[70, gy - 120, 1], [W - 80, gy - 200, 0.7], [200, gy - 280, 0.5]]) {
      g.fillStyle(0x3a2a5a, 1).fillPoints([{ x: x - 50 * s, y }, { x: x + 50 * s, y }, { x: x + 20 * s, y: y + 40 * s }, { x: x - 6 * s, y: y + 60 * s }, { x: x - 30 * s, y: y + 30 * s }], true);
      g.fillStyle(0x6a4a9a, 1).fillRect(x - 50 * s, y - 6 * s, 100 * s, 7 * s);
      g.fillStyle(0xc88aff, 0.6).fillCircle(x + 20 * s, y - 14 * s, 5 * s);
    }
  },

  finale(g, { groundY: gy, top }) {
    stars(g, top, gy, 70);
    // the sky torn by glowing cracks
    for (let k = 0; k < 5; k++) {
      let x = rnd(0, W), y = top + rnd(130, 260);
      for (let s = 0; s < 6; s++) { const nx = x + rnd(-30, 30), ny = y + rnd(15, 40); g.lineStyle(3, 0x9a6aff, 0.6).lineBetween(x, y, nx, ny); g.lineStyle(1, 0xffffff, 0.8).lineBetween(x, y, nx, ny); x = nx; y = ny; }
    }
  },

  space(g, { groundY: gy, top, props }) {
    stars(g, top, H, 110);
    for (let k = 0; k < 4; k++) g.fillStyle([0x5a2a8a, 0x2a4a8a][k % 2], 0.16).fillEllipse(rnd(0, W), rnd(top + 150, H - 100), rnd(200, 320), rnd(60, 120));
    // a ringed planet and a small moon
    g.fillStyle(0xe8a86a, 1).fillCircle(320, 230, 34).fillStyle(0xc8784a, 1).fillRect(286, 222, 68, 5).fillRect(290, 236, 60, 4);
    g.lineStyle(4, 0xf8e0b8, 0.8).strokeEllipse(320, 230, 110, 22);
    g.fillStyle(0xb8c0d0, 1).fillCircle(70, 300, 12).fillStyle(0x8a90a0, 1).fillCircle(66, 298, 3);
    if (!props) return;
    // a satellite drifting
    g.fillStyle(0x9aa8b8, 1).fillRect(180, 330, 20, 14).fillStyle(0x2a6ab8, 1).fillRect(150, 333, 26, 8).fillRect(204, 333, 26, 8);
  },
};

export function drawScenery(scene, g, look, opts) {
  if (opts.inside && AREAS[opts.inside]) return AREAS[opts.inside].draw(g, { ...opts, look }); // (a place inside the world: Areas.js)
  const draw = SCENES[opts.inside === "tomb" ? "tomb" : look.slug];
  if (draw) draw(g, opts);
}

/** The timeline an area (or "tomb") belongs to, or null. */
export const areaWorld = (place) => (place === "tomb" ? 1 : AREAS[place]?.n ?? null);

/** Worlds with their own night sky (stars are drawn in their scenery). */
export const DARK_WORLDS = ["monster", "mirror", "cyber", "void", "finale", "space"];
