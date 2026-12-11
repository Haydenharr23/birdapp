// BIRDSSEED, DEBUT! (the BIRDSSEED pack's boss fight). Birdphia wants to go
// on hiatus, and the other four members won't let her. Started by losing a
// Grand Birdano run as any Birdphia (BIRDSSEED/Pack.js recordBirdano).
//
//   • Drag anywhere to move the member you're playing; while your finger is
//     down they shoot their magic straight up.
//   • Birdphia has four health bars, one per member's colour: green Birda,
//     orange Birdgan, blue Birdyella, pink Birdchae. Magic only hurts its own
//     bar, so switch members (the buttons along the bottom) to empty them all.
//   • She fights back with purple lightning (a warning stripe, then the
//     strike) and purple orbs, a little faster as her bars run down: one or
//     two at a time, three only once she's down to her last member's bar.
//     The orbs fly wide apart, so there's room to slip between them.
//   • Each member has their own 3 hearts, and her attacks only hurt the member
//     you're playing (the hearts at the top are theirs). A member with no
//     hearts left sits out for 12 seconds, then comes back with 1 heart.
//     All four out at once, and it's over.
// How hard she fights follows the Grand Birdano mode the run was lost on (DEBUT_LEVELS):
// Parakeet is the gentlest, Macaw the fiercest.
// Each win gives one of the DEBUT skins (Super Birda, Birdgan, Birdyella,
// Birdchae, in any order), and Super Birdphia last. Losing gives "hiatus";
// losing 5 times in a row sets off Birdriella's pop-up and Hiatus Station.

import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { FONT } from "../src/game/ui/Common.js";
import { miniBirdKey, secretLost, secretWon } from "../src/game/ui/SecretGames.js";
import { unlockSecret } from "../src/game/ui/Secrets.js";
import { getWallet } from "../src/game/ui/Points.js";
import { pop, zap } from "../src/game/ui/Sfx.js";
import SecretScene from "../src/game/scenes/secret/SecretScene.js";
import { DEBUT_HEROES, MEMBERS, debutSecretId, nextDebutSecret } from "./PackData.js";
import { record, recordDebut, startBirdriella } from "./Pack.js";
import { modeById } from "./GrandBirdano.js";

export const BAR_HP = 14; // hits to empty each member's bar (Parakeet; harder modes add more)
// By Grand Birdano mode: hp = hits per bar; fan = [fewest, most] orbs per throw (last = against the last bar left);
// speed / every = orb speed and how often she attacks (× the base); warn = s of lightning warning;
// double = from which phase (0–2) lightning strikes twice (null: never).
export const DEBUT_LEVELS = {
  parakeet: { hp: 14, fan: [1, 2], last: 3, speed: 1, every: 1, warn: 1.0, double: null },
  conure: { hp: 15, fan: [1, 2], last: 3, speed: 1.1, every: 0.9, warn: 0.95, double: null },
  cockatiel: { hp: 17, fan: [2, 3], last: 4, speed: 1.2, every: 0.82, warn: 0.88, double: 2 },
  macaw: { hp: 19, fan: [2, 3], last: 5, speed: 1.3, every: 0.72, warn: 0.8, double: 1 },
};
const HEARTS = 3; // each member's own
const OUT_MS = 12000; // how long a knocked-out member sits out
const AREA = { top: 470, bottom: 750 }; // where the members can move
const BUTTONS_Y = 800;
const FIRE_MS = 190;
const BOLT_SPEED = 640;
// her attacks get a little faster as her bars run down: [lightning every s, orbs every s]
const PHASES = [[2.6, 2.2], [2.3, 2.0], [2.0, 1.8]];
const ORB_SPREAD = 0.62; // radians between orbs in one throw (wide gaps to slip through)
const ORB_SPEED = [170, 220]; // px/s, slowest to fastest
const ORB_HIT = 26; // how close an orb has to come to hit

export default class DebutScene extends SecretScene {
  constructor() { super("DebutScene"); this.defaultSecret = "debut"; }

