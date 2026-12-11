// The shared frame of CastleCrawl's screens (the halls, the rooms, the tale):
// a title in the old storybook lettering, "‹ Quit" back to the level picker,
// hearts, the characters' pictures, and the win / lose hand-off to the run (Castle.js).

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { FONT, POPUP_ARM_MS, addButton, addHomeButton, confirmLeave, fitText, showDialog } from "../src/game/ui/Common.js";
import { miniBirdKey } from "../src/game/ui/SecretGames.js";
import { tick, trill } from "../src/game/ui/Sfx.js";
import { castleKey } from "./CastleArt.js";
import { castleItem, castleLevelInfo, levelInfo, levelStart, partyFor } from "./PackData.js";
import { coopFriend, isGuestPointer } from "../src/game/ui/Live.js";
import { getSettings } from "../src/game/ui/Settings.js";
import { advance, goTo } from "./Castle.js";
import { playJumpscare } from "../src/game/ui/Jumpscare.js";
import { recordPackWin } from "../src/game/ui/Secrets.js";

export const STORY_FONT = "Cinzel, Georgia, serif"; // (storybook capitals: easy to read, still a fairy tale)
/** Story text as it shows (it used to space out "W itch" for the old blackletter font; Cinzel needs nothing). */
export const storyWords = (text) => String(text ?? "");
export const SERIF = "Georgia, 'Times New Roman', serif";
export const PARCHMENT = "#f4e4c1";

/** The texture of a CastleCrawl character by its skin's slug (real picture or placeholder). */
export function charKey(scene, slug, fallback = "🐦") {
  const key = castleKey(slug);
  if (key && scene.textures.exists(key)) return key;
  const item = castleItem(slug);
  return miniBirdKey(scene, { emoji: item?.look?.[0] ?? fallback, tint: item?.look?.[1] ?? "#c8b8e8" });
}

/** An image of a character, fitted into size × size. */
export function addChar(scene, slug, x, y, size) {
  const img = scene.add.image(x, y, charKey(scene, slug));
  img.setScale(Math.min(size / img.width, size / img.height));
  return img;
}

export default class CastleBase extends Phaser.Scene {
  init(data) {
    this.run = data?.run ?? { step: 0, only: true };
    this.level = data?.level ?? 1;
    this.half = data?.half ?? 1;
    this.info = levelInfo(this.level);
    this.diff = castleLevelInfo(getSettings().castleLevel); // Canary … Cockatoo (PackData.js CASTLE_LEVELS)
    this.ended = false;
    this.paused = false;
    this.dialog = null;
    this.startData = data;
    this.resume = data?.resume ?? null; // (Try again: where to pick up, e.g. the wave you fell on)
    // Phaser reuses the scene object for every start: clear what a last visit left behind
    Object.assign(this, {
      running: false, started: false, combo: null, dragonDone: false, boss: null, bossBar: null, drag: null, choosing: false,
      inBook: false, turning: false, coverUp: false, tapNext: null, holding: false, placing: false, want: null, stageParts: [], friends: [], witch: null, extra: null,
    });
  }

  /** Background colour, the title, a smaller line, and ‹ Quit. */
  frame(title, { bg = 0x1a1424, color = PARCHMENT, sub = "" } = {}) {
    this.cameras.main.setBackgroundColor(bg);
    addHomeButton(this, () => this.askQuit(), "‹ Quit");
    // (the title sits under ‹ Quit, so a long one never runs into it)
    this.titleText = fitText(this.add.text(W / 2, 74, storyWords(title), { fontFamily: STORY_FONT, fontSize: "28px", color, stroke: "#000", strokeThickness: 4 }).setOrigin(0.5).setDepth(50), W - 30, 40, 16);
    this.subText = fitText(this.add.text(W / 2, 100, sub, { fontFamily: FONT, fontSize: "12px", color, align: "center" }).setOrigin(0.5).setAlpha(0.88).setDepth(50), W - 24, 18, 9);
    this.events.once("shutdown", () => { this.tweens.killAll(); this.time.removeAllEvents(); });
    // 🤝 playing together: in the rooms your friend is the floor's friendly helper (the halls give them a Heather instead)
    if (coopFriend() && !["CastleHallScene", "CastleTaleScene"].includes(this.scene.key)) this.addCoopHelper(coopFriend());
  }

