// The last fight: Ye EVIL Witch. Three parts:
//   1. Cages: she has jailed your friends. Dodge her bolts (drag to move) and
//      reach each cage; then press its 3 arrows to unlock it. Each friend you
//      free fights beside you.
//   2. The duel: drag along the bottom to dodge, tap above to throw your
//      sword's magic at her (like La Bruja). Your friends attack too.
//   3. At half health she brings Dragonspresso back to life: the dragon fight
//      again, against Bewitched Dragonspresso, with the witch shooting from above
//      (CastleDragonScene, bewitched). Slay her (→ her skin) and it's back here:
//      the witch is stronger now, and the duel goes on until she falls.

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { FONT } from "../src/game/ui/Common.js";
import { boom, chime, pop, tock, warn, zap, whoosh } from "../src/game/ui/Sfx.js";
import CastleBase, { ARROWS, DIRS, addChar } from "./CastleBase.js";
import { drawRoom } from "./CastleScenery.js";
import { HELPERS, NEST_HELPER_BOOST, partyFor } from "./PackData.js";

export const LOCK_KEYS = 3;
export const DRAGON_KEYS = 5;
/** Seconds for each arrow: a cage's lock, and Bewitched Dragonspresso (quicker: the witch is shooting). */
export const LOCK_KEY_TIME = 1.8, DRAGON_KEY_TIME = 1.3;
export const WITCH_HP = 34;
const TOP = 132, BOTTOM = 800;
const MOVE_ZONE = 640; // in the duel, touches below this move you
const HERO = 54;

export default class CastleWitchScene extends CastleBase {
  constructor() { super("CastleWitchScene"); }

  create() {
    this.frame("Ye EVIL Witch", { bg: 0x1a0e22, sub: "Free thy friends: reach each cage and press its arrows" });
    drawRoom(this, 5, TOP, BOTTOM);
    this.add.rectangle(W / 2, (TOP + BOTTOM) / 2, W, BOTTOM - TOP, 0x2a0a40, 0.35);
    this.addHearts(6);
    this.maxHp = Math.round(WITCH_HP * this.diff.witchHp);
    this.witch = { x: W / 2, y: 230, hp: this.maxHp, t: 0, fireT: 1.5, burstT: 5, power: 1 };
    this.witchImg = addChar(this, "evil-witch", this.witch.x, this.witch.y, 120).setDepth(20);
    this.hpBar = this.add.graphics().setDepth(60);
    this.hero = { x: W / 2, y: 700, tx: W / 2, ty: 700, invuln: 0 };
    this.heroImg = addChar(this, partyFor(5).heather, this.hero.x, this.hero.y, HERO).setDepth(25);
    this.shots = [];
    this.friends = [];
    // the cages, around the nest
    const spots = [[70, 360], [W - 70, 360], [70, 560], [W - 70, 560]];
    this.cages = partyFor(5).friends.map((slug, k) => {
      const [x, y] = spots[k];
      const img = addChar(this, slug, x, y, 62).setDepth(18);
      const bars = this.add.graphics().setDepth(19);
      bars.lineStyle(4, 0x8a3ad8, 1);
      for (let b = -32; b <= 32; b += 11) bars.lineBetween(x + b, y - 40, x + b, y + 38);
      bars.lineStyle(5, 0x5a1a8a, 1).strokeRect(x - 36, y - 42, 72, 82);
      const lock = this.add.text(x, y + 46, "🔒", { fontSize: "20px" }).setOrigin(0.5).setDepth(19);
      return { slug, x, y, img, bars, lock, open: false };
    });
    this.phase = "cages";
    this.statusText = this.add.text(W / 2, BOTTOM + 20, "", { fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: "#e8c8ff" }).setOrigin(0.5).setDepth(60);
    this.pad = this.addArrowPad(H - 74, (d) => this.key(d));
    this.pad.setVisible(false);
    this.keyTimer = this.addKeyTimer(W / 2, 512);
    this.promptText = this.add.text(W / 2, 470, "", { fontFamily: FONT, fontSize: "56px", fontStyle: "bold", color: "#fff2a8", stroke: "#000", strokeThickness: 7 }).setOrigin(0.5).setDepth(80);
    this.input.addPointer(2);
    this.input.on("pointerdown", (p) => this.touch(p, true));
    this.input.on("pointermove", (p) => { if (p.isDown) this.touch(p, false); });
    this.input.on("pointerup", () => { this.drag = null; });
    this.updateStatus();
    boom();
    this.stage = "cages";
    if (this.resume?.stage) this.pickUp(this.resume.stage);
    if (!this.diff.tower && this.startData?.hearts > 0) this.setHearts(this.startData.hearts); // (back from Bewitched Dragonspresso with what was left)
    else this.banner("Free thy friends!", { size: 32, ms: 1000, color: "#e8c8ff" });
    this.time.delayedCall(1000, () => { this.running = true; });
  }

