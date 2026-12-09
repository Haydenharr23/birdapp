// Level 2's room, the Pantry: put everything back where it goes. Each round
// shows the shelves set right for a few moments, then the food tumbles into
// the basket: drag each thing back to its spot within a minute. A wrong spot
// sends it back to the basket and costs 3 seconds. Sort the pantry 5 times
// (more things each round) to free the baker.

import Phaser from "phaser";
import { GAME_WIDTH as W } from "../src/game/config.js";
import { FONT } from "../src/game/ui/Common.js";
import { pop, tock, warn, rustle } from "../src/game/ui/Sfx.js";
import CastleBase, { SERIF, addChar } from "./CastleBase.js";

export const PANTRY_ROUNDS = 5;
export const ROUND_SECONDS = 60;
export const ITEMS_PER_ROUND = [4, 5, 6, 7, 8];
const FOODS = ["🍞", "🧀", "🥕", "🍎", "🍯", "🥚", "🧂", "🍷", "🥔", "🧅", "🍗", "🥛", "🍐", "🥧"];
const COLS = 3, ROWS = 3, SLOT_W = 96, SLOT_H = 82;
const SHELF_X = (W - COLS * SLOT_W) / 2, SHELF_Y = 190;
const slotPos = (k) => ({ x: SHELF_X + (k % COLS) * SLOT_W + SLOT_W / 2, y: SHELF_Y + Math.floor(k / COLS) * (SLOT_H + 18) + SLOT_H / 2 });

export default class CastlePantryScene extends CastleBase {
  constructor() { super("CastlePantryScene"); }

  create() {
    this.frame("The Pantry", { bg: 0x2a1a10, sub: "Remember where everything goes, then drag it all back" });
    const g = this.add.graphics();
    g.fillStyle(0x5a3a20, 1).fillRoundedRect(SHELF_X - 16, SHELF_Y - 20, COLS * SLOT_W + 32, ROWS * (SLOT_H + 18) + 24, 10);
    for (let r = 0; r < ROWS; r++) {
      const y = SHELF_Y + r * (SLOT_H + 18) + SLOT_H;
      g.fillStyle(0x8a5a30, 1).fillRect(SHELF_X - 10, y, COLS * SLOT_W + 20, 10);
    }
    for (let k = 0; k < COLS * ROWS; k++) {
      const p = slotPos(k);
      g.lineStyle(2, 0xf4e4c1, 0.25).strokeRoundedRect(p.x - SLOT_W / 2 + 6, p.y - SLOT_H / 2 + 4, SLOT_W - 12, SLOT_H - 8, 8);
    }
    // the basket
    g.fillStyle(0x8a5a2a, 1).fillRoundedRect(20, 520, W - 40, 190, 24);
    g.lineStyle(4, 0x4a2a10, 1).strokeRoundedRect(20, 520, W - 40, 190, 24);
    for (let x = 40; x < W - 30; x += 24) g.lineStyle(2, 0x6a4018, 0.7).lineBetween(x, 524, x - 10, 706);
    this.baker = addChar(this, "baker", W - 60, 770, 70);
    this.add.text(20, 742, "\"Oh, mine aching dough… where doth it all go?\"", { fontFamily: SERIF, fontSize: "13px", fontStyle: "italic", color: "#f4e4c1", wordWrap: { width: W - 110 } });
    this.roundText = this.add.text(W / 2, 118, "", { fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: "#ffcf8a" }).setOrigin(0.5);
    this.timerText = this.add.text(W / 2, 488, "", { fontFamily: FONT, fontSize: "22px", fontStyle: "bold", color: "#f4e4c1" }).setOrigin(0.5);
    this.round = Math.max(0, (this.resume?.round ?? 1) - 1); // (Try again: back on the round you lost)
    this.items = [];
    this.input.on("dragstart", (_p, obj) => { if (this.placing) { obj.setDepth(50).setScale(1.25); tock(); } });
    this.input.on("drag", (_p, obj, x, y) => { if (this.placing) obj.setPosition(x, y); });
    this.input.on("dragend", (_p, obj) => this.drop(obj));
    this.nextRound();
  }

  /** Try again: back on the round you lost. */
  resumePoint() {
    return this.round > 1 ? { at: { round: this.round }, label: `Round ${this.round}` } : null;
  }

