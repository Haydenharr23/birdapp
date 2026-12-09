// 65 Million Seeds Ago (Once Upon a Seed...'s secret mini-game): Retreat, but
// in a prehistoric jungle, with a T. rex at your tail feathers. Set off by
// beating CastleCrawl's Level 4 five times. The rules are Retreat's own
// (logic/Retreat.js): tap or swipe up to jump (hold for higher), swipe down
// or hold Duck to crouch under the vines. 3 feathers; reach 1,500 m to win.

import { GAME_WIDTH as W } from "../src/game/config.js";
import { FONT } from "../src/game/ui/Common.js";
import { createRun, pressJump, releaseJump, setCrouch, step, TUNING } from "../src/game/logic/Retreat.js";
import { flap, warn, step as footstep, boom } from "../src/game/ui/Sfx.js";
import SecretScene from "../src/game/scenes/secret/SecretScene.js";
import { charKey } from "./CastleBase.js";

const PLAY_TOP = 146, FLOOR_Y = 560, BIRD = 64;
const GROUND = { dish: "🪨", ball: "🥥", books: "🪵", cord: "🌿" };

export default class CastleJungleScene extends SecretScene {
  constructor() { super("CastleJungleScene"); this.defaultSecret = "jungle"; }

  create() {
    this.frame("Prehistoric Jungle", { bg: 0x1a3a1a, color: "#e8ffd8", sub: "Tap to jump (hold = higher) · swipe down or Duck to crouch" });
    this.run = createRun({ mode: "story", level: "normal" });
    this.run.dinoTrigger = false;
    // sky, volcano, jungle layers
    const sky = this.add.graphics();
    sky.fillGradientStyle(0xffb070, 0xffb070, 0x8ad8a0, 0x8ad8a0, 1).fillRect(0, PLAY_TOP, W, FLOOR_Y - PLAY_TOP);
    sky.fillStyle(0x6a4a3a, 1).fillTriangle(W - 160, FLOOR_Y - 120, W - 20, FLOOR_Y - 120, W - 90, FLOOR_Y - 300);
    sky.fillStyle(0xff5a2a, 1).fillTriangle(W - 104, FLOOR_Y - 280, W - 76, FLOOR_Y - 280, W - 90, FLOOR_Y - 300);
    this.far = this.add.tileSprite(0, FLOOR_Y - 150, W, 150, this.jungleTexture("far", 0x2e6a3a, 150)).setOrigin(0);
    this.near = this.add.tileSprite(0, FLOOR_Y - 90, W, 90, this.jungleTexture("near", 0x1f5a2a, 90)).setOrigin(0);
    this.add.rectangle(0, FLOOR_Y, W, 80, 0x6a4a2a).setOrigin(0);
    this.ground = this.add.tileSprite(0, FLOOR_Y, W, 12, this.jungleTexture("dirt", 0x4a8a2a, 12)).setOrigin(0);
    this.objs = new Map();
    this.overhead = this.add.graphics().setDepth(3);
    this.bird = this.add.image(TUNING.birdX, FLOOR_Y, charKey(this, "65-million-seeds-ago", "🦖")).setOrigin(0.5, 1).setDepth(5);
    this.birdScale = Math.min(BIRD / this.bird.width, BIRD / this.bird.height);
    this.bird.setScale(this.birdScale);
    this.rex = this.add.text(-40, FLOOR_Y + 6, "🦖", { fontSize: "110px" }).setOrigin(0.5, 1).setDepth(6).setFlipX(true);
    this.feathers = this.add.text(20, 128, "", { fontFamily: FONT, fontSize: "20px" }).setOrigin(0, 0.5).setDepth(50);
    this.distText = this.add.text(W - 20, 128, "", { fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: "#e8ffd8" }).setOrigin(1, 0.5).setDepth(50);
    // controls
    const btn = (x, label, down, up) => {
      const t = this.add.text(x, 720, label, { fontFamily: FONT, fontSize: "22px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b", padding: { x: 24, y: 22 }, fixedWidth: 150, align: "center" }).setOrigin(0.5).setInteractive();
      t.on("pointerdown", down); t.on("pointerup", up); t.on("pointerout", up);
    };
    btn(W / 2 - 88, "▼ Duck", () => setCrouch(this.run, true), () => setCrouch(this.run, false));
    btn(W / 2 + 88, "▲ Jump", () => pressJump(this.run), () => releaseJump(this.run));
    const room = this.add.zone(W / 2, (PLAY_TOP + FLOOR_Y + 80) / 2, W, FLOOR_Y + 80 - PLAY_TOP).setInteractive();
    room.on("pointerdown", (p) => { this.swipe = { y: p.y, mode: "pending" }; this.time.delayedCall(110, () => { if (this.swipe?.mode === "pending") { this.swipe.mode = "jump"; pressJump(this.run); } }); });
    this.input.on("pointermove", (p) => { if (this.swipe && p.isDown && p.y - this.swipe.y > 18 && this.swipe.mode !== "duck") { if (this.swipe.mode === "jump") releaseJump(this.run); this.swipe.mode = "duck"; setCrouch(this.run, true); } });
    this.input.on("pointerup", () => { if (!this.swipe) return; if (this.swipe.mode === "duck") setCrouch(this.run, false); else if (this.swipe.mode === "jump") releaseJump(this.run); else { pressJump(this.run); releaseJump(this.run); } this.swipe = null; });
    // a computer keyboard too (the website): ↑ / Space / W jump (hold = higher), ↓ / S duck — as in Retreat
    const kb = this.input.keyboard;
    if (kb) {
      for (const k of ["SPACE", "UP", "W"]) {
        kb.on(`keydown-${k}`, (e) => { if (!e.repeat && this.started) pressJump(this.run); });
        kb.on(`keyup-${k}`, () => releaseJump(this.run));
      }
      for (const k of ["DOWN", "S"]) {
        kb.on(`keydown-${k}`, () => { if (this.started) setCrouch(this.run, true); });
        kb.on(`keyup-${k}`, () => setCrouch(this.run, false));
      }
      kb.addCapture?.(["SPACE", "UP", "DOWN"]);
    }
    this.banner("RUN!", { size: 48, ms: 700 });
    this.time.delayedCall(800, () => { this.started = true; });
  }

