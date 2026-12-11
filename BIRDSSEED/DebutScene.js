// BIRDSSEED, DEBUT! (the BIRDSSEED pack's boss fight). Birdphia wants to go
// on hiatus, and the other five members won't let her. Started by losing a
// Grand Birdano run as any Birdphia (BIRDSSEED/Pack.js recordBirdano).
//
//   • Drag anywhere to move the member you're playing; while your finger is
//     down they shoot their magic straight up.
//   • Birdphia has five health bars, one per member's colour: green Birda,
//     orange Birdgan, blue Birdyella, pink Birdchae, yellow Birdon. Magic only
//     hurts its own bar, so switch members (the buttons along the bottom) to empty them all.
//   • She fights back with purple lightning (a warning stripe, then the
//     strike) and purple orbs, a little faster as her bars run down: one or
//     two at a time, three only once she's down to her last member's bar.
//     The orbs fly wide apart, so there's room to slip between them.
//   • Each member has their own 3 hearts, and her attacks only hurt the member
//     you're playing (the hearts at the top are theirs). A member with no
//     hearts left sits out for 12 seconds, then comes back with 1 heart.
//     All five out at once, and it's over.
// How hard she fights follows the Grand Birdano mode the run was lost on (DEBUT_LEVELS):
// Canary is the gentlest, Cockatoo the fiercest.
// Each win gives one of the DEBUT skins (Super Birda, Birdgan, Birdyella,
// Birdchae, Birdon, in any order), and Super Birdphia last. Losing gives "hiatus";
// losing 5 times in a row sets off Birdriella's pop-up and Hiatus Station.
//
// The same screen plays two more fights (BIRDSSEED/Encore.js has their rules):
//   • BIRDSSEED, ENCORE! (secretGame "encore", open once you own all six DEBUT
//     skins): the six Super members ask for help, then you pick five of your
//     birds and a villain (or shuffle). The villain has one health bar, and
//     each bird's type and tier set how hard it hits (like SCP: H1128).
//     Win with Bird'dela on the team and the story goes on (DebutTaleScene).
//   • Fantastic Flock (secretGame "fantastic"): your other four birds against
//     Super Bird'dela, who keeps changing type. Fiercer than the rest.

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { FONT, addButton, showDialog } from "../src/game/ui/Common.js";
import { miniBirdKey, secretLost, secretWon } from "../src/game/ui/SecretGames.js";
import { unlockSecret } from "../src/game/ui/Secrets.js";
import { getWallet } from "../src/game/ui/Points.js";
import { fullCollection, itemKey } from "../src/game/ui/PetArt.js";
import { buildBirdinationTextures } from "../src/game/ui/BirdArt.js";
import { pop, tick, zap, chime } from "../src/game/ui/Sfx.js";
import { TYPE_INFO, effectiveness } from "../src/game/logic/Battle.js";
import SecretScene from "../src/game/scenes/secret/SecretScene.js";
import { BIRDCOLE, DEBUT_HEROES, ENCORE_TEAM, GAUNTLET_PINK, MEMBERS, debutSecretId, encoreOpen, nextDebutSecret } from "./PackData.js";
import { encoreDamage, encorePool, encoreType, fantasticFlock, hasBirddela, magicOf, nextType, shuffleCast } from "./Encore.js";
import { record, recordDebut, saveRecord, startBirdriella } from "./Pack.js";
import { modeById } from "./GrandBirdano.js";

export const BAR_HP = 14; // hits to empty each member's bar (Canary; harder modes add more)
// By Grand Birdano mode: hp = hits per bar; fan = [fewest, most] orbs per throw (last = against the last bar left);
// speed / every = orb speed and how often she attacks (× the base); warn = s of lightning warning;
// double = from which phase (0–2) lightning strikes twice (null: never).
export const DEBUT_LEVELS = {
  parakeet: { hp: 14, fan: [1, 2], last: 3, speed: 1, every: 1, warn: 1.0, double: null },
  conure: { hp: 15, fan: [1, 2], last: 3, speed: 1.1, every: 0.9, warn: 0.95, double: null },
  cockatiel: { hp: 17, fan: [2, 3], last: 4, speed: 1.2, every: 0.82, warn: 0.88, double: 2 },
  macaw: { hp: 19, fan: [2, 3], last: 5, speed: 1.3, every: 0.72, warn: 0.8, double: 1 },
};
// the Fantastic Flock: fiercer than any of them
export const FANTASTIC_LEVEL = { hp: 22, fan: [2, 3], last: 4, speed: 1.4, every: 0.66, warn: 0.75, double: 0 };
const ENCORE_HP = 1.5; // the villain's one bar = this × hp × the team size (× its tier's power ÷ rare's)
const FANTASTIC_HP = 2.4;
const TYPE_SWAP_S = 6.5; // how often Super Bird'dela changes type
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
const SUPERS = [...DEBUT_HEROES, "Birdphia"]; // the six Super members (ENCORE's helpers, never playable there)

const fit = (img, size) => img.setScale(Math.min(size / img.width, size / img.height));
const lighter = (c, k = 0.55) => {
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  return (Math.round(r + (255 - r) * k) << 16) | (Math.round(g + (255 - g) * k) << 8) | Math.round(b + (255 - b) * k);
};
const TITLES = { debut: "BIRDSSEED, DEBUT!", encore: "BIRDSSEED, ENCORE!", fantastic: "Fantastic Flock" };