  /**
   * Your friend, playing in your game, as the floor's friend (Ye Olde Blacksmith, the Baker, the Haunted Knight…):
   * they follow your friend's finger around the room and hop when they tap. Their taps play the room as usual.
   */
  addCoopHelper(friend) {
    const slug = this.info.friend ?? partyFor(this.level).friends.at(-1) ?? "blacksmith";
    const who = castleItem(slug)?.name ?? "a friend";
    const helper = addChar(this, slug, W - 46, H - 110, 58).setDepth(70).setAlpha(0.95);
    const tag = this.add.text(helper.x, helper.y + 36, friend.name, { fontFamily: FONT, fontSize: "12px", fontStyle: "bold", color: "#fff", backgroundColor: "#2f8a3acc", padding: { x: 5, y: 1 } }).setOrigin(0.5).setDepth(71);
    const goTo = (x, y, hop) => {
      // (beside the finger, never under it)
      const tx = Phaser.Math.Clamp(x + (x > W / 2 ? -44 : 44), 30, W - 30), ty = Phaser.Math.Clamp(y - 40, 130, H - 40);
      this.tweens.killTweensOf([helper, tag]);
      this.tweens.add({ targets: helper, x: tx, y: ty, duration: 160, ease: "Quad.easeOut" });
      this.tweens.add({ targets: tag, x: tx, y: ty + 36, duration: 160, ease: "Quad.easeOut" });
      if (hop) this.tweens.add({ targets: helper, scaleX: helper.scaleX * 1.15, scaleY: helper.scaleY * 1.15, duration: 90, yoyo: true });
      helper.setFlipX(tx > x);
    };
    this.input.on("pointerdown", (p) => { if (isGuestPointer(p)) goTo(p.x, p.y, true); });
    this.input.on("pointermove", (p) => { if (isGuestPointer(p) && p.isDown) goTo(p.x, p.y, false); });
    this.time.delayedCall(400, () => this.banner?.(`${friend.name} helpeth thee as ${who}!`, { size: 20, y: 300, ms: 1400, color: "#c8f0b8" }));
    this.coopHelper = helper;
  }

  /** A row of hearts (returns an updater). */
  addHearts(n, y = 122, x = W / 2) {
    // the level: Cockatiel has one fewer (never under 3); Cockatoo has 3 for the whole tower, carried in the run
    n = this.diff?.tower ? 3 : Math.max(3, n + (this.diff?.hearts ?? 0));
    const start = this.diff?.tower && this.run?.hearts > 0 ? Math.min(n, this.run.hearts) : n;
    this.heartsMax = n;
    this.heartsLeft = n;
    // each heart: an empty one, with a red one over it cropped to how full it is (half hearts: enemy hits)
    const heart = (k, color, depth) => this.add.text(x + (k - (n - 1) / 2) * 30, y, "♥", { fontFamily: FONT, fontSize: "26px", color, stroke: "#000", strokeThickness: 3 }).setOrigin(0.5).setDepth(depth);
    this.heartIcons = Array.from({ length: n }, (_, k) => heart(k, "#4a4034", 60));
    this.heartFills = Array.from({ length: n }, (_, k) => heart(k, "#e0485a", 61));
    this.setHearts(start);
    return (left) => this.setHearts(left);
  }

  setHearts(left) {
    this.heartsLeft = Math.max(0, Math.min(this.heartsMax, Math.round(left * 2) / 2));
    if (this.diff?.tower && this.run) this.run.hearts = this.heartsLeft; // (Cockatoo: on to the next room with what's left)
    this.heartFills?.forEach((t, k) => {
      if (!t.active) return;
      const fill = Math.max(0, Math.min(1, this.heartsLeft - k)); // 0, ½ or 1
      t.setVisible(fill > 0);
      if (fill >= 1) t.clearMask(); // (whole)
      else if (fill > 0) { // (half: only its left side shows)
        t.halfMask ??= this.make.graphics({ add: false }).fillStyle(0xffffff).fillRect(t.x - 20, t.y - 20, 20, 40).createGeometryMask();
        t.setMask(t.halfMask);
      }
    });
  }

