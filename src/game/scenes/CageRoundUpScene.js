// Cage Round Up — tap (or Space) to flap Heather home to her cage.
// The rules and physics live in logic/CageRoundUp.js; this scene draws them.
//
// Losing a heart: angry Heather in the corner — bigger with every heart lost —
// while the game keeps running; Heather pops back up and blinks while she can't be hurt.
// Out of hearts: "you've angered her..." + hateful Heather, then Try again.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH, GAME_HEIGHT } from "../config.js";
import { TUNING as T, LEVELS, branchRects, createRun, flap, getLevel, progress, stepRun } from "../logic/CageRoundUp.js";
import { FONT, addHomeButton, showDialog } from "../ui/Common.js";
import { Hearts, feedbackCorrect, feedbackWrong } from "../ui/Feedback.js";
import { playJumpscare } from "../ui/Jumpscare.js";
import { addPastelBackdrop, currentBackdropColor } from "../ui/Backdrop.js";
import { getSettings, setSetting } from "../ui/Settings.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { earnPoints, payoutText } from "../ui/Points.js";
import { fitPiece, pieceKey } from "../ui/Pieces.js";
import { mapFor, onMusicMap } from "../ui/Maps.js";
import { miniBirdKey, secretLost, secretWon } from "../ui/SecretGames.js";
import { addLoadBar } from "../ui/Loading.js";

const BIRD_SIZE = 84; // Heather's picture, px
const CAGE_SIZE = 170;
const ANGRY_START = 140; // angry Heather's size on the first heart lost…
const ANGRY_GROWTH = 55; // …and how much bigger she gets with each one after

// Perch colours (smooth wooden dowels, like the perches in a bird cage)
const WOOD = 0xd9b07c;
const WOOD_LIGHT = 0xecc995;
const WOOD_DARK = 0x9c6b3c;
const WOOD_OUTLINE = 0x5a3a1e;

// Night Flight (a supporter map, ui/Maps.js): silver birch perches…
const NIGHT_WOOD = { WOOD: 0xe8e4dc, WOOD_LIGHT: 0xffffff, WOOD_DARK: 0x6a6670, WOOD_OUTLINE: 0x2a2838 };

/** …under a moonlit sky: a 1500×844 background drawn in code (the same shape as the daytime picture). */
/** 🎵 The Music Hall map (BIRDSSEED): a concert hall, lit for a show: velvet curtains, stage lights, music staffs with notes, and a wooden stage to run along. */
function buildMusicBackground(scene) {
  const key = "cage-round-up-music";
  if (scene.textures.exists(key)) return key;
  const W = 1500, H = 844, G = T.groundY;
  const tex = scene.textures.createCanvas(key, W, H);
  const ctx = tex.getContext();
  // the hall: deep plum, warmer towards the stage
  const wall = ctx.createLinearGradient(0, 0, 0, G);
  wall.addColorStop(0, "#2a1440"); wall.addColorStop(0.7, "#5a2a5a"); wall.addColorStop(1, "#8a3a5a");
  ctx.fillStyle = wall; ctx.fillRect(0, 0, W, H);
  // stage lights: beams fanning down from spotlights along the top
  const lights = [140, 430, 750, 1070, 1360];
  lights.forEach((x, k) => {
    const tilt = (k - 2) * -70;
    const beam = ctx.createLinearGradient(0, 0, 0, G);
    beam.addColorStop(0, "rgba(255,240,200,0.32)"); beam.addColorStop(1, "rgba(255,240,200,0.04)");
    ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(x - 14, 30); ctx.lineTo(x + tilt - 150, G); ctx.lineTo(x + tilt + 150, G); ctx.lineTo(x + 14, 30); ctx.closePath(); ctx.fill();
  });
  // the lighting rig
  ctx.fillStyle = "#1a0e26"; ctx.fillRect(0, 18, W, 10);
  for (const x of lights) { ctx.fillStyle = "#3a3048"; ctx.beginPath(); ctx.arc(x, 34, 16, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#fff2c0"; ctx.beginPath(); ctx.arc(x, 40, 8, 0, Math.PI * 2); ctx.fill(); }
  // music staffs with notes, in the colours of the band (BIRDSSEED/PackData.js MEMBERS)
  const NOTE_COLORS = ["#ff5a7a", "#4aa8ff", "#f2a93b", "#8a5cff", "#3cdc5a"];
  const glyphs = ["♪", "♫", "♩", "♬"];
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const [top, n] of [[150, 18], [330, 18]]) {
    ctx.strokeStyle = "rgba(255,230,240,0.35)"; ctx.lineWidth = 2;
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(0, top + k * 14); ctx.lineTo(W, top + k * 14); ctx.stroke(); }
    ctx.font = "64px serif"; ctx.fillStyle = "rgba(255,230,240,0.45)"; ctx.fillText("𝄞", 18, top + 54);
    for (let k = 0; k < n; k++) {
      ctx.font = `${30 + Math.floor(rnd() * 14)}px serif`;
      ctx.fillStyle = NOTE_COLORS[k % NOTE_COLORS.length];
      ctx.globalAlpha = 0.75;
      ctx.fillText(glyphs[k % 4], 90 + k * ((W - 120) / n) + rnd() * 20, top + 10 + rnd() * 50);
      ctx.globalAlpha = 1;
    }
  }
  // velvet curtains at both sides, with gold tie-backs, and a pelmet along the top
  // (slim: the run starts at the left edge, so a wide curtain would hide the first perches)
  const curtain = (x0, dir) => {
    for (let k = 0; k < 3; k++) {
      const x = x0 + dir * k * 16;
      const g = ctx.createLinearGradient(x - 9, 0, x + 9, 0);
      g.addColorStop(0, "#6a0c1e"); g.addColorStop(0.5, "#c8203a"); g.addColorStop(1, "#6a0c1e");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x - 10, 0); ctx.lineTo(x + 10, 0);
      ctx.quadraticCurveTo(x + 10 + dir * k * 6, G * 0.55, x + 8, G); ctx.lineTo(x - 8, G);
      ctx.quadraticCurveTo(x - 10 + dir * k * 6, G * 0.55, x - 10, 0); ctx.fill();
    }
    ctx.fillStyle = "#f2c84a"; ctx.fillRect(x0 - 10, G * 0.56, 48 * dir, 6); // gold tie-back cord
  };
  curtain(10, 1); curtain(W - 10, -1);
  ctx.fillStyle = "#a8142c"; ctx.fillRect(0, 0, W, 22);
  for (let x = 0; x < W; x += 60) { ctx.fillStyle = "#c8203a"; ctx.beginPath(); ctx.arc(x + 30, 22, 30, 0, Math.PI); ctx.fill(); }
  ctx.fillStyle = "#f2c84a"; ctx.fillRect(0, 20, W, 4);
  // the stage: polished boards, a gold lip, footlights
  ctx.fillStyle = "#8a5228"; ctx.fillRect(0, G, W, H - G);
  ctx.strokeStyle = "rgba(60,30,10,0.45)"; ctx.lineWidth = 2;
  for (let y = G + 16; y < H; y += 18) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  for (let x = 40; x < W; x += 120) for (let y = G; y < H; y += 36) { ctx.beginPath(); ctx.moveTo(x + (y % 72 ? 60 : 0), y); ctx.lineTo(x + (y % 72 ? 60 : 0), y + 18); ctx.stroke(); }
  ctx.fillStyle = "#f2c84a"; ctx.fillRect(0, G, W, 6);
  for (let x = 30; x < W; x += 70) {
    const f = ctx.createRadialGradient(x, G + 2, 0, x, G + 2, 22);
    f.addColorStop(0, "rgba(255,244,190,0.9)"); f.addColorStop(1, "rgba(255,244,190,0)");
    ctx.fillStyle = f; ctx.fillRect(x - 22, G - 20, 44, 44);
  }
  tex.refresh();
  return key;
}

