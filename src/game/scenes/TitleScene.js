// The start-up title screen: "Falling Feathers", Heather, ▶ Play (the game menu) and
// ⚡ Quick shuffle (all games) in the middle, a row of tiles along the bottom —
// 🐦 Aviary, 👥 Friends, 🛒 Shop (the packs: BIRDSSEED/ShopScene.js), ⚙ Settings —
// and a small 👤 Account button beside Quick shuffle (scenes/FriendsScene.js).
// Easter egg: press and hold an empty part of the screen (or hold Space) for 5 seconds.
// Every so often, Heather flashes into a red-filtered angry Heather for a moment.
// Supporters also see "Happy" turn into a pretty pink "Grateful" now and then.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH, GAME_HEIGHT } from "../config.js";
import { FONT, addButton } from "../ui/Common.js";
import { BACKDROP_COLORS, addPastelBackdrop, currentBackdropColor, tone } from "../ui/Backdrop.js";
import { openSettingsPanel } from "../ui/SettingsPanel.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { hideHatefulHeatherEgg, showHatefulHeatherEgg } from "../ui/Jumpscare.js";
import { unlockSecret } from "../ui/Secrets.js";
import { addHomeBirds, titleHeatherKey } from "../ui/HomeBirds.js";
import { whenArtReady } from "../ui/Loading.js";
import { scaryMusic } from "../ui/Music.js";
import { isSupporter } from "../ui/Supporter.js";

const EGG_HOLD_MS = 5000; // hold this long (finger or Space) for the easter egg

// Angry flash: at a random moment, Heather swaps to angry Heather (red) for a moment
const FLASH_EVERY_MIN = 8000; // ms between flashes: at least…
const FLASH_EVERY_RANGE = 12000; // …plus up to this much more
const FLASH_LENGTH = 2000; // how long she stays angry
const HEATHER_SIZE = 170;

