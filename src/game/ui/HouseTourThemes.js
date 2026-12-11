// 🏠 House Tour's rooms on the DLC maps: 🎵 the Music Hall (BIRDSSEED) and 🏰 the
// Castle (Once Upon a Seed...). Same rooms, same places (logic/HouseTour.js
// ROOMS: the hiding spots sit on the edges of the furniture drawn in front),
// so every themed piece in front of the bird takes the same box as the piece
// it replaces. Only names, colours and the look change.
//
//   THEMES.music / THEMES.castle = { rooms: { id: { name, color } }, art: { id(g, f, room, objs, H) } }
//   H = { roomTools, roomShell, OUT } from scenes/HouseTourScene.js

const GOLD = 0xf2d16b, GOLD_DARK = 0xc9a227;
const BLACK = 0x2a2830, CHROME = 0xc8ccd6;
const STONE = 0xb8b0a0, STONE_DARK = 0x8a8274, OAK = 0x7a4e2a, OAK_DARK = 0x5a361a, ROYAL = 0x7a4fb8, RED = 0xb8384a;

/** Wall patterns the themes add (drawn after roomShell's plain wall). */
function acousticWall(g, r, color) {
  g.fillStyle(color, 1);
  for (let x = r.x + 4; x < r.x + r.w - 4; x += 14) for (let y = r.y + 4; y < r.y + r.h * 0.86; y += 14) {
    if (((x - r.x) / 14 + (y - r.y) / 14) % 2 < 1) g.fillTriangle(x, y, x + 10, y, x + 5, y + 10); else g.fillTriangle(x, y + 10, x + 10, y + 10, x + 5, y);
  }
}
function stoneWall(g, r, color) {
  g.lineStyle(1, color, 0.6);
  for (let row = 0, y = r.y + 12; y < r.y + r.h * 0.88; row++, y += 12) {
    g.lineBetween(r.x, y, r.x + r.w, y);
    for (let x = r.x + (row % 2) * 11; x < r.x + r.w; x += 22) g.lineBetween(x, y - 12, x, y);
  }
}

