// Seed Rush — match-3 on a cozy wooden bird-feeding board.
// Drag a treat onto a neighbour (or tap one, then a neighbour) to swap them.
// The rules live in logic/SeedRush.js; this scene draws and animates them.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import { LEVELS, createGame, getLevel, makeMove } from "../logic/SeedRush.js";
import { FONT, addHomeButton, confirmLeave, formatTime, showDialog } from "../ui/Common.js";
import { feedbackCorrect, feedbackWrong } from "../ui/Feedback.js";
import { playJumpscare } from "../ui/Jumpscare.js";
import { SHADES, addPastelBackdrop, followBackdrop, tone } from "../ui/Backdrop.js";
import { getSettings, setSetting } from "../ui/Settings.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { boom, chirp, pop, tick, zap } from "../ui/Sfx.js";
import { earnPoints, payoutText } from "../ui/Points.js";
import { numberedName } from "../logic/Difficulty.js";
import { addPlayers, swoopStarBird } from "../ui/Players.js";
import { miniBirdKey, secretLost, secretWon } from "../ui/SecretGames.js";
import { secretGameWanted, triggerSecretGame } from "../ui/SecretHook.js";

// Big Mama (Herbie's secret mini-game, ui/SecretGames.js): Seed Rush inside
// Herbie's stomach. The hardest board, no move limit, but timed.
export const BIG_MAMA = { level: 3, target: 5000, seconds: 120 };

const CELL = 42;
const TOP = 286; // (room above the board for Herbie to perch, big)
const DRAG_START = 16; // px a drag must travel before it counts as a swap
const SWAP_MS = 150;

// Warm wood board

// Colours of the little hull bits that fly off each treat when it pops
const HULLS = [
  [0x3d3f45, 0xf0efe8], [0xf2c94c, 0xc99a1e], [0x9cc77a, 0xdfe8c0],
  [0xf6efdc, 0xddd0b0], [0xb3122b, 0xe6475b], [0xd9a866, 0xb07d3d],
  [0xf6ff9a, 0x5ad86a], // the glowing orb
];

export default class SeedRushScene extends Phaser.Scene {
  constructor() {
    super("SeedRushScene");
  }

  init(data) {
    this.secret = data?.secret === "bigmama" ? "bigmama" : null; // Big Mama's stomach (a secret mini-game)
    this.secretGame = this.secret ? data?.secretGame ?? "herbie" : null;
    this.levelNo = this.secret ? BIG_MAMA.level : data?.level ?? getSettings().seedRushLevel;
    this.quick = data?.quick ?? null;
  }

