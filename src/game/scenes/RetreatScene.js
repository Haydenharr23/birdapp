// Retreat — Heather runs right through a cozy house while a giant hand chases
// her from the left. Space / Up / W or tap to jump (hold for higher), Down / S
// or the Duck button to crouch. The rules live in logic/Retreat.js.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import {
  OBSTACLES, TUNING, createRun, pressJump, releaseJump, setCrouch, step,
} from "../logic/Retreat.js";
import { FONT, addButton, addHomeButton, confirmLeave, showDialog } from "../ui/Common.js";
import { feedbackCorrect, feedbackWrong } from "../ui/Feedback.js";
import { playJumpscare } from "../ui/Jumpscare.js";
import { addPastelBackdrop, followBackdrop, tone } from "../ui/Backdrop.js";
import { getSettings, setSetting } from "../ui/Settings.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { flap, step as footstep, trill, warn } from "../ui/Sfx.js";
import { MID_H, WALL_H, buildRetreatTextures } from "../ui/RetreatArt.js";
import { earnPoints } from "../ui/Points.js";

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
    this.mode = data?.mode ?? null; // null → show the start screen
    this.quick = data?.quick ?? null;
    if (this.quick) this.mode = "story";
  }

  create() {
    addPastelBackdrop(this);
    prepareRetreatArt(this);
    this.run = createRun({ mode: this.mode ?? getSettings().retreatMode });
    this.started = false;
    this.ended = false;
    this.dialog = null;
    this.sprites = new Map();
    this.stepTimer = 0;
    this.stepAlt = false;
    this.warnTimer = 0;
    this.lunge = 0;

    // Room: wall, furniture, floor (parallax layers)
    const backWall = this.add.rectangle(0, PLAY_TOP, GAME_WIDTH, FLOOR_Y - PLAY_TOP, 0xf6e7cf).setOrigin(0);
    this.wall = this.add.tileSprite(0, FLOOR_Y - WALL_H, GAME_WIDTH, WALL_H, "rt-wall").setOrigin(0);
    this.mid = this.add.tileSprite(0, FLOOR_Y - MID_H, GAME_WIDTH, MID_H, "rt-mid").setOrigin(0);
    this.floor = this.add.tileSprite(0, FLOOR_Y, GAME_WIDTH, 80, "rt-floor").setOrigin(0);
    // The house takes on the background colour as it rotates: the same idea as
    // the Birddoku / Preening boards, but tinted LIGHT (full brightness) rather
    // than darkened, so the room stays bright and the obstacles stand out.
    followBackdrop(this, (bg) => {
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
    this.bird = this.add.image(TUNING.birdX, FLOOR_Y, "heather").setOrigin(0.5, 1).setDisplaySize(BIRD, BIRD).setDepth(5);
    this.birdScale = this.bird.scaleX;
    this.shadow = this.add.ellipse(TUNING.birdX, FLOOR_Y, 34, 8, 0x000000, 0.2).setDepth(4);
    this.hand = this.add.image(-300, FLOOR_Y - 60, "rt-hand").setOrigin(1, 0.5).setDepth(6);
    this.danger = this.add.rectangle(0, PLAY_TOP, 60, FLOOR_Y + 80 - PLAY_TOP, 0xd63a3a, 0).setOrigin(0).setDepth(7);

    // HUD
    addHomeButton(this, () => this.askHome());
    this.muteButton = this.add.text(GAME_WIDTH - 14, 14, "", {
      fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: COLORS.text,
      backgroundColor: "#3a3226", padding: { x: 10, y: 6 },
    }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true })
      .onTap(() => { setSetting("sfx", !getSettings().sfx); this.updateMute(); });
    this.updateMute();
    this.add.text(GAME_WIDTH / 2, 50, "Retreat", {
      fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);
    this.subtitle = this.add.text(GAME_WIDTH / 2, 80, "", {
      fontFamily: FONT, fontSize: "14px", color: COLORS.inkSoft,
    }).setOrigin(0.5);
    this.feathers = [0, 1, 2].map((k) => this.add.image(26 + k * 26, 112, "rt-feather").setDisplaySize(24, 24));
    this.distText = this.add.text(GAME_WIDTH / 2, 112, "", {
      fontFamily: FONT, fontSize: "17px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);
    this.bestText = this.add.text(GAME_WIDTH - 14, 112, "", {
      fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: COLORS.inkSoft,
    }).setOrigin(1, 0.5);
    this.progress = this.add.graphics();

    this.addControls();
    this.updateHud();
    if (this.mode) this.countIn();
    else this.showStartScreen();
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
    this.add.text(GAME_WIDTH / 2, y + 58, "Space / ↑ / tap the room to jump (hold = higher)  ·  ↓ to duck", {
      fontFamily: FONT, fontSize: "11px", color: COLORS.inkSoft,
    }).setOrigin(0.5);

    // Tap anywhere in the room to jump
    const room = this.add.zone(GAME_WIDTH / 2, (PLAY_TOP + FLOOR_Y + 80) / 2, GAME_WIDTH, FLOOR_Y + 80 - PLAY_TOP).setInteractive();
    room.on("pointerdown", () => this.jump(true));
    this.input.on("pointerup", () => this.jump(false));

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

  showStartScreen() {
    const box = this.add.container(0, 0).setDepth(20);
    box.add(this.add.rectangle(GAME_WIDTH / 2, 420, GAME_WIDTH, 844, 0x000000, 0.35).setInteractive());
    const g = this.add.graphics();
    g.fillStyle(0xfbf8f2, 1);
    g.fillRoundedRect(24, 210, GAME_WIDTH - 48, 380, 20);
    g.lineStyle(3, 0x000000, 1);
    g.strokeRoundedRect(24, 210, GAME_WIDTH - 48, 380, 20);
    box.add(g);
    box.add(this.add.text(GAME_WIDTH / 2, 250, "Retreat!", {
      fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5));
    box.add(this.add.text(GAME_WIDTH / 2, 312, [
      "A giant hand is coming for Heather!",
      "Jump over things on the floor, duck",
      "under things hanging down. Each bump",
      "costs a feather and lets the hand closer.",
    ].join("\n"), { fontFamily: FONT, fontSize: "14px", color: COLORS.inkSoft, align: "center", lineSpacing: 4 }).setOrigin(0.5));
    const best = getSettings().retreatBest;
    const choose = (mode) => {
      setSetting("retreatMode", mode);
      box.destroy();
      this.run = createRun({ mode });
      this.mode = mode;
      this.updateHud();
      this.countIn();
    };
    box.add(addButton(this, GAME_WIDTH / 2, 410, "📚 Story Run", () => choose("story"), { primary: true, fontSize: 20, armDelay: 300 }));
    box.add(this.add.text(GAME_WIDTH / 2, 446, "Reach the bookshelf sanctuary at 1,500 m", {
      fontFamily: FONT, fontSize: "12px", color: COLORS.inkSoft,
    }).setOrigin(0.5));
    box.add(addButton(this, GAME_WIDTH / 2, 500, "♾ Endless", () => choose("endless"), { fontSize: 20, armDelay: 300 }));
    box.add(this.add.text(GAME_WIDTH / 2, 536, best ? `Best: ${best.toLocaleString()} m` : "How far can you get?", {
      fontFamily: FONT, fontSize: "12px", color: COLORS.inkSoft,
    }).setOrigin(0.5));
  }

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
    }
  }

  addObstacle(o) {
    const c = this.add.container(o.x, 0).setDepth(3);
    switch (o.kind) {
      case "ball": c.add(this.add.image(o.w / 2, FLOOR_Y - o.h / 2, "rt-ball")); break;
      case "dish": c.add(this.add.image(0, FLOOR_Y, "rt-dish").setOrigin(0, 1)); break;
      case "books": c.add(this.add.image(0, FLOOR_Y, "rt-books").setOrigin(0, 1)); break;
      case "cord": c.add(this.add.image(0, FLOOR_Y, "rt-cord").setOrigin(0, 1)); break;
      case "lamp": c.add(this.add.image(0, FLOOR_Y - OVERHANG, "rt-lamp").setOrigin(0, 1)); break;
      case "curtain": c.add(this.add.image(-1, FLOOR_Y - OVERHANG, "rt-curtain").setOrigin(0, 1)); break;
      case "table":
        // back legs, faded, so it reads as a table you can run under
        c.add(this.add.rectangle(8, FLOOR_Y, 6, OVERHANG, 0x5a3a1e, 0.45).setOrigin(0, 1));
        c.add(this.add.rectangle(o.w - 14, FLOOR_Y, 6, OVERHANG, 0x5a3a1e, 0.45).setOrigin(0, 1));
        c.add(this.add.image(-2, FLOOR_Y - OVERHANG + 2, "rt-table").setOrigin(0, 1));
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
    this.subtitle.setText(`${this.quick ? "⚡ Quick game · " : ""}${run.mode === "story" ? "Story Run" : "Endless"}`);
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
    this.muteButton.setText(getSettings().sfx ? "🔊 Sound" : "🔇 Muted");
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
    earnPoints(this, { won: true, tier: 2 });
    setCrouch(this.run, false);
    feedbackCorrect(this);
    trill();
    // Heather hops up onto her shelf
    this.tweens.add({ targets: this.bird, x: this.shelf.x + 65, y: FLOOR_Y - 140, duration: 700, ease: "Quad.easeOut" });
    this.tweens.add({ targets: this.hand, x: -40, duration: 900 });
    this.time.delayedCall(1200, () => showDialog(this, {
      title: "Safe in the Sanctuary!",
      message: `Heather made it to the bookshelf with ${this.run.feathers} feather${this.run.feathers === 1 ? "" : "s"} left.`,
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
    // Endless never "wins": 1,500 m there pays like finishing the Story Run
    earnPoints(this, { won: this.run.distance >= 1500, tier: 2, progress: this.run.distance / 1500 });
    const newBest = this.saveBest();
    // The hand grabs her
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
