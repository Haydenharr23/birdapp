// Color Flock — get Heather onto the announced colour before the timer runs
// out; every other tile falls into the clouds. Arrow keys / WASD, or tap a tile
// to hop there. The rules live in logic/ColorFlock.js.

import Phaser from "phaser";
import { COLORS as UI, GAME_WIDTH } from "../config.js";
import {
  BIRDMANTHA_COLORS, CASTLE_COLORS, COLORS, GRID, MUSIC_COLORS, NIGHT_COLORS, STARRY_COLORS, STORM_SIZE, WAVES_TO_WIN, addFriend, createGame, inStorm, pickBolt, pickStorm, removeFriend, setFriendTarget, setMoveTarget, step, strikeTile,
} from "../logic/ColorFlock.js";
import { FONT, addHomeButton, confirmLeave, showDialog } from "../ui/Common.js";
import { feedbackCorrect } from "../ui/Feedback.js";
import { playJumpscare } from "../ui/Jumpscare.js";
import { addPastelBackdrop } from "../ui/Backdrop.js";
import { getSettings, setSetting } from "../ui/Settings.js";
import { levelOf, tierOf } from "../logic/Difficulty.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { chime, chirp, tock, whoosh } from "../ui/Sfx.js";
import { earnPoints, payoutText } from "../ui/Points.js";
import { fitPiece, pieceKey } from "../ui/Pieces.js";
import { addPlayers } from "../ui/Players.js";
import { mapFor, onCastleMap, onMusicMap } from "../ui/Maps.js";
import { Hearts, feedbackWrong } from "../ui/Feedback.js";
import { titleHeatherKey } from "../ui/HomeBirds.js";
import { miniBirdKey, secretLost, secretWon } from "../ui/SecretGames.js";
import { secretGameWanted, triggerSecretGame } from "../ui/SecretHook.js";
import { boom, zap } from "../ui/Sfx.js";
import { coopFriend, isGuestPointer } from "../ui/Live.js";
import { avatarKey } from "../ui/Friends.js";

// Storms (Cockatiel, Cockatoo, and both secret mini-games): a cloud gathers over a 3×3 patch, then strikes.
export const STORM_WARN = 1.8; // s of warning before it strikes
// Cockatiel's storms are gentler: more warning, and further apart (STORM_GAP)
const STORM_WARN_BY = { hard: 2.4, electtrunks: 2.3 };
const STORM_GAP = { hard: [6, 3], hardcore: [4, 3], electtrunks: [5, 3] }; // s until the next storm: base + random up to
export const ZAPS_FOR_ELECTTRUNKS = 3; // zapped this many storms in a row (Cockatiel or Cockatoo) → ElectTrunks
// Lightning bolts (the secret mini-games): a glow on the tile, then the tile drops.
const BOLT_WARN = 0.95;

const T = 42; // tile width on screen
const TOP_H = 36; // tile top-face height (squashed a little for a tilted view)
const SIDE = 7; // tile thickness
const LEFT = (GAME_WIDTH - GRID * T) / 2;
const TOP = 350; // (room above the floor for TreeTrunks to perch, big)
const SKY_TOP = 196;