  create() {
    // (inside Big Mama there's no Herbie on a perch: you're in him)
    addPlayers(this, "seedrush", this.secret ? { heather: [74, 846, 140] } : { heather: [74, 846, 140], watcher: [196, 289, 150] }); // Heather playing along + the star bird watching (ui/Players.js)
    this.mistakes = 0; // wrong moves this game: fewer = more ★ points for a win
    addPastelBackdrop(this);
    // glowing orbs drop in now and then in ordinary games (3 in a line → Big Mama)
    this.state = this.secret
      ? createGame({ level: BIG_MAMA.level, moves: Infinity, target: BIG_MAMA.target })
      : createGame({ level: this.levelNo, orbs: true });
    this.timeLeft = this.secret ? BIG_MAMA.seconds : null;
    this.rows = this.state.rows;
    this.cols = this.state.cols;
    this.left = Math.round((GAME_WIDTH - this.cols * CELL) / 2);
    this.busy = false;
    this.selected = null;
    this.press = null;
    this.ended = false;
    this.dialog = null;
    this.shownScore = 0;
    this.sprites = new Map(); // tile id → { box, image, mark }

    // HUD
    addHomeButton(this, () => this.askHome());
    this.muteButton = this.add.text(GAME_WIDTH - 14, 14, "", {
      fontFamily: FONT, fontSize: "22px", color: COLORS.text, // big, easy-to-hit 🔊 / 🔇
      backgroundColor: "#3a3226", padding: { x: 0, y: 7 }, fixedWidth: 50, align: "center",
    }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true })
      .onTap(() => { setSetting("sfx", !getSettings().sfx); this.updateMute(); });
    this.updateMute();
    this.add.text(GAME_WIDTH / 2, 58, this.secret ? "Big Mama" : "Seed Rush", {
      fontFamily: FONT, fontSize: "30px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 92, this.secret ? "Inside Big Mama · beat the clock!" : `${this.quick ? "⚡ Quick shuffle · " : ""}${numberedName(this.levelNo)}${getLevel(this.levelNo).hardcore ? " · one mistake ends it" : ""}`, {
      fontFamily: FONT, fontSize: "15px", color: COLORS.inkSoft,
    }).setOrigin(0.5);
    this.scoreBar = this.add.graphics();
    this.scoreText = this.add.text(this.left, 150, "", {
      fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0, 0.5);
    this.movesText = this.add.text(this.left + this.cols * CELL, 150, "", {
      fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(1, 0.5);

    this.drawBoard();

    // Tiles live in a masked layer, so new ones slide in from the top edge of the board
    this.tileLayer = this.add.container(0, 0).setDepth(2);
    const maskShape = this.make.graphics({ add: false });
    maskShape.fillStyle(0xffffff);
    maskShape.fillRect(this.left, TOP, this.cols * CELL, this.rows * CELL);
    this.tileLayer.setMask(maskShape.createGeometryMask());
    this.selectRing = this.add.graphics().setDepth(3);
    this.fxLayer = this.add.container(0, 0).setDepth(5);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) this.addSprite(this.state.board[r][c], r, c);
    }

    // Help + level chips
    const below = TOP + this.rows * CELL + 22;
    this.add.text(GAME_WIDTH / 2, below, [
      "Swap neighboring treats to line up 3 or more.",
      "4 in a line → Line Shredder · 5 or an L/T → Seed Bomb",
      ...(this.secret ? [] : ["✨ A match beside a glowing orb clears its row and column"]),
    ].join("\n"), {
      fontFamily: FONT, fontSize: "13px", color: COLORS.inkSoft, align: "center", lineSpacing: 5,
    }).setOrigin(0.5, 0);
    if (!this.secret) this.addLevelChips(below + 90);

    // Input: drag a treat onto a neighbour, or tap one then a neighbour
    this.add.zone(this.left + (this.cols * CELL) / 2, TOP + (this.rows * CELL) / 2, this.cols * CELL, this.rows * CELL)
      .setInteractive().on("pointerdown", (p) => this.onDown(p));
    this.input.on("pointermove", (p) => this.onMove(p));
    this.input.on("pointerup", () => this.onUp());
    this.input.on("pointerupoutside", () => this.onUp());

    this.updateHud();
  }

  // ---------- drawing ----------

