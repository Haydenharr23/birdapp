// A Tear Through Timelines: the story between the mini-games (TIMELINES/Story.js).
// A scene drawn for the tale's place, the speakers' portraits, and a dialogue
// box at the bottom: tap to go on. Some lines make something happen on screen
// (their `do`: a rift tears open, the window shatters…).

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { FONT, POPUP_ARM_MS, addButton, addHomeButton, confirmLeave } from "../src/game/ui/Common.js";
import { boom, chime, rustle, tick, trill, whoosh, zap } from "../src/game/ui/Sfx.js";
import { actionMusic, duckMusic } from "../src/game/ui/Music.js";
import { titleHeatherKey } from "../src/game/ui/HomeBirds.js";
import { TALES } from "./Story.js";
import { CHARACTERS, GUARDIAN, START_WORLD, WORLDS, allyById, friendOf } from "./PackData.js";
import { advance, goTo, prologueDone, recapDone, recapSeen } from "./Rift.js";
import { charKey, emojiDisc, emojiTex, hasPicture, outfitKey, riftKey } from "./RiftArt.js";

// the ghost: her own picture once it's added (Ye Ghostly Witch); until then her living one, tinted pale blue
const GHOST_TINT = () => (hasPicture("Ye Ghostly Witch") ? 0xffffff : 0xbfe8ff);
const GHOST_DIM = () => (hasPicture("Ye Ghostly Witch") ? 0x8a8098 : 0x6a8098);
import { FINALE_WORLD, STORY_FONT, drawWorld, fit } from "./RiftBase.js";
import { areaWorld } from "./Scenery.js";

const STAGE_Y = 470; // where the portraits stand

// The story-so-far's pictures: the Castle pack's own (ONCEUPONASEED/art/skins), by name.
const CASTLE_PICS = import.meta.env ? import.meta.glob("/ONCEUPONASEED/art/skins/**/*.png", { eager: true, query: "?url", import: "default" }) : {};
const castlePic = (name) => Object.entries(CASTLE_PICS).find(([path]) => path.endsWith(`/${name}.png`))?.[1] ?? null;
const BOX = { x: 14, y: 590, w: W - 28, h: 236 };
const SPOT = {
  heather: { x: 96 }, witch: { x: 296 }, bouncer: { x: 296 }, entity: { x: W / 2 },
  // Heather's friends from Once Upon a Seed... (front row, then back row)
  canariana: { x: 300, size: 124 },
  friend: { x: 196, y: STAGE_Y + 26, size: 112 }, // (the timeline's friend, between Heather and the witch)
  // the back row: the Blacksmith, the Baker and the Haunted Knight, side by side above everyone's heads
  blacksmith: { x: 160, y: STAGE_Y - 124, size: 94 }, baker: { x: 250, y: STAGE_Y - 124, size: 94 }, knight: { x: 340, y: STAGE_Y - 124, size: 94 },
};
// The finale's allies: each steps out between Heather and the witch's cloak to speak, then joins
// the crowd along the top, in rows where nobody overlaps anybody.
const ALLY_SPOT = { x: 236, size: 116 };
const CROWD = { cols: 8, cell: 46, size: 42, top: 108 };
const CLOAK_X = W - 48;
const NAME = { heather: "Heather", witch: "Ye Locked Away Witch", entity: "The Entity", bouncer: "Bouncer", narrator: "", canariana: "Princess Canariana", blacksmith: "The Blacksmith", baker: "The Baker", knight: "The Haunted Knight" };
const NAME_COLOR = { heather: "#ffd27a", witch: "#9be8ff", entity: "#c88aff", bouncer: "#9cff7a", canariana: "#ffe680", blacksmith: "#ffb38a", baker: "#f4d8a8", knight: "#c8d8ff" };
/** The friends' pictures: the Castle pack's own. */
const FRIEND_ART = { canariana: "Princess Canariana", blacksmith: "Ye Old Blacksmith", baker: "Ye Old Baker", knight: "Ye Old Haunted Knight" };

/** A friend's or ally's picture: their secret bird's (loaded with every pet picture), else a placeholder disc. */
const allyKey = (scene, a) => (scene.textures.exists(`pet-${a.id}`) ? `pet-${a.id}` : emojiDisc(scene, a.look[0], a.look[1]));

/** The world a tale belongs to (1–10), or 11 for the finale and the castle. */
function worldOfTale(id) {
  const m = /^w(\d+)-/.exec(id);
  return m ? Number(m[1]) : 11;
}

export default class RiftTaleScene extends Phaser.Scene {
  constructor() { super("RiftTaleScene"); }

  init(data) {
    this.taleId = data?.tale ?? "prologue";
    this.tale = TALES[this.taleId] ?? TALES.prologue;
    this.run = data?.run ?? null;
    this.worldN = worldOfTale(this.taleId);
    Object.assign(this, { ghost: false, circle: null, keepAction: false, allies: [], at: -1, busy: false, done: false, leaving: false, dialog: null, portraits: {}, layer: null, armedAt: 0, onNext: null, riftImg: null });
  }

  create() {
    this.cameras.main.setBackgroundColor("#000000");
    this.events.once("shutdown", () => { this.tweens.killAll(); this.time.removeAllEvents(); if (!this.keepAction) actionMusic(false); duckMusic(false); });
    this.friend = this.worldN >= 1 && this.worldN <= 10 ? friendOf(this.worldN) : null;
    this.events.on("tl-art", () => this.refreshArt());
    this.ownKey = titleHeatherKey(this);
    this.heatherKey = this.startOutfit();
    this.drawPlace(this.tale.place);
    if (this.friend && this.taleId !== `w${this.worldN}-0`) this.portrait("friend");
    // the dialogue box
    const g = this.add.graphics().setDepth(500);
    g.fillStyle(0x0c0818, 0.94).fillRoundedRect(BOX.x, BOX.y, BOX.w, BOX.h, 18);
    g.lineStyle(3, 0x9a6aff, 0.9).strokeRoundedRect(BOX.x, BOX.y, BOX.w, BOX.h, 18);
    this.box = g;
    this.nameText = this.add.text(BOX.x + 20, BOX.y + 16, "", { fontFamily: STORY_FONT, fontSize: "19px", color: "#ffd27a" }).setDepth(501);
    this.lineText = this.add.text(BOX.x + 20, BOX.y + 48, "", { fontFamily: FONT, fontSize: "17px", color: "#f4eeff", wordWrap: { width: BOX.w - 40 }, lineSpacing: 4 }).setDepth(501);
    this.more = this.add.text(BOX.x + BOX.w - 20, BOX.y + BOX.h - 14, "tap ▸", { fontFamily: FONT, fontSize: "13px", color: "#b8a8d8" }).setOrigin(1, 1).setDepth(501);
    this.tweens.add({ targets: this.more, alpha: 0.35, duration: 600, yoyo: true, repeat: -1 });
    // (the prologue opens on the black "…or was she?": its title waits until that lifts)
    if (this.tale.title && this.tale.lines[0]?.do !== "orwas") this.showTitle(this.tale.title);
    // leave (and skip)
    addHomeButton(this, () => this.askLeave(), "‹ Castle").setDepth(900);
    // (the story so far can't be skipped until it's been read once)
    this.noSkip = this.taleId === "recap" && !recapSeen();
    if (!this.noSkip) this.add.text(W - 14, 14, "Skip ⏭", { fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: "#f4eeff", backgroundColor: "#3a3226", padding: { x: 12, y: 9 } })
      .setOrigin(1, 0).setDepth(900).setInteractive({ useHandCursor: true }).onTap(() => this.skip());
    this.input.on("pointerdown", (p) => { if (p.y > 70 && !this.dialog) this.next(); });
    this.armedAt = this.time.now + 350;
    if (this.taleId === "recap" || this.tale.lines.some((l) => FRIEND_ART[l.who] || l.do === "featherhold")) this.loadPics();
    this.time.delayedCall(this.tale.title ? 900 : 200, () => this.next(true));
  }

