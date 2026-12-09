// CastleCrawl's own screen (Once Upon a Seed...): the castle, the five floors
// to pick from (each unlocks once you reach it), replays of each room's
// mini-game once its floor is beaten (where the replay skins are won), and
// how many of the pack's skins you've collected.

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { FONT, addHomeButton, fitText, showDialog } from "../src/game/ui/Common.js";
import { getWallet } from "../src/game/ui/Points.js";
import { setSetting } from "../src/game/ui/Settings.js";
import { tick } from "../src/game/ui/Sfx.js";
import { PARCHMENT, SERIF, STORY_FONT, addChar } from "./CastleBase.js";
import { drawCastle, drawLandscape } from "./CastleScenery.js";
import { checkCastleComplete, record, replayRoom, startLevel, goTo } from "./Castle.js";
import { CASTLE_SECRETS, CASTLE_SKINS, LEVELS } from "./PackData.js";

const ROOM_GAMES = {
  1: [["CastleForgeScene", "🔨 Forge"]],
  2: [["CastlePantryScene", "🧺 Pantry"]],
  3: [["CastleGreenhouseScene", "🌱 Garden"]],
  4: [["CastleSongScene", "🎵 Song"], ["CastleClimbScene", "🧗 Climb"]],
  5: [["CastleDragonScene", "🐉 Dragonspresso"]],
};

export default class CastleScene extends Phaser.Scene {
  constructor() { super("CastleScene"); }

  create() {
    this.cameras.main.setBackgroundColor(0x140e1c);
    setSetting("homeTab", "castle");
    try { checkCastleComplete(); } catch (e) { console.error(e); } // (Ye Olde ThereBirdfore: every other pack skin and secret)
    addHomeButton(this, () => this.scene.start("HomeScene"), "‹ Home");
    drawLandscape(this, 0, 60, W, 230, { night: true });
    drawCastle(this, W / 2, 290, 0.62, { night: true });
    this.add.rectangle(0, 290, W, H - 290, 0x140e1c).setOrigin(0);
    this.add.text(W / 2, 318, "CastleCrawl", { fontFamily: STORY_FONT, fontSize: "46px", color: "#f2d16b", stroke: "#2a1008", strokeThickness: 5 }).setOrigin(0.5);
    this.add.text(W / 2, 356, "Once Upon a Seed...", { fontFamily: SERIF, fontSize: "16px", fontStyle: "italic", color: PARCHMENT }).setOrigin(0.5);

    const r = record();
    const owned = new Set(getWallet().birds);
    const all = [...CASTLE_SKINS, ...CASTLE_SECRETS];
    const have = all.filter((s) => owned.has(s.id)).length;
    this.add.text(W - 14, 26, `🏰 ${have} / ${all.length} skins`, { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: PARCHMENT, backgroundColor: "#3a2a44", padding: { x: 10, y: 8 } }).setOrigin(1, 0.5);

    // the main button: begin, or carry on from the highest floor reached
    const fresh = !r.introSeen && !r.cleared.length;
    const next = Math.min(5, r.reached);
    this.bigButton(W / 2, 404, fresh ? "📖 Open the storybook" : r.cleared.includes(5) ? "📖 Read the tale again" : `▶ Continue: Level ${next}`,
      () => (fresh || r.cleared.includes(5) ? goTo(this, { step: 0 }) : startLevel(this, next)));

    // the floors
    LEVELS.forEach((L, k) => {
      const y = 470 + k * 66;
      const open = L.n <= r.reached;
      const done = r.cleared.includes(L.n);
      const g = this.add.graphics();
      g.fillStyle(open ? 0x3a2a44 : 0x241c2c, 1).fillRoundedRect(14, y - 28, W - 28, 58, 12);
      g.lineStyle(2, done ? 0xf2d16b : 0x000000, done ? 0.9 : 0.6).strokeRoundedRect(14, y - 28, W - 28, 58, 12);
      const face = addChar(this, open ? L.monster : "doin-time", 44, y, 40);
      if (!open) face.setTint(0x222222);
      this.add.text(72, y - 11, `Level ${L.n} · ${L.name}`, { fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: open ? "#ffffff" : "#8a8090" }).setOrigin(0, 0.5);
      this.add.text(72, y + 11, open ? (done ? `✓ Beaten · room: ${L.room}` : `The hall, then ${L.room}`) : "🔒 Reach it to unlock", { fontFamily: FONT, fontSize: "12px", color: open ? "#d8c8e8" : "#6a6070" }).setOrigin(0, 0.5);
      if (open) this.add.zone(W / 2 - 60, y, W - 150, 58).setInteractive({ useHandCursor: true }).onTap(() => { tick(); startLevel(this, L.n); });
      // replay a beaten floor's room game (where its replay skins come from)
      if (done) {
        const games = ROOM_GAMES[L.n];
        games.forEach(([key, label], j) => {
          const bx = W - 26 - (games.length - 1 - j) * 72 - 34;
          const b = this.add.text(bx, y, label, { fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b", padding: { x: 6, y: 8 }, fixedWidth: 68, align: "center" }).setOrigin(0.5).setInteractive({ useHandCursor: true });
          fitText(b, 68, 34, 8);
          b.onTap(() => { tick(); replayRoom(this, key); });
        });
      } else if (open) {
        this.add.text(W - 30, y, "▶", { fontFamily: FONT, fontSize: "22px", color: "#f2d16b" }).setOrigin(0.5);
      }
    });
    // ↺ Restart story: back to the very first page of the storybook (skins and unlocked floors are kept)
    if (!fresh) {
      const restart = this.add.text(W / 2, 788, "↺ Restart story", { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: PARCHMENT, backgroundColor: "#3a2a44", padding: { x: 14, y: 8 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      restart.onTap(() => {
        tick();
        const box = showDialog(this, {
          title: "Restart the story?", replay: false,
          message: "Go back to the very start of the storybook and play the whole tale again, floor by floor.\nYour skins and unlocked floors are kept.",
          primary: { label: "📖 Restart", onPress: () => goTo(this, { step: 0 }) },
          secondary: { label: "Cancel", onPress: () => box.destroy() },
          depth: 9000,
        });
      });
    }
    this.add.text(W / 2, 826, "Beat a floor, then replay its room for more skins.", { fontFamily: FONT, fontSize: "12px", color: "#a898b8" }).setOrigin(0.5);
  }

  bigButton(x, y, label, fn) {
    const t = this.add.text(x, y, label, { fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b", padding: { x: 20, y: 12 }, fixedWidth: 300, align: "center" }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    fitText(t, 300, 50, 12);
    t.onTap(() => { tick(); fn(); });
    return t;
  }
}
