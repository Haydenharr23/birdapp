// A Tear Through Timelines' last reward: the title screen behind a great castle
// window, the restored multiverse shining outside it (after the End of All
// Things; Heather can turn it off from the castle hall's 🪟 button).

import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { ownsPack } from "../BIRDSSEED/Owned.js";
import { TIMELINES } from "./PackData.js";
import { drawMultiverse, titleBgOn } from "./RiftHallScene.js";

/** Draw it (behind everything) if it's earned and switched on. Returns true if drawn. */
export function addMultiverseTitle(scene) {
  let on = false;
  try { on = ownsPack(TIMELINES) && titleBgOn(); } catch { on = false; }
  if (!on) return false;
  const g = scene.add.graphics().setDepth(-10);
  // the stone wall
  g.fillGradientStyle(0x2a2238, 0x2a2238, 0x16121e, 0x16121e, 1).fillRect(0, 0, W, H);
  // the window: a tall arch, the multiverse outside
  const x = 22, y = 30, w = W - 44, h = 700;
  drawMultiverse(g, x, y + w / 2 - 40, w, h - w / 2 + 40);
  g.fillGradientStyle(0xfff2c8, 0xfff2c8, 0xffd27a, 0xffd27a, 1).fillRect(x, y + w / 2 - 40, w, 60);
  // (the arch's round top)
  g.fillStyle(0xfff2c8, 1).fillCircle(W / 2, y + w / 2, w / 2).fillRect(x, y + w / 2, w, 20);
  for (let k = 0; k < 40; k++) g.fillStyle(0xffffff, 0.8).fillCircle(x + 20 + Math.random() * (w - 40), y + 40 + Math.random() * (h - 80), Math.random() * 1.6 + 0.4);
  // the frame and its lead lines
  g.lineStyle(10, 0x3a3048, 1).strokeCircle(W / 2, y + w / 2, w / 2);
  g.fillStyle(0x2a2238, 1).fillRect(x - 6, y + w / 2, 10, h - w / 2).fillRect(x + w - 4, y + w / 2, 10, h - w / 2).fillRect(x - 6, y + h - 4, w + 12, 12);
  g.fillStyle(0x2a2238, 1).fillRect(0, y + w / 2, x - 4, h).fillRect(x + w + 4, y + w / 2, W - x - w, h);
  g.lineStyle(3, 0x3a3048, 0.6).lineBetween(W / 2, y, W / 2, y + h).lineBetween(x, y + h * 0.55, x + w, y + h * 0.55);
  // (the wall above the arch's shoulders)
  g.fillStyle(0x2a2238, 1).fillRect(0, 0, x, y + w / 2).fillRect(x + w, 0, W - x - w, y + w / 2);
  return true;
}