  create() {
    this.frame("BIRDSSEED, DEBUT!", { bg: 0x120a24, color: "#f0e0ff", sub: "Drag to move and shoot · switch members to hit every bar" });
    this.addHearts(HEARTS, 112); // (the member you're playing)
    this.paused = false;
    const r = record();
    this.mode = modeById(r.debutMode ?? r.mode);
    this.lv = DEBUT_LEVELS[this.mode.id] ?? DEBUT_LEVELS.conure;
    this.barHp = this.lv.hp;
    this.hp = Object.fromEntries(DEBUT_HEROES.map((m) => [m, this.barHp]));
    this.lives = Object.fromEntries(DEBUT_HEROES.map((m) => [m, HEARTS]));
    this.backAt = {}; // member → when they're back in (knocked out)
    this.active = DEBUT_HEROES[0];
    this.bolts = []; this.orbs = []; this.strikes = []; this.sparks = [];
    this.invulnUntil = 0;
    this.fireAt = 0;
    this.clock = 0;
    this.nextLightning = 1.6;
    this.nextOrbs = 2.4;
    this.bars = this.buildBars();
    // Birdphia, the villain
    this.villain = this.add.image(W / 2, 290, miniBirdKey(this, { secret: "secret:bs-birdphia", emoji: "🟣", tint: "#a64dff" })).setDepth(4);
    this.villain.setScale(Math.min(130 / this.villain.width, 130 / this.villain.height));
    this.aura = this.add.circle(W / 2, 290, 78, MEMBERS.Birdphia.color, 0.18).setDepth(3);
    // the member you play
    this.px = W / 2; this.py = 680; this.tx = this.px; this.ty = this.py;
    this.hero = this.add.image(this.px, this.py, this.heroKey(this.active)).setDepth(6);
    this.fitHero();
    this.ring = this.add.circle(this.px, this.py, 40, MEMBERS[this.active].color, 0).setStrokeStyle(3, MEMBERS[this.active].color).setDepth(5);
    this.fx = this.add.graphics().setDepth(8);
    this.buttons = this.buildButtons();
    this.paintButtons();
    this.showWhoseHearts();
    this.firing = null;
    this.input.on("pointerdown", (p) => {
      if (this.ended || this.paused || this.dialog || p.y < 130 || p.y > BUTTONS_Y - 34) return;
      this.firing = p.id;
      this.aim(p);
    });
    this.input.on("pointermove", (p) => { if (p.id === this.firing && p.isDown) this.aim(p); });
    const stop = (p) => { if (p.id === this.firing) this.firing = null; };
    this.input.on("pointerup", stop);
    this.input.on("pointerupoutside", stop);
    this.banner(`Stop her hiatus! · ${this.mode.name}`, { color: "#e0b8ff", y: 420 });
  }

  /** The line under the title: whose hearts the top ones are (the member you're shooting with). */
  showWhoseHearts() {
    this.subText?.setText(`${this.active}'s hearts · Birdphia can only hit ${this.active}`).setColor(MEMBERS[this.active].css);
  }

  heroKey(member) {
    return miniBirdKey(this, { secret: debutSecretId(member), emoji: "🎤", tint: MEMBERS[member].css });
  }
  fitHero() { this.hero.setScale(Math.min(76 / this.hero.width, 76 / this.hero.height)); }

  /** The finger steers from a little below the member, so it never hides them. */
  aim(p) {
    this.tx = Math.max(34, Math.min(W - 34, p.x));
    this.ty = Math.max(AREA.top, Math.min(AREA.bottom, p.y - 70));
  }

  buildBars() {
    return DEBUT_HEROES.map((m, k) => {
      const x = k % 2 ? W / 2 + 8 : 20, y = 140 + Math.floor(k / 2) * 30, w = W / 2 - 28;
      const label = this.add.text(x, y, m, { fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: MEMBERS[m].css }).setDepth(20);
      const g = this.add.graphics().setDepth(20);
      const draw = () => {
        g.clear();
        g.fillStyle(0x000000, 0.6); g.fillRoundedRect(x + 62, y + 1, w - 62, 12, 6);
        g.fillStyle(MEMBERS[m].color, 1); g.fillRoundedRect(x + 62, y + 1, Math.max(0, (w - 62) * this.hp[m] / this.barHp), 12, 6);
        g.lineStyle(1.5, 0xffffff, 0.6); g.strokeRoundedRect(x + 62, y + 1, w - 62, 12, 6);
        label.setText(this.hp[m] ? m : `${m} ✓`);
      };
      draw();
      return { m, draw };
    });
  }