/** 🏰 The Castle map (Once Upon a Seed...): a dusky sky over the queen's castle, its walls and towers, pennants flying. */
function buildCastleBackground(scene) {
  const key = "cage-round-up-castle";
  if (scene.textures.exists(key)) return key;
  const W = 1500, H = 844, G = T.groundY;
  const tex = scene.textures.createCanvas(key, W, H);
  const ctx = tex.getContext();
  const sky = ctx.createLinearGradient(0, 0, 0, G);
  sky.addColorStop(0, "#b9a8e0"); sky.addColorStop(0.6, "#f0c8d8"); sky.addColorStop(1, "#ffe4c0");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // a low sun and a few soft clouds
  const sun = ctx.createRadialGradient(260, G - 210, 10, 260, G - 210, 160);
  sun.addColorStop(0, "rgba(255,240,190,0.9)"); sun.addColorStop(1, "rgba(255,240,190,0)");
  ctx.fillStyle = sun; ctx.fillRect(100, G - 370, 320, 320);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  for (const [x, y] of [[180, 120], [620, 80], [1040, 140], [1360, 96]]) {
    for (const [dx, dy, r] of [[0, 0, 26], [26, -10, 32], [58, 0, 24], [30, 10, 24]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill(); }
  }
  // the castle, far off: towers with pointed roofs and pennants
  const stone = "#8c84a8", dark = "#6e6690", roof = "#6a3fb0";
  const tower = (x, w, h) => {
    ctx.fillStyle = stone; ctx.fillRect(x, G - h, w, h);
    for (let k = 0; k < w; k += 14) if ((k / 14) % 2 === 0) ctx.fillRect(x + k, G - h - 10, 10, 10); // battlements
    ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 6, G - h - 10); ctx.lineTo(x + w / 2, G - h - 10 - w * 1.1); ctx.lineTo(x + w + 6, G - h - 10); ctx.closePath(); ctx.fill();
    const top = G - h - 10 - w * 1.1;
    ctx.strokeStyle = "#3a3448"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + w / 2, top); ctx.lineTo(x + w / 2, top - 26); ctx.stroke();
    ctx.fillStyle = "#f5d23a"; ctx.beginPath(); ctx.moveTo(x + w / 2, top - 26); ctx.lineTo(x + w / 2 + 22, top - 20); ctx.lineTo(x + w / 2, top - 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2a2440"; for (let y = G - h + 24; y < G - 40; y += 46) { ctx.beginPath(); ctx.arc(x + w / 2, y, 6, Math.PI, 0); ctx.fill(); ctx.fillRect(x + w / 2 - 6, y, 12, 14); }
  };
  for (const [x0, scale] of [[120, 0.8], [760, 1]]) {
    const wallTop = G - 150 * scale;
    ctx.fillStyle = dark; ctx.fillRect(x0, wallTop, 560 * scale, G - wallTop);
    for (let k = 0; k < 560 * scale; k += 18) if ((k / 18) % 2 === 0) ctx.fillRect(x0 + k, wallTop - 12, 12, 12);
    ctx.fillStyle = "#3a3050"; ctx.beginPath(); ctx.arc(x0 + 280 * scale, G - 50 * scale, 40 * scale, Math.PI, 0); ctx.fill(); ctx.fillRect(x0 + 240 * scale, G - 50 * scale, 80 * scale, 50 * scale); // the gate
    tower(x0 - 30 * scale, 70 * scale, 260 * scale);
    tower(x0 + 220 * scale, 120 * scale, 360 * scale);
    tower(x0 + 520 * scale, 70 * scale, 240 * scale);
  }
  // the ground: castle lawn with a dirt path
  ctx.fillStyle = "#5aa04a"; ctx.fillRect(0, G, W, H - G);
  ctx.fillStyle = "#7ac05a"; ctx.fillRect(0, G, W, 5);
  ctx.fillStyle = "rgba(200,170,120,0.6)"; ctx.fillRect(0, G + 30, W, 20);
  ctx.strokeStyle = "#4a8a3c"; ctx.lineWidth = 2;
  for (let x = 4; x < W; x += 9) { ctx.beginPath(); ctx.moveTo(x, G + 4); ctx.lineTo(x + 2, G - 6 - (x % 5)); ctx.stroke(); }
  tex.refresh();
  return key;
}

