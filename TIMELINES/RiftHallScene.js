// A Tear Through Timelines' hub: the Castle at the End of All Things. A dark
// hall with ten pedestals, each holding a rift to one timeline (its colour).
// Tap an open pedestal to go through. A brought-home artifact sits on its
// pedestal. The witch stands at the great window at the end of the hall and
// whispers now and then. With all ten artifacts home, the End of All Things
// opens in the middle of the hall.

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { FONT, POPUP_ARM_MS, addButton, addHomeButton, fitText } from "../src/game/ui/Common.js";
import { chime, step, tick, zap } from "../src/game/ui/Sfx.js";
import { titleHeatherKey } from "../src/game/ui/HomeBirds.js";
import { getWallet, isDevMode } from "../src/game/ui/Points.js";
import { WORLDS, allArtifacts, finaleFinished, gamesOf, startDone, startFinished, timelineItem, worldFinished, worldOpen } from "./PackData.js";
import { WHISPERS, WHISPERS_AFTER, WHISPERS_DONE } from "./Story.js";
import { checkTimelinesOwed, enterWorld, grantTimelines, record, replayGame, replayWorld, saveRecord } from "./Rift.js";
import { charKey, emojiTex, officialKey, riftKey } from "./RiftArt.js";
import { STORY_FONT, fit, pick } from "./RiftBase.js";
import { GAUNTLET_URL } from "../BIRDSSEED/PackArt.js";

const WIN = { x: W / 2, top: 74, w: 200, h: 220 }; // the great window
const WITCH = { x: W / 2 + 64, y: 300 };
const FLOOR_TOP = 340;
/** pedestal k (0–9): two rows of five down the hall, zig-zagging */
const pedestalAt = (k) => ({ x: k % 2 ? W - 66 : 66, y: 380 + Math.floor(k / 2) * 88 + (k % 2 ? 22 : 0) });
const riftTint = (w) => (w.rift === 0x14101e ? 0x5a4a8a : w.rift);

/** The restored multiverse, as the window shows it after the end. */
export function drawMultiverse(g, x, y, w, h, t = 0) {
  g.fillGradientStyle(0xffd27a, 0xffd27a, 0xff9ad8, 0x9ad8ff, 1).fillRect(x, y, w, h);
  for (let k = 0; k < 10; k++) {
    const c = WORLDS[k].rift === 0x14101e ? 0xd8c8ff : WORLDS[k].rift;
    const px = x + w * (0.15 + (k % 5) * 0.175), py = y + h * (0.3 + Math.floor(k / 5) * 0.32) + Math.sin(t + k) * 3;
    g.fillStyle(0xffffff, 0.5).fillCircle(px, py, Math.min(w, h) * 0.075);
    g.fillStyle(c, 1).fillCircle(px, py, Math.min(w, h) * 0.06);
  }
}

export default class RiftHallScene extends Phaser.Scene {
  constructor() { super("RiftHallScene"); }

  init(data) {
    this.data0 = data ?? {};
    Object.assign(this, { panel: null, walking: false, whisperAt: 0, bubble: null });
  }

  /** Bird'dela's gauntlet (BIRDSSEED/Assets), for the trophy shelf. */
  preload() {
    if (GAUNTLET_URL && !this.textures.exists("tl-gauntlet")) this.load.image("tl-gauntlet", GAUNTLET_URL);
  }

  create() {
    this.input.enabled = true; // (goThrough turned it off on the way out)
    checkTimelinesOwed();
    this.rec = record();
    this.after = this.rec.finale;
    this.drawHall();
    addHomeButton(this, () => this.scene.start("HomeScene"), "‹ Home").setDepth(900);
    this.add.text(W - 14, 22, `${this.rec.done.length} / 10 ✨`, { fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: "#ffe680", backgroundColor: "#2a2038", padding: { x: 10, y: 6 } }).setOrigin(1, 0).setDepth(900);
    this.pedestals = WORLDS.map((w, k) => this.drawPedestal(w, k));
    this.drawTrophy();
    this.drawFinale();
    if (!this.rec.startDone && !allArtifacts(this.rec)) this.drawEngineButton(); // (older saves can still play it, for Space-Suit Heather)
    // Heather, walking the hall
    this.hero = fit(this.add.image(W / 2, 780, titleHeatherKey(this)), 64).setDepth(300);
    this.input.on("pointerdown", (p) => {
      if (this.panel || p.y < FLOOR_TOP) return;
      if (this.hitSomething) { this.hitSomething = false; return; }
      this.walkTo(p.x, p.y);
    });
    if (isDevMode()) this.devButtons();
    this.whisperAt = this.time.now + 2200;
    this.events.on("tl-art", () => this.witch?.active && fit(this.witch.setTexture(charKey(this, "witch")), 96));
    this.greet();
  }

