// Color Flock — get Heather onto the announced colour before the timer runs
// out; every other tile falls into the clouds. Arrow keys / WASD, or tap a tile
// to hop there. The rules live in logic/ColorFlock.js.

import Phaser from "phaser";
import { COLORS as UI, GAME_WIDTH } from "../config.js";
import {
  COLORS, GRID, STARRY_COLORS, WAVES_TO_WIN, createGame, setMoveTarget, step,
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
import { mapFor } from "../ui/Maps.js";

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
  }

  create() {
    addPlayers(this, "colorflock", { heather: [70, 846, 140] }); // Heather playing along (TreeTrunks is on the board, so no watcher)
    addPastelBackdrop(this);
    // the map (ui/Maps.js): Starry Night has its own colours and a night sky
    this.map = mapFor("colorflock");
    this.palette = this.map === "starry" ? STARRY_COLORS : COLORS;
    this.tilePrefix = this.map === "starry" ? "cf-star-" : "cf-tile-";
    buildColorFlockTextures(this, this.palette, this.tilePrefix);
    this.level = levelOf(getSettings().colorFlockLevel);
    this.state = createGame({ level: this.level });
    this.ended = false;
    this.falling = false; // the scene object is reused on restart, so reset it here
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
    this.bird = fitPiece(this.add.image(0, 0, pieceKey(this, "colorflock")).setOrigin(0.5, 0.85), 72, 72);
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
    this.add.text(GAME_WIDTH / 2, 30, "Color Flock", {
      fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color: UI.ink,
    }).setOrigin(0.5);
    const hud = { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: UI.ink };
    this.waveText = this.add.text(16, 64, "", hud).setOrigin(0, 0.5);
    this.bestText = this.add.text(GAME_WIDTH - 16, 64, "", hud).setOrigin(1, 0.5);
    this.add.text(GAME_WIDTH / 2, 64, this.quick ? "⚡ Quick game" : "", { ...hud, color: UI.inkSoft }).setOrigin(0.5);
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
      if (r >= 0 && r < GRID && c >= 0 && c < GRID) setMoveTarget(this.state, r, c);
    });

    this.announce();
    this.started = true;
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
        c.add(this.add.circle(dx * s, dy * s, r * s, this.map === "starry" ? 0x8a8ac8 : 0xffffff, this.map === "starry" ? 0.35 : 0.85));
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
    this.bestText.setText(`Best wave ${best}`);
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
    if (this.started && !this.ended && !this.dialog && !this.paused) {
      const k = this.keys;
      const dir = { x: 0, y: 0 };
      if (k) {
        dir.x = (k.RIGHT.isDown || k.D.isDown ? 1 : 0) - (k.LEFT.isDown || k.A.isDown ? 1 : 0);
        dir.y = (k.DOWN.isDown || k.S.isDown ? 1 : 0) - (k.UP.isDown || k.W.isDown ? 1 : 0);
      }
      const prevX = st.x;
      const ev = step(st, dt, dir);
      if (st.x !== prevX) this.bird.setFlipX(st.x < prevX);
      if (ev.tick !== null && ev.tick > 0) tock(ev.tick % 2 === 1);
      if (ev.tick !== null && ev.tick <= 3 && ev.tick > 0) this.tweens.add({ targets: this.timerText, scale: 1.25, duration: 90, yoyo: true });
      if (ev.gust) this.gustFx(ev.gust);
      if (ev.offEdge) this.fall("Off the edge!");
      if (ev.drop) this.dropTiles(ev.fell);
      if (ev.reset) { this.paintTiles(true); this.announce(); }
      if (ev.won) this.win();
      this.moving = ev.moving;
    }
    this.drawBird();
    this.drawHud();
  }

  drawBird() {
    const st = this.state;
    if (this.falling) return;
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
  fall(message) {
    if (this.falling) return;
    this.falling = true;
    this.ended = true;
    // drop behind the floor (tiles are depth 10+, clouds 1) so the bird falls under it
    this.bird.setDepth(5);
    if (message) this.flashBanner(message);
    this.tweens.add({ targets: this.bird, y: this.bird.y - 24, duration: 260, yoyo: true, ease: "Sine.easeOut" });
    this.tweens.add({ targets: this.bird, angle: 25, duration: 80, yoyo: true, repeat: 3 });
    this.tweens.add({
      targets: this.bird, y: this.bird.y + 380, angle: 540, scale: this.birdScale * 0.4, alpha: 0,
      delay: 560, duration: 900, ease: "Quad.easeIn",
    });
    this.shadow.setVisible(false);
    this.time.delayedCall(1500, () => this.lose());
  }

  dropTiles(fell) {
    whoosh();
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
      this.fall();
    } else {
      this.time.delayedCall(450, () => chirp(2));
      const best = getSettings().colorFlockBest;
      if (st.wave > best) setSetting("colorFlockBest", st.wave);
    }
  }

  updateMute() {
    this.muteButton.setText(getSettings().sfx ? "🔊" : "🔇");
  }

  // ---------- the end ----------

  win() {
    if (this.ended) return;
    this.ended = true;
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
