// House Tour — find the little bird hiding somewhere in a pastel cutaway
// dollhouse. Tap a room to zoom in on it for 4 seconds; tap the bird to catch it.
// The rules live in logic/HouseTour.js. The house is drawn in code into a
// container ("world"); zooming tweens that container's scale and position, so
// the HUD and pop-ups are never affected.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import {
  HOUSE_W, ROOMS, ROUNDS_TO_WIN, ROUND_TIME, ZOOM_TIME,
  birdPosition, createGame, roomAt, startRound, tapAt, tickTime, useHint, zoomInto,
} from "../logic/HouseTour.js";
import { FONT, addHomeButton, confirmLeave, showDialog } from "../ui/Common.js";
import { feedbackCorrect } from "../ui/Feedback.js";
import { playJumpscare } from "../ui/Jumpscare.js";
import { addPastelBackdrop } from "../ui/Backdrop.js";
import { getSettings, setSetting } from "../ui/Settings.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { chirp, chirpAt, rustle, tick, trill } from "../ui/Sfx.js";

const VIEW = { x: 0, y: 150, w: GAME_WIDTH, h: 630 }; // where the house is shown
const HOME_POS = { x: (GAME_WIDTH - HOUSE_W) / 2, y: 168 }; // the house at full view
const BIRD_BASE = 11; // bird size in house units (before the round's size multiplier)
const MAX_VIEW_W = 175; // wide rooms zoom into the half you tapped
const ZOOM_MS = 480;

const OUT = 0x3d2a3a;

// ---- the dollhouse, drawn into a Graphics in house coordinates ----

function drawHouse(g) {
  // ground + path
  g.fillStyle(0x9fd88a, 1); g.fillRoundedRect(-20, 566, HOUSE_W + 40, 40, 14);
  g.fillStyle(0xf6e7cf, 1); g.fillRect(150, 566, 60, 34);
  // roof
  g.fillStyle(0xf2a7c3, 1);
  g.fillTriangle(180, -22, -8, 158, 368, 158);
  g.lineStyle(3, OUT, 1); g.strokeTriangle(180, -22, -8, 158, 368, 158);
  g.lineStyle(1.5, 0xd47fa2, 0.8);
  for (let y = 10; y < 156; y += 13) {
    const half = 188 * ((y + 22) / 180);
    for (let x = 180 - half + ((y / 13) % 2) * 9; x < 180 + half; x += 18) g.strokeCircle(x, y, 7);
  }
  // chimney
  g.fillStyle(0xc9a0f2, 1); g.fillRect(262, 12, 26, 48);
  g.lineStyle(3, OUT, 1); g.strokeRect(262, 12, 26, 48);
  g.fillStyle(0xffffff, 0.8); g.fillCircle(276, 2, 7); g.fillCircle(286, -6, 5);
  // house body
  g.fillStyle(0xfff6ee, 1); g.fillRect(10, 150, 340, 420);
  g.lineStyle(3, OUT, 1); g.strokeRect(10, 150, 340, 420);
}

function roomTools(g, r) {
  const X = (f) => r.x + f * r.w;
  const Y = (f) => r.y + f * r.h;
  const W = (f) => f * r.w;
  const H = (f) => f * r.h;
  return {
    X, Y,
    rect(fx, fy, fw, fh, color, rad = 0, line = true) {
      g.fillStyle(color, 1);
      if (rad) g.fillRoundedRect(X(fx), Y(fy), W(fw), H(fh), rad); else g.fillRect(X(fx), Y(fy), W(fw), H(fh));
      if (line) { g.lineStyle(1.5, OUT, 0.7); if (rad) g.strokeRoundedRect(X(fx), Y(fy), W(fw), H(fh), rad); else g.strokeRect(X(fx), Y(fy), W(fw), H(fh)); }
    },
    circ(fx, fy, rad, color, line = true) {
      g.fillStyle(color, 1); g.fillCircle(X(fx), Y(fy), rad);
      if (line) { g.lineStyle(1.5, OUT, 0.7); g.strokeCircle(X(fx), Y(fy), rad); }
    },
    ell(fx, fy, rw, rh, color, line = true) {
      g.fillStyle(color, 1); g.fillEllipse(X(fx), Y(fy), rw * 2, rh * 2);
      if (line) { g.lineStyle(1.5, OUT, 0.7); g.strokeEllipse(X(fx), Y(fy), rw * 2, rh * 2); }
    },
    line(fx1, fy1, fx2, fy2, color, w = 2) { g.lineStyle(w, color, 1); g.lineBetween(X(fx1), Y(fy1), X(fx2), Y(fy2)); },
    leaves(fx, fy, n, spread, color) {
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        g.fillStyle(k % 2 ? color : Phaser.Display.Color.IntegerToColor(color).darken(12).color, 1);
        g.fillEllipse(X(fx) + Math.cos(a) * spread, Y(fy) + Math.sin(a) * spread * 0.7, spread * 1.1, spread * 0.6);
      }
    },
  };
}

