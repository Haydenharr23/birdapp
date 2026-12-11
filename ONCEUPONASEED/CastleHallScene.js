// CastleCrawl's halls: the dungeon-crawler fights between the rooms.
//   • Drag anywhere to move Heather (she follows your finger's movement).
//   • Her sword swings by itself at any monster within reach.
//   • Friends she's freed follow her and attack too (small damage; more on the top floor).
//   • Waves of the floor's monsters come in from the far end; then its boss.
//   • 🤝 Playing together (ui/Live.js): two Heathers, one each. Your friend's
//     finger drags theirs; the hearts are shared, and monsters go for the nearer one.
// Every floor is harder than the last (PackData.js hallTuning): more and
// tougher monsters. Running out of hearts means trying the hall again.

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { FONT } from "../src/game/ui/Common.js";
import { boom, chime, pop, step as footstep, whoosh, zap } from "../src/game/ui/Sfx.js";
import CastleBase, { addChar } from "./CastleBase.js";
import { drawRoom } from "./CastleScenery.js";
import { HELPERS, NEST_HELPER_BOOST, hallTuning, partyFor } from "./PackData.js";
import { coopFriend, isGuestPointer } from "../src/game/ui/Live.js";
import { account } from "../src/game/ui/Friends.js";

const TOP = 132, BOTTOM = 800;
const HERO = 60;
const REACH = 64;
const SWING_EVERY = 0.42;
const HEART_REGEN = 9; // seconds: a lost heart slowly comes back during the hall
// throwers (McCarthy): seconds between throws, and how fast the food flies (gentler than before: Level 2 was too much)
const KILLS_TO_HEAL = [2, 3]; // every 2–3 monsters slain fills her hearts back up
const THROW_EVERY = 3.6, BOSS_THROW_EVERY = 2.4, SHOT_SPEED = 165;

/** The monsters: their skin, health, speed, size and how they fight. */
export const MONSTERS = {
  moss: { slug: "moss-monster", name: "Moss Monster", hp: 3, speed: 58, size: 50, kind: "chase" },
  cement: { slug: "cement-monster", name: "Cement Monster", hp: 6, speed: 36, size: 60, kind: "chase", heavy: true },
  food: { slug: "food-monster", name: "Food Monster", hp: 2, speed: 96, size: 42, kind: "zigzag" },
  mccarthy: { slug: "mccarthy", name: "McCarthy", hp: 6, speed: 50, size: 60, kind: "thrower", shot: "🍗" },
  doom: { slug: "doom-knight", name: "Doom Knight", hp: 6, speed: 44, size: 58, kind: "charger" },
  agatha: { slug: "agatha-knight", name: "Agatha Knight", hp: 5, speed: 62, size: 54, kind: "charger" },
  ptero: { slug: "stone-pterodactyl", name: "Stone Pterodactyl", hp: 3, speed: 150, size: 52, kind: "swooper" },
  gargoyle: { slug: "gargoyle", name: "Gargoyle", hp: 7, speed: 0, size: 58, kind: "leaper", heavy: true },
};

export default class CastleHallScene extends CastleBase {
  constructor() { super("CastleHallScene"); }

