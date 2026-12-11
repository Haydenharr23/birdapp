// Flocking — watch the birds hop into bushes, follow the bushes as they
// shuffle, then tap the bushes the birds are hiding in.
// The rules live in logic/Flocking.js; this scene draws and animates them.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import {
  IDLE_MS, LIVES, ROUNDS_TO_WIN, idleOut, livesFor, birdCells, createGame, guess, shuffleStep, startRound,
} from "../logic/Flocking.js";
import { FONT, addHomeButton, confirmLeave, showDialog } from "../ui/Common.js";
import { Hearts, feedbackCorrect, feedbackWrong } from "../ui/Feedback.js";
import { playJumpscare } from "../ui/Jumpscare.js";
import { SHADES, addPastelBackdrop, followBackdrop, tone } from "../ui/Backdrop.js";
import { getSettings, setSetting } from "../ui/Settings.js";
import { levelOf, tierOf } from "../logic/Difficulty.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { chirp, flap, rustle } from "../ui/Sfx.js";
import { earnPoints, payoutText } from "../ui/Points.js";
import { fitPiece, pieceKey } from "../ui/Pieces.js";
import { mapFor, onCastleMap, onMusicMap } from "../ui/Maps.js";
import { addPlayers, swoopStarBird } from "../ui/Players.js";
import { secretGameWanted, triggerSecretGame } from "../ui/SecretHook.js";
import { sadPuffinKey } from "../ui/PetArt.js";

const BOARD = 330;
const LEFT = (GAME_WIDTH - BOARD) / 2;
const TOP = 236;