function buildNightBackground(scene) {
  const key = "cage-round-up-night";
  if (scene.textures.exists(key)) return key;
  const W = 1500, H = 844, G = T.groundY;
  const tex = scene.textures.createCanvas(key, W, H);
  const ctx = tex.getContext();
  const sky = ctx.createLinearGradient(0, 0, 0, G);
  sky.addColorStop(0, "#141a40"); sky.addColorStop(1, "#3c3a78");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // stars (a fixed scatter, so every night looks the same)
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let k = 0; k < 260; k++) {
    ctx.fillStyle = `rgba(255,255,255,${0.35 + rnd() * 0.6})`;
    ctx.beginPath(); ctx.arc(rnd() * W, rnd() * (G - 120), 0.6 + rnd() * 1.6, 0, Math.PI * 2); ctx.fill();
  }
  // the moon
  const glow = ctx.createRadialGradient(1180, 150, 20, 1180, 150, 140);
  glow.addColorStop(0, "rgba(255,244,200,0.45)"); glow.addColorStop(1, "rgba(255,244,200,0)");
  ctx.fillStyle = glow; ctx.fillRect(1040, 10, 280, 280);
  ctx.fillStyle = "#fdf3c4"; ctx.beginPath(); ctx.arc(1180, 150, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(220,205,150,0.6)";
  for (const [x, y, r] of [[1162, 136, 9], [1196, 170, 7], [1190, 128, 5]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  // far hills and a line of treetops
  ctx.fillStyle = "#2a2e5c";
  ctx.beginPath(); ctx.moveTo(0, G);
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, G - 120 - Math.sin(x / 170) * 40 - Math.sin(x / 61) * 12);
  ctx.lineTo(W, G); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#1c2048";
  for (let x = -20; x < W + 40; x += 46 + ((x * 13) % 30)) {
    const h = 70 + ((x * 7) % 60);
    ctx.beginPath(); ctx.moveTo(x - 26, G); ctx.lineTo(x, G - h); ctx.lineTo(x + 26, G); ctx.closePath(); ctx.fill();
  }
  // fireflies
  for (let k = 0; k < 40; k++) {
    const x = rnd() * W, y = G - 30 - rnd() * 260;
    const f = ctx.createRadialGradient(x, y, 0, x, y, 8);
    f.addColorStop(0, "rgba(255,240,140,0.95)"); f.addColorStop(1, "rgba(255,240,140,0)");
    ctx.fillStyle = f; ctx.fillRect(x - 8, y - 8, 16, 16);
  }
  // the ground: dark grass with a moonlit edge
  ctx.fillStyle = "#24402e"; ctx.fillRect(0, G, W, H - G);
  ctx.fillStyle = "#3a6a4a"; ctx.fillRect(0, G, W, 5);
  ctx.strokeStyle = "#2f5a3c"; ctx.lineWidth = 2;
  for (let x = 4; x < W; x += 9) { ctx.beginPath(); ctx.moveTo(x, G + 4); ctx.lineTo(x + 2, G - 6 - (x % 5)); ctx.stroke(); }
  tex.refresh();
  return key;
}

export default class CageRoundUpScene extends Phaser.Scene {
  constructor() {
    super("CageRoundUpScene");
  }

  init(data) {
    // Birdrielle's secret run: her own hardcore level, flying as Birdrielle (ui/SecretGames.js)
    this.secretGame = data?.secretGame === "birdrielle" ? "birdrielle" : null;
    this.levelId = this.secretGame ? "birdrielle" : getLevel(data?.level ?? getSettings().roundupLevel).id;
    this.quick = this.secretGame ? null : data?.quick ?? null;
  }

  /** The bird you fly: Birdrielle in her secret run, otherwise your Cage Round Up pick. */
  flyerKey() {
    return this.secretGame ? miniBirdKey(this, { secret: "secret:birdrielle", emoji: "😎", tint: "#e8a05a" }) : pieceKey(this, "roundup");
  }

  preload() {
    // the sky (1500×844, pans sideways as Heather flies): loaded when you press play
    if (!this.textures.exists("cage-round-up-bg")) this.load.image("cage-round-up-bg", "assets/images/cage-round-up/background.png");
    addLoadBar(this);
  }

  create() {
    addPastelBackdrop(this); // shows around the game on wide screens
    // Background picture: fills the screen's height and pans sideways with progress
    this.map = mapFor("roundup");
    this.wood = this.map === "night" ? NIGHT_WOOD : { WOOD, WOOD_LIGHT, WOOD_DARK, WOOD_OUTLINE };
    // (the 🎵 Music Hall plays on the daytime look, but its scenery would hide the stage: it has its own hall)
    this.music = !this.secretGame && onMusicMap("roundup");
    this.bg = this.add.image(0, 0, this.map === "night" ? buildNightBackground(this) : this.map === "castle" ? buildCastleBackground(this) : this.music ? buildMusicBackground(this) : "cage-round-up-bg").setOrigin(0, 0);
    this.bg.setDisplaySize(this.bg.width * (GAME_HEIGHT / this.bg.height), GAME_HEIGHT);
    this.run = createRun(this.levelId);
    this.level = this.run.settings;
    this.ended = false;

    // Drifting feathers in the background
    this.feathers = Array.from({ length: 9 }, () => ({
      x: Math.random() * GAME_WIDTH,
      y: Math.random() * T.groundY,
      speed: 18 + Math.random() * 22,
      sway: Math.random() * Math.PI * 2,
      size: 6 + Math.random() * 6,
    }));
    this.featherLayer = this.add.graphics();

    this.branchLayer = this.add.graphics();
    this.cage = this.add.image(-200, T.cageY, "cage").setDisplaySize(CAGE_SIZE, CAGE_SIZE).setVisible(false);
    this.bird = fitPiece(this.add.image(T.birdX, T.birdStartY, this.flyerKey()), BIRD_SIZE, BIRD_SIZE).setDepth(5);
    this.birdScale = this.bird.scale;

    // Cockatoo distractions: gust streaks + a flurry of big leaves in front
    this.gustLayer = this.add.graphics().setDepth(7);
    this.flurryLayer = this.add.graphics().setDepth(8);
    this.flurry = this.level.distractions
      ? Array.from({ length: 7 }, (_, k) => ({
        x: GAME_WIDTH + k * 120, y: 140 + Math.random() * 560,
        speed: 70 + Math.random() * 60, spin: Math.random() * 6, size: 18 + Math.random() * 16,
        color: [0x6aa84f, 0xd98c3a, 0xc9a227, 0x8cc66d][k % 4],
      }))
      : [];

    // HUD
    addHomeButton(this, () => this.scene.start("HomeScene"));
    this.add.text(GAME_WIDTH / 2, 28, `${this.quick ? "⚡ " : ""}${this.level.bird} · ${this.level.level}`, {
      fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5).setDepth(10);
    this.progressLayer = this.add.graphics().setDepth(10);
    this.progressBird = fitPiece(this.add.image(0, 70, this.flyerKey()), 28, 28).setDepth(11);
    this.add.image(GAME_WIDTH - 30, 68, "cage").setDisplaySize(30, 30).setDepth(11);
    // (Always reset: this scene object is reused between runs, and a Cockatoo run
    // must never touch the hearts left over from a previous level — that froze the game.)
    this.hearts = null;
    if (this.level.lives > 0) {
      this.hearts = new Hearts(this, GAME_WIDTH / 2, 104, this.level.lives);
      this.hearts.icons.forEach((h) => h.setDepth(10));
    } else {
      this.add.text(GAME_WIDTH / 2, 104, "No hearts — one crash and it's over", {
        fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: COLORS.ink,
      }).setOrigin(0.5).setDepth(10);
    }
    this.countText = this.add.text(GAME_WIDTH / 2, 134, "", {
      fontFamily: FONT, fontSize: "14px", color: COLORS.inkSoft,
    }).setOrigin(0.5).setDepth(10);
    if (this.map === "night" || this.music) { // light HUD text over the night sky (or the dark concert hall)
      for (const o of this.children.list) if (o.type === "Text" && o.depth === 10) o.setColor("#f6ecd2");
    }
    this.message = this.add.text(GAME_WIDTH / 2, 300, this.secretGame ? "Tap to fly Birdrielle\naway from that job" : "Tap to round Heather up\nand fly her home", {
      fontFamily: FONT, fontSize: "21px", fontStyle: "bold", color: COLORS.ink,
      align: "center", backgroundColor: "rgba(255,255,255,0.55)", padding: { x: 16, y: 10 },
    }).setOrigin(0.5).setDepth(12);

    // One button: tap anywhere (except the Home button) or press Space
    this.input.on("pointerdown", (p) => {
      if (p.y < 50 && p.x < 110) return; // Home button area
      this.onTap();
    });
    this.input.keyboard?.on("keydown-SPACE", () => this.onTap());

    this.updateHud();
  }

  onTap() {
    if (this.run.status !== "ready" && this.run.status !== "playing") return;
    if (flap(this.run)) {
      this.message.setVisible(false);
      // Wing-flap feedback: a quick squash and stretch
      this.tweens.add({
        targets: this.bird, scaleY: this.birdScale * 0.85, scaleX: this.birdScale * 1.1,
        duration: 60, yoyo: true,
        onComplete: () => this.bird.setScale(this.birdScale),
      });
    }
  }

  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000; // don't jump if the tab was in the background
    const run = this.run;

    if (run.status === "ready") {
      this.bird.y = T.birdStartY + Math.sin(time / 250) * 8; // gentle hover until the first tap
    } else if (run.status === "playing") {
      const event = stepRun(run, dt);
      if (event === "passed") this.clearedGap();
      if (event === "hit") this.loseHeart();
      if (event === "crashed") this.gameOver();
      if (event === "won") this.win();
    } else if (run.status === "crashed") {
      // Tumble to the ground
      run.bird.vy = Math.min(run.bird.vy + T.gravity * dt, T.maxFallSpeed);
      run.bird.y = Math.min(T.groundY - T.birdRadius, run.bird.y + run.bird.vy * dt);
    }

    if (run.status !== "ready" && run.status !== "won") {
      this.bird.y = run.bird.y;
      // Tilt with speed: nose up on a flap, nose down in a dive
      const angle = run.status === "crashed" ? 90 : Phaser.Math.Clamp(run.bird.vy * 0.07, -25, 75);
      this.bird.setAngle(Phaser.Math.Linear(this.bird.angle, angle, 0.3));
      // Blink while she can't be hurt
      this.bird.setAlpha(run.invulnerable > 0 && Math.floor(time / 90) % 2 ? 0.3 : 1);
    }

    this.drawFeathers(dt);
    this.drawBranches();
    this.drawCage();
    this.drawDistractions(dt, time);
    this.bg.x = -progress(run) * (this.bg.displayWidth - GAME_WIDTH);
    this.updateHud();
  }

  // ---------- drawing ----------

  drawFeathers(dt) {
    const g = this.featherLayer;
    g.clear();
    for (const f of this.feathers) {
      f.y += f.speed * dt;
      f.sway += dt * 1.5;
      if (f.y > T.groundY) {
        f.y = -10;
        f.x = Math.random() * GAME_WIDTH;
      }
      const x = f.x + Math.sin(f.sway) * 14;
      g.fillStyle(0xffffff, 0.55);
      g.fillEllipse(x, f.y, f.size * 0.45, f.size * 1.6);
      g.lineStyle(1, 0xffffff, 0.8);
      g.lineBetween(x, f.y - f.size * 0.8, x, f.y + f.size * 0.8);
    }
  }

  /**
   * Perches: an upright wooden stick from the top and from the ground, each
   * ending in a crossbar at the gap — like the perches in a bird cage. Drawn
   * from the same shapes the game uses for collisions, so what you see is
   * exactly what you hit.
   */
  drawBranches() {
    const g = this.branchLayer;
    g.clear();
    for (const b of this.run.branches) {
      const [topStick, topBar, bottomStick, bottomBar] = branchRects(b);
      if (this.music) { // 🎵 a stage-light truss with a spotlight bar, and a keyboard on its stand
        this.drawTruss(g, topStick); this.drawLightBar(g, topBar);
        this.drawMicStand(g, bottomStick); this.drawKeyboard(g, bottomBar);
      } else if (this.map === "castle") { // 🏰 an iron chain with a banded beam, and a stone pillar with battlements
        this.drawChain(g, topStick); this.drawBeam(g, topBar);
        this.drawPillar(g, bottomStick); this.drawBattlement(g, bottomBar);
      } else {
        for (const stick of [topStick, bottomStick]) this.drawStick(g, stick);
        for (const bar of [topBar, bottomBar]) this.drawCrossbar(g, bar);
      }
    }
  }

  // ---------- 🎵 Music Hall obstacles (the same shapes as the perches, so they hit the same) ----------

  /** A black lighting truss hanging from the rafters: two rails with zigzag bracing. */
  drawTruss(g, r) {
    const top = r.y - 12;
    const bottom = r.y + r.h;
    g.fillStyle(0x1c1a22, 0.85);
    g.fillRect(r.x + 3, top, r.w - 6, bottom - top);
    g.lineStyle(4, 0x8a8794, 1);
    g.lineBetween(r.x + 4, top, r.x + 4, bottom);
    g.lineBetween(r.x + r.w - 4, top, r.x + r.w - 4, bottom);
    g.lineStyle(2.5, 0x6a6772, 1);
    let left = true;
    for (let y = top; y < bottom - 4; y += 22) {
      const y2 = Math.min(bottom, y + 22);
      g.lineBetween(left ? r.x + 4 : r.x + r.w - 4, y, left ? r.x + r.w - 4 : r.x + 4, y2);
      g.lineBetween(r.x + 4, y2, r.x + r.w - 4, y2);
      left = !left;
    }
    g.lineStyle(2, 0x0c0b10, 1);
    g.strokeRect(r.x + 2, top, r.w - 4, bottom - top);
  }

  /** The bar at the bottom of the truss: a row of stage lamps, glowing. */
  drawLightBar(g, r) {
    g.fillStyle(0x24222b, 1);
    g.fillRoundedRect(r.x, r.y, r.w, r.h, 4);
    const colours = [0xfff1a8, 0xff9fd0, 0xa8e6ff];
    for (let k = 0; k < 3; k++) {
      const cx = r.x + r.w * (0.2 + k * 0.3);
      g.fillStyle(colours[k], 0.28);
      g.fillCircle(cx, r.y + r.h, r.h * 0.95);
      g.fillStyle(colours[k], 1);
      g.fillCircle(cx, r.y + r.h / 2 + 1, r.h * 0.34);
    }
    g.lineStyle(2.5, 0x0c0b10, 1);
    g.strokeRoundedRect(r.x, r.y, r.w, r.h, 4);
  }

  /** A chrome keyboard stand rising from the stage, with clamp rings. */
  drawMicStand(g, r) {
    const top = r.y;
    const h = r.h + 24;
    g.fillStyle(0xb8bcc6, 1);
    g.fillRoundedRect(r.x + 3, top, r.w - 6, h, 6);
    g.fillStyle(0xffffff, 0.8);
    g.fillRoundedRect(r.x + 7, top + 4, 5, h - 8, 2);
    g.fillStyle(0x4a4d57, 1);
    for (let y = top + 40; y < top + r.h - 20; y += 110) g.fillRoundedRect(r.x, y, r.w, 9, 3);
    g.lineStyle(2.5, 0x2a2c33, 1);
    g.strokeRoundedRect(r.x + 3, top, r.w - 6, h, 6);
  }

  /** The keyboard on top of the stand: white keys with black ones between. */
  drawKeyboard(g, r) {
    g.fillStyle(0x1c1a22, 1);
    g.fillRoundedRect(r.x, r.y, r.w, r.h, 3);
    const keys = 10;
    const kw = (r.w - 4) / keys;
    g.fillStyle(0xfbf8f2, 1);
    for (let k = 0; k < keys; k++) g.fillRect(r.x + 2 + k * kw + 0.5, r.y + 2, kw - 1, r.h - 4);
    g.fillStyle(0x111015, 1);
    for (let k = 1; k < keys; k++) if (k % 7 !== 3 && k % 7 !== 0) g.fillRect(r.x + 2 + k * kw - kw * 0.3, r.y + 2, kw * 0.6, (r.h - 4) * 0.6);
    g.lineStyle(2.5, 0x0c0b10, 1);
    g.strokeRoundedRect(r.x, r.y, r.w, r.h, 3);
  }

  // ---------- 🏰 Castle obstacles ----------

  /** A heavy iron chain hanging from above. */
  drawChain(g, r) {
    const top = r.y - 12;
    const bottom = r.y + r.h;
    const cx = r.x + r.w / 2;
    let k = 0;
    for (let y = top; y < bottom; y += 20, k++) {
      const len = Math.min(26, bottom - y + 4);
      if (k % 2 === 0) { // a link seen face-on
        g.fillStyle(0x5d5f66, 1); g.fillRoundedRect(r.x + 2, y, r.w - 4, len, 10);
        g.fillStyle(0x2a2a30, 1); g.fillRoundedRect(r.x + 9, y + 6, r.w - 18, Math.max(2, len - 12), 4);
        g.lineStyle(2, 0x1a1a1e, 1); g.strokeRoundedRect(r.x + 2, y, r.w - 4, len, 10);
        g.lineStyle(2, 0xa6a8b0, 0.8); g.lineBetween(r.x + 6, y + 6, r.x + 6, y + len - 6);
      } else { // a link side-on
        g.fillStyle(0x6c6e76, 1); g.fillRoundedRect(cx - 5, y - 2, 10, len + 4, 5);
        g.lineStyle(2, 0x1a1a1e, 1); g.strokeRoundedRect(cx - 5, y - 2, 10, len + 4, 5);
      }
    }
  }

  /** The beam on the chain: dark oak with iron bands and rivets. */
  drawBeam(g, r) {
    g.fillStyle(0x6b4423, 1);
    g.fillRoundedRect(r.x, r.y, r.w, r.h, 3);
    g.lineStyle(1.5, 0x4a2e16, 0.8);
    g.lineBetween(r.x + 4, r.y + r.h * 0.4, r.x + r.w - 4, r.y + r.h * 0.4);
    g.fillStyle(0x3d3f45, 1);
    for (const fx of [0.12, 0.5, 0.88]) g.fillRect(r.x + r.w * fx - 4, r.y, 8, r.h);
    g.fillStyle(0xc9ccd3, 1);
    for (const fx of [0.12, 0.5, 0.88]) { g.fillCircle(r.x + r.w * fx, r.y + 4, 1.6); g.fillCircle(r.x + r.w * fx, r.y + r.h - 4, 1.6); }
    g.lineStyle(2.5, 0x2a1a0c, 1);
    g.strokeRoundedRect(r.x, r.y, r.w, r.h, 3);
  }

  /** A grey stone pillar, its blocks staggered. */
  drawPillar(g, r) {
    const top = r.y;
    const h = r.h + 24;
    g.fillStyle(0x9a958c, 1);
    g.fillRect(r.x, top, r.w, h);
    g.lineStyle(1.5, 0x5f5a52, 1);
    let row = 0;
    for (let y = top + 18; y < top + h; y += 18, row++) {
      g.lineBetween(r.x, y, r.x + r.w, y);
      const mid = r.x + (row % 2 ? r.w * 0.35 : r.w * 0.68);
      g.lineBetween(mid, y, mid, Math.min(y + 18, top + h));
    }
    g.fillStyle(0xbdb8ae, 0.7);
    g.fillRect(r.x + 3, top + 2, 4, h - 4);
    g.fillStyle(0x6f8f4a, 0.8); // a little moss near the ground
    g.fillEllipse(r.x + r.w * 0.3, top + r.h - 6, 14, 7);
    g.lineStyle(2.5, 0x3d3a34, 1);
    g.strokeRect(r.x, top, r.w, h);
  }

  /** The top of the pillar: a stone ledge with battlements. */
  drawBattlement(g, r) {
    g.fillStyle(0xaaa59b, 1);
    g.fillRect(r.x, r.y, r.w, r.h);
    g.fillStyle(0x6e6a62, 1);
    for (const fx of [0.25, 0.5, 0.75]) g.fillRect(r.x + r.w * fx - 4, r.y, 8, r.h * 0.45);
    g.lineStyle(1.5, 0x5f5a52, 1);
    g.lineBetween(r.x, r.y + r.h * 0.6, r.x + r.w, r.y + r.h * 0.6);
    g.lineStyle(2.5, 0x3d3a34, 1);
    g.strokeRect(r.x, r.y, r.w, r.h);
  }

  /** An upright dowel with a highlight down one side and a few grain marks. */
  drawStick(g, r) {
    const { WOOD, WOOD_LIGHT, WOOD_DARK, WOOD_OUTLINE } = this.wood;
    const top = r.y - 12;
    const h = r.h + 24; // runs off the screen edge / into the ground
    g.fillStyle(WOOD, 1);
    g.fillRoundedRect(r.x, top, r.w, h, r.w / 2);
    g.fillStyle(WOOD_LIGHT, 1);
    g.fillRoundedRect(r.x + 5, top + 6, 6, h - 12, 3);
    g.lineStyle(2, WOOD_DARK, 0.55);
    for (let y = r.y + 30; y < r.y + r.h - 20; y += 70) {
      g.lineBetween(r.x + r.w * 0.55, y, r.x + r.w * 0.55, y + 22);
      g.lineBetween(r.x + r.w * 0.75, y + 34, r.x + r.w * 0.75, y + 48);
    }
    g.lineStyle(3, WOOD_OUTLINE, 1);
    g.strokeRoundedRect(r.x, top, r.w, h, r.w / 2);
  }

  /** The perch crossbar: a rounded bar with knobbed ends. */
  drawCrossbar(g, r) {
    const { WOOD, WOOD_LIGHT, WOOD_DARK, WOOD_OUTLINE } = this.wood;
    const knob = r.h * 0.75;
    g.fillStyle(WOOD, 1);
    g.fillRoundedRect(r.x, r.y, r.w, r.h, r.h / 2);
    g.fillStyle(WOOD_LIGHT, 1);
    g.fillRoundedRect(r.x + 6, r.y + 3, r.w - 12, 4, 2);
    g.lineStyle(3, WOOD_OUTLINE, 1);
    g.strokeRoundedRect(r.x, r.y, r.w, r.h, r.h / 2);
    g.fillStyle(WOOD_DARK, 1);
    g.fillCircle(r.x + knob * 0.7, r.y + r.h / 2, knob * 0.55);
    g.fillCircle(r.x + r.w - knob * 0.7, r.y + r.h / 2, knob * 0.55);
  }

  drawCage() {
    const c = this.run.cage;
    if (!c) return;
    this.cage.setVisible(true).setPosition(c.x, c.y);
  }

  /** Cockatoo only: gust streaks showing which way the wind pushes, and a leaf flurry. */
  drawDistractions(dt, time) {
    if (!this.level.distractions) return;
    const gust = this.run.gust;
    const gl = this.gustLayer;
    gl.clear();
    if (gust.left > 0 && this.run.status === "playing") {
      gl.lineStyle(3, 0xffffff, 0.7);
      for (let k = 0; k < 7; k++) {
        const x = 30 + k * 55;
        const y = ((time * 0.6 * gust.dir + k * 97) % 700 + 700) % 700 + 100;
        gl.lineBetween(x, y, x, y + 46 * gust.dir);
        // chevron pointing the way the wind blows
        gl.lineBetween(x, y + 46 * gust.dir, x - 7, y + 34 * gust.dir);
        gl.lineBetween(x, y + 46 * gust.dir, x + 7, y + 34 * gust.dir);
      }
    }
    const fl = this.flurryLayer;
    fl.clear();
    for (const leaf of this.flurry) {
      leaf.x -= leaf.speed * dt;
      leaf.spin += dt * 2;
      if (leaf.x < -40) {
        leaf.x = GAME_WIDTH + 40 + Math.random() * 200;
        leaf.y = 140 + Math.random() * 560;
      }
      const y = leaf.y + Math.sin(leaf.spin) * 20;
      fl.fillStyle(leaf.color, 0.85);
      fl.fillEllipse(leaf.x, y, leaf.size * (0.6 + 0.4 * Math.abs(Math.cos(leaf.spin))), leaf.size * 0.55);
    }
  }

  updateHud() {
    const p = progress(this.run);
    const left = 40;
    const right = GAME_WIDTH - 54;
    const g = this.progressLayer;
    g.clear();
    g.fillStyle(0xffffff, 0.6);
    g.fillRoundedRect(left, 64, right - left, 10, 5);
    g.fillStyle(0x3d3529, 1);
    g.fillRoundedRect(left, 64, Math.max(10, (right - left) * p), 10, 5);
    g.lineStyle(1.5, 0x000000, 0.6);
    g.strokeRoundedRect(left, 64, right - left, 10, 5);
    this.progressBird.setX(left + (right - left) * p);
    this.countText.setText(`${Math.min(this.run.passed, this.level.branches)} / ${this.level.branches} branches`);
  }

  // ---------- clearing a gap ----------

  /** Made it through a gap: screech + a star in the current background colour. */
  clearedGap() {
    feedbackCorrect(this);
    const x = T.birdX + 34;
    const y = this.run.bird.y - 34;
    const star = this.add.graphics({ x, y }).setDepth(9);
    const points = (outer, inner) => Array.from({ length: 10 }, (_, k) => {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const r = k % 2 === 0 ? outer : inner;
      return new Phaser.Geom.Point(Math.cos(a) * r, Math.sin(a) * r);
    });
    // Filled with the background colour; dark outline + white shine so it stands out against it
    star.fillStyle(currentBackdropColor(), 1);
    star.fillPoints(points(22, 9), true);
    star.lineStyle(3, 0x3d3529, 1);
    star.strokePoints(points(22, 9), true);
    star.fillStyle(0xffffff, 0.85);
    star.fillCircle(-5, -6, 3.5);
    star.setScale(0.3);
    this.tweens.add({ targets: star, scale: 1.15, duration: 180, ease: "Back.easeOut" });
    this.tweens.add({
      targets: star, y: y - 80, angle: 40, alpha: 0, duration: 900, delay: 150, ease: "Quad.easeIn",
      onComplete: () => star.destroy(),
    });
  }

  // ---------- hearts and the end of a run ----------

  /** Lost a heart but still flying: angry Heather in the corner — bigger each time — and the game keeps going. */
  loseHeart() {
    const lost = this.level.lives - this.run.hearts; // 1 on the first heart lost, 2 on the second…
    feedbackWrong(this, { subtle: true, size: ANGRY_START + (lost - 1) * ANGRY_GROWTH });
    this.hearts?.set(this.run.hearts);
  }

  gameOver() {
    if (this.ended) return;
    this.ended = true;
    this.hearts?.set(0);
    this.cameras.main.shake(160, 0.008);
    if (this.secretGame) { this.time.delayedCall(600, () => secretLost(this, this.secretGame, "Back to the miserable job… Birdrielle says try again.")); return; }
    // Hateful Heather, then "Try again" (same bird) or "Return to home"
    this.time.delayedCall(600, () => playJumpscare(this, {
      onRetry: () => this.scene.restart({ level: this.levelId, quick: this.quick }),
    }));
  }

  win() {
    if (this.secretGame) {
      if (this.ended) return;
      this.ended = true;
      feedbackCorrect(this);
      const c = this.run.cage;
      this.tweens.add({ targets: this.bird, x: c.x, y: c.y + 18, angle: 0, scale: this.birdScale * 0.75, duration: 450, ease: "Quad.easeOut" });
      this.time.delayedCall(900, () => secretWon(this, this.secretGame, "New job, who dis? Birdrielle is cool like that."));
      return;
    }
    earnPoints(this, { won: true, tier: ["parakeet", "conure", "cockatiel", "macaw"].indexOf(this.levelId) + 1, mistakes: this.level.lives - this.run.hearts });
    if (this.ended) return;
    this.ended = true;
    feedbackCorrect(this);
    const c = this.run.cage;
    this.bird.setAlpha(1);
    // Heather settles inside the cage
    this.tweens.add({
      targets: this.bird, x: c.x, y: c.y + 18, angle: 0, scale: this.birdScale * 0.75,
      duration: 450, ease: "Quad.easeOut",
    });
    const index = LEVELS.findIndex((l) => l.id === this.levelId);
    const next = LEVELS[index + 1];
    this.time.delayedCall(900, () => {
      showDialog(this, {
        payout: payoutText(this),
        title: "Home Sweet Home!",
        message: `Heather is back in her cage on ${this.level.bird}.`,
        primary: this.quick
          ? { label: "Next level ⚡", onPress: () => startQuickGame(this, this.quick) }
          : next
            ? { label: `Try ${next.bird} →`, onPress: () => { setSetting("roundupLevel", next.id); this.scene.restart({ level: next.id }); } }
            : { label: "Play again", onPress: () => this.scene.restart({ level: this.levelId }) },
        secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
        depth: 20,
      });
    });
  }
}