  /** Lose a heart (n = 0.5: half a heart, for an enemy's hit). Returns true when none are left. */
  loseHeart(n = 1) {
    this.setHearts(this.heartsLeft - n);
    this.cameras.main.shake(140, 0.007);
    return this.heartsLeft <= 0;
  }

  /**
   * A countdown bar for timed arrow prompts (the dragon's strikes, the witch's locks).
   * start(seconds) restarts it; tick() returns true once time is up (once); stop() hides it.
   */
  addKeyTimer(x, y, w = 160) {
    const g = this.add.graphics().setDepth(81).setVisible(false);
    const t = { limit: 0, at: 0, live: false };
    t.start = (limit) => { t.limit = limit; t.at = this.time.now; t.live = true; g.setVisible(true); };
    t.stop = () => { t.live = false; g.setVisible(false); };
    t.tick = () => {
      if (!t.live) return false;
      const left = Math.max(0, 1 - (this.time.now - t.at) / (t.limit * 1000));
      g.clear().fillStyle(0x000000, 0.55).fillRoundedRect(x - w / 2 - 2, y - 6, w + 4, 12, 6)
        .fillStyle(left > 0.35 ? 0xfff2a8 : 0xff6a4a, 1).fillRoundedRect(x - w / 2, y - 4, w * left, 8, 4);
      if (left > 0) return false;
      t.stop();
      return true;
    };
    return t;
  }