  jungleTexture(name, color, h) {
    const key = `jungle-${name}`;
    if (this.textures.exists(key)) return key;
    const tex = this.textures.createCanvas(key, 256, h);
    const ctx = tex.getContext();
    ctx.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
    if (name === "dirt") { ctx.fillRect(0, 0, 256, h); }
    else for (let x = -20; x < 276; x += 34) {
      ctx.beginPath(); ctx.ellipse(x, h, 30, h * (0.6 + ((x * 7) % 5) / 10), 0, Math.PI, 0); ctx.fill();
      ctx.fillRect(x - 3, h * 0.2, 6, h); // a trunk
      ctx.beginPath(); ctx.ellipse(x, h * 0.22, 26, 12, 0, 0, Math.PI * 2); ctx.fill(); // a palm top
    }
    tex.refresh();
    return key;
  }

  update(_, ms) {
    if (!this.started || this.ended || this.paused) return;
    const ev = step(this.run, ms / 1000);
    const r = this.run;
    const dx = r.speed * (ms / 1000);
    this.far.tilePositionX += dx * 0.25; this.near.tilePositionX += dx * 0.55; this.ground.tilePositionX += dx;
    if (ev.jumped) flap();
    if (ev.landed) footstep();
    if (ev.hit) { warn(); this.cameras.main.shake(140, 0.006); }
    // the bird
    const crouch = r.crouching && r.onGround;
    this.bird.setY(FLOOR_Y + r.y).setScale(this.birdScale * (crouch ? 1.15 : 1), this.birdScale * (crouch ? 0.55 : 1));
    this.bird.setAlpha(r.invulnerable > 0 && Math.floor(r.invulnerable * 10) % 2 ? 0.4 : 1);
    // the T. rex: closer as he catches up
    this.rex.setX(TUNING.birdX - 40 - r.hand * 1.3 + Math.sin(this.time.now / 120) * 3);
    // obstacles
    const seen = new Set();
    this.overhead.clear();
    for (const o of r.obstacles) {
      seen.add(o.id);
      if (o.place === "overhead") {
        const bottom = FLOOR_Y - o.bottom;
        this.overhead.fillStyle(0x2e7a2a, 1).fillRect(o.x + o.w / 2 - 5, PLAY_TOP, 10, bottom - PLAY_TOP);
        for (let y = PLAY_TOP + 10; y < bottom; y += 18) this.overhead.fillStyle(0x4aa83a, 1).fillEllipse(o.x + o.w / 2 + ((y / 18) % 2 ? 9 : -9), y, 16, 8);
        this.overhead.fillStyle(0x3a8a2a, 1).fillRect(o.x, bottom - 14, o.w, 14);
        continue;
      }
      let t = this.objs.get(o.id);
      if (!t) {
        t = this.add.text(0, FLOOR_Y, GROUND[o.kind] ?? "🪨", { fontSize: `${Math.max(o.w, o.h) + 6}px` }).setOrigin(0.5, 1).setDepth(4);
        this.objs.set(o.id, t);
      }
      t.setX(o.x + o.w / 2);
      if (o.roll) t.setAngle(t.angle - 8);
    }
    for (const [id, t] of this.objs) if (!seen.has(id)) { t.destroy(); this.objs.delete(id); }
    this.feathers.setText("🪶".repeat(Math.max(0, r.feathers)));
    this.distText.setText(`${Math.floor(r.distance)} / ${TUNING.storyDistance} m`);
    if (ev.won) this.won("Thou hast outrun the ages!");
    else if (ev.caught) { boom(); this.lost("The T. rex caught thee! Try again."); }
  }
}