  // ---------- the story so far's pictures ----------

  loadPics() {
    let queued = false;
    const names = [...this.tale.lines.map((l) => l.pic), ...this.tale.lines.map((l) => FRIEND_ART[l.who])].filter(Boolean);
    if (this.tale.lines.some((l) => l.do === "featherhold")) names.push(...Object.values(FRIEND_ART));
    for (const name of new Set(names)) {
      const key = `recap-${name}`, url = castlePic(name);
      if (url && !this.textures.exists(key)) { this.load.image(key, url); queued = true; }
    }
    this.load.on("filecomplete", (key) => { if (this.picName && key === `recap-${this.picName}`) this.showPic(this.picName); this.refreshArt(); });
    if (queued) this.load.start();
  }

  showPic(name) {
    this.picName = name;
    const key = `recap-${name}`;
    if (this.pic?.active && this.pic.texture.key === key) return;
    if (this.pic?.active) { const old = this.pic; this.tweens.add({ targets: old, alpha: 0, duration: 250, onComplete: () => old.destroy() }); }
    this.pic = null;
    if (!this.textures.exists(key)) return; // (it shows when it loads)
    const img = fit(this.add.image(W / 2, 360, key), 300).setDepth(50).setAlpha(0);
    const s = img.scale;
    img.setScale(s * 0.9);
    this.tweens.add({ targets: img, alpha: 1, scale: s, duration: 380, ease: "Back.easeOut" });
    this.pic = img;
  }