  /** Board squares in a darker shade of the background (like Preening),
   *  with black lines between them; they follow the background as it rotates. */
  drawBoard() {
    const w = this.cols * CELL;
    const h = this.rows * CELL;
    if (this.secret) return this.drawStomach(w, h);
    const g = this.add.graphics();
    followBackdrop(this, (bg) => {
      g.clear();
      g.fillStyle(0x000000, 1);
      g.fillRect(this.left - 3, TOP - 3, w + 6, h + 6);
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          g.fillStyle(tone(bg, (r + c) % 2 ? SHADES.card : SHADES.card * 0.9), 1);
          g.fillRect(this.left + c * CELL + 1, TOP + r * CELL + 1, CELL - 2, CELL - 2);
        }
      }
    });
  }

  /**
   * Big Mama: all of Herbie, huge, behind everything, with the grid and seeds
   * sitting right in his round stomach (no board, just the lines).
   */
  drawStomach(w, h) {
    const key = miniBirdKey(this, { secret: "secret:herbie-2", bird: "Herbie", emoji: "🐦", tint: "#2bb3a6" });
    const herbie = this.add.image(0, 0, key).setDepth(-1);
    // Where his belly is in Big Mama's picture (fractions of the picture): the wide, round part of him
    const own = key === "pet-secret:herbie-2";
    const belly = own ? { x: 0.5, y: 0.58, h: 0.53 } : { x: 0.5, y: 0.6, h: 0.6 };
    // big enough that the board fits inside the belly with room around it
    const scale = (h + 70) / (herbie.height * belly.h);
    herbie.setScale(scale).setPosition(this.left + w / 2 + (0.5 - belly.x) * herbie.width * scale, TOP + h / 2 + (0.5 - belly.y) * herbie.height * scale);
    this.tweens.add({ targets: herbie, scale: scale * 1.02, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); // breathing
    // no board: just the grid lines, with the seeds sitting right in his stomach
    const g = this.add.graphics();
    g.lineStyle(1.5, 0x3a1a10, 0.55);
    for (let r = 0; r <= this.rows; r++) g.lineBetween(this.left, TOP + r * CELL, this.left + w, TOP + r * CELL);
    for (let c = 0; c <= this.cols; c++) g.lineBetween(this.left + c * CELL, TOP, this.left + c * CELL, TOP + h);
  }

  pos(r, c) {
    return { x: this.left + c * CELL + CELL / 2, y: TOP + r * CELL + CELL / 2 };
  }

  addSprite(tile, r, c) {
    const { x, y } = this.pos(r, c);
    const box = this.add.container(x, y);
    const image = this.add.image(0, 0, `seed-${tile.kind}`).setDisplaySize(CELL * 0.86, CELL * 0.86);
    box.add(image);
    const s = { box, image, mark: null };
    this.sprites.set(tile.id, s);
    this.tileLayer.add(box);
    if (tile.special === "orb") this.tweens.add({ targets: image, alpha: 0.75, duration: 600, yoyo: true, repeat: -1 }); // it glows
    else if (tile.special) this.setMark(tile.id, tile.special, false);
    return s;
  }

  /** Lay the Line Shredder / Seed Bomb marking over a treat. */
  setMark(id, special, animate = true) {
    const s = this.sprites.get(id);
    if (!s) return;
    s.mark?.destroy();
    s.mark = this.add.image(0, 0, `seed-${special}`).setDisplaySize(CELL * 0.96, CELL * 0.96);
    s.box.add(s.mark);
    if (animate) {
      s.box.setScale(1.5);
      this.tweens.add({ targets: s.box, scale: 1, duration: 260, ease: "Back.easeOut" });
    }
  }

  updateHud() {
    const { target, movesLeft } = this.state;
    const p = Math.min(1, this.shownScore / target);
    const x = this.left;
    const w = this.cols * CELL;
    this.scoreBar.clear();
    this.scoreBar.fillStyle(0xffffff, 0.6);
    this.scoreBar.fillRoundedRect(x, 118, w, 12, 6);
    this.scoreBar.fillStyle(p >= 1 ? 0x2e7d32 : 0xd99a2b, 1);
    this.scoreBar.fillRoundedRect(x, 118, Math.max(12, w * p), 12, 6);
    this.scoreBar.lineStyle(1.5, 0x000000, 0.6);
    this.scoreBar.strokeRoundedRect(x, 118, w, 12, 6);
    this.scoreText.setText(`Score ${this.shownScore.toLocaleString()} / ${target.toLocaleString()}`);
    if (this.secret) this.movesText.setText(`⏱ ${formatTime(Math.max(0, this.timeLeft) * 1000)}`).setColor(this.timeLeft <= 15 ? "#c0392b" : COLORS.ink);
    else this.movesText.setText(`Moves ${movesLeft}`).setColor(movesLeft <= 5 ? "#c0392b" : COLORS.ink);
  }

  updateMute() {
    this.muteButton.setText(getSettings().sfx ? "🔊" : "🔇");
  }

  /** Level 1 · 2 · 3 chips under the board. */
  addLevelChips(y) {
    // Canary · Parakeet · Cockatiel · Cockatoo (logic/Difficulty.js numberedName)
    LEVELS.forEach((lv, k) => {
      const on = lv.level === this.levelNo;
      this.add.text(GAME_WIDTH / 2 + (k - (LEVELS.length - 1) / 2) * 88, y, numberedName(lv.level), {
        fontFamily: FONT, fontSize: "13px", fontStyle: "bold",
        color: on ? "#1d1a14" : COLORS.text, backgroundColor: on ? "#f2d16b" : "#3a3226",
        padding: { x: 0, y: 7 }, fixedWidth: 82, align: "center",
      }).setOrigin(0.5).setInteractive({ useHandCursor: true })
        .onTap(() => lv.level !== this.levelNo && this.askRestart(lv.level));
    });
  }


  // ---------- input ----------

  cellAt(p) {
    const c = Math.floor((p.x - this.left) / CELL);
    const r = Math.floor((p.y - TOP) / CELL);
    return r >= 0 && r < this.rows && c >= 0 && c < this.cols ? { r, c } : null;
  }

  onDown(p) {
    if (this.busy || this.ended || this.dialog) return;
    const cell = this.cellAt(p);
    if (cell) this.press = { ...cell, x: p.x, y: p.y };
  }

  /** Dragging far enough toward a neighbour swaps with it. */
  onMove(p) {
    const press = this.press;
    if (!press) return;
    const dx = p.x - press.x;
    const dy = p.y - press.y;
    if (Math.hypot(dx, dy) < DRAG_START) return;
    this.press = null;
    const to = Math.abs(dx) > Math.abs(dy)
      ? { r: press.r, c: press.c + Math.sign(dx) }
      : { r: press.r + Math.sign(dy), c: press.c };
    if (to.r < 0 || to.r >= this.rows || to.c < 0 || to.c >= this.cols) return;
    this.clearSelection();
    this.trySwap(press, to);
  }

  /** A tap: select a treat, or swap with the selected one if it's a neighbour. */
  onUp() {
    const press = this.press;
    this.press = null;
    if (!press || this.busy) return;
    const sel = this.selected;
    if (sel && Math.abs(sel.r - press.r) + Math.abs(sel.c - press.c) === 1) {
      this.clearSelection();
      this.trySwap(sel, press);
    } else if (sel && sel.r === press.r && sel.c === press.c) {
      this.clearSelection();
    } else {
      this.select(press);
    }
  }

  select(cell) {
    this.selected = { r: cell.r, c: cell.c };
    const { x, y } = this.pos(cell.r, cell.c);
    this.selectRing.clear();
    this.selectRing.lineStyle(4, 0xffffff, 1);
    this.selectRing.strokeRoundedRect(x - CELL / 2 + 2, y - CELL / 2 + 2, CELL - 4, CELL - 4, 8);
    this.selectRing.lineStyle(2, 0x6e4524, 1);
    this.selectRing.strokeRoundedRect(x - CELL / 2 + 4, y - CELL / 2 + 4, CELL - 8, CELL - 8, 6);
  }

  clearSelection() {
    this.selected = null;
    this.selectRing.clear();
  }

  // ---------- moves ----------

  async trySwap(a, b) {
    if (this.busy || this.ended) return;
    this.busy = true;
    const idA = this.state.board[a.r][a.c].id;
    const idB = this.state.board[b.r][b.c].id;
    const sA = this.sprites.get(idA);
    const sB = this.sprites.get(idB);
    const pa = this.pos(a.r, a.c);
    const pb = this.pos(b.r, b.c);
    tick();

    const result = makeMove(this.state, a, b);
    await this.tweenTo([[sA.box, pb], [sB.box, pa]], SWAP_MS, "Quad.easeInOut");

    if (!result.valid) {
      // No match: bounce back, and a little angry Heather in the corner (game keeps going)
      this.mistakes += 1;
      feedbackWrong(this, { subtle: true });
      await this.tweenTo([[sA.box, pa], [sB.box, pb]], SWAP_MS + 60, "Back.easeOut");
      this.busy = false;
      if (getLevel(this.levelNo).hardcore) this.lose(); // Cockatoo: no mistakes
      return;
    }

    this.updateHud(); // moves left
    for (const step of result.steps) await this.playStep(step);
    if (result.shuffled) await this.playShuffle();
    this.shownScore = this.state.score;
    this.updateHud();
    this.busy = false;

    if (result.orbTrio && !this.secret && !this.ended && secretGameWanted("herbie")) return this.herbieEatsEverything();
    if (this.state.status === "won") this.win();
    else if (this.state.status === "lost") this.lose();
  }

  /** Big Mama's clock. */
  update(_t, delta) {
    if (!this.secret || this.ended || this.dialog) return;
    this.timeLeft -= delta / 1000;
    this.updateHud();
    if (this.timeLeft <= 0 && !this.busy) this.lose();
  }

  /**
   * Three glowing orbs in a line: Herbie flies down and gobbles up every seed
   * on the board… and becomes Big Mama (her secret mini-game).
   */
  async herbieEatsEverything() {
    this.ended = true;
    this.busy = true;
    const perch = this.__watcher;
    const key = perch?.texture.key ?? miniBirdKey(this, { bird: "Herbie" });
    const herbie = this.add.image(perch?.x ?? GAME_WIDTH / 2, perch?.y ?? TOP - 40, key).setDepth(30);
    this.__herbie = herbie;
    herbie.setScale(Math.min(90 / herbie.width, 90 / herbie.height));
    perch?.setAlpha(0);
    const start = herbie.scale;
    this.floatText(GAME_WIDTH / 2, TOP - 30, "3 glowing orbs!");
    // row by row, Herbie swoops along and every seed vanishes into him
    for (let r = 0; r < this.rows; r++) {
      const y = this.pos(r, 0).y;
      const fromLeft = r % 2 === 0;
      herbie.setFlipX(!fromLeft);
      herbie.setPosition(fromLeft ? this.left - 30 : this.left + this.cols * CELL + 30, y);
      herbie.setScale(start * (1 + r * 0.12)); // getting bigger…
      for (const s of this.sprites.values()) {
        if (Math.abs(s.box.y - y) > CELL / 2) continue;
        s.box.__was ??= s.box.scale; // (to put back if you skip Big Mama, or come back from her)
        this.tweens.add({ targets: s.box, scale: 0, delay: (fromLeft ? s.box.x - this.left : this.left + this.cols * CELL - s.box.x) * 0.6, duration: 120 });
      }
      chirp(1 + r);
      await this.tweenTo([[herbie, { x: fromLeft ? this.left + this.cols * CELL + 30 : this.left - 30, y }]], 240, "Linear");
    }
    pop();
    this.tweens.add({ targets: herbie, x: GAME_WIDTH / 2, y: TOP + (this.rows * CELL) / 2, scale: start * 3.2, duration: 500, ease: "Back.easeOut" });
    await this.wait(900);
    triggerSecretGame("herbie", this);
  }

  /** Skipped Big Mama, or back from her: Herbie spits the seeds back out and the level carries on. */
  carryOnAfterSecret(name) {
    if (name !== "herbie") return; // (only its own hidden task froze anything)
    this.__herbie?.destroy();
    this.__herbie = null;
    this.__watcher?.setAlpha(1);
    for (const s of this.sprites.values()) {
      if (s.box.__was === undefined) continue;
      this.tweens.add({ targets: s.box, scale: s.box.__was, duration: 260, ease: "Back.easeOut" });
      delete s.box.__was;
    }
    this.ended = false;
    this.busy = false;
    if (this.state.status === "won") this.win();
    else if (this.state.status === "lost") this.lose();
  }

  /** Tween several objects to positions at once; resolves when all are done. */
  tweenTo(pairs, duration, ease) {
    return new Promise((resolve) => {
      if (!pairs.length) return resolve();
      let left = pairs.length;
      for (const [obj, p] of pairs) {
        this.tweens.add({
          targets: obj, x: p.x, y: p.y, duration, ease,
          onComplete: () => { if (--left === 0) resolve(); },
        });
      }
    });
  }

  wait(ms) {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  /** One cascade round: specials go off, treats pop, new specials appear, then tiles fall and refill. */
  async playStep(step) {
    // Specials going off
    for (const a of step.activations) {
      this.blastEffect(a);
      if (a.special === "bomb") boom();
      else zap();
    }
    // Pop!
    pop();
    chirp(step.round);
    let sx = 0;
    let sy = 0;
    for (const { r, c, tile } of step.cleared) {
      const s = this.sprites.get(tile.id);
      const { x, y } = this.pos(r, c);
      sx += x;
      sy += y;
      this.burst(x, y, tile.kind);
      if (!s) continue;
      this.sprites.delete(tile.id);
      this.tweens.add({
        targets: s.box, scale: 1.25, duration: 70, yoyo: false,
        onComplete: () => this.tweens.add({
          targets: s.box, scale: 0, alpha: 0, duration: 120, ease: "Quad.easeIn",
          onComplete: () => s.box.destroy(),
        }),
      });
    }
    for (const cr of step.created) this.setMark(cr.id, cr.special);

    // Points popup
    this.shownScore += step.points;
    this.updateHud();
    const n = Math.max(1, step.cleared.length);
    swoopStarBird(this, "seedrush", sx / n, sy / n + 16); // Herbie hops down and takes the seeds
    this.floatText(sx / n, sy / n, `+${step.points}${step.round > 1 ? `\nCascade ×${step.round}` : ""}`);

    await this.wait(210);

    // Fall + refill
    const pairs = [];
    let longest = 0;
    for (const f of step.falls) {
      const s = this.sprites.get(f.id);
      if (!s) continue;
      pairs.push([s.box, this.pos(f.toR, f.c)]);
      longest = Math.max(longest, f.toR - f.fromR);
    }
    for (const sp of step.spawned) {
      const s = this.addSprite(sp.tile, sp.fromR, sp.c);
      pairs.push([s.box, this.pos(sp.r, sp.c)]);
      longest = Math.max(longest, sp.r - sp.fromR);
    }
    await this.tweenTo(pairs, 200 + longest * 55, "Bounce.easeOut");
  }

  /** Line streak or ring for a special going off. */
  blastEffect(a) {
    const { x, y } = this.pos(a.r, a.c);
    const g = this.add.graphics().setDepth(6);
    const w = this.cols * CELL;
    const h = this.rows * CELL;
    if (a.special === "row" || a.special === "col") {
      g.fillStyle(0xffffff, 0.9);
      if (a.special === "row") g.fillRect(this.left, y - 6, w, 12);
      else g.fillRect(x - 6, TOP, 12, h);
      this.tweens.add({ targets: g, alpha: 0, duration: 380, ease: "Quad.easeIn", onComplete: () => g.destroy() });
    } else {
      g.lineStyle(6, 0xffb340, 1);
      g.strokeCircle(0, 0, CELL * 0.6);
      g.setPosition(x, y);
      this.tweens.add({ targets: g, scale: 2.8, alpha: 0, duration: 420, ease: "Quad.easeOut", onComplete: () => g.destroy() });
    }
  }

  /** Seed-hull bits flying off a popped treat. */
  burst(x, y, kind) {
    const [a, b] = HULLS[kind];
    for (let i = 0; i < 6; i++) {
      const bit = this.add.ellipse(x, y, 7, 4, i % 2 ? a : b).setDepth(6).setAngle(Math.random() * 180);
      const ang = Math.random() * Math.PI * 2;
      const dist = 14 + Math.random() * 20;
      this.tweens.add({
        targets: bit,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist + 14,
        angle: bit.angle + 180,
        alpha: 0,
        duration: 420 + Math.random() * 160,
        ease: "Quad.easeOut",
        onComplete: () => bit.destroy(),
      });
    }
  }

  floatText(x, y, text) {
    const t = this.add.text(x, y, text, {
      fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: "#ffffff",
      stroke: "#6e4524", strokeThickness: 5, align: "center",
    }).setOrigin(0.5).setDepth(7);
    this.tweens.add({ targets: t, y: y - 44, alpha: 0, duration: 900, ease: "Quad.easeOut", onComplete: () => t.destroy() });
  }

  /** No moves left on the board: shuffle the treats (shown by rebuilding the sprites). */
  async playShuffle() {
    this.floatText(GAME_WIDTH / 2, TOP + (this.rows * CELL) / 2, "No moves — shuffling!");
    for (const s of this.sprites.values()) this.tweens.add({ targets: s.box, scale: 0, duration: 180 });
    await this.wait(200);
    for (const s of this.sprites.values()) s.box.destroy();
    this.sprites.clear();
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const s = this.addSprite(this.state.board[r][c], r, c);
        s.box.setScale(0);
        this.tweens.add({ targets: s.box, scale: 1, duration: 220, ease: "Back.easeOut", delay: (r + c) * 12 });
      }
    }
    await this.wait(420);
  }

  // ---------- end of a level ----------

  win() {
    if (this.ended) return;
    this.ended = true;
    if (this.secret) {
      feedbackCorrect(this);
      return this.time.delayedCall(500, () => secretWon(this, this.secretGame, "Big Mama pats her round belly. \"Okay. ONE more millet spray. Then the diet starts. Tomorrow.\""));
    }
    earnPoints(this, { won: true, tier: this.levelNo, mistakes: this.mistakes });
    feedbackCorrect(this);
    const next = LEVELS.find((l) => l.level === this.levelNo + 1);
    this.time.delayedCall(500, () => {
      showDialog(this, {
        payout: payoutText(this),
        title: "Level Complete!",
        message: `${this.state.score.toLocaleString()} points with ${this.state.movesLeft} moves to spare.`,
        primary: this.quick
          ? { label: "Next level ⚡", onPress: () => startQuickGame(this, this.quick) }
          : next
            ? { label: "Next Level", onPress: () => { setSetting("seedRushLevel", next.level); this.scene.restart({ level: next.level }); } }
            : { label: "Play Again", onPress: () => this.scene.restart({ level: this.levelNo }) },
        secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
        depth: 20,
      });
    });
  }

  lose() {
    if (this.ended) return;
    this.ended = true;
    if (this.secret) { this.time.delayedCall(400, () => { this.dialog = secretLost(this, this.secretGame, `Time's up at ${this.state.score.toLocaleString()} points. Big Mama is still hungry.`); }); return; }
    // Out of moves: hateful Heather, then Try again / Return to home
    this.time.delayedCall(600, () => playJumpscare(this, {
      onRetry: () => this.scene.restart({ level: this.levelNo, quick: this.quick }),
    }));
  }

  askRestart(level) {
    const go = () => {
      setSetting("seedRushLevel", level);
      this.scene.restart({ level });
    };
    const started = this.state.movesLeft < LEVELS.find((l) => l.level === this.levelNo).moves;
    if (!started || this.ended) return go();
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Switch level? This game's progress will be lost.",
      () => { this.dialog = null; }, go);
  }

  askHome() {
    if (this.secret && !this.ended) {
      if (this.dialog) return;
      this.dialog = confirmLeave(this, "The secret won't wait for you…", () => { this.dialog = null; }, () => this.scene.start("HomeScene"));
      return;
    }
    const started = this.state.movesLeft < LEVELS.find((l) => l.level === this.levelNo).moves;
    if (!started || this.ended) return this.scene.start("HomeScene");
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Your progress in this game will be lost.",
      () => { this.dialog = null; },
      () => this.scene.start("HomeScene"));
  }
}
