// Retreat — Maysilee runs right through a cozy house while a giant hand chases
// him from the left. Space / Up / W or tap to jump (hold for higher), Down / S
// or the Duck button to crouch. The rules live in logic/Retreat.js.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import {
  OBSTACLES, TUNING, createRun, pressJump, releaseJump, setCrouch, step,
} from "../logic/Retreat.js";
import { FONT, addHomeButton, confirmLeave, showDialog } from "../ui/Common.js";
import { feedbackCorrect, feedbackWrong } from "../ui/Feedback.js";
import { playJumpscare } from "../ui/Jumpscare.js";
import { addPastelBackdrop, followBackdrop, tone } from "../ui/Backdrop.js";
import { getSettings, setSetting } from "../ui/Settings.js";
import { levelOf, tierOf } from "../logic/Difficulty.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { flap, step as footstep, trill, warn } from "../ui/Sfx.js";
import { MID_H, WALL_H, buildRetreatCastleObstacles, buildRetreatCastleTextures, buildRetreatMapTextures, buildRetreatMusicTextures, buildRetreatTextures } from "../ui/RetreatArt.js";
import { mapFor } from "../ui/Maps.js";
import { earnPoints, payoutText } from "../ui/Points.js";
import { fitPiece, pieceKey } from "../ui/Pieces.js";
import { secretGameWanted, triggerSecretGame } from "../ui/SecretHook.js";

/** A little stone T-rex on a plinth (Retreat's dinosaur statue, 34×44). */
function buildDinoTexture(scene) {
  if (scene.textures.exists("rt-dino")) return "rt-dino";
  const tex = scene.textures.createCanvas("rt-dino", 34, 44);
  const ctx = tex.getContext();
  ctx.fillStyle = "#8b8478"; ctx.strokeStyle = "#4a443c"; ctx.lineWidth = 1.5;
  ctx.fillRect(3, 36, 28, 8); ctx.strokeRect(3.5, 36.5, 27, 7);
  ctx.fillStyle = "#a9a194";
  ctx.beginPath();
  ctx.moveTo(6, 36); ctx.lineTo(9, 26); ctx.lineTo(2, 22); ctx.lineTo(10, 20); // tail
  ctx.quadraticCurveTo(14, 10, 20, 9); ctx.lineTo(22, 3); ctx.lineTo(31, 4); ctx.lineTo(32, 9); // head
  ctx.lineTo(26, 10); ctx.lineTo(24, 14); ctx.lineTo(28, 16); ctx.lineTo(23, 17); // arm
  ctx.quadraticCurveTo(24, 24, 20, 28); ctx.lineTo(22, 36); ctx.lineTo(17, 36); ctx.lineTo(16, 30); ctx.lineTo(12, 30); ctx.lineTo(12, 36);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#2a2620"; ctx.fillRect(26, 5, 2, 2);
  tex.refresh();
  return "rt-dino";
}

const PLAY_TOP = 146;
const FLOOR_Y = 560;
const OVERHANG = OBSTACLES.lamp.bottom; // overhead things hang down to this far above the floor
const OVERHEAD_LEN = FLOOR_Y - OVERHANG - PLAY_TOP;
const BIRD = 64;

/** Draw Retreat's art (BootScene calls this, so the home card can use it too). */
export function prepareRetreatArt(scene) {
  buildRetreatTextures(scene, FLOOR_Y - PLAY_TOP, OVERHEAD_LEN);
}

/** A more (f > 1) or less colourful version of a colour, same average. */
function saturate(color, f) {
  const r = (color >> 16) & 255, g = (color >> 8) & 255, b = color & 255;
  const m = (r + g + b) / 3;
  const ch = (v) => Math.max(0, Math.min(255, Math.round(m + (v - m) * f)));
  return (ch(r) << 16) | (ch(g) << 8) | ch(b);
}

