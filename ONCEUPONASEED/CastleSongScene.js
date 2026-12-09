// Level 4's room, the Princess's Cell: the dragon keeps Canariana behind
// glass so he can watch her. Only the secret bird song, sung at just the
// right notes, can break it. Four lights glide down four lanes toward the four
// buttons: as each light reaches its button, press and hold it for as long as
// the light lasts. Ten notes; a miss or a wrong note costs one of 3 hearts.

import { GAME_WIDTH as W } from "../src/game/config.js";
import { FONT } from "../src/game/ui/Common.js";
import { boom, note, warn } from "../src/game/ui/Sfx.js";
import CastleBase, { SERIF, addChar } from "./CastleBase.js";

/** The secret song: [lane, seconds held]. */
export const SECRET_SONG = [[0, 0.5], [2, 0.35], [1, 0.8], [3, 0.4], [2, 0.6], [0, 0.35], [3, 0.9], [1, 0.4], [2, 0.5], [3, 1.1]];
const PITCH = [523, 659, 784, 1047];
const COLORS = [0xff6a8a, 0xffd040, 0x5ad8a0, 0x6aa8ff];
const LANE_X = (k) => W / 2 + (k - 1.5) * 86;
const HIT_Y = 640;
const SPEED = 230; // (× the level's pace: this.speed)
const LEAD = 2.2; // seconds before the first note reaches the line
const GAP = 0.5;

export default class CastleSongScene extends CastleBase {
  constructor() { super("CastleSongScene"); }