  showTitle(text) {
    const t = this.add.text(W / 2, 150, text, { fontFamily: STORY_FONT, fontSize: "26px", color: "#ffe680", stroke: "#000", strokeThickness: 6, align: "center", wordWrap: { width: W - 40 } }).setOrigin(0.5).setDepth(800).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, y: 140, duration: 700 });
    this.tweens.add({ targets: t, alpha: 0, delay: 2600, duration: 700, onComplete: () => t.destroy() });
  }

  // ---------- places ----------

  drawPlace(place) {
    this.layer?.destroy(true);
    this.layer = this.add.container(0, 0).setDepth(0);
    const L = this.layer;
    const add = (o) => { L.add(o); return o; };
    this.place = place;
    if (place === "void") {
      const g = add(this.add.graphics());
      g.fillGradientStyle(0x05020c, 0x05020c, 0x1a0a2a, 0x1a0a2a, 1).fillRect(0, 0, W, H);
      for (let k = 0; k < 120; k++) g.fillStyle(0xffffff, Math.random() * 0.8 + 0.1).fillCircle(Math.random() * W, Math.random() * H, Math.random() * 1.8 + 0.2);
      // fractured stars: a few jagged cracks across the sky
      g.lineStyle(2, 0x9a6aff, 0.5);
      for (let k = 0; k < 5; k++) { let x = Math.random() * W, y = Math.random() * 500; for (let j = 0; j < 5; j++) { const nx = x + (Math.random() - 0.5) * 80, ny = y + Math.random() * 50; g.lineBetween(x, y, nx, ny); x = nx; y = ny; } }
    } else if (place === "cage") {
      const g = add(this.add.graphics());
      g.fillGradientStyle(0xf8e8c8, 0xf8e8c8, 0xe0c898, 0xe0c898, 1).fillRect(0, 0, W, H);
      g.fillStyle(0x8a5a2a, 1).fillRect(0, 540, W, H - 540);
      // the old wooden birdcage
      g.lineStyle(7, 0x6a4020, 1);
      for (let k = 0; k <= 8; k++) g.lineBetween(40 + k * 39, 230, 40 + k * 39, 560);
      g.lineBetween(30, 230, W - 30, 230).lineBetween(30, 560, W - 30, 560);
      g.strokeEllipse(W / 2, 230, W - 60, 120);
      add(fit(this.add.image(330, 110, emojiTex(this, "🪟", 96)), 70).setAlpha(0.8));
    } else if (place === "featherhold") {
      // Featherhold's castle: the great hall, dressed for a victory feast
      const g = add(this.add.graphics());
      g.fillGradientStyle(0x8a6a4a, 0x8a6a4a, 0x5a4232, 0x5a4232, 1).fillRect(0, 0, W, H);
      for (let y = 0; y < 520; y += 34) for (let x = (y / 34) % 2 ? -30 : 0; x < W; x += 60) g.lineStyle(1.5, 0x4a3424, 0.5).strokeRect(x, y, 60, 34); // stone blocks
      // tall windows of morning light
      for (const x of [70, W - 70]) {
        g.fillStyle(0xfff2c8, 0.9).fillRoundedRect(x - 26, 70, 52, 150, { tl: 26, tr: 26, bl: 2, br: 2 });
        g.lineStyle(4, 0x3a2818, 1).strokeRoundedRect(x - 26, 70, 52, 150, { tl: 26, tr: 26, bl: 2, br: 2 }).lineBetween(x, 70, x, 220).lineBetween(x - 26, 150, x + 26, 150);
      }
      // royal banners
      for (const [x, c] of [[W / 2 - 60, 0xf2d16b], [W / 2 + 60, 0xc84a4a]]) {
        g.fillStyle(c, 1).fillRect(x - 22, 40, 44, 150).fillTriangle(x - 22, 190, x + 22, 190, x, 214);
        g.fillStyle(0xffffff, 0.5).fillCircle(x, 100, 10);
      }
      // the floor, and the feast table
      g.fillStyle(0x6a4a30, 1).fillRect(0, 520, W, H - 520);
      g.fillStyle(0x8a5a2a, 1).fillRect(20, 540, W - 40, 26);
      g.fillStyle(0xfff6e0, 1).fillRect(20, 532, W - 40, 12);
      for (let k = 0; k < 7; k++) g.fillStyle([0xf4c06a, 0xd86a3a, 0xf2d16b][k % 3], 1).fillCircle(46 + k * 50, 528, 9);
      for (let k = 0; k < 3; k++) g.fillStyle(0xffb04a, 0.85).fillCircle(95 + k * 100, 236, 4); // candles
    } else if (place === "storybook") {
      // an old storybook page: parchment, a gold border and the castle far off
      const g = add(this.add.graphics());
      g.fillGradientStyle(0xf8ecd0, 0xf8ecd0, 0xe8d0a0, 0xe8d0a0, 1).fillRect(0, 0, W, H);
      g.lineStyle(4, 0xb8902a, 1).strokeRoundedRect(14, 120, W - 28, 450, 14);
      g.lineStyle(1.5, 0xb8902a, 0.7).strokeRoundedRect(22, 128, W - 44, 434, 10);
      g.fillStyle(0xc8a878, 0.35);
      g.fillRect(40, 470, 60, 90).fillRect(52, 430, 36, 40).fillTriangle(48, 430, 92, 430, 70, 395);
      g.fillRect(W - 100, 480, 60, 80).fillRect(W - 88, 445, 36, 35).fillTriangle(W - 92, 445, W - 48, 445, W - 70, 410);
      for (let k = 0; k < 40; k++) g.fillStyle(0xb8902a, Math.random() * 0.25).fillCircle(Math.random() * W, Math.random() * H, Math.random() * 2 + 0.5);
    } else if (place === "hall" || place === "finale") {
      this.drawHall(add, place === "finale");
    } else {
      const inside = place === "pyramid" ? "tomb" : areaWorld(place) ? place : null; // (a place inside a timeline: Areas.js)
      const n = place === "void-world" ? 10 : place === "space" ? 0 : inside ? areaWorld(inside) : (WORLDS.find((w) => w.slug === place)?.n ?? this.worldN);
      L.add(drawWorld(this, n, { groundY: 520, props: true, inside }));
      // (drawWorld's props sit on their own: gather them into the layer)
      this.children.list.filter((o) => o.depth === 0 && o !== L && !L.exists(o) && o.type === "Image").forEach((o) => L.add(o));
    }
    // the portraits on stage stay
    for (const who of Object.keys(this.portraits)) this.children.bringToTop(this.portraits[who]);
  }

  /** The castle hall: dark stone, ten pedestals with rifts, the great window of galaxies. */
  drawHall(add, broken) {
    const g = add(this.add.graphics());
    g.fillGradientStyle(0x0c0818, 0x0c0818, 0x1e1630, 0x1e1630, 1).fillRect(0, 0, W, H);
    // the great window
    g.fillStyle(0x05030c, 1).fillRoundedRect(W / 2 - 110, 80, 220, 300, { tl: 110, tr: 110, bl: 6, br: 6 });
    if (!broken) {
      for (let k = 0; k < 70; k++) g.fillStyle([0xffffff, 0x9be8ff, 0xd8b8ff][k % 3], Math.random() * 0.8 + 0.2).fillCircle(W / 2 - 100 + Math.random() * 200, 100 + Math.random() * 270, Math.random() * 1.8 + 0.3);
      g.fillStyle(0x9a6aff, 0.25).fillEllipse(W / 2 + 20, 230, 140, 50);
      g.fillStyle(0xff7af0, 0.18).fillEllipse(W / 2 - 30, 180, 90, 30);
    } else {
      g.fillStyle(0x2a0a3a, 1).fillRoundedRect(W / 2 - 110, 80, 220, 300, { tl: 110, tr: 110, bl: 6, br: 6 });
    }
    g.lineStyle(6, 0x3a3048, 1).strokeRoundedRect(W / 2 - 110, 80, 220, 300, { tl: 110, tr: 110, bl: 6, br: 6 });
    g.lineStyle(3, 0x3a3048, 1).lineBetween(W / 2, 80, W / 2, 380).lineBetween(W / 2 - 110, 230, W / 2 + 110, 230);
    // the floor and pedestals along the walls
    g.fillStyle(0x16121e, 1).fillRect(0, 520, W, H - 520);
    for (let k = 0; k < 10; k++) {
      const x = k < 5 ? 26 : W - 26, y = 120 + (k % 5) * 90;
      g.fillStyle(0x3a3248, 1).fillRect(x - 14, y + 10, 28, 40);
      const r = add(this.add.image(x, y - 6, riftKey(this)).setTint(WORLDS[k].rift === 0x14101e ? 0x4a3a6a : WORLDS[k].rift).setAlpha(0.55));
      fit(r, 34);
    }
    for (let k = 0; k < 6; k++) g.fillStyle(0xffb04a, 0.7).fillCircle(60 + k * 54, 506, 3); // candle glints
  }

  // ---------- portraits ----------

  /**
   * What Heather is wearing as a tale starts. Each timeline rewrites her into its outfit (its secret
   * skin): its first tale shows the change ("outfit"), the rest start in it. She wears the space suit
   * from the Rift Engine into the first timeline. (In the castle: her own look.)
   */
  startOutfit() {
    const n = this.worldN;
    if (n >= 1 && n <= 10) {
      if (this.taleId !== `w${n}-0`) return outfitKey(this, WORLDS[n - 1].skin, this.ownKey);
      return n === 1 ? outfitKey(this, START_WORLD.skin, this.ownKey) : this.ownKey;
    }
    if (/^s-[2-4]$/.test(this.taleId)) return outfitKey(this, START_WORLD.skin, this.ownKey);
    if (this.taleId === "f-3") return outfitKey(this, GUARDIAN, this.ownKey); // (the witch's last gift)
    return this.ownKey;
  }

  /** The outfit this tale changes her into: its timeline's, or the space suit at the Rift Engine. */
  outfitHere() { return this.worldN >= 1 && this.worldN <= 10 ? WORLDS[this.worldN - 1].skin : START_WORLD.skin; }

  keyFor(who) {
    if (who === "heather") return this.heatherKey;
    if (who === "avatar") return emojiTex(this, "The Shadow Avatar", 256); // (in the Void: the Shadow Avatar, never the Entity itself)
    if (who === "friend") return this.friend ? allyKey(this, this.friend) : emojiTex(this, "🐦", 96);
    if (who.startsWith("ally:")) { const a = allyById(who.slice(5)); return a ? allyKey(this, a) : emojiTex(this, "🐦", 96); }
    if (who === "witch" && this.ghost) return charKey(this, "ghost");
    if (FRIEND_ART[who]) { const k = `recap-${FRIEND_ART[who]}`; return this.textures.exists(k) ? k : emojiTex(this, "🐦", 96); }
    return charKey(this, who);
  }

  portrait(who) {
    if (this.portraits[who]) return this.portraits[who];
    const spot = SPOT[who] ?? SPOT.witch;
    const big = who === "entity" || who === "avatar";
    const size = big ? 250 : spot.size ?? 150;
    const img = this.add.image(spot.x, big ? 300 : spot.y ?? STAGE_Y, this.keyFor(who)).setDepth(big ? 40 : spot.y < STAGE_Y ? 45 : 50);
    fit(img, size);
    img.size = size;
    img.setAlpha(0);
    this.tweens.add({ targets: img, alpha: this.astral(who) ? 0.85 : 1, duration: 300 });
    if (this.astral(who)) this.tweens.add({ targets: img, y: img.y - 8, duration: 1300, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    if (who === "witch") img.setFlipX(true);
    this.portraits[who] = img;
    return img;
  }

  /** In the timelines the witch is only an astral projection. */
  astral(who) { return who === "witch" && !["hall", "finale", "void"].includes(this.place); }

  /**
   * The witch's reinforcements step out of the portals: each one comes forward to speak,
   * then joins the crowd along the top while the next steps up.
   */
  allyPortrait(a) {
    const key = `ally:${a.id}`;
    if (this.portraits[key]) return this.portraits[key];
    // the last one to speak steps back into the crowd
    const prev = this.allies.at(-1);
    if (prev?.active) {
      const k = this.allies.length - 1, row = Math.floor(k / CROWD.cols), col = k % CROWD.cols;
      this.tweens.add({ targets: prev, x: W / 2 + (col - (CROWD.cols - 1) / 2) * CROWD.cell, y: CROWD.top + row * CROWD.cell, scale: CROWD.size / Math.max(prev.width, prev.height), duration: 400, ease: "Quad.easeOut" });
      prev.setDepth(44);
    }
    const r = this.add.image(ALLY_SPOT.x, STAGE_Y - 30, riftKey(this)).setTint(Phaser.Display.Color.HexStringToColor(a.look[1]).color).setDepth(46).setScale(0.01);
    this.tweens.add({ targets: r, scale: (ALLY_SPOT.size + 20) / r.width, duration: 260, ease: "Back.easeOut" });
    this.tweens.add({ targets: r, scale: 0, delay: 900, duration: 300, onComplete: () => r.destroy() });
    const img = this.add.image(ALLY_SPOT.x, STAGE_Y - 30, allyKey(this, a)).setDepth(50);
    const s = ALLY_SPOT.size / Math.max(img.width, img.height);
    img.size = ALLY_SPOT.size;
    img.setScale(0.01);
    this.tweens.add({ targets: img, scale: s, y: STAGE_Y, duration: 380, delay: 120, ease: "Back.easeOut" });
    zap();
    this.portraits[key] = img;
    this.allies.push(img);
    return img;
  }

  update(time, delta) {
    // the roaring circle of friends around Heather
    const c = this.circle;
    if (!c) return;
    c.speed = Math.min(c.max, c.speed + (delta / 1000) * 1.2);
    c.angle += (delta / 1000) * c.speed;
    const n = c.imgs.length;
    c.imgs.forEach((img, k) => {
      if (!img.active) return;
      const a = c.angle + (k / n) * Math.PI * 2, depth = Math.sin(a); // (front of the circle: bigger, in front of Heather)
      img.setPosition(W / 2 + Math.cos(a) * 160, c.y + depth * 70).setScale(img.base * (0.75 + 0.35 * (depth + 1) / 2)).setDepth(depth > 0 ? 60 : 40);
    });
    c.ring.clear();
    for (let k = 0; k < 3; k++) c.ring.lineStyle(4 - k, 0xffe680, 0.25 + 0.15 * k).strokeEllipse(W / 2, c.y, 340 - k * 24 + Math.sin(time / 90 + k) * 8, 150 - k * 10);
  }

  refreshArt() {
    for (const [who, img] of Object.entries(this.portraits)) if (who !== "heather" && img.active) { img.setTexture(this.keyFor(who)); fit(img, img.size); }
  }

  speak(who) {
    if (this.circle) return; // (in the roaring circle, everyone's lit up)
    for (const [k, img] of Object.entries(this.portraits)) {
      if (!img.active) continue;
      const on = k === who;
      img.setTint(k === "witch" && this.ghost ? (on || !who ? GHOST_TINT() : GHOST_DIM()) : on || !who ? 0xffffff : 0x8a8098);
      if (on) this.tweens.add({ targets: img, scaleX: img.scaleX * 1.05, scaleY: img.scaleY * 1.05, duration: 110, yoyo: true });
    }
  }

  // ---------- lines ----------

  next(first = false) {
    if (this.busy || this.done) return;
    if (!first && this.time.now < this.armedAt) return;
    this.armedAt = this.time.now + 260;
    // (the last effect's clean-up: e.g. the black "…or was she?" lifts)
    if (this.onNext) { const fn = this.onNext; this.onNext = null; fn(); }
    this.at += 1;
    const line = this.tale.lines[this.at];
    if (!line) return this.finish();
    if (!first) tick();
    const ally = line.who === "ally" ? allyById(line.ally) : null;
    const who = ally ? `ally:${ally.id}` : line.who;
    if (ally) this.allyPortrait(ally);
    else if (who && who !== "narrator") this.portrait(who);
    this.speak(who);
    const isAction = !who;
    const pal = ally ?? (who === "friend" ? this.friend : null);
    this.nameText.setText(pal ? pal.name : who === "witch" && this.ghost ? "Ye Ghostly Witch" : who ? NAME[who] ?? "" : "").setColor(pal ? pal.look[1] : NAME_COLOR[who] ?? "#ffd27a");
    this.lineText.setText(line.text)
      .setFontStyle(isAction ? "italic" : who === "narrator" ? "bold" : "normal")
      .setColor(isAction ? "#c8b8e8" : who === "narrator" ? "#ffe6a8" : "#f4eeff")
      .setY(BOX.y + (who ? 48 : 24));
    if (line.pic) this.showPic(line.pic);
    if (line.do) this.effect(line.do, line);
  }

  /** Something happens on screen. Busy effects hold the next tap until they're done. */
  effect(what, line) {
    const hold = (ms) => { this.busy = true; this.time.delayedCall(ms, () => { this.busy = false; }); };
    const look = this.worldN <= 10 ? WORLDS[this.worldN - 1] : FINALE_WORLD;
    const heather = () => this.portrait("heather");
    switch (what) {
      case "black":
      case "orwas": {
        // straight on from the Castle pack's last page: the black screen, "…or was she?"
        const black = this.add.rectangle(W / 2, H / 2, W, H, 0x000000).setDepth(600);
        const t = this.add.text(W / 2, H / 2 - 40, what === "orwas" ? "…or was she?" : "", { fontFamily: STORY_FONT, fontSize: "34px", color: "#f4e4c1" }).setOrigin(0.5).setDepth(601).setAlpha(0);
        this.tweens.add({ targets: t, alpha: 1, duration: 1400 });
        this.nameText.setText(""); this.lineText.setText("");
        duckMusic(true);
        hold(1600);
        this.onNext = () => { duckMusic(false); this.tweens.add({ targets: [black, t], alpha: 0, duration: 900, onComplete: () => { black.destroy(); t.destroy(); } }); if (this.tale.title) this.showTitle(this.tale.title); };
        break;
      }
      case "dragged": {
        this.drawCastleFar();
        const w = this.add.image(W / 2 - 120, 160, charKey(this, "witch")).setDepth(60).setAlpha(0.9);
        fit(w, 70);
        this.tweens.add({ targets: w, x: W / 2, y: 380, scale: w.scale * 0.15, angle: 540, duration: 2200, ease: "Cubic.easeIn", onComplete: () => w.destroy() });
        whoosh(); hold(1800);
        break;
      }
      case "fade":
      case "pull": {
        hold(1400);
        if (what === "pull") {
          const h = heather();
          zap(); whoosh();
          this.tweens.add({ targets: h, x: W / 2, y: 330, angle: 720, scale: h.scale * 0.1, duration: 800, ease: "Cubic.easeIn" });
        }
        this.cameras.main.fadeOut(what === "pull" ? 700 : 500, 0, 0, 0);
        this.time.delayedCall(what === "pull" ? 800 : 600, () => {
          this.riftImg?.destroy(); this.riftImg = null;
          // (Heather's friends stay behind)
          if (what === "pull") for (const who of Object.keys(FRIEND_ART)) { this.portraits[who]?.destroy(); delete this.portraits[who]; }
          this.drawPlace(line.to ?? "hall");
          if (what === "pull") { const h = heather(); this.tweens.killTweensOf(h); h.setAngle(0); fit(h, 150); h.setPosition(SPOT.heather.x, STAGE_Y - 200); this.tweens.add({ targets: h, y: STAGE_Y, duration: 380, ease: "Bounce.easeOut" }); this.time.delayedCall(380, () => boom()); }
          this.cameras.main.fadeIn(500, 0, 0, 0);
        });
        break;
      }
      case "rift":
      case "arrive":
      case "home":
      case "featherhold":
      case "pedestal": {
        // (going home through the rift that's already open: she flies into it)
        if (what === "home" && this.riftImg?.active) {
          const h = heather(), r = this.riftImg;
          this.time.delayedCall(500, () => { whoosh(); this.tweens.add({ targets: h, x: r.x, y: r.y, scale: 0.01, angle: 360, duration: 800, ease: "Cubic.easeIn" }); });
          hold(1500);
          break;
        }
        // (in Featherhold's great hall the rift opens above the feast, behind Heather's friends)
        const inHall = what === "rift" && this.place === "featherhold";
        const x = what === "pedestal" ? 26 : what === "arrive" ? 60 : what === "featherhold" || inHall ? W / 2 : 300;
        const y = what === "pedestal" ? 114 : inHall ? 250 : STAGE_Y - 40;
        const tint = what === "featherhold" ? 0xffd27a : what === "rift" ? 0xc89aff : look.rift === 0x14101e ? 0x6a5a9a : look.rift;
        const r = this.add.image(x, y, riftKey(this)).setTint(tint).setDepth(inHall ? 40 : 45).setScale(0.01);
        this.riftImg = r;
        const size = what === "pedestal" ? 60 : 220;
        this.tweens.add({ targets: r, scaleX: size / r.width, scaleY: size / r.width, duration: 600, ease: "Back.easeOut" });
        this.tweens.add({ targets: r, angle: 4, duration: 900, yoyo: true, repeat: -1, delay: 600 });
        zap();
        if (what === "featherhold") {
          const peek = this.add.container(x, y).setDepth(46);
          peek.add(fit(this.add.image(0, -30, emojiTex(this, "🏰", 96)), 64));
          // her friends, waiting on the other side (their pictures, once loaded)
          ["canariana", "blacksmith", "baker", "knight"].forEach((who, k) => {
            const key = `recap-${FRIEND_ART[who]}`;
            peek.add(fit(this.add.image(-48 + k * 32, 30, this.textures.exists(key) ? key : emojiTex(this, ["🐤", "🔨", "🥖", "👻"][k], 64)), 34));
          });
          peek.setAlpha(0); this.tweens.add({ targets: peek, alpha: 1, delay: 500, duration: 600 });
        }
        if (what === "arrive") {
          const h = heather(); h.setPosition(x, STAGE_Y).setScale(0.01);
          this.tweens.add({ targets: h, x: SPOT.heather.x, scale: 150 / Math.max(h.width, h.height), duration: 600, delay: 300, ease: "Back.easeOut" });
          this.time.delayedCall(1100, () => { this.tweens.add({ targets: r, scale: 0, duration: 400, onComplete: () => r.destroy() }); });
          this.portrait("witch");
        }
        if (what === "home") {
          const h = heather();
          this.time.delayedCall(800, () => { whoosh(); this.tweens.add({ targets: h, x, scale: 0.01, angle: 360, duration: 700, ease: "Cubic.easeIn" }); });
        }
        hold(what === "home" ? 1600 : 800);
        break;
      }
      case "witch":
        this.portrait("witch"); break;
      case "friend": {
        // the timeline's friend pops in
        const f = this.portrait("friend");
        this.tweens.killTweensOf(f);
        const s = f.size / Math.max(f.width, f.height);
        f.setAlpha(1).setScale(0.01);
        this.tweens.add({ targets: f, scale: s, duration: 450, ease: "Back.easeOut" });
        chime();
        hold(500);
        break;
      }
      case "call": {
        // the witch's last spell: golden light bursts out of her, through the window and across the multiverse
        const w = this.portraits.witch, x = w?.x ?? SPOT.witch.x, y = w?.y ?? STAGE_Y;
        const g = this.add.graphics().setDepth(55);
        for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; g.lineStyle(6, 0xffe680, 0.8).lineBetween(x, y, x + Math.cos(a) * 600, y + Math.sin(a) * 600); }
        g.setAlpha(0);
        this.tweens.add({ targets: g, alpha: 1, duration: 300, yoyo: true, hold: 700, onComplete: () => g.destroy() });
        this.cameras.main.flash(500, 255, 230, 140);
        this.cameras.main.shake(600, 0.01);
        trill();
        hold(1500);
        break;
      }
      case "portals": {
        // portals in every timeline's color tear open all around her
        const tints = WORLDS.map((w) => (w.rift === 0x14101e ? 0x6a5a9a : w.rift)).concat(0xff7ad8, 0xffe680);
        this.portalImgs ??= [];
        this.portalWave = (this.portalWave ?? 0) + 1; // (1: the friends; 2: the Super BIRDSSEED members, pink; 3: the Fantastic Flock, blue)
        const n = this.portalWave === 1 ? 10 : 4;
        const waveTint = this.portalWave === 2 ? 0xff7ad8 : 0x4a8aff;
        for (let k = 0; k < n; k++) {
          const a = Math.random() * Math.PI * 2, x = W / 2 + Math.cos(a) * (110 + Math.random() * 60), y = 330 + Math.sin(a) * (140 + Math.random() * 40);
          const r = this.add.image(x, y, riftKey(this)).setTint(this.portalWave > 1 ? waveTint : tints[k % tints.length]).setDepth(35).setScale(0.01);
          this.tweens.add({ targets: r, scale: (54 + Math.random() * 26) / r.width, duration: 400, delay: k * 120, ease: "Back.easeOut" });
          this.tweens.add({ targets: r, angle: 360, duration: 4000 + Math.random() * 3000, repeat: -1 });
          this.portalImgs.push(r);
        }
        this.time.delayedCall(0, () => zap()); this.time.delayedCall(400, () => zap());
        this.cameras.main.shake(300, 0.006);
        hold(n * 120 + 400);
        break;
      }
      case "circle": {
        // everyone forms a great roaring circle around Heather, faster and faster (and the action music kicks in)
        actionMusic(true);
        for (const r of this.portalImgs ?? []) this.tweens.add({ targets: r, alpha: 0, duration: 600, onComplete: () => r.destroy() });
        this.portalImgs = [];
        const e = this.portraits.entity;
        if (e) this.tweens.add({ targets: e, alpha: 0.35, duration: 600 });
        const h = heather();
        this.tweens.killTweensOf(h);
        this.tweens.add({ targets: h, x: W / 2, y: 330, scale: 140 / Math.max(h.width, h.height), duration: 900, ease: "Quad.easeInOut" });
        const glow = this.add.circle(W / 2, 330, 80, 0xffe680, 0.25).setDepth(49);
        this.tweens.add({ targets: glow, scale: 1.3, alpha: 0.1, duration: 500, yoyo: true, repeat: -1 });
        h.setDepth(50);
        const imgs = this.allies.filter((i) => i.active);
        for (const img of imgs) { this.tweens.killTweensOf(img); img.base = 66 / Math.max(img.width, img.height); img.setTint(0xffffff); }
        if (this.portraits.friend?.active) this.portraits.friend.setVisible(false);
        this.circle = { imgs, angle: 0, speed: 0.6, max: 5, y: 340, ring: this.add.graphics().setDepth(39) };
        this.cameras.main.shake(900, 0.008);
        boom();
        hold(1800);
        break;
      }
      case "flocksemble": {
        // she yells it, and the title of the last battle slams onto the screen
        if (this.circle) { this.circle.max = 9; this.circle.speed = 6; }
        this.cameras.main.flash(250, 255, 240, 180);
        this.cameras.main.shake(900, 0.02);
        boom(); this.time.delayedCall(160, () => boom());
        const t = this.add.text(W / 2, 150, "BIRDS,\nFLOCKSEMBLE!", { fontFamily: STORY_FONT, fontSize: "50px", fontStyle: "bold", color: "#ffe680", stroke: "#7a1a0a", strokeThickness: 10, align: "center" })
          .setOrigin(0.5).setDepth(900).setAlpha(0).setAngle(-6);
        const fitScale = Math.min(1, (W - 40) / t.width);
        t.setScale(fitScale * 3.2);
        this.tweens.add({ targets: t, scale: fitScale, alpha: 1, angle: -3, duration: 380, ease: "Back.easeOut" });
        this.tweens.add({ targets: t, scale: fitScale * 1.06, duration: 260, yoyo: true, repeat: -1, delay: 500, ease: "Sine.easeInOut" });
        hold(1600);
        break;
      }
      case "land": {
        // home: a golden rift above the feast, and Heather tumbles out of it
        const r = this.add.image(W / 2, 250, riftKey(this)).setTint(0xffd27a).setDepth(40).setScale(0.01);
        this.tweens.add({ targets: r, scale: 200 / r.width, duration: 500, ease: "Back.easeOut" });
        zap();
        const h = heather();
        this.tweens.killTweensOf(h);
        const s = 150 / Math.max(h.width, h.height);
        h.setPosition(W / 2, 250).setScale(0.01).setAlpha(1);
        this.tweens.add({ targets: h, x: SPOT.heather.x, y: STAGE_Y, scale: s, angle: 720, duration: 800, delay: 500, ease: "Quad.easeIn", onComplete: () => { h.setAngle(0); boom(); this.cameras.main.shake(160, 0.006); } });
        this.time.delayedCall(1500, () => this.tweens.add({ targets: r, scale: 0, duration: 400, onComplete: () => r.destroy() }));
        hold(1600);
        break;
      }
      case "night": {
        // the feast winds down: her friends go off to bed, the hall goes dark
        for (const who of Object.keys(FRIEND_ART)) {
          const img = this.portraits[who];
          if (img?.active) this.tweens.add({ targets: img, alpha: 0, duration: 900, onComplete: () => img.destroy() });
          delete this.portraits[who];
        }
        const dark = this.add.rectangle(W / 2, H / 2, W, H, 0x0a0c24, 0).setDepth(30);
        this.tweens.add({ targets: dark, fillAlpha: 0.62, duration: 1400 });
        const ember = this.add.circle(W / 2, STAGE_Y + 40, 60, 0xff8a3a, 0.12).setDepth(31);
        this.tweens.add({ targets: ember, alpha: 0.05, duration: 900, yoyo: true, repeat: -1 });
        hold(1400);
        break;
      }
      case "ghost": {
        // BOO! the witch's ghost swoops in close, then settles back, see-through
        this.ghost = true;
        const w = this.portrait("witch");
        this.tweens.killTweensOf(w);
        fit(w.setTexture(this.keyFor("witch")), w.size); // (Ye Ghostly Witch)
        const s = w.scale;
        w.setScale(s * 2.4).setPosition(W / 2, 330).setAlpha(0).setTint(GHOST_TINT());
        this.cameras.main.flash(160, 220, 240, 255);
        this.cameras.main.shake(320, 0.014);
        boom();
        this.tweens.add({ targets: w, alpha: 0.9, duration: 120 });
        this.tweens.add({ targets: w, scale: s, x: SPOT.witch.x, y: STAGE_Y - 20, alpha: 0.5, delay: 700, duration: 700, ease: "Back.easeOut",
          onComplete: () => this.tweens.add({ targets: w, y: STAGE_Y - 32, duration: 1400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }) });
        const h = this.portraits.heather;
        if (h) this.tweens.add({ targets: h, y: h.y - 40, duration: 140, yoyo: true, ease: "Quad.easeOut" }); // (she jumps out of her feathers)
        hold(1500);
        break;
      }
      case "illusion": {
        // visions of the end: worlds crumbling into static
        const vis = this.add.container(0, 0).setDepth(70);
        [0, 3, 7].forEach((k, i) => {
          const w = WORLDS[k];
          const x = 80 + i * 115, y = 250;
          const disc = this.add.circle(x, y, 46, w.sky[0]).setStrokeStyle(3, 0xffffff);
          vis.add(disc);
          vis.add(fit(this.add.image(x, y, emojiTex(this, w.artifact, 64)), 40));
          this.time.delayedCall(700 + i * 400, () => { if (disc.active) { disc.setFillStyle(0x000000); boom(); } });
        });
        const st = this.add.graphics().setDepth(71);
        vis.add(st);
        this.time.addEvent({ delay: 90, repeat: 40, callback: () => { if (!st.active) return; st.clear(); for (let k = 0; k < 80; k++) st.fillStyle(0xffffff, Math.random() * 0.5).fillRect(Math.random() * W, 180 + Math.random() * 140, 3, 2); } });
        this.onNext = () => this.tweens.add({ targets: vis, alpha: 0, duration: 500, onComplete: () => vis.destroy() });
        hold(1800);
        break;
      }
      case "artifact": {
        const h = heather();
        const a = fit(this.add.image(h.x + 40, STAGE_Y - 110, emojiTex(this, look.artifact ?? "✨", 128)), 84).setDepth(80).setScale(0.01);
        const glow = this.add.circle(a.x, a.y, 60, 0xffe680, 0.35).setDepth(79);
        this.tweens.add({ targets: a, scale: 84 / 128, duration: 500, ease: "Back.easeOut" });
        this.tweens.add({ targets: glow, scale: 1.3, alpha: 0.1, duration: 800, yoyo: true, repeat: -1 });
        trill(); hold(700);
        this.onNext = () => { a.destroy(); glow.destroy(); };
        break;
      }
      case "shake":
        boom(); this.cameras.main.shake(500, 0.014); hold(400); break;
      case "outfit": {
        // the timeline rewrites her: a swirl of light, and she's in its outfit
        const h = heather();
        hold(900);
        trill();
        const glow = this.add.circle(h.x, h.y, 10, 0xffffff, 0.9).setDepth(h.depth + 1);
        this.tweens.add({ targets: glow, radius: 95, alpha: 0, duration: 800, onComplete: () => glow.destroy() });
        for (let k = 0; k < 14; k++) {
          const s = this.add.circle(h.x, h.y, 3 + Math.random() * 3, 0xffe680).setDepth(h.depth + 2);
          const a = (k / 14) * Math.PI * 2;
          this.tweens.add({ targets: s, x: h.x + Math.cos(a) * 90, y: h.y + Math.sin(a) * 90, alpha: 0, duration: 700, onComplete: () => s.destroy() });
        }
        this.tweens.add({ targets: h, scaleX: 0.01, duration: 220, yoyo: true, onYoyo: () => {
          this.heatherKey = outfitKey(this, line.outfit ?? this.outfitHere(), this.ownKey);
          h.setTexture(this.heatherKey);
          const sc = h.size / Math.max(h.width, h.height);
          h.setScale(0.01, sc);
          this.tweens.add({ targets: h, scaleX: sc, duration: 220 });
        } });
        break;
      }
      case "fizzle": {
        // the witch's rift sputters, flickers and dies
        const r = this.riftImg;
        hold(1200);
        if (r) {
          this.tweens.killTweensOf(r);
          this.tweens.add({ targets: r, alpha: { from: 1, to: 0.2 }, duration: 90, yoyo: true, repeat: 4 });
          this.time.delayedCall(900, () => this.tweens.add({ targets: r, scale: 0, alpha: 0, angle: 90, duration: 300, onComplete: () => r.destroy() }));
          this.riftImg = null;
        }
        zap(); this.time.delayedCall(500, () => zap());
        this.cameras.main.shake(300, 0.006);
        break;
      }
      case "flash":
        chime(); this.cameras.main.flash(500, 255, 255, 255); hold(400); break;
      case "shatter": {
        boom(); this.cameras.main.shake(700, 0.02); this.cameras.main.flash(250, 200, 160, 255);
        for (let k = 0; k < 26; k++) {
          const s = this.add.triangle(W / 2 + (Math.random() - 0.5) * 200, 120 + Math.random() * 240, 0, 0, 14, 4, 6, 20, 0xbfd8ff, 0.9).setDepth(90);
          this.tweens.add({ targets: s, x: s.x + (Math.random() - 0.5) * 500, y: s.y + 300 + Math.random() * 400, angle: Math.random() * 720, alpha: 0, duration: 1200 + Math.random() * 600, onComplete: () => s.destroy() });
        }
        this.time.delayedCall(200, () => this.drawPlace("finale"));
        hold(1200);
        break;
      }
      case "entity": {
        const e = this.portrait(this.place?.startsWith("void-") ? "avatar" : "entity"); // (the Void's looming shape is the Shadow Avatar)
        this.tweens.add({ targets: e, scale: e.scale * 1.15, duration: 1400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        boom(); this.cameras.main.shake(400, 0.01); hold(700);
        break;
      }
      case "converge":
      case "rifts": {
        WORLDS.forEach((w, k) => {
          const r = this.add.image(30 + Math.random() * (W - 60), 120 + Math.random() * 380, riftKey(this)).setTint(w.rift === 0x14101e ? 0x6a5a9a : w.rift).setDepth(20).setScale(0.01).setAlpha(0.85);
          this.tweens.add({ targets: r, scale: (50 + Math.random() * 50) / r.width, duration: 500, delay: k * 120, ease: "Back.easeOut" });
          if (what === "converge") this.time.delayedCall(k * 120, () => zap());
        });
        this.cameras.main.shake(900, 0.008);
        hold(1400);
        break;
      }
      case "absorb": {
        const w = this.portrait("witch");
        WORLDS.forEach((world, k) => {
          const a = fit(this.add.image(Math.random() * W, 120 + Math.random() * 300, emojiTex(this, world.artifact, 64)), 36).setDepth(85);
          this.tweens.add({ targets: a, x: w.x, y: w.y, alpha: 0.2, duration: 900, delay: k * 110, ease: "Cubic.easeIn", onComplete: () => a.destroy() });
        });
        this.time.delayedCall(1300, () => { chime(); this.cameras.main.flash(300, 255, 240, 200); w.setTint(0xfff2c0); });
        hold(1500);
        break;
      }
      case "barrier": {
        const ring = this.add.circle(W / 2, 360, 20, 0xffe680, 0.2).setStrokeStyle(8, 0xfff2a8, 1).setDepth(88);
        this.tweens.add({ targets: ring, radius: 230, duration: 900, ease: "Cubic.easeOut" });
        this.tweens.add({ targets: ring, alpha: 0.5, duration: 400, yoyo: true, repeat: -1, delay: 900 });
        boom(); this.cameras.main.flash(400, 255, 250, 210);
        this.onNext = () => this.tweens.add({ targets: ring, alpha: 0, duration: 600, onComplete: () => ring.destroy() });
        hold(1000);
        break;
      }
      case "dawn": {
        this.drawPlace("hall");
        const sky = this.add.graphics().setDepth(5).setAlpha(0);
        sky.fillGradientStyle(0xffd27a, 0xffd27a, 0xff9ad8, 0xff9ad8, 1).fillRoundedRect(W / 2 - 104, 86, 208, 290, { tl: 104, tr: 104, bl: 4, br: 4 });
        for (let k = 0; k < 10; k++) sky.fillStyle(WORLDS[k].rift === 0x14101e ? 0xd8c8ff : WORLDS[k].rift, 0.9).fillCircle(W / 2 - 80 + (k % 5) * 40, 180 + Math.floor(k / 5) * 70, 12);
        this.tweens.add({ targets: sky, alpha: 1, duration: 2000 });
        for (const [who, img] of Object.entries(this.portraits)) if (who === "entity" || who === "avatar") img.destroy();
        delete this.portraits.entity;
        chime(); hold(1500);
        break;
      }
      case "cloak": {
        const w = this.portraits.witch;
        if (w) this.tweens.add({ targets: w, alpha: 0, duration: 1600, onComplete: () => { w.destroy(); delete this.portraits.witch; } });
        const cloak = fit(this.add.image(CLOAK_X, STAGE_Y + 30, emojiTex(this, "🧥", 96)), 76).setDepth(49).setAlpha(0);
        const feather = fit(this.add.image(CLOAK_X + 14, STAGE_Y + 10, emojiTex(this, "🪶", 96)), 40).setDepth(51).setAlpha(0);
        this.tweens.add({ targets: [cloak, feather], alpha: 1, duration: 1200, delay: 900 });
        this.tweens.add({ targets: feather, y: feather.y - 10, duration: 1100, yoyo: true, repeat: -1, delay: 2100, ease: "Sine.easeInOut" });
        this.add.circle(feather.x, feather.y, 22, 0xffe680, 0.3).setDepth(50);
        hold(2000);
        break;
      }
      case "theend": {
        this.done = true;
        this.nameText.setText(""); this.lineText.setText(""); this.more.setVisible(false);
        const black = this.add.rectangle(W / 2, H / 2, W, H, 0x000000).setDepth(950).setAlpha(0).setInteractive();
        this.tweens.add({ targets: black, alpha: 1, duration: 1200 });
        const t = this.add.text(W / 2, H / 2 - 40, "THE END", { fontFamily: STORY_FONT, fontSize: "56px", color: "#ffe680" }).setOrigin(0.5).setDepth(951).setAlpha(0);
        this.tweens.add({ targets: t, alpha: 1, duration: 1600, delay: 1200 });
        trill();
        this.time.delayedCall(3200, () => addButton(this, W / 2, 640, "✨ The End", () => this.finish(true), { primary: true, fontSize: 20, width: 220, armDelay: POPUP_ARM_MS }).setDepth(952));
        break;
      }
      default: break;
    }
  }

  /** The prologue's castle at the edge of existence. */
  drawCastleFar() {
    const g = this.add.graphics().setDepth(10);
    g.fillStyle(0x0a0614, 1);
    g.fillRect(W / 2 - 70, 330, 140, 190).fillRect(W / 2 - 100, 280, 40, 240).fillRect(W / 2 + 60, 280, 40, 240).fillRect(W / 2 - 20, 230, 40, 120);
    g.fillTriangle(W / 2 - 104, 282, W / 2 - 80, 220, W / 2 - 56, 282).fillTriangle(W / 2 + 56, 282, W / 2 + 80, 220, W / 2 + 104, 282).fillTriangle(W / 2 - 24, 232, W / 2, 160, W / 2 + 24, 232);
    g.fillStyle(0xffb04a, 0.8).fillRect(W / 2 - 6, 270, 12, 18).fillRect(W / 2 - 86, 320, 10, 14).fillRect(W / 2 + 76, 320, 10, 14);
    this.layer.add(g);
  }

  finish(fromEnd = false) {
    if (this.leaving) return;
    if (this.done && !fromEnd) return;
    this.leaving = true;
    rustle();
    if (this.taleId === "prologue") prologueDone();
    if (this.taleId === "recap") recapDone();
    if (this.taleId === "f-2" && fromEnd !== "quit") this.keepAction = true; // (the music roars on into BIRDS, FLOCKSEMBLE)
    this.cameras.main.fadeOut(350, 0, 0, 0);
    // (the story so far leads straight into the prologue)
    // (the story so far leads straight into the prologue, and the prologue into the Rift Engine)
    this.time.delayedCall(360, () => (this.taleId === "recap" ? this.scene.start("RiftTaleScene", { tale: "prologue", run: null })
      : this.taleId === "prologue" && !this.run ? goTo(this, { world: "start", step: 0 }) : advance(this, this.run)));
  }

  skip() {
    if (this.leaving || this.dialog || this.noSkip) return;
    // (the very end still shows its "THE END")
    const end = this.tale.lines.findIndex((l) => l.do === "theend");
    if (end >= 0) { if (this.at >= end) return; this.at = end - 1; this.busy = false; return this.next(true); }
    this.finish();
  }

  askLeave() {
    if (this.dialog || this.leaving) return;
    this.dialog = confirmLeave(this, this.run ? "Back to the castle hall? This part of the story will pick up from here." : "Leave the story? It starts again next time.",
      () => { this.dialog = null; },
      () => this.scene.start(this.run ? "RiftHallScene" : "HomeScene"));
    this.dialog.setDepth(2000);
  }
}
