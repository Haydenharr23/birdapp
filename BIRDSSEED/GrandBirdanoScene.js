// Grand Birdano (the BIRDSSEED pack): a piano-tiles rhythm game in four lanes.
// Screens, all in this one scene:
//   menu   → the title, who you play as, the four modes, ▶ Play
//   songs  → pick a song (best score and ★ for the mode)
//   play   → black tiles fall to the beat; tap each one as it reaches the line
//            and it plays its note, so the song plays as you tap. Long tiles:
//            press and hold. Two tiles side by side: tap both. Every lap of
//            the song is faster; finish all 3 laps to win.
//   over   → the score, ★, and on a win the BIRDSSEED Eggs it gave (1 to 4 by mode)
// A missed tile or a tap on an empty lane costs a life (3, 3, 2 or 1 by mode).
// Now and then a run hides Birdly's green tile, off to the side of the song's path (a wrong tile on purpose): tap it for Everything Birdly
// (data.birdly: that song, straight away).
// The rules for songs, modes and scoring are in BIRDSSEED/GrandBirdano.js.

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { FONT, addButton, confirmLeave } from "../src/game/ui/Common.js";
import { getSettings } from "../src/game/ui/Settings.js";
import { earnPoints, getWallet } from "../src/game/ui/Points.js";
import { currentTrack, duckMusic, setMusicTrack, unlockedTracks } from "../src/game/ui/Music.js";
import { secretLost, secretWon, startSecretGame } from "../src/game/ui/SecretGames.js";
import { eggCount } from "../src/game/logic/Wallet.js";
import {
  BIRDLY_MODE, GREEN_TILE_CHANCE, HOLD_POINTS_PER_STEP, LANES, MODES, SONGS, buildChart, comboMultiplier, judge,
  chordAt, chordNotes, modeById, prizeText, modeTier, noteFreq, placeGreenTile, songById, stepsPerSecond, tapScore,
} from "./GrandBirdano.js";
import { bestFor, playableBirds, record, recordBirdano, saveBest, saveRecord, startPackSecret } from "./Pack.js";
import { BIRDSSEED_EGG, MEMBERS } from "./PackData.js";
import { ownsPack } from "./Owned.js";

const LANE_W = W / LANES;
const HUD_Y = 124; // taps above this line are the HUD's, never a lane's
const HIT_Y = 650; // tiles are judged by where their bottom edge is against this line
const TILE_H = 172; // one step
const LANE_COLORS = [MEMBERS.Birda.color, MEMBERS.Birdgan.color, MEMBERS.Birdyella.color, MEMBERS.Birdchae.color];
// background per lap (top, bottom), and Birdly's green
const LAP_SKY = [[0x140f33, 0x3a1a5c], [0x2e0f33, 0x7a1f5c], [0x33140a, 0x8a4a14]];
const BIRDLY_SKY = [0x062010, 0x1f6a2a];
const GRADE_TEXT = { perfect: ["PERFECT!", "#ffe14a"], great: ["GREAT", "#8affc0"], good: ["GOOD", "#c8d4ff"] };

/** A held note's key: the tile and the lane (a double long tile is two held notes). */
const holdKey = (t, lane) => `${t.id}:${lane}`;

const mix = (a, b, t) => {
  const c = (s) => [(s >> 16) & 255, (s >> 8) & 255, s & 255];
  const [x, y] = [c(a), c(b)];
  return (Math.round(x[0] + (y[0] - x[0]) * t) << 16) | (Math.round(x[1] + (y[1] - x[1]) * t) << 8) | Math.round(x[2] + (y[2] - x[2]) * t);
};

// ---------- the piano (Web Audio, nothing to download) ----------
const HOLD_MAX = 10; // seconds: the longest a held note can ring
class Piano {
  constructor(ctx) {
    this.ctx = ctx;
    if (!ctx) return;
    this.out = ctx.createGain();
    this.out.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    this.out.connect(comp).connect(ctx.destination);
  }
  get on() { const s = getSettings(); return !!this.ctx && (s.sfx || s.music); }
  /** A piano note. hold: keeps ringing until the returned stop() (a long tile). */
  play(name, { hold = false, gain = 0.32, secs = 1.6 } = {}) {
    const f = noteFreq(name);
    if (!this.on || !f) return { stop() {} };
    const { ctx } = this;
    const t = ctx.currentTime;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    env.gain.exponentialRampToValueAtTime(gain * 0.45, t + 0.18);
    if (!hold) env.gain.exponentialRampToValueAtTime(0.0001, t + secs);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(9000, f * 9), t);
    filter.frequency.exponentialRampToValueAtTime(Math.min(6000, f * 3), t + 0.5);
    env.connect(filter).connect(this.out);
    const oscs = [["triangle", 1, 1], ["sine", 2, 0.35], ["sine", 3, 0.12], ["sine", 0.5, 0.18]].map(([type, k, g]) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = type; o.frequency.value = f * k; og.gain.value = g;
      o.connect(og).connect(env);
      o.start(t);
      if (!hold) o.stop(t + secs + 0.1);
      return o;
    });
    // (a safety net: a held note never rings for more than HOLD_MAX seconds, whatever happens)
    let stopped = false;
    if (hold) {
      env.gain.setValueAtTime(gain * 0.45, t + HOLD_MAX - 0.5);
      env.gain.exponentialRampToValueAtTime(0.0001, t + HOLD_MAX);
      oscs.forEach((o) => o.stop(t + HOLD_MAX + 0.05));
    }
    return {
      stop: () => {
        if (!hold || stopped) return;
        stopped = true;
        const now = ctx.currentTime;
        env.gain.cancelScheduledValues(now);
        env.gain.setValueAtTime(Math.max(0.0001, env.gain.value), now);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
        oscs.forEach((o) => o.stop(now + 0.5));
      },
    };
  }
  /** The left hand's low note (the chord's root), lasting `secs`. */
  bass(name, secs = 1.2) {
    const f = noteFreq(name);
    if (!this.on || !f) return;
    const { ctx } = this;
    const t = ctx.currentTime;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.26, t + 0.012);
    env.gain.exponentialRampToValueAtTime(0.12, t + 0.25);
    env.gain.exponentialRampToValueAtTime(0.0001, t + secs);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 700;
    env.connect(filter).connect(this.out);
    for (const [type, k, g] of [["triangle", 1, 1], ["sine", 2, 0.3]]) {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = type; o.frequency.value = f * k; og.gain.value = g;
      o.connect(og).connect(env);
      o.start(t); o.stop(t + secs + 0.05);
    }
  }
  /** The left hand's chord: soft, under the melody. */
  chord(names, secs = 0.9, gain = 0.07) {
    if (!this.on) return;
    for (const n of names) this.play(n, { gain, secs });
  }
  /** The beat under the tiles: a kick on each bar, a soft tick on the beats. */
  drum(kick) {
    if (!this.on) return;
    const { ctx } = this;
    const t = ctx.currentTime;
    if (kick) {
      const o = ctx.createOscillator();
      const env = ctx.createGain();
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.14);
      env.gain.setValueAtTime(0.35, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(env).connect(this.out);
      o.start(t); o.stop(t + 0.2);
    }
    const len = Math.ceil(ctx.sampleRate * 0.04);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass"; hp.frequency.value = 7000;
    const g = ctx.createGain();
    g.gain.value = kick ? 0.07 : 0.045;
    src.connect(hp).connect(g).connect(this.out);
    src.start(t);
  }
  /** A wrong tap: a low buzz. */
  buzz() {
    if (!this.on) return;
    const { ctx } = this;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const env = ctx.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(70, t + 0.3);
    env.gain.setValueAtTime(0.2, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(env).connect(this.out);
    o.start(t); o.stop(t + 0.4);
  }
}