  create() {
    const L = this.info;
    this.tuning = hallTuning(this.level, this.diff);
    this.frame(L.hall, { bg: L.color, sub: "Drag to move · thy sword swingeth by itself" });
    drawRoom(this, this.level, TOP, BOTTOM);
    this.add.rectangle(W / 2, BOTTOM, W, H - BOTTOM, 0x000000, 0.6).setOrigin(0.5, 0).setDepth(40);
    this.addHearts(this.tuning.hearts);
    this.waveText = this.add.text(W / 2, BOTTOM + 22, "", { fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: "#f4e4c1" }).setOrigin(0.5).setDepth(41);

    const party = partyFor(this.level);
    // 🤝 a friend playing in your game gets a Heather of their own
    const partner = coopFriend();
    const makeHero = (x, name = null) => {
      const h = { x, y: BOTTOM - 90, tx: x, ty: BOTTOM - 90, invuln: 0, swing: 0.3, face: -Math.PI / 2 };
      h.img = addChar(this, party.heather, h.x, h.y, HERO).setDepth(20);
      h.shadow = this.add.ellipse(h.x, h.y + HERO / 2 - 4, 40, 10, 0x000000, 0.35).setDepth(19);
      if (name) h.tag = this.add.text(h.x, h.y - HERO / 2 - 8, name, { fontFamily: FONT, fontSize: "12px", fontStyle: "bold", color: "#fff", backgroundColor: "#00000088", padding: { x: 4, y: 1 } }).setOrigin(0.5).setDepth(21);
      return h;
    };
    this.hero = makeHero(partner ? W / 2 - 50 : W / 2, partner ? account()?.name ?? "You" : null);
    this.heroes = [this.hero];
    if (partner) { const h2 = makeHero(W / 2 + 50, partner.name); h2.img.setTint(0xd6ecff); h2.guest = true; this.heroes.push(h2); }
    this.heroImg = this.hero.img;
    this.heroShadow = this.hero.shadow;
    // friends follow along behind her
    const boost = this.level === 5 ? NEST_HELPER_BOOST : 1;
    this.helpers = party.friends.map((slug, k) => ({
      slug, ...HELPERS[slug], damage: (HELPERS[slug]?.damage ?? 0.2) * boost, timer: 0.5 + k * 0.3,
      x: this.hero.x, y: this.hero.y + 40, img: addChar(this, slug, this.hero.x, this.hero.y + 40, 42).setDepth(18),
    }));
    this.trail = Array.from({ length: 60 }, () => ({ x: this.hero.x, y: this.hero.y }));
    this.enemies = [];
    this.shots = []; // the friends' (and McCarthy's) flying things
    this.wave = Math.max(0, (this.resume?.wave ?? 1) - 1); // (Try again: back on the wave she fell on)
    this.healIn = Phaser.Math.RND.between(...(this.diff.heal ?? KILLS_TO_HEAL)); // (Cockatoo: unused)
    this.bossDone = false;
    this.started = false;

    // dragging moves her by as much as your finger moves (playing together: each finger moves its own Heather)
    this.drags = new Map();
    const heroFor = (p) => (this.heroes.length > 1 && isGuestPointer(p) ? this.heroes[1] : this.hero);
    this.input.on("pointerdown", (p) => { if (p.y > TOP) { const h = heroFor(p); this.drags.set(p.id, { px: p.x, py: p.y, hx: h.tx, hy: h.ty, h }); } });
    this.input.on("pointermove", (p) => {
      const d = this.drags.get(p.id);
      if (!d || !p.isDown) return;
      d.h.tx = Phaser.Math.Clamp(d.hx + (p.x - d.px) * 1.25, 34, W - 34);
      d.h.ty = Phaser.Math.Clamp(d.hy + (p.y - d.py) * 1.25, TOP + 30, BOTTOM - 30);
    });
    this.input.on("pointerup", (p) => { this.drags.delete(p.id); });

    this.intro();
  }

  async intro() {
    if (this.level === 5) {
      const dragon = addChar(this, "dragonspresso", W / 2, TOP + 90, 150).setDepth(30);
      this.cameras.main.shake(700, 0.012);
      boom();
      this.banner("Dragonspresso summoneth every monster in the castle!", { size: 24, ms: 1800, color: "#ffb070" });
      await this.wait(2000);
      this.tweens.add({ targets: dragon, y: TOP - 120, alpha: 0, duration: 700, onComplete: () => dragon.destroy() });
    } else if (this.wave > 0) {
      this.banner(this.wave >= this.tuning.waves ? "Back to the boss!" : `Back to Wave ${this.wave + 1}!`, { size: 30, ms: 1100 });
      await this.wait(1300);
    } else {
      this.banner(this.info.hall, { size: 32, ms: 1100 });
      await this.wait(1300);
    }
    this.started = true;
    this.nextWave();
  }