  updateStatus() {
    const freed = this.cages.filter((c) => c.open).length;
    if (this.phase === "cages") this.statusText.setText(`Friends freed: ${freed} / ${this.cages.length}`);
    else if (this.phase === "dragon") this.statusText.setText(`Strike Bewitched Dragonspresso: ${this.combo?.done ?? 0} / ${this.diff.dragonKeys ?? DRAGON_KEYS}`);
    else this.statusText.setText("Drag along the bottom to dodge · tap above to strike");
  }

  touch(p, down) {
    if (!this.running || this.ended || this.paused || p.y < TOP) return;
    const h = this.hero;
    if (this.phase === "cages" && !this.combo) {
      if (down) this.drag = { px: p.x, py: p.y, hx: h.tx, hy: h.ty };
      if (!this.drag) return;
      h.tx = Phaser.Math.Clamp(this.drag.hx + (p.x - this.drag.px) * 1.25, 30, W - 30);
      h.ty = Phaser.Math.Clamp(this.drag.hy + (p.y - this.drag.py) * 1.25, 320, BOTTOM - 30);
    } else if (this.phase === "duel" || this.phase === "dragon") {
      if (this.phase === "dragon" && p.y > H - 130) return; // (the arrow pad)
      if (p.y > MOVE_ZONE) { h.tx = Phaser.Math.Clamp(p.x, 30, W - 30); return; }
      if (down && this.phase === "duel") this.throwAt(p.x, p.y);
    }
  }

  update(_, ms) {
    if (!this.running || this.ended || this.paused) return;
    const dt = Math.min(ms / 1000, 0.05);
    const h = this.hero, w = this.witch;
    if (this.combo && this.keyTimer.tick()) this.key(null); // (too slow: the same as a wrong arrow)
    // Heather moves toward where she's been sent
    const dx = h.tx - h.x, dy = h.ty - h.y, d = Math.hypot(dx, dy);
    if (d > 1) { const s = Math.min(360 * dt, d); h.x += (dx / d) * s; h.y += (dy / d) * s; }
    if (h.invuln > 0) { h.invuln -= dt; this.heroImg.setAlpha(Math.floor(h.invuln * 12) % 2 ? 0.35 : 1); } else this.heroImg.setAlpha(1);
    this.heroImg.setPosition(h.x, h.y);
    // at a cage: its lock
    if (this.phase === "cages" && !this.combo) {
      const cage = this.cages.find((c) => !c.open && Math.hypot(c.x - h.x, c.y - h.y) < 62);
      if (cage) this.startCombo(this.diff.lockKeys ?? LOCK_KEYS, cage);
    }
    // the witch flies about and casts
    w.t += dt;
    const fly = this.phase === "cages" ? 0.5 : 0.8 * w.power;
    w.x = W / 2 + Math.sin(w.t * fly) * 130;
    w.y = 230 + Math.sin(w.t * fly * 1.7) * 40;
    if (this.phase === "dragon") { w.x = W / 2 + Math.sin(w.t * 0.9) * 150; w.y = 400 + Math.sin(w.t * 1.3) * 30; }
    this.witchImg.setPosition(w.x, w.y);
    w.fireT -= dt;
    if (w.fireT <= 0) {
      const slow = this.combo ? 1.5 : 1; // (a little kinder while thou art pressing arrows)
      w.fireT = (this.phase === "cages" ? 1.5 : 1.1) * slow * this.diff.fire / w.power;
      this.bolt(Phaser.Math.Angle.Between(w.x, w.y, h.x, h.y));
    }
    if (this.phase !== "cages") {
      w.burstT -= dt;
      if (w.burstT <= 0) { w.burstT = 5.5 * this.diff.fire / w.power; for (let k = 0; k < 8 + Math.round(w.power * 2); k++) this.bolt((k / (8 + Math.round(w.power * 2))) * Math.PI * 2, 150); }
    }
    // friends attack (in the duel)
    for (const f of this.friends) {
      if (f.frozen > 0) { f.frozen -= dt; if (f.frozen <= 0) { f.img.clearTint(); f.ice?.destroy(); f.ice = null; } continue; } // (Cockatoo: hit, frozen)
      f.x += (h.x + f.off - f.x) * Math.min(1, dt * 5);
      f.y += (h.y + 40 - f.y) * Math.min(1, dt * 5);
      f.img.setPosition(f.x, f.y);
      if (this.phase !== "duel") continue;
      f.timer -= dt;
      if (f.timer <= 0) { f.timer = f.every; this.throwAt(w.x, w.y, f); }
    }
    // things flying about
    for (const s of this.shots) {
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.obj.setPosition(s.x, s.y);
      if (s.mine) {
        if (this.phase === "duel" && Math.hypot(s.x - w.x, s.y - w.y) < 50) { s.gone = true; this.hitWitch(s.damage); }
      } else if (h.invuln <= 0 && Math.hypot(s.x - h.x, s.y - h.y) < HERO * 0.42) {
        s.gone = true; this.hurt();
      } else if (this.diff.freeze) {
        const f = this.friends.find((q) => !(q.frozen > 0) && Math.hypot(s.x - q.x, s.y - q.y) < 22);
        if (f) { s.gone = true; f.frozen = this.diff.freeze; f.img.setTint(0x8fd0ff); f.ice = this.add.text(f.x, f.y - 24, "❄️", { fontSize: "18px" }).setOrigin(0.5).setDepth(31); }
      }
      if (s.x < -30 || s.x > W + 30 || s.y < TOP - 30 || s.y > BOTTOM + 30) s.gone = true;
      if (s.gone) s.obj.destroy();
    }
    this.shots = this.shots.filter((s) => !s.gone);
    this.hpBar.clear();
    if (this.phase !== "cages") {
      this.hpBar.fillStyle(0x000000, 0.7).fillRoundedRect(40, TOP + 8, W - 80, 12, 6)
        .fillStyle(0xb04ad8, 1).fillRoundedRect(42, TOP + 10, (W - 84) * Math.max(0, w.hp / this.maxHp), 8, 4);
    }
  }