// "With Happy Heather": fancy but readable script (Pacifico); "HATEFUL" in the scary font
const SCRIPT_STYLE = {
  fontFamily: '"Pacifico", cursive', fontSize: "26px", color: COLORS.ink,
  stroke: "#ffffff", strokeThickness: 5, padding: { x: 6, y: 8 },
};
// Supporters: "Grateful" (pretty pink script with a warm glow) every so often
const GRATEFUL_STYLE = {
  fontFamily: '"Pacifico", cursive', fontSize: "28px", color: "#e0528f",
  stroke: "#fff4d6", strokeThickness: 6, padding: { x: 6, y: 8 },
  shadow: { offsetX: 0, offsetY: 0, color: "#f2c14e", blur: 12, stroke: true, fill: false },
};
const GRATEFUL_EVERY_MIN = 7000; // ms between "Grateful"s: at least…
const GRATEFUL_EVERY_RANGE = 8000; // …plus up to this much more
const GRATEFUL_LENGTH = 3200;
const HATEFUL_STYLE = {
  fontFamily: '"Creepster", fantasy', fontSize: "34px", color: "#c4121a",
  stroke: "#000000", strokeThickness: 4, padding: { x: 6, y: 6 },
};

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super("TitleScene");
  }

  create() {
    const cx = GAME_WIDTH / 2;
    addPastelBackdrop(this);

    // Feathers drifting down behind everything
    this.feathers = Array.from({ length: 16 }, () => ({
      x: Math.random() * GAME_WIDTH,
      y: Math.random() * GAME_HEIGHT,
      speed: 20 + Math.random() * 30,
      sway: Math.random() * Math.PI * 2,
      size: 14 + Math.random() * 16,
      color: BACKDROP_COLORS[Math.floor(Math.random() * BACKDROP_COLORS.length)].color,
    }));
    this.featherLayer = this.add.graphics();
    // …and your other pet birds floating around (one of each kind; ui/HomeBirds.js)

    // Title
    this.title = this.add.text(cx, 150, "Falling\nFeathers", {
      fontFamily: FONT, fontSize: "56px", fontStyle: "bold", color: COLORS.ink,
      align: "center", lineSpacing: -6, stroke: "#ffffff", strokeThickness: 8,
    }).setOrigin(0.5);
    // your pet birds fly by in lanes above the title and below the buttons, behind everything
    addHomeBirds(this, { width: GAME_WIDTH, below: this.title });
    // "With Happy Heather" — during an angry flash, "Happy" becomes a red, scary "HATEFUL"
    this.subtitle = {
      left: this.add.text(0, 266, "With", SCRIPT_STYLE).setOrigin(0, 0.5),
      word: this.add.text(0, 266, "Happy", SCRIPT_STYLE).setOrigin(0, 0.5),
      right: this.add.text(0, 266, "Heather", SCRIPT_STYLE).setOrigin(0, 0.5),
    };
    this.setSubtitleWord(false);

    // Heather, bobbing gently (whichever Heather you picked in the Aviary; ui/HomeBirds.js)
    this.heather = this.add.image(cx, 400, titleHeatherKey(this));
    this.heather.setScale(Math.min(HEATHER_SIZE / this.heather.width, HEATHER_SIZE / this.heather.height));

    // …and the angry Heather she sometimes flashes into: red-tinted, with an
    // additive copy on top for a blown-out, over-exposed look
    this.angry = this.add.container(cx, 400).setVisible(false);
    this.angry.add(this.add.image(0, 0, "angry-heather").setDisplaySize(HEATHER_SIZE * 1.15, HEATHER_SIZE * 1.15).setTint(0xff2020));
    this.angry.add(this.add.image(0, 0, "angry-heather").setDisplaySize(HEATHER_SIZE * 1.15, HEATHER_SIZE * 1.15)
      .setTint(0xff7070).setBlendMode("ADD").setAlpha(0.55));
    this.scheduleAngryFlash();
    if (isSupporter()) this.scheduleGrateful();

    // Buttons: the two ways to play, big and in the middle…
    addButton(this, cx, 560, "▶  Play", () => whenArtReady(this, () => this.scene.start("HomeScene")), { primary: true, fontSize: 30, padY: 16, width: 280 });
    // ⚡ Quick shuffle, with a small 👤 Account button beside it (the two together span Play's width)
    const rowL = cx - 140, accW = 52, qsW = 280 - accW - 8;
    const qs = addButton(this, rowL + qsW / 2, 640, "⚡ Quick shuffle", () => whenArtReady(this, () => startQuickGame(this, "all")), { fontSize: 22, padY: 13, width: qsW, bold: true });
    this.add.text(rowL + qsW / 2, 682, "All games, back to back", { fontFamily: FONT, fontSize: "13px", color: COLORS.inkSoft }).setOrigin(0.5);
    // 👤 Account (scenes/FriendsScene.js, Me tab)
    this.accountButton = this.add.text(cx + 140 - accW / 2, 640, "👤", {
      fontFamily: FONT, fontSize: "24px", color: COLORS.text, backgroundColor: "#3a3226", fixedWidth: accW, fixedHeight: qs.height, align: "center",
      padding: { y: Math.max(0, (qs.height - 30) / 2) },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true })
      .onTap(() => whenArtReady(this, () => this.scene.start("FriendsScene", { back: "TitleScene", tab: "me" })));
    // …and everything else in one row of tiles along the bottom
    this.addTileRow(772, [
      ["🐦", "Aviary", () => whenArtReady(this, () => this.scene.start("AviaryScene", { back: "TitleScene" }))],
      ["👥", "Friends", () => whenArtReady(this, () => this.scene.start("FriendsScene", { back: "TitleScene", tab: "friends" }))],
      ["🛒", "Shop", () => whenArtReady(this, () => this.scene.start("ShopScene", { back: "TitleScene" }))], // (the packs: BIRDSSEED/ShopScene.js)
      ["⚙", "Settings", () => openSettingsPanel(this)],
    ]);
    this.setUpEasterEgg();
    // Leaving mid-flash: let go of the scary music
    this.events.once("shutdown", () => scaryMusic(false, "flash"));
  }

  /** A row of square tiles (an emoji over a label), evenly across the bottom of the screen. */
  addTileRow(y, tiles) {
    const side = 16, gap = 10, w = (GAME_WIDTH - side * 2 - gap * (tiles.length - 1)) / tiles.length, h = 76;
    tiles.forEach(([emoji, label, onPress], i) => {
      const x = side + i * (w + gap) + w / 2;
      const g = this.add.graphics().setDepth(5);
      g.fillStyle(0x000000, 0.18).fillRoundedRect(x - w / 2, y - h / 2 + 4, w, h, 16); // (a soft shadow)
      g.fillStyle(0x3a3226, 1).fillRoundedRect(x - w / 2, y - h / 2, w, h, 16);
      this.add.text(x, y - 13, emoji, { fontFamily: FONT, fontSize: "28px", padding: { x: 2, y: 4 } }).setOrigin(0.5).setDepth(6);
      this.add.text(x, y + 22, label, { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: COLORS.text }).setOrigin(0.5).setDepth(6);
      this.add.zone(x, y, w, h).setDepth(7).setInteractive({ useHandCursor: true }).onTap(onPress);
    });
  }

  // ---------- angry flash ----------

  scheduleAngryFlash() {
    this.time.delayedCall(FLASH_EVERY_MIN + Math.random() * FLASH_EVERY_RANGE, () => this.angryFlash());
  }

  /** Swap to angry Heather for a moment — with a couple of flickers in and out — then back. The music turns scary while she's there. */
  angryFlash() {
    scaryMusic(true, "flash");
    const show = (angry) => {
      this.angry.setVisible(angry);
      this.heather.setVisible(!angry);
      this.setSubtitleWord(angry);
    };
    // flicker in: angry, normal, angry…
    const steps = [[0, true], [70, false], [140, true]];
    // …hold, then flicker out: normal, angry, normal
    const end = FLASH_LENGTH;
    steps.push([end - 140, false], [end - 70, true], [end, false]);
    for (const [at, angry] of steps) this.time.delayedCall(at, () => show(angry));
    this.time.delayedCall(end, () => scaryMusic(false, "flash"));
    this.time.delayedCall(end + 10, () => this.scheduleAngryFlash());
  }

  // ---------- supporters: "Grateful" Heather ----------

  scheduleGrateful() {
    this.time.delayedCall(GRATEFUL_EVERY_MIN + Math.random() * GRATEFUL_EVERY_RANGE, () => this.gratefulFlash());
  }

  /** "Happy" fades into a pink "Grateful" for a few seconds, then back (never during an angry flash). */
  gratefulFlash() {
    const { word } = this.subtitle;
    if (this.angry.visible) return this.scheduleGrateful();
    const swap = (mode, then) => this.tweens.add({ targets: word, alpha: 0, duration: 260, ease: "Sine.easeIn", onComplete: () => {
      if (!this.angry.visible) this.setSubtitleWord(mode); // (an angry flash wins)
      this.tweens.add({ targets: word, alpha: 1, duration: 360, ease: "Sine.easeOut", onComplete: then });
    } });
    swap("grateful", () => this.time.delayedCall(GRATEFUL_LENGTH, () => swap(this.angry.visible ? "hateful" : false, () => this.scheduleGrateful())));
  }

  /** "Happy" (script) normally; "HATEFUL" (red, scary font) while she's angry; "Grateful" (pink script) for supporters now and then. Keeps the line centred. */
  setSubtitleWord(mode) {
    const { left, word, right } = this.subtitle;
    if (mode === true || mode === "hateful") word.setText("HATEFUL").setStyle(HATEFUL_STYLE).setAlpha(1);
    else if (mode === "grateful") word.setText("Grateful").setStyle(GRATEFUL_STYLE);
    else word.setText("Happy").setStyle(SCRIPT_STYLE);
    const gap = 5; // small, since each word already has a little padding (and script letters lean)
    const total = left.width + gap + word.width + gap + right.width;
    let x = GAME_WIDTH / 2 - total / 2;
    left.setX(x);
    x += left.width + gap;
    word.setX(x);
    x += word.width + gap;
    right.setX(x);
  }

  update(time, delta) {
    // Easter egg: Space held long enough → red, shaking hateful Heather (until it's let go)
    if (this.spaceHeldSince !== null && !this.eggOn && this.time.now - this.spaceHeldSince >= EGG_HOLD_MS) {
      this.eggOn = showHatefulHeatherEgg(this);
      if (this.eggOn) unlockSecret("secret:hateful-heather"); // she drops a secret bird
    }

    const dt = Math.min(delta, 50) / 1000;
    this.heather.y = 400 + Math.sin(time / 600) * 10;
    this.heather.setAngle(Math.sin(time / 900) * 4);
    // Angry Heather follows the same bob, with a nervous jitter
    this.angry.setPosition(this.heather.x + (Math.random() * 2 - 1) * 3, this.heather.y + (Math.random() * 2 - 1) * 3);
    this.angry.setAngle(this.heather.angle + (Math.random() * 2 - 1) * 2);

    // Feathers (one that matches the background colour exactly is drawn darker, so it still shows)
    const g = this.featherLayer;
    g.clear();
    const bg = currentBackdropColor();
    for (const f of this.feathers) {
      f.y += f.speed * dt;
      f.sway += dt;
      if (f.y > GAME_HEIGHT + 20) {
        f.y = -20;
        f.x = Math.random() * GAME_WIDTH;
      }
      const x = f.x + Math.sin(f.sway) * 18;
      g.fillStyle(f.color === bg ? tone(f.color, 0.6) : f.color, 0.9);
      g.fillEllipse(x, f.y, f.size * 0.38, f.size);
      g.lineStyle(1.5, 0x3d3529, 0.35);
      g.strokeEllipse(x, f.y, f.size * 0.38, f.size);
      g.lineStyle(1.2, 0xffffff, 0.9);
      g.lineBetween(x, f.y - f.size * 0.45, x, f.y + f.size * 0.5);
    }
  }

  // ---------- easter egg ----------

  /**
   * Hold Space for 5 seconds: hateful Heather appears with a red filter over
   * her and stays until Space is let go. (Switching windows or leaving this
   * screen ends it too, so she can never get stuck on screen.)
   */
  setUpEasterEgg() {
    this.spaceHeldSince = null;
    this.eggOn = false;
    this.eggTouch = null;

    // Phones: press and hold on an empty part of the screen (not a button)
    this.input.on("pointerdown", (p, over) => {
      if (over.length) return; // a button
      this.eggTouch = { x: p.x, y: p.y };
      this.spaceHeldSince ??= this.time.now;
    });
    this.input.on("pointermove", (p) => {
      // sliding the finger away cancels it (only before she appears)
      if (this.eggTouch && !this.eggOn && Math.hypot(p.x - this.eggTouch.x, p.y - this.eggTouch.y) > 24) this.endEasterEgg();
    });
    const letGo = () => { if (this.eggTouch) this.endEasterEgg(); };
    this.input.on("pointerup", letGo);
    this.input.on("pointerupoutside", letGo);
    // she covers the game with an HTML overlay, so also listen on the page
    document.addEventListener("touchend", letGo);
    document.addEventListener("touchcancel", letGo);
    document.addEventListener("mouseup", letGo);

    // Keyboards: hold Space
    const key = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    key?.on("down", () => { this.spaceHeldSince ??= this.time.now; });
    key?.on("up", () => this.endEasterEgg());
    const onBlur = () => this.endEasterEgg();
    window.addEventListener("blur", onBlur);
    this.events.once("shutdown", () => {
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("touchend", letGo);
      document.removeEventListener("touchcancel", letGo);
      document.removeEventListener("mouseup", letGo);
      this.endEasterEgg();
    });
  }

  endEasterEgg() {
    this.spaceHeldSince = null;
    this.eggTouch = null;
    if (this.eggOn) {
      hideHatefulHeatherEgg();
      this.eggOn = false;
    }
  }
}