// ======================================================================
// 🎵 MUSIC HALL
// ======================================================================
const music = {
  rooms: {
    attic: { name: "Rehearsal Loft", color: 0xe9c46a },
    bedroom: { name: "Green Room", color: 0x9fd3a8 },
    studio: { name: "Recording Booth", color: 0x9a8ac8 },
    living: { name: "Concert Lobby", color: 0xe8a0a8 },
    kitchen: { name: "Snack Bar", color: 0xf3d9a0 },
    sunroom: { name: "Backstage", color: 0xc9b8e8 },
  },
  art: {
    attic(g, f, room, objs, H) {
      const t = H.roomTools(g, { x: 0, y: 0, w: 1, h: 1 }, objs);
      const ft = H.roomTools(f, { x: 0, y: 0, w: 1, h: 1 }, objs);
      g.fillStyle(room.color, 1); g.fillTriangle(180, 22, 24, 150, 336, 150);
      // music staff across the slope
      g.lineStyle(1, 0xc99a3a, 0.6);
      for (let k = 0; k < 5; k++) g.lineBetween(70, 96 + k * 5, 290, 96 + k * 5);
      for (const [x, c] of [[96, 0xe0735a], [132, 0x5a8ae0], [232, 0x4ab85a], [262, 0xc06cc0]]) { g.fillStyle(c, 1); g.fillEllipse(x, 112 - (x % 3) * 5, 7, 5); g.fillRect(x + 2.5, 92 - (x % 3) * 5, 1.5, 18); }
      // stage floor
      g.fillStyle(0x8a5a32, 1); g.fillPoints([{ x: 36, y: 140 }, { x: 324, y: 140 }, { x: 336, y: 150 }, { x: 24, y: 150 }], true);
      // round window: a spotlight's glow
      t.circ(180, 84, 17, BLACK); t.circ(180, 84, 13, 0xfff1a8, false);
      // string lights: little coloured bulbs along the rafters
      for (const side of [-1, 1]) for (let k = 0; k <= 8; k++) {
        const p = 0.15 + k * 0.09;
        g.fillStyle([0xff6a8a, 0x6ad0ff, 0xffe066][k % 3], 1);
        g.fillCircle(180 + side * 156 * p, 22 + 128 * p + 11, 2.4);
      }
      // a rug and a music stand at the back
      t.ell(180, 145, 46, 3.5, 0x6a4ab8, false);
      t.line(210, 140, 210, 118, 0x3a3a3a, 1.5); t.rect(202, 110, 16, 10, 0xfbf8f2, 1);
      // ---- in front of the bird ----
      ft.rect(116, 68, 8, 72, BLACK, 0); ft.rect(236, 68, 8, 72, BLACK, 0); // black truss posts…
      f.lineStyle(7, 0x3a3842, 1); f.lineBetween(180, 22, 24, 150); f.lineBetween(180, 22, 336, 150); // …and rafters
      ft.rect(160, 99, 40, 9, BLACK, 2); // a little speaker shelf under the window, with notes on it
      for (let k = 0; k < 4; k++) { f.fillStyle([0xffe066, 0xff8ab0, 0x8ad8ff, 0xb0f08a][k], 1); f.fillCircle(166 + k * 9.5, 99, 2.6); }
      ft.rect(84, 116, 50, 24, BLACK, 3); // an instrument road case
      ft.rect(84, 116, 6, 6, CHROME, 0, false); ft.rect(128, 116, 6, 6, CHROME, 0, false); ft.rect(84, 134, 6, 6, CHROME, 0, false); ft.rect(128, 134, 6, 6, CHROME, 0, false);
      ft.rect(104, 125, 10, 5, CHROME, 1);
      ft.rect(252, 122, 24, 18, 0xe0735a, 4); ft.ell(264, 122, 13, 3.5, 0xfbf8f2); // a snare drum
      ft.line(254, 126, 274, 136, CHROME, 1); ft.line(274, 126, 254, 136, CHROME, 1);
    },
    bedroom(g, f, room, objs, H) {
      H.roomShell(g, room, "stripes");
      const t = H.roomTools(g, room.rect, objs);
      const ft = H.roomTools(f, room.rect, objs);
      t.rect(0.02, 0.04, 0.62, 0.06, RED, 2); // curtain pelmet
      t.rect(0.56, 0.06, 0.06, 0.78, RED, 3); // far curtain
      t.circ(0.9, 0.56, 3, 0xff8ab0); // a lipstick
      // a costume rack at the back
      t.line(0.66, 0.12, 0.98, 0.12, 0x5a5a5a, 2);
      for (const [x, c] of [[0.7, 0xff6a8a], [0.8, 0x6ad0ff], [0.9, GOLD]]) t.rect(x, 0.13, 0.07, 0.2, c, 3);
      // in front: velvet couch back, couch, near curtain, dressing table, lightbulb mirror
      ft.rect(0.16, 0.3, 0.4, 0.3, 0x7a2a4a, 10);
      for (let k = 0; k < 4; k++) ft.circ(0.22 + k * 0.1, 0.4, 1.6, GOLD, false);
      ft.rect(0.12, 0.6, 0.48, 0.26, 0x9a3a5a, 4);
      ft.ell(0.27, 0.6, 12, 6, GOLD); ft.ell(0.47, 0.6, 12, 6, GOLD);
      ft.rect(0.12, 0.7, 0.48, 0.16, 0x7a2a4a, 3);
      ft.rect(0.1, 0.06, 0.08, 0.78, RED, 3);
      ft.rect(0.68, 0.6, 0.3, 0.06, 0xfbf8f2, 2); ft.rect(0.7, 0.66, 0.04, 0.22, BLACK, 0); ft.rect(0.92, 0.66, 0.04, 0.22, BLACK, 0);
      ft.circ(0.9, 0.56, 3, 0xff8ab0);
      ft.ell(0.77, 0.42, 9, 14, BLACK); ft.ell(0.77, 0.42, 6, 10, 0xe8f4ff, false);
      for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k / 6) * Math.PI * 2; f.fillStyle(0xfff1a8, 1); f.fillCircle(ft.X(0.77) + Math.cos(a) * 9, ft.Y(0.42) + Math.sin(a) * 14, 1.8); }
    },
    studio(g, f, room, objs, H) {
      H.roomShell(g, room, "plain");
      acousticWall(g, room.rect, 0x7a6aa8);
      const t = H.roomTools(g, room.rect, objs);
      const ft = H.roomTools(f, room.rect, objs);
      t.rect(0.4, 0.36, 0.5, 0.05, BLACK, 1); // shelf
      t.rect(0.06, 0.08, 0.2, 0.12, 0xe0304a, 2); g.fillStyle(0xffffff, 1); g.fillCircle(t.X(0.16), t.Y(0.14), 3); // "ON AIR" light
      t.line(0.92, 0.5, 0.92, 0.88, 0x3a3a3a, 2); t.line(0.87, 0.88, 0.97, 0.88, 0x3a3a3a, 3); t.ell(0.92, 0.46, 5, 7, CHROME); // studio mic
      t.ell(0.5, 0.94, 0.3 * room.rect.w, 4, 0x3a3842, false);
      // in front: gold records, electric guitar, kick drum, amp
      for (let k = 0; k < 6; k++) { ft.rect(0.42 + k * 0.07, 0.14, 0.05, 0.22, BLACK, 1); f.fillStyle(k % 2 ? GOLD : 0xdfe3ea, 1); f.fillCircle(ft.X(0.445 + k * 0.07), ft.Y(0.25), 3); }
      ft.ell(0.28, 0.66, 14, 18, 0xe0304a); ft.ell(0.28, 0.58, 10, 10, 0xe0304a, false); ft.rect(0.265, 0.6, 0.03, 0.12, 0xfbf8f2, 0, false);
      ft.line(0.46, 0.8, 0.44, 0.88, CHROME, 2); ft.line(0.58, 0.8, 0.6, 0.88, CHROME, 2);
      ft.circ(0.52, 0.76, 13, BLACK); ft.circ(0.52, 0.76, 9, 0xfbf8f2, false); ft.circ(0.52, 0.76, 3, GOLD, false);
      ft.rect(0.66, 0.66, 0.16, 0.24, BLACK, 3); ft.circ(0.74, 0.8, 7, 0x4a4a52, false); ft.rect(0.68, 0.68, 0.12, 0.03, GOLD, 0, false);
    },
    living(g, f, room, objs, H) {
      H.roomShell(g, room, "diamonds");
      const t = H.roomTools(g, room.rect, objs);
      const ft = H.roomTools(f, room.rect, objs);
      const steps = 6, sx = 0.52, sw = (0.98 - sx) / steps, sh = 0.78 / steps;
      const pts = [{ x: t.X(sx), y: t.Y(0.88) }];
      for (let i = 0; i < steps; i++) { pts.push({ x: t.X(sx + i * sw), y: t.Y(0.88 - (i + 1) * sh) }); pts.push({ x: t.X(sx + (i + 1) * sw), y: t.Y(0.88 - (i + 1) * sh) }); }
      pts.push({ x: t.X(0.98), y: t.Y(0.88) });
      g.fillStyle(0xa83a4a, 1); g.fillPoints(pts, true); // red-carpet stairs
      g.lineStyle(1.5, H.OUT, 0.7); g.strokePoints(pts, true);
      for (let i = 0; i < steps; i++) { g.fillStyle(GOLD, 1); g.fillRect(t.X(sx + i * sw), t.Y(0.88 - (i + 1) * sh), room.rect.w * sw, 2); }
      objs.push({ x: t.X(sx), y: t.Y(0.1), w: room.rect.w * (0.98 - sx), h: room.rect.h * 0.78 });
      // in front: brass banister, concert poster, theatre seats, potted palm
      for (let i = 0; i < steps; i++) ft.line(sx + (i + 0.5) * sw, 0.88 - (i + 1) * sh, sx + (i + 0.5) * sw, Math.max(0.03, 0.88 - (i + 1) * sh - 0.2), GOLD_DARK, 1.5);
      ft.line(sx + 0.02, 0.52, 0.97, 0.02, GOLD_DARK, 3);
      ft.rect(0.5, 0.5, 0.04, 0.38, GOLD, 1); ft.circ(0.52, 0.49, 3.5, GOLD_DARK);
      ft.rect(0.08, 0.12, 0.26, 0.24, BLACK, 2); ft.rect(0.11, 0.15, 0.2, 0.18, 0xff8ab0, 0, false);
      f.fillStyle(0xffe066, 1); f.fillCircle(ft.X(0.21), ft.Y(0.22), 4); f.fillRect(ft.X(0.13), ft.Y(0.28), room.rect.w * 0.16, 2);
      ft.rect(0.14, 0.62, 0.3, 0.16, 0x9a2a3a, 6); // row of red velvet seats
      ft.rect(0.1, 0.7, 0.06, 0.18, 0x7a1a2a, 3); ft.rect(0.42, 0.7, 0.06, 0.18, 0x7a1a2a, 3);
      ft.rect(0.16, 0.74, 0.26, 0.12, 0xb83a4a, 3);
      ft.line(0.29, 0.62, 0.29, 0.86, 0x7a1a2a, 1.5);
      ft.rect(0.02, 0.8, 0.07, 0.1, GOLD, 2); ft.leaves(0.055, 0.72, 7, 8, 0x3a8a4a);
    },
    kitchen(g, f, room, objs, H) {
      H.roomShell(g, room, "checks");
      const t = H.roomTools(g, room.rect, objs);
      const ft = H.roomTools(f, room.rect, objs);
      t.rect(0.72, 0.06, 0.26, 0.26, 0x3a2a5a, 2); // a neon "SNACKS" sign
      g.lineStyle(2, 0xff6ad0, 1); g.strokeRoundedRect(t.X(0.75), t.Y(0.1), room.rect.w * 0.2, room.rect.h * 0.16, 4);
      t.rect(0.32, 0.62, 0.66, 0.06, 0xfbf8f2, 2); // counter
      t.rect(0.34, 0.68, 0.62, 0.2, 0xd05a6a, 2); // red bar front
      for (let k = 0; k < 3; k++) t.circ(0.44 + k * 0.2, 0.76, 2, GOLD, false);
      // in front: herb box, drinks cooler, popcorn, mug
      ft.rect(0.74, 0.3, 0.22, 0.07, BLACK, 2);
      ft.leaves(0.775, 0.28, 6, 5, 0x5f9a3a); ft.leaves(0.925, 0.28, 6, 5, 0x6fb84a);
      ft.rect(0.04, 0.22, 0.24, 0.66, 0x4a4a5a, 6); ft.rect(0.06, 0.25, 0.2, 0.6, 0xbfe3f5, 4, false); // glass-door drinks cooler
      for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) ft.rect(0.08 + k * 0.06, 0.3 + r * 0.18, 0.035, 0.1, [0xe0304a, 0x3a8ae8, 0x4ab85a][(r + k) % 3], 1, false);
      ft.rect(0.33, 0.5, 0.08, 0.12, 0xffffff, 2); // popcorn bucket
      for (let k = 0; k < 3; k++) ft.rect(0.34 + k * 0.025, 0.5, 0.012, 0.12, 0xe0304a, 0, false);
      for (let k = 0; k < 4; k++) { f.fillStyle(0xfff6d8, 1); f.fillCircle(ft.X(0.345 + k * 0.018), ft.Y(0.49), 3); }
      ft.ell(0.55, 0.55, 11, 8, BLACK); ft.line(0.62, 0.53, 0.68, 0.48, BLACK, 3); ft.circ(0.55, 0.47, 2.5, BLACK); // a black kettle
      ft.rect(0.7, 0.42, 0.14, 0.2, 0x8c9cf0, 4); ft.rect(0.7, 0.4, 0.14, 0.05, 0x6a78d0, 3); // the periwinkle coffee machine (still here)
      ft.rect(0.73, 0.49, 0.08, 0.03, 0x4a54a0, 1); ft.rect(0.745, 0.54, 0.05, 0.07, 0xffffff, 2);
      ft.circ(0.815, 0.465, 1.8, 0xf2f2ff, false);
    },
    sunroom(g, f, room, objs, H) {
      const r = room.rect;
      g.fillStyle(room.color, 1); g.fillRect(r.x, r.y, r.w, r.h);
      const t = H.roomTools(g, r, objs);
      const ft = H.roomTools(f, r, objs);
      for (let k = 0; k < 4; k++) { // dressing-room mirrors ringed with bulbs (where the windows were)
        t.rect(0.04 + k * 0.165, 0.08, 0.13, 0.36, 0xe8f4ff, 4);
        for (let b = 0; b < 4; b++) { g.fillStyle(0xfff1a8, 1); g.fillCircle(t.X(0.05 + k * 0.165 + b * 0.037), t.Y(0.06), 2); }
      }
      g.fillStyle(0x6a4a3a, 1); g.fillRect(r.x, r.y + r.h * 0.88, r.w, r.h * 0.12);
      // the stage door (the back door's secret still works)
      H.roomTools(g, r).rect(0.71, 0.16, 0.14, 0.72, BLACK, 2);
      H.roomTools(g, r).rect(0.72, 0.18, 0.12, 0.7, 0x4a4a5a, 2);
      t.circ(0.78, 0.31, 7, 0xffe066, false); g.lineStyle(1.5, H.OUT, 0.7); g.strokeCircle(t.X(0.78), t.Y(0.31), 7);
      g.fillStyle(GOLD, 1); g.fillCircle(t.X(0.825), t.Y(0.56), 2.5);
      g.fillStyle(0xe0304a, 1); g.fillRoundedRect(t.X(0.725), t.Y(0.9), r.w * 0.11, 4, 2);
      // cymbal stand, bench, palm (behind)
      t.rect(0.48, 0.66, 0.04, 0.22, CHROME, 1); t.rect(0.45, 0.86, 0.1, 0.04, CHROME, 1);
      t.rect(0.22, 0.7, 0.24, 0.08, BLACK, 2);
      t.rect(0.23, 0.78, 0.015, 0.1, 0x3a3842, 0); t.rect(0.43, 0.78, 0.015, 0.1, 0x3a3842, 0);
      t.rect(0.6, 0.76, 0.045, 0.12, BLACK, 2); t.leaves(0.622, 0.7, 7, 8, 0x3a8a4a);
      // in front: hanging palms, the cymbal, folded jackets
      for (const fx of [0.14, 0.92]) {
        ft.line(fx, 0, fx, 0.2, 0x5a5a5a, 1);
        ft.rect(fx - 0.03, 0.2, 0.06, 0.08, GOLD, 2);
        ft.leaves(fx, 0.36, 8, 10, 0x3a8a4a);
      }
      ft.ell(0.5, 0.64, 22, 5, GOLD); ft.ell(0.5, 0.63, 18, 3, 0xf8e08a, false);
      ft.rect(0.24, 0.58, 0.07, 0.12, 0xff6a8a, 5); ft.rect(0.37, 0.58, 0.07, 0.12, 0x6ad0ff, 5);
    },
  },
};