/** Wall, wallpaper pattern and floor shared by every room. */
function roomShell(g, room, pattern) {
  const r = room.rect;
  const c = Phaser.Display.Color.IntegerToColor(room.color);
  g.fillStyle(room.color, 1); g.fillRect(r.x, r.y, r.w, r.h);
  g.fillStyle(c.clone().lighten(8).color, 1);
  if (pattern === "stripes") for (let x = r.x + 6; x < r.x + r.w; x += 16) g.fillRect(x, r.y, 6, r.h * 0.8);
  if (pattern === "dots") for (let x = r.x + 8; x < r.x + r.w; x += 16) for (let y = r.y + 8; y < r.y + r.h * 0.8; y += 16) g.fillCircle(x + ((y / 16) % 2) * 8, y, 2);
  if (pattern === "diamonds") for (let x = r.x + 8; x < r.x + r.w; x += 18) for (let y = r.y + 10; y < r.y + r.h * 0.8; y += 18) g.fillTriangle(x, y - 4, x + 4, y, x - 4, y), g.fillTriangle(x, y + 4, x + 4, y, x - 4, y);
  if (pattern === "checks") for (let x = r.x; x < r.x + r.w; x += 12) for (let y = r.y + r.h * 0.84; y < r.y + r.h; y += 6) if (((x - r.x) / 12 + (y - r.y) / 6) % 2 < 1) g.fillRect(x, y, 12, 6);
  g.fillStyle(c.clone().darken(18).color, 1); g.fillRect(r.x, r.y + r.h * 0.88, r.w, r.h * 0.12); // floor
}