  buildButtons() {
    return DEBUT_HEROES.map((m, k) => {
      const x = W / 2 + (k - 1.5) * 86;
      const disc = this.add.circle(x, BUTTONS_Y, 32, 0x000000, 0.55).setStrokeStyle(4, MEMBERS[m].color).setDepth(20);
      const img = this.add.image(x, BUTTONS_Y - 2, this.heroKey(m)).setDepth(21);
      img.setScale(Math.min(52 / img.width, 52 / img.height));
      const check = this.add.text(x + 22, BUTTONS_Y - 26, "✓", { fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#ffffff", stroke: "#000", strokeThickness: 4 }).setDepth(22).setVisible(false);
      // their hearts, under the button
      const life = this.add.text(x, BUTTONS_Y + 32, "", { fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: "#ff6b8a", stroke: "#000", strokeThickness: 3 }).setOrigin(0.5).setDepth(22);
      disc.setInteractive({ useHandCursor: true }).on("pointerdown", () => this.switchTo(m));
      return { m, disc, img, check, life };
    });
  }

  switchTo(m) {
    if (this.ended || this.paused || m === this.active || this.lives[m] <= 0) return;
    this.active = m;
    this.heartsLeft = this.lives[m];
    this.hearts?.set(this.lives[m]);
    this.showWhoseHearts();
    this.hero.setTexture(this.heroKey(m));
    this.fitHero();
    this.ring.setStrokeStyle(3, MEMBERS[m].color);
    pop();
    this.tweens.add({ targets: this.hero, angle: { from: -20, to: 0 }, duration: 220 });
    this.paintButtons();
  }

  paintButtons() {
    for (const b of this.buttons) {
      const on = b.m === this.active;
      b.disc.setFillStyle(on ? MEMBERS[b.m].color : 0x000000, on ? 0.9 : 0.55).setScale(on ? 1.12 : 1);
      const out = this.lives[b.m] <= 0;
      b.check.setVisible(this.hp[b.m] <= 0 || out).setText(out ? "✖" : "✓");
      b.img.setAlpha(out ? 0.25 : this.hp[b.m] <= 0 && !on ? 0.5 : 1);
      b.life.setText(out ? `out ${Math.max(1, Math.ceil(((this.backAt[b.m] ?? 0) - this.time.now) / 1000))}s` : "♥".repeat(this.lives[b.m]));
    }
  }

  phase() {
    const left = DEBUT_HEROES.reduce((s, m) => s + this.hp[m], 0) / (this.barHp * DEBUT_HEROES.length);
    this.phaseNo = left > 0.66 ? 0 : left > 0.33 ? 1 : 2;
    return PHASES[this.phaseNo];
  }

  update(time, delta) {
    if (!this.hero) return;
    const dt = Math.min(delta, 50) / 1000;
    if (this.ended || this.paused || this.dialog) { this.draw(); return; }
    this.clock += dt;
    if (Object.keys(this.backAt).length && Math.floor(time / 1000) !== this.lastSecond) { this.lastSecond = Math.floor(time / 1000); this.paintButtons(); }
    // knocked-out members get back up with 1 heart
    for (const m of DEBUT_HEROES) {
      if (this.backAt[m] && time >= this.backAt[m]) {
        delete this.backAt[m];
        this.lives[m] = 1;
        this.paintButtons();
        this.banner(`${m} is back!`, { color: MEMBERS[m].css, size: 18, y: 440, ms: 600 });
      }
    }
    // move
    this.px += (this.tx - this.px) * Math.min(1, dt * 20); // (snappy: dodging has to keep up with your finger)
    this.py += (this.ty - this.py) * Math.min(1, dt * 20);
    this.hero.setPosition(this.px, this.py + Math.sin(this.clock * 6) * 2);
    this.ring.setPosition(this.px, this.py);
    this.hero.setAlpha(time < this.invulnUntil ? (Math.floor(time / 90) % 2 ? 0.3 : 1) : 1);
    // Birdphia drifts and weaves
    const vx = W / 2 + Math.sin(this.clock * 0.9) * 120 + Math.sin(this.clock * 2.3) * 22;
    const vy = 290 + Math.sin(this.clock * 1.4) * 22;
    this.villain.setPosition(vx, vy);
    this.aura.setPosition(vx, vy).setRadius(76 + Math.sin(this.clock * 5) * 6);
    // shoot
    if (this.firing !== null && time >= this.fireAt) {
      this.fireAt = time + FIRE_MS;
      this.bolts.push({ x: this.px, y: this.py - 40, member: this.active });
    }
    for (const b of this.bolts) {
      b.y -= BOLT_SPEED * dt;
      if (!b.gone && Math.hypot(b.x - vx, b.y - vy) < 58) { b.gone = true; this.hitVillain(b.member, b.x, b.y); }
    }
    this.bolts = this.bolts.filter((b) => !b.gone && b.y > 120);
    // her attacks
    const lv = this.lv;
    const [lEvery, oEvery] = this.phase().map((s) => s * lv.every);
    // a few orbs at a time (Parakeet: one or two); the most only against the last member left to beat
    const lastBar = DEBUT_HEROES.filter((m) => this.hp[m] > 0).length === 1;
    const fan = lastBar ? lv.last : lv.fan[0] + Math.floor(Math.random() * (lv.fan[1] - lv.fan[0] + 1));
    const double = lv.double !== null && this.phaseNo >= lv.double;
    this.nextLightning -= dt;
    this.nextOrbs -= dt;
    if (this.nextLightning <= 0) {
      this.nextLightning = lEvery * (0.85 + Math.random() * 0.3);
      this.lightning(this.px + (Math.random() - 0.5) * 30);
      if (double) this.lightning(Math.random() < 0.5 ? this.px - 120 : this.px + 120);
    }
    if (this.nextOrbs <= 0) {
      this.nextOrbs = oEvery * (0.85 + Math.random() * 0.3);
      const a0 = Math.atan2(this.py - vy, this.px - vx);
      for (let i = 0; i < fan; i++) {
        // (one orb comes a little to one side of you, not dead on)
        const a = a0 + (fan === 1 ? (Math.random() - 0.5) * 0.3 : (i - (fan - 1) / 2) * Math.min(ORB_SPREAD, 2 / (fan - 1)));
        const v = (ORB_SPEED[0] + Math.random() * (ORB_SPEED[1] - ORB_SPEED[0])) * lv.speed;
        this.orbs.push({ x: vx, y: vy + 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v });
      }
    }
    for (const o of this.orbs) {
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (!o.gone && Math.hypot(o.x - this.px, o.y - this.py) < ORB_HIT) { o.gone = true; this.hurt(); }
    }
    this.orbs = this.orbs.filter((o) => !o.gone && o.y < H + 20 && o.x > -20 && o.x < W + 20);
    for (const s of this.strikes) {
      s.t += dt;
      if (s.t >= s.warn && !s.zapped) { s.zapped = true; zap(); this.cameras.main.shake(120, 0.006); }
      if (s.zapped && s.t < s.warn + 0.16 && !s.hit && Math.abs(this.px - s.x) < 36) { s.hit = true; this.hurt(); }
    }
    this.strikes = this.strikes.filter((s) => s.t < s.warn + 0.32);
    this.sparks = this.sparks.filter((s) => (s.life -= dt) > 0);
    for (const s of this.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; }
    this.draw();
  }

  lightning(x) {
    this.strikes.push({ x: Math.max(30, Math.min(W - 30, x)), t: 0, warn: this.lv.warn, seed: Math.random() * 1000 });
  }

  hitVillain(member, x, y) {
    const color = MEMBERS[member].color;
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      this.sparks.push({ x, y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, color, life: 0.35 });
    }
    if (this.hp[member] <= 0) {
      if (!this.noEffectShown || this.time.now - this.noEffectShown > 1200) {
        this.noEffectShown = this.time.now;
        const left = DEBUT_HEROES.filter((m) => this.hp[m] > 0);
        this.banner(`No effect! Switch to ${left.join(" or ")}`, { color: "#ffffff", size: 18, y: 400, ms: 700 });
      }
      return;
    }
    this.hp[member] -= 1;
    this.bars.find((b) => b.m === member).draw();
    this.villain.setTint(color);
    this.time.delayedCall(70, () => this.villain?.clearTint());
    if (this.hp[member] === 0) {
      this.paintButtons();
      this.banner(`${member}'s ${MEMBERS[member].magic} bar is empty!`, { color: MEMBERS[member].css, size: 22, y: 400 });
      if (DEBUT_HEROES.every((m) => this.hp[m] <= 0)) return this.victory();
      // straight on to the next member whose bar is still up (no hunting for the button mid-fight)
      const next = DEBUT_HEROES.find((m) => this.hp[m] > 0 && this.lives[m] > 0);
      if (member === this.active && next) this.time.delayedCall(250, () => this.switchTo(next));
    }
  }

  /** Birdphia hit the member you're playing: only their hearts go down. */
  hurt() {
    if (this.time.now < this.invulnUntil || this.ended) return;
    this.invulnUntil = this.time.now + 1100;
    this.cameras.main.flash(160, 166, 77, 255);
    const m = this.active; // (only the member you're shooting with gets hurt)
    this.lives[m] = Math.max(0, this.lives[m] - 1);
    const hit = this.add.text(this.px, this.py - 50, `-♥ ${m}`, { fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: MEMBERS[m].css, stroke: "#000", strokeThickness: 4 }).setOrigin(0.5).setDepth(30);
    this.tweens.add({ targets: hit, y: hit.y - 40, alpha: 0, duration: 800, onComplete: () => hit.destroy() });
    this.heartsLeft = this.lives[m] + 1;
    this.loseHeart();
    this.paintButtons();
    if (this.lives[m] > 0) return;
    // out of hearts: they sit out for a while
    this.backAt[m] = this.time.now + OUT_MS;
    const next = DEBUT_HEROES.find((x) => this.lives[x] > 0 && this.hp[x] > 0) ?? DEBUT_HEROES.find((x) => this.lives[x] > 0);
    if (!next) { this.hero.setTint(0xa64dff); return this.lost("Birdphia knocked out the whole group. She's on hiatus now… and so is everyone else."); }
    this.banner(`${m} is out for a bit! ${next}, you're up`, { color: MEMBERS[next].css, size: 20, y: 400 });
    this.switchTo(next);
  }

  victory() {
    this.firing = null;
    this.orbs = []; this.strikes = [];
    this.tweens.add({ targets: this.villain, angle: 720, scale: 0.05, alpha: 0, duration: 1200, ease: "Cubic.easeIn" });
    this.tweens.add({ targets: this.aura, alpha: 0, duration: 800 });
    this.banner("Hiatus cancelled!", { color: "#ffe14a", y: 420, ms: 1400 });
    this.won();
  }

  /** A win: the next DEBUT skin (a member you don't have, Super Birdphia last). */
  won() {
    if (this.ended) return;
    this.ended = true;
    recordDebut(true); // (Birdriella's count of losses in a row starts again)
    const pick = nextDebutSecret(getWallet().birds) ?? debutSecretId("Birdphia");
    const line = pick === debutSecretId("Birdphia") ? "Fine. FINE. Birdphia stays… and brings her magic." : "BIRDSSEED stays together!";
    this.time.delayedCall(1300, () => secretWon(this, this.secretGame, line, () => this.scene.start("GrandBirdanoScene"), pick));
  }

  /** A loss: Birdphia gets her hiatus (the "hiatus" secret), then try again. The 5th loss in a row: Birdriella's pop-up and Hiatus Station. */
  lost(message) {
    if (this.ended) return;
    this.ended = true;
    this.time.delayedCall(900, () => {
      unlockSecret("secret:bs-hiatus");
      if (recordDebut(false) && startBirdriella(this)) return;
      this.dialog = secretLost(this, this.secretGame, message);
    });
  }

  draw() {
    const g = this.fx;
    g.clear();
    // her lightning: a blinking warning stripe, then the strike
    for (const s of this.strikes) {
      if (s.t < s.warn) {
        const blink = Math.floor(s.t * 10) % 2 ? 0.28 : 0.14;
        g.fillStyle(MEMBERS.Birdphia.color, blink); g.fillRect(s.x - 40, this.villain.y + 50, 80, H - this.villain.y - 50);
        g.lineStyle(2, 0xd8b0ff, 0.6); g.strokeRect(s.x - 40, this.villain.y + 50, 80, H - this.villain.y - 50);
      } else {
        const pts = [];
        let y = this.villain.y + 40;
        let k = 0;
        while (y < H) { pts.push([s.x + Math.sin(s.seed + k * 2.7) * 26, y]); y += 44; k += 1; }
        for (const [w, c, a] of [[16, MEMBERS.Birdphia.color, 0.5], [8, 0xd8a0ff, 0.9], [3, 0xffffff, 1]]) {
          g.lineStyle(w, c, a);
          g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const [px, py] of pts) g.lineTo(px, py); g.strokePath();
        }
      }
    }
    // her orbs
    for (const o of this.orbs) {
      g.fillStyle(MEMBERS.Birdphia.color, 0.35); g.fillCircle(o.x, o.y, 15);
      g.fillStyle(0xe8c8ff, 1); g.fillCircle(o.x, o.y, 8);
    }
    // the members' magic
    for (const b of this.bolts) {
      const c = MEMBERS[b.member].color;
      g.fillStyle(c, 0.3); g.fillCircle(b.x, b.y + 14, 7);
      g.fillStyle(c, 0.6); g.fillCircle(b.x, b.y + 6, 9);
      g.fillStyle(0xffffff, 1); g.fillCircle(b.x, b.y, 5);
    }
    for (const s of this.sparks) { g.fillStyle(s.color, s.life / 0.35); g.fillCircle(s.x, s.y, 3); }
  }
}