// the six Super members' plea at the start of ENCORE (they never say who the threat is)
const PLEA = [
  ["Birda", "Psst! Down here! We need to talk to you."],
  ["Birdgan", "Something is coming for BIRDSSEED. My evil eye has seen it."],
  ["Birdyella", "It's after all six of us, and it knows every one of our moves."],
  ["Birdchae", "So this time, we can't fight it ourselves."],
  ["Birdon", "We need a flock of our own. Your flock!"],
  ["Birdphia", "Pick five of your birds and whoever's behind this. We'll be right here."],
];

export default class DebutScene extends SecretScene {
  constructor() { super("DebutScene"); this.defaultSecret = "debut"; }

  create() {
    this.kind = TITLES[this.secretGame] ? this.secretGame : "debut";
    const bg = this.kind === "fantastic" ? 0x1a0718 : 0x120a24;
    this.frame(TITLES[this.kind], { bg, color: "#f0e0ff", sub: this.kind === "encore" ? "BIRDSSEED needs your help" : "Drag to move and shoot · switch members to hit every bar" });
    this.paused = false;
    this.fighting = false;
    this.encoreTeam = null; this.hoverT = 0; this.dragged = false; this.pickLayer = null; // (a scene object lives on between runs)
    this.hoverers = [];
    buildBirdinationTextures(this); // (drawn birds can join ENCORE)
    if (this.kind === "debut") return this.startFight(this.classicCast());
    if (this.kind === "fantastic") return this.startFight(this.fantasticCast());
    this.addHoverers();
    this.plea(() => this.pickCast());
  }

  // ---------- who's fighting ----------

  /** A team member from a collection item (ENCORE, Fantastic Flock). */
  memberFrom(item) {
    const type = encoreType(item);
    return { id: item.id, name: item.name, key: this.keyFor(item), type, power: encoreDamage(item.tier, type, null), tier: item.tier, item, ...magicOf(item, type) };
  }
  keyFor(item) {
    if (!item) return miniBirdKey(this, { bird: "Espresso", emoji: "☕", tint: "#8a5a3a" });
    const k = itemKey(this, item);
    return k !== "secret-placeholder" ? k : miniBirdKey(this, { bird: item.bird, emoji: "🐦", tint: "#c8b8e8" });
  }

  classicCast() {
    const r = record();
    this.mode = modeById(r.debutMode ?? r.mode);
    const lv = DEBUT_LEVELS[this.mode.id] ?? DEBUT_LEVELS.conure;
    return {
      rule: "bars", lv, hearts: HEARTS, out: OUT_MS,
      team: DEBUT_HEROES.map((m) => ({ id: m, name: m, key: this.heroKey(m), ...MEMBERS[m] })),
      villain: { name: "Birdphia", key: miniBirdKey(this, { secret: "secret:bs-birdphia", emoji: "🟣", tint: "#a64dff" }), ...MEMBERS.Birdphia, type: null },
      banner: `Stop her hiatus! · ${this.mode.name}`,
    };
  }

  encoreCast(team, villainItem) {
    const r = record();
    this.mode = modeById(r.debutMode ?? r.mode);
    const lv = DEBUT_LEVELS[this.mode.id] ?? DEBUT_LEVELS.cockatiel;
    const vType = villainItem ? encoreType(villainItem) : "fire";
    const vMagic = villainItem ? magicOf(villainItem, vType) : magicOf({ bird: "Espresso" }, "fire");
    const power = encoreDamage(villainItem?.tier ?? "uncommon", null, null);
    return {
      rule: "types", lv, hearts: HEARTS, out: OUT_MS,
      team: team.map((i) => this.memberFrom(i)),
      villain: { name: villainItem?.name ?? "Espresso", key: this.keyFor(villainItem), type: vType, ...vMagic, hp: Math.round(ENCORE_HP * lv.hp * team.length * Math.sqrt(power / 1.55)) },
      banner: `Save BIRDSSEED! · ${this.mode.name}`,
    };
  }

  fantasticCast() {
    const { team, villain } = this.savedCast();
    let flock = fantasticFlock(team);
    if (!flock.length) flock = encorePool(fullCollection(), getWallet().birds).filter((i) => i.id !== villain?.id).slice(0, 4);
    this.flock = flock;
    const birdcole = fullCollection().find((i) => i.id === BIRDCOLE);
    const lv = FANTASTIC_LEVEL;
    return {
      rule: "types", lv, hearts: HEARTS, out: OUT_MS + 2000, rotate: true,
      team: flock.map((i) => this.memberFrom(i)),
      villain: { name: "Super Bird'dela", key: this.keyFor(birdcole), type: "fire", ...GAUNTLET_PINK, hp: Math.round(FANTASTIC_HP * lv.hp * Math.max(1, flock.length)) },
      banner: "Stop Super Bird'dela!",
    };
  }

  /** The last ENCORE team and villain (ids saved in the record), as items. */
  savedCast() {
    const saved = record().encore ?? {};
    const all = fullCollection();
    const find = (id) => all.find((i) => i.id === id) ?? null;
    return { team: (saved.team ?? []).map(find).filter(Boolean), villain: saved.villain ? find(saved.villain) : null };
  }

