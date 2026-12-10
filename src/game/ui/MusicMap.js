// 🎵 Music Hall (a BIRDSSEED pack map, ui/Maps.js): the game plays on a concert
// stage. Behind everything: stage lights, music staffs with notes drifting
// along them, and a row of piano keys along the bottom. Drawn in the
// background's own colour family (darkened ink), so it suits every pastel and
// dark text stays readable over it.

import { GAME_WIDTH, GAME_HEIGHT } from "../config.js";
import { cosmeticRandom } from "./CosmeticRandom.js"; // (looks and sounds: never the seeded randomness of a race or daily puzzle)

const NOTE_GLYPHS = ["♪", "♫", "♩", "♬"];
// the members' colours (BIRDSSEED/PackData.js MEMBERS), for the notes
const NOTE_COLORS = ["#ff5a7a", "#4aa8ff", "#f2a93b", "#8a5cff", "#3cdc5a"];
const DEPTH = -1000; // behind every game's own pieces

export function addMusicStage(scene) {
  const W = GAME_WIDTH, H = GAME_HEIGHT;
  const g = scene.add.graphics().setDepth(DEPTH).setScrollFactor(0);

  // stage lights: soft beams fanning down from the top
  for (const [x, tilt] of [[W * 0.18, 0.35], [W * 0.5, 0], [W * 0.82, -0.35]]) {
    g.fillStyle(0xffffff, 0.16);
    g.fillTriangle(x, -10, x + tilt * H - 120, H, x + tilt * H + 120, H);
  }

  // music staffs: three bands of five lines
  const staffTops = [H * 0.16, H * 0.46, H * 0.74];
  g.lineStyle(2, 0x1d1a14, 0.2);
  for (const top of staffTops) for (let k = 0; k < 5; k++) g.lineBetween(0, top + k * 10, W, top + k * 10);
  // a treble-clef-ish swirl at the start of each staff
  const clefs = staffTops.map((top) => scene.add.text(14, top + 20, "𝄞", { fontFamily: "serif", fontSize: "54px", color: "#1d1a14" })
    .setOrigin(0, 0.5).setAlpha(0.25).setDepth(DEPTH).setScrollFactor(0));

  // piano keys along the bottom edge
  const keyH = 46, keys = 14, kw = W / keys, top = H - keyH;
  g.fillStyle(0xffffff, 0.55).fillRect(0, top, W, keyH);
  g.lineStyle(1.5, 0x1d1a14, 0.3);
  for (let k = 0; k <= keys; k++) g.lineBetween(k * kw, top, k * kw, H);
  g.fillStyle(0x1d1a14, 0.42);
  for (let k = 0; k < keys - 1; k++) if (![2, 6].includes(k % 7)) g.fillRect((k + 1) * kw - kw * 0.3, top, kw * 0.6, keyH * 0.6);

  // notes drifting along the staffs, bobbing up and down the lines
  const notes = [];
  for (let i = 0; i < 15; i++) {
    const staff = staffTops[i % 3];
    const t = scene.add.text(cosmeticRandom() * W, staff + 20, NOTE_GLYPHS[i % 4], {
      fontFamily: "serif", fontSize: `${28 + (i % 3) * 8}px`, color: NOTE_COLORS[i % NOTE_COLORS.length],
    }).setOrigin(0.5).setAlpha(0.6).setDepth(DEPTH).setScrollFactor(0);
    notes.push({ t, staff, speed: 14 + cosmeticRandom() * 16, phase: cosmeticRandom() * Math.PI * 2 });
  }
  const tick = (time, delta) => {
    for (const n of notes) {
      n.t.x += (n.speed * delta) / 1000;
      if (n.t.x > W + 20) n.t.x = -20;
      n.t.y = n.staff + 20 + Math.sin(time / 900 + n.phase) * 18;
    }
  };
  scene.events.on("update", tick);
  scene.events.once("shutdown", () => scene.events.off("update", tick));
  return [g, ...clefs, ...notes.map((n) => n.t)];
}
