// The shared frame of every A Tear Through Timelines mini-game (TIMELINES/games/):
// the timeline's sky and ground, a title, "‹ Quit" back to the hall, the witch
// explaining the game before it starts, hearts, and the win / lose hand-off to
// the run (Rift.js).
//
// A game scene extends RiftGame and fills in:
//   build()  — draw the board (called once, before the witch's card)
//   start()  — the witch's card was closed: begin (set this.running = true)
//   tick(dt) — every frame while running (dt in seconds)
// and calls this.win() or this.lose(message).

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { FONT, POPUP_ARM_MS, addButton, addHomeButton, confirmLeave, fitText, showDialog } from "../src/game/ui/Common.js";
import { Hearts } from "../src/game/ui/Feedback.js";
import { isDevMode } from "../src/game/ui/Points.js";
import { titleHeatherKey } from "../src/game/ui/HomeBirds.js";
import { chime, tick, trill, warn } from "../src/game/ui/Sfx.js";
import { advance, record, replayWon } from "./Rift.js";
import { SPIRIT_CHANCE, SPIRIT_HELLOS, hintFor } from "./Hints.js";
import { charKey, emojiDisc, emojiTex, hasPicture, outfitKey } from "./RiftArt.js";
import { START_GAMES, START_WORLD, WORLDS, friendOf, gamesOf, tuning, worldInfo } from "./PackData.js";
import { drawScenery } from "./Scenery.js";
import { arrowsHeld, bindKey, setupKeys } from "./Keys.js";

export const STORY_FONT = "Cinzel, Georgia, serif";
export const fit = (img, size) => img.setScale(Math.min(size / img.width, size / img.height));
export const hex = (c) => `#${(c >>> 0).toString(16).padStart(6, "0").slice(-6)}`;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const pick = (list) => list[Math.floor(Math.random() * list.length) % list.length];

/** The finale's look (the castle hall, torn open). */
export const FINALE_WORLD = { n: 11, slug: "finale", name: "The End of All Things", rift: 0x9a6aff, sky: [0x05030c, 0x2a1048], ground: 0x2a2438, accent: "#d8b8ff", dark: 0x05030c };
export const worldLook = (n) => (n >= 11 ? FINALE_WORLD : n === 0 ? START_WORLD : worldInfo(n));

/**
 * A world's backdrop: its sky, a band of ground from `groundY` down, and its scenery (Scenery.js).
 * inside: "tomb" draws the inside of the pyramid instead. Returns the graphics (depth 0).
 */
export function drawWorld(scene, n, { groundY = H - 120, props = true, top = 0, inside = null } = {}) {
  const w = worldLook(n);
  const g = scene.add.graphics().setDepth(0);
  g.fillGradientStyle(w.sky[0], w.sky[0], w.sky[1], w.sky[1], 1).fillRect(0, top, W, H - top);
  if (groundY < H && !inside) g.fillStyle(w.ground, 1).fillRect(0, groundY, W, H - groundY); // (an inside place draws its own floor)
  drawScenery(scene, g, w, { groundY, top, props, inside });
  return g;
}

export default class RiftGame extends Phaser.Scene {
  init(data) {
    // Phaser reuses the scene object for every start (and every "Try again"): forget everything the
    // last game set on it (a half-finished move, a "busy" flag…), keeping only Phaser's own parts.
    if (!this.__phaserKeys) this.__phaserKeys = new Set([...Object.keys(this), "__phaserKeys"]);
    else for (const k of Object.keys(this)) if (!this.__phaserKeys.has(k)) delete this[k];
    this.run = data?.run ?? { world: 1, step: 1, only: true };
    this.def = data?.def ?? WORLDS[0].games[0];
    this.worldN = data?.world ?? 1;
    this.look = worldLook(this.worldN);
    this.level = tuning(this.worldN); // a little harder each timeline
    this.startData = data;
    // Phaser reuses the scene object for every start: clear what a last visit left behind
    Object.assign(this, { ended: false, paused: false, dialog: null, running: false, clock: 0, hearts: null, heartsLeft: 0, heatherPlays: false, spectator: null });
  }