  create() {
    this.speed = SPEED * this.diff.pace;
    this.frame("The Princess's Cell", { bg: 0x14102a, sub: "As each light reacheth its button, press and hold it" });
    this.addHearts(3);
    // Canariana behind the glass
    this.princess = addChar(this, "princess-canariana", W / 2, 220, 120);
    this.glass = this.add.graphics().setDepth(5);
    this.cracks = this.add.graphics().setDepth(6);
    this.drawGlass();
    this.add.text(W / 2, 312, "\"Sing it true, and the glass shall shatter!\"", { fontFamily: SERIF, fontSize: "14px", fontStyle: "italic", color: "#e8d8ff" }).setOrigin(0.5).setDepth(7);
    // lanes
    const g = this.add.graphics();
    for (let k = 0; k < 4; k++) {
      g.fillStyle(COLORS[k], 0.08).fillRect(LANE_X(k) - 36, 330, 72, HIT_Y - 330);
      g.lineStyle(2, COLORS[k], 0.4).strokeRect(LANE_X(k) - 36, 330, 72, HIT_Y - 330);
    }
    // the lights on the line, and the buttons
    this.lights = []; this.held = [false, false, false, false];
    for (let k = 0; k < 4; k++) {
      const light = this.add.circle(LANE_X(k), HIT_Y, 30, COLORS[k], 0.25).setStrokeStyle(4, COLORS[k]).setDepth(10);
      this.lights.push(light);
      const btn = this.add.graphics().setDepth(10);
      const draw = (on) => btn.clear().fillStyle(0x000000, 0.35).fillRoundedRect(LANE_X(k) - 38, 712 + 4, 76, 84, 16)
        .fillStyle(on ? 0xffffff : COLORS[k], 1).fillRoundedRect(LANE_X(k) - 38, 712 + (on ? 3 : 0), 76, 84, 16)
        .lineStyle(3, 0x000000, 1).strokeRoundedRect(LANE_X(k) - 38, 712 + (on ? 3 : 0), 76, 84, 16);
      draw(false);
      this.add.text(LANE_X(k), 754, "♪", { fontFamily: FONT, fontSize: "34px", fontStyle: "bold", color: "#1d1a14" }).setOrigin(0.5).setDepth(11);
      const z = this.add.zone(LANE_X(k), 740, 84, 150).setInteractive().setDepth(12);
      z.on("pointerdown", () => { draw(true); this.press(k); });
      const up = () => { draw(false); this.release(k); };
      z.on("pointerup", up); z.on("pointerout", up);
    }
    this.input.addPointer(2);
    // the notes (only seen inside the lanes)
    const clip = this.make.graphics({ add: false });
    clip.fillStyle(0xffffff, 1).fillRect(0, 330, W, HIT_Y + 44 - 330);
    const mask = clip.createGeometryMask();
    let t = LEAD;
    this.notes = SECRET_SONG.map(([lane, dur], i) => {
      const n = { i, lane, at: t, dur, state: "coming" };
      t += dur + GAP;
      n.bar = this.add.rectangle(LANE_X(lane), 0, 56, Math.max(26, dur * this.speed), COLORS[lane], 0.95).setOrigin(0.5, 1).setStrokeStyle(3, 0xffffff).setDepth(8).setVisible(false).setMask(mask);
      return n;
    });
    this.sung = 0;
    this.countText = this.add.text(W / 2, 686, "", { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#e8d8ff" }).setOrigin(0.5).setDepth(10);
    this.updateCount();
    this.clock = -1;
    this.banner("Sing the secret song!", { size: 30, ms: 900 });
    this.time.delayedCall(900, () => { this.clock = 0; });
  }

  drawGlass() {
    this.glass.clear().fillStyle(0x9be8ff, 0.28).fillRoundedRect(W / 2 - 90, 140, 180, 160, 8).lineStyle(4, 0xdffaff, 0.9).strokeRoundedRect(W / 2 - 90, 140, 180, 160, 8);
  }

  updateCount() { this.countText.setText(`Notes sung: ${this.sung} / ${SECRET_SONG.length}`); }

  crack() {
    const c = this.cracks;
    const cx = W / 2 + (Math.random() - 0.5) * 120, cy = 160 + Math.random() * 120;
    c.lineStyle(2, 0xffffff, 0.9);
    for (let k = 0; k < 4; k++) {
      const a = Math.random() * Math.PI * 2, len = 20 + Math.random() * 40;
      c.lineBetween(cx, cy, cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    }
  }

  press(lane) {
    if (this.clock < 0 || this.ended || this.paused) return;
    this.held[lane] = true;
    this.lights[lane].setFillStyle(COLORS[lane], 0.95);
    const n = this.notes.find((q) => q.lane === lane && q.state === "coming" && Math.abs(q.at - this.clock) < 0.28);
    if (n) {
      n.state = "holding";
      n.heldFrom = this.clock;
      note(PITCH[lane], n.dur + 0.1);
    } else if (!this.notes.some((q) => q.state === "holding" && q.lane === lane)) {
      this.wrong("A sour note!");
    }
  }

  release(lane) {
    if (!this.held[lane]) return;
    this.held[lane] = false;
    this.lights[lane].setFillStyle(COLORS[lane], 0.25);
    const n = this.notes.find((q) => q.lane === lane && q.state === "holding");
    if (n) this.finishNote(n, this.clock - n.heldFrom >= n.dur * 0.7 - 0.08);
  }

  finishNote(n, ok) {
    n.state = ok ? "sung" : "missed";
    n.bar.setVisible(false);
    if (ok) {
      this.sung += 1;
      this.updateCount();
      this.crack();
      this.tweens.add({ targets: this.lights[n.lane], scale: 1.4, duration: 120, yoyo: true });
      if (this.sung >= SECRET_SONG.length) this.shatter();
    } else this.wrong("Hold it longer!");
  }

  wrong(why) {
    warn();
    this.banner(why, { size: 22, y: 380, ms: 450, color: "#ff8a9a" });
    if (this.loseHeart()) this.defeat("The glass holdeth fast… Canariana humbly suggesteth thou try again.");
  }

  update(_, ms) {
    if (this.clock < 0 || this.ended || this.paused) return;
    this.clock += ms / 1000;
    for (const n of this.notes) {
      if (n.state === "sung" || n.state === "missed") continue;
      // where the note's head is: it reaches the line at n.at
      const headY = HIT_Y - (n.at - this.clock) * this.speed;
      const h = Math.max(26, n.dur * this.speed);
      if (n.state === "holding") {
        const left = Math.max(0, n.at + n.dur - this.clock);
        n.bar.setVisible(true).setPosition(LANE_X(n.lane), HIT_Y).setSize(56, Math.max(4, left * this.speed));
        if (this.clock >= n.at + n.dur) this.finishNote(n, true);
        continue;
      }
      n.bar.setVisible(headY > 330 && headY - h < HIT_Y + 40).setPosition(LANE_X(n.lane), headY);
      if (this.clock > n.at + 0.3) { this.finishNote(n, false); }
    }
  }

  shatter() {
    boom();
    this.glass.clear(); this.cracks.clear();
    for (let k = 0; k < 24; k++) {
      const shard = this.add.triangle(W / 2 + (Math.random() - 0.5) * 160, 140 + Math.random() * 160, 0, 0, 14, 4, 6, 18, 0xdffaff, 0.9).setDepth(20);
      this.tweens.add({ targets: shard, y: shard.y + 300 + Math.random() * 200, x: shard.x + (Math.random() - 0.5) * 200, angle: 360, alpha: 0, duration: 900 });
    }
    this.tweens.add({ targets: this.princess, scale: this.princess.scale * 1.2, duration: 300, yoyo: true });
    this.victory("The glass shattereth!", { room: true, game: "song" });
  }
}