  // ---------- the hall ----------

  drawHall() {
    const g = this.add.graphics().setDepth(0);
    g.fillGradientStyle(0x0a0614, 0x0a0614, 0x1a1428, 0x1a1428, 1).fillRect(0, 0, W, H);
    // stone walls (the hall narrows toward the window)
    g.fillStyle(0x221a30, 1).fillTriangle(0, 0, 120, FLOOR_TOP, 0, H).fillTriangle(W, 0, W - 120, FLOOR_TOP, W, H);
    g.lineStyle(1, 0x3a3048, 0.6);
    for (let k = 0; k < 12; k++) { const y = 40 + k * 70; g.lineBetween(0, y, 60, y + 10); g.lineBetween(W, y, W - 60, y + 10); }
    // the floor: a long carpet down the middle
    g.fillStyle(0x16121e, 1).fillRect(0, FLOOR_TOP, W, H - FLOOR_TOP);
    g.fillStyle(0x4a1a3a, 1).fillTriangle(W / 2 - 20, FLOOR_TOP, W / 2 + 20, FLOOR_TOP, W / 2 + 90, H).fillTriangle(W / 2 - 20, FLOOR_TOP, W / 2 - 90, H, W / 2 + 90, H);
    g.lineStyle(2, 0xc89a3a, 0.5).lineBetween(W / 2 - 20, FLOOR_TOP, W / 2 - 90, H).lineBetween(W / 2 + 20, FLOOR_TOP, W / 2 + 90, H);
    // the great window: galaxies swirling (or, after the end, the restored multiverse)
    this.windowG = this.add.graphics().setDepth(1);
    this.drawWindow(0);
    const f = this.add.graphics().setDepth(2);
    f.lineStyle(7, 0x3a3048, 1).strokeRoundedRect(WIN.x - WIN.w / 2, WIN.top, WIN.w, WIN.h, { tl: WIN.w / 2, tr: WIN.w / 2, bl: 4, br: 4 });
    f.lineStyle(3, 0x3a3048, 1).lineBetween(WIN.x, WIN.top, WIN.x, WIN.top + WIN.h).lineBetween(WIN.x - WIN.w / 2, WIN.top + WIN.h * 0.55, WIN.x + WIN.w / 2, WIN.top + WIN.h * 0.55);
    // candles
    for (const x of [130, W - 130]) {
      this.add.rectangle(x, FLOOR_TOP - 10, 8, 24, 0xf4eedc).setDepth(3);
      const fl = this.add.ellipse(x, FLOOR_TOP - 26, 8, 14, 0xffb04a).setDepth(3);
      this.tweens.add({ targets: fl, scaleY: 0.75, alpha: 0.7, duration: 180 + Math.random() * 120, yoyo: true, repeat: -1 });
    }
    // the witch at the window (or, after the end, her cloak and one glowing feather)
    if (this.after) {
      fit(this.add.image(WITCH.x, WITCH.y + 16, emojiTex(this, "🧥", 96)), 56).setDepth(5);
      const fe = fit(this.add.image(WITCH.x + 14, WITCH.y + 4, emojiTex(this, "🪶", 96)), 30).setDepth(6);
      this.add.circle(fe.x, fe.y, 18, 0xffe680, 0.3).setDepth(5);
      this.tweens.add({ targets: fe, y: fe.y - 6, duration: 1400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      this.witch = null;
    } else {
      this.witch = fit(this.add.image(WITCH.x, WITCH.y, charKey(this, "witch")), 96).setDepth(5).setFlipX(true).setInteractive({ useHandCursor: true });
      this.witch.on("pointerdown", () => { this.hitSomething = true; this.whisper(); });
      this.tweens.add({ targets: this.witch, y: WITCH.y - 4, duration: 1800, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
  }

  /** An easter egg: Bird'dela's gauntlet, on a little trophy shelf on the wall, as if someone brought it home from another adventure. */
  drawTrophy() {
    if (!this.textures.exists("tl-gauntlet")) return;
    const x = 44, y = 250;
    const g = this.add.graphics().setDepth(4);
    g.fillStyle(0x000000, 0.35).fillEllipse(x, y + 34, 56, 8);
    g.fillStyle(0x5a4030, 1).fillRect(x - 28, y + 24, 56, 8).fillStyle(0x3a2a20, 1).fillTriangle(x - 20, y + 32, x - 12, y + 32, x - 20, y + 44);
    g.fillStyle(0x3a2a20, 1).fillTriangle(x + 20, y + 32, x + 12, y + 32, x + 20, y + 44);
    const glow = this.add.circle(x, y, 26, 0xff2fa8, 0.18).setDepth(4);
    this.tweens.add({ targets: glow, alpha: 0.05, scale: 1.25, duration: 1600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    const gauntlet = fit(this.add.image(x, y, "tl-gauntlet"), 46).setDepth(5).setInteractive({ useHandCursor: true });
    gauntlet.on("pointerdown", () => {
      this.hitSomething = true;
      chime();
      this.tweens.add({ targets: gauntlet, angle: { from: -12, to: 12 }, duration: 90, yoyo: true, repeat: 3, onComplete: () => gauntlet.setAngle(0) });
      this.say(pick(["A pink gauntlet with six glowing gems… now how did that get here?", "Someone left a souvenir from another adventure. It still hums with BIRDSSEED magic.", "Don't snap your talons near that thing, Heather."]), true);
    });
  }

  drawWindow(t) {
    const g = this.windowG.clear();
    const x = WIN.x - WIN.w / 2, y = WIN.top;
    // (clip to the arch: draw a big rounded rect, then the scene inside)
    if (this.after) {
      g.fillStyle(0xffd27a, 1).fillRoundedRect(x, y, WIN.w, WIN.h, { tl: WIN.w / 2, tr: WIN.w / 2, bl: 4, br: 4 });
      drawMultiverse(g, x + 20, y + 60, WIN.w - 40, WIN.h - 70, t);
      return;
    }
    g.fillStyle(0x05030c, 1).fillRoundedRect(x, y, WIN.w, WIN.h, { tl: WIN.w / 2, tr: WIN.w / 2, bl: 4, br: 4 });
    if (!this.stars) this.stars = Array.from({ length: 60 }, () => ({ a: Math.random() * Math.PI * 2, r: 10 + Math.random() * 80, s: Math.random() * 1.6 + 0.3, c: pick([0xffffff, 0x9be8ff, 0xd8b8ff, 0xff9ad8]) }));
    const cx = WIN.x, cy = y + WIN.h * 0.55;
    for (const st of this.stars) {
      const a = st.a + t * (0.1 + 12 / (st.r + 20) * 0.1);
      g.fillStyle(st.c, 0.8).fillCircle(cx + Math.cos(a) * st.r, cy + Math.sin(a) * st.r * 0.5, st.s);
    }
    g.fillStyle(0x9a6aff, 0.18).fillEllipse(cx, cy, 150, 50);
    g.fillStyle(0xffffff, 0.5).fillCircle(cx, cy, 4);
    // (darkness creeps in as the end gets closer)
    const dark = Math.min(0.5, this.rec.done.length * 0.05);
    g.fillStyle(0x000000, dark).fillEllipse(cx + 40, cy - 20, 120, 80);
  }

  drawPedestal(w, k) {
    const { x, y } = pedestalAt(k);
    const open = worldOpen(this.rec, w.n);
    const done = this.rec.done.includes(w.n);
    const going = !done && (this.rec.at[w.n] ?? 0) > 0;
    const parts = [];
    const stone = officialKey(this, "pedestal"); // (the official texture; drawn if it isn't loaded yet)
    if (stone) parts.push(fit(this.add.image(x, y + 12, stone), 60).setDepth(10 + k));
    else {
      const g = this.add.graphics().setDepth(10 + k);
      g.fillStyle(0x000000, 0.35).fillEllipse(x, y + 34, 70, 14);
      g.fillStyle(0x4a4258, 1).fillRect(x - 22, y + 2, 44, 32).fillStyle(0x5a5268, 1).fillRect(x - 28, y - 4, 56, 10).fillRect(x - 26, y + 30, 52, 8);
      parts.push(g);
    }
    if (done) {
      const glow = this.add.circle(x, y - 26, 26, riftTint(w), 0.3).setDepth(20 + k);
      const icon = fit(this.add.image(x, y - 26, emojiTex(this, w.artifact, 96)), 40).setDepth(21 + k);
      this.tweens.add({ targets: icon, y: y - 32, duration: 1400 + k * 60, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      this.tweens.add({ targets: glow, alpha: 0.12, scale: 1.2, duration: 1200, yoyo: true, repeat: -1 });
      parts.push(glow, icon);
    } else if (open) {
      const r = this.add.image(x, y - 28, riftKey(this)).setTint(riftTint(w)).setDepth(20 + k);
      fit(r, 54);
      this.tweens.add({ targets: r, angle: { from: -4, to: 4 }, scale: r.scale * 1.06, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      parts.push(r);
    } else {
      parts.push(this.add.text(x, y - 22, "🔒", { fontSize: "22px" }).setOrigin(0.5).setDepth(20 + k).setAlpha(0.6));
    }
    const name = fitText(this.add.text(x, y + 38, `${w.n}. ${w.name}${going ? " ▸" : ""}`, { fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: open ? "#f4eeff" : "#7a7088", stroke: "#000", strokeThickness: 3 }).setOrigin(0.5).setDepth(30), 120, 16, 8);
    parts.push(name);
    // (the tap area: the pedestal, its rift and its name, never reaching the next pedestal down)
    const zone = this.add.zone(x, y - 4, 110, 88).setDepth(40).setInteractive({ useHandCursor: true });
    zone.on("pointerdown", () => { this.hitSomething = true; this.tapPedestal(w, k); });
    return { parts, zone, x, y };
  }

  drawFinale() {
    if (!allArtifacts(this.rec)) return;
    const x = W / 2, y = 560;
    const r = this.add.image(x, y, riftKey(this)).setTint(this.after ? 0xffe680 : 0x9a6aff).setDepth(50);
    fit(r, 110);
    this.tweens.add({ targets: r, scale: r.scale * 1.1, angle: 3, duration: 1100, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    const label = this.add.text(x, y + 74, this.after ? "✨ The End of All Things (replay)" : "⚠ The End of All Things", { fontFamily: STORY_FONT, fontSize: "15px", color: "#ffe680", stroke: "#000", strokeThickness: 4 }).setOrigin(0.5).setDepth(51);
    if (!this.after) this.tweens.add({ targets: label, alpha: 0.5, duration: 700, yoyo: true, repeat: -1 });
    const zone = this.add.zone(x, y, 140, 160).setDepth(52).setInteractive({ useHandCursor: true });
    zone.on("pointerdown", () => {
      this.hitSomething = true;
      if (this.panel) return;
      this.walkTo(x, y + 40, () => { zap(); this.goThrough("finale", x, y); });
    });
  }

  // ---------- Heather ----------

  walkTo(x, y, then) {
    if (this.walking) this.tweens.killTweensOf(this.hero);
    x = Phaser.Math.Clamp(x, 30, W - 30);
    y = Phaser.Math.Clamp(y, FLOOR_TOP + 30, H - 40);
    const d = Phaser.Math.Distance.Between(this.hero.x, this.hero.y, x, y);
    this.walking = true;
    this.hero.setFlipX(x < this.hero.x);
    const steps = this.time.addEvent({ delay: 180, loop: true, callback: () => step() });
    this.tweens.add({
      targets: this.hero, x, y, duration: Math.max(120, d * 2.6),
      onUpdate: () => this.hero.setAngle(Math.sin(this.time.now / 60) * 5),
      onComplete: () => { steps.remove(); this.walking = false; this.hero.setAngle(0); then?.(); },
      onStop: () => steps.remove(),
    });
  }

  tapPedestal(w, k) {
    if (this.panel) return;
    const p = pedestalAt(k);
    if (!worldOpen(this.rec, w.n)) { // (one at a time, in order: even in dev mode, where 🛠 Finish does the skipping)
      tick();
      return this.say(w.n === 1 ? "The rifts are dark, Heather. Get the Rift Engine running first." : `That rift won't open until ${WORLDS[k - 1].artifact} is home, Heather.`);
    }
    this.walkTo(p.x + (k % 2 ? -50 : 50), p.y + 30, () => {
      if (this.rec.done.includes(w.n)) return this.replayPanel(w);
      zap();
      this.goThrough(w.n, p.x, p.y - 28);
    });
  }

  /** Before the first timeline: the way out to the Rift Engine. */
  drawEngineButton() {
    const b = addButton(this, W / 2, 560, (this.rec.startAt ?? 0) > 0 ? "🔧 Back to the Rift Engine ▸" : "🔧 Power up the Rift Engine", () => {
      this.hitSomething = true;
      if (this.panel) return;
      this.walkTo(W / 2, 640, () => { zap(); this.goThrough("start", W / 2, 560); });
    }, { primary: true, fontSize: 17, width: 270 }).setDepth(60);
    this.tweens.add({ targets: b, scale: 1.05, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  /** Heather is pulled into the rift, then the timeline starts. */
  goThrough(world, x, y) {
    this.input.enabled = false;
    this.tweens.add({ targets: this.hero, x, y, scale: 0.01, angle: 540, duration: 650, ease: "Cubic.easeIn" });
    this.cameras.main.fadeOut(700, 0, 0, 0);
    this.time.delayedCall(720, () => enterWorld(this, world));
  }

  /** A finished timeline: play its story again, or one of its games. */
  replayPanel(w) {
    const box = this.add.container(0, 0).setDepth(2000);
    this.panel = box;
    const close = () => { box.destroy(); this.panel = null; };
    box.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.6).setInteractive().on("pointerdown", close));
    const g = this.add.graphics();
    g.fillStyle(0x140c22, 0.98).fillRoundedRect(24, 170, W - 48, 520, 20).lineStyle(3, riftTint(w), 1).strokeRoundedRect(24, 170, W - 48, 520, 20);
    box.add(g);
    box.add(this.add.rectangle(W / 2, 430, W - 48, 520, 0, 0).setInteractive()); // (taps inside don't close it)
    box.add(fit(this.add.image(W / 2, 214, emojiTex(this, w.artifact, 96)), 46));
    box.add(fitText(this.add.text(W / 2, 260, w.name, { fontFamily: STORY_FONT, fontSize: "26px", color: "#ffe680" }).setOrigin(0.5), W - 80, 36, 14));
    box.add(this.add.text(W / 2, 288, `${w.artifact} · ${timelineItem(w.skin)?.name ?? ""}`, { fontFamily: FONT, fontSize: "12px", color: "#c8b8e8" }).setOrigin(0.5));
    box.add(addButton(this, W / 2, 334, "📖 Play the whole story again", () => { close(); replayWorld(this, w.n); }, { primary: true, fontSize: 16, width: 290, armDelay: POPUP_ARM_MS }));
    gamesOf(w).forEach((game, k) => box.add(addButton(this, W / 2, 392 + k * 45, k === 5 ? `👑 Boss: ${game.title}` : `${k + 1}. ${game.title}`, () => { close(); replayGame(this, w.n, k); }, { fontSize: 14, width: 290, armDelay: POPUP_ARM_MS })));
    box.add(addButton(this, W / 2, 660, "Close", close, { fontSize: 14, width: 120 }));
  }

  /** 🛠 dev mode: finish the next timeline (its artifact and skin) without playing it, or the finale once all ten are home. */
  devButtons() {
    const engine = !startDone(this.rec);
    const next = WORLDS.find((w) => !this.rec.done.includes(w.n));
    const label = engine ? "🛠 Finish the Rift Engine" : next ? `🛠 Finish ${next.name}` : this.after ? null : "🛠 Finish the finale";
    if (!label) return;
    const b = this.add.text(W - 14, 60, label, { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#8affc0", padding: { x: 10, y: 6 } })
      .setOrigin(1, 0).setDepth(900).setInteractive({ useHandCursor: true });
    b.on("pointerdown", () => {
      this.hitSomething = true;
      const owned = getWallet().birds;
      const out = engine ? startFinished(record(), owned) : next ? worldFinished(record(), next.n, owned) : finaleFinished(record(), owned);
      saveRecord(out.record);
      grantTimelines(out.unlock);
      this.scene.restart(engine ? { started: true } : next ? { returned: next.n } : { finale: true });
    });
  }

  // ---------- the witch ----------

  whisper() {
    if (this.after) return this.say(pick(WHISPERS_AFTER), true);
    const list = allArtifacts(this.rec) ? WHISPERS_DONE : WHISPERS;
    this.say(pick(list));
  }

  /** A whisper bubble by the window. */
  say(text, quiet = false) {
    if (!text) return;
    this.bubble?.destroy();
    const b = this.add.container(0, 0).setDepth(800);
    const t = this.add.text(W / 2, 238, text, { fontFamily: STORY_FONT, fontSize: "14px", fontStyle: "italic", color: quiet ? "#ffe6a8" : "#cfe8ff", align: "center", wordWrap: { width: W - 90 }, lineSpacing: 2 }).setOrigin(0.5, 1);
    const bg = this.add.graphics().fillStyle(0x0a0614, 0.85).fillRoundedRect(W / 2 - t.width / 2 - 14, 238 - t.height - 10, t.width + 28, t.height + 20, 12);
    b.add([bg, t]);
    b.setAlpha(0);
    this.bubble = b;
    this.tweens.add({ targets: b, alpha: 1, duration: 500 });
    this.tweens.add({ targets: b, alpha: 0, delay: 4200, duration: 800, onComplete: () => b.destroy() });
    this.whisperAt = this.time.now + 14000;
  }

  greet() {
    const d = this.data0;
    if (d.returned) {
      const w = WORLDS[d.returned - 1];
      chime();
      this.banner(`${w.artifact} is home!`, w.artifactIcon);
      this.time.delayedCall(2600, () => this.say(d.returned === 10 ? "All ten… Heather. It's time. Step into the center of the hall." : `Well done, Heather. The ${WORLDS[d.returned]?.riftName ?? ""} rift is open now.`));
    } else if (d.started) {
      chime();
      this.banner("The Rift Engine is running!", "🚀");
      this.time.delayedCall(2600, () => this.say("The first rift is open. Ancient Egypt is waiting, Heather."));
    } else if (d.finale) {
      this.banner("The multiverse is saved!", "✨");
    } else if (d.replayed) {
      // (just back from a replay)
    } else {
      this.time.delayedCall(900, () => this.whisper());
    }
  }

  banner(text, icon) {
    const box = this.add.container(W / 2, 470).setDepth(1500).setAlpha(0).setScale(0.6);
    const t = this.add.text(0, 30, text, { fontFamily: STORY_FONT, fontSize: "24px", color: "#ffe680", stroke: "#000", strokeThickness: 6, align: "center", wordWrap: { width: W - 40 } }).setOrigin(0.5);
    box.add([this.add.circle(0, -34, 46, 0xffe680, 0.25), fit(this.add.image(0, -34, emojiTex(this, icon, 128)), 70), t]);
    this.tweens.add({ targets: box, alpha: 1, scale: 1, duration: 400, ease: "Back.easeOut" });
    this.tweens.add({ targets: box, alpha: 0, delay: 2400, duration: 600, onComplete: () => box.destroy() });
  }

  update(time) {
    this.drawWindow(time / 1000);
    if (!this.panel && time > this.whisperAt && !this.after) this.whisper();
  }
}

