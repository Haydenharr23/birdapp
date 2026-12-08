// The 🛒 Shop's two tabs, at the top of both of its screens:
//   🎤 BIRDSSEED (BIRDSSEED/ShopScene.js) · 💛 Supporter (scenes/DonateScene.js)
// Switching keeps where ‹ Back goes.

import { FONT } from "./Common.js";
import { tick } from "./Sfx.js";

const TABS = [["ShopScene", "🎤 BIRDSSEED"], ["DonateScene", "💛 Supporter"]];
const LEFT = 104, RIGHT = 376, GAP = 8, Y = 33;

/** Draw the tabs; `active` = this screen's scene key. */
export function addShopTabs(scene, active, back) {
  const w = (RIGHT - LEFT - GAP) / TABS.length;
  TABS.forEach(([key, label], k) => {
    const on = key === active;
    const x = LEFT + k * (w + GAP);
    const g = scene.add.graphics().setDepth(10);
    g.fillStyle(on ? 0xf2d16b : 0x3a3226, 1).fillRoundedRect(x, Y - 19, w, 38, 12);
    g.lineStyle(on ? 2.5 : 1.5, 0x000000, on ? 1 : 0.5).strokeRoundedRect(x, Y - 19, w, 38, 12);
    scene.add.text(x + w / 2, Y, label, { fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: on ? "#1d1a14" : "#f3ead8" }).setOrigin(0.5).setDepth(10);
    if (!on) scene.add.zone(x + w / 2, Y, w, 44).setDepth(11).setInteractive({ useHandCursor: true }).onTap(() => { tick(); scene.scene.start(key, { back }); });
  });
}