// ======================================================================
// 🏰 CASTLE
// ======================================================================
const castle = {
  rooms: {
    attic: { name: "Tower Loft", color: 0xd8cfb8 },
    bedroom: { name: "Royal Chamber", color: 0xc9b8e8 },
    studio: { name: "Minstrels' Gallery", color: 0xe8d4a8 },
    living: { name: "Great Hall", color: 0xd8a8a8 },
    kitchen: { name: "Castle Kitchen", color: 0xd8c8a8 },
    sunroom: { name: "Courtyard", color: 0xb8d8a8 },
  },
  art: {
    attic(g, f, room, objs, H) {
      const t = H.roomTools(g, { x: 0, y: 0, w: 1, h: 1 }, objs);
      const ft = H.roomTools(f, { x: 0, y: 0, w: 1, h: 1 }, objs);
      g.fillStyle(room.color, 1); g.fillTriangle(180, 22, 24, 150, 336, 150);
      g.lineStyle(1, STONE_DARK, 0.5);
      for (let y = 40; y < 140; y += 12) { const half = 156 * ((y - 22) / 128); g.lineBetween(180 - half, y, 180 + half, y); }
      g.fillStyle(0x9a8a74, 1); g.fillPoints([{ x: 36, y: 140 }, { x: 324, y: 140 }, { x: 336, y: 150 }, { x: 24, y: 150 }], true);
      // an arrow-slit window with sky, and candles in sconces
      t.rect(173, 66, 14, 34, STONE_DARK, 6); t.rect(176, 70, 8, 26, 0xbfe3f5, 3, false);
      for (const x of [120, 240]) { g.fillStyle(0xfff3a0, 1); g.fillEllipse(x, 90, 4, 7); g.fillStyle(0xfbf8f2, 1); g.fillRect(x - 2, 93, 4, 8); }
      t.ell(180, 145, 46, 3.5, RED, false); // a red rug
      t.rect(140, 114, 18, 26, GOLD, 2); t.rect(143, 117, 12, 20, 0x8a6ab8, 0, false); // a little tapestry
      // ---- in front of the bird ----
      ft.rect(116, 68, 8, 72, OAK, 0); ft.rect(236, 68, 8, 72, OAK, 0);
      f.lineStyle(7, OAK_DARK, 1); f.lineBetween(180, 22, 24, 150); f.lineBetween(180, 22, 336, 150);
      ft.rect(160, 99, 40, 9, STONE, 2); // a stone sill with little flowers
      for (let k = 0; k < 6; k++) { f.fillStyle([0xffe066, 0xffffff, 0xc9a0f2][k % 3], 1); f.fillCircle(164 + k * 6.4, 99, 2.4); }
      ft.rect(84, 116, 50, 24, 0x8a5a2a, 3); ft.rect(84, 122, 50, 4, GOLD_DARK, 0, false); // a treasure chest
      ft.rect(106, 124, 6, 7, GOLD, 1);
      ft.rect(252, 122, 24, 18, 0x9a6a3c, 4); ft.line(252, 127, 276, 127, 0x5a3a1e, 1.5); ft.line(252, 135, 276, 135, 0x5a3a1e, 1.5); // a barrel
      ft.ell(264, 122, 13, 3.5, 0xb8864a);
    },
    bedroom(g, f, room, objs, H) {
      H.roomShell(g, room, "plain");
      stoneWall(g, room.rect, 0x8a7ab0);
      const t = H.roomTools(g, room.rect, objs);
      const ft = H.roomTools(f, room.rect, objs);
      t.rect(0.02, 0.04, 0.62, 0.06, GOLD, 2); // canopy top
      t.rect(0.56, 0.06, 0.06, 0.78, ROYAL, 3);
      t.circ(0.9, 0.56, 3, GOLD); // a little crown
      // in front: carved headboard, royal bed, tapestry, writing desk, gilded mirror
      ft.rect(0.16, 0.3, 0.4, 0.3, OAK, 10);
      f.fillStyle(GOLD, 1); f.fillTriangle(ft.X(0.3), ft.Y(0.42), ft.X(0.36), ft.Y(0.34), ft.X(0.42), ft.Y(0.42));
      ft.rect(0.12, 0.6, 0.48, 0.26, ROYAL, 4);
      ft.ell(0.27, 0.6, 12, 6, 0xfbf8f2); ft.ell(0.47, 0.6, 12, 6, 0xfbf8f2);
      ft.rect(0.12, 0.7, 0.48, 0.16, 0x5a3a98, 3); ft.line(0.12, 0.72, 0.6, 0.72, GOLD, 1.5);
      ft.rect(0.1, 0.06, 0.08, 0.78, ROYAL, 3);
      ft.rect(0.68, 0.6, 0.3, 0.06, OAK, 2); ft.rect(0.7, 0.66, 0.04, 0.22, OAK_DARK, 0); ft.rect(0.92, 0.66, 0.04, 0.22, OAK_DARK, 0);
      ft.circ(0.9, 0.56, 3, GOLD);
      ft.ell(0.77, 0.42, 9, 14, GOLD); ft.ell(0.77, 0.42, 6, 10, 0xe8f4ff, false);
    },
    studio(g, f, room, objs, H) {
      H.roomShell(g, room, "plain");
      stoneWall(g, room.rect, 0xb8a078);
      const t = H.roomTools(g, room.rect, objs);
      const ft = H.roomTools(f, room.rect, objs);
      t.rect(0.4, 0.36, 0.5, 0.05, OAK, 1); // shelf
      t.rect(0.06, 0.06, 0.18, 0.28, RED, 2); // a banner
      g.fillStyle(GOLD, 1); g.fillCircle(t.X(0.15), t.Y(0.18), 4);
      t.line(0.92, 0.5, 0.92, 0.88, OAK_DARK, 2); t.line(0.87, 0.88, 0.97, 0.88, OAK_DARK, 3); t.rect(0.88, 0.42, 0.08, 0.08, 0xfbf8f2, 1); // music stand
      t.ell(0.5, 0.94, 0.3 * room.rect.w, 4, RED, false);
      // in front: books and scrolls, lute, tabor drum, a wooden chest
      for (let k = 0; k < 6; k++) ft.rect(0.42 + k * 0.07, 0.14, 0.05, 0.22, [0x8a2a2a, 0x2a5a8a, 0xe8dcc0, 0x2a6a3a, 0x6a3a8a, 0xe8dcc0][k], 1);
      ft.ell(0.28, 0.66, 14, 18, 0xc98a4a); ft.ell(0.28, 0.58, 10, 10, 0xc98a4a, false); ft.circ(0.28, 0.65, 4, 0x3a2614, false);
      ft.line(0.46, 0.8, 0.44, 0.88, OAK_DARK, 2); ft.line(0.58, 0.8, 0.6, 0.88, OAK_DARK, 2);
      ft.circ(0.52, 0.76, 13, 0xe8dcc0); ft.circ(0.52, 0.76, 9, RED, false);
      ft.rect(0.66, 0.66, 0.16, 0.24, OAK, 3); ft.line(0.66, 0.74, 0.82, 0.74, GOLD_DARK, 2); ft.circ(0.74, 0.8, 3, GOLD, false);
    },
    living(g, f, room, objs, H) {
      H.roomShell(g, room, "plain");
      stoneWall(g, room.rect, 0xa87878);
      const t = H.roomTools(g, room.rect, objs);
      const ft = H.roomTools(f, room.rect, objs);
      const steps = 6, sx = 0.52, sw = (0.98 - sx) / steps, sh = 0.78 / steps;
      const pts = [{ x: t.X(sx), y: t.Y(0.88) }];
      for (let i = 0; i < steps; i++) { pts.push({ x: t.X(sx + i * sw), y: t.Y(0.88 - (i + 1) * sh) }); pts.push({ x: t.X(sx + (i + 1) * sw), y: t.Y(0.88 - (i + 1) * sh) }); }
      pts.push({ x: t.X(0.98), y: t.Y(0.88) });
      g.fillStyle(STONE, 1); g.fillPoints(pts, true); // stone stairs
      g.lineStyle(1.5, H.OUT, 0.7); g.strokePoints(pts, true);
      for (let i = 0; i < steps; i++) { g.fillStyle(0xd8d0c0, 1); g.fillRect(t.X(sx + i * sw), t.Y(0.88 - (i + 1) * sh), room.rect.w * sw, 2.5); }
      objs.push({ x: t.X(sx), y: t.Y(0.1), w: room.rect.w * (0.98 - sx), h: room.rect.h * 0.78 });
      // in front: oak banister, a royal portrait, a long bench with cushions, a fern in an urn
      for (let i = 0; i < steps; i++) ft.line(sx + (i + 0.5) * sw, 0.88 - (i + 1) * sh, sx + (i + 0.5) * sw, Math.max(0.03, 0.88 - (i + 1) * sh - 0.2), OAK_DARK, 1.5);
      ft.line(sx + 0.02, 0.52, 0.97, 0.02, OAK_DARK, 3);
      ft.rect(0.5, 0.5, 0.04, 0.38, OAK, 1); ft.circ(0.52, 0.49, 3.5, GOLD);
      ft.rect(0.08, 0.12, 0.26, 0.24, GOLD, 2); ft.rect(0.11, 0.15, 0.2, 0.18, 0x6a8ab8, 0, false);
      f.fillStyle(GOLD, 1); f.fillTriangle(ft.X(0.17), ft.Y(0.22), ft.X(0.21), ft.Y(0.17), ft.X(0.25), ft.Y(0.22)); // a crown in the picture
      ft.rect(0.14, 0.62, 0.3, 0.16, OAK, 6);
      ft.rect(0.1, 0.7, 0.06, 0.18, OAK_DARK, 3); ft.rect(0.42, 0.7, 0.06, 0.18, OAK_DARK, 3);
      ft.rect(0.16, 0.74, 0.26, 0.12, RED, 3);
      ft.rect(0.02, 0.8, 0.07, 0.1, STONE, 2); ft.leaves(0.055, 0.72, 7, 8, 0x4f8a3a);
    },
    kitchen(g, f, room, objs, H) {
      H.roomShell(g, room, "plain");
      stoneWall(g, room.rect, 0x9a8a6a);
      const t = H.roomTools(g, room.rect, objs);
      const ft = H.roomTools(f, room.rect, objs);
      t.rect(0.72, 0.06, 0.26, 0.26, STONE_DARK, 8); t.rect(0.75, 0.1, 0.2, 0.2, 0xbfe3f5, 6, false); // an arched window
      t.rect(0.32, 0.62, 0.66, 0.06, OAK, 2); // a long oak table-top
      t.rect(0.34, 0.68, 0.62, 0.2, 0x9a6a3c, 2);
      for (let k = 0; k < 3; k++) t.circ(0.44 + k * 0.2, 0.76, 2, 0x3a2614, false);
      // in front: hanging herbs, the larder cupboard, a bread crock, a copper kettle
      ft.rect(0.74, 0.3, 0.22, 0.07, OAK, 2);
      ft.leaves(0.775, 0.28, 6, 5, 0x5f9a3a); ft.leaves(0.925, 0.28, 6, 5, 0x6fb84a);
      ft.rect(0.04, 0.22, 0.24, 0.66, OAK, 6);
      ft.line(0.16, 0.24, 0.16, 0.86, OAK_DARK, 2); ft.circ(0.14, 0.52, 1.8, GOLD, false); ft.circ(0.18, 0.52, 1.8, GOLD, false);
      ft.rect(0.33, 0.5, 0.08, 0.12, 0xd8c8a8, 3); ft.rect(0.32, 0.48, 0.1, 0.03, 0x9a8a6a, 1);
      ft.ell(0.55, 0.55, 11, 8, 0xc87a4a); ft.line(0.62, 0.53, 0.68, 0.48, 0xc87a4a, 3); ft.circ(0.55, 0.47, 2.5, 0xa85a2a);
      ft.rect(0.7, 0.42, 0.14, 0.2, 0x8c9cf0, 4); ft.rect(0.7, 0.4, 0.14, 0.05, 0x6a78d0, 3); // the periwinkle coffee machine (still here)
      ft.rect(0.73, 0.49, 0.08, 0.03, 0x4a54a0, 1); ft.rect(0.745, 0.54, 0.05, 0.07, 0xffffff, 2);
      ft.circ(0.815, 0.465, 1.8, 0xf2f2ff, false);
    },
    sunroom(g, f, room, objs, H) {
      const r = room.rect;
      g.fillStyle(room.color, 1); g.fillRect(r.x, r.y, r.w, r.h);
      const t = H.roomTools(g, r, objs);
      const ft = H.roomTools(f, r, objs);
      for (let k = 0; k < 4; k++) { // stone arches looking out over the grounds
        t.rect(0.04 + k * 0.165, 0.06, 0.13, 0.6, STONE, 10);
        t.rect(0.055 + k * 0.165, 0.1, 0.1, 0.54, 0xbfe3f5, 8, false);
      }
      g.fillStyle(0xc8bca8, 1); g.fillRect(r.x, r.y + r.h * 0.88, r.w, r.h * 0.12);
      g.lineStyle(1, STONE_DARK, 0.5); for (let x = r.x + 16; x < r.x + r.w; x += 22) g.lineBetween(x, r.y + r.h * 0.88, x, r.y + r.h);
      // the castle's back gate (the back door's secret still works)
      H.roomTools(g, r).rect(0.71, 0.16, 0.14, 0.72, OAK_DARK, 6);
      H.roomTools(g, r).rect(0.72, 0.18, 0.12, 0.7, OAK, 5);
      t.circ(0.78, 0.31, 7, 0x3a2614, false); g.lineStyle(1.5, H.OUT, 0.7); g.strokeCircle(t.X(0.78), t.Y(0.31), 7);
      g.lineStyle(1.5, 0x3a3a42, 1); for (const fy of [0.4, 0.62, 0.8]) g.lineBetween(t.X(0.72), t.Y(fy), t.X(0.84), t.Y(fy));
      g.fillStyle(GOLD, 1); g.fillCircle(t.X(0.825), t.Y(0.56), 2.5);
      g.fillStyle(RED, 1); g.fillRoundedRect(t.X(0.725), t.Y(0.9), r.w * 0.11, 4, 2);
      // fountain pedestal, stone bench, a rose bush in a pot
      t.rect(0.48, 0.66, 0.04, 0.22, STONE, 1); t.rect(0.45, 0.86, 0.1, 0.04, STONE, 1);
      t.rect(0.22, 0.7, 0.24, 0.08, STONE, 2);
      t.rect(0.23, 0.78, 0.015, 0.1, STONE_DARK, 0); t.rect(0.43, 0.78, 0.015, 0.1, STONE_DARK, 0);
      t.rect(0.6, 0.76, 0.045, 0.12, STONE_DARK, 2); t.leaves(0.622, 0.7, 7, 8, 0x4f8a3a);
      g.fillStyle(0xe0304a, 1); g.fillCircle(t.X(0.61), t.Y(0.66), 2.2); g.fillCircle(t.X(0.64), t.Y(0.72), 2.2);
      // in front: hanging ferns in iron baskets, the fountain bowl, cushions
      for (const fx of [0.14, 0.92]) {
        ft.line(fx, 0, fx, 0.2, 0x3a3a42, 1);
        ft.rect(fx - 0.03, 0.2, 0.06, 0.08, 0x5a5a62, 2);
        ft.leaves(fx, 0.36, 8, 10, 0x4f8a3a);
      }
      ft.ell(0.5, 0.64, 22, 5, STONE); ft.ell(0.5, 0.63, 18, 3, 0x9fd3f5, false);
      ft.rect(0.24, 0.58, 0.07, 0.12, RED, 5); ft.rect(0.37, 0.58, 0.07, 0.12, ROYAL, 5);
    },
  },
};

export const THEMES = { music, castle };
