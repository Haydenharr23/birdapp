// A Tear Through Timelines: the story between the mini-games (TIMELINES/Story.js).
// A scene drawn for the tale's place, the speakers' portraits, and a dialogue
// box at the bottom: tap to go on. Some lines make something happen on screen
// (their `do`: a rift tears open, the window shatters…).

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { FONT, POPUP_ARM_MS, addButton, addHomeButton, confirmLeave, showDialog } from "../src/game/ui/Common.js";
import { boom, chime, rustle, tick, trill, whoosh, zap } from "../src/game/ui/Sfx.js";
import { duckMusic } from "../src/game/ui/Music.js";
import { titleHeatherKey } from "../src/game/ui/HomeBirds.js";
import { TALES } from "./Story.js";
import { CHARACTERS, WORLDS } from "./PackData.js";
import { advance, prologueDone } from "./Rift.js";
import { charKey, emojiTex, riftKey } from "./RiftArt.js";
import { FINALE_WORLD, STORY_FONT, drawWorld, fit } from "./RiftBase.js";

const STAGE_Y = 470; // where the portraits stand

// The story-so-far's pictures: the Castle pack's own (ONCEUPONASEED/art/skins), by name.
const CASTLE_PICS = import.meta.env ? import.meta.glob("/ONCEUPONASEED/art/skins/**/*.png", { eager: true, query: "?url", import: "default" }) : {};
const castlePic = (name) => Object.entries(CASTLE_PICS).find(([path]) => path.endsWith(`/${name}.png`))?.[1] ?? null;
const BOX = { x: 14, y: 590, w: W - 28, h: 236 };
const SPOT = { heather: { x: 96 }, witch: { x: 296 }, bouncer: { x: 296 }, entity: { x: W / 2 } };
const NAME = { heather: "Heather", witch: "Ye Ancient Witch", entity: "The Entity", bouncer: "Bouncer", narrator: "" };
const NAME_COLOR = { heather: "#ffd27a", witch: "#9be8ff", entity: "#c88aff", bouncer: "#9cff7a" };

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
    this.askRecap = !!data?.askRecap && this.taleId === "prologue";
    this.worldN = worldOfTale(this.taleId);
    Object.assign(this, { at: -1, busy: false, done: false, leaving: false, dialog: null, portraits: {}, layer: null, armedAt: 0, onNext: null, riftImg: null });
  }

  create() {
    this.cameras.main.setBackgroundColor("#000000");
    this.events.once("shutdown", () => { this.tweens.killAll(); this.time.removeAllEvents(); duckMusic(false); });
    this.events.on("tl-art", () => this.refreshArt());
    this.heatherKey = titleHeatherKey(this);
    this.drawPlace(this.tale.place);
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
    this.add.text(W - 14, 14, "Skip ⏭", { fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: "#f4eeff", backgroundColor: "#3a3226", padding: { x: 12, y: 9 } })
      .setOrigin(1, 0).setDepth(900).setInteractive({ useHandCursor: true }).onTap(() => this.skip());
    this.input.on("pointerdown", (p) => { if (p.y > 70 && !this.dialog) this.next(); });
    this.armedAt = this.time.now + 350;
    if (this.taleId === "recap") this.loadPics();
    const begin = () => this.time.delayedCall(this.tale.title ? 900 : 200, () => this.next(true));
    if (this.askRecap) this.offerRecap(begin); else begin();
  }

  /** Before the prologue: catch up on the Castle pack's story first? (Optional.) */
  offerRecap(begin) {
    this.busy = true;
    this.dialog = showDialog(this, {
      title: "The story so far…", depth: 2000, replay: false,
      titleStyle: { fontFamily: STORY_FONT, fontSize: "28px" },
      message: "A Tear Through Timelines picks up right where Once Upon a Seed… ends.\n\nWant a quick recap of the castle story first?",
      primary: { label: "📖 Story recap", onPress: () => this.scene.start("RiftTaleScene", { tale: "recap", run: null }) },
      secondary: { label: "Skip ▶", onPress: () => { this.dialog?.destroy(); this.dialog = null; this.busy = false; this.armedAt = this.time.now + 350; begin(); } },
    });
  }

  // ---------- the story so far's pictures ----------

  loadPics() {
    let queued = false;
    for (const name of new Set(this.tale.lines.map((l) => l.pic).filter(Boolean))) {
      const key = `recap-${name}`, url = castlePic(name);
      if (url && !this.textures.exists(key)) { this.load.image(key, url); queued = true; }
    }
    this.load.on("filecomplete", (key) => { if (this.picName && key === `recap-${this.picName}`) this.showPic(this.picName); });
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
      const n = place === "void-world" ? 10 : (WORLDS.find((w) => w.slug === place)?.n ?? this.worldN);
      L.add(drawWorld(this, n, { groundY: 520, props: true }));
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

  keyFor(who) { return who === "heather" ? this.heatherKey : charKey(this, who); }

  portrait(who) {
    if (this.portraits[who]) return this.portraits[who];
    const spot = SPOT[who] ?? SPOT.witch;
    const big = who === "entity";
    const img = this.add.image(spot.x, big ? 300 : STAGE_Y, this.keyFor(who)).setDepth(big ? 40 : 50);
    fit(img, big ? 250 : 150);
    img.size = big ? 250 : 150;
    img.setAlpha(0);
    this.tweens.add({ targets: img, alpha: this.astral(who) ? 0.85 : 1, duration: 300 });
    if (this.astral(who)) this.tweens.add({ targets: img, y: img.y - 8, duration: 1300, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    if (who === "witch") img.setFlipX(true);
    this.portraits[who] = img;
    return img;
  }

  /** In the timelines the witch is only an astral projection. */
  astral(who) { return who === "witch" && !["hall", "finale", "void"].includes(this.place); }

  refreshArt() {
    for (const [who, img] of Object.entries(this.portraits)) if (who !== "heather" && img.active) { img.setTexture(this.keyFor(who)); fit(img, img.size); }
  }

  speak(who) {
    for (const [k, img] of Object.entries(this.portraits)) {
      if (!img.active) continue;
      const on = k === who;
      img.setTint(on || !who ? 0xffffff : 0x8a8098);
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
    const who = line.who;
    if (who && who !== "narrator") this.portrait(who);
    this.speak(who);
    const isAction = !who;
    this.nameText.setText(who ? NAME[who] ?? "" : "").setColor(NAME_COLOR[who] ?? "#ffd27a");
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
        const x = what === "pedestal" ? 26 : what === "arrive" ? 60 : what === "featherhold" ? W / 2 : 300;
        const y = what === "pedestal" ? 114 : STAGE_Y - 40;
        const tint = what === "featherhold" ? 0xffd27a : what === "rift" ? 0xc89aff : look.rift === 0x14101e ? 0x6a5a9a : look.rift;
        const r = this.add.image(x, y, riftKey(this)).setTint(tint).setDepth(45).setScale(0.01);
        this.riftImg = r;
        const size = what === "pedestal" ? 60 : 220;
        this.tweens.add({ targets: r, scaleX: size / r.width, scaleY: size / r.width, duration: 600, ease: "Back.easeOut" });
        this.tweens.add({ targets: r, angle: 4, duration: 900, yoyo: true, repeat: -1, delay: 600 });
        zap();
        if (what === "featherhold") {
          const peek = this.add.container(x, y).setDepth(46);
          peek.add(fit(this.add.image(0, -30, emojiTex(this, "🏰", 96)), 64));
          ["🐤", "🔨", "🥖", "👻"].forEach((e, k) => peek.add(fit(this.add.image(-45 + k * 30, 30, emojiTex(this, e, 64)), 28)));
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
      case "illusion": {
        // visions of the end: worlds crumbling into static
        const vis = this.add.container(0, 0).setDepth(70);
        [0, 3, 7].forEach((k, i) => {
          const w = WORLDS[k];
          const x = 80 + i * 115, y = 250;
          const disc = this.add.circle(x, y, 46, w.sky[0]).setStrokeStyle(3, 0xffffff);
          vis.add(disc);
          vis.add(fit(this.add.image(x, y, emojiTex(this, w.artifactIcon, 64)), 40));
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
        const a = fit(this.add.image(h.x + 40, STAGE_Y - 110, emojiTex(this, look.artifactIcon ?? "✨", 128)), 84).setDepth(80).setScale(0.01);
        const glow = this.add.circle(a.x, a.y, 60, 0xffe680, 0.35).setDepth(79);
        this.tweens.add({ targets: a, scale: 84 / 128, duration: 500, ease: "Back.easeOut" });
        this.tweens.add({ targets: glow, scale: 1.3, alpha: 0.1, duration: 800, yoyo: true, repeat: -1 });
        trill(); hold(700);
        this.onNext = () => { a.destroy(); glow.destroy(); };
        break;
      }
      case "shake":
        boom(); this.cameras.main.shake(500, 0.014); hold(400); break;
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
        const e = this.portrait("entity");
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
          const a = fit(this.add.image(Math.random() * W, 120 + Math.random() * 300, emojiTex(this, world.artifactIcon, 64)), 36).setDepth(85);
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
        for (const [who, img] of Object.entries(this.portraits)) if (who === "entity") img.destroy();
        delete this.portraits.entity;
        chime(); hold(1500);
        break;
      }
      case "cloak": {
        const w = this.portraits.witch;
        if (w) this.tweens.add({ targets: w, alpha: 0, duration: 1600, onComplete: () => { w.destroy(); delete this.portraits.witch; } });
        const cloak = fit(this.add.image(SPOT.witch.x, STAGE_Y + 30, emojiTex(this, "🧥", 96)), 80).setDepth(49).setAlpha(0);
        const feather = fit(this.add.image(SPOT.witch.x + 20, STAGE_Y + 10, emojiTex(this, "🪶", 96)), 44).setDepth(51).setAlpha(0);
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
    this.cameras.main.fadeOut(350, 0, 0, 0);
    // (the story so far leads straight into the prologue)
    this.time.delayedCall(360, () => (this.taleId === "recap" ? this.scene.start("RiftTaleScene", { tale: "prologue", run: null }) : advance(this, this.run)));
  }

  skip() {
    if (this.leaving || this.dialog) return;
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