  nextWave() {
    this.wave += 1;
    const T = this.tuning;
    if (this.wave > T.waves) return this.spawnBoss();
    this.waveText.setText(`Wave ${this.wave} of ${T.waves}${this.info.boss ? " · then the boss" : ""}`);
    if (this.wave > 1) { this.banner(`Wave ${this.wave}!`, { size: 30, y: 300, ms: 600 }); if (!this.diff.tower) this.setHearts(this.heartsLeft + 1); } // (a heart back between waves; not in Cockatoo's tower)
    const types = this.info.enemies;
    for (let k = 0; k < T.perWave; k++) {
      this.time.delayedCall(300 + k * 520, () => this.spawn(types[(k + this.wave) % types.length]));
    }
    this.waveLeft = T.perWave;
  }

  spawnBoss() {
    if (!this.info.boss) return this.cleared(); // (the top floor: the dragon waits in the next room)
    const m = MONSTERS[this.info.boss];
    this.waveText.setText(`Boss: ${m.name}`);
    this.banner(`The ${m.name} approacheth!`, { size: 28, y: 300, ms: 1200, color: "#ff8a6a" });
    boom();
    this.time.delayedCall(900, () => {
      const e = this.spawn(this.info.boss, { boss: true });
      this.bossBar = this.add.graphics().setDepth(45);
      this.bossLabel = this.add.text(W / 2, TOP + 14, m.name, { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: "#fff", stroke: "#000", strokeThickness: 3 }).setOrigin(0.5).setDepth(46);
      this.boss = e;
    });
    this.waveLeft = 1;
  }

  spawn(type, { boss = false } = {}) {
    const m = MONSTERS[type];
    const T = this.tuning;
    const size = boss ? m.size * 1.9 : m.size;
    const side = Math.random();
    const x = side < 0.7 ? Phaser.Math.Between(50, W - 50) : side < 0.85 ? 40 : W - 40;
    const y = side < 0.7 ? TOP + 30 : Phaser.Math.Between(TOP + 40, TOP + 220);
    const hp = m.hp * T.hp * (boss ? 6 : 1);
    const e = {
      type, ...m, boss, size, hp, max: hp, x, y, vx: 0, vy: 0, t: Math.random() * 3, cooldown: 1.5 + Math.random() * 1.5, state: "move",
      img: addChar(this, m.slug, x, y, size).setDepth(boss ? 17 : 15),
      speed: m.speed * T.speed * (boss ? 0.85 : 1),
    };
    e.img.setAlpha(0);
    this.tweens.add({ targets: e.img, alpha: 1, duration: 300 });
    if (e.kind === "swooper") this.aimSwoop(e);
    this.enemies.push(e);
    return e;
  }

  /** The Heather nearest a point (playing together there are two). */
  nearestHero(x, y) {
    return this.heroes.reduce((best, hh) => (Math.hypot(hh.x - x, hh.y - y) < Math.hypot(best.x - x, best.y - y) ? hh : best), this.hero);
  }

  aimSwoop(e) {
    const t = this.nearestHero(e.x, e.y);
    const a = Phaser.Math.Angle.Between(e.x, e.y, t.x, t.y);
    e.vx = Math.cos(a) * e.speed; e.vy = Math.sin(a) * e.speed;
  }