  async nextRound() {
    this.round += 1;
    if (this.round > PANTRY_ROUNDS) return this.victory("The pantry is sorted!", { room: true });
    this.items.forEach((i) => i.destroy());
    this.items = [];
    this.placing = false;
    this.roundText.setText(`Round ${this.round} of ${PANTRY_ROUNDS}`);
    const n = Math.min(COLS * ROWS, ITEMS_PER_ROUND[this.round - 1] + this.diff.extraItems);
    const slots = Phaser.Utils.Array.Shuffle([...Array(COLS * ROWS).keys()]).slice(0, n);
    const foods = Phaser.Utils.Array.Shuffle([...FOODS]).slice(0, n);
    // the right way, shown for a few moments
    this.timerText.setText("Remember!");
    foods.forEach((f, k) => {
      const p = slotPos(slots[k]);
      const t = this.add.text(p.x, p.y, f, { fontSize: "46px" }).setOrigin(0.5).setDepth(10);
      t.slot = slots[k];
      t.setScale(0); this.tweens.add({ targets: t, scale: 1, duration: 250, delay: k * 60, ease: "Back.easeOut" });
      this.items.push(t);
    });
    const look = 2600 + n * 350;
    for (let s = Math.ceil(look / 1000); s > 0; s--) {
      if (this.ended) return;
      this.timerText.setText(`Remember! ${s}`);
      await this.wait(1000);
    }
    if (this.ended) return;
    // into the basket, all jumbled up
    rustle();
    const spots = Phaser.Utils.Array.Shuffle(this.items.map((_, k) => k));
    this.items.forEach((t, k) => {
      const col = spots[k] % 5, row = Math.floor(spots[k] / 5);
      t.home = { x: 64 + col * 66, y: 572 + row * 78 };
      this.tweens.add({ targets: t, x: t.home.x, y: t.home.y, angle: Phaser.Math.Between(-25, 25), duration: 450, ease: "Cubic.easeIn" });
      t.setInteractive({ draggable: true, useHandCursor: true });
      t.placed = false;
    });
    await this.wait(480);
    this.placing = true;
    this.timeLeft = Math.round(ROUND_SECONDS * this.diff.time);
  }

  drop(obj) {
    if (!this.placing || obj.placed) return;
    obj.setScale(1).setDepth(10);
    let best = null, bd = 60;
    for (let k = 0; k < COLS * ROWS; k++) {
      const p = slotPos(k), d = Math.hypot(p.x - obj.x, p.y - obj.y);
      if (d < bd) { bd = d; best = k; }
    }
    if (best === null) return this.tweens.add({ targets: obj, x: obj.home.x, y: obj.home.y, duration: 200 });
    if (best === obj.slot) {
      const p = slotPos(best);
      obj.placed = true;
      obj.disableInteractive();
      pop();
      this.tweens.add({ targets: obj, x: p.x, y: p.y, angle: 0, duration: 150 });
      const ok = this.add.text(p.x + 30, p.y - 30, "✓", { fontFamily: FONT, fontSize: "22px", fontStyle: "bold", color: "#8aff9a" }).setOrigin(0.5).setDepth(11);
      this.tweens.add({ targets: ok, alpha: 0, y: p.y - 50, duration: 700, onComplete: () => ok.destroy() });
      if (this.items.every((i) => i.placed)) {
        this.placing = false;
        this.tweens.add({ targets: this.baker, y: this.baker.y - 16, duration: 150, yoyo: true, repeat: 2 });
        this.banner(this.round < PANTRY_ROUNDS ? "Well sorted!" : "Perfect!", { size: 32, y: 420, ms: 700, color: "#8aff9a" });
        this.time.delayedCall(1100, () => this.nextRound());
      }
    } else {
      warn();
      this.timeLeft -= 3;
      this.banner("Not there! −3 s", { size: 22, y: 470, ms: 450, color: "#ff8a6a" });
      this.tweens.add({ targets: obj, x: obj.home.x, y: obj.home.y, duration: 250 });
    }
  }

  update(_, ms) {
    if (!this.placing || this.ended || this.paused) return;
    this.timeLeft -= ms / 1000;
    const s = Math.max(0, Math.ceil(this.timeLeft));
    this.timerText.setText(`⏳ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`).setColor(s <= 10 ? "#ff8a6a" : "#f4e4c1");
    if (this.timeLeft <= 0) {
      this.placing = false;
      this.defeat("Out of time! The pantry is still a mess, and the baker is still lost in it.");
    }
  }
}
