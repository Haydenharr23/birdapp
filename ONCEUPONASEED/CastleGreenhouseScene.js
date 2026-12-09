// Level 3's room, the Sunroom: the princess's greenhouse. Nine plants on the
// shelves; now and then one asks for water, sun or fertilizer. Pick the right
// tool along the bottom, then tap the plant. Left 10 seconds it wilts; 5 more
// and it dies (3 dead plants and the spirit despairs). Fix 25 plants to free the Haunted Knight.

import Phaser from "phaser";
import { GAME_WIDTH as W } from "../src/game/config.js";
import { FONT } from "../src/game/ui/Common.js";
import { chime, pop, tick, warn } from "../src/game/ui/Sfx.js";
import CastleBase, { SERIF, addChar } from "./CastleBase.js";

export const PLANTS_TO_WIN = 25;
export const WILT_AFTER = 10;
export const DIE_AFTER = 5; // more seconds once wilted
export const DEAD_LIMIT = 3;
const NEEDS = { water: { emoji: "💧", name: "Water", color: 0x4aa8ff }, sun: { emoji: "☀️", name: "Sun", color: 0xffd040 }, feed: { emoji: "🧪", name: "Fertilizer", color: 0x9a6ad8 } };
const FLOWERS = ["🌷", "🌻", "🌹", "🪴", "🌺", "🌼", "🌵", "🌸", "🍀"];

export default class CastleGreenhouseScene extends CastleBase {
  constructor() { super("CastleGreenhouseScene"); }

  create() {
    this.frame("The Sunroom", { bg: 0x163020, sub: "Pick water, sun or fertilizer, then tap the plant that needeth it" });
    const g = this.add.graphics();
    // glass walls
    g.fillStyle(0x9be8c8, 0.12).fillRect(0, 130, W, 560);
    g.lineStyle(3, 0xdffaff, 0.25);
    for (let x = 0; x <= W; x += 65) g.lineBetween(x, 130, x, 690);
    for (let y = 130; y <= 690; y += 70) g.lineBetween(0, y, W, y);
    // shelves
    for (let r = 0; r < 3; r++) g.fillStyle(0x6a4a2a, 1).fillRect(24, 270 + r * 140, W - 48, 12);
    this.dead = 0;
    this.fixed = 0;
    this.tool = "water";
    this.plants = Array.from({ length: 9 }, (_, k) => {
      const x = 75 + (k % 3) * 120, y = 236 + Math.floor(k / 3) * 140;
      const pot = this.add.graphics();
      pot.fillStyle(0xb85a2a, 1).fillRect(x - 24, y + 8, 48, 26);
      pot.fillStyle(0xd06a34, 1).fillRect(x - 28, y + 4, 56, 8);
      const flower = this.add.text(x, y - 12, FLOWERS[k], { fontSize: "46px" }).setOrigin(0.5, 0.8);
      const ring = this.add.graphics().setDepth(5);
      const bubble = this.add.text(x + 30, y - 60, "", { fontSize: "26px", backgroundColor: "#ffffffcc", padding: { x: 4, y: 2 } }).setOrigin(0.5).setDepth(6).setVisible(false);
      const zone = this.add.zone(x, y - 20, 110, 130).setInteractive();
      const p = { k, x, y, pot, flower, ring, bubble, base: FLOWERS[k], need: null, t: 0, wilted: false, deadT: 0 };
      zone.on("pointerdown", () => this.care(p));
      return p;
    });
    // the tools
    this.toolButtons = {};
    Object.entries(NEEDS).forEach(([id, n], k) => {
      const x = W / 2 + (k - 1) * 122, y = 744;
      const bg = this.add.graphics();
      const label = this.add.text(x, y - 8, n.emoji, { fontSize: "34px" }).setOrigin(0.5);
      const name = this.add.text(x, y + 26, n.name, { fontFamily: FONT, fontSize: "12px", fontStyle: "bold", color: "#1d1a14" }).setOrigin(0.5);
      this.add.zone(x, y, 112, 92).setInteractive().on("pointerdown", () => { this.tool = id; tick(); this.paintTools(); });
      this.toolButtons[id] = { bg, x, y, label, name };
    });
    this.paintTools();
    this.knight = addChar(this, "haunted-knight", W - 46, 124, 56).setAlpha(0.75);
    this.tweens.add({ targets: this.knight, y: 116, alpha: 0.5, duration: 1100, yoyo: true, repeat: -1 });
    this.statusText = this.add.text(18, 118, "", { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#c8ffd8" }).setOrigin(0, 0.5);
    this.updateStatus();
    this.add.text(W / 2, 812, "\"Tend them well… they are all she hath left.\"", { fontFamily: SERIF, fontSize: "13px", fontStyle: "italic", color: "#c8ffd8" }).setOrigin(0.5);
    this.banner("Tend the garden!", { size: 34, ms: 900 });
    this.spawnT = 1.2;
    this.time.delayedCall(1000, () => { this.running = true; });
  }

  paintTools() {
    for (const [id, b] of Object.entries(this.toolButtons)) {
      const on = this.tool === id;
      b.bg.clear().fillStyle(0x000000, 0.3).fillRoundedRect(b.x - 54, b.y - 42 + 4, 108, 84, 16)
        .fillStyle(on ? 0xfff2a8 : 0xd8d0c0, 1).fillRoundedRect(b.x - 54, b.y - 42 + (on ? 3 : 0), 108, 84, 16)
        .lineStyle(on ? 4 : 2, on ? NEEDS[id].color : 0x000000, 1).strokeRoundedRect(b.x - 54, b.y - 42 + (on ? 3 : 0), 108, 84, 16);
    }
  }

  updateStatus() {
    this.statusText.setText(`🌱 ${this.fixed} / ${PLANTS_TO_WIN}   💀 ${this.dead} / ${DEAD_LIMIT}`);
  }

  update(_, ms) {
    if (!this.running || this.ended || this.paused) return;
    const dt = ms / 1000;
    const prog = this.fixed / PLANTS_TO_WIN;
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      const free = this.plants.filter((p) => !p.need && !p.gone);
      if (free.length) this.ask(Phaser.Utils.Array.GetRandom(free));
      this.spawnT = Phaser.Math.Linear(2.4, 1.05, prog) * (0.75 + Math.random() * 0.5);
    }
    for (const p of this.plants) {
      if (p.gone) { p.deadT -= dt; if (p.deadT <= 0) this.regrow(p); continue; }
      if (!p.need) continue;
      p.t += dt;
      const limit = p.wilted ? DIE_AFTER : WILT_AFTER;
      const f = Math.min(1, p.t / limit);
      p.ring.clear().lineStyle(5, p.wilted ? 0xff5a4a : 0xffffff, 0.9).beginPath()
        .arc(p.bubble.x, p.bubble.y, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - f)).strokePath();
      if (!p.wilted && p.t >= WILT_AFTER) {
        p.wilted = true; p.t = 0;
        p.flower.setText("🥀").setTint(0x9a8a6a);
        warn();
      } else if (p.wilted && p.t >= DIE_AFTER) this.die(p);
    }
  }