// ---- art: one tile per colour, each with its own pattern ----
export function buildColorFlockTextures(scene, palette = COLORS, prefix = "cf-tile-") {
  palette.forEach((col, i) => {
    const key = `${prefix}${i}`;
    if (scene.textures.exists(key)) return;
    const W = 64, H = 54, S = 11;
    const tex = scene.textures.createCanvas(key, W, H + S);
    const ctx = tex.getContext();
    const hex = `#${col.hex.toString(16).padStart(6, "0")}`;
    const dark = `#${Phaser.Display.Color.IntegerToColor(col.hex).darken(30).color.toString(16).padStart(6, "0")}`;
    // side
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.roundRect(1, 6, W - 2, H + S - 7, 8); ctx.fill();
    // top face
    ctx.fillStyle = hex;
    ctx.beginPath(); ctx.roundRect(1, 1, W - 2, H - 2, 8); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.roundRect(1, 1, W - 2, H - 2, 8); ctx.clip();
    ctx.fillStyle = "rgba(255,255,255,0.42)";
    ctx.strokeStyle = "rgba(255,255,255,0.42)";
    ctx.lineWidth = 4;
    switch (col.pattern) {
      case "dots":
        for (let x = 10; x < W; x += 16) for (let y = 10; y < H; y += 16) { ctx.beginPath(); ctx.arc(x + ((y / 16) % 2) * 8, y, 3.5, 0, Math.PI * 2); ctx.fill(); }
        break;
      case "stripes":
        for (let x = -H; x < W; x += 14) { ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + H, 0); ctx.stroke(); }
        break;
      case "checks":
        for (let x = 0; x < W; x += 16) for (let y = 0; y < H; y += 16) if (((x + y) / 16) % 2 === 0) ctx.fillRect(x, y, 16, 16);
        break;
      case "waves":
        for (let y = 10; y < H; y += 14) {
          ctx.beginPath();
          for (let x = 0; x <= W; x += 4) ctx.lineTo(x, y + Math.sin(x / 6) * 3);
          ctx.stroke();
        }
        break;
      case "stars":
        for (const [x, y] of [[16, 15], [46, 14], [31, 34], [12, 44], [52, 42]]) {
          ctx.beginPath();
          for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5; const r = k % 2 ? 2.5 : 6; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
          ctx.closePath(); ctx.fill();
        }
        break;
      case "diamonds":
        for (let x = 8; x < W; x += 16) for (let y = 9; y < H; y += 18) {
          ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 6); ctx.lineTo(x - 5, y); ctx.closePath(); ctx.fill();
        }
        break;
      // 🎵 Music Hall patterns
      case "notes":
        for (const [x, y] of [[14, 20], [40, 14], [26, 42], [52, 40]]) {
          ctx.beginPath(); ctx.ellipse(x, y, 5, 3.8, -0.4, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(x + 3.5, y - 13, 2, 13); ctx.fillRect(x + 3.5, y - 13, 6, 2.5);
        }
        break;
      case "keys":
        for (let x = 4; x < W; x += 12) ctx.fillRect(x, 0, 2, H);
        for (let x = 12; x < W; x += 12) if ((x / 12) % 7 !== 3 && (x / 12) % 7 !== 0) ctx.fillRect(x - 3, 0, 6, H * 0.55);
        break;
      case "vinyl":
        for (const [x, y] of [[18, 16], [46, 38]]) {
          ctx.lineWidth = 2;
          for (const r of [5, 9, 13]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); }
          ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
        }
        break;
      case "eq":
        [14, 30, 22, 40, 18, 34, 26].forEach((h, k) => ctx.fillRect(4 + k * 8.5, H - 4 - h, 5, h));
        break;
      case "bolts":
        for (const [x, y] of [[16, 8], [44, 6], [30, 30]]) {
          ctx.beginPath(); ctx.moveTo(x + 4, y); ctx.lineTo(x - 4, y + 12); ctx.lineTo(x + 1, y + 12); ctx.lineTo(x - 3, y + 22); ctx.lineTo(x + 7, y + 9); ctx.lineTo(x + 2, y + 9); ctx.closePath(); ctx.fill();
        }
        break;
      case "sound":
        ctx.lineWidth = 3;
        for (const [x, y] of [[10, 18], [34, 40]]) for (const r of [6, 12, 18]) { ctx.beginPath(); ctx.arc(x, y, r, -0.7, 0.7); ctx.stroke(); }
        break;
      // 🏰 Castle patterns
      case "hearts":
        for (const [x, y] of [[16, 16], [46, 14], [30, 38], [56, 42], [6, 42]]) {
          ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.bezierCurveTo(x - 9, y - 1, x - 4, y - 8, x, y - 3); ctx.bezierCurveTo(x + 4, y - 8, x + 9, y - 1, x, y + 6); ctx.fill();
        }
        break;
      case "shields":
        for (const [x, y] of [[18, 10], [46, 10], [32, 32]]) {
          ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x + 8, y); ctx.lineTo(x + 8, y + 8); ctx.quadraticCurveTo(x + 8, y + 16, x, y + 20); ctx.quadraticCurveTo(x - 8, y + 16, x - 8, y + 8); ctx.closePath(); ctx.fill();
        }
        break;
      case "crowns":
        for (const [x, y] of [[18, 20], [46, 38]]) {
          ctx.beginPath(); ctx.moveTo(x - 11, y + 6); ctx.lineTo(x - 11, y - 6); ctx.lineTo(x - 5, y); ctx.lineTo(x, y - 9); ctx.lineTo(x + 5, y); ctx.lineTo(x + 11, y - 6); ctx.lineTo(x + 11, y + 6); ctx.closePath(); ctx.fill();
        }
        break;
      case "leaves":
        for (const [x, y, a] of [[14, 14, 0.6], [44, 16, -0.6], [28, 38, 0.4], [54, 42, -0.3], [6, 42, -0.8]]) { ctx.beginPath(); ctx.ellipse(x, y, 8, 3.5, a, 0, Math.PI * 2); ctx.fill(); }
        break;
      case "gems":
        for (const [x, y] of [[16, 14], [46, 14], [30, 36], [56, 40], [4, 38]]) {
          ctx.beginPath(); ctx.moveTo(x - 7, y - 2); ctx.lineTo(x - 4, y - 6); ctx.lineTo(x + 4, y - 6); ctx.lineTo(x + 7, y - 2); ctx.lineTo(x, y + 7); ctx.closePath(); ctx.fill();
        }
        break;
      case "bricks":
        ctx.lineWidth = 2.5;
        for (let row = 0, y = 12; y < H; row++, y += 12) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
          for (let x = (row % 2) * 10; x < W; x += 20) { ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x, y); ctx.stroke(); }
        }
        break;
      default: break;
    }
    ctx.restore();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath(); ctx.roundRect(1, 1, W - 2, H - 2, 8); ctx.stroke();
    tex.refresh();
  });
}

export default class ColorFlockScene extends Phaser.Scene {
  constructor() {
    super("ColorFlockScene");
  }

  init(data) {
    this.quick = data?.quick ?? null;
    // a secret mini-game (ui/SecretGames.js): "birdmantha" (BirdMantha's storm, from "twin")
    // or "electtrunks" (zapped 3 storms in a row on Cockatiel or Cockatoo)
    this.secret = data?.secret ?? null;
    this.secretGame = this.secret ? data?.secretGame ?? (this.secret === "birdmantha" ? "birdmantha" : "treetrunks") : null;
  }

