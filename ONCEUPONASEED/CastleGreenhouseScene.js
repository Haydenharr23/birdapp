// Level 3's room, the Sunroom: the princess's greenhouse. Nine plants on the
// shelves (drawn in ONCEUPONASEED/PlantArt.js); now and then one asks for
// water, sun or fertilizer. Pick the right tool along the bottom, then tap the
// plant. Left WILT_AFTER seconds it wilts; DIE_AFTER more and it dies
// (DEAD_LIMIT dead plants and the spirit despairs). The wrong tool costs the
// plant time. Later on, plants get greedy: some ask for two things, one after
// the other. Fix PLANTS_TO_WIN plants to free the Haunted Knight.

import Phaser from "phaser";
import { GAME_WIDTH as W } from "../src/game/config.js";
import { FONT } from "../src/game/ui/Common.js";
import { chime, pop, tick, warn } from "../src/game/ui/Sfx.js";
import CastleBase, { SERIF, addChar } from "./CastleBase.js";
import { PLANTS, PLANT_H, needKey, plantKey, sproutKey } from "./PlantArt.js";

export const PLANTS_TO_WIN = 30;
export const WILT_AFTER = 7;
export const DIE_AFTER = 4; // more seconds once wilted
export const DEAD_LIMIT = 3;
const WRONG_TOOL_COST = 3; // seconds off the plant's clock
const DOUBLE_FROM = 0.3; // past this share of the way, some plants ask for two things…
const DOUBLE_CHANCE = 0.4; // …this often
const SPAWN = [2.0, 0.85]; // seconds between requests: at the start, at the end
const NEEDS = { water: { name: "Water", color: 0x4aa8ff }, sun: { name: "Sun", color: 0xffd040 }, feed: { name: "Fertilizer", color: 0x9a6ad8 } };
const PLANT_SHOW_H = 112; // how tall a plant shows (its texture is drawn at 2×)
const ICON_SHOW = 30; // a need's icon in a plant's bubble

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
    const scale = PLANT_SHOW_H / PLANT_H;
    this.plants = Array.from({ length: 9 }, (_, k) => {
      const x = 75 + (k % 3) * 120, y = 236 + Math.floor(k / 3) * 140;
      const img = this.add.image(x, y + 8, plantKey(this, k)).setOrigin(0.5, 1).setScale(scale);
      const pot = this.add.graphics(); // (in front of the plant's stem)
      pot.fillStyle(0x000000, 1).fillRect(x - 26, y + 6, 52, 30).fillRect(x - 30, y + 2, 60, 12);
      pot.fillStyle(0xb85a2a, 1).fillRect(x - 24, y + 8, 48, 26);
      pot.fillStyle(0xd06a34, 1).fillRect(x - 28, y + 4, 56, 8);
      const ring = this.add.graphics().setDepth(5);
      const bubble = this.add.container(x + 30, y - 66).setDepth(6).setVisible(false);
      const zone = this.add.zone(x, y - 30, 112, 136).setInteractive();
      const p = { k, x, y, img, scale, ring, bubble, needs: [], t: 0, wilted: false, deadT: 0 };
      zone.on("pointerdown", () => this.care(p));
      return p;
    });
    // the tools
    this.toolButtons = {};
    Object.entries(NEEDS).forEach(([id, n], k) => {
      const x = W / 2 + (k - 1) * 122, y = 744;
      const bg = this.add.graphics();
      const icon = this.add.image(x, y - 10, needKey(this, id)).setDisplaySize(46, 46);
      const name = this.add.text(x, y + 26, n.name, { fontFamily: FONT, fontSize: "12px", fontStyle: "bold", color: "#1d1a14" }).setOrigin(0.5);
      this.add.zone(x, y, 112, 92).setInteractive().on("pointerdown", () => { this.tool = id; tick(); this.paintTools(); });
      this.toolButtons[id] = { bg, x, y, icon, name };
    });
    this.paintTools();
    this.knight = addChar(this, "haunted-knight", W - 46, 124, 56).setAlpha(0.75);
    this.tweens.add({ targets: this.knight, y: 116, alpha: 0.5, duration: 1100, yoyo: true, repeat: -1 });
    this.statusText = this.add.text(18, 118, "", { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#c8ffd8" }).setOrigin(0, 0.5);
    this.updateStatus();
    this.add.text(W / 2, 812, "\"Tend them well… they are all she hath left.\"", { fontFamily: SERIF, fontSize: "13px", fontStyle: "italic", color: "#c8ffd8" }).setOrigin(0.5);
    this.banner("Tend the garden!", { size: 34, ms: 900 });
    this.spawnT = 1.0;
    this.time.delayedCall(1000, () => { this.running = true; });
  }

  paintTools() {
    for (const [id, b] of Object.entries(this.toolButtons)) {
      const on = this.tool === id;
      const dy = on ? 3 : 0;
      b.bg.clear().fillStyle(0x000000, 0.3).fillRoundedRect(b.x - 54, b.y - 42 + 4, 108, 84, 16)
        .fillStyle(on ? 0xfff2a8 : 0xd8d0c0, 1).fillRoundedRect(b.x - 54, b.y - 42 + dy, 108, 84, 16)
        .lineStyle(on ? 4 : 2, on ? NEEDS[id].color : 0x000000, 1).strokeRoundedRect(b.x - 54, b.y - 42 + dy, 108, 84, 16);
      b.icon.setY(b.y - 10 + dy);
      b.name.setY(b.y + 26 + dy);
    }
  }

  updateStatus() {
    this.statusText.setText(`🌱 ${this.fixed} / ${this.diff.plants ?? PLANTS_TO_WIN}   💀 ${this.dead} / ${this.diff.deadLimit ?? DEAD_LIMIT}`);
  }

  /** Show what a plant wants next, in its bubble (two icons when it wants two things). */
  drawBubble(p) {
    p.bubble.removeAll(true);
    if (!p.needs.length) return p.bubble.setVisible(false);
    const n = p.needs.length, w = 12 + n * (ICON_SHOW + 4);
    const bg = this.add.graphics();
    bg.fillStyle(0xffffff, 0.9).fillRoundedRect(-w / 2, -20, w, 40, 12).lineStyle(2, 0x1d1a14, 1).strokeRoundedRect(-w / 2, -20, w, 40, 12);
    p.bubble.add(bg);
    p.needs.forEach((need, i) => {
      const icon = this.add.image(-w / 2 + 6 + (ICON_SHOW + 4) * i + ICON_SHOW / 2 + 2, 0, needKey(this, need)).setDisplaySize(ICON_SHOW, ICON_SHOW);
      if (i > 0) icon.setAlpha(0.45); // (the next one, after this)
      p.bubble.add(icon);
    });
    p.bubble.setVisible(true);
  }

  update(_, ms) {
    if (!this.running || this.ended || this.paused) return;
    const dt = ms / 1000;
    const prog = this.fixed / (this.diff.plants ?? PLANTS_TO_WIN);
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      const free = this.plants.filter((p) => !p.needs.length && !p.gone);
      if (free.length) this.ask(Phaser.Utils.Array.GetRandom(free), prog);
      this.spawnT = Phaser.Math.Linear(SPAWN[0], SPAWN[1], prog) * (0.75 + Math.random() * 0.5) / this.diff.pace;
    }
    for (const p of this.plants) {
      if (p.gone) { p.deadT -= dt; if (p.deadT <= 0) this.regrow(p); continue; }
      if (!p.needs.length) continue;
      p.t += dt;
      const limit = (p.wilted ? DIE_AFTER : WILT_AFTER) * this.diff.time;
      const f = Math.min(1, p.t / limit);
      const r = p.needs.length > 1 ? 30 : 24;
      p.ring.clear().lineStyle(5, p.wilted ? 0xff5a4a : 0xffffff, 0.9).beginPath()
        .arc(p.bubble.x, p.bubble.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - f)).strokePath();
      if (!p.wilted && p.t >= WILT_AFTER * this.diff.time) {
        p.wilted = true; p.t = 0;
        p.img.setTexture(plantKey(this, p.k, "wilt"));
        warn();
      } else if (p.wilted && p.t >= DIE_AFTER * this.diff.time) this.die(p);
    }
  }

  ask(p, prog) {
    const keys = Object.keys(NEEDS);
    const first = Phaser.Utils.Array.GetRandom(keys);
    p.needs = [first];
    if (prog >= DOUBLE_FROM && Math.random() < DOUBLE_CHANCE) p.needs.push(Phaser.Utils.Array.GetRandom(keys.filter((k) => k !== first)));
    p.t = 0; p.wilted = false;
    this.drawBubble(p);
    p.bubble.setScale(0);
    this.tweens.add({ targets: p.bubble, scale: 1, duration: 200, ease: "Back.easeOut" });
  }

  care(p) {
    if (!this.running || this.ended || this.paused || !p.needs.length || p.gone) return;
    if (p.needs[0] !== this.tool) {
      tick();
      p.t += WRONG_TOOL_COST; // the wrong thing: it only makes matters worse
      this.tweens.add({ targets: p.img, x: p.x + 6, duration: 50, yoyo: true, repeat: 2, onComplete: () => p.img.setX(p.x) });
      return;
    }
    pop();
    const fx = this.add.image(p.x, p.y - 50, needKey(this, p.needs[0])).setDisplaySize(34, 34).setDepth(8);
    this.tweens.add({ targets: fx, y: p.y - 10, alpha: 0, duration: 380, onComplete: () => fx.destroy() });
    p.needs.shift();
    if (p.needs.length) { // (it wants something else too: a little time back, then the next thing)
      p.t = Math.max(0, p.t - 2);
      this.drawBubble(p);
      return;
    }
    p.wilted = false;
    p.bubble.setVisible(false); p.ring.clear();
    p.img.setTexture(plantKey(this, p.k));
    this.tweens.add({ targets: p.img, scale: p.scale * 1.15, duration: 140, yoyo: true });
    this.fixed += 1;
    this.updateStatus();
    if (this.fixed >= (this.diff.plants ?? PLANTS_TO_WIN)) {
      this.running = false;
      chime();
      this.plants.forEach((q) => { q.bubble.setVisible(false); q.ring.clear(); });
      this.victory("The garden flourisheth!", { room: true });
    }
  }

  die(p) {
    p.needs = []; p.gone = true; p.deadT = 3;
    p.bubble.setVisible(false); p.ring.clear();
    p.img.setTexture(plantKey(this, p.k, "dead"));
    this.dead += 1;
    this.updateStatus();
    this.cameras.main.shake(150, 0.006);
    if (this.dead >= (this.diff.deadLimit ?? DEAD_LIMIT)) {
      this.running = false;
      this.defeat("Too many of the princess's plants have perished… The ghost weepeth. Try again.");
    }
  }

  regrow(p) {
    p.gone = false; p.wilted = false;
    p.img.setTexture(sproutKey(this));
    this.time.delayedCall(700, () => { if (!p.gone && !p.needs.length) p.img.setTexture(plantKey(this, p.k)); });
  }
}

export { PLANTS };