/** Two colours multiplied together, like a tint. */
function multiply(a, b) {
  const ch = (sh) => Math.round((((a >> sh) & 255) * ((b >> sh) & 255)) / 255);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

export default class RetreatScene extends Phaser.Scene {
  constructor() {
    super("RetreatScene");
  }

  init(data) {
    this.mode = data?.mode ?? getSettings().retreatMode; // chosen on the home page
    this.quick = data?.quick ?? null;
    if (this.quick) this.mode = "story";
  }

  create() {
    addPastelBackdrop(this);
    prepareRetreatArt(this);
    this.level = levelOf(getSettings().retreatLevel);
    this.run = createRun({ mode: this.mode, level: this.level, dinos: this.level === "normal" || this.level === "hard" });
    this.run.dinoTrigger = secretGameWanted("maysilee"); // (the Maysisourus: only until you've won it; the statues stay harmless)
    this.started = false;
    this.ended = false;
    this.dialog = null;
    this.sprites = new Map();
    this.stepTimer = 0;
    this.stepAlt = false;
    this.warnTimer = 0;
    this.lunge = 0;

    // Room: wall, furniture, floor (parallax layers), in the chosen map (ui/Maps.js)
    const map = mapFor("retreat");
    if (map === "castle") { buildRetreatCastleTextures(this); buildRetreatCastleObstacles(this, OVERHEAD_LEN); }
    else if (map === "music") buildRetreatMusicTextures(this, OVERHEAD_LEN);
    else if (map !== "house") buildRetreatMapTextures(this, OVERHEAD_LEN);
    const sfx = map === "house" ? "" : `-${map}`;
    this.sfx = sfx; // the obstacles are drawn for the map too (same sizes and hitboxes everywhere)
    const backWall = this.add.rectangle(0, PLAY_TOP, GAME_WIDTH, FLOOR_Y - PLAY_TOP, { house: 0xf6e7cf, garden: 0x9fd4f2, midnight: 0x2a2f5a, castle: 0xb8b0c4, music: 0x2a1a4a }[map] ?? 0xf6e7cf).setOrigin(0);
    this.wall = this.add.tileSprite(0, FLOOR_Y - WALL_H, GAME_WIDTH, WALL_H, `rt-wall${sfx}`).setOrigin(0);
    this.mid = this.add.tileSprite(0, FLOOR_Y - MID_H, GAME_WIDTH, MID_H, `rt-mid${sfx}`).setOrigin(0);
    this.floor = this.add.tileSprite(0, FLOOR_Y, GAME_WIDTH, 80, `rt-floor${sfx}`).setOrigin(0);
    // The house takes on the background colour as it rotates: the same idea as
    // the Birddoku / Preening boards, but tinted LIGHT (full brightness) rather
    // than darkened, so the room stays bright and the obstacles stand out.
    if (map === "house") followBackdrop(this, (bg) => { // (the supporter maps keep their own colours)
      const tint = tone(saturate(bg, 2.2), 0.97); // the background's hue, light but clearly coloured
      backWall.setFillStyle(multiply(0xffffff, tone(bg, 0.95)));
      this.wall.setTint(tint);
      this.mid.setTint(tint);
      this.floor.setTint(tint);
    });
    const frame = this.add.graphics().setDepth(8);
    frame.lineStyle(3, 0x000000, 1);
    frame.strokeRect(1, PLAY_TOP, GAME_WIDTH - 2, FLOOR_Y + 80 - PLAY_TOP);

    this.shelf = this.add.image(-500, FLOOR_Y, "rt-shelf").setOrigin(0, 1).setDepth(2);
    // Heather waits on top of the bookshelf: the safe spot Maysilee is flying back to
    this.safeHeather = this.add.image(-500, FLOOR_Y - 278, "heather").setOrigin(0.5, 1).setDisplaySize(78, 78).setDepth(2);
    this.bird = fitPiece(this.add.image(TUNING.birdX, FLOOR_Y, pieceKey(this, "retreat")).setOrigin(0.5, 1), BIRD, BIRD).setDepth(5);
    this.birdScale = this.bird.scaleX;
    this.shadow = this.add.ellipse(TUNING.birdX, FLOOR_Y, 34, 8, 0x000000, 0.2).setDepth(4);
    this.hand = this.add.image(-300, FLOOR_Y - 60, "rt-hand").setOrigin(1, 0.5).setDepth(6);
    this.danger = this.add.rectangle(0, PLAY_TOP, 60, FLOOR_Y + 80 - PLAY_TOP, 0xd63a3a, 0).setOrigin(0).setDepth(7);

    // HUD
    addHomeButton(this, () => this.askHome());
    this.muteButton = this.add.text(GAME_WIDTH - 14, 14, "", {
      fontFamily: FONT, fontSize: "22px", color: COLORS.text, // big, easy-to-hit 🔊 / 🔇
      backgroundColor: "#3a3226", padding: { x: 0, y: 7 }, fixedWidth: 50, align: "center",
    }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true })
      .onTap(() => { setSetting("sfx", !getSettings().sfx); this.updateMute(); });
    this.updateMute();
    this.add.text(GAME_WIDTH / 2, 50, "Retreat", {
      fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);
    this.subtitle = this.add.text(GAME_WIDTH / 2, 80, "", {
      fontFamily: FONT, fontSize: "14px", color: COLORS.inkSoft,
    }).setOrigin(0.5);
    this.feathers = Array.from({ length: this.run.maxFeathers }, (_, k) => this.add.image(26 + k * 26, 112, "rt-feather").setDisplaySize(24, 24));
    this.distText = this.add.text(GAME_WIDTH / 2, 112, "", {
      fontFamily: FONT, fontSize: "17px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);
    this.bestText = this.add.text(GAME_WIDTH - 14, 112, "", {
      fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: COLORS.inkSoft,
    }).setOrigin(1, 0.5);
    this.progress = this.add.graphics();

    this.addControls();
    this.updateHud();
    this.countIn();
  }

  // ---------- controls ----------

  addControls() {
    const y = FLOOR_Y + 80 + 76;
    const mk = (x, label, down, up) => {
      const g = this.add.graphics();
      const draw = (pressed) => {
        g.clear();
        g.fillStyle(0x000000, 0.2);
        g.fillRoundedRect(x - 76, y - 38 + 4, 152, 76, 20);
        g.fillStyle(pressed ? 0xe8c454 : 0xf2d16b, 1);
        g.fillRoundedRect(x - 76, y - 38 + (pressed ? 3 : 0), 152, 76, 20);
        g.lineStyle(3, 0x000000, 1);
        g.strokeRoundedRect(x - 76, y - 38 + (pressed ? 3 : 0), 152, 76, 20);
      };
      draw(false);
      this.add.text(x, y, label, { fontFamily: FONT, fontSize: "22px", fontStyle: "bold", color: "#1d1a14" }).setOrigin(0.5);
      const zone = this.add.zone(x, y, 152, 76).setInteractive();
      zone.on("pointerdown", () => { draw(true); down(); });
      const release = () => { draw(false); up(); };
      zone.on("pointerup", release);
      zone.on("pointerout", release);
    };
    mk(GAME_WIDTH / 2 - 92, "▼ Duck", () => this.crouch(true), () => this.crouch(false));
    mk(GAME_WIDTH / 2 + 92, "▲ Jump", () => this.jump(true), () => this.jump(false));
    this.add.text(GAME_WIDTH / 2, y + 58, "Tap or swipe up to jump (hold = higher)  ·  Swipe down to duck", {
      fontFamily: FONT, fontSize: "11px", color: COLORS.inkSoft,
    }).setOrigin(0.5);

    // In the room: tap or swipe up = jump, swipe down = duck (while the finger stays down).
    // A touch waits for the finger to move (or SWIPE_WAIT ms) before it decides.
    const SWIPE = 18; // px of movement that counts as a swipe
    const SWIPE_WAIT = 120;
    const room = this.add.zone(GAME_WIDTH / 2, (PLAY_TOP + FLOOR_Y + 80) / 2, GAME_WIDTH, FLOOR_Y + 80 - PLAY_TOP).setInteractive();
    this.gesture = null; // { y, mode: "pending" | "jump" | "duck", timer }
    room.on("pointerdown", (p) => {
      this.gesture = { y: p.y, mode: "pending" };
      this.gesture.timer = this.time.delayedCall(SWIPE_WAIT, () => {
        if (this.gesture?.mode === "pending") { this.gesture.mode = "jump"; this.jump(true); }
      });
    });
    this.input.on("pointermove", (p) => {
      const g = this.gesture;
      if (!g || !p.isDown) return;
      const dy = p.y - g.y;
      if (dy > SWIPE && g.mode !== "duck") {
        if (g.mode === "jump") this.jump(false);
        g.mode = "duck"; this.crouch(true);
      } else if (dy < -SWIPE && g.mode === "pending") {
        g.mode = "jump"; this.jump(true);
      }
    });
    const endGesture = () => {
      const g = this.gesture;
      this.gesture = null;
      if (!g) return this.jump(false);
      g.timer?.remove();
      if (g.mode === "pending") { this.jump(true); this.jump(false); } // a quick tap: a little hop
      else if (g.mode === "jump") this.jump(false);
      else this.crouch(false);
    };
    this.input.on("pointerup", endGesture);
    this.input.on("pointerupoutside", endGesture);

    const kb = this.input.keyboard;
    if (kb) {
      for (const k of ["SPACE", "UP", "W"]) {
        kb.on(`keydown-${k}`, (e) => { if (!e.repeat) this.jump(true); });
        kb.on(`keyup-${k}`, () => this.jump(false));
      }
      for (const k of ["DOWN", "S"]) {
        kb.on(`keydown-${k}`, () => this.crouch(true));
        kb.on(`keyup-${k}`, () => this.crouch(false));
      }
      kb.addCapture?.(["SPACE", "UP", "DOWN"]);
    }
  }

  jump(down) {
    if (!this.started || this.ended || this.dialog) return;
    if (down) pressJump(this.run);
    else if (this.run.jumpHeld) releaseJump(this.run);
  }

  crouch(on) {
    if (!this.started || this.ended) return setCrouch(this.run, false);
    setCrouch(this.run, on);
  }

  // ---------- start / count-in ----------

  countIn() {
    const t = this.add.text(GAME_WIDTH / 2, 330, "Ready…", {
      fontFamily: FONT, fontSize: "40px", fontStyle: "bold", color: "#ffffff", stroke: "#3d3529", strokeThickness: 6,
    }).setOrigin(0.5).setDepth(20);
    this.time.delayedCall(800, () => t.setText("Run!"));
    this.time.delayedCall(1300, () => {
      t.destroy();
      this.started = true;
      warn();
    });
    this.updateHud();
  }

  // ---------- frame loop ----------

  update(_time, delta) {
    const dt = delta / 1000;
    const run = this.run;
    if (this.started && !this.ended) {
      const ev = step(run, dt);
      if (ev.jumped) flap();
      if (ev.landed) footstep(true);
      if (ev.hit) this.onHit();
      if (ev.dino) this.bonkDino(ev.dino, ev.dinoTrio);
      if (ev.caught) this.lose();
      if (ev.won) this.win();
      if (run.onGround && !run.crouching) {
        this.stepTimer -= dt;
        if (this.stepTimer <= 0) {
          this.stepTimer = 60 / run.speed;
          this.stepAlt = !this.stepAlt;
          footstep(this.stepAlt);
        }
      }
      // Worried chirps when the hand is close
      this.warnTimer -= dt;
      if (run.hand < 35 && this.warnTimer <= 0) {
        warn();
        this.warnTimer = 0.4 + run.hand / 30;
      }
    }
    const moving = this.started && !this.ended ? run.speed * dt : this.started ? 0 : 40 * dt;
    this.wall.tilePositionX += moving * 0.15;
    this.mid.tilePositionX += moving * 0.45;
    this.floor.tilePositionX += moving;
    this.drawWorld();
    this.updateHud();
  }

  drawWorld() {
    const run = this.run;
    const t = this.time.now / 1000;

    // Obstacles
    const live = new Set();
    for (const o of run.obstacles) {
      live.add(o.id);
      let s = this.sprites.get(o.id);
      if (!s) s = this.addObstacle(o);
      s.x = o.x;
      if (o.kind === "ball") s.list[0].angle -= ((run.speed + o.roll) / 15) * (this.game.loop.delta / 16);
    }
    for (const [id, s] of this.sprites) if (!live.has(id)) { s.destroy(); this.sprites.delete(id); }

    // Heather
    const crouched = run.crouching && run.onGround;
    const bob = run.onGround && this.started && !this.ended ? Math.abs(Math.sin(t * 16)) * -3 : 0;
    this.bird.y = FLOOR_Y + run.y + bob;
    this.bird.setScale(this.birdScale * (crouched ? 1.15 : 1), this.birdScale * (crouched ? 0.55 : 1));
    this.bird.angle = run.onGround ? 0 : Phaser.Math.Clamp(run.vy / 40, -18, 18);
    this.bird.alpha = run.invulnerable > 0 ? (Math.floor(t * 12) % 2 ? 0.35 : 1) : 1;
    this.shadow.setScale(1 + run.y / 200, 1);

    // The hand: closer as run.hand drops, with a lunge after a hit
    this.lunge = Math.max(0, this.lunge - this.game.loop.delta * 0.12);
    const tip = TUNING.birdX - 16 - run.hand * 1.9 + this.lunge + Math.sin(t * 5) * 6;
    this.hand.x = tip;
    this.hand.y = FLOOR_Y - 70 + Math.sin(t * 3.3) * 10;
    this.danger.fillAlpha = run.hand < 35 && !this.ended ? (0.18 + Math.sin(t * 10) * 0.08) * (1 - run.hand / 35) : 0;

    // The bookshelf sanctuary slides in at the end of the Story Run
    if (run.mode === "story") {
      const left = (TUNING.storyDistance - run.distance) * TUNING.pxPerMetre;
      this.shelf.x = TUNING.birdX + left - 20;
      this.safeHeather.x = this.shelf.x + 65;
    }
  }

  /** Skipped the Maysisourus, or back from it: the run carries on (the bonk count starts over). */
  carryOnAfterSecret(name) {
    if (name !== "maysilee") return; // (only its own hidden task froze anything)
    this.ended = false;
    this.run.dinoStreak = 0;
  }

  /** Maysilee bumped a dinosaur statue: harmless — but the third in a row is the Maysisourus. */
  bonkDino(o, trio) {
    const s = this.sprites.get(o.id);
    if (s) this.tweens.add({ targets: s.list[0], angle: { from: -12, to: 0 }, duration: 380, ease: "Back.easeOut" });
    const t = this.add.text(o.x + 17, FLOOR_Y - 70, trio ? "RAWR!" : `bonk ×${this.run.dinoStreak}`, {
      fontFamily: FONT, fontSize: trio ? "30px" : "18px", color: "#3f6a2a", fontStyle: "bold", stroke: "#ffffff", strokeThickness: 4,
    }).setOrigin(0.5).setDepth(20);
    this.tweens.add({ targets: t, y: t.y - 40, alpha: 0, delay: trio ? 700 : 300, duration: 600, onComplete: () => t.destroy() });
    footstep(false);
    if (!trio) return;
    this.ended = true;
    this.cameras.main.shake(400, 0.01);
    this.time.delayedCall(1100, () => triggerSecretGame("maysilee", this));
  }

  addObstacle(o) {
    const c = this.add.container(o.x, 0).setDepth(3);
    switch (o.kind) {
      case "ball": c.add(this.add.image(o.w / 2, FLOOR_Y - o.h / 2, `rt-ball${this.sfx}`)); break;
      case "dish": c.add(this.add.image(0, FLOOR_Y, `rt-dish${this.sfx}`).setOrigin(0, 1)); break;
      case "books": c.add(this.add.image(0, FLOOR_Y, `rt-books${this.sfx}`).setOrigin(0, 1)); break;
      case "dino": c.add(this.add.image(0, FLOOR_Y, buildDinoTexture(this)).setOrigin(0, 1)); break;
      case "cord": c.add(this.add.image(0, FLOOR_Y, `rt-cord${this.sfx}`).setOrigin(0, 1)); break;
      case "lamp": c.add(this.add.image(0, FLOOR_Y - OVERHANG, `rt-lamp${this.sfx}`).setOrigin(0, 1)); break;
      case "curtain": c.add(this.add.image(-1, FLOOR_Y - OVERHANG, `rt-curtain${this.sfx}`).setOrigin(0, 1)); break;
      case "table":
        // back legs, faded, so it reads as a table you can run under
        { const leg = { "": 0x5a3a1e, "-garden": 0x8a6a3a, "-midnight": 0x3a2a3a, "-castle": 0x4a3220, "-music": 0x1d1a20 }[this.sfx] ?? 0x5a3a1e;
          c.add(this.add.rectangle(8, FLOOR_Y, 6, OVERHANG, leg, 0.45).setOrigin(0, 1));
          c.add(this.add.rectangle(o.w - 14, FLOOR_Y, 6, OVERHANG, leg, 0.45).setOrigin(0, 1)); }
        c.add(this.add.image(-2, FLOOR_Y - OVERHANG + 2, `rt-table${this.sfx}`).setOrigin(0, 1));
        break;
      default: break;
    }
    this.sprites.set(o.id, c);
    return c;
  }

  onHit() {
    this.lunge = 60;
    this.cameras.main.shake(200, 0.01);
    feedbackWrong(this, { subtle: true, y: FLOOR_Y - 120 });
    warn();
    // the lost feather flutters away
    const k = this.run.feathers;
    const f = this.feathers[k];
    if (f) {
      const flyer = this.add.image(this.bird.x, this.bird.y - 30, "rt-feather").setDisplaySize(24, 24).setDepth(9);
      this.tweens.add({ targets: flyer, x: flyer.x - 60, y: flyer.y - 80, angle: 200, alpha: 0, duration: 900, onComplete: () => flyer.destroy() });
    }
  }

  updateHud() {
    const run = this.run;
    this.subtitle.setText(`${this.quick ? "⚡ Quick shuffle · " : ""}${run.mode === "story" ? "Story Run" : "Endless"}`);
    this.feathers.forEach((f, k) => f.setAlpha(k < run.feathers ? 1 : 0.18));
    this.distText.setText(`${Math.floor(run.distance).toLocaleString()} m`);
    const best = getSettings().retreatBest;
    this.bestText.setText(run.mode === "endless" ? `Best ${Math.max(best, Math.floor(run.distance)).toLocaleString()} m` : "Goal 1,500 m");
    // story progress bar
    const g = this.progress;
    g.clear();
    if (run.mode === "story") {
      const x0 = 30, x1 = GAME_WIDTH - 30, y = 134;
      const p = Math.min(1, run.distance / TUNING.storyDistance);
      g.fillStyle(0x000000, 0.18);
      g.fillRoundedRect(x0, y - 3, x1 - x0, 6, 3);
      g.fillStyle(0x7fd67f, 1);
      g.fillRoundedRect(x0, y - 3, (x1 - x0) * p, 6, 3);
      g.fillStyle(0x3d3529, 1);
      g.fillCircle(x0 + (x1 - x0) * p, y, 5);
      g.fillStyle(0x7a4e2a, 1);
      g.fillRect(x1 - 4, y - 8, 8, 16);
    }
  }

  updateMute() {
    this.muteButton.setText(getSettings().sfx ? "🔊" : "🔇");
  }

  // ---------- end of a run ----------

  saveBest() {
    const d = Math.floor(this.run.distance);
    const best = getSettings().retreatBest;
    if (this.run.mode === "endless" && d > best) {
      setSetting("retreatBest", d);
      return true;
    }
    return false;
  }

  win() {
    if (this.ended) return;
    this.ended = true;
    earnPoints(this, { won: true, tier: tierOf(this.level), mistakes: this.run.maxFeathers - this.run.feathers });
    setCrouch(this.run, false);
    feedbackCorrect(this);
    trill();
    // Maysilee flies up to Heather on top of the shelf
    this.tweens.add({ targets: this.bird, x: this.shelf.x + 30, y: FLOOR_Y - 278, duration: 700, ease: "Quad.easeOut" });
    this.tweens.add({ targets: this.safeHeather, x: this.shelf.x + 98, duration: 300 }); // shuffles over to make room…
    this.tweens.add({ targets: this.safeHeather, y: FLOOR_Y - 292, duration: 200, yoyo: true, repeat: 2, delay: 650 }); // …and hops for joy
    this.tweens.add({ targets: this.hand, x: -40, duration: 900 });
    this.time.delayedCall(1200, () => showDialog(this, {
      payout: payoutText(this),
      title: "Back with Heather!",
      message: `Maysilee made it back to Heather with ${this.run.feathers} feather${this.run.feathers === 1 ? "" : "s"} left.`,
      primary: this.quick
        ? { label: "Next game ⚡", onPress: () => startQuickGame(this, this.quick) }
        : { label: "Run Again", onPress: () => this.scene.restart({ mode: "story" }) },
      secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
      depth: 20,
    }));
  }

  lose() {
    if (this.ended) return;
    this.ended = true;
    // Endless never "wins": reaching 1,500 m there pays like finishing the Story Run
    if (this.run.distance >= 1500) earnPoints(this, { won: true, tier: tierOf(this.level), mistakes: this.run.maxFeathers - this.run.feathers }, { toast: true });
    const newBest = this.saveBest();
    // The hand grabs him
    this.tweens.add({ targets: this.hand, x: TUNING.birdX + 30, duration: 260, ease: "Quad.easeIn" });
    this.tweens.add({ targets: this.bird, alpha: 0, scale: this.birdScale * 0.6, delay: 220, duration: 200 });
    const d = Math.floor(this.run.distance).toLocaleString();
    this.add.text(GAME_WIDTH / 2, 300, `Caught!\n${d} m${newBest ? " · New best!" : ""}`, {
      fontFamily: FONT, fontSize: "30px", fontStyle: "bold", color: "#ffffff", stroke: "#3d3529", strokeThickness: 6, align: "center",
    }).setOrigin(0.5).setDepth(20);
    this.time.delayedCall(1200, () => playJumpscare(this, {
      onRetry: () => this.scene.restart({ mode: this.run.mode, quick: this.quick }),
    }));
  }

  askHome() {
    if (!this.started || this.ended) return this.scene.start("HomeScene");
    if (this.dialog) return;
    const wasRunning = this.started;
    this.started = false; // pause while asking
    this.dialog = confirmLeave(this, "Leave this run? Your progress will be lost.",
      () => { this.dialog = null; this.started = wasRunning; },
      () => this.scene.start("HomeScene"));
  }
}
