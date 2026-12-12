// The 🛒 Shop's tabs, at the top of each of its screens:
//   🎤 BIRDSSEED (BIRDSSEED/ShopScene.js) · 📚 Story Bundle 1 · 💛 Supporter (scenes/DonateScene.js)
// 📚 Story Bundle 1 holds the two story packs, with a toggle between them (addBundleTabs):
//   🏰 Once Upon a Seed... (ONCEUPONASEED/CastleShopScene.js) · 🌀 A Tear Through Timelines (TIMELINES/RiftShopScene.js)
// Switching keeps where ‹ Back goes.

import { FONT, fitText } from "./Common.js";
import { tick } from "./Sfx.js";

const BUNDLE = ["CastleShopScene", "RiftShopScene"];
const TABS = [[["ShopScene"], "🎤 BIRDSSEED"], [BUNDLE, "📚 Story Bundle 1"], [["DonateScene"], "💛 Supporter"]];
const PACKS = [["CastleShopScene", "🏰 Once Upon a Seed..."], ["RiftShopScene", "🌀 Timelines"]];
const LEFT = 104, RIGHT = 376, GAP = 8, Y = 33;

/** Draw the tabs; `active` = this screen's scene key. */
export function addShopTabs(scene, active, back) {
  const w = (RIGHT - LEFT - GAP * (TABS.length - 1)) / TABS.length;
  TABS.forEach(([keys, label], k) => {
    const on = keys.includes(active);
    const x = LEFT + k * (w + GAP);
    const g = scene.add.graphics().setDepth(10);
    g.fillStyle(on ? 0xf2d16b : 0x3a3226, 1).fillRoundedRect(x, Y - 19, w, 38, 12);
    g.lineStyle(on ? 2.5 : 1.5, 0x000000, on ? 1 : 0.5).strokeRoundedRect(x, Y - 19, w, 38, 12);
    fitText(scene.add.text(x + w / 2, Y, label, { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: on ? "#1d1a14" : "#f3ead8" }).setOrigin(0.5).setDepth(10), w - 8, 30, 9);
    if (!on) scene.add.zone(x + w / 2, Y, w, 44).setDepth(11).setInteractive({ useHandCursor: true }).onTap(() => { tick(); scene.scene.start(keys[0], { back }); });
  });
  if (BUNDLE.includes(active)) addBundleTabs(scene, active, back);
}

/** Inside 📚 Story Bundle 1: a toggle between its two packs (where the "🛒 Shop" heading would be). */
function addBundleTabs(scene, active, back) {
  const left = 20, right = 370, gap = 8, y = 80, w = (right - left - gap) / PACKS.length;
  PACKS.forEach(([key, label], k) => {
    const on = key === active, x = left + k * (w + gap);
    const g = scene.add.graphics().setDepth(10);
    g.fillStyle(on ? 0x6a4a9a : 0xffffff, on ? 1 : 0.7).fillRoundedRect(x, y - 14, w, 28, 14);
    g.lineStyle(1.5, 0x000000, on ? 0.9 : 0.35).strokeRoundedRect(x, y - 14, w, 28, 14);
    fitText(scene.add.text(x + w / 2, y, label, { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: on ? "#ffffff" : "#3a3226" }).setOrigin(0.5).setDepth(10), w - 10, 24, 9);
    if (!on) scene.add.zone(x + w / 2, y, w, 34).setDepth(11).setInteractive({ useHandCursor: true }).onTap(() => { tick(); scene.scene.start(key, { back }); });
  });
}