  create() {
    if (this.secret !== "birdmantha") addPlayers(this, "colorflock", { heather: [70, 846, 140] }); // Heather playing along (TreeTrunks is on the board, so no watcher)
    addPastelBackdrop(this);
    // the map (ui/Maps.js): Starry Night has its own colours and a night sky.
    // The secret mini-games have their own: BirdMantha's dark greens, reds and purples; ElectTrunks' night colours.
    this.map = this.secret ? "night" : mapFor("colorflock");
    // every map has its own tile colours: the 🎵 Music Hall and 🏰 Castle (which play on the Sky look) too
    const hall = this.secret ? null : onMusicMap("colorflock") ? "music" : onCastleMap("colorflock") ? "castle" : null;
    this.palette = this.secret === "birdmantha" ? BIRDMANTHA_COLORS : this.secret ? NIGHT_COLORS : this.map === "starry" ? STARRY_COLORS
      : hall === "music" ? MUSIC_COLORS : hall === "castle" ? CASTLE_COLORS : COLORS;
    this.tilePrefix = this.secret === "birdmantha" ? "cf-bm-" : this.secret ? "cf-night-" : this.map === "starry" ? "cf-star-"
      : hall === "music" ? "cf-music-" : hall === "castle" ? "cf-castle-" : "cf-tile-";
    buildColorFlockTextures(this, this.palette, this.tilePrefix);
    // (the secret storms play on Hard timing: storms, bolts, rain and wind on top made Hardcore near impossible;
    // ElectTrunks' night storm is gentler still, on Normal timing)
    this.level = this.secret === "birdmantha" ? "hard" : this.secret ? "normal" : levelOf(getSettings().colorFlockLevel);
    // storms: Cockatiel, Cockatoo and the secret mini-games; bolts + rain: the secret mini-games
    this.storms = this.level === "hard" || this.level === "hardcore" || !!this.secret;
    this.stormKind = this.secret === "electtrunks" ? "electtrunks" : this.secret ? "hardcore" : this.level;
    this.bolts = !!this.secret;
    this.storm = null; // { r, c, left, gfx }
    this.bolt = null; // { r, c, left, glow }
    this.nextStorm = 4;
    this.nextBolt = 2.5;
    this.zapsInARow = 0;
    this.state = createGame({ level: this.level });
    this.ended = false;
    this.falling = false; // the scene object is reused on restart, so reset it here
    this.friendBird = this.friendShadow = this.friendTag = null; // 🤝 your friend's bird (playing together)
    this.friendMoving = false;
    this.dropFriendFell = false;
    this.dialog = null;
    this.paused = false;
    this.started = false;

    this.drawSky();

    // Tiles (drawn back row first so nearer rows overlap them)
    this.tiles = [];
    for (let r = 0; r < GRID; r++) {
      this.tiles.push([]);
      for (let c = 0; c < GRID; c++) {
        const img = this.add.image(LEFT + c * T + T / 2, TOP + r * TOP_H, `${this.tilePrefix}0`).setOrigin(0.5, 0)
          .setDisplaySize(T, TOP_H + SIDE).setDepth(10 + r);
        this.tiles[r].push(img);
      }
    }
    this.tileScale = { x: this.tiles[0][0].scaleX, y: this.tiles[0][0].scaleY };
    this.paintTiles(true);
    this.shadow = this.add.ellipse(0, 0, 26, 9, 0x000000, 0.25);
    // BirdMantha's storm: your default Heather is the one on the board
    const birdKey = this.secret === "birdmantha" ? titleHeatherKey(this) : this.secret === "electtrunks" ? miniBirdKey(this, { bird: "TreeTrunks" }) : pieceKey(this, "colorflock");
    this.bird = fitPiece(this.add.image(0, 0, birdKey).setOrigin(0.5, 0.85), 72, 72);
    this.birdScale = this.bird.scaleX;
    this.windLines = this.add.graphics().setDepth(40);

    // HUD
    addHomeButton(this, () => this.askHome());
    this.muteButton = this.add.text(GAME_WIDTH - 14, 14, "", {
      fontFamily: FONT, fontSize: "22px", color: UI.text, // big, easy-to-hit 🔊 / 🔇
      backgroundColor: "#3a3226", padding: { x: 0, y: 7 }, fixedWidth: 50, align: "center",
    }).setOrigin(1, 0).setDepth(50).setInteractive({ useHandCursor: true })
      .onTap(() => { setSetting("sfx", !getSettings().sfx); this.updateMute(); });
    this.updateMute();
    this.add.text(GAME_WIDTH / 2, 30, this.secret === "birdmantha" ? "Birdmantha" : this.secret ? "ElectTrunks" : "Color Flock", {
      fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color: this.secret ? "#f3ead8" : UI.ink,
    }).setOrigin(0.5);
    const hud = { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: UI.ink };
    this.waveText = this.add.text(16, 64, "", hud).setOrigin(0, 0.5);
    this.bestText = this.add.text(GAME_WIDTH - 16, 64, "", hud).setOrigin(1, 0.5);
    if (this.secret) { this.waveText.setColor("#f3ead8"); this.bestText.setColor("#f3ead8"); }
    this.add.text(GAME_WIDTH / 2, 64, this.quick && !this.storms ? "⚡ Quick shuffle" : "", { ...hud, color: UI.inkSoft }).setOrigin(0.5);
    // storms zap hearts (Cockatiel, Cockatoo and ElectTrunks — who gives you 4; BirdMantha's bolts are what get you)
    this.stormHearts = !this.storms || this.secret === "birdmantha" ? 0 : this.secret ? 4 : 3;
    if (this.stormHearts) { this.hearts = new Hearts(this, GAME_WIDTH / 2, 64, this.stormHearts); this.hearts.icons.forEach((h) => h.setFontSize(22).setDepth(50)); }
    // target swatch + name + timer
    const card = this.add.graphics();
    card.fillStyle(0xfbf8f2, 1);
    card.fillRoundedRect(16, 82, GAME_WIDTH - 32, 100, 16);
    card.lineStyle(3, 0x000000, 1);
    card.strokeRoundedRect(16, 82, GAME_WIDTH - 32, 100, 16);
    this.swatch = this.add.image(62, 122, `${this.tilePrefix}0`).setDisplaySize(64, 65);
    this.add.text(110, 100, "Stand on", { fontFamily: FONT, fontSize: "13px", color: UI.inkSoft }).setOrigin(0, 0.5);
    this.targetName = this.add.text(110, 128, "", { fontFamily: FONT, fontSize: "30px", fontStyle: "bold", color: UI.ink }).setOrigin(0, 0.5);
    this.timerText = this.add.text(GAME_WIDTH - 30, 122, "", {
      fontFamily: FONT, fontSize: "36px", fontStyle: "bold", color: UI.ink,
    }).setOrigin(1, 0.5);
    this.bar = this.add.graphics();

    this.help = this.add.text(GAME_WIDTH / 2, TOP + GRID * TOP_H + 60, "Tap a tile to hop there · find a new spot every wave", {
      fontFamily: FONT, fontSize: "12px", color: "#ffffff", stroke: "#3d3529", strokeThickness: 3,
    }).setOrigin(0.5).setDepth(40);

    // Input
    const kb = this.input.keyboard;
    this.keys = kb ? kb.addKeys("UP,DOWN,LEFT,RIGHT,W,A,S,D") : null;
    kb?.addCapture?.(["UP", "DOWN", "LEFT", "RIGHT", "SPACE"]);
    this.input.on("pointerdown", (p) => {
      if (this.ended || this.dialog || this.paused || this.state.phase !== "announce") return;
      const c = Math.floor((p.x - LEFT) / T);
      const r = Math.floor((p.y - TOP) / TOP_H);
      if (r < 0 || r >= GRID || c < 0 || c >= GRID) return;
      // 🤝 playing together: your friend's taps steer their own bird
      if (this.state.friend && isGuestPointer(p)) setFriendTarget(this.state, r, c);
      else setMoveTarget(this.state, r, c);
    });

    if (this.secret) this.drawNight();
    this.announce();
    this.started = true;
  }