  update(_, ms) {
    if (!this.started || this.ended || this.paused) return;
    const dt = Math.min(ms / 1000, 0.05);
    const h = this.hero;
    for (const hh of this.heroes) {
      // Heather moves toward where the finger has dragged her
      const dx = hh.tx - hh.x, dy = hh.ty - hh.y, d = Math.hypot(dx, dy);
      const sp = 360 * dt;
      if (d > 1) { hh.x += (dx / d) * Math.min(sp, d); hh.y += (dy / d) * Math.min(sp, d); }
      if (d > 2 && hh === h) { this.stepT = (this.stepT ?? 0) + dt; if (this.stepT > 0.28) { this.stepT = 0; footstep(this.stepAlt = !this.stepAlt); } }
      hh.img.setPosition(hh.x, hh.y + Math.sin(this.time.now / 90) * (d > 2 ? 2 : 0));
      hh.shadow.setPosition(hh.x, hh.y + HERO / 2 - 4);
      hh.tag?.setPosition(hh.x, hh.y - HERO / 2 - 8);
      if (hh.invuln > 0) { hh.invuln -= dt; hh.img.setAlpha(Math.floor(hh.invuln * 12) % 2 ? 0.35 : 1); } else hh.img.setAlpha(1);
      // her sword
      hh.swing -= dt;
      if (hh.swing <= 0) {
        const target = this.nearest(hh.x, hh.y, REACH + 20);
        if (target) { this.swingAt(target, hh); hh.swing = SWING_EVERY; }
      }
    }
    this.trail.unshift({ x: h.x, y: h.y }); this.trail.length = 60;

    // her friends follow and attack
    this.helpers.forEach((f, k) => {
      if (f.frozen > 0) { // (Cockatoo: hit, and frozen for a moment)
        f.frozen -= dt;
        if (f.frozen <= 0) { f.img.clearTint(); f.ice?.destroy(); f.ice = null; }
        return;
      }
      if (this.diff.freeze && this.enemies.some((e) => !e.dead && !e.lift && Math.hypot(e.x - f.x, e.y - f.y) < e.size * 0.4 + 16)) return this.freezeHelper(f);
      const spot = this.trail[Math.min(59, 12 + k * 12)];
      f.x += (spot.x + (k % 2 ? 22 : -22) - f.x) * Math.min(1, dt * 6);
      f.y += (spot.y + 30 - f.y) * Math.min(1, dt * 6);
      f.img.setPosition(f.x, f.y + Math.sin(this.time.now / 140 + k) * 2);
      f.timer -= dt;
      if (f.timer <= 0) {
        const t = this.nearest(f.x, f.y, 340);
        if (t) { this.helperShot(f, t); f.timer = f.every; }
      }
    });

    // a lost heart slowly comes back
    if (this.heartsLeft < this.heartsMax && this.diff.regen) { // (Cockatoo: none)
      this.regenT = (this.regenT ?? 0) + dt;
      if (this.regenT >= (this.diff.regen ?? HEART_REGEN)) {
        this.regenT = 0;
        this.setHearts(this.heartsLeft + 1);
        const t = this.add.text(h.x, h.y - 40, "+❤️", { fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#ff8a9a", stroke: "#000", strokeThickness: 3 }).setOrigin(0.5).setDepth(60);
        this.tweens.add({ targets: t, y: t.y - 30, alpha: 0, duration: 900, onComplete: () => t.destroy() });
      }
    } else this.regenT = 0;
    // the monsters
    for (const e of this.enemies) this.moveEnemy(e, dt);
    // flying things
    for (const s of this.shots) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      s.obj.setPosition(s.x, s.y).setAngle(s.obj.angle + (s.spin ?? 0) * dt);
      if (s.enemy) {
        const struck = this.heroes.find((hh) => Math.hypot(s.x - hh.x, s.y - hh.y) < HERO * 0.45);
        if (struck) { s.life = 0; this.hurtHero(struck); }
        else if (this.diff.freeze) { const f = this.helpers.find((q) => !(q.frozen > 0) && Math.hypot(s.x - q.x, s.y - q.y) < 22); if (f) { s.life = 0; this.freezeHelper(f); } }
      } else {
        const hit = this.enemies.find((e) => !e.dead && Math.hypot(e.x - s.x, e.y - s.y) < e.size * 0.5);
        if (hit) { s.life = 0; this.damage(hit, s.damage, s.x, s.y, false); }
      }
      if (s.life <= 0 || s.x < -40 || s.x > W + 40 || s.y < TOP - 40 || s.y > BOTTOM + 40) { s.obj.destroy(); s.gone = true; }
    }
    this.shots = this.shots.filter((s) => !s.gone);
    if (this.boss && this.bossBar) {
      const b = this.boss;
      this.bossBar.clear().fillStyle(0x000000, 0.7).fillRoundedRect(40, TOP + 24, W - 80, 12, 6)
        .fillStyle(0xe0485a, 1).fillRoundedRect(42, TOP + 26, (W - 84) * Math.max(0, b.hp / b.max), 8, 4);
    }
  }

  nearest(x, y, range) {
    let best = null, bd = range;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - x, e.y - y) - e.size * 0.4;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  swingAt(target, h = this.hero) {
    const a = Phaser.Math.Angle.Between(h.x, h.y, target.x, target.y);
    h.face = a;
    whoosh();
    const g = this.add.graphics().setDepth(25);
    g.lineStyle(6, 0xffffff, 0.95);
    g.beginPath(); g.arc(h.x, h.y, REACH - 6, a - 0.9, a + 0.9); g.strokePath();
    g.lineStyle(3, 0xbfe8ff, 0.8);
    g.beginPath(); g.arc(h.x, h.y, REACH - 14, a - 0.7, a + 0.7); g.strokePath();
    this.tweens.add({ targets: g, alpha: 0, duration: 180, onComplete: () => g.destroy() });
    const sword = this.add.text(h.x + Math.cos(a) * 40, h.y + Math.sin(a) * 40, "🗡️", { fontSize: "30px" }).setOrigin(0.5).setDepth(26).setRotation(a + Math.PI / 4);
    this.tweens.add({ targets: sword, rotation: a + Math.PI / 4 + 1.4, alpha: 0, duration: 200, onComplete: () => sword.destroy() });
    // everything in the arc gets hit
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - h.x, e.y - h.y) - e.size * 0.4;
      const off = Math.abs(Phaser.Math.Angle.Wrap(Phaser.Math.Angle.Between(h.x, h.y, e.x, e.y) - a));
      if (d < REACH + 20 && (off < 1.1 || e === target)) this.damage(e, this.tuning.swing, e.x, e.y, true, a);
    }
  }

  /** Cockatoo: a friend that's hit can't move or fight for a few seconds. */
  freezeHelper(f) {
    if (f.frozen > 0) return;
    f.frozen = this.diff.freeze;
    f.img.setTint(0x8fd0ff);
    f.ice = this.add.text(f.x, f.y - 26, "❄️", { fontSize: "18px" }).setOrigin(0.5).setDepth(31);
    zap();
  }

  helperShot(f, t) {
    const a = Phaser.Math.Angle.Between(f.x, f.y, t.x, t.y);
    const speed = f.attack === "sword" ? 300 : 420;
    const obj = this.add.text(f.x, f.y, f.emoji, { fontSize: f.attack === "note" ? "22px" : "20px", color: "#ffe680" }).setOrigin(0.5).setDepth(24);
    this.shots.push({ x: f.x, y: f.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 1.4, damage: f.damage, obj, spin: f.attack === "note" ? 0 : 540 });
  }

  moveEnemy(e, dt) {
    if (e.dead) return;
    const h = this.nearestHero(e.x, e.y); // (it goes for the nearer Heather)
    e.t += dt;
    e.cooldown -= dt;
    const a = Phaser.Math.Angle.Between(e.x, e.y, h.x, h.y);
    const dist = Math.hypot(h.x - e.x, h.y - e.y);
    let mx = 0, my = 0;
    if (e.kind === "chase") { mx = Math.cos(a); my = Math.sin(a); }
    else if (e.kind === "zigzag") { mx = Math.cos(a) + Math.cos(a + Math.PI / 2) * Math.sin(e.t * 5) * 0.9; my = Math.sin(a) + Math.sin(a + Math.PI / 2) * Math.sin(e.t * 5) * 0.9; }
    else if (e.kind === "thrower") {
      // keeps its distance and throws food
      const want = dist > 230 ? 1 : dist < 170 ? -0.6 : 0;
      mx = Math.cos(a) * want + Math.cos(a + Math.PI / 2) * 0.4; my = Math.sin(a) * want + Math.sin(a + Math.PI / 2) * 0.4;
      if (e.cooldown <= 0 && dist < 420 && new Set(this.shots.filter((s) => s.enemy && !s.gone && s.from !== e).map((s) => s.from)).size < this.diff.throwers) { /* (one thrower at a time; two from Cockatiel) */ e.cooldown = (e.boss ? BOSS_THROW_EVERY : THROW_EVERY) * this.diff.throwEvery * (0.85 + Math.random() * 0.3); this.enemyShot(e, a); if (e.boss) this.enemyShot(e, a + (Math.random() < 0.5 ? -0.3 : 0.3)); }
    } else if (e.kind === "charger") {
      if (e.state === "move") {
        mx = Math.cos(a); my = Math.sin(a);
        if (e.cooldown <= 0 && dist < 300) { e.state = "wind"; e.windT = 0.6; e.img.setTint(0xff6a6a); e.dir = a; }
      } else if (e.state === "wind") {
        e.windT -= dt;
        e.img.x = e.x + Math.sin(e.t * 60) * 3;
        if (e.windT <= 0) { e.state = "dash"; e.dashT = 0.45; e.img.clearTint(); }
      } else if (e.state === "dash") {
        e.x += Math.cos(e.dir) * e.speed * 5 * dt; e.y += Math.sin(e.dir) * e.speed * 5 * dt;
        e.dashT -= dt;
        if (e.dashT <= 0) { e.state = "move"; e.cooldown = 2 + Math.random() * 1.5; }
      }
    } else if (e.kind === "swooper") {
      e.x += e.vx * dt; e.y += e.vy * dt;
      // bounce off the room's edges (the same edges every monster is held inside below: with tighter
      // ones it was pinned to the floor, flapping in place, and never turned)
      if (e.x <= 30 || e.x >= W - 30 || e.y <= TOP + 20 || e.y >= BOTTOM - 20) {
        e.x = Phaser.Math.Clamp(e.x, 31, W - 31); e.y = Phaser.Math.Clamp(e.y, TOP + 21, BOTTOM - 21);
        this.aimSwoop(e);
        if (Math.hypot(e.vx, e.vy) < e.speed * 0.5) { const a = Math.random() * Math.PI * 2; e.vx = Math.cos(a) * e.speed; e.vy = Math.sin(a) * e.speed; } // (Heather right there: any way out)
        const k = 0.9 + Math.random() * 0.3; e.vx *= k; e.vy *= k;
      }
      e.img.setFlipX(e.vx < 0);
    } else if (e.kind === "leaper") {
      if (e.state === "move" && e.cooldown <= 0) {
        e.state = "leap"; e.from = { x: e.x, y: e.y }; e.to = { x: h.x, y: h.y }; e.leapT = 0;
        e.mark = this.add.ellipse(h.x, h.y + 20, e.size, e.size * 0.35, 0xff3a3a, 0.35).setDepth(12);
      } else if (e.state === "leap") {
        e.leapT += dt / (e.boss ? 0.9 : 0.75);
        const k = Math.min(1, e.leapT);
        e.x = Phaser.Math.Linear(e.from.x, e.to.x, k); e.y = Phaser.Math.Linear(e.from.y, e.to.y, k);
        e.img.setScale(e.img.scale);
        e.lift = Math.sin(k * Math.PI) * 70;
        if (k >= 1) { e.state = "move"; e.lift = 0; e.cooldown = (e.boss ? 1.4 : 2.4) / this.tuning.speed; e.mark?.destroy(); this.cameras.main.shake(120, 0.006); boom(); }
      }
    }
    if (e.state !== "dash" && e.kind !== "swooper" && e.state !== "leap") {
      const len = Math.hypot(mx, my) || 1;
      e.x += (mx / len) * e.speed * dt; e.y += (my / len) * e.speed * dt;
    }
    // knockback
    e.x += e.vxK ?? 0; e.y += e.vyK ?? 0;
    e.vxK = (e.vxK ?? 0) * 0.82; e.vyK = (e.vyK ?? 0) * 0.82;
    e.x = Phaser.Math.Clamp(e.x, 30, W - 30); e.y = Phaser.Math.Clamp(e.y, TOP + 20, BOTTOM - 20);
    if (e.state !== "wind") e.img.x = e.x;
    e.img.y = e.y - (e.lift ?? 0) + Math.sin(e.t * 6) * 2;
    // touching Heather hurts (not mid-leap)
    if (!e.lift && dist < (e.size + HERO) * 0.36) {
      if (this.hurtHero(h)) { e.vxK = -Math.cos(a) * 9; e.vyK = -Math.sin(a) * 9; }
    }
  }

  enemyShot(e, a) {
    const obj = this.add.text(e.x, e.y, e.shot ?? "•", { fontSize: "24px" }).setOrigin(0.5).setDepth(23);
    const sp = SHOT_SPEED;
    this.shots.push({ x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 3, obj, enemy: true, from: e, spin: 360 });
  }

  /** Heather takes a hit (unless she's still blinking from the last one). */
  hurtHero(h = this.hero) {
    if (h.invuln > 0 || this.ended) return false;
    h.invuln = 1.1;
    zap();
    if (this.loseHeart(this.diff.hit)) { // (an enemy's hit: half a heart; a whole one from Cockatiel. Playing together: shared hearts)
      h.img.setTint(0x777777);
      this.tweens.add({ targets: h.img, angle: 90, duration: 400 });
      this.defeat("The monsters have overwhelmed thee! Rest thy wings, and try the hall again.");
    }
    return true;
  }

  damage(e, amount, x, y, knock, a = 0) {
    if (e.dead) return;
    e.hp -= amount;
    e.img.setTintFill(0xffffff);
    this.time.delayedCall(70, () => { if (e.img.active) e.img.clearTint(); });
    if (knock && !e.heavy && !e.boss) { e.vxK = Math.cos(a) * 7; e.vyK = Math.sin(a) * 7; }
    const n = this.add.text(x, y - 20, amount >= 1 ? "✦" : "·", { fontFamily: FONT, fontSize: amount >= 1 ? "22px" : "28px", color: "#fff2a8", stroke: "#000", strokeThickness: 3 }).setOrigin(0.5).setDepth(30);
    this.tweens.add({ targets: n, y: y - 50, alpha: 0, duration: 450, onComplete: () => n.destroy() });
    if (e.hp <= 0) this.kill(e);
  }

  kill(e) {
    e.dead = true;
    e.mark?.destroy();
    pop();
    const puff = this.add.circle(e.x, e.y, e.size * 0.4, 0xffffff, 0.8).setDepth(28);
    this.tweens.add({ targets: puff, scale: 2, alpha: 0, duration: 300, onComplete: () => puff.destroy() });
    this.tweens.add({ targets: e.img, scale: 0, angle: 200, alpha: 0, duration: 300, onComplete: () => e.img.destroy() });
    this.enemies = this.enemies.filter((x) => x !== e);
    if (e.boss) { this.bossBar?.destroy(); this.bossLabel?.destroy(); this.boss = null; this.cameras.main.shake(400, 0.01); boom(); }
    if (!e.boss && this.diff.heal && --this.healIn <= 0) { // (Cockatoo: no refills)
      this.healIn = Phaser.Math.RND.between(...(this.diff.heal ?? KILLS_TO_HEAL)); // (Cockatoo: unused)
      if (this.heartsLeft < this.heartsMax) { this.setHearts(this.heartsMax); chime(); this.banner("♥ Hearts restored!", { size: 22, y: 300, ms: 500, color: "#ff8a9a" }); }
    }
    this.waveLeft -= 1;
    if (this.waveLeft <= 0 && !this.enemies.length) this.time.delayedCall(700, () => (e.boss ? this.cleared() : this.nextWave()));
  }

  /** Try again: back on the wave she fell on (or the boss). */
  resumePoint() {
    if (this.wave <= 1) return null;
    return { at: { wave: this.wave }, label: this.wave > this.tuning.waves ? "the boss" : `Wave ${this.wave}` };
  }

  cleared() {
    if (this.ended) return;
    this.waveText.setText("The way is clear!");
    this.victory(this.level === 5 ? "Every monster is slain!" : "The hall is clear!");
  }
}