  heroKey(member) {
    return miniBirdKey(this, { secret: debutSecretId(member), emoji: "🎤", tint: MEMBERS[member].css });
  }

  // ---------- ENCORE: the six Super members hover around the edges ----------

  addHoverers() {
    this.hoverers = SUPERS.map((m, k) => {
      const img = fit(this.add.image(-60, -60, this.heroKey(m)), 46).setDepth(2).setAlpha(0.92);
      return { m, img, k, base: img.scale };
    });
    this.hoverMode = "talk";
  }

  /** Where each Super member floats: in a row while they talk, then around the sides and bottom (never in your way). */
  moveHoverers(t) {
    for (const h of this.hoverers) {
      let x, y;
      if (this.hoverMode === "talk") {
        x = 45 + h.k * 60; y = 360 + Math.sin(t * 2 + h.k) * 8;
      } else if (this.hoverMode === "pick") {
        // under the screen: a slow drift along the bottom, below the buttons
        x = ((t * 26 + h.k * (W / 6)) % (W + 40)) - 20; y = 838 + Math.sin(t * 2.2 + h.k) * 3;
      } else {
        // the fight: up and down the sides
        const left = h.k % 2 === 0;
        const span = AREA.bottom - 240;
        const p = (t * 22 + h.k * 95) % (span * 2);
        x = left ? 18 + Math.sin(t * 1.6 + h.k) * 6 : W - 18 + Math.sin(t * 1.6 + h.k) * 6;
        y = 240 + (p < span ? p : span * 2 - p);
      }
      h.img.x += (x - h.img.x) * 0.08; h.img.y += (y - h.img.y) * 0.08;
    }
  }