export default class GrandBirdanoScene extends Phaser.Scene {
  constructor() {
    super("GrandBirdanoScene");
  }

  init(data) {
    this.birdly = !!data?.birdly;
    this.dev = !!data?.dev; // (a dev-mode code: open it without owning the pack)
    this.secretGame = this.birdly ? data.secretGame ?? "birdly" : null;
    this.back = data?.back ?? this.back ?? "TitleScene";
    this.startScreen = data?.screen ?? "menu";
    // opened from its home-screen tile (mode and bird are chosen there): the song list is its first screen, and ‹ goes home
    this.fromHome = this.startScreen === "songs" && this.back === "HomeScene";
  }

  create() {
    // (Phaser reuses this object: start every visit fresh)
    this.screen = null; this.run = null; this.ended = false; this.dialog = null; this.__pointsPaid = false;
    if (!this.birdly && !this.dev && !ownsPack()) return this.scene.start("ShopScene", { back: this.back });
    this.piano = new Piano(this.sound.context);
    this.input.addPointer(3); // (a long tile held while tapping the next one)
    this.bg = this.add.graphics().setDepth(0);
    this.notesFx = Array.from({ length: 14 }, () => this.floatingNote());
    this.input.on("pointerdown", (p) => this.pointerDown(p));
    this.input.on("pointerup", (p) => this.pointerUp(p));
    this.input.on("pointerupoutside", (p) => this.pointerUp(p));
    this.events.once("shutdown", () => {
      this.releaseHolds();
      duckMusic(false);
      this.tweens.killAll();
      this.time.removeAllEvents();
    });
    const r = record();
    this.mode = modeById(r.mode);
    this.song = songById(r.song);
    this.asId = r.as ?? null;
    if (this.birdly) this.startRun(songById("birdy-froot"), BIRDLY_MODE);
    else if (this.startScreen === "songs") this.showSongs();
    else this.showMenu();
  }

  // ---------- shared bits ----------

  floatingNote() {
    const colors = Object.values(MEMBERS).map((m) => m.css);
    const t = this.add.text(Math.random() * W, Math.random() * H, Math.random() < 0.5 ? "♪" : "♫", {
      fontFamily: FONT, fontSize: `${18 + Math.random() * 22}px`, color: colors[Math.floor(Math.random() * colors.length)],
    }).setOrigin(0.5).setAlpha(0.35).setDepth(1);
    t.speed = 14 + Math.random() * 26;
    t.sway = Math.random() * Math.PI * 2;
    return t;
  }

  paintSky(top, bottom, pulse = 0) {
    const g = this.bg;
    g.clear();
    const bands = 24;
    for (let i = 0; i < bands; i++) {
      g.fillStyle(mix(mix(top, bottom, i / (bands - 1)), 0xffffff, pulse * 0.12), 1);
      g.fillRect(0, (i * H) / bands, W, H / bands + 1);
    }
  }

  newScreen() {
    this.screen?.destroy(true);
    this.screen = this.add.container(0, 0).setDepth(10);
    return this.screen;
  }

  text(x, y, s, style = {}) {
    return this.add.text(x, y, s, { fontFamily: FONT, fontSize: "16px", color: "#ffffff", ...style }).setOrigin(0.5);
  }

  backButton(label, onPress) {
    return this.add.text(14, 14, label, {
      fontFamily: FONT, fontSize: "17px", fontStyle: "bold", color: "#f3ead8", backgroundColor: "#00000088", padding: { x: 14, y: 10 },
    }).setDepth(60).setInteractive({ useHandCursor: true }).onTap(onPress);
  }

  /** The bird you play as (a BIRDSSEED bird you own), or null. */
  asItem() {
    const birds = playableBirds();
    return birds.find((b) => b.id === this.asId) ?? birds[0] ?? null;
  }

  // ---------- menu ----------