  /** The secret mini-games: night falls (and BirdMantha looms in the sky). */
  drawNight() {
    const night = this.add.graphics().setDepth(-1);
    night.fillGradientStyle(0x05060f, 0x05060f, 0x1a1030, 0x1a1030, 1).fillRect(0, 0, GAME_WIDTH, 844);
    this.rain = this.add.graphics().setDepth(45);
    this.rainDim = this.add.rectangle(GAME_WIDTH / 2, (SKY_TOP + 844) / 2, GAME_WIDTH, 844 - SKY_TOP, 0x050610, 0).setDepth(44); // (over the floor, not the timer)
    this.raining = 0; // s of heavy rain left
    this.nextRain = 6;
    this.flash = this.add.rectangle(GAME_WIDTH / 2, 422, GAME_WIDTH, 844, 0xffffff, 0).setDepth(70);
    if (this.secret === "birdmantha") {
      const key = miniBirdKey(this, { secret: "secret:birdmantha", emoji: "👁", tint: "#5a2478" });
      // a yellow outline (a yellow copy just behind her) glows before every bolt
      this.bmGlow = this.add.image(GAME_WIDTH / 2, 262, key).setDepth(0.7).setTintFill(0xffe84a).setAlpha(0);
      this.bm = this.add.image(GAME_WIDTH / 2, 262, key).setDepth(0.8);
      this.bm.setScale(Math.min(240 / this.bm.width, 190 / this.bm.height));
      this.bmGlow.setScale(this.bm.scale * 1.08);
      this.tweens.add({ targets: [this.bm, this.bmGlow], y: 252, duration: 2200, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
  }

  // ---------- storms, bolts and rain ----------
  tileXY(r, c) { return { x: LEFT + c * T + T / 2, y: TOP + r * TOP_H + TOP_H / 2 }; }

  weather(dt) {
    const st = this.state;
    const running = st.phase === "announce";
    // heavy rain comes and goes (hard to see through)
    if (this.rain) {
      if (this.raining > 0) this.raining -= dt;
      else if ((this.nextRain -= dt) <= 0) { this.raining = 4 + Math.random() * 2; this.nextRain = 7 + Math.random() * 5; }
      const heavy = this.raining > 0;
      this.rainDim.fillAlpha += ((heavy ? 0.5 : 0.12) - this.rainDim.fillAlpha) * Math.min(1, dt * 3);
      this.rain.clear().lineStyle(heavy ? 2 : 1, 0xaac4ff, heavy ? 0.6 : 0.35);
      const t = this.time.now / 1000;
      for (let k = 0; k < (heavy ? 90 : 30); k++) {
        const x = ((k * 97.3 + t * 140) % (GAME_WIDTH + 40)) - 20;
        const y = ((k * 53.7 + t * 900) % 900) - 40;
        this.rain.lineBetween(x, y, x - 6, y + 22);
      }
    }
    if (!running) return;
    // a storm cloud gathers, then strikes the patch under it
    if (this.storms) {
      if (!this.storm && (this.nextStorm -= dt) <= 0) {
        const { r, c } = pickStorm(st);
        const p = this.tileXY(r, c);
        const g = this.add.graphics().setDepth(42);
        const w = STORM_SIZE * T, h = STORM_SIZE * TOP_H;
        g.fillStyle(0x1a1a2e, 0.45).fillRoundedRect(p.x - T / 2, p.y - TOP_H / 2, w, h, 8);
        const cloud = this.add.container(p.x - T / 2 + w / 2, p.y - TOP_H / 2 - 30).setDepth(43);
        for (const [dx, dy, rr] of [[0, 0, 26], [24, 6, 20], [-24, 6, 20], [10, -12, 18]]) cloud.add(this.add.circle(dx, dy, rr, 0x3a3a4e, 0.95));
        this.storm = { r, c, left: STORM_WARN_BY[this.stormKind] ?? STORM_WARN, g, cloud };
        this.tweens.add({ targets: g, alpha: 0.5, duration: 160, yoyo: true, repeat: -1 });
      } else if (this.storm && (this.storm.left -= dt) <= 0) this.strikeStorm();
    }
    // a lightning bolt picks a tile, glows, and knocks it out of the floor
    if (this.bolts) {
      if (!this.bolt && (this.nextBolt -= dt) <= 0) {
        const pick = pickBolt(st);
        if (pick) {
          const p = this.tileXY(pick.r, pick.c);
          const glow = this.add.rectangle(p.x, p.y, T - 4, TOP_H - 2).setStrokeStyle(4, 0xffe84a).setFillStyle(0xffe84a, 0.25).setDepth(41);
          this.tweens.add({ targets: glow, alpha: 0.3, duration: 120, yoyo: true, repeat: -1 });
          this.bolt = { ...pick, left: BOLT_WARN + (this.secret === "electtrunks" ? 0.6 : this.secret ? 0.35 : 0), glow };
          if (this.bmGlow) this.tweens.add({ targets: this.bmGlow, alpha: 0.95, duration: 200 }); // she glows before she shoots
        } else this.nextBolt = 1;
      } else if (this.bolt && (this.bolt.left -= dt) <= 0) this.strikeBolt();
    }
  }

  lightning(x0, y0, x1, y1) {
    const g = this.add.graphics().setDepth(60);
    g.lineStyle(5, 0xfff6a0, 1);
    g.beginPath(); g.moveTo(x0, y0);
    const n = 7;
    for (let k = 1; k < n; k++) g.lineTo(x0 + ((x1 - x0) * k) / n + Phaser.Math.Between(-14, 14), y0 + ((y1 - y0) * k) / n);
    g.lineTo(x1, y1); g.strokePath();
    this.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
    if (this.flash) { this.flash.fillAlpha = 0.5; this.tweens.add({ targets: this.flash, fillAlpha: 0, duration: 300 }); }
  }

  strikeStorm() {
    const { r, c, g, cloud } = this.storm;
    this.storm = null;
    const [gap, spread] = STORM_GAP[this.stormKind] ?? STORM_GAP.hardcore;
    this.nextStorm = gap + Math.random() * spread;
    const p = this.tileXY(r + 1, c + 1);
    this.lightning(cloud.x, cloud.y, p.x, p.y);
    this.tweens.killTweensOf(g);
    this.tweens.add({ targets: [g, cloud], alpha: 0, duration: 400, onComplete: () => { g.destroy(); cloud.destroy(); } });
    boom();
    if (!inStorm(this.state, r, c)) { this.zapsInARow = 0; return; }
    // zapped!
    zap();
    this.zapsInARow += 1;
    this.bird.setTintFill(0xfff6a0);
    this.time.delayedCall(140, () => this.bird.clearTint());
    feedbackWrong(this, { subtle: true });
    this.flashBanner("⚡ Zapped!");
    if (!this.stormHearts) return;
    this.stormHearts -= 1;
    this.hearts.set(this.stormHearts);
    // Cockatiel or Cockatoo: zapped 3 storms in a row → ElectTrunks' secret mini-game
    if (!this.secret && this.zapsInARow >= ZAPS_FOR_ELECTTRUNKS && secretGameWanted("treetrunks")) {
      this.ended = true;
      this.time.delayedCall(700, () => triggerSecretGame("treetrunks", this));
      return;
    }
    if (this.stormHearts <= 0) this.fall("Struck by lightning!");
  }

  /** Skipped ElectTrunks' storm, or back from it: the zap streak starts over and the wave carries on. */
  carryOnAfterSecret(name) {
    if (name !== "treetrunks") return; // (only its own hidden task froze anything)
    this.ended = false;
    this.zapsInARow = 0;
    if (this.stormHearts <= 0) this.fall("Struck by lightning!");
  }

  strikeBolt() {
    const { r, c, glow } = this.bolt;
    this.bolt = null;
    this.nextBolt = Math.max(1.1, 2.4 - this.state.wave * 0.08) + Math.random() * 0.8;
    glow.destroy();
    if (this.bmGlow) this.tweens.add({ targets: this.bmGlow, alpha: 0, duration: 300 });
    const p = this.tileXY(r, c);
    this.lightning(this.bm ? this.bm.x : p.x + Phaser.Math.Between(-60, 60), this.bm ? this.bm.y + 60 : SKY_TOP, p.x, p.y);
    zap();
    const fell = strikeTile(this.state, r, c);
    const img = this.tiles[r][c];
    this.tweens.add({ targets: img, y: img.y + 420, angle: Phaser.Math.Between(-40, 40), alpha: 0, duration: 800, ease: "Quad.easeIn", onComplete: () => img.setVisible(false) });
    if (fell) this.fall("Struck by lightning!");
  }

  drawSky() {
    // The sky is simply the background colour (rotating or fixed), so nothing
    // is drawn under the clouds: the pastel backdrop shows straight through.
    // Starry Night: a night sky with a moon and twinkling stars instead.
    this.clouds = [];
    if (this.map === "starry") {
      const sky = this.add.graphics().setDepth(0.5);
      sky.fillGradientStyle(0x1a1f4a, 0x1a1f4a, 0x3a2f6a, 0x3a2f6a, 1).fillRoundedRect(8, SKY_TOP, GAME_WIDTH - 16, 844 - SKY_TOP - 8, 18);
      sky.fillStyle(0xfdf3c4, 1).fillCircle(GAME_WIDTH - 64, SKY_TOP + 52, 26);
      sky.fillStyle(0x1f2350, 1).fillCircle(GAME_WIDTH - 52, SKY_TOP + 44, 22);
      for (let k = 0; k < 46; k++) {
        const s = this.add.circle(Phaser.Math.Between(16, GAME_WIDTH - 16), Phaser.Math.Between(SKY_TOP + 10, 830), Phaser.Math.FloatBetween(1, 2.4), 0xffffff, 0.9).setDepth(0.6);
        this.tweens.add({ targets: s, alpha: 0.2, duration: Phaser.Math.Between(700, 1800), yoyo: true, repeat: -1, delay: Phaser.Math.Between(0, 1500) });
      }
    }
    for (let k = 0; k < 9; k++) {
      const c = this.add.container(Phaser.Math.Between(-40, GAME_WIDTH + 40), Phaser.Math.Between(SKY_TOP + 20, 820)).setDepth(1);
      const s = Phaser.Math.FloatBetween(0.6, 1.3);
      for (const [dx, dy, r] of [[0, 0, 26], [24, 6, 20], [-24, 6, 20], [10, -12, 18]]) {
        c.add(this.add.circle(dx * s, dy * s, r * s, this.map === "starry" ? 0x8a8ac8 : this.map === "night" ? 0x4a4a6a : 0xffffff, this.map === "starry" ? 0.35 : this.map === "night" ? 0.5 : 0.85));
      }
      c.speed = Phaser.Math.FloatBetween(6, 16);
      this.clouds.push(c);
    }
  }

  /** Set every tile's texture from the logic (popIn: fallen tiles pop back). */
  paintTiles(popIn) {
    const st = this.state;
    for (let r = 0; r < GRID; r++) for (let c = 0; c < GRID; c++) {
      const img = this.tiles[r][c];
      const t = st.tiles[r][c];
      img.setTexture(`${this.tilePrefix}${t.color}`);
      if (popIn && !img.visible) {
        img.setVisible(true).setAlpha(1).setAngle(0);
        img.x = LEFT + c * T + T / 2;
        img.y = TOP + r * TOP_H;
        img.setScale(0);
        this.tweens.add({ targets: img, scaleX: this.tileScale.x, scaleY: this.tileScale.y, duration: 280, delay: (r + c) * 12, ease: "Back.easeOut" });
      }
    }
  }

  announce() {
    const st = this.state;
    const col = this.palette[st.target];
    this.swatch.setTexture(`${this.tilePrefix}${st.target}`);
    this.targetName.setText(col.name.toUpperCase());
    this.targetName.setColor(`#${Phaser.Display.Color.IntegerToColor(col.hex).darken(15).color.toString(16).padStart(6, "0")}`);
    this.tweens.add({ targets: [this.swatch, this.targetName], scale: "*=1.15", duration: 140, yoyo: true });
    chime();
    const best = getSettings().colorFlockBest;
    this.waveText.setText(`Wave ${st.wave}/${WAVES_TO_WIN}`);
    this.bestText.setText(this.secret ? "" : `Best wave ${best}`);
    if (st.cfg.wind && st.wave === 4) this.flashBanner("Watch out — wind gusts!");
    if (st.wave === 7) this.flashBanner("The timer gets shorter now!");
  }

  flashBanner(text) {
    const t = this.add.text(GAME_WIDTH / 2, TOP - 40, text, {
      fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: "#ffffff", stroke: "#3d3529", strokeThickness: 5,
    }).setOrigin(0.5).setDepth(60);
    this.tweens.add({ targets: t, alpha: 0, y: t.y - 20, delay: 1400, duration: 500, onComplete: () => t.destroy() });
  }

  update(_time, delta) {
    const dt = delta / 1000;
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > GAME_WIDTH + 60) c.x = -60;
    }
    const st = this.state;
    if (this.started && !this.ended) this.syncFriend();
    if (this.started && !this.ended && !this.dialog && !this.paused) {
      const k = this.keys;
      const dir = { x: 0, y: 0 };
      if (k) {
        dir.x = (k.RIGHT.isDown || k.D.isDown ? 1 : 0) - (k.LEFT.isDown || k.A.isDown ? 1 : 0);
        dir.y = (k.DOWN.isDown || k.S.isDown ? 1 : 0) - (k.UP.isDown || k.W.isDown ? 1 : 0);
      }
      this.weather(dt);
      const prevX = st.x, prevFX = st.friend?.x;
      const ev = this.ended ? {} : step(st, dt, dir);
      if (st.x !== prevX) this.bird.setFlipX(st.x < prevX);
      if (st.friend && this.friendBird && st.friend.x !== prevFX) this.friendBird.setFlipX(st.friend.x < prevFX);
      this.friendMoving = !!ev.friendMoving;
      if (ev.tick != null && ev.tick > 0) tock(ev.tick % 2 === 1);
      if (ev.tick != null && ev.tick <= 3 && ev.tick > 0) this.tweens.add({ targets: this.timerText, scale: 1.25, duration: 90, yoyo: true });
      if (ev.gust) this.gustFx(ev.gust);
      if (ev.offEdge) this.fall(ev.friendFell ? `${this.friendName} went off the edge!` : "Off the edge!", ev.friendFell);
      if (ev.hole) this.fall(ev.friendFell ? `${this.friendName} fell in the hole!` : "Into the hole!", ev.friendFell);
      if (ev.drop) this.dropFriendFell = !!ev.friendFell;
      if (ev.drop) this.dropTiles(ev.fell);
      if (ev.reset) { this.paintTiles(true); this.announce(); }
      if (ev.won) this.win();
      this.moving = ev.moving;
    }
    this.drawBird();
    this.drawHud();
  }

  /** 🤝 Playing together (not in the secret games): your friend's bird joins the board, and leaves with them. */
  syncFriend() {
    const st = this.state;
    const friend = this.secret ? null : coopFriend();
    if (friend && !st.friend && st.status === "playing" && !this.falling) {
      addFriend(st);
      this.friendName = friend.name || "Your friend";
      this.friendShadow = this.add.ellipse(0, 0, 26, 9, 0x000000, 0.25);
      this.friendBird = fitPiece(this.add.image(0, 0, avatarKey(this, friend.avatar)).setOrigin(0.5, 0.85), 72, 72);
      this.friendBirdScale = this.friendBird.scaleX;
      this.friendTag = this.add.text(0, 0, this.friendName, {
        fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: "#ffffff", backgroundColor: "#2f8a3a", padding: { x: 5, y: 1 },
      }).setOrigin(0.5, 1);
      this.flashBanner(`🤝 ${this.friendName}'s bird joined!`);
    } else if (!friend && st.friend && !this.falling) {
      removeFriend(st);
      this.dropFriendSprites();
    }
  }

  dropFriendSprites() {
    for (const o of [this.friendBird, this.friendShadow, this.friendTag]) o?.destroy();
    this.friendBird = this.friendShadow = this.friendTag = null;
  }

  drawBird() {
    const st = this.state;
    if (this.falling) return;
    if (st.friend && this.friendBird) {
      const fx = LEFT + st.friend.x * T, fy = TOP + st.friend.y * TOP_H + 4;
      const hop = this.friendMoving ? Math.abs(Math.sin(this.time.now / 70 + 1)) * 7 : 0;
      const d = 10 + Math.floor(st.friend.y) + 0.5;
      this.friendBird.setPosition(fx, fy - hop).setDepth(d);
      this.friendShadow.setPosition(fx, fy).setDepth(d - 0.1);
      this.friendTag.setPosition(fx, fy - 62 - hop).setDepth(d + 0.2);
    }
    const x = LEFT + st.x * T;
    const y = TOP + st.y * TOP_H + 4;
    const hop = this.moving ? Math.abs(Math.sin(this.time.now / 70)) * 7 : 0;
    this.bird.setPosition(x, y - hop);
    this.shadow.setPosition(x, y);
    const depth = 10 + Math.floor(st.y) + 0.5;
    this.bird.setDepth(depth);
    this.shadow.setDepth(depth - 0.1);
  }

  drawHud() {
    const st = this.state;
    const g = this.bar;
    g.clear();
    const left = st.phase === "announce" ? st.timeLeft : 0;
    this.timerText.setText(`${left.toFixed(1)}s`);
    this.timerText.setColor(left <= 3 ? "#c0392b" : UI.ink);
    const p = left / st.cfg.time;
    const x0 = 16, w = GAME_WIDTH - 32, y = 190;
    g.fillStyle(0x000000, 0.2);
    g.fillRoundedRect(x0, y, w, 10, 5);
    g.fillStyle(p > 0.5 ? 0x5cc46a : p > 0.25 ? 0xf2c14e : 0xe5484d, 1);
    if (p > 0) g.fillRoundedRect(x0, y, Math.max(10, w * p), 10, 5);
    // wind streaks while a gust blows
    this.windLines.clear();
    if (st.gust) {
      this.windLines.lineStyle(2, 0xffffff, 0.8);
      const t = this.time.now / 1000;
      for (let k = 0; k < 7; k++) {
        const bx = LEFT + ((k * 53 + t * 220 * st.gust.dx) % (GRID * T) + GRID * T) % (GRID * T);
        const by = TOP + ((k * 41 + t * 160 * st.gust.dy) % (GRID * TOP_H) + GRID * TOP_H) % (GRID * TOP_H);
        this.windLines.lineBetween(bx, by, bx - st.gust.dx * 26, by - st.gust.dy * 26);
      }
    }
  }

  gustFx() {
    this.flashBanner("💨 Gust!");
  }

  /** Heather flutters in surprise, then tumbles down into the clouds. */
  fall(message, friendFell = false) {
    if (this.falling) return;
    this.falling = true;
    this.ended = true;
    // 🤝 it can be your friend's bird that falls (it's a team: the game's over either way)
    const who = friendFell && this.friendBird ? this.friendBird : this.bird;
    const scale = who === this.bird ? this.birdScale : this.friendBirdScale;
    // drop behind the floor (tiles are depth 10+, clouds 1) so the bird falls under it
    who.setDepth(5);
    if (who !== this.bird) this.friendTag?.setVisible(false);
    if (message) this.flashBanner(message);
    this.tweens.add({ targets: who, y: who.y - 24, duration: 260, yoyo: true, ease: "Sine.easeOut" });
    this.tweens.add({ targets: who, angle: 25, duration: 80, yoyo: true, repeat: 3 });
    this.tweens.add({
      targets: who, y: who.y + 380, angle: 540, scale: scale * 0.4, alpha: 0,
      delay: 560, duration: 900, ease: "Quad.easeIn",
    });
    (who === this.bird ? this.shadow : this.friendShadow)?.setVisible(false);
    this.time.delayedCall(1500, () => this.lose());
  }

  dropTiles(fell) {
    whoosh();
    this.clearWeather();
    const st = this.state;
    for (let r = 0; r < GRID; r++) for (let c = 0; c < GRID; c++) {
      if (st.tiles[r][c].present) continue;
      const img = this.tiles[r][c];
      const x = img.x;
      // shake, then fall into the clouds
      this.tweens.add({ targets: img, x: x + 3, duration: 40, yoyo: true, repeat: 3 });
      this.tweens.add({
        targets: img, y: img.y + 420, angle: Phaser.Math.Between(-40, 40), alpha: 0, delay: 330 + Math.random() * 120,
        duration: 850, ease: "Quad.easeIn", onComplete: () => img.setVisible(false),
      });
    }
    if (fell) {
      this.fall(this.dropFriendFell ? `${this.friendName} wasn't on ${this.palette[this.state.target]?.name ?? "the colour"}!` : undefined, this.dropFriendFell);
    } else {
      this.time.delayedCall(450, () => chirp(2));
      const best = getSettings().colorFlockBest;
      if (st.wave > best && !this.secret) setSetting("colorFlockBest", st.wave);
    }
  }

  /** Between waves: any storm or bolt still gathering blows over. */
  clearWeather() {
    if (this.storm) { this.tweens.killTweensOf(this.storm.g); this.storm.g.destroy(); this.storm.cloud.destroy(); this.storm = null; this.nextStorm = 3 + Math.random() * 2; }
    if (this.bolt) { this.bolt.glow.destroy(); this.bolt = null; this.nextBolt = 1.5; }
    if (this.bmGlow) this.bmGlow.setAlpha(0);
  }

  updateMute() {
    this.muteButton.setText(getSettings().sfx ? "🔊" : "🔇");
  }

  // ---------- the end ----------

  win() {
    if (this.ended) return;
    this.ended = true;
    if (this.secret) {
      feedbackCorrect(this);
      return this.time.delayedCall(600, () => secretWon(this, this.secretGame, this.secret === "birdmantha"
        ? "The storm breaks. Birdmantha stares down at you for a long moment… and lets you keep the sky."
        : "The storm rolls away. TreeTrunks is still crackling, and he looks thrilled about it."));
    }
    earnPoints(this, { won: true, tier: tierOf(this.level), mistakes: 0 }); // no lives here: winning at all is perfect
    feedbackCorrect(this);
    setSetting("colorFlockBest", Math.max(getSettings().colorFlockBest, WAVES_TO_WIN));
    this.time.delayedCall(500, () => showDialog(this, {
      payout: payoutText(this),
      title: "Still Standing!",
      message: `Heather survived all ${WAVES_TO_WIN} waves.`,
      primary: this.quick
        ? { label: "Next game ⚡", onPress: () => startQuickGame(this, this.quick) }
        : { label: "Play Again", onPress: () => this.scene.restart() },
      secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
      depth: 60,
    }));
  }

  lose() {
    if (this.secret) { this.dialog = secretLost(this, this.secretGame, this.secret === "birdmantha" ? "Birdmantha's storm swallowed you. She's waiting for a rematch." : "The storm got the better of TreeTrunks. Try again!"); return; }
    playJumpscare(this, { onRetry: () => this.scene.restart({ quick: this.quick }) });
  }

  askHome() {
    if (this.ended || this.state.wave <= 1) return this.scene.start("HomeScene");
    if (this.dialog) return;
    this.paused = true;
    this.dialog = confirmLeave(this, "Leave? This run will be lost.",
      () => { this.dialog = null; this.paused = false; },
      () => this.scene.start("HomeScene"));
  }
}