  /** The plea: each Super member says their line (tap to go on). */
  plea(then) {
    const box = this.add.graphics().setDepth(30);
    box.fillStyle(0x000000, 0.7).fillRoundedRect(24, 430, W - 48, 150, 16).lineStyle(2, 0xe0b8ff, 0.8).strokeRoundedRect(24, 430, W - 48, 150, 16);
    const who = this.add.text(44, 446, "", { fontFamily: FONT, fontSize: "17px", fontStyle: "bold", color: "#fff" }).setDepth(31);
    const line = this.add.text(44, 476, "", { fontFamily: FONT, fontSize: "17px", color: "#f0e0ff", wordWrap: { width: W - 88 }, lineSpacing: 4 }).setDepth(31);
    const hint = this.add.text(W / 2, 604, "tap to go on", { fontFamily: FONT, fontSize: "13px", color: "#c8b0e8" }).setOrigin(0.5).setDepth(31);
    this.tweens.add({ targets: hint, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
    const title = this.add.text(W / 2, 220, "A threat is coming…", { fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color: "#ffe14a", stroke: "#000", strokeThickness: 5 }).setOrigin(0.5).setDepth(31);
    let k = -1;
    const next = () => {
      k += 1;
      for (const h of this.hoverers) this.tweens.killTweensOf(h.img);
      if (k >= PLEA.length) {
        this.input.off("pointerup", next);
        [box, who, line, hint, title].forEach((o) => o.destroy());
        this.hoverers.forEach((h) => h.img.setScale(h.base));
        this.hoverMode = "pick";
        return then();
      }
      const [m, text] = PLEA[k];
      tick();
      who.setText(`Super ${m}`).setColor(MEMBERS[m].css);
      line.setText(text);
      for (const h of this.hoverers) {
        const on = h.m === m;
        h.img.setScale(h.base * (on ? 1.5 : 1)).setAlpha(on ? 1 : 0.6);
        if (on) this.tweens.add({ targets: h.img, angle: { from: -12, to: 12 }, duration: 260, yoyo: true, repeat: 1, onComplete: () => h.img.setAngle(0) });
      }
    };
    this.time.delayedCall(250, () => { this.input.on("pointerup", next); next(); });
  }

  // ---------- ENCORE: pick five birds and a villain ----------

  pickCast() {
    this.subText.setText("Pick 5 birds for your team, and a villain to fight").setColor("#f0e0ff");
    const all = fullCollection();
    const pool = encorePool(all, getWallet().birds).filter((i) => itemKey(this, i) !== "secret-placeholder");
    const need = Math.min(ENCORE_TEAM, Math.max(1, pool.length - 1));
    const saved = this.savedCast();
    this.sel = { team: saved.team.filter((i) => pool.includes(i)).slice(0, need), villain: saved.villain };
    this.target = this.sel.team.length >= need ? "villain" : "team";
    const layer = this.add.container(0, 0).setDepth(10);
    this.pickLayer = layer;
    // the six slots: five for the team, one for the villain
    const SLOT_Y = 154;
    const slotX = (k) => (k < ENCORE_TEAM ? 34 + k * 58 : W - 40);
    const slots = [];
    for (let k = 0; k <= ENCORE_TEAM; k++) {
      const villain = k === ENCORE_TEAM;
      const x = slotX(k);
      const bg = this.add.rectangle(x, SLOT_Y, 52, 52, 0x000000, 0.45).setStrokeStyle(2, villain ? 0xff5a6a : 0xf2d16b, 0.8).setInteractive({ useHandCursor: true });
      const img = this.add.image(x, SLOT_Y, "__DEFAULT").setVisible(false);
      const label = this.add.text(x, SLOT_Y - 2, villain ? "😈" : "+", { fontFamily: FONT, fontSize: villain ? "22px" : "22px", color: "#f2d16b" }).setOrigin(0.5);
      const badge = this.add.text(x, SLOT_Y + 34, "", { fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: "#fff" }).setOrigin(0.5);
      layer.add([bg, img, label, badge]);
      bg.onTap(() => {
        pop();
        if (villain) { if (this.target === "villain") { this.sel.villain = null; this.sel.plain = false; } this.target = "villain"; }
        else if (this.sel.team[k]) { this.sel.team.splice(k, 1); this.target = "team"; }
        else this.target = "team";
        paint();
      });
      slots.push({ bg, img, label, badge, villain });
    }
    layer.add(this.add.text(slotX(0) - 26, SLOT_Y - 42, "YOUR TEAM", { fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: "#f2d16b" }));
    layer.add(this.add.text(W - 40, SLOT_Y - 42, "VILLAIN", { fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: "#ff8a96" }).setOrigin(0.5, 0));
    layer.add(this.add.text(W / 2, 210, "💧 beats 🔥 · 🔥 beats 🌿 · 🌿 beats 🌪 · 🌪 beats 💧", { fontFamily: FONT, fontSize: "12px", color: "#e0d0f0" }).setOrigin(0.5));
    // the birds you own (rarest first), in a grid that scrolls
    const VIEW = { top: 226, bottom: 746 };
    const grid = this.add.container(0, 0);
    const maskShape = this.make.graphics({ add: false });
    maskShape.fillStyle(0xffffff, 1).fillRect(0, VIEW.top, W, VIEW.bottom - VIEW.top);
    grid.setMask(maskShape.createGeometryMask());
    layer.add(grid);
    layer.once("destroy", () => maskShape.destroy());
    const cols = 4, cell = 92, rowH = 104, left = (W - cols * cell) / 2;
    const inView = (p) => p.y >= VIEW.top && p.y <= VIEW.bottom;
    const cards = pool.map((item, i) => {
      const x = left + (i % cols) * cell + cell / 2, y = VIEW.top + 8 + Math.floor(i / cols) * rowH;
      const type = encoreType(item);
      const bg = this.add.rectangle(x, y + 46, cell - 6, rowH - 8, 0x2a1a3a).setStrokeStyle(2, 0x4a3a5a).setInteractive({ useHandCursor: true });
      const img = fit(this.add.image(x, y + 34, this.keyFor(item)), 54);
      const name = this.add.text(x, y + 80, item.name, { fontFamily: FONT, fontSize: "10px", color: "#f0e0ff", align: "center", wordWrap: { width: cell - 12 }, maxLines: 2 }).setOrigin(0.5);
      const badge = this.add.text(x - cell / 2 + 6, y + 2, TYPE_INFO[type].emoji, { fontSize: "13px" });
      grid.add([bg, img, name, badge]);
      bg.onTap((p) => {
        if (!inView(p) || this.dragged) return;
        pop();
        const at = this.sel.team.indexOf(item);
        if (at >= 0) this.sel.team.splice(at, 1);
        else if (this.sel.villain === item) this.sel.villain = null;
        else if (this.target === "villain" || this.sel.team.length >= need) { this.sel.villain = item; this.sel.plain = false; this.target = "team"; }
        else this.sel.team.push(item);
        if (this.sel.team.length >= need && !this.sel.villain) this.target = "villain";
        paint();
      });
      return { item, bg };
    });
    if (!pool.length) layer.add(this.add.text(W / 2, 400, "Hatch some birds first!\nYour team comes from the birds you own.", { fontFamily: FONT, fontSize: "16px", color: "#f0e0ff", align: "center" }).setOrigin(0.5));
    // drag (or mouse wheel) to scroll
    const maxScroll = Math.max(0, VIEW.top + 8 + Math.ceil(pool.length / cols) * rowH - VIEW.bottom);
    const scrollTo = (v) => { grid.y = -Phaser.Math.Clamp(v, 0, maxScroll); };
    if (maxScroll) {
      let drag = null;
      const down = (p) => { this.dragged = false; if (inView(p)) drag = { y: p.y, from: -grid.y }; };
      const move = (p) => { if (drag && p.isDown) { if (Math.abs(p.y - drag.y) > 8) this.dragged = true; scrollTo(drag.from + drag.y - p.y); } };
      const up = () => { drag = null; this.time.delayedCall(0, () => { this.dragged = false; }); };
      const wheel = (p, over, dx, dy) => scrollTo(-grid.y + dy);
      this.input.on("pointerdown", down).on("pointermove", move).on("pointerup", up).on("wheel", wheel);
      layer.once("destroy", () => this.input.off("pointerdown", down).off("pointermove", move).off("pointerup", up).off("wheel", wheel));
    }
    const shuffle = addButton(this, W / 2 - 92, 790, "🔀 Shuffle", () => {
      const cast = shuffleCast(pool, all);
      this.sel = { team: cast.team.slice(0, need), villain: cast.villain, plain: !cast.villain }; // (plain: no Espresso to be had, so plain Espresso)
      this.target = "team";
      chime();
      paint();
    }, { width: 164 });
    const go = addButton(this, W / 2 + 92, 790, "Fight ▶", () => {
      if (!ready()) return tick();
      this.beginEncore();
    }, { primary: true, width: 164 });
    layer.add([shuffle, go]);
    const ready = () => this.sel.team.length >= need && !!(this.sel.villain || this.sel.plain);
    const paint = () => {
      slots.forEach((s, k) => {
        const item = s.villain ? this.sel.villain : this.sel.team[k];
        const plain = s.villain && !item && this.sel.plain;
        const on = s.villain ? this.target === "villain" : this.target === "team" && k === this.sel.team.length;
        s.bg.setStrokeStyle(on ? 4 : 2, s.villain ? 0xff5a6a : 0xf2d16b, on ? 1 : 0.6);
        s.label.setVisible(!item && !plain);
        s.img.setVisible(!!item || plain);
        if (item || plain) fit(s.img.setTexture(this.keyFor(item)), 46);
        s.badge.setText(item ? TYPE_INFO[encoreType(item)].emoji : "");
      });
      for (const c of cards) {
        const inTeam = this.sel.team.includes(c.item), isVillain = this.sel.villain === c.item;
        c.bg.setStrokeStyle(inTeam || isVillain ? 4 : 2, isVillain ? 0xff5a6a : inTeam ? 0xf2d16b : 0x4a3a5a);
      }
      go.setAlpha(ready() ? 1 : 0.5);
      this.subText.setText(this.sel.team.length < need ? `Pick ${need - this.sel.team.length} more for your team · or shuffle`
        : !ready() ? "Now pick a villain to fight (tap 😈)" : "Ready! Tap Fight").setColor("#f0e0ff");
    };
    paint();
  }

  beginEncore() {
    const { team, villain } = this.sel;
    saveRecord({ encore: { team: team.map((i) => i.id), villain: villain?.id ?? null } });
    this.pickLayer.destroy();
    this.pickLayer = null;
    this.hoverMode = "fight";
    this.encoreTeam = team;
    this.startFight(this.encoreCast(team, villain));
  }

  // ---------- the fight ----------

  startFight(cast) {
    this.cast = cast;
    this.lv = cast.lv;
    this.team = cast.team;
    this.ids = cast.team.map((t) => t.id);
    this.byId = Object.fromEntries(cast.team.map((t) => [t.id, t]));
    this.v = cast.villain;
    this.addHearts(cast.hearts, 112); // (the member you're playing)
    if (cast.rule === "bars") {
      this.barHp = this.lv.hp;
      this.hp = Object.fromEntries(this.ids.map((m) => [m, this.barHp]));
    } else {
      this.vmax = cast.villain.hp;
      this.vhp = this.vmax;
      this.hp = Object.fromEntries(this.ids.map((m) => [m, 1])); // (no own bars here: nobody is ever "done")
    }
    this.lives = Object.fromEntries(this.ids.map((m) => [m, cast.hearts]));
    this.backAt = {}; // member → when they're back in (knocked out)
    this.active = this.ids[0];
    this.bolts = []; this.orbs = []; this.strikes = []; this.sparks = [];
    this.invulnUntil = 0;
    this.fireAt = 0;
    this.clock = 0;
    this.nextLightning = 1.6;
    this.nextOrbs = 2.4;
    this.nextSwap = TYPE_SWAP_S;
    this.bars = this.buildBars();
    // the villain
    this.villain = fit(this.add.image(W / 2, 290, this.v.key).setDepth(4), 130);
    this.aura = this.add.circle(W / 2, 290, 78, this.auraColor(), 0.18).setDepth(3);
    // the member you play
    this.px = W / 2; this.py = 680; this.tx = this.px; this.ty = this.py;
    this.hero = this.add.image(this.px, this.py, this.member().key).setDepth(6);
    this.fitHero();
    this.ring = this.add.circle(this.px, this.py, 40, this.member().color, 0).setStrokeStyle(3, this.member().color).setDepth(5);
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
    this.banner(cast.banner, { color: this.v.css, y: 420 });
    this.fighting = true;
  }

  member(id = this.active) { return this.byId[id]; }
  auraColor() { return this.cast.rotate ? TYPE_INFO[this.v.type].color : this.v.color; }

  /** The line under the title: whose hearts the top ones are (the member you're shooting with). */
  showWhoseHearts() {
    const m = this.member();
    const vs = this.cast.rule === "types" ? ` · ${TYPE_INFO[m.type].emoji} vs ${TYPE_INFO[this.v.type].emoji} ${this.typeWord(m.type)}` : ` · ${this.v.name} can only hit ${m.name}`;
    this.subText?.setText(`${m.name}'s hearts${vs}`).setColor(m.css);
  }
  typeWord(type) {
    const e = effectiveness(type, this.v.type);
    return e > 1 ? "super effective!" : e < 1 ? "not very effective" : "normal";
  }

  fitHero() { fit(this.hero, 76); }

  /** The finger steers from a little below the member, so it never hides them. */
  aim(p) {
    this.tx = Math.max(34, Math.min(W - 34, p.x));
    this.ty = Math.max(AREA.top, Math.min(AREA.bottom, p.y - 70));
  }

  buildBars() {
    if (this.cast.rule === "types") {
      // one bar: the villain's, with their type
      const x = 20, y = 140, w = W - 40;
      const label = this.add.text(x, y - 2, "", { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: this.v.css, stroke: "#000", strokeThickness: 3 }).setDepth(20);
      const g = this.add.graphics().setDepth(20);
      const draw = () => {
        g.clear();
        g.fillStyle(0x000000, 0.6); g.fillRoundedRect(x, y + 20, w, 16, 8);
        g.fillStyle(this.auraColor(), 1); g.fillRoundedRect(x, y + 20, Math.max(0, w * this.vhp / this.vmax), 16, 8);
        g.lineStyle(1.5, 0xffffff, 0.7); g.strokeRoundedRect(x, y + 20, w, 16, 8);
        const t = TYPE_INFO[this.v.type];
        label.setText(`${this.v.name} · ${t.emoji} ${t.name}`);
      };
      draw();
      return [{ m: "villain", draw }];
    }
    return this.ids.map((m, k) => {
      const x = k % 2 ? W / 2 + 8 : 20, y = 140 + Math.floor(k / 2) * 26, w = W / 2 - 28;
      const label = this.add.text(x, y, m, { fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: this.member(m).css }).setDepth(20);
      const g = this.add.graphics().setDepth(20);
      const draw = () => {
        g.clear();
        g.fillStyle(0x000000, 0.6); g.fillRoundedRect(x + 66, y + 1, w - 66, 12, 6);
        g.fillStyle(this.member(m).color, 1); g.fillRoundedRect(x + 66, y + 1, Math.max(0, (w - 66) * this.hp[m] / this.barHp), 12, 6);
        g.lineStyle(1.5, 0xffffff, 0.6); g.strokeRoundedRect(x + 66, y + 1, w - 66, 12, 6);
        label.setText(this.hp[m] ? m : `${m} ✓`);
      };
      draw();
      return { m, draw };
    });
  }
  drawBars() { for (const b of this.bars) b.draw(); }

  buildButtons() {
    const n = this.ids.length;
    const step = Math.min(86, (W - 24) / n), r = Math.min(32, step / 2 - 5);
    return this.ids.map((m, k) => {
      const x = W / 2 + (k - (n - 1) / 2) * step;
      const disc = this.add.circle(x, BUTTONS_Y, r, 0x000000, 0.55).setStrokeStyle(4, this.member(m).color).setDepth(20);
      const img = fit(this.add.image(x, BUTTONS_Y - 2, this.member(m).key).setDepth(21), r * 1.62);
      const check = this.add.text(x + r * 0.7, BUTTONS_Y - r * 0.8, "✓", { fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#ffffff", stroke: "#000", strokeThickness: 4 }).setDepth(22).setVisible(false);
      // their type (ENCORE / Fantastic Flock), above the button
      if (this.cast.rule === "types") this.add.text(x - r * 0.75, BUTTONS_Y - r - 4, TYPE_INFO[this.member(m).type].emoji, { fontSize: "13px" }).setOrigin(0.5).setDepth(22);
      // their hearts, under the button
      const life = this.add.text(x, BUTTONS_Y + r, "", { fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: "#ff6b8a", stroke: "#000", strokeThickness: 3 }).setOrigin(0.5).setDepth(22);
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
    this.hero.setTexture(this.member().key);
    this.fitHero();
    this.ring.setStrokeStyle(3, this.member().color);
    pop();
    this.tweens.add({ targets: this.hero, angle: { from: -20, to: 0 }, duration: 220 });
    this.paintButtons();
  }

  paintButtons() {
    for (const b of this.buttons) {
      const on = b.m === this.active;
      b.disc.setFillStyle(on ? this.member(b.m).color : 0x000000, on ? 0.9 : 0.55).setScale(on ? 1.12 : 1);
      const out = this.lives[b.m] <= 0;
      b.check.setVisible(this.hp[b.m] <= 0 || out).setText(out ? "✖" : "✓");
      b.img.setAlpha(out ? 0.25 : this.hp[b.m] <= 0 && !on ? 0.5 : 1);
      b.life.setText(out ? `out ${Math.max(1, Math.ceil(((this.backAt[b.m] ?? 0) - this.time.now) / 1000))}s` : "♥".repeat(this.lives[b.m]));
    }
  }

  /** How much is left of the villain (0–1). */
  left() {
    return this.cast.rule === "types" ? this.vhp / this.vmax : this.ids.reduce((s, m) => s + this.hp[m], 0) / (this.barHp * this.ids.length);
  }
  phase() {
    const left = this.left();
    this.phaseNo = left > 0.66 ? 0 : left > 0.33 ? 1 : 2;
    return PHASES[this.phaseNo];
  }

  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    this.hoverT = (this.hoverT ?? 0) + dt;
    if (this.hoverers.length) this.moveHoverers(this.hoverT);
    if (!this.fighting || !this.hero) return;
    if (this.ended || this.paused || this.dialog) { this.draw(); return; }
    this.clock += dt;
    if (Object.keys(this.backAt).length && Math.floor(time / 1000) !== this.lastSecond) { this.lastSecond = Math.floor(time / 1000); this.paintButtons(); }
    // knocked-out members get back up with 1 heart
    for (const m of this.ids) {
      if (this.backAt[m] && time >= this.backAt[m]) {
        delete this.backAt[m];
        this.lives[m] = 1;
        this.paintButtons();
        this.banner(`${this.member(m).name} is back!`, { color: this.member(m).css, size: 18, y: 440, ms: 600 });
      }
    }
    // Super Bird'dela keeps changing type
    if (this.cast.rotate && (this.nextSwap -= dt) <= 0) {
      this.nextSwap = TYPE_SWAP_S * (0.85 + Math.random() * 0.3);
      this.v.type = nextType(this.v.type);
      const t = TYPE_INFO[this.v.type];
      this.aura.setFillStyle(t.color, 0.22);
      this.drawBars();
      this.showWhoseHearts();
      this.banner(`She turned ${t.emoji} ${t.name}!`, { color: `#${t.color.toString(16).padStart(6, "0")}`, size: 22, y: 400, ms: 800 });
    }
    // move
    this.px += (this.tx - this.px) * Math.min(1, dt * 20); // (snappy: dodging has to keep up with your finger)
    this.py += (this.ty - this.py) * Math.min(1, dt * 20);
    this.hero.setPosition(this.px, this.py + Math.sin(this.clock * 6) * 2);
    this.ring.setPosition(this.px, this.py);
    this.hero.setAlpha(time < this.invulnUntil ? (Math.floor(time / 90) % 2 ? 0.3 : 1) : 1);
    // the villain drifts and weaves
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
    // the villain's attacks
    const lv = this.lv;
    const [lEvery, oEvery] = this.phase().map((s) => s * lv.every);
    // a few orbs at a time (Canary: one or two); the most only at the very end
    const lastBar = this.cast.rule === "types" ? this.left() < 0.2 : this.ids.filter((m) => this.hp[m] > 0).length === 1;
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
      // (Super Bird'dela throws all six members' stolen colours)
      const colors = this.kind === "fantastic" ? SUPERS.map((m) => MEMBERS[m].color) : [this.v.color];
      for (let i = 0; i < fan; i++) {
        // (one orb comes a little to one side of you, not dead on)
        const a = a0 + (fan === 1 ? (Math.random() - 0.5) * 0.3 : (i - (fan - 1) / 2) * Math.min(ORB_SPREAD, 2 / (fan - 1)));
        const v = (ORB_SPEED[0] + Math.random() * (ORB_SPEED[1] - ORB_SPEED[0])) * lv.speed;
        this.orbs.push({ x: vx, y: vy + 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color: colors[Math.floor(Math.random() * colors.length)] });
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
    const m = this.member(member);
    const color = m.color;
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      this.sparks.push({ x, y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, color, life: 0.35 });
    }
    if (this.cast.rule === "types") return this.hitTyped(m);
    if (this.hp[member] <= 0) {
      if (!this.noEffectShown || this.time.now - this.noEffectShown > 1200) {
        this.noEffectShown = this.time.now;
        const left = this.ids.filter((k) => this.hp[k] > 0);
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
      this.banner(`${member}'s ${m.magic} bar is empty!`, { color: m.css, size: 22, y: 400 });
      if (this.ids.every((k) => this.hp[k] <= 0)) return this.victory();
      // straight on to the next member whose bar is still up (no hunting for the button mid-fight)
      const next = this.ids.find((k) => this.hp[k] > 0 && this.lives[k] > 0);
      if (member === this.active && next) this.time.delayedCall(250, () => this.switchTo(next));
    }
  }

  /** ENCORE / Fantastic Flock: one bar; type and tier set the damage. */
  hitTyped(m) {
    const mult = effectiveness(m.type, this.v.type);
    this.vhp = Math.max(0, this.vhp - m.power * mult);
    this.drawBars();
    this.villain.setTint(m.color);
    this.time.delayedCall(70, () => this.villain?.clearTint());
    if (mult !== 1 && (!this.effShown || this.time.now - this.effShown > 1400)) {
      this.effShown = this.time.now;
      this.banner(mult > 1 ? "Super effective!" : "Not very effective…", { color: mult > 1 ? "#ffe14a" : "#c8c0d8", size: 18, y: 400, ms: 500 });
    }
    if (this.vhp <= 0) this.victory();
  }

  /** The villain hit the member you're playing: only their hearts go down. */
  hurt() {
    if (this.time.now < this.invulnUntil || this.ended) return;
    this.invulnUntil = this.time.now + 1100;
    const c = this.v.color;
    this.cameras.main.flash(160, (c >> 16) & 255, (c >> 8) & 255, c & 255);
    const m = this.active; // (only the member you're shooting with gets hurt)
    this.lives[m] = Math.max(0, this.lives[m] - 1);
    const hit = this.add.text(this.px, this.py - 50, `-♥ ${this.member(m).name}`, { fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: this.member(m).css, stroke: "#000", strokeThickness: 4 }).setOrigin(0.5).setDepth(30);
    this.tweens.add({ targets: hit, y: hit.y - 40, alpha: 0, duration: 800, onComplete: () => hit.destroy() });
    this.heartsLeft = this.lives[m] + 1;
    this.loseHeart();
    this.paintButtons();
    if (this.lives[m] > 0) return;
    // out of hearts: they sit out for a while
    this.backAt[m] = this.time.now + this.cast.out;
    const next = this.ids.find((x) => this.lives[x] > 0 && this.hp[x] > 0) ?? this.ids.find((x) => this.lives[x] > 0);
    if (!next) {
      this.hero.setTint(c);
      return this.lost(this.kind === "debut" ? "Birdphia knocked out the whole group. She's on hiatus now… and so is everyone else."
        : this.kind === "fantastic" ? "Super Bird'dela knocked out the whole Fantastic Flock. BIRDSSEED is still trapped…"
        : `${this.v.name} knocked out your whole team. BIRDSSEED still needs you!`);
    }
    this.banner(`${this.member(m).name} is out for a bit! ${this.member(next).name}, you're up`, { color: this.member(next).css, size: 20, y: 400 });
    this.switchTo(next);
  }

  victory() {
    this.firing = null;
    this.orbs = []; this.strikes = [];
    this.tweens.add({ targets: this.villain, angle: 720, scale: 0.05, alpha: 0, duration: 1200, ease: "Cubic.easeIn" });
    this.tweens.add({ targets: this.aura, alpha: 0, duration: 800 });
    this.banner(this.kind === "debut" ? "Hiatus cancelled!" : this.kind === "fantastic" ? "She's down!" : "BIRDSSEED is safe!", { color: "#ffe14a", y: 420, ms: 1400 });
    this.won();
  }

  /**
   * A win. DEBUT!: the next DEBUT skin (a member you don't have, Super Birdphia last).
   * ENCORE!: the story goes on if Bird'dela was on the team, else a cheer. Fantastic Flock: the ending.
   */
  won() {
    if (this.ended) return;
    this.ended = true;
    if (this.kind === "fantastic") {
      this.time.delayedCall(1500, () => this.scene.start("DebutTaleScene", { tale: "freed" }));
      return;
    }
    if (this.kind === "encore") {
      saveRecord({ encoreWins: (record().encoreWins ?? 0) + 1 });
      if (hasBirddela(this.encoreTeam ?? [])) { this.time.delayedCall(1500, () => this.scene.start("DebutTaleScene", { tale: "betrayal" })); return; }
      this.time.delayedCall(1400, () => {
        chime();
        this.dialog = showDialog(this, {
          title: "BIRDSSEED is safe!",
          message: `${this.v.name} is beaten, and all six members of BIRDSSEED are cheering for your team!`,
          primary: { label: "↻ Play again", onPress: () => this.scene.start("DebutScene", { secretGame: "encore" }) },
          secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
          depth: 9000,
        });
      });
      return;
    }
    recordDebut(true); // (Birdriella's count of losses in a row starts again)
    const owned = getWallet().birds;
    const pick = nextDebutSecret(owned) ?? debutSecretId("Birdphia");
    let line = pick === debutSecretId("Birdphia") ? "Fine. FINE. Birdphia stays… and brings her magic." : "BIRDSSEED stays together!";
    if (!encoreOpen(owned) && encoreOpen([...owned, pick])) line += "<br><br>All six Super members are yours! A new mini-game is open: <b>BIRDSSEED, ENCORE!</b> (✨ Mini-games)";
    this.time.delayedCall(1300, () => secretWon(this, this.secretGame, line, () => this.scene.start("GrandBirdanoScene"), pick));
  }

  /** A loss. DEBUT!: Birdphia gets her hiatus (the "hiatus" secret), then try again; the 5th loss in a row: Birdriella's pop-up and Hiatus Station. */
  lost(message) {
    if (this.ended) return;
    this.ended = true;
    this.time.delayedCall(900, () => {
      if (this.kind === "debut") {
        unlockSecret("secret:bs-hiatus");
        if (recordDebut(false) && startBirdriella(this)) return;
      }
      this.dialog = secretLost(this, this.secretGame, message);
    });
  }

  draw() {
    const g = this.fx;
    g.clear();
    const vc = this.v.color, vl = lighter(vc);
    // lightning: a blinking warning stripe, then the strike
    for (const s of this.strikes) {
      if (s.t < s.warn) {
        const blink = Math.floor(s.t * 10) % 2 ? 0.28 : 0.14;
        g.fillStyle(vc, blink); g.fillRect(s.x - 40, this.villain.y + 50, 80, H - this.villain.y - 50);
        g.lineStyle(2, vl, 0.6); g.strokeRect(s.x - 40, this.villain.y + 50, 80, H - this.villain.y - 50);
      } else {
        const pts = [];
        let y = this.villain.y + 40;
        let k = 0;
        while (y < H) { pts.push([s.x + Math.sin(s.seed + k * 2.7) * 26, y]); y += 44; k += 1; }
        for (const [w, c, a] of [[16, vc, 0.5], [8, vl, 0.9], [3, 0xffffff, 1]]) {
          g.lineStyle(w, c, a);
          g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const [px, py] of pts) g.lineTo(px, py); g.strokePath();
        }
      }
    }
    // the orbs
    for (const o of this.orbs) {
      g.fillStyle(o.color ?? vc, 0.35); g.fillCircle(o.x, o.y, 15);
      g.fillStyle(lighter(o.color ?? vc, 0.7), 1); g.fillCircle(o.x, o.y, 8);
    }
    // the members' magic
    for (const b of this.bolts) {
      const c = this.member(b.member).color;
      g.fillStyle(c, 0.3); g.fillCircle(b.x, b.y + 14, 7);
      g.fillStyle(c, 0.6); g.fillCircle(b.x, b.y + 6, 9);
      g.fillStyle(0xffffff, 1); g.fillCircle(b.x, b.y, 5);
    }
    for (const s of this.sparks) { g.fillStyle(s.color, s.life / 0.35); g.fillCircle(s.x, s.y, 3); }
  }
}