  /** A big word that pops up in the middle and fades. */
  banner(text, { color = "#ffffff", size = 34, y = H / 2, ms = 900, font = STORY_FONT } = {}) {
    const t = this.add.text(W / 2, y, font === STORY_FONT ? storyWords(text) : text, {
      fontFamily: font, fontSize: `${size}px`, color, stroke: "#000", strokeThickness: 6, align: "center", wordWrap: { width: W - 30 },
    }).setOrigin(0.5).setDepth(900).setScale(0.4).setAlpha(0);
    this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 220, ease: "Back.easeOut" });
    this.tweens.add({ targets: t, alpha: 0, delay: ms, duration: 300, onComplete: () => t.destroy() });
    return t;
  }

  /** The room (or hall) is won: a cheer, then on through the tale. opts go to advance (room: true for a room game). */
  victory(text = "Huzzah!", opts = {}) {
    if (this.ended) return;
    this.ended = true;
    recordPackWin(this); // (a win: the losses that anger Hateful Heather start over)
    trill();
    this.banner(text, { color: "#ffe680", size: 40, ms: 1100 });
    this.time.delayedCall(1500, () => advance(this, this.run, opts));
  }

  /** Lost: try again, or back to the level picker. */
  defeat(message = "Thou hast fallen… but a true knight riseth again.") {
    if (this.ended) return;
    this.ended = true;
    let resume = null;
    try { resume = this.resumePoint?.() ?? null; } catch (e) { console.error(e); }
    // Cockatoo: out of the tower's hearts → this floor from its start, with 3 fresh hearts
    const towerOut = this.diff?.tower && this.heartsMax && this.heartsLeft <= 0;
    const again = towerOut
      ? (this.run?.only ? { label: "⚔️ Try again", onPress: () => this.scene.restart({ ...this.startData, run: { ...this.run, hearts: 3 }, resume: null }) }
        : { label: `⚔️ Start Level ${this.level} again`, onPress: () => goTo(this, { step: levelStart(this.level), hearts: 3 }) })
      : null;
    // (a hall / room with waves picks up where you fell: resumePoint() → { at, label }, read back in create() from this.resume)
    const retry = again?.onPress ?? (() => this.scene.restart({ ...this.startData, resume: resume?.at ?? null }));
    const leave = () => this.scene.start("CastleScene");
    // the room's own words first, then "you've angered her…" and Hateful Heather, like every base game
    // (the 5th loss in a row → her battle). Its Try again picks up where the Alas! card would have.
    this.banner(message, { color: "#ff9a8a", size: 22, ms: 1200 });
    this.time.delayedCall(1300, () => {
      if (!this.scene.isActive()) return;
      this.dialog = showDialog(this, {
        title: "Alas!", message, replay: false, depth: 9000,
        titleStyle: { fontFamily: STORY_FONT, fontSize: "40px" },
        primary: again ?? { label: resume?.label ? `⚔️ Try again from ${resume.label}` : "⚔️ Try again", onPress: retry },
        secondary: { label: "Leave the castle", onPress: leave },
      });
      playJumpscare(this, { onRetry: retry, onHome: leave });
    });
  }

  askQuit() {
    if (this.ended && !this.dialog) return this.scene.start("CastleScene");
    if (this.dialog) return;
    this.paused = true;
    this.dialog = confirmLeave(this, "The princess awaiteth thee… Thy progress on this floor will be lost.",
      () => { this.dialog = null; this.paused = false; },
      () => this.scene.start("CastleScene"));
    this.dialog.setDepth(9000);
  }

  wait(ms) {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  /**
   * Four big arrow buttons (← ↑ ↓ →) along the bottom, for the key-combo
   * fights. onPress(dir) with dir = "left" | "up" | "down" | "right".
   * (A keyboard's arrow keys work too, on a computer.) Returns { setVisible, flash }.
   */
  addArrowPad(y, onPress) {
    const dirs = [["left", "←"], ["up", "↑"], ["down", "↓"], ["right", "→"]];
    const size = 78, gap = 12, left = W / 2 - (dirs.length * size + (dirs.length - 1) * gap) / 2 + size / 2;
    const parts = [];
    const buttons = {};
    dirs.forEach(([dir, glyph], k) => {
      const x = left + k * (size + gap);
      const g = this.add.graphics().setDepth(70);
      const draw = (lit) => {
        g.clear();
        g.fillStyle(0x000000, 0.3).fillRoundedRect(x - size / 2, y - size / 2 + 4, size, size, 16);
        g.fillStyle(lit ? 0xfff2a8 : 0xf2d16b, 1).fillRoundedRect(x - size / 2, y - size / 2, size, size, 16);
        g.lineStyle(3, 0x000000, 1).strokeRoundedRect(x - size / 2, y - size / 2, size, size, 16);
      };
      draw(false);
      const t = this.add.text(x, y - 2, glyph, { fontFamily: FONT, fontSize: "40px", fontStyle: "bold", color: "#1d1a14" }).setOrigin(0.5).setDepth(71);
      const z = this.add.zone(x, y, size + gap, size + 10).setInteractive().setDepth(72);
      z.on("pointerdown", () => { draw(true); this.time.delayedCall(110, () => draw(false)); onPress(dir); });
      buttons[dir] = draw;
      parts.push(g, t, z);
    });
    const keys = { LEFT: "left", UP: "up", DOWN: "down", RIGHT: "right" };
    const onKey = (e) => { const dir = keys[e.key?.replace("Arrow", "").toUpperCase()]; if (dir) { buttons[dir](true); this.time.delayedCall(110, () => buttons[dir](false)); onPress(dir); } };
    this.input.keyboard?.on("keydown", onKey);
    return {
      setVisible: (on) => parts.forEach((p) => { p.setVisible(on); if (p.input) p.input.enabled = on; }),
      destroy: () => { parts.forEach((p) => p.destroy()); this.input.keyboard?.off("keydown", onKey); },
    };
  }

  /** A "Continue ›" button that does fn (pop-ups and talking). */
  continueButton(x, y, label, fn, depth = 800) {
    return addButton(this, x, y, label, () => { tick(); fn(); }, { primary: true, armDelay: POPUP_ARM_MS }).setDepth(depth);
  }
}

export const ARROWS = { left: "←", up: "↑", down: "↓", right: "→" };
export const DIRS = ["left", "up", "down", "right"];