const ROOM_ART = {
  attic(g, room) {
    const t = roomTools(g, room.rect);
    // attic interior follows the roof
    g.fillStyle(room.color, 1);
    g.fillTriangle(180, 40, 30, 150, 330, 150);
    g.fillRect(70, 100, 220, 50);
    g.fillStyle(0xe8cc6a, 1); g.fillRect(40, 140, 280, 10);
    // round window
    t.circ(0.5, 0.34, 17, 0xf6efe0); t.circ(0.5, 0.34, 13, 0xbfe3f5, false);
    t.line(0.5, 0.2, 0.5, 0.48, 0xf6efe0, 2); t.line(0.44, 0.34, 0.56, 0.34, 0xf6efe0, 2);
    // fairy lights
    g.lineStyle(1, 0x7a6a52, 1);
    g.beginPath(); g.moveTo(t.X(0.12), t.Y(0.32));
    for (let k = 0; k <= 10; k++) g.lineTo(t.X(0.12 + k * 0.076), t.Y(0.22 + Math.sin(k) * 0.03));
    g.strokePath();
    for (let k = 0; k <= 10; k++) { g.fillStyle([0xfff3a0, 0xffc0d8, 0xc0f0ff][k % 3], 1); g.fillCircle(t.X(0.12 + k * 0.076), t.Y(0.25 + Math.sin(k) * 0.03), 2.6); }
    // trunks, hatbox
    t.rect(0.03, 0.62, 0.26, 0.3, 0x9a6a3c, 3); t.rect(0.03, 0.7, 0.26, 0.04, 0x6e4524, 0, false);
    t.rect(0.14, 0.72, 0.04, 0.06, 0xf2d16b, 1);
    t.rect(0.62, 0.68, 0.14, 0.24, 0xc06c84, 4); t.ell(0.69, 0.68, 0.07 * room.rect.w, 4, 0xd88aa0);
    t.rect(0.84, 0.74, 0.13, 0.18, 0x8fb8a8, 3);
  },
  bedroom(g, room) {
    roomShell(g, room, "dots");
    const t = roomTools(g, room.rect);
    // canopy
    t.rect(0.02, 0.04, 0.62, 0.06, 0xf7c6d9, 2);
    t.rect(0.1, 0.06, 0.08, 0.78, 0xf7c6d9, 3); t.rect(0.56, 0.06, 0.06, 0.78, 0xf7c6d9, 3);
    // headboard + bed
    t.rect(0.16, 0.3, 0.4, 0.3, 0xffffff, 10);
    t.rect(0.12, 0.6, 0.48, 0.26, 0x8fc1e8, 4);
    t.ell(0.27, 0.6, 12, 6, 0xf7c6d9); t.ell(0.47, 0.6, 12, 6, 0xf7c6d9);
    t.rect(0.12, 0.7, 0.48, 0.16, 0xffffff, 3);
    // vanity + mirror
    t.rect(0.68, 0.6, 0.3, 0.06, 0xe8d4ff, 2); t.rect(0.7, 0.66, 0.04, 0.22, 0xc9a0f2, 0); t.rect(0.92, 0.66, 0.04, 0.22, 0xc9a0f2, 0);
    t.ell(0.77, 0.42, 9, 14, 0xe8d4ff); t.ell(0.77, 0.42, 6, 10, 0xd6f0ff, false);
    t.circ(0.9, 0.56, 3, 0xf2a0b8); // perfume
  },
  studio(g, room) {
    roomShell(g, room, "stripes");
    const t = roomTools(g, room.rect);
    // record shelf
    t.rect(0.4, 0.36, 0.5, 0.05, 0x9a6a3c, 1);
    for (let k = 0; k < 6; k++) t.rect(0.42 + k * 0.07, 0.14, 0.05, 0.22, [0x2a2a2a, 0xe0735a, 0x2a2a2a, 0x7fd0f0, 0x2a2a2a, 0xf2d16b][k], 1);
    // vinyl on the wall
    t.circ(0.14, 0.2, 10, 0x2a2a2a); t.circ(0.14, 0.2, 3, 0xf2a0b8, false);
    // guitar
    t.line(0.28, 0.22, 0.28, 0.5, 0x6e4524, 4);
    t.ell(0.28, 0.66, 14, 18, 0xd98a4a); t.ell(0.28, 0.58, 10, 10, 0xd98a4a, false); t.circ(0.28, 0.63, 4, 0x3a2614, false);
    // mic stand
    t.line(0.47, 0.5, 0.47, 0.88, 0x3a3a3a, 2); t.line(0.42, 0.88, 0.52, 0.88, 0x3a3a3a, 3);
    t.ell(0.47, 0.48, 4, 6, 0x6a6a6a);
    // amp
    t.rect(0.66, 0.66, 0.16, 0.24, 0x5a4a6a, 3); t.circ(0.74, 0.79, 7, 0x2a2a2a, false);
    // rug
    t.ell(0.5, 0.94, 0.3 * room.rect.w, 4, 0xf7c6d9, false);
  },
  living(g, room) {
    roomShell(g, room, "diamonds");
    const t = roomTools(g, room.rect);
    // framed art
    t.rect(0.18, 0.12, 0.28, 0.26, 0xf2d16b, 2); t.rect(0.21, 0.15, 0.22, 0.2, 0xbfe3f5, 0, false);
    t.circ(0.32, 0.27, 5, 0xf28c8c, false);
    // bookshelf
    t.rect(0.74, 0.1, 0.24, 0.78, 0x9a6a3c, 2);
    for (let s = 0; s < 3; s++) {
      t.rect(0.75, 0.32 + s * 0.2, 0.22, 0.02, 0x6e4524, 0, false);
      for (let k = 0; k < 4; k++) t.rect(0.76 + k * 0.05, 0.17 + s * 0.2, 0.04, 0.15, [0xc0506e, 0x4f81bd, 0x9bbb59, 0xf2d16b][(k + s) % 4], 0, false);
    }
    // velvet sofa
    t.rect(0.2, 0.62, 0.52, 0.16, 0xc0506e, 8);
    t.rect(0.16, 0.7, 0.08, 0.18, 0xa83e5c, 4); t.rect(0.68, 0.7, 0.08, 0.18, 0xa83e5c, 4);
    t.rect(0.22, 0.74, 0.48, 0.12, 0xd8688a, 4);
    // plant
    t.rect(0.04, 0.82, 0.12, 0.1, 0xd9825b, 2);
    t.leaves(0.1, 0.74, 7, 9, 0x5f9a3a);
  },
  kitchen(g, room) {
    roomShell(g, room, "checks");
    const t = roomTools(g, room.rect);
    // window with herbs
    t.rect(0.72, 0.08, 0.26, 0.32, 0xbfe3f5, 2); t.line(0.85, 0.08, 0.85, 0.4, 0xffffff, 2);
    t.rect(0.72, 0.36, 0.26, 0.05, 0xf6efe0, 1);
    t.leaves(0.8, 0.28, 6, 6, 0x5f9a3a); t.leaves(0.9, 0.28, 6, 6, 0x6fb84a);
    // retro fridge
    t.rect(0.04, 0.22, 0.24, 0.66, 0xf28c8c, 8);
    t.line(0.04, 0.46, 0.28, 0.46, 0xc96a6a, 2); t.rect(0.23, 0.3, 0.02, 0.1, 0xf6efe0, 1); t.rect(0.23, 0.52, 0.02, 0.14, 0xf6efe0, 1);
    // counter
    t.rect(0.32, 0.62, 0.66, 0.06, 0xf6efe0, 2);
    t.rect(0.34, 0.68, 0.62, 0.2, 0xa8dcc0, 2);
    for (let k = 0; k < 3; k++) t.circ(0.44 + k * 0.2, 0.76, 2, 0x6a8a7a, false);
    // teapot + plant
    t.ell(0.55, 0.55, 11, 8, 0xf7d0e0); t.line(0.62, 0.53, 0.68, 0.48, 0xf7d0e0, 3); t.circ(0.55, 0.47, 2.5, 0xf7d0e0);
    t.rect(0.86, 0.54, 0.08, 0.08, 0xd9825b, 1); t.leaves(0.9, 0.5, 5, 5, 0x5f9a3a);
  },
  sunroom(g, room) {
    const r = room.rect;
    g.fillStyle(room.color, 1); g.fillRect(r.x, r.y, r.w, r.h);
    const t = roomTools(g, r);
    // tall windows
    for (let k = 0; k < 5; k++) { t.rect(0.04 + k * 0.19, 0.06, 0.15, 0.6, 0xd6f0ff, 6); t.line(0.115 + k * 0.19, 0.06, 0.115 + k * 0.19, 0.66, 0xffffff, 2); }
    g.fillStyle(0xe8b89a, 1); g.fillRect(r.x, r.y + r.h * 0.88, r.w, r.h * 0.12);
    // hanging ferns
    for (const fx of [0.14, 0.92]) {
      t.line(fx, 0, fx, 0.2, 0x7a5a3a, 1);
      t.rect(fx - 0.03, 0.2, 0.06, 0.08, 0xd9825b, 2);
      t.leaves(fx, 0.34, 8, 10, 0x4f9a3a);
    }
    // birdbath
    t.rect(0.48, 0.66, 0.04, 0.22, 0xd8d8d0, 1);
    t.ell(0.5, 0.64, 22, 5, 0xbcd9ee); t.ell(0.5, 0.63, 18, 3, 0x9fd3f5, false);
    t.rect(0.45, 0.86, 0.1, 0.04, 0xd8d8d0, 1);
    // cushioned bench
    t.rect(0.64, 0.7, 0.32, 0.08, 0xc9a26b, 2);
    t.rect(0.66, 0.78, 0.02, 0.1, 0x9a6a3c, 0); t.rect(0.92, 0.78, 0.02, 0.1, 0x9a6a3c, 0);
    t.rect(0.66, 0.6, 0.1, 0.12, 0xf2a0b8, 5); t.rect(0.84, 0.6, 0.1, 0.12, 0xbfe3f5, 5);
    // potted plants
    t.rect(0.28, 0.76, 0.06, 0.12, 0xd9825b, 2); t.leaves(0.31, 0.7, 7, 8, 0x6fb84a);
  },
};

