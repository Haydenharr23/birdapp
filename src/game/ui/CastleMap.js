// 🏰 Castle (a map from Once Upon a Seed..., ui/Maps.js): the game plays inside
// a castle hall. Behind everything: a stone-brick wall, two tall arched
// windows with stars, the queen's purple-and-gold banners, flickering torches,
// a flagstone floor and a few embers drifting up. Like the Music Hall it's
// drawn in dark ink, faintly, over the background's own colour, so it suits
// every pastel and the game in front stays easy to read.

import { GAME_WIDTH, GAME_HEIGHT } from "../config.js";

const DEPTH = -1000; // behind every game's own pieces
const INK = 0x1d1a14;
const PURPLE = 0x6a3fb0, GOLD = 0xf5d23a;

export function addCastleHall(scene) {
  const W = GAME_WIDTH, H = GAME_HEIGHT;
  const g = scene.add.graphics().setDepth(DEPTH).setScrollFactor(0);

  // stone bricks: staggered rows
  const bh = 34, bw = 72;
  g.lineStyle(2, INK, 0.11);
  for (let row = 0, y = 0; y < H; row++, y += bh) {
    g.lineBetween(0, y, W, y);
    for (let x = (row % 2) * (bw / 2); x < W; x += bw) g.lineBetween(x, y, x, y + bh);
  }
  // a few darker stones, here and there
  g.fillStyle(INK, 0.05);
  for (let k = 0; k < 18; k++) {
    const row = (k * 7) % Math.ceil(H / bh), col = (k * 5) % Math.ceil(W / bw);
    g.fillRect(col * bw + (row % 2) * (bw / 2) + 2, row * bh + 2, bw - 4, bh - 4);
  }

  // two tall arched windows, a night sky with stars inside
  const win = (cx, top, w, h) => {
    g.fillStyle(INK, 0.22);
    g.fillRect(cx - w / 2, top + w / 2, w, h - w / 2);
    g.fillCircle(cx, top + w / 2, w / 2);
    g.lineStyle(5, INK, 0.28);
    g.strokeRect(cx - w / 2, top + w / 2, w, h - w / 2);
    g.beginPath(); g.arc(cx, top + w / 2, w / 2, Math.PI, 0); g.strokePath();
    g.lineStyle(4, INK, 0.25);
    g.lineBetween(cx, top + 4, cx, top + h); // the mullion
    g.lineBetween(cx - w / 2, top + w / 2 + (h - w / 2) * 0.45, cx + w / 2, top + w / 2 + (h - w / 2) * 0.45);
    g.fillStyle(0xffffff, 0.55);
    for (let k = 0; k < 6; k++) g.fillCircle(cx - w / 2 + 8 + ((k * 23) % (w - 16)), top + 18 + ((k * 37) % (h - 30)), k % 3 ? 1.5 : 2.5);
  };
  win(W * 0.2, H * 0.2, 64, 150);
  win(W * 0.8, H * 0.2, 64, 150);

  // banners hanging from the top: purple, gold trim, a little crown, swallowtail ends
  const banner = (cx, w, h) => {
    g.fillStyle(INK, 0.35).fillRect(cx - w / 2 - 8, 6, w + 16, 6); // the rod
    g.fillStyle(PURPLE, 0.5);
    g.fillPoints([{ x: cx - w / 2, y: 12 }, { x: cx + w / 2, y: 12 }, { x: cx + w / 2, y: 12 + h }, { x: cx, y: 12 + h - 22 }, { x: cx - w / 2, y: 12 + h }], true);
    g.lineStyle(3, GOLD, 0.6);
    g.strokePoints([{ x: cx - w / 2 + 5, y: 12 }, { x: cx - w / 2 + 5, y: 12 + h - 10 }], false);
    g.strokePoints([{ x: cx + w / 2 - 5, y: 12 }, { x: cx + w / 2 - 5, y: 12 + h - 10 }], false);
    // the crown
    const y = 12 + h * 0.36;
    g.fillStyle(GOLD, 0.7);
    g.fillRect(cx - 13, y, 26, 8);
    g.fillTriangle(cx - 13, y, cx - 13, y - 13, cx - 5, y);
    g.fillTriangle(cx - 6, y, cx, y - 16, cx + 6, y);
    g.fillTriangle(cx + 5, y, cx + 13, y - 13, cx + 13, y);
  };
  // (at the edges, clear of the game's title in the middle)
  banner(W * 0.06, 34, 86);
  banner(W * 0.94, 34, 86);

  // torches in iron sconces, one each side, halfway down
  const torchY = H * 0.56;
  const flames = [];
  for (const x of [26, W - 26]) {
    g.fillStyle(INK, 0.4);
    g.fillRect(x - 4, torchY, 8, 34);
    g.fillTriangle(x - 12, torchY, x + 12, torchY, x, torchY + 12);
    const glow = scene.add.circle(x, torchY - 10, 40, 0xffb347, 0.14).setDepth(DEPTH).setScrollFactor(0);
    const outer = scene.add.ellipse(x, torchY - 12, 20, 30, 0xff7a2a, 0.75).setDepth(DEPTH).setScrollFactor(0);
    const inner = scene.add.ellipse(x, torchY - 9, 10, 17, 0xffe066, 0.9).setDepth(DEPTH).setScrollFactor(0);
    flames.push({ glow, outer, inner, phase: Math.random() * 10 });
  }

  // the flagstone floor
  const floor = H - 54;
  g.fillStyle(INK, 0.12).fillRect(0, floor, W, H - floor);
  g.lineStyle(2, INK, 0.16);
  g.lineBetween(0, floor, W, floor);
  for (let x = 0; x < W; x += 64) g.lineBetween(x, floor, x - 18, H);

  // embers drifting up from the torches
  const embers = [];
  for (let i = 0; i < 10; i++) {
    const e = scene.add.circle(0, 0, 1.6 + (i % 3) * 0.6, i % 2 ? GOLD : 0xff9a4a, 0.7).setDepth(DEPTH).setScrollFactor(0);
    embers.push({ e, side: i % 2, t: Math.random() });
  }
  const placeEmber = (m) => { m.x0 = (m.side ? W - 26 : 26) + (Math.random() - 0.5) * 16; };
  embers.forEach(placeEmber);

  const tick = (time, delta) => {
    for (const f of flames) {
      const k = Math.sin(time / 90 + f.phase) * 0.5 + Math.sin(time / 37 + f.phase * 2) * 0.5;
      f.outer.setScale(1 + k * 0.08, 1 + k * 0.14);
      f.inner.setScale(1 - k * 0.06, 1 + k * 0.1);
      f.glow.setAlpha(0.12 + k * 0.04);
    }
    for (const m of embers) {
      m.t += delta / 4200;
      if (m.t > 1) { m.t = 0; placeEmber(m); }
      m.e.setPosition(m.x0 + Math.sin(m.t * 9 + m.side) * 10 + (m.side ? -1 : 1) * m.t * 40, torchY - 20 - m.t * 220).setAlpha(0.75 * (1 - m.t));
    }
  };
  scene.events.on("update", tick);
  scene.events.once("shutdown", () => scene.events.off("update", tick));
  return [g, ...flames.flatMap((f) => [f.glow, f.outer, f.inner]), ...embers.map((m) => m.e)];
}