  showMenu() {
    this.state = "menu";
    duckMusic(false);
    const c = this.newScreen();
    this.paintSky(0x140f33, 0x5a1a6c);
    c.add(this.backButton("‹ Back", () => this.scene.start(this.back)));
    c.add(this.text(W / 2, 96, "BIRDSSEED presents", { fontSize: "15px", fontStyle: "bold", color: "#e8c8ff" }));
    c.add(this.text(W / 2, 140, "Grand Birdano", {
      fontFamily: '"Pacifico", cursive', fontSize: "44px", color: "#ffffff", stroke: "#2a0a3a", strokeThickness: 8, padding: { x: 8, y: 8 },
    }));
    c.add(this.keysStrip(196));

    // who you play as
    const birds = playableBirds();
    const as = this.asItem();
    if (as && this.textures.exists(as.key)) {
      const img = this.add.image(W / 2, 330, as.key);
      img.setScale(Math.min(150 / img.width, 150 / img.height));
      this.tweens.add({ targets: img, y: 320, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      c.add(img);
      c.add(this.text(W / 2, 420, as.name, { fontSize: "18px", fontStyle: "bold" }));
      c.add(this.text(W / 2, 442, birds.length > 1 ? "playing as · tap ‹ › to change" : "playing as", { fontSize: "12px", color: "#d8c8f0" }));
      if (birds.length > 1) {
        [[-1, 60, "‹"], [1, W - 60, "›"]].forEach(([step, x, glyph]) => {
          const b = this.text(x, 330, glyph, { fontSize: "40px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b", padding: { x: 14, y: 0 } });
          b.setInteractive({ useHandCursor: true }).onTap(() => {
            const i = birds.findIndex((x2) => x2.id === as.id);
            this.asId = birds[(i + step + birds.length) % birds.length].id;
            saveRecord({ as: this.asId });
            this.showMenu();
          });
          c.add(b);
        });
      }
    } else {
      c.add(this.text(W / 2, 320, "🎹", { fontSize: "96px" }));
      c.add(this.text(W / 2, 410, "Hatch BIRDSSEED Eggs to play as the members!", { fontSize: "14px", color: "#e8d8ff", align: "center", wordWrap: { width: 300 } }));
    }

    // the four modes
    c.add(this.text(W / 2, 484, "Mode", { fontSize: "14px", fontStyle: "bold", color: "#e8c8ff" }));
    const chipW = 86;
    MODES.forEach((m, k) => {
      const x = W / 2 + (k - 1.5) * (chipW + 6);
      const on = m.id === this.mode.id;
      const chip = this.add.text(x, 516, m.name, {
        fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: on ? "#1d1a14" : "#ffffff",
        backgroundColor: on ? `#${m.color.toString(16).padStart(6, "0")}` : "#00000066", padding: { x: 4, y: 10 }, fixedWidth: chipW, align: "center",
      }).setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => { this.mode = m; saveRecord({ mode: m.id }); this.showMenu(); });
      c.add(chip);
    });
    const m = this.mode;
    c.add(this.text(W / 2, 554, `${"♥".repeat(m.lives)} ${m.lives === 1 ? "life" : "lives"} · ${m.holds ? "long tiles" : "taps only"}${m.doubles ? " · double tiles" : ""}`, { fontSize: "13px", color: "#f3e8ff" }));
    c.add(this.text(W / 2, 576, `Win: ${prizeText(m)}`, { fontSize: "14px", fontStyle: "bold", color: "#ffe14a", align: "center", wordWrap: { width: 340 } }));

    c.add(addButton(this, W / 2, 648, "▶  Play", () => this.showSongs(), { primary: true, fontSize: 28, padY: 14, width: 260 }));
    const r = record();
    const eggs = eggCount(getWallet(), BIRDSSEED_EGG.id);
    c.add(this.text(W / 2, 720, `${r.wins} win${r.wins === 1 ? "" : "s"} · ${r.losses} loss${r.losses === 1 ? "" : "es"}${eggs ? ` · ${eggs} egg${eggs === 1 ? "" : "s"} waiting in the Aviary's Incubator` : ""}`, { fontSize: "12px", color: "#d8c8f0", align: "center", wordWrap: { width: 340 } }));
    c.add(this.text(W / 2, 774, "Tap the black tiles as they reach the line. Hold the long ones. Don't tap the empty lanes!", { fontSize: "13px", color: "#f3e8ff", align: "center", wordWrap: { width: 330 } }));
  }

  /** A little row of piano keys. */
  keysStrip(y) {
    const g = this.add.graphics();
    const n = 14, kw = 300 / n, x0 = W / 2 - 150;
    for (let i = 0; i < n; i++) {
      g.fillStyle(0xffffff, 1); g.fillRect(x0 + i * kw, y, kw - 1.5, 34);
    }
    for (let i = 0; i < n - 1; i++) {
      if (i % 7 === 2 || i % 7 === 6) continue;
      g.fillStyle(0x111111, 1); g.fillRect(x0 + (i + 1) * kw - kw * 0.3, y, kw * 0.6, 20);
    }
    g.lineStyle(2, 0x000000, 1); g.strokeRect(x0, y, 300, 34);
    return g;
  }

  // ---------- song select ----------

  showSongs() {
    this.state = "songs";
    duckMusic(false);
    const c = this.newScreen();
    this.paintSky(0x1a0f3a, 0x3a1a5c);
    c.add(this.fromHome ? this.backButton("‹ Home", () => this.scene.start("HomeScene")) : this.backButton("‹ Menu", () => this.showMenu()));
    c.add(this.text(W / 2, 74, "Choose a song", { fontSize: "26px", fontStyle: "bold" }));
    const m = this.mode;
    c.add(this.text(W / 2, 104, `${m.name} mode · win ${prizeText(m, { short: true })}`, {
      fontSize: "14px", fontStyle: "bold", color: "#1d1a14", backgroundColor: `#${m.color.toString(16).padStart(6, "0")}`, padding: { x: 10, y: 4 },
    }));
    const top = 134, rowH = 92;
    SONGS.forEach((song, k) => {
      const y = top + k * rowH;
      const best = bestFor(song.id, m.id);
      const g = this.add.graphics();
      const color = song.color ?? MEMBERS[song.by]?.color ?? 0xa64dff;
      g.fillStyle(0x000000, 0.45); g.fillRoundedRect(16, y, W - 32, rowH - 10, 16);
      g.fillStyle(color, 1); g.fillRoundedRect(16, y, 10, rowH - 10, { tl: 16, bl: 16, tr: 0, br: 0 });
      g.lineStyle(2, song.id === this.song.id ? 0xffe14a : 0x000000, 1); g.strokeRoundedRect(16, y, W - 32, rowH - 10, 16);
      c.add(g);
      c.add(this.add.text(40, y + 14, song.title, { fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: "#ffffff" }));
      c.add(this.add.text(40, y + 44, `by ${song.by} · ${song.bpm} bpm · ${"♪".repeat(song.level)}`, { fontFamily: FONT, fontSize: "13px", color: "#e0d0f8" }));
      c.add(this.add.text(W - 32, y + 16, "★★★".slice(0, best.stars).padEnd(3, "☆"), { fontFamily: FONT, fontSize: "20px", color: "#ffe14a" }).setOrigin(1, 0));
      c.add(this.add.text(W - 32, y + 46, best.score ? `Best ${best.score.toLocaleString()}` : "Not played", { fontFamily: FONT, fontSize: "13px", color: "#e0d0f8" }).setOrigin(1, 0));
      c.add(this.add.zone(W / 2, y + (rowH - 10) / 2, W - 32, rowH - 10).setInteractive({ useHandCursor: true }).onTap(() => {
        this.song = song;
        saveRecord({ song: song.id });
        this.startRun(song, this.mode);
      }));
    });
  }

  // ---------- play ----------

  startRun(song, mode) {
    this.releaseHolds(); // (Play again mid-note: nothing left ringing)
    this.state = "play";
    this.__pointsPaid = false;
    this.ended = false;
    const c = this.newScreen();
    const chart = buildChart(song, mode);
    const green = !this.birdly && Math.random() < GREEN_TILE_CHANCE ? placeGreenTile(chart) : null;
    this.run = {
      song, mode, chart, tiles: chart.tiles.map((t) => ({ ...t, hit: new Set(), done: false })),
      S: chart.tiles[0].row - (HIT_Y - 420) / TILE_H, // the first tile waits up the screen, marked START
      started: false, next: 0, lives: mode.lives, score: 0, combo: 0, maxCombo: 0, mistakes: 0,
      grades: { perfect: 0, great: 0, good: 0 }, stars: 0, freezeUntil: 0, paused: false,
      speed: stepsPerSecond(song, mode, 0), beat: null, pulse: 0, flashes: [], sparks: [], holds: new Map(),
      green: green && { ...green, tapped: false }, as: this.birdly ? null : this.asItem(),
    };
    duckMusic(true);
    this.tileG = this.add.graphics().setDepth(5);
    this.tileBirds = []; // the bird you play as, on the tiles (reused every frame)
    this.fxG = this.add.graphics().setDepth(7);
    c.add([this.tileG, this.fxG]);
    // HUD
    const hud = this.add.graphics().setDepth(20);
    hud.fillStyle(0x000000, 0.35); hud.fillRect(0, 0, W, HUD_Y - 6);
    c.add(hud);
    c.add(this.backButton("‹", () => this.askQuit()).setPadding(14, 8));
    c.add(this.text(W / 2, 20, `${song.title} by ${song.by} · ${mode.name}`, { fontSize: "13px", color: "#e8d8ff" }).setDepth(21));
    this.scoreText = this.text(W / 2, 54, "0", { fontSize: "36px", fontStyle: "bold", stroke: "#000", strokeThickness: 6 }).setDepth(21);
    this.comboText = this.text(W / 2, 92, "", { fontSize: "16px", fontStyle: "bold", color: "#ffe14a", stroke: "#000", strokeThickness: 4 }).setDepth(21);
    this.starText = this.add.text(14, 74, "", { fontFamily: FONT, fontSize: "22px", color: "#ffe14a", stroke: "#000", strokeThickness: 4 }).setDepth(21);
    this.livesText = this.add.text(W - 14, 98, "", { fontFamily: FONT, fontSize: "18px", color: "#ff5a6a", stroke: "#000", strokeThickness: 4 }).setOrigin(1, 0.5).setDepth(21);
    this.gradeText = this.text(W / 2, HIT_Y - 260, "", { fontSize: "34px", fontStyle: "bold", stroke: "#000", strokeThickness: 7 }).setDepth(30).setAlpha(0);
    this.startText = this.text(0, 0, "START", { fontSize: "22px", fontStyle: "bold", color: "#ffffff" }).setDepth(6);
    c.add([this.scoreText, this.comboText, this.starText, this.livesText, this.gradeText, this.startText]);
    if (this.run.as && this.textures.exists(this.run.as.key)) {
      this.asImg = this.add.image(W - 40, 46, this.run.as.key).setDepth(21);
      this.asImg.baseScale = Math.min(58 / this.asImg.width, 58 / this.asImg.height);
      this.asImg.setScale(this.asImg.baseScale);
      c.add(this.asImg);
    } else this.asImg = null;
    this.updateHud();
    if (this.birdly) this.banner("Everything Birdly", "#3cff6a");
  }

  laneOf(x) { return Math.max(0, Math.min(LANES - 1, Math.floor(x / LANE_W))); }
  bottomY(t) { return HIT_Y + (this.run.S - t.row) * TILE_H; }

  pointerDown(p) {
    const run = this.run;
    if (this.state !== "play" || !run || this.ended || run.paused || this.dialog || p.y < HUD_Y) return;
    const lane = this.laneOf(p.x);
    // Birdly's green tile (it isn't one of the song's tiles: tapping it opens her song)
    const gt = run.green;
    if (gt && !gt.tapped && lane === gt.lane) {
      const y = HIT_Y + (run.S - gt.row) * TILE_H;
      if (p.y <= y + 10 && p.y >= y - TILE_H - 10 && y > HUD_Y) return this.greenTapped();
    }
    if (this.time.now < run.freezeUntil) return;
    const t = run.tiles[run.next];
    if (!t) return;
    if (!run.started) {
      if (!t.lanes.includes(lane)) return; // (before the start, only the START tile does anything)
      run.started = true;
      run.S = t.row; // the song starts with a perfect first note
    }
    if (this.bottomY(t) < HUD_Y + 30) return; // (the next tile isn't on screen yet: a stray tap is fine)
    if (t.lanes.includes(lane) && !t.hit.has(lane)) return this.hitTile(t, lane, p);
    if (t.hit.has(lane)) return; // (a second tap on a tile already played)
    this.mistake(lane);
  }

  pointerUp(p) {
    const run = this.run;
    if (!run) return;
    for (const [k, h] of [...run.holds]) if (h.pointer === p.id) this.endHold(k, false);
  }

  hitTile(t, lane, p) {
    const run = this.run;
    const off = run.S - t.row;
    const grade = judge(off);
    t.hit.add(lane);
    const note = t.notes[t.lanes.indexOf(lane)] ?? t.notes.at(-1);
    if (t.hold) {
      // one held note per finger: a double long tile holds two (keyed by tile and lane, so neither is lost)
      run.holds.get(holdKey(t, lane))?.voice.stop();
      run.holds.set(holdKey(t, lane), { t, pointer: p.id, voice: this.piano.play(note, { hold: true }), from: run.S, lane });
    } else this.piano.play(note);
    run.combo += 1;
    run.maxCombo = Math.max(run.maxCombo, run.combo);
    run.grades[grade] += 1;
    run.score += tapScore(grade, run.combo);
    run.pulse = 1;
    this.showGrade(grade);
    const x = (lane + 0.5) * LANE_W;
    const y = Math.min(H - 20, Math.max(HUD_Y, this.bottomY(t) - TILE_H / 2));
    this.burst(x, y, this.birdly ? 0x3cff6a : LANE_COLORS[lane], grade === "perfect" ? 18 : 11);
    run.flashes.push({ lane, color: this.birdly ? 0x3cff6a : LANE_COLORS[lane], life: 0.25, max: 0.25 });
    if (this.asImg) { this.tweens.killTweensOf(this.asImg); this.asImg.setScale(this.asImg.baseScale * 1.18); this.tweens.add({ targets: this.asImg, scale: this.asImg.baseScale, duration: 160 }); }
    if (t.hit.size >= t.lanes.length) {
      t.done = true;
      this.advance();
    }
    this.updateHud();
  }

  /** Move on past finished tiles; a lap finished gives a ★ and speeds up. */
  advance() {
    const run = this.run;
    const lapBefore = run.tiles[run.next]?.lap ?? 0;
    while (run.tiles[run.next]?.done) run.next += 1;
    const t = run.tiles[run.next];
    if (!t || t.lap > lapBefore) {
      run.stars += 1;
      this.updateHud();
      if (t) {
        run.speed = stepsPerSecond(run.song, run.mode, t.lap);
        this.banner(`★ Lap ${run.stars} · Speed up!`, "#ffe14a");
        this.burst(W / 2, 300, 0xffe14a, 30);
      }
    }
  }

  endHold(key, full) {
    const run = this.run;
    const h = run.holds.get(key);
    if (!h) return;
    run.holds.delete(key);
    h.voice.stop();
    const { t } = h;
    const held = Math.max(0, Math.min(t.len - 1, run.S - t.row));
    const bonus = Math.round((full ? t.len - 1 : held) * HOLD_POINTS_PER_STEP * comboMultiplier(run.combo));
    if (bonus > 0) {
      run.score += bonus;
      this.floatText((h.lane + 0.5) * LANE_W, HIT_Y - 40, `+${bonus}`, "#ffe14a");
      this.updateHud();
    }
  }

  releaseHolds() {
    for (const [, h] of this.run?.holds ?? []) h.voice.stop();
    this.run?.holds.clear();
  }

  /** A wrong tap, or a tile that got away: a life. missed: the tile that slipped by (the board rolls back to show it). */
  mistake(lane, missed = null) {
    const run = this.run;
    run.lives -= 1;
    run.mistakes += 1;
    run.combo = 0;
    run.flashes.push({ lane, color: 0xff2a3a, life: 0.6, max: 0.6, missed });
    this.piano.buzz();
    this.cameras.main.shake(180, 0.008);
    this.updateHud();
    if (missed) run.S = missed.row - 0.6; // roll back so the missed tile shows above the line
    if (run.lives <= 0) {
      run.freezeUntil = Infinity;
      this.time.delayedCall(900, () => this.finish(false));
      return;
    }
    run.freezeUntil = this.time.now + (missed ? 900 : 550);
    this.banner(`${run.lives} ${run.lives === 1 ? "life" : "lives"} left`, "#ff8a8a");
  }

  greenTapped() {
    const run = this.run;
    run.green.tapped = true;
    this.ended = true;
    this.releaseHolds();
    this.piano.play("E6"); this.piano.play("B6");
    this.cameras.main.flash(500, 60, 255, 100);
    this.time.delayedCall(500, () => startSecretGame("birdly", this));
  }

  /**
   * The left hand, in time with the tiles (step = the step crossing the line):
   * the bar's chord as a bass note and soft chords on the beats. 4/4: bass on
   * beats 1 and 3, chords on 2 and 4. 3/4 (a waltz): bass on 1, chords on 2 and 3.
   */
  leftHand(run, step) {
    if (step < 0) return;
    const song = run.song;
    const pos = ((step % song.bar) + song.bar) % song.bar;
    if (pos % 2) return; // (beats only)
    const name = chordAt(song, step);
    if (!name) return;
    const secsPerStep = 1 / Math.max(0.5, run.speed);
    const [root] = chordNotes(name, 2);
    if (song.bar === 6) {
      if (pos === 0) this.piano.bass(root, secsPerStep * 5.5);
      else this.piano.chord(chordNotes(name, 4), secsPerStep * 1.8);
    } else if (pos === 0 || pos === 4) {
      this.piano.bass(pos === 0 ? root : chordNotes(name, 2)[2], secsPerStep * 3.8);
      if (pos === 0) this.piano.chord(chordNotes(name, 4), secsPerStep * 3.5, 0.05);
    } else this.piano.chord(chordNotes(name, 4), secsPerStep * 1.6);
  }

  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    for (const n of this.notesFx ?? []) {
      n.y -= n.speed * dt;
      n.sway += dt;
      n.x += Math.sin(n.sway) * 0.3;
      if (n.y < -30) { n.y = H + 30; n.x = Math.random() * W; }
    }
    if (this.state !== "play" || !this.run) return;
    const run = this.run;
    const moving = run.started && !this.ended && !run.paused && !this.dialog && time >= run.freezeUntil;
    if (moving) {
      run.S += run.speed * dt;
      // the beat under the song
      const step = Math.floor(run.S);
      if (run.beat === null) run.beat = step;
      while (run.beat < step) {
        run.beat += 1;
        const inLap = run.beat % run.chart.lapLength;
        if (inLap % 2 === 0) this.piano.drum(inLap % run.song.bar === 0);
        this.leftHand(run, run.beat);
      }
      // long tiles held all the way
      for (const [k, h] of [...run.holds]) if (run.S >= h.t.row + h.t.len - 0.05) this.endHold(k, true);
      // a tile that slipped past the bottom
      const t = run.tiles[run.next];
      if (t && !t.done && this.bottomY(t) > H + 6) {
        const lane = t.lanes.find((l) => !t.hit.has(l)) ?? t.lanes[0];
        t.hit.clear();
        this.mistake(lane, t);
      }
      // finished the last tile (and let go of the last long one)
      if (!t && !run.holds.size && !this.ended) {
        this.ended = true;
        this.time.delayedCall(600, () => this.finish(true));
      }
    }
    run.pulse = Math.max(0, run.pulse - dt * 3);
    this.draw(dt);
  }

  draw(dt) {
    const run = this.run;
    const lapNow = run.tiles[Math.min(run.next, run.tiles.length - 1)]?.lap ?? 0;
    const [top, bottom] = this.birdly ? BIRDLY_SKY : LAP_SKY[lapNow % LAP_SKY.length];
    this.paintSky(top, bottom, run.pulse);
    const g = this.tileG;
    g.clear();
    // lane lines and the line to hit
    for (let l = 1; l < LANES; l++) { g.fillStyle(0xffffff, 0.12); g.fillRect(l * LANE_W - 1, HUD_Y, 2, H - HUD_Y); }
    g.fillStyle(this.birdly ? 0x3cff6a : 0xffe14a, 0.18 + run.pulse * 0.3); g.fillRect(0, HIT_Y - 3, W, 6);
    // lane flashes (a hit lights the lane; a mistake turns it red)
    run.flashes = run.flashes.filter((f) => (f.life -= dt) > 0);
    for (const f of run.flashes) {
      g.fillStyle(f.color, 0.35 * (f.life / f.max));
      g.fillRect(f.lane * LANE_W, HUD_Y, LANE_W, H - HUD_Y);
    }
    // the tiles on screen
    const startT = run.tiles[run.next];
    for (let i = Math.max(0, run.next - 6); i < run.tiles.length; i++) {
      const t = run.tiles[i];
      const by = this.bottomY(t);
      const ty = by - t.len * TILE_H;
      if (ty > H) continue;
      if (by < HUD_Y - 10) break;
      for (const lane of t.lanes) this.drawTile(g, t, lane, ty, by);
    }
    this.drawTileBirds();
    // Birdly's green tile
    const gt = run.green;
    if (gt && !gt.tapped) {
      const by = HIT_Y + (run.S - gt.row) * TILE_H;
      if (by > HUD_Y && by - TILE_H < H) {
        g.fillStyle(0x0a5a1a, 1); g.fillRoundedRect(gt.lane * LANE_W + 3, by - TILE_H + 3, LANE_W - 6, TILE_H - 6, 10);
        g.fillStyle(0x3cff6a, 1); g.fillRoundedRect(gt.lane * LANE_W + 7, by - TILE_H + 7, LANE_W - 14, TILE_H - 14, 8);
        g.fillStyle(0xd8ffe0, 0.6 + 0.4 * Math.sin(this.time.now / 90)); g.fillCircle((gt.lane + 0.5) * LANE_W, by - TILE_H / 2, 9);
      }
    }
    // START on the first tile
    if (!run.started && startT) {
      this.startText.setVisible(true).setPosition((startT.lanes[0] + 0.5) * LANE_W, this.bottomY(startT) - TILE_H / 2);
    } else this.startText.setVisible(false);
    // sparks
    const fx = this.fxG;
    fx.clear();
    run.sparks = run.sparks.filter((s) => (s.life -= dt) > 0);
    for (const s of run.sparks) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 500 * dt;
      fx.fillStyle(s.color, Math.min(1, s.life / s.max * 1.4));
      if (s.star) fx.fillTriangle(s.x, s.y - s.r, s.x - s.r, s.y + s.r * 0.7, s.x + s.r, s.y + s.r * 0.7);
      else fx.fillCircle(s.x, s.y, s.r);
    }
  }

  /**
   * The bird you play as, on every tile to press (faint once it's been played):
   * in the middle of a tap tile, just above the dot of a long one.
   */
  drawTileBirds() {
    const run = this.run;
    const key = run.as && this.textures.exists(run.as.key) ? run.as.key : null;
    let used = 0;
    if (key) {
      for (let i = Math.max(0, run.next - 6); i < run.tiles.length; i++) {
        const t = run.tiles[i];
        const by = this.bottomY(t);
        const ty = by - t.len * TILE_H;
        if (ty > H) continue;
        if (by < HUD_Y - 10) break;
        if (run.flashes.some((f) => f.missed === t)) continue;
        for (const lane of t.lanes) {
          const played = t.hit.has(lane);
          const y = t.hold ? by - 78 : (ty + by) / 2;
          if (y < HUD_Y + 20 || y > H + 40) continue;
          let img = this.tileBirds[used];
          if (!img) {
            img = this.add.image(0, 0, key);
            this.screen.addAt(img, this.screen.getIndex(this.fxG)); // (over the tiles, under the sparks and the score)
            this.tileBirds.push(img);
          }
          if (img.texture.key !== key) img.setTexture(key);
          const size = t.hold ? 56 : 70;
          img.setScale(Math.min(size / img.width, size / img.height)).setPosition((lane + 0.5) * LANE_W, y).setAlpha(played ? 0.3 : 1).setVisible(true);
          used += 1;
        }
      }
    }
    for (let k = used; k < this.tileBirds.length; k++) this.tileBirds[k].setVisible(false);
  }

  drawTile(g, t, lane, ty, by) {
    const run = this.run;
    const x = lane * LANE_W;
    const played = t.hit.has(lane);
    const missed = run.flashes.some((f) => f.missed === t);
    const ink = this.birdly ? 0x0f6a24 : 0x111014;
    const edge = this.birdly ? 0x3cff6a : 0x5a5070;
    if (missed) {
      g.fillStyle(0xff2a3a, 0.9); g.fillRoundedRect(x + 3, ty + 3, LANE_W - 6, by - ty - 6, 10);
      return;
    }
    if (played && !t.hold) {
      // a played tap tile fades to a soft glass
      g.fillStyle(0xffffff, 0.12); g.fillRoundedRect(x + 3, ty + 3, LANE_W - 6, by - ty - 6, 10);
      return;
    }
    g.fillStyle(ink, 1); g.fillRoundedRect(x + 3, ty + 3, LANE_W - 6, by - ty - 6, 10);
    g.lineStyle(2, edge, 0.9); g.strokeRoundedRect(x + 3, ty + 3, LANE_W - 6, by - ty - 6, 10);
    g.fillStyle(0xffffff, 0.07); g.fillRoundedRect(x + 8, ty + 8, LANE_W - 16, Math.min(28, by - ty - 16), 6);
    if (t.hold) {
      const c = this.birdly ? 0x3cff6a : LANE_COLORS[lane];
      // the track up the middle, a dot to press, and the fill as it's held
      g.fillStyle(c, 0.5); g.fillRect(x + LANE_W / 2 - 3, ty + 16, 6, by - ty - 40);
      g.fillStyle(c, 1); g.fillCircle(x + LANE_W / 2, by - 26, played ? 12 : 9);
      if (played) {
        const h = run.holds.get(holdKey(t, lane));
        const top = h ? Math.max(ty + 4, HIT_Y - 4) : ty + 4;
        g.fillStyle(c, h ? 0.75 : 0.35); g.fillRoundedRect(x + 6, top, LANE_W - 12, Math.max(0, by - 6 - top), 8);
      }
    }
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 260;
      this.run.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, color: Math.random() < 0.25 ? 0xffffff : color, r: 2 + Math.random() * 4, life: 0.6, max: 0.6, star: Math.random() < 0.3 });
    }
  }

  showGrade(grade) {
    const [s, color] = GRADE_TEXT[grade];
    const t = this.gradeText;
    this.tweens.killTweensOf(t);
    t.setText(s).setColor(color).setAlpha(1).setScale(0.6);
    this.tweens.add({ targets: t, scale: 1, duration: 120, ease: "Back.easeOut" });
    this.tweens.add({ targets: t, alpha: 0, delay: 260, duration: 220 });
  }

  floatText(x, y, s, color) {
    const t = this.text(x, y, s, { fontSize: "20px", fontStyle: "bold", color, stroke: "#000", strokeThickness: 5 }).setDepth(31);
    this.tweens.add({ targets: t, y: y - 50, alpha: 0, duration: 700, onComplete: () => t.destroy() });
  }

  banner(s, color = "#ffffff") {
    const t = this.text(W / 2, 300, s, { fontSize: "28px", fontStyle: "bold", color, stroke: "#000", strokeThickness: 7, align: "center" }).setDepth(40).setScale(0.4).setAlpha(0);
    this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 220, ease: "Back.easeOut" });
    this.tweens.add({ targets: t, alpha: 0, y: 270, delay: 900, duration: 300, onComplete: () => t.destroy() });
  }

  updateHud() {
    const run = this.run;
    this.scoreText.setText(run.score.toLocaleString());
    this.comboText.setText(run.combo >= 2 ? `${run.combo} combo${comboMultiplier(run.combo) > 1 ? ` · ×${comboMultiplier(run.combo).toFixed(1)}` : ""}` : "");
    const laps = run.chart.laps;
    this.starText.setText("★".repeat(run.stars) + "☆".repeat(Math.max(0, laps - run.stars)));
    this.livesText.setText("♥".repeat(Math.max(0, run.lives)));
  }

  askQuit() {
    const run = this.run;
    if (this.ended || this.dialog) return;
    run.paused = true;
    this.dialog = confirmLeave(this, "This song will stop where it is.",
      () => { this.dialog = null; run.paused = false; },
      () => { this.dialog = null; this.releaseHolds(); this.ended = true; if (this.birdly) this.scene.start("GrandBirdanoScene"); else this.showSongs(); });
    this.dialog.setDepth(9000);
  }

  // ---------- the end ----------

  finish(won) {
    const run = this.run;
    this.ended = true;
    this.releaseHolds();
    duckMusic(false);
    if (this.birdly) {
      if (won) secretWon(this, this.secretGame, "Everything Birdly. Everything green.", () => this.scene.start("GrandBirdanoScene"));
      else this.dialog = secretLost(this, this.secretGame, "The green tiles got away from you. Try the green song again?");
      return;
    }
    const { best, newBest } = saveBest(run.song.id, run.mode.id, run.score, run.stars);
    const stars = won ? earnPoints(this, { won: true, tier: modeTier(run.mode), mistakes: run.mistakes }) : 0;
    const next = recordBirdano(this, { won, mode: run.mode, as: run.as, song: run.song });
    this.showOver(won, { best, newBest, stars, newTrack: !!next.newTrack, prize: next.prize });
    if (next.debut || next.birdriella) this.time.delayedCall(1600, () => startPackSecret(this, next));
  }

  showOver(won, { best, newBest, stars, newTrack = false, prize = null }) {
    this.state = "over";
    const run = this.run;
    const c = this.newScreen();
    this.paintSky(won ? 0x1a0f3a : 0x2a0a14, won ? 0x7a1f5c : 0x5a1424);
    c.add(this.text(W / 2, 120, won ? "Song complete!" : "Game over", { fontSize: "38px", fontStyle: "bold", stroke: "#000", strokeThickness: 7, color: won ? "#ffe14a" : "#ff8a8a" }));
    c.add(this.text(W / 2, 166, `${run.song.title} by ${run.song.by} · ${run.mode.name}`, { fontSize: "16px", color: "#e8d8ff" }));
    const starLine = this.text(W / 2, 226, "★".repeat(run.stars) + "☆".repeat(Math.max(0, run.chart.laps - run.stars)), { fontSize: "52px", color: "#ffe14a", stroke: "#000", strokeThickness: 6 });
    starLine.setScale(0.2);
    this.tweens.add({ targets: starLine, scale: 1, duration: 500, ease: "Back.easeOut" });
    c.add(starLine);
    c.add(this.text(W / 2, 300, run.score.toLocaleString(), { fontSize: "48px", fontStyle: "bold", stroke: "#000", strokeThickness: 7 }));
    c.add(this.text(W / 2, 342, newBest ? "★ New best! ★" : `Best ${best.score.toLocaleString()}`, { fontSize: "16px", fontStyle: "bold", color: newBest ? "#ffe14a" : "#e8d8ff" }));
    const g = run.grades;
    c.add(this.text(W / 2, 384, `Best combo ${run.maxCombo} · Perfect ${g.perfect} · Great ${g.great} · Good ${g.good}`, { fontSize: "13px", color: "#f3e8ff" }));
    if (won) {
      // what this win's prize roll actually gave
      const got = [prize?.eggs ? `+${prize.eggs} BIRDSSEED Egg 🥚` : null, prize?.magic ? `+ Magic Egg 🔮` : null].filter(Boolean);
      c.add(this.text(W / 2, 436, got.length ? got.join("  ") : "No egg this time 🥚", {
        fontSize: got.length > 1 ? "16px" : "20px", fontStyle: "bold", color: "#1d1a14", backgroundColor: got.length ? "#ffe14a" : "#e8d8ff", padding: { x: 14, y: 8 },
      }));
      const where = got.length ? `in the Aviary's 🥚 Incubator${prize?.birdEgg ? ` (${prize.birdEgg.name ?? "bird egg"})` : ""}` : `${run.mode.name}: ${prizeText(run.mode)}`;
      c.add(this.text(W / 2, 474, `${where}${prize?.secret ? " · ✨ secret found!" : ""}${stars ? ` · +${stars} ★` : ""}`, { fontSize: "13px", color: "#f3e8ff", align: "center", wordWrap: { width: 360 } }));
      // a song won on Macaw can be the game's background music
      if (unlockedTracks().includes(run.song.id)) {
        if (newTrack) c.add(this.text(W / 2, 500, `🎵 Macaw win! "${run.song.title}" is now a music track`, { fontSize: "13px", fontStyle: "bold", color: "#ffe14a" }));
        const on = currentTrack() === run.song.id;
        const b = this.text(W / 2, 524, on ? "🎵 This is your game music" : "🎵 Make it the game music", {
          fontSize: "14px", fontStyle: "bold", color: on ? "#e8d8ff" : "#1d1a14", backgroundColor: on ? "#00000055" : "#8affc0", padding: { x: 12, y: 6 },
        });
        if (!on) b.setInteractive({ useHandCursor: true }).onTap(() => {
          setMusicTrack(run.song.id);
          b.setText("🎵 This is your game music").setColor("#e8d8ff").setBackgroundColor("#00000055").disableInteractive();
        });
        c.add(b);
      }
    } else {
      c.add(this.text(W / 2, 440, run.stars ? `You made it through ${run.stars} lap${run.stars === 1 ? "" : "s"}. So close!` : "The tiles got away this time.", { fontSize: "15px", color: "#f3e8ff" }));
    }
    const by = won && unlockedTracks().includes(run.song.id) ? 44 : 0; // (room for the 🎵 music line)
    c.add(addButton(this, W / 2, 560 + by, "↻ Play again", () => this.startRun(run.song, run.mode), { primary: true, fontSize: 22, width: 240 }));
    c.add(addButton(this, W / 2, 626 + by, "🎵 Songs", () => this.showSongs(), { fontSize: 18, width: 240 }));
    c.add(this.fromHome
      ? addButton(this, W / 2, 686 + by, "‹ Home", () => this.scene.start("HomeScene"), { fontSize: 18, width: 240 })
      : addButton(this, W / 2, 686 + by, "🎹 Menu", () => this.showMenu(), { fontSize: 18, width: 240 }));
  }
}