// ---- art, drawn in code once (from BootScene) ----
export function buildFlockingTextures(scene) {
  const make = (key, w, h, draw) => {
    if (scene.textures.exists(key)) return;
    const tex = scene.textures.createCanvas(key, w, h);
    draw(tex.getContext());
    tex.refresh();
  };
  make("fl-bush", 128, 128, (ctx) => {
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath(); ctx.ellipse(64, 112, 50, 10, 0, 0, Math.PI * 2); ctx.fill();
    const blobs = [[64, 70, 40], [36, 80, 28], [92, 80, 28], [48, 52, 26], [80, 50, 26], [64, 38, 22]];
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(30, 60, 25, 0.9)";
    for (const [x, y, r] of blobs) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); }
    for (const [x, y, r] of blobs) {
      const g = ctx.createRadialGradient(x - r / 3, y - r / 3, 2, x, y, r);
      g.addColorStop(0, "#8fd16a"); g.addColorStop(1, "#4f9a3a");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    for (const [x, y] of [[44, 46], [76, 40], [30, 74], [96, 72], [62, 62]]) {
      ctx.beginPath(); ctx.ellipse(x, y, 6, 3, -0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#e0485a"; // a few berries
    for (const [x, y] of [[54, 84], [86, 64], [40, 60]]) { ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill(); }
  });
  // Pumpkin Patch (a supporter map, ui/Maps.js): the birds hide behind pumpkins
  make("fl-pumpkin", 128, 128, (ctx) => {
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath(); ctx.ellipse(64, 114, 52, 10, 0, 0, Math.PI * 2); ctx.fill();
    // ribs, outer first
    const ribs = [[30, 28], [98, 28], [46, 34], [82, 34], [64, 38]];
    for (const [x, rx] of ribs) {
      const g = ctx.createRadialGradient(x - 8, 62, 4, x, 74, 46);
      g.addColorStop(0, "#ffb347"); g.addColorStop(1, "#e0731f");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, 76, rx, 38, 0, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = "rgba(120, 50, 10, 0.85)"; ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath(); ctx.ellipse(50, 60, 6, 12, -0.3, 0, Math.PI * 2); ctx.fill();
    // stem and a curly vine leaf
    ctx.fillStyle = "#6a8a3a"; ctx.beginPath(); ctx.roundRect(58, 22, 12, 22, 4); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = "#3e5a24"; ctx.stroke();
    ctx.fillStyle = "#7cb85a"; ctx.beginPath(); ctx.ellipse(84, 30, 16, 8, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#5f9a3a"; ctx.beginPath(); ctx.arc(44, 30, 7, 0, Math.PI * 1.6); ctx.stroke();
  });
  // 🎵 Music Hall (BIRDSSEED): the birds hide in big drums
  make("fl-drum", 128, 128, (ctx) => {
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath(); ctx.ellipse(64, 114, 50, 10, 0, 0, Math.PI * 2); ctx.fill();
    // the shell
    const g = ctx.createLinearGradient(14, 0, 114, 0);
    g.addColorStop(0, "#9a1a3a"); g.addColorStop(0.35, "#e0405a"); g.addColorStop(1, "#7a1030");
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(14, 40, 100, 66, 10); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = "#2a0a14"; ctx.stroke();
    // gold hoops and tension rods
    ctx.fillStyle = "#f2d16b"; ctx.fillRect(14, 40, 100, 8); ctx.fillRect(14, 98, 100, 8);
    ctx.strokeStyle = "#c9a227"; ctx.lineWidth = 3;
    for (const x of [26, 46, 64, 82, 102]) { ctx.beginPath(); ctx.moveTo(x, 48); ctx.lineTo(x, 98); ctx.stroke(); }
    // the drumhead on top
    ctx.fillStyle = "#fbf8f2"; ctx.beginPath(); ctx.ellipse(64, 40, 50, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = "#2a0a14"; ctx.stroke();
    ctx.strokeStyle = "#c9a227"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(64, 40, 46, 11, 0, 0, Math.PI * 2); ctx.stroke();
    // a star on the front, and two drumsticks resting on top
    ctx.fillStyle = "#ffe066"; ctx.beginPath();
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 6 : 14; ctx.lineTo(64 + Math.cos(a) * r, 74 + Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#e8c896"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(40, 30); ctx.lineTo(80, 42); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(50, 46); ctx.lineTo(92, 30); ctx.stroke();
  });
  // 🏰 Castle (Once Upon a Seed...): the birds hide in treasure chests
  make("fl-chest", 128, 128, (ctx) => {
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath(); ctx.ellipse(64, 114, 52, 10, 0, 0, Math.PI * 2); ctx.fill();
    // the lid (rounded) and the box
    ctx.fillStyle = "#8a5a2a"; ctx.beginPath(); ctx.moveTo(14, 58); ctx.quadraticCurveTo(64, 14, 114, 58); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = "#3a2210"; ctx.stroke();
    ctx.fillStyle = "#9a6a34"; ctx.beginPath(); ctx.roundRect(14, 56, 100, 52, 6); ctx.fill(); ctx.stroke();
    // planks
    ctx.strokeStyle = "rgba(58,34,16,0.55)"; ctx.lineWidth = 2;
    for (const y of [72, 90]) { ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(112, y); ctx.stroke(); }
    // gold bands, studs and the lock
    ctx.fillStyle = "#f2d16b";
    for (const x of [24, 96]) { ctx.fillRect(x, 30, 10, 78); }
    ctx.fillRect(14, 54, 100, 7);
    ctx.strokeStyle = "#a8841a"; ctx.lineWidth = 2;
    for (const x of [24, 96]) ctx.strokeRect(x, 30, 10, 78);
    ctx.fillStyle = "#f2d16b"; ctx.beginPath(); ctx.roundRect(54, 54, 20, 24, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#3a2210"; ctx.beginPath(); ctx.arc(64, 64, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(62.5, 64, 3, 8);
    // a glint of treasure peeking out under the lid
    ctx.fillStyle = "#ffe680"; for (const [x, y] of [[44, 54], [84, 54], [70, 52]]) { ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill(); }
  });
  make("fl-nest", 96, 60, (ctx) => {
    ctx.fillStyle = "#8a5a32";
    ctx.beginPath(); ctx.ellipse(48, 34, 40, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#5a3a1e";
    ctx.beginPath(); ctx.ellipse(48, 28, 28, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#c9a26b"; ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath(); ctx.arc(48, 36, 30 + (i % 3) * 4, 0.2 + i * 0.3, 1.2 + i * 0.3); ctx.stroke();
    }
  });
}

export default class FlockingScene extends Phaser.Scene {
  constructor() {
    super("FlockingScene");
  }

  init(data) {
    this.quick = data?.quick ?? null;
    this.startAt = data?.round ?? 1;
  }

  create() {
    addPastelBackdrop(this);
    this.followingBoard = null; // set up by the first drawBoard()
    buildFlockingTextures(this);
    // the birds hide in bushes, pumpkins (Pumpkin Patch), drums (🎵 Music Hall) or treasure chests (🏰 Castle)
    this.hideout = onMusicMap("flocking") ? { key: "fl-drum", word: "drum" } : onCastleMap("flocking") ? { key: "fl-chest", word: "chest" }
      : mapFor("flocking") === "pumpkin" ? { key: "fl-pumpkin", word: "pumpkin" } : { key: "fl-bush", word: "bush" };
    this.floor = onMusicMap("flocking") ? "stage" : onCastleMap("flocking") ? "stone" : null;
    this.level = levelOf(getSettings().flockingLevel);
    this.state = createGame({ level: this.level });
    if (this.startAt > 1) startRound(this.state, this.startAt);
    this.ended = false;
    this.dialog = null;
    this.busy = true;
    this.boardLayer = this.add.container(0, 0);
    this.bushes = []; // id → image
    this.birds = [];

    addHomeButton(this, () => this.askHome());
    this.muteButton = this.add.text(GAME_WIDTH - 14, 14, "", {
      fontFamily: FONT, fontSize: "22px", color: COLORS.text, // big, easy-to-hit 🔊 / 🔇
      backgroundColor: "#3a3226", padding: { x: 0, y: 7 }, fixedWidth: 50, align: "center",
    }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true })
      .onTap(() => { setSetting("sfx", !getSettings().sfx); this.updateMute(); });
    this.updateMute();
    this.add.text(GAME_WIDTH / 2, 54, "Flocking", {
      fontFamily: FONT, fontSize: "30px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);
    this.subtitle = this.add.text(GAME_WIDTH / 2, 86, "", { fontFamily: FONT, fontSize: "14px", color: COLORS.inkSoft }).setOrigin(0.5);
    this.hearts = new Hearts(this, GAME_WIDTH / 2, 126, this.state.lives);
    const hud = { fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: COLORS.ink };
    this.roundText = this.add.text(22, 126, "", hud).setOrigin(0, 0.5);
    this.streakText = this.add.text(GAME_WIDTH - 22, 126, "", hud).setOrigin(1, 0.5);
    this.prompt = this.add.text(GAME_WIDTH / 2, 176, "", {
      fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: COLORS.ink, align: "center",
    }).setOrigin(0.5);

    // Heather at the bottom, Puffin watching from the corner (ui/Players.js; picked on the game's page). Neither ever hides.
    addPlayers(this, "flocking", { heather: [74, 846, 140], watcher: [316, 842, 150, { flip: true, depth: 2 }] });

    this.idle = 0; // ms spent not picking during a guess
    this.input.on("pointerdown", (p) => this.onTap(p));
    this.events.once("shutdown", () => this.tweens.killAll());
    this.playRound();
  }

  // ---------- layout ----------

  cellSize() {
    return BOARD / this.state.size;
  }

  cellXY(cell) {
    const s = this.cellSize();
    return { x: LEFT + (cell % this.state.size) * s + s / 2, y: TOP + Math.floor(cell / this.state.size) * s + s / 2 };
  }

  /** The Sudoku-style grid with A B C… across the top and 1 2 3… down the side. */
  drawBoard() {
    this.boardLayer.removeAll(true);
    const n = this.state.size;
    const s = this.cellSize();
    // squares in a darker shade of the background (like Preening), black lines between
    const g = this.add.graphics();
    this.paintBoard = (bg) => {
      if (!g.scene) return;
      g.clear();
      g.fillStyle(0x000000, 1);
      g.fillRect(LEFT - 3, TOP - 3, BOARD + 6, BOARD + 6);
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const x = LEFT + c * s + 1, y = TOP + r * s + 1;
        if (this.floor === "stage") { // 🎵 polished stage boards, a spotlight on every other square
          g.fillStyle((r + c) % 2 ? 0x8a5a32 : 0x9a6a3c, 1); g.fillRect(x, y, s - 2, s - 2);
          g.lineStyle(1, 0x5a3a1e, 0.6);
          for (let k = 1; k < 4; k++) g.lineBetween(x, y + (k * (s - 2)) / 4, x + s - 2, y + (k * (s - 2)) / 4);
          if ((r + c) % 2 === 0) { g.fillStyle(0xfff1a8, 0.18); g.fillEllipse(x + (s - 2) / 2, y + (s - 2) * 0.62, (s - 2) * 0.86, (s - 2) * 0.42); }
        } else if (this.floor === "stone") { // 🏰 castle flagstones
          g.fillStyle([0xb8b0a0, 0xa8a090, 0xc4bcac][(r * 2 + c) % 3], 1); g.fillRect(x, y, s - 2, s - 2);
          g.lineStyle(1, 0x7a7264, 0.7);
          g.lineBetween(x, y + (s - 2) / 2, x + s - 2, y + (s - 2) / 2);
          g.lineBetween(x + (s - 2) * ((r % 2) ? 0.3 : 0.65), y, x + (s - 2) * ((r % 2) ? 0.3 : 0.65), y + (s - 2) / 2);
          g.lineBetween(x + (s - 2) * ((r % 2) ? 0.7 : 0.35), y + (s - 2) / 2, x + (s - 2) * ((r % 2) ? 0.7 : 0.35), y + s - 2);
        } else {
          g.fillStyle(tone(bg, SHADES.card), 1);
          g.fillRect(x, y, s - 2, s - 2);
        }
      }
    };
    if (!this.followingBoard) this.followingBoard = followBackdrop(this, (bg) => this.paintBoard?.(bg));
    this.followingBoard();
    this.boardLayer.add(g);
  }

  // ---------- a round ----------

  async playRound() {
    const st = this.state;
    this.busy = true;
    this.bushes.forEach((b) => b.destroy());
    this.birds.forEach((b) => b.destroy());
    this.extras?.forEach((e) => e.destroy());
    this.extras = [];
    this.drawBoard();
    this.updateHud();
    const s = this.cellSize();
    this.bushes = st.pos.map((cell) => {
      const p = this.cellXY(cell);
      return this.add.image(p.x, p.y, this.hideout.key).setDisplaySize(s * 0.9, s * 0.9).setDepth(3);
    });
    this.bushScale = this.bushes[0].scaleX;
    this.bushes.forEach((b) => { b.setScale(0); this.tweens.add({ targets: b, scale: this.bushScale, duration: 260, ease: "Back.easeOut" }); });
    this.prompt.setText(`Watch where ${st.cfg.birds === 1 ? "the bird hides" : `the ${st.cfg.birds} birds hide`}…`);
    await this.wait(500);

    // Reveal: the birds fly in and hop into their bushes
    const birdSize = Math.min(64, s * 0.75);
    this.birds = [];
    const hops = [...st.birdBushes].map((id, k) => {
      const to = this.cellXY(st.pos[id]);
      const bird = fitPiece(this.add.image(GAME_WIDTH / 2 + (k - (st.cfg.birds - 1) / 2) * 60, TOP - 50, pieceKey(this, "flocking", "heather", id)),
        birdSize, birdSize).setDepth(5);
      this.birds.push(bird);
      return this.wait(k * 220).then(async () => {
        chirp(1 + k);
        await this.tweenTo(bird, { x: to.x, y: to.y - s * 0.45, duration: 420, ease: "Sine.easeInOut" });
        await this.wait(650);
        await this.tweenTo(bird, { y: to.y, scale: bird.scale * 0.3, alpha: 0, duration: 260, ease: "Quad.easeIn" });
        this.wiggle(this.bushes[id]);
        rustle();
      });
    });
    await Promise.all(hops);
    await this.wait(450);

    // Shuffle
    this.prompt.setText("Keep your eyes on them!");
    let moves;
    while ((moves = shuffleStep(st))) {
      if (this.ended || !this.scene.isActive()) return;
      rustle();
      await this.animateSwaps(moves, st.cfg.swapMs);
      await this.wait(60);
    }

    this.idle = 0;
    this.prompt.setText(st.cfg.birds === 1 ? `Which ${this.hideout.word} is the bird in?` : `Find the ${st.cfg.birds} birds!`);
    this.busy = false;
  }

  /** All swaps of one step at once; partners curve around each other. */
  animateSwaps(moves, ms) {
    const s = this.cellSize();
    return new Promise((resolve) => {
      const paths = moves.map((m, k) => {
        const a = this.cellXY(m.from);
        const b = this.cellXY(m.to);
        const dx = b.x - a.x, dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const bend = (k % 2 ? 1 : -1) * Math.min(s * 0.6, len * 0.3);
        return { img: this.bushes[m.id], a, b, nx: (-dy / len) * bend, ny: (dx / len) * bend };
      });
      this.tweens.addCounter({
        from: 0, to: 1, duration: ms, ease: "Sine.easeInOut",
        onUpdate: (tw) => {
          const t = tw.getValue();
          const arc = Math.sin(t * Math.PI);
          for (const p of paths) {
            p.img.x = p.a.x + (p.b.x - p.a.x) * t + p.nx * arc;
            p.img.y = p.a.y + (p.b.y - p.a.y) * t + p.ny * arc;
            p.img.setScale(this.bushScale * (1 + 0.08 * arc));
          }
        },
        onComplete: resolve,
      });
    });
  }

  // ---------- guessing ----------

  onTap(p) {
    if (this.busy || this.ended || this.dialog) return;
    const s = this.cellSize();
    const c = Math.floor((p.x - LEFT) / s);
    const r = Math.floor((p.y - TOP) / s);
    if (c < 0 || r < 0 || c >= this.state.size || r >= this.state.size) return;
    const cell = r * this.state.size + c;
    const res = guess(this.state, cell);
    if (res.result === "ignored") return;
    this.idle = 0;
    const pos = this.cellXY(cell);
    const bush = this.bushes[res.id];
    if (res.result === "bird") {
      this.popBird(pos, res.id);
      chirp(2 + this.state.found.size);
    } else {
      this.shakeBush(bush);
      const nest = this.add.image(pos.x, pos.y + s * 0.2, "fl-nest").setDisplaySize(s * 0.6, s * 0.38).setDepth(4).setAlpha(0);
      this.extras.push(nest);
      this.tweens.add({ targets: nest, alpha: 1, y: pos.y + s * 0.28, duration: 220 });
      this.tweens.add({ targets: bush, alpha: 0.35, duration: 220 });
      feedbackWrong(this, { subtle: true });
    }
    this.updateHud();
    if (res.lost) return this.lose();
    if (res.won) return this.win();
    if (res.roundDone) this.roundCleared();
  }

  popBird(pos, id = 0) {
    const s = this.cellSize();
    const size = Math.min(80, s * 0.95);
    const bird = fitPiece(this.add.image(pos.x, pos.y, pieceKey(this, "flocking", "heather", id)), size, size).setDepth(6);
    const full = bird.scaleX;
    bird.setScale(0);
    this.extras.push(bird);
    this.tweens.add({ targets: bird, scale: full, y: pos.y - s * 0.25, duration: 320, ease: "Back.easeOut" });
    this.confetti(pos.x, pos.y);
    swoopStarBird(this, "flocking", pos.x, pos.y - s * 0.2, Math.min(96, s * 1.1)); // Puffin hops down to say hi to his friend
  }

  /** Little coloured feathers burst out. */
  confetti(x, y) {
    const colors = [0xf2a0b8, 0xf2d16b, 0x8fd16a, 0x7f8fe0, 0xe0735a, 0xffffff];
    for (let i = 0; i < 16; i++) {
      const f = this.add.ellipse(x, y, 6, 14, colors[i % colors.length]).setDepth(7).setStrokeStyle(1, 0x3d3529, 0.6);
      const a = Phaser.Math.FloatBetween(-Math.PI, 0);
      const d = Phaser.Math.Between(40, 90);
      this.tweens.add({
        targets: f, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d + 30, angle: Phaser.Math.Between(-360, 360),
        alpha: 0, duration: Phaser.Math.Between(700, 1100), ease: "Quad.easeOut", onComplete: () => f.destroy(),
      });
    }
  }

  wiggle(img) {
    this.tweens.add({ targets: img, angle: { from: -8, to: 8 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => img.setAngle(0) });
  }

  shakeBush(img) {
    const x = img.x;
    rustle();
    this.tweens.add({ targets: img, x: x + 7, duration: 45, yoyo: true, repeat: 4, onComplete: () => img.setX(x) });
  }

  async roundCleared() {
    this.busy = true;
    const st = this.state;
    this.prompt.setText(st.missedThisRound ? "Round cleared!" : `Perfect round! Streak ${st.streak}`);
    await this.wait(1400);
    if (this.ended || !this.scene.isActive()) return;
    startRound(st, st.round + 1);
    this.playRound();
  }

  /** Show where the rest of the birds were. */
  revealRest() {
    const st = this.state;
    for (const id of st.birdBushes) {
      if (st.found.has(id)) continue;
      const p = this.cellXY(st.pos[id]);
      this.tweens.add({ targets: this.bushes[id], alpha: 0.4, duration: 200 });
      const size = Math.min(64, this.cellSize() * 0.75);
      this.extras.push(fitPiece(this.add.image(p.x, p.y, pieceKey(this, "flocking", "heather", id)), size, size).setDepth(6));
    }
  }

  updateHud() {
    const st = this.state;
    this.subtitle.setText(`${this.quick ? "⚡ Quick shuffle · " : ""}${st.size}×${st.size} · ${st.cfg.birds} bird${st.cfg.birds > 1 ? "s" : ""}`);
    this.roundText.setText(`Round ${st.round}/${ROUNDS_TO_WIN}`);
    this.streakText.setText(`Streak ${st.streak}`);
    this.hearts.set(st.lives);
  }

  updateMute() {
    this.muteButton.setText(getSettings().sfx ? "🔊" : "🔇");
  }

  tweenTo(target, props) {
    return new Promise((resolve) => this.tweens.add({ targets: target, ...props, onComplete: resolve }));
  }

  wait(ms) {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  /** Too slow to pick: the last few seconds count down, then it costs a heart. */
  update(_t, delta) {
    if (this.busy || this.ended || this.dialog || this.state.phase !== "guess") return;
    const before = this.idle;
    this.idle += delta;
    const left = Math.ceil((IDLE_MS - this.idle) / 1000);
    if (left <= 3 && left !== Math.ceil((IDLE_MS - before) / 1000)) {
      if (left > 0) this.prompt.setText(`Pick one! ${left}…`);
    }
    if (this.idle < IDLE_MS) return;
    this.idle = 0;
    const res = idleOut(this.state);
    feedbackWrong(this, { subtle: true });
    this.updateHud();
    this.prompt.setText("Too slow — the flock is waiting!");
    if (res.lonely && secretGameWanted("puffin")) { this.__lonelyLost = !!res.lost; return this.flockLeaves(); } // (Lovin: only until you've won it)
    if (res.lost) this.lose();
  }

  /** Skipped Lovin's lights, or back from them: the flock comes back and the round carries on. */
  carryOnAfterSecret(name) {
    if (name !== "puffin") return; // (only its own hidden task froze anything)
    for (const o of this.__leaving ?? []) o.destroy();
    this.__leaving = null;
    this.ended = false;
    this.idle = 0;
    this.prompt.setText("The flock came back!");
    if (this.__lonelyLost) this.lose();
  }

  /** You never picked a single bush: the flock gives up and flies off, leaving Puffin all alone (Lovin). */
  flockLeaves() {
    if (this.ended) return;
    this.ended = true;
    this.prompt.setText("The flock got bored and flew away…");
    const st = this.state;
    for (const id of st.birdBushes) {
      const p = this.cellXY(st.pos[id]);
      const size = Math.min(64, this.cellSize() * 0.75);
      const b = fitPiece(this.add.image(p.x, p.y, pieceKey(this, "flocking", "heather", id)), size, size).setDepth(6);
      this.extras.push(b);
      (this.__leaving ??= []).push(b);
      this.tweens.add({ targets: b, x: p.x + Phaser.Math.Between(-260, 260), y: -120, angle: Phaser.Math.Between(-30, 30), delay: 300 + id * 120, duration: 1300, ease: "Quad.easeIn" });
      flap();
    }
    const puffin = this.add.image(GAME_WIDTH / 2, 600, sadPuffinKey(this)).setDepth(8).setAlpha(0);
    fitPiece(puffin, 150, 150);
    (this.__leaving ??= []).push(puffin);
    this.tweens.add({ targets: puffin, alpha: 1, delay: 1200, duration: 500 });
    this.time.delayedCall(1500, () => this.prompt.setText("Puffin is so sad…"));
    this.time.delayedCall(3200, () => triggerSecretGame("puffin", this));
  }

  // ---------- the end ----------

  win() {
    if (this.ended) return;
    this.ended = true;
    earnPoints(this, { won: true, tier: tierOf(this.level), mistakes: livesFor(this.level) - this.state.lives });
    feedbackCorrect(this);
    const best = Math.max(getSettings().flockingBest, this.state.bestStreak);
    setSetting("flockingBest", best);
    this.time.delayedCall(900, () => showDialog(this, {
      payout: payoutText(this),
      title: "The Whole Flock Found!",
      message: `All ${ROUNDS_TO_WIN} rounds cleared with ${this.state.lives} heart${this.state.lives === 1 ? "" : "s"} left.\nBest streak: ${this.state.bestStreak}`,
      primary: this.quick
        ? { label: "Next game ⚡", onPress: () => startQuickGame(this, this.quick) }
        : { label: "Play Again", onPress: () => this.scene.restart() },
      secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
      depth: 20,
    }));
  }

  lose() {
    if (this.ended) return;
    this.ended = true;
    setSetting("flockingBest", Math.max(getSettings().flockingBest, this.state.bestStreak));
    this.revealRest();
    this.prompt.setText(`Out of hearts on round ${this.state.round}`);
    this.time.delayedCall(1300, () => playJumpscare(this, {
      onRetry: () => this.scene.restart({ quick: this.quick }),
    }));
  }

  askHome() {
    const started = this.state.round > 1 || this.state.found.size || this.state.searched.size;
    if (!started || this.ended) return this.scene.start("HomeScene");
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Your progress in this game will be lost.",
      () => { this.dialog = null; },
      () => this.scene.start("HomeScene"));
  }
}