  ask(p) {
    const need = Phaser.Utils.Array.GetRandom(Object.keys(NEEDS));
    p.need = need; p.t = 0; p.wilted = false;
    p.bubble.setText(NEEDS[need].emoji).setVisible(true).setScale(0);
    this.tweens.add({ targets: p.bubble, scale: 1, duration: 200, ease: "Back.easeOut" });
  }

  care(p) {
    if (!this.running || this.ended || this.paused || !p.need || p.gone) return;
    if (p.need !== this.tool) {
      tick();
      p.t += 2; // the wrong thing: it only makes matters worse
      this.tweens.add({ targets: p.flower, x: p.x + 6, duration: 50, yoyo: true, repeat: 2, onComplete: () => p.flower.setX(p.x) });
      return;
    }
    pop();
    const fx = this.add.text(p.x, p.y - 40, NEEDS[p.need].emoji, { fontSize: "30px" }).setOrigin(0.5).setDepth(8);
    this.tweens.add({ targets: fx, y: p.y - 6, alpha: 0, duration: 380, onComplete: () => fx.destroy() });
    p.need = null; p.wilted = false;
    p.bubble.setVisible(false); p.ring.clear();
    p.flower.setText(p.base).clearTint();
    this.tweens.add({ targets: p.flower, scale: 1.25, duration: 140, yoyo: true });
    this.fixed += 1;
    this.updateStatus();
    if (this.fixed >= PLANTS_TO_WIN) {
      this.running = false;
      chime();
      this.plants.forEach((q) => { q.bubble.setVisible(false); q.ring.clear(); });
      this.victory("The garden flourisheth!", { room: true });
    }
  }

  die(p) {
    p.need = null; p.gone = true; p.deadT = 3;
    p.bubble.setVisible(false); p.ring.clear();
    p.flower.setText("💀").clearTint();
    this.dead += 1;
    this.updateStatus();
    this.cameras.main.shake(150, 0.006);
    if (this.dead >= DEAD_LIMIT) {
      this.running = false;
      this.defeat("Too many of the princess's plants have perished… The ghost weepeth. Try again.");
    }
  }

  regrow(p) {
    p.gone = false; p.wilted = false;
    p.flower.setText("🌱").setScale(0.5);
    this.tweens.add({ targets: p.flower, scale: 1, duration: 500, onComplete: () => p.flower.setText(p.base) });
  }
}