  bolt(a, speed = 210) {
    const w = this.witch;
    const obj = this.add.circle(w.x, w.y, 9, 0x9a3aff).setStrokeStyle(3, 0xe8c8ff).setDepth(22);
    const sp = speed * (0.9 + w.power * 0.15);
    this.shots.push({ x: w.x, y: w.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, obj });
  }

  throwAt(x, y, friend = null) {
    const from = friend ?? this.hero;
    const a = Phaser.Math.Angle.Between(from.x, from.y, x, y);
    const emoji = friend ? friend.emoji : "✨";
    const obj = this.add.text(from.x, from.y, emoji, { fontSize: friend ? "18px" : "26px" }).setOrigin(0.5).setDepth(23);
    if (!friend) whoosh();
    const sp = 520;
    this.shots.push({ x: from.x, y: from.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, obj, mine: true, damage: friend ? friend.damage : 1 });
  }

  hurt() {
    const h = this.hero;
    h.invuln = 1.1;
    zap();
    if (this.loseHeart(this.diff.hit)) { // (her bolts: half a heart; a whole one from Cockatiel)
      this.running = false;
      this.pad.setVisible(false);
      this.promptText.setText("");
      this.defeat("The witch cackleth over thee… But the kingdom still needeth its knight. Rise again!");
    }
  }

  hitWitch(damage) {
    const w = this.witch;
    w.hp -= damage;
    this.witchImg.setTintFill(0xffffff);
    this.time.delayedCall(70, () => this.witchImg.active && this.witchImg.clearTint());
    if (damage >= 1) pop();
    if (!this.dragonDone && w.hp <= this.maxHp / 2) return this.reawaken();
    if (w.hp <= 0) this.vanquished();
  }

  // ---------- arrow combos (cage locks and the dragon) ----------

  startCombo(n, cage = null) {
    this.combo = { n, done: 0, cage, want: null };
    this.pad.setVisible(true);
    if (cage) this.banner(`Unlock the cage!`, { size: 24, y: 300, ms: 500 });
    this.nextKey();
  }

  nextKey() {
    const c = this.combo;
    if (!c) return;
    c.want = Phaser.Utils.Array.GetRandom(DIRS);
    // the whole lock's arrows, the next one bright
    this.promptText.setText(ARROWS[c.want]).setScale(0.4);
    this.tweens.add({ targets: this.promptText, scale: 1, duration: 140, ease: "Back.easeOut" });
    this.keyTimer.start((c.cage ? LOCK_KEY_TIME : DRAGON_KEY_TIME) * this.diff.keyTime);
    this.updateStatus();
  }

  key(dir) {
    const c = this.combo;
    if (!c || this.ended || !c.want) return;
    this.keyTimer.stop();
    if (dir === c.want) {
      tock();
      c.done += 1;
      if (c.cage) this.tweens.add({ targets: c.cage.lock, scale: 1.5, duration: 90, yoyo: true });
      else { this.dragonImg?.setTintFill(0xffffff); this.time.delayedCall(80, () => this.dragonImg?.active && this.dragonImg.clearTint()); }
      if (c.done >= c.n) return this.comboDone();
      this.nextKey();
    } else {
      warn();
      c.done = 0;
      this.banner(`${dir ? "" : "Too slow! "}${c.cage ? "The lock resetteth!" : "Start again!"}`, { size: 22, y: 400, ms: 500, color: "#ff8a6a" });
      this.nextKey();
    }
  }