  create() {
    drawWorld(this, this.worldN, { inside: this.def.inside ?? null, ...(this.backdropOpts?.() ?? {}) });
    addHomeButton(this, () => this.askQuit(), "‹ Quit").setDepth(100);
    this.titleText = fitText(this.add.text(W / 2, 74, this.def.title, { fontFamily: STORY_FONT, fontSize: "26px", color: this.look.accent, stroke: "#000", strokeThickness: 5 }).setOrigin(0.5).setDepth(50), W - 30, 40, 14);
    const k = this.gameNumber();
    const where = this.worldN >= 11 ? "The End of All Things" : `${this.look.name} · ${this.run.only ? "replay" : this.worldN === 0 ? (this.def.engine === "boss" ? "mini boss" : `game ${k} of 4`) : k === 6 ? "boss battle" : `game ${k} of 5`}`;
    this.subText = fitText(this.add.text(W / 2, 100, where, { fontFamily: FONT, fontSize: "12px", color: "#ffffff", stroke: "#000", strokeThickness: 3 }).setOrigin(0.5).setDepth(50), W - 24, 18, 9);
    this.events.once("shutdown", () => { this.tweens.killAll(); this.time.removeAllEvents(); });
    // (in a timeline, Heather wears its outfit; at the Rift Engine, the space suit once she's found it)
    const own = titleHeatherKey(this);
    this.heatherKey = this.worldN >= 1 && this.worldN <= 10 ? outfitKey(this, worldInfo(this.worldN).skin, own)
      : this.worldN === 0 && this.gameNumber() > 1 ? outfitKey(this, START_WORLD.skin, own) : own;
    this.build();
    setupKeys(this); // (arrow keys / space on a computer)
    this.addWatcher();
    this.witchCard();
    // 🛠 dev mode: skip this game as if it were won (to test the story and unlocks)
    if (isDevMode()) {
      this.add.text(W - 14, 14, "🛠 Skip ⏭", { fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#8affc0", padding: { x: 10, y: 8 } })
        .setOrigin(1, 0).setDepth(6000).setInteractive({ useHandCursor: true })
        .on("pointerdown", () => { if (this.ended || this.dialog) return; this.card?.destroy(); this.paused = false; this.win("Skipped (dev)"); });
    }
  }

  gameNumber() {
    const list = this.worldN === 0 ? START_GAMES : this.worldN <= 10 ? gamesOf(this.look) : this.look.games;
    const k = list?.indexOf(this.def);
    return k >= 0 ? k + 1 : 1;
  }

  /** The witch explains the game (her astral projection), then ▶ Begin. */
  /** The timeline's friend watches from the bottom corner (and reacts); Heather watches from the other one when she isn't in the game. */
  addWatcher() {
    if (this.def.engine === "flock") return; // (everyone's already in that fight)
    const y = H - 40;
    const bob = (img, k) => this.tweens.add({ targets: img, y: y - 3, duration: 900 + k * 130, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    if (!this.heatherPlays) {
      this.spectator = fit(this.add.image(36, y, this.heatherKey), 56).setDepth(58).setAlpha(0.95);
      bob(this.spectator, 0);
    }
    const f = this.worldN >= 1 && this.worldN <= 10 ? friendOf(this.worldN) : null;
    if (!f) return;
    const key = this.textures.exists(`pet-${f.id}`) ? `pet-${f.id}` : emojiDisc(this, f.look[0], f.look[1]);
    this.watcher = fit(this.add.image(W - 40, y, key), 68).setDepth(58).setFlipX(true).setAlpha(0.95);
    this.watcherY = y;
    bob(this.watcher, 1);
  }

  /** The friend says something short (in a little bubble to the left of them). */
  watcherSays(lines, color = "#ffffff") {
    if (!this.watcher?.active) return;
    this.watcherBubble?.destroy();
    const t = this.add.text(W - 78, this.watcherY - 10, pick(lines), { fontFamily: FONT, fontSize: "12px", fontStyle: "bold", color: "#1d1a14", backgroundColor: color, padding: { x: 6, y: 3 } }).setOrigin(1, 0.5).setDepth(58);
    this.watcherBubble = t;
    this.tweens.add({ targets: this.watcher, scale: this.watcher.scale * 1.18, duration: 120, yoyo: true });
    this.tweens.add({ targets: t, alpha: 0, delay: 1100, duration: 300, onComplete: () => t.destroy() });
  }

  witchCard() {
    this.paused = true;
    const box = this.add.container(0, 0).setDepth(5000);
    this.card = box;
    box.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.72).setInteractive());
    const g = this.add.graphics();
    g.fillStyle(0x140c22, 0.97).fillRoundedRect(22, 230, W - 44, 380, 20);
    g.lineStyle(3, this.look.rift === 0x14101e ? 0xd8c8ff : this.look.rift, 1).strokeRoundedRect(22, 230, W - 44, 380, 20);
    box.add(g);
    // (the witch explains each game; by the very last battle she's gone, and Heather says it herself)
    const byHeather = this.def.card === "heather";
    const who = byHeather ? () => this.heatherKey : () => charKey(this, "witch");
    const witch = fit(this.add.image(W / 2, 300, who()), 110).setAlpha(byHeather ? 1 : 0.92);
    this.events.on("tl-art", () => { if (witch.active) fit(witch.setTexture(who()), 110); });
    box.add(witch);
    if (!byHeather) this.tweens.add({ targets: witch, y: 292, alpha: 0.7, duration: 1100, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); // (an astral projection: she shimmers)
    box.add(this.add.text(W / 2, 372, byHeather ? "Heather" : "Ye Locked Away Witch", { fontFamily: STORY_FONT, fontSize: "15px", color: byHeather ? "#ffd27a" : "#9be8ff" }).setOrigin(0.5));
    box.add(fitText(this.add.text(W / 2, 400, this.def.title, { fontFamily: STORY_FONT, fontSize: "24px", color: "#ffe680" }).setOrigin(0.5), W - 70, 34, 14));
    box.add(fitText(this.add.text(W / 2, 470, this.def.how, { fontFamily: FONT, fontSize: "16px", color: "#f0e8ff", align: "center", wordWrap: { width: W - 80 }, lineSpacing: 3 }).setOrigin(0.5), W - 80, 110, 11));
    const begin = () => {
      if (!box.active) return;
      tick();
      box.destroy();
      const go = () => { this.paused = false; this.running = true; this.start(); };
      // after the end of the story: now and then, the witch's ghost drops by with a tip
      if (record().finale && Math.random() < SPIRIT_CHANCE) this.spirit(go); else go();
    };
    box.add(addButton(this, W / 2, 566, "▶ Begin", begin, { primary: true, fontSize: 20, width: 200, armDelay: POPUP_ARM_MS }));
    this.cardKeys(box, begin);
  }

  /** On a computer, Enter or space closes a card (once it's armed, like its button). */
  cardKeys(box, then) {
    const kb = this.input.keyboard;
    if (!kb) return;
    const armAt = this.time.now + POPUP_ARM_MS;
    const go = (e) => { if (e?.repeat || this.time.now < armAt || !box.active || this.dialog) return; kb.off("keydown-ENTER", go); kb.off("keydown-SPACE", go); then(); };
    kb.on("keydown-ENTER", go); kb.on("keydown-SPACE", go);
    box.once("destroy", () => { kb.off("keydown-ENTER", go); kb.off("keydown-SPACE", go); });
  }

  /** The witch's ghost, Heather's spirit guide: she pops in, whispers a tip for this game, then tap to carry on. */
  spirit(then) {
    this.paused = true;
    const box = this.add.container(0, 0).setDepth(5000);
    this.card = box;
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x0a1428, 0).setInteractive();
    box.add(dim);
    this.tweens.add({ targets: dim, fillAlpha: 0.6, duration: 400 });
    const ghost = fit(this.add.image(W / 2, 330, charKey(this, "ghost")), 150).setTint(hasPicture("Ye Ghostly Witch") ? 0xffffff : 0xbfe8ff).setAlpha(0).setFlipX(true);
    box.add(ghost);
    const s = ghost.scale;
    // BOO! (she swoops in close, then settles back, see-through)
    ghost.setScale(s * 2.2);
    this.tweens.add({ targets: ghost, alpha: 0.65, scale: s, duration: 420, ease: "Back.easeOut", onComplete: () => this.tweens.add({ targets: ghost, y: 318, duration: 1300, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }) });
    this.cameras.main.shake(180, 0.006);
    chime();
    const g = this.add.graphics();
    g.fillStyle(0x0e1a2e, 0.95).fillRoundedRect(28, 430, W - 56, 220, 18);
    g.lineStyle(2, 0xbfe8ff, 0.9).strokeRoundedRect(28, 430, W - 56, 220, 18);
    box.add(g);
    box.add(this.add.text(W / 2, 456, "👻 Ye Ghostly Witch", { fontFamily: STORY_FONT, fontSize: "16px", color: "#bfe8ff" }).setOrigin(0.5));
    box.add(this.add.text(W / 2, 486, SPIRIT_HELLOS[Math.floor(Math.random() * SPIRIT_HELLOS.length)], { fontFamily: FONT, fontSize: "15px", fontStyle: "italic", color: "#d8f0ff", align: "center", wordWrap: { width: W - 90 } }).setOrigin(0.5, 0));
    box.add(fitText(this.add.text(W / 2, 572, hintFor(this.def), { fontFamily: FONT, fontSize: "17px", color: "#ffffff", align: "center", wordWrap: { width: W - 90 }, lineSpacing: 3 }).setOrigin(0.5), W - 90, 72, 11));
    const more = this.add.text(W / 2, 636, "tap to carry on", { fontFamily: FONT, fontSize: "12px", color: "#9ab8d8" }).setOrigin(0.5).setAlpha(0);
    box.add(more);
    this.tweens.add({ targets: more, alpha: 1, delay: POPUP_ARM_MS, duration: 300 });
    const armAt = this.time.now + POPUP_ARM_MS;
    const carryOn = () => {
      if (this.time.now < armAt || !box.active || box.closing) return;
      box.closing = true;
      tick();
      this.tweens.add({ targets: box, alpha: 0, duration: 250, onComplete: () => { box.destroy(); then(); } });
    };
    dim.on("pointerdown", carryOn);
    this.cardKeys(box, carryOn);
  }

  update(time, delta) {
    if (!this.running || this.paused || this.ended || this.dialog) return;
    const dt = Math.min(delta, 50) / 1000;
    this.clock += dt;
    this.tick(dt, time);
  }

  // hooks (each game fills these in)
  build() {}
  start() {}
  tick() {}

  /** Heather's picture at x, y, fitted to size. */
  addHeather(x, y, size = 64) {
    this.heatherPlays = true; this.spectator?.destroy(); // (she's playing: she isn't watching too)
    return fit(this.add.image(x, y, this.heatherKey), size);
  }
  /** An emoji prop / obstacle / enemy as an image. */
  addEmoji(e, x, y, size = 48) { return fit(this.add.image(x, y, emojiTex(this, e, 96)), size); }

  /** n hearts at the top (Heather's). */
  addHearts(n = 3, y = 128) {
    this.heartsLeft = n;
    this.hearts = new Hearts(this, W / 2, y, n);
    this.hearts.icons.forEach((i) => i.setDepth(60).setFontSize(26));
    return this.hearts;
  }
  /** Lose a heart (returns true when none are left: and loses the game, with this message). */
  hurt(message = "The timeline slipped away…") {
    if (this.ended) return true;
    this.heartsLeft = Math.max(0, this.heartsLeft - 1);
    this.hearts?.set(this.heartsLeft);
    this.cameras.main.shake(140, 0.007);
    this.cameras.main.flash(120, 255, 60, 60);
    warn();
    if (this.heartsLeft <= 0) { this.lose(message); return true; }
    this.watcherSays(["Ouch!", "Careful!", "Eek!", "Shake it off!", "You've got this!"], "#ffd0c8");
    return false;
  }

  /** A big word that pops up in the middle and fades. */
  banner(text, { color = "#ffffff", size = 30, y = H / 2, ms = 900 } = {}) {
    const t = this.add.text(W / 2, y, text, { fontFamily: STORY_FONT, fontSize: `${size}px`, color, stroke: "#000", strokeThickness: 6, align: "center", wordWrap: { width: W - 30 } }).setOrigin(0.5).setDepth(900).setScale(0.4).setAlpha(0);
    this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 220, ease: "Back.easeOut" });
    this.tweens.add({ targets: t, alpha: 0, delay: ms, duration: 300, onComplete: () => t.destroy() });
    return t;
  }