function lerpColor(a, b, t) {
  const ca = Phaser.Display.Color.IntegerToColor(a);
  const cb = Phaser.Display.Color.IntegerToColor(b);
  const c = Phaser.Display.Color.Interpolate.ColorWithColor(ca, cb, 100, Math.round(t * 100));
  return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
}

/** The little hiding bird, recoloured to blend with its room. */
function makeBirdTexture(scene, key, body, wing) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, 64, 64);
  const ctx = tex.getContext();
  const css = (c) => `#${c.toString(16).padStart(6, "0")}`;
  ctx.translate(32, 34);
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(40,25,30,0.9)";
  ctx.fillStyle = css(wing);
  ctx.beginPath(); ctx.moveTo(-14, 4); ctx.lineTo(-27, 12); ctx.lineTo(-12, 13); ctx.closePath(); ctx.fill(); ctx.stroke(); // tail
  ctx.fillStyle = css(body);
  ctx.beginPath(); ctx.ellipse(0, 4, 18, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(12, -10, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = css(wing);
  ctx.beginPath(); ctx.ellipse(-3, 5, 11, 7, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#f2a13a";
  ctx.beginPath(); ctx.moveTo(21, -12); ctx.lineTo(29, -8); ctx.lineTo(21, -5); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#1a1a1a"; ctx.beginPath(); ctx.arc(15, -12, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(16, -13, 1, 0, Math.PI * 2); ctx.fill();
  tex.refresh();
}

const BIRD_LOOKS = [[0x4fc3c8, 0x2a8a9a], [0xf2d14b, 0xd9a52a], [0xe86a5a, 0xb8443a], [0x8ac46a, 0x5a9a3a], [0x7f8fe0, 0x4a5ab0]];

export default class HouseTourScene extends Phaser.Scene {
  constructor() {
    super("HouseTourScene");
  }

  init(data) {
    this.quick = data?.quick ?? null;
  }

  create() {
    addPastelBackdrop(this);
    this.state = createGame();
    this.ended = false;
    this.dialog = null;
    this.zoomed = null; // { room, timeLeft }
    this.busy = false;

    // The house lives in a masked container we can zoom
    this.world = this.add.container(HOME_POS.x, HOME_POS.y).setDepth(1);
    const maskG = this.make.graphics({ add: false });
    maskG.fillStyle(0xffffff); maskG.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
    this.world.setMask(maskG.createGeometryMask());
    const house = this.add.graphics();
    drawHouse(house);
    ROOMS.forEach((room) => ROOM_ART[room.id](house, room));
    // room outlines (walls between rooms)
    house.lineStyle(3, OUT, 1);
    for (const room of ROOMS) if (room.id !== "attic") house.strokeRect(room.rect.x, room.rect.y, room.rect.w, room.rect.h);
    this.world.add(house);
    this.bird = this.add.image(0, 0, "__DEFAULT").setVisible(false);
    this.cover = this.add.graphics();
    this.fx = this.add.graphics();
    this.world.add([this.bird, this.cover, this.fx]);
    // room name labels (only at full view)
    this.labels = ROOMS.map((room) => this.add.text(room.rect.x + 4, room.rect.y + 3, room.name, {
      fontFamily: FONT, fontSize: "8px", fontStyle: "bold", color: "#3d2a3a",
      backgroundColor: "rgba(255,255,255,0.6)", padding: { x: 2, y: 1 },
    }));
    this.world.add(this.labels);

    // HUD
    addHomeButton(this, () => this.askHome());
    this.muteButton = this.add.text(GAME_WIDTH - 14, 14, "", {
      fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: COLORS.text,
      backgroundColor: "#3a3226", padding: { x: 10, y: 6 },
    }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true })
      .onTap(() => { setSetting("sfx", !getSettings().sfx); this.updateMute(); });
    this.updateMute();
    this.add.text(GAME_WIDTH / 2, 50, "House Tour", {
      fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);
    const hud = { fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: COLORS.ink };
    this.roundText = this.add.text(16, 88, "", hud).setOrigin(0, 0.5);
    this.scoreText = this.add.text(GAME_WIDTH - 16, 88, "", hud).setOrigin(1, 0.5);
    this.timerText = this.add.text(GAME_WIDTH / 2, 88, "", { ...hud, fontSize: "22px" }).setOrigin(0.5);
    this.timerBar = this.add.graphics();
    this.prompt = this.add.text(GAME_WIDTH / 2, 132, "", {
      fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);

    // bottom buttons: Chirp Hint / Zoom Out Now
    this.hintButton = this.add.text(GAME_WIDTH / 2, 808, "🐦 Chirp Hint", {
      fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b", padding: { x: 16, y: 8 },
    }).setOrigin(0.5).setDepth(10).setInteractive({ useHandCursor: true }).onTap(() => this.hint());
    this.zoomOutButton = this.add.text(GAME_WIDTH / 2, 808, "🔍 Zoom Out Now", {
      fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: COLORS.text, backgroundColor: "#3a3226", padding: { x: 16, y: 8 },
    }).setOrigin(0.5).setDepth(10).setVisible(false).setInteractive({ useHandCursor: true }).onTap(() => this.zoomOut());
    this.zoomBar = this.add.graphics().setDepth(10);

    this.input.on("pointerdown", (p) => this.onTap(p));
    this.setupRound();
  }

  // ---------- rounds ----------

  setupRound() {
    const st = this.state;
    const room = ROOMS[st.hide.room];
    const look = BIRD_LOOKS[(st.round - 1) % BIRD_LOOKS.length];
    makeBirdTexture(this, "ht-bird", lerpColor(look[0], room.color, st.cfg.blend), lerpColor(look[1], room.color, st.cfg.blend * 0.8));
    this.placeBird();
    this.prompt.setText(`Round ${st.round}: a bird is hiding — tap a room to look!`);
    this.hintButton.setAlpha(1);
    this.updateHud();
  }

  /** Put the bird (and whatever it's tucked behind) at its hiding spot. */
  placeBird() {
    const st = this.state;
    const b = birdPosition(st);
    const size = BIRD_BASE * st.cfg.size;
    this.birdSize = size;
    this.bird.setTexture("ht-bird").setDisplaySize(size, size).setPosition(b.x, b.y).setVisible(true).setAlpha(1).setAngle(0);
    this.bird.setFlipX(b.spot.x > 0.5);
    // Cover: part of the bird is behind furniture or leaves
    const c = this.cover;
    c.clear();
    const cov = b.spot.cover;
    const f = st.cfg.cover;
    const half = size / 2;
    if (cov.type === "leaves") {
      const n = 5 + Math.round(f * 6);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + 0.4;
        const d = half * (1.1 - f);
        c.fillStyle(k % 2 ? cov.color : lerpColor(cov.color, 0x000000, 0.15), 1);
        c.fillEllipse(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, size * 0.6, size * 0.34);
      }
    } else {
      const w = size * 1.3;
      let x = b.x - w / 2, y = b.y - w / 2, cw = w, ch = w;
      if (cov.side === "bottom") { y = b.y + half - size * f; ch = size * f + 2; }
      if (cov.side === "top") { ch = size * f + (b.y - half - y); }
      if (cov.side === "left") { cw = size * f + (b.x - half - x); }
      if (cov.side === "right") { x = b.x + half - size * f; cw = size * f + 2; }
      c.fillStyle(cov.color, 1);
      c.fillRoundedRect(x, y, cw, ch, 2);
      c.lineStyle(1, OUT, 0.6);
      c.strokeRoundedRect(x, y, cw, ch, 2);
    }
  }

  // ---------- zooming ----------

  /** The house-coordinate box to zoom into for a tap at house x in a room. */
  zoomBox(roomIndex, hx) {
    const r = ROOMS[roomIndex].rect;
    if (r.w <= MAX_VIEW_W + 50) return { ...r };
    const x = Phaser.Math.Clamp(hx - MAX_VIEW_W / 2, r.x, r.x + r.w - MAX_VIEW_W);
    return { x, y: r.y, w: MAX_VIEW_W, h: r.h };
  }

  zoomIn(roomIndex, hx) {
    const st = this.state;
    const box = this.zoomBox(roomIndex, hx);
    const scale = Math.min((VIEW.w * 0.96) / box.w, (VIEW.h * 0.8) / box.h);
    this.zoomScale = scale;
    const tx = VIEW.x + VIEW.w / 2 - (box.x + box.w / 2) * scale;
    const ty = VIEW.y + VIEW.h / 2 - 20 - (box.y + box.h / 2) * scale;
    const res = zoomInto(st, roomIndex);
    if (res.moved) {
      // the bird flits off to another room
      this.placeBird();
    }
    this.busy = true;
    this.labels.forEach((l) => l.setVisible(false));
    this.tweens.add({
      targets: this.world, x: tx, y: ty, scale, duration: ZOOM_MS, ease: "Cubic.easeInOut",
      onComplete: () => {
        this.busy = false;
        this.zoomed = { room: roomIndex, timeLeft: ZOOM_TIME };
        if (res.rustle) rustle();
      },
    });
    this.hintButton.setVisible(false);
    this.zoomOutButton.setVisible(true);
    this.prompt.setText(res.moved ? "You hear wings flutter somewhere in the house…" : `${ROOMS[roomIndex].name} — tap the bird if you see it!`);
    if (res.moved) chirp(1);
  }

  zoomOut(after) {
    if (!this.zoomed && !after) return;
    this.zoomed = null;
    this.busy = true;
    this.zoomBar.clear();
    this.tweens.add({
      targets: this.world, x: HOME_POS.x, y: HOME_POS.y, scale: 1, duration: ZOOM_MS, ease: "Cubic.easeInOut",
      onComplete: () => {
        this.busy = false;
        this.labels.forEach((l) => l.setVisible(true));
        after?.();
      },
    });
    this.zoomOutButton.setVisible(false);
    this.hintButton.setVisible(true);
    if (!this.ended) this.prompt.setText("Tap a room to take a closer look.");
  }

  // ---------- input ----------

  onTap(p) {
    if (this.ended || this.dialog || this.busy) return;
    if (p.y < VIEW.y || p.y > VIEW.y + VIEW.h) return; // HUD / buttons
    const hx = (p.x - this.world.x) / this.world.scale;
    const hy = (p.y - this.world.y) / this.world.scale;
    const room = roomAt(hx, hy);
    if (!this.zoomed) {
      if (room >= 0) this.zoomIn(room, hx);
      return;
    }
    if (room !== this.zoomed.room) return this.zoomOut();
    const radius = Math.max(this.birdSize * 0.9, 18 / this.world.scale);
    const res = tapAt(this.state, room, hx, hy, radius);
    if (res.caught) return this.caught(res.points);
    // nothing there: a little puff
    tick();
    const puff = this.add.circle(hx, hy, 4, 0xffffff, 0.8);
    this.world.add(puff);
    this.tweens.add({ targets: puff, radius: 10, alpha: 0, duration: 300, onComplete: () => puff.destroy() });
  }

  hint() {
    if (this.ended || this.dialog || this.zoomed || this.busy) return;
    const h = useHint(this.state);
    if (!h) { tick(); return; }
    this.hintButton.setAlpha(0.4);
    chirpAt(h.pan);
    // ripple the room the bird is in
    const r = ROOMS[h.room].rect;
    const ring = this.add.graphics();
    this.world.add(ring);
    let t = 0;
    const timer = this.time.addEvent({
      delay: 30, repeat: 40, callback: () => {
        t += 1;
        ring.clear();
        for (let k = 0; k < 3; k++) {
          const p = ((t + k * 13) % 40) / 40;
          ring.lineStyle(3, 0xffffff, (1 - p) * 0.9);
          ring.strokeRect(r.x - p * 10, r.y - p * 10, r.w + p * 20, r.h + p * 20);
        }
        if (timer.getRepeatCount() === 0) ring.destroy();
      },
    });
    this.prompt.setText("Listen… which side was that chirp from?");
  }

  // ---------- frame loop ----------

  update(_t, delta) {
    if (this.ended || this.dialog) return;
    const dt = delta / 1000;
    if (tickTime(this.state, dt)) return this.timeUp();
    if (this.zoomed) {
      this.zoomed.timeLeft -= dt;
      const p = Math.max(0, this.zoomed.timeLeft / ZOOM_TIME);
      this.zoomBar.clear();
      this.zoomBar.fillStyle(0x000000, 0.2); this.zoomBar.fillRoundedRect(GAME_WIDTH / 2 - 80, 830, 160, 6, 3);
      this.zoomBar.fillStyle(0xf2d16b, 1); this.zoomBar.fillRoundedRect(GAME_WIDTH / 2 - 80, 830, 160 * p, 6, 3);
      if (this.zoomed.timeLeft <= 0) this.zoomOut();
    }
    this.updateHud();
  }

  updateHud() {
    const st = this.state;
    this.roundText.setText(`${this.quick ? "⚡ " : ""}Round ${st.round}/${ROUNDS_TO_WIN}`);
    this.scoreText.setText(`Score ${st.score.toLocaleString()}`);
    this.timerText.setText(`${Math.ceil(st.timeLeft)}s`);
    this.timerText.setColor(st.timeLeft <= 10 ? "#c0392b" : COLORS.ink);
    const g = this.timerBar;
    g.clear();
    const p = st.timeLeft / ROUND_TIME;
    g.fillStyle(0x000000, 0.18); g.fillRoundedRect(16, 106, GAME_WIDTH - 32, 8, 4);
    g.fillStyle(p > 0.5 ? 0x7fd67f : p > 0.22 ? 0xf2c14e : 0xe5484d, 1);
    if (p > 0) g.fillRoundedRect(16, 106, Math.max(8, (GAME_WIDTH - 32) * p), 8, 4);
  }

  updateMute() {
    this.muteButton.setText(getSettings().sfx ? "🔊 Sound" : "🔇 Muted");
  }

  // ---------- results ----------

  caught(points) {
    const st = this.state;
    this.busy = true;
    // the bird hops out of hiding with a happy chirp
    this.cover.clear();
    chirp(3);
    this.time.delayedCall(140, () => chirp(5));
    this.tweens.add({ targets: this.bird, y: this.bird.y - this.birdSize * 1.2, scale: this.bird.scale * 1.6, duration: 260, yoyo: true, ease: "Back.easeOut" });
    this.tweens.add({ targets: this.bird, angle: { from: -12, to: 12 }, duration: 90, yoyo: true, repeat: 3 });
    const pts = this.add.text(GAME_WIDTH / 2, 380, `Found it!  +${points}`, {
      fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color: "#ffffff", stroke: "#3d2a3a", strokeThickness: 6,
    }).setOrigin(0.5).setDepth(20);
    this.tweens.add({ targets: pts, y: 340, alpha: 0, delay: 700, duration: 600, onComplete: () => pts.destroy() });
    this.prompt.setText(`Found in the ${ROOMS[st.hide.room].name} with ${Math.ceil(st.timeLeft)}s to spare!`);
    this.updateHud();
    this.time.delayedCall(1100, () => {
      this.zoomOut(() => {
        if (st.status === "won") return this.win();
        startRound(st, st.round + 1);
        this.setupRound();
      });
    });
  }

  timeUp() {
    if (this.ended) return;
    this.ended = true;
    this.prompt.setText(`Time's up! It was in the ${ROOMS[this.state.hide.room].name}.`);
    this.saveBest();
    const show = () => {
      // show where it was
      this.cover.clear();
      this.tweens.add({ targets: this.bird, scale: this.bird.scale * 2, duration: 300, yoyo: true, repeat: 1 });
      this.time.delayedCall(1300, () => playJumpscare(this, { onRetry: () => this.scene.restart({ quick: this.quick }) }));
    };
    if (this.zoomed) this.zoomOut(show); else show();
  }

  saveBest() {
    if (this.state.score > getSettings().houseTourBest) setSetting("houseTourBest", this.state.score);
  }

  win() {
    this.ended = true;
    this.saveBest();
    feedbackCorrect(this);
    this.time.delayedCall(250, () => trill());
    this.time.delayedCall(700, () => showDialog(this, {
      title: "Tour Complete!",
      message: `You found the bird in all ${ROUNDS_TO_WIN} rounds.\n${this.state.score.toLocaleString()} points`,
      primary: this.quick
        ? { label: "Next game ⚡", onPress: () => startQuickGame(this, this.quick) }
        : { label: "Play Again", onPress: () => this.scene.restart() },
      secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
      depth: 30,
    }));
  }

  askHome() {
    if (this.ended || (this.state.round === 1 && this.state.zooms === 0)) return this.scene.start("HomeScene");
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Your progress in this game will be lost.",
      () => { this.dialog = null; },
      () => this.scene.start("HomeScene"));
  }
}