  comboDone() {
    const c = this.combo;
    this.combo = null;
    this.promptText.setText("");
    this.keyTimer.stop();
    this.pad.setVisible(false);
    if (c.cage) return this.freeFriend(c.cage);
    this.dragonDown();
  }

  freeFriend(cage) {
    cage.open = true;
    chime();
    this.tweens.add({ targets: [cage.bars, cage.lock], alpha: 0, y: "-=40", duration: 400 });
    const stats = HELPERS[cage.slug] ?? { every: 1.2, damage: 0.3, emoji: "✨" };
    const off = [-40, 40, -70, 70][this.friends.length];
    cage.img.destroy();
    const img = addChar(this, cage.slug, cage.x, cage.y, 40).setDepth(24);
    this.friends.push({ slug: cage.slug, img, x: cage.x, y: cage.y, off, timer: 1, every: stats.every, damage: stats.damage * NEST_HELPER_BOOST, emoji: stats.emoji });
    this.hero.tx = this.hero.x; this.hero.ty = Math.min(BOTTOM - 30, this.hero.y + 70); // (step away from the cage)
    this.updateStatus();
    if (this.cages.every((q) => q.open)) this.startDuel();
  }

  /** Try again: back to the part she fell on (the duel, Bewitched Dragonspresso, or the witch at full strength). */
  resumePoint() {
    const label = { duel: "the duel", dragon: "Bewitched Dragonspresso", final: "the last stand" }[this.stage];
    return label ? { at: { stage: this.stage }, label } : null;
  }

  pickUp(stage) {
    this.cages.forEach((c) => this.freeFriend(c)); // (→ the duel)
    if (stage === "duel") return;
    this.witch.hp = this.maxHp / 2;
    if (stage === "dragon") { this.dragonDone = true; this.time.delayedCall(1100, () => this.reawaken()); return; }
    this.dragonDone = true; this.stage = "final";
    this.witch.power = 1.45;
    this.witchImg.setTint(0xff8aff);
  }

  startDuel() {
    this.phase = "duel";
    this.stage = "duel";
    this.subText.setText("Drag along the bottom to dodge · tap above to strike her");
    this.banner("Now, strike the witch!", { size: 30, ms: 900, color: "#fff2a8" });
    this.hero.ty = 720; this.hero.tx = W / 2;
    const zone = this.add.graphics().setDepth(5);
    zone.fillStyle(0xffffff, 0.06).fillRect(0, MOVE_ZONE, W, BOTTOM - MOVE_ZONE);
    zone.lineStyle(2, 0xffffff, 0.2).lineBetween(0, MOVE_ZONE, W, MOVE_ZONE);
    this.updateStatus();
  }

  reawaken() {
    // at half health she brings Dragonspresso back to life: the dragon fight again (CastleDragonScene, bewitched), with her
    // shooting from above; slay the dragon (→ her skin) and it's back here to finish the witch
    this.dragonDone = true;
    this.stage = "dragon";
    this.running = false;
    this.shots.forEach((s) => s.obj.destroy());
    this.shots = [];
    boom();
    this.cameras.main.flash(500, 120, 255, 120);
    this.banner("She reawakeneth Dragonspresso! Bewitched Dragonspresso riseth!", { size: 26, ms: 1400, color: "#8aff8a" });
    const back = { ...this.startData, resume: null, hearts: null };
    this.time.delayedCall(1700, () => this.scene.start("CastleDragonScene", { run: this.run, level: 5, bewitched: true, hearts: this.heartsLeft, back }));
  }

  dragonDown() {
    boom();
    this.tweens.killTweensOf(this.dragonImg);
    this.tweens.add({ targets: this.dragonImg, y: 600, alpha: 0, angle: 40, duration: 1000, onComplete: () => this.dragonImg.destroy() });
    this.stage = "final";
    this.witch.power = 1.45; // she's furious now: faster, more bolts
    this.witchImg.setTint(0xff8aff);
    this.banner("The witch groweth stronger!", { size: 26, ms: 1200, color: "#ff8aff" });
    this.time.delayedCall(800, () => { this.phase = "duel"; this.updateStatus(); this.subText.setText("Finish her! Drag along the bottom · tap above to strike"); });
  }

  vanquished() {
    this.running = false;
    this.shots.forEach((s) => s.obj.destroy());
    this.shots = [];
    boom();
    this.cameras.main.shake(900, 0.02);
    this.tweens.add({ targets: this.witchImg, scale: 0, angle: 720, alpha: 0, duration: 1400 });
    this.victory("The witch is vanquished!");
  }
}