  /** A progress bar near the top (0–1), e.g. distance or hits. */
  progressBar(y = 150, color = 0xffe680) {
    const g = this.add.graphics().setDepth(55);
    return (f) => {
      g.clear().fillStyle(0x000000, 0.55).fillRoundedRect(30, y - 7, W - 60, 14, 7)
        .fillStyle(color, 1).fillRoundedRect(32, y - 5, (W - 64) * clamp(f, 0, 1), 10, 5);
    };
  }

  /** Won: a cheer, then on through the story. */
  win(text = "Well done!") {
    if (this.ended) return;
    this.ended = true;
    this.running = false;
    trill();
    this.banner(text, { color: "#ffe680", size: 38, ms: 1100 });
    this.watcherSays(["YAY!!", "WOO-HOO!", "You did it!", "Amazing!"], "#fff2a8");
    // (a replay: a Multiversal Egg, and from BIRDS, FLOCKSEMBLE the Entity or a friend: Rift.js replayWon)
    const { egg } = replayWon(this.run, this.def);
    if (egg) this.time.delayedCall(700, () => this.banner("🥚 +1 Multiversal Egg!", { color: "#9be8ff", size: 22, ms: 1400, y: H / 2 + 70 }));
    this.time.delayedCall(egg ? 2300 : 1500, () => advance(this, this.run));
  }

  /** Lost: try again, or back to the hall. */
  lose(message = "The timeline slipped away…") {
    if (this.ended) return;
    this.ended = true;
    this.running = false;
    this.banner(message, { color: "#ff9a8a", size: 22, ms: 1100 });
    this.watcherSays(["Aww… again!", "So close!", "One more go!"], "#e8e0ff");
    this.time.delayedCall(1200, () => {
      if (!this.scene.isActive()) return;
      this.dialog = showDialog(this, {
        title: "Not this time…", message, replay: false, depth: 9000,
        titleStyle: { fontFamily: STORY_FONT, fontSize: "32px" },
        primary: { label: "↻ Try again", onPress: () => this.scene.restart(this.startData) },
        secondary: { label: "Back to the castle", onPress: () => this.scene.start("RiftHallScene") },
      });
    });
  }

  askQuit() {
    if (this.ended && !this.dialog) return this.scene.start("RiftHallScene");
    if (this.dialog) return;
    const wasPaused = this.paused;
    this.paused = true;
    this.dialog = confirmLeave(this, "The rift is still open… You'll start this game over next time.",
      () => { this.dialog = null; this.paused = wasPaused; },
      () => this.scene.start("RiftHallScene"));
    this.dialog.setDepth(9000);
  }

  /** Swipes and taps on the play area: onSwipe(dir) with dir = "left" | "right" | "up" | "down", onTap(pointer). */
  swipes({ onSwipe, onTap, top = 120 }) {
    let start = null;
    this.input.on("pointerdown", (p) => { if (p.y > top) start = { x: p.x, y: p.y, t: this.time.now }; });
    this.input.on("pointerup", (p) => {
      if (!start || this.paused || this.ended || !this.running) { start = null; return; }
      const dx = p.x - start.x, dy = p.y - start.y;
      const far = Math.hypot(dx, dy) > 28;
      if (far) onSwipe?.(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
      else onTap?.(p);
      start = null;
    });
    for (const [code, dir] of [["LEFT", "left"], ["RIGHT", "right"], ["UP", "up"], ["DOWN", "down"]]) bindKey(this, code, () => onSwipe?.(dir));
  }

  /** A key for this game (on a computer); see Keys.js. */
  bindKey(code, onDown, onUp) { return bindKey(this, code, onDown, onUp); }
  /** The arrows held down right now, as { x, y }. */
  arrowsHeld() { return arrowsHeld(this); }

  /** Big ← → (or any) buttons along the bottom. dirs: [[dir, glyph]]. onPress(dir). */
  buttons(dirs, onPress, { y = H - 66, size = 74 } = {}) {
    const gap = 12, left = W / 2 - (dirs.length * size + (dirs.length - 1) * gap) / 2 + size / 2;
    return dirs.map(([dir, glyph], k) => {
      const x = left + k * (size + gap);
      const bg = this.add.rectangle(x, y, size, size, 0xf2d16b).setStrokeStyle(3, 0x000000).setDepth(70).setInteractive({ useHandCursor: true });
      const t = this.add.text(x, y - 1, glyph, { fontFamily: FONT, fontSize: glyph.length > 2 ? "17px" : "36px", fontStyle: "bold", color: "#1d1a14" }).setOrigin(0.5).setDepth(71);
      bg.on("pointerdown", () => {
        if (this.paused || this.ended || !this.running) return;
        bg.setFillStyle(0xfff2a8); this.time.delayedCall(110, () => bg.setFillStyle(0xf2d16b));
        onPress(dir);
      });
      const code = { left: "LEFT", right: "RIGHT", up: "UP", down: "DOWN" }[dir];
      if (code) bindKey(this, code, () => { bg.setFillStyle(0xfff2a8); this.time.delayedCall(110, () => bg.setFillStyle(0xf2d16b)); onPress(dir); });
      return { dir, bg, t };
    });
  }

  ding() { chime(); }
  wait(ms) { return new Promise((r) => this.time.delayedCall(ms, r)); }
}
