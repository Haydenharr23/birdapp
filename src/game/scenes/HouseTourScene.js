// House Tour — find the little bird hiding somewhere in a pastel cutaway
// dollhouse. Tap a room to zoom in on it for 4 seconds; tap the bird to catch it.
// The rules live in logic/HouseTour.js. The house is drawn in code into a
// container ("world"); zooming tweens that container's scale and position, so
// the HUD and pop-ups are never affected.

import Phaser from "phaser";
import { unlockSecret } from "../ui/Secrets.js";
import { fitPiece, pieceKey } from "../ui/Pieces.js";
import { COLORS, GAME_WIDTH } from "../config.js";
import {
  CATS, CAT_ROOMS, HOUSE_W, LIVES, ROOMS, ROUNDS_TO_WIN,
  COFFEE_CHANCE, COFFEE_SPOT, alreadySearched, atCoffee, birdPosition, createGame, isBackDoor, roomAt, startRound, tapAt, tickTime, wrongTap, zoomInto,
} from "../logic/HouseTour.js";
import { FONT, addHomeButton, confirmLeave, showDialog } from "../ui/Common.js";
import { feedbackCorrect, feedbackWrong } from "../ui/Feedback.js";
import { playJumpscare } from "../ui/Jumpscare.js";
import { addPastelBackdrop } from "../ui/Backdrop.js";
import { getSettings, setSetting } from "../ui/Settings.js";
import { levelOf, tierOf } from "../logic/Difficulty.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { chime, chirp, rustle, tick, tock, trill } from "../ui/Sfx.js";
import { earnPoints, getWallet, payoutText } from "../ui/Points.js";
import { fullCollection } from "../ui/PetArt.js";
import { addPlayers } from "../ui/Players.js";
import { takeCoffeeNext, takeGraveNext } from "../ui/DevMode.js";
import { onCastleMap, onMusicMap, mapFor } from "../ui/Maps.js";
import { THEMES } from "../ui/HouseTourThemes.js";
import { buildBirdinationTextures } from "../ui/BirdArt.js";
import { secretLost, secretWon, showSecretPopup } from "../ui/SecretGames.js";
import { triggerSecretGame } from "../ui/SecretHook.js";

// The secret mini-games played in this house (ui/SecretGames.js):
//   "dark" — MiEspresso: the back door, three times in a row. Lights out, night
//            outside. A flashlight lights
//            up only what's under your finger when you zoom in; every room can be
//            looked into once a round, close-ups are short, and 5 rounds win.
//   "cats" — Lori the Lorikeet ("lorikeet"): Lori's house, with a basement and no
//            attic, and her six cats hiding in it, one at a time.
const DARK_ROUNDS = 5;
const DARK_ZOOM = 3; // s per close-up in the dark
const FLASHLIGHT = 1.9; // the flashlight's size (× the spotlight texture's hole)
// The back door: tap it this many times in a row and the house goes dark
const DOOR_LINES = ["Oh, I leave quite a birdpression…", "Five tweets, to be exact…"];

const VIEW = { x: 0, y: 150, w: GAME_WIDTH, h: 630 }; // where the house is shown
const HOME_POS = { x: (GAME_WIDTH - HOUSE_W) / 2, y: 168 }; // the house at full view
const BIRD_BASE = 13; // bird size in house units (before the round's size multiplier)
const MAX_VIEW_W = 175; // wide rooms zoom into the half you tapped
const ZOOM_MS = 480;
// Picking is a press-and-hold (a "hard press"), so quick taps — like tapping
// out of a room — can never cost a heart.
const HOLD_MS = 450;
const HOLD_SLOP = 20; // px the finger may wander while holding (fingers jiggle more than mice)
// The back-door easter egg: the title screen's script font, in the sky blue
// of the "Espresso" single cover.
const EGG_BLUE = "#86b5e6";
const INTO = { down: [0, 1], left: [-1, 0], right: [1, 0] };

const OUT = 0x3d2a3a;
// Feather's gravestone, on the grass outside the house (house units), every GRAVE_EVERY-th game
const GRAVE = { x: 296, y: 562, w: 32, h: 38 };
const GRAVE_EVERY = 5;
const FUNERAL_FONT = '"UnifrakturMaguntia", "Old English Text MT", serif';
const RIP_YELLOW = "#f5d23a";

/** A little grey headstone with a flower at its foot. */
function drawGrave(g) {
  const { x, y, w, h } = GRAVE;
  g.fillStyle(0x6f9a5a, 1).fillEllipse(x + w / 2, y + h, w + 14, 9); // its patch of grass
  g.fillStyle(0xa3a6ad, 1);
  g.fillRect(x, y + w / 2, w, h - w / 2);
  g.slice(x + w / 2, y + w / 2, w / 2, Math.PI, 0, false).fillPath();
  g.lineStyle(2, OUT, 1);
  g.beginPath(); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0, false); g.strokePath();
  g.lineBetween(x, y + w / 2, x, y + h); g.lineBetween(x + w, y + w / 2, x + w, y + h); g.lineBetween(x, y + h, x + w, y + h);
  g.lineStyle(1.5, 0x6d7077, 1); // a little cross
  g.lineBetween(x + w / 2, y + 7, x + w / 2, y + 19); g.lineBetween(x + w / 2 - 5, y + 11, x + w / 2 + 5, y + 11);
  // a flower at its foot
  g.lineStyle(1.5, 0x3f8a3a, 1).lineBetween(x + w + 4, y + h, x + w + 4, y + h - 9);
  g.fillStyle(0xffffff, 1);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.fillCircle(x + w + 4 + Math.cos(a) * 3, y + h - 11 + Math.sin(a) * 3, 2.2); }
  g.fillStyle(0xf5d23a, 1).fillCircle(x + w + 4, y + h - 11, 1.8);
}
const WOOD = 0xb07a48;
const WOOD_DARK = 0x8a5a32;

// ---- the dollhouse, drawn into Graphics in house coordinates ----
// Two layers: "back" (walls and most furniture) and "front" (the furniture the
// bird hides behind). The bird sits between them, so it really is tucked
// behind things instead of under a painted-on patch.

function drawHouse(g, winter = false) {
  // ground + path (Winter: snow)
  g.fillStyle(winter ? 0xf4f8ff : 0x9fd88a, 1); g.fillRoundedRect(-20, 566, HOUSE_W + 40, 40, 14);
  g.fillStyle(winter ? 0xd8e4f0 : 0xf6e7cf, 1); g.fillRect(150, 566, 60, 34);
  // chimney first, so the roof covers its base and it grows out of the roof
  g.fillStyle(0xc9a0f2, 1); g.fillRect(262, 6, 26, 96);
  g.lineStyle(3, OUT, 1); g.strokeRect(262, 6, 26, 96);
  g.lineStyle(1, 0xa47fd0, 0.8);
  for (let y = 16; y < 100; y += 10) g.lineBetween(263, y, 287, y);
  g.fillStyle(0xb48ae0, 1); g.fillRect(257, 0, 36, 9);
  g.lineStyle(3, OUT, 1); g.strokeRect(257, 0, 36, 9);
  g.fillStyle(0xffffff, 0.85); g.fillCircle(272, -9, 6); g.fillCircle(282, -17, 8); g.fillCircle(294, -27, 6);
  // roof
  g.fillStyle(0xf2a7c3, 1);
  g.fillTriangle(180, -22, -8, 158, 368, 158);
  g.lineStyle(1.5, 0xd47fa2, 0.8);
  for (let y = 12; y < 150; y += 13) {
    const half = 188 * ((y + 22) / 180) - 10;
    for (let x = 180 - half + ((y / 13) % 2) * 9; x < 180 + half; x += 18) g.beginPath(), g.arc(x, y, 7, 0, Math.PI), g.strokePath();
  }
  g.lineStyle(3, OUT, 1); g.strokeTriangle(180, -22, -8, 158, 368, 158);
  // house body
  g.fillStyle(0xfff6ee, 1); g.fillRect(10, 150, 340, 420);
  g.lineStyle(3, OUT, 1); g.strokeRect(10, 150, 340, 420);
}

/**
 * 🏰 The Castle map (Once Upon a Seed...): the house is the storybook's castle
 * (ONCEUPONASEED/CastleScenery.js drawCastle, same stone, red roofs and gold
 * flags): stone walls with battlements, the attic is the keep under the very
 * tall tower, and a round tower with a pointed roof stands at each side. The
 * rooms inside are the same.
 */
const CASTLE_STONE = 0xb8b0a0, CASTLE_DARK = 0x8a8274, CASTLE_ROOF = 0xb8384a, CASTLE_FLAG = 0xf2d16b, CASTLE_LIT = 0xffe680;
function drawCastleHouse(g) {
  const bricks = (x, y, w, h) => {
    g.lineStyle(1, CASTLE_DARK, 0.55);
    for (let row = 0, yy = y + 10; yy < y + h; row++, yy += 10) {
      g.lineBetween(x, yy, x + w, yy);
      for (let xx = x + (row % 2) * 9; xx < x + w; xx += 18) g.lineBetween(xx, yy - 10, xx, yy);
    }
  };
  const crenels = (x, y, w, c = CASTLE_STONE) => {
    for (let k = 0; k + 8 <= w; k += 14) { g.fillStyle(c, 1).fillRect(x + k, y - 8, 9, 8); g.lineStyle(2, OUT, 1).strokeRect(x + k, y - 8, 9, 8); }
  };
  const roof = (x, base, w, h) => {
    g.fillStyle(CASTLE_ROOF, 1).fillTriangle(x - 4, base, x + w + 4, base, x + w / 2, base - h);
    g.lineStyle(3, OUT, 1).strokeTriangle(x - 4, base, x + w + 4, base, x + w / 2, base - h);
  };
  const flag = (x, top) => {
    g.lineStyle(2, 0x3a2a1a, 1).lineBetween(x, top, x, top + 20);
    g.fillStyle(CASTLE_FLAG, 1).fillTriangle(x, top, x + 16, top + 5, x, top + 10);
  };
  const slit = (x, y) => { g.fillStyle(CASTLE_LIT, 1).fillRoundedRect(x - 3, y, 6, 14, 3); g.lineStyle(1.5, OUT, 1).strokeRoundedRect(x - 3, y, 6, 14, 3); };
  // the lawn and a stone path up to the castle
  g.fillStyle(0x9fd88a, 1); g.fillRoundedRect(-20, 566, HOUSE_W + 40, 40, 14);
  g.fillStyle(0xd8d0c0, 1); g.fillRect(150, 566, 60, 34);
  g.lineStyle(1, CASTLE_DARK, 0.6); for (let y = 574; y < 600; y += 9) g.lineBetween(150, y, 210, y);
  // the very tall tower, behind the keep (where the princess is kept)
  g.fillStyle(CASTLE_DARK, 1).fillRect(156, 14, 48, 40); g.lineStyle(3, OUT, 1).strokeRect(156, 14, 48, 40);
  g.fillStyle(CASTLE_LIT, 1).fillRect(173, 24, 14, 18); g.lineStyle(2, OUT, 1).strokeRect(173, 24, 14, 18);
  roof(156, 14, 48, 34);
  // the keep (the attic sits inside it), with battlements
  g.fillStyle(CASTLE_STONE, 1).fillRect(56, 50, 248, 104); bricks(56, 50, 248, 104); g.lineStyle(3, OUT, 1).strokeRect(56, 50, 248, 104);
  crenels(56, 50, 248);
  // the side towers, standing a little proud of the walls, each with a pointed roof and a flag
  for (const x of [-16, 344]) {
    g.fillStyle(CASTLE_DARK, 1).fillRect(x, 108, 32, 462); bricks(x, 108, 32, 462); g.lineStyle(3, OUT, 1).strokeRect(x, 108, 32, 462);
    for (const y of [150, 290, 430]) slit(x + 16, y);
    roof(x, 108, 32, 44);
    flag(x + 16, 46);
  }
  // the castle wall around the rooms, with battlements all along the top
  g.fillStyle(CASTLE_STONE, 1).fillRect(10, 150, 340, 420); bricks(10, 150, 340, 420);
  g.lineStyle(3, OUT, 1).strokeRect(10, 150, 340, 420);
  crenels(14, 150, 40); crenels(306, 150, 40);
}

/** Winter (a supporter map, ui/Maps.js): snow on the roof and chimney, and icicles. Drawn over the house (the snowman: drawSnowman). */
function drawWinter(g) {
  // snow along both roof edges and on the chimney
  g.fillStyle(0xffffff, 1);
  g.beginPath(); g.moveTo(180, -22); g.lineTo(-8, 158); g.lineTo(6, 160);
  for (let k = 1; k <= 8; k++) g.lineTo(-8 + k * 23.5, 158 - k * 22.5 + 9 + (k % 2) * 5);
  g.lineTo(180, -8); g.closePath(); g.fillPath();
  g.beginPath(); g.moveTo(180, -22); g.lineTo(368, 158); g.lineTo(354, 160);
  for (let k = 1; k <= 8; k++) g.lineTo(368 - k * 23.5, 158 - k * 22.5 + 9 + (k % 2) * 5);
  g.lineTo(180, -8); g.closePath(); g.fillPath();
  g.fillRoundedRect(254, -6, 42, 10, 5);
  // icicles under the eaves
  g.fillStyle(0xd8eefc, 1);
  for (let x = 4; x < 356; x += 14) g.fillTriangle(x, 158, x + 8, 158, x + 4, 166 + ((x * 7) % 9));
}

/** Winter's snowman, standing on the lawn in front of the house (its own layer, over the walls). */
function drawSnowman(g) {
  const sx = 256; // (between the path and where Feather's gravestone stands)
  const by = 592, hy = 575; // body and head centres: all of it on the lawn (y 566+), never over a room
  g.fillStyle(0xffffff, 1); g.fillCircle(sx, by, 12); g.fillCircle(sx, hy, 8);
  g.lineStyle(1.5, OUT, 0.8); g.strokeCircle(sx, by, 12); g.strokeCircle(sx, hy, 8);
  g.fillStyle(0x1d1a14, 1); g.fillCircle(sx - 2.5, hy - 2, 1.2); g.fillCircle(sx + 2.5, hy - 2, 1.2);
  g.fillCircle(sx, by - 4, 1.1); g.fillCircle(sx, by + 1, 1.1); // buttons
  g.fillStyle(0xf08a24, 1); g.fillTriangle(sx, hy, sx, hy + 3, sx + 6, hy + 1.5);
  g.fillStyle(0xe5484d, 1); g.fillRect(sx - 8, hy + 5, 16, 3.5);
}

/** Drawing helpers in room fractions. Outlined shapes count as "objects"
 *  (tapping one that isn't hiding the bird costs a life). */
function roomTools(g, r, objs) {
  const X = (f) => r.x + f * r.w;
  const Y = (f) => r.y + f * r.h;
  const W = (f) => f * r.w;
  const H = (f) => f * r.h;
  const obj = (x, y, w, h) => objs?.push({ x, y, w, h });
  return {
    X, Y,
    rect(fx, fy, fw, fh, color, rad = 0, line = true) {
      g.fillStyle(color, 1);
      if (rad) g.fillRoundedRect(X(fx), Y(fy), W(fw), H(fh), rad); else g.fillRect(X(fx), Y(fy), W(fw), H(fh));
      if (line) {
        g.lineStyle(1.5, OUT, 0.7);
        if (rad) g.strokeRoundedRect(X(fx), Y(fy), W(fw), H(fh), rad); else g.strokeRect(X(fx), Y(fy), W(fw), H(fh));
        obj(X(fx), Y(fy), W(fw), H(fh));
      }
    },
    circ(fx, fy, rad, color, line = true) {
      g.fillStyle(color, 1); g.fillCircle(X(fx), Y(fy), rad);
      if (line) { g.lineStyle(1.5, OUT, 0.7); g.strokeCircle(X(fx), Y(fy), rad); obj(X(fx) - rad, Y(fy) - rad, rad * 2, rad * 2); }
    },
    ell(fx, fy, rw, rh, color, line = true) {
      g.fillStyle(color, 1); g.fillEllipse(X(fx), Y(fy), rw * 2, rh * 2);
      if (line) { g.lineStyle(1.5, OUT, 0.7); g.strokeEllipse(X(fx), Y(fy), rw * 2, rh * 2); obj(X(fx) - rw, Y(fy) - rh, rw * 2, rh * 2); }
    },
    line(fx1, fy1, fx2, fy2, color, w = 2) { g.lineStyle(w, color, 1); g.lineBetween(X(fx1), Y(fy1), X(fx2), Y(fy2)); },
    /** A leafy clump: a solid middle with leaves around it. */
    leaves(fx, fy, n, spread, color) {
      const dark = Phaser.Display.Color.IntegerToColor(color).darken(12).color;
      g.fillStyle(dark, 1); g.fillEllipse(X(fx), Y(fy), spread * 1.5, spread * 1.1);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        g.fillStyle(k % 2 ? color : dark, 1);
        g.fillEllipse(X(fx) + Math.cos(a) * spread, Y(fy) + Math.sin(a) * spread * 0.7, spread * 1.1, spread * 0.6);
      }
      obj(X(fx) - spread * 1.5, Y(fy) - spread, spread * 3, spread * 2);
    },
  };
}

/** Wall, wallpaper pattern and floor shared by every room. */
function roomShell(g, room, pattern) {
  const r = room.rect;
  const c = Phaser.Display.Color.IntegerToColor(room.color);
  g.fillStyle(room.color, 1); g.fillRect(r.x, r.y, r.w, r.h);
  g.fillStyle(c.clone().lighten(8).color, 1);
  if (pattern === "stripes") for (let x = r.x + 6; x < r.x + r.w; x += 16) g.fillRect(x, r.y, 6, r.h * 0.88);
  if (pattern === "dots") for (let x = r.x + 8; x < r.x + r.w; x += 16) for (let y = r.y + 8; y < r.y + r.h * 0.86; y += 16) g.fillCircle(x + ((y / 16) % 2) * 8, y, 2);
  if (pattern === "diamonds") for (let x = r.x + 8; x < r.x + r.w; x += 18) for (let y = r.y + 10; y < r.y + r.h * 0.84; y += 18) g.fillTriangle(x, y - 4, x + 4, y, x - 4, y), g.fillTriangle(x, y + 4, x + 4, y, x - 4, y);
  if (pattern === "checks") {
    for (let x = r.x; x < r.x + r.w; x += 12) for (let y = r.y; y < r.y + r.h * 0.88; y += 12) if (((x - r.x) / 12 + (y - r.y) / 12) % 2 < 1) g.fillRect(x, y, 12, 12);
  }
  g.fillStyle(c.clone().darken(18).color, 1); g.fillRect(r.x, r.y + r.h * 0.88, r.w, r.h * 0.12); // floor
  g.lineStyle(1, c.clone().darken(26).color, 0.6);
  for (let x = r.x + 20; x < r.x + r.w; x += 26) g.lineBetween(x, r.y + r.h * 0.88, x, r.y + r.h);
}

const ROOM_ART = {
  attic(g, f, room, objs) {
    const t = roomTools(g, { x: 0, y: 0, w: 1, h: 1 }, objs); // absolute coordinates
    const ft = roomTools(f, { x: 0, y: 0, w: 1, h: 1 }, objs);
    // the attic follows the roof line
    g.fillStyle(room.color, 1); g.fillTriangle(180, 22, 24, 150, 336, 150);
    g.lineStyle(1, 0xe8cc6a, 0.7);
    for (let x = 48; x < 336; x += 16) {
      const top = 22 + (Math.abs(x - 180) / 156) * 128;
      g.lineBetween(x, top + 3, x, 140);
    }
    // floorboards
    g.fillStyle(0xd9a865, 1); g.fillPoints([{ x: 36, y: 140 }, { x: 324, y: 140 }, { x: 336, y: 150 }, { x: 24, y: 150 }], true);
    g.lineStyle(1, 0xb8864a, 0.8);
    for (let x = 60; x < 320; x += 30) g.lineBetween(x, 140, x - 2, 150);
    // round window with a little sky
    t.circ(180, 84, 17, 0xf6efe0); t.circ(180, 84, 13, 0xbfe3f5, false);
    g.fillStyle(0xffffff, 0.9); g.fillEllipse(175, 88, 10, 4);
    t.line(180, 71, 180, 97, 0xf6efe0, 2); t.line(167, 84, 193, 84, 0xf6efe0, 2);
    // fairy lights along both rafters
    for (const side of [-1, 1]) {
      g.lineStyle(1, 0x7a6a52, 1); g.beginPath();
      for (let k = 0; k <= 8; k++) {
        const p = 0.15 + k * 0.09;
        const x = 180 + side * 156 * p, y = 22 + 128 * p + 9 + Math.sin(k * 1.7) * 1.5;
        if (k) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.strokePath();
      for (let k = 0; k <= 8; k++) {
        const p = 0.15 + k * 0.09;
        g.fillStyle([0xfff3a0, 0xffc0d8, 0xc0f0ff][k % 3], 1);
        g.fillCircle(180 + side * 156 * p, 22 + 128 * p + 11 + Math.sin(k * 1.7) * 1.5, 2.4);
      }
    }
    // rug, leaning picture frames, a little lamp
    t.ell(180, 145, 46, 3.5, 0xe07a7a, false);
    t.rect(140, 114, 18, 26, 0xf2d16b, 2); t.rect(143, 117, 12, 20, 0xc4ecd6, 0, false);
    t.rect(152, 120, 16, 20, 0xc9a0f2, 2); t.rect(155, 123, 10, 14, 0xfff6ee, 0, false);
    t.rect(205, 132, 10, 8, 0x9a6a3c, 1); t.line(210, 132, 210, 118, 0x6e4524, 1.5);
    t.ell(210, 116, 7, 5, 0xf7c6d9);
    // ---- in front of the bird ----
    // posts, then the rafters over their tops
    ft.rect(116, 68, 8, 72, WOOD, 0); ft.rect(236, 68, 8, 72, WOOD, 0);
    f.lineStyle(7, WOOD_DARK, 1); f.lineBetween(180, 22, 24, 150); f.lineBetween(180, 22, 336, 150);
    // window box with flowers
    ft.rect(160, 99, 40, 9, 0xc06c84, 2);
    for (let k = 0; k < 6; k++) { f.fillStyle([0xfff3a0, 0xffffff, 0xffc0d8][k % 3], 1); f.fillCircle(164 + k * 6.4, 99, 2.4); }
    // old trunk
    ft.rect(84, 116, 50, 24, 0x9a6a3c, 3); ft.rect(84, 122, 50, 4, 0x6e4524, 0, false);
    ft.rect(106, 124, 6, 7, 0xf2d16b, 1);
    // hatbox
    ft.rect(252, 122, 24, 18, 0xc06c84, 4); ft.line(264, 122, 264, 140, 0xf7c6d9, 2); ft.ell(264, 122, 13, 3.5, 0xd88aa0);
  },
  bedroom(g, f, room, objs) {
    roomShell(g, room, "dots");
    const t = roomTools(g, room.rect, objs);
    const ft = roomTools(f, room.rect, objs);
    // canopy top + far curtain
    t.rect(0.02, 0.04, 0.62, 0.06, 0xf7c6d9, 2);
    t.rect(0.56, 0.06, 0.06, 0.78, 0xf7c6d9, 3);
    t.circ(0.9, 0.56, 3, 0xf2a0b8); // perfume
    // in front: headboard, bed, near curtain, vanity, mirror
    ft.rect(0.16, 0.3, 0.4, 0.3, 0xffffff, 10);
    ft.rect(0.12, 0.6, 0.48, 0.26, 0x8fc1e8, 4);
    ft.ell(0.27, 0.6, 12, 6, 0xf7c6d9); ft.ell(0.47, 0.6, 12, 6, 0xf7c6d9);
    ft.rect(0.12, 0.7, 0.48, 0.16, 0xffffff, 3);
    ft.rect(0.1, 0.06, 0.08, 0.78, 0xf7c6d9, 3);
    ft.rect(0.68, 0.6, 0.3, 0.06, 0xe8d4ff, 2); ft.rect(0.7, 0.66, 0.04, 0.22, 0xc9a0f2, 0); ft.rect(0.92, 0.66, 0.04, 0.22, 0xc9a0f2, 0);
    ft.circ(0.9, 0.56, 3, 0xf2a0b8);
    ft.ell(0.77, 0.42, 9, 14, 0xe8d4ff); ft.ell(0.77, 0.42, 6, 10, 0xd6f0ff, false);
  },
  studio(g, f, room, objs) {
    roomShell(g, room, "stripes");
    const t = roomTools(g, room.rect, objs);
    const ft = roomTools(f, room.rect, objs);
    t.rect(0.4, 0.36, 0.5, 0.05, 0x9a6a3c, 1); // record shelf
    t.circ(0.14, 0.2, 10, 0x2a2a2a); t.circ(0.14, 0.2, 3, 0xf2a0b8, false); // vinyl on the wall
    t.line(0.28, 0.22, 0.28, 0.5, 0x6e4524, 4); // guitar neck
    t.line(0.92, 0.5, 0.92, 0.88, 0x3a3a3a, 2); t.line(0.87, 0.88, 0.97, 0.88, 0x3a3a3a, 3); t.ell(0.92, 0.48, 4, 6, 0x6a6a6a); // mic
    t.ell(0.5, 0.94, 0.3 * room.rect.w, 4, 0xf7c6d9, false); // rug
    // in front: records, guitar, drum, amp
    for (let k = 0; k < 6; k++) ft.rect(0.42 + k * 0.07, 0.14, 0.05, 0.22, [0x2a2a2a, 0xe0735a, 0x2a2a2a, 0x7fd0f0, 0x2a2a2a, 0xf2d16b][k], 1);
    ft.ell(0.28, 0.66, 14, 18, 0xd98a4a); ft.ell(0.28, 0.58, 10, 10, 0xd98a4a, false); ft.circ(0.28, 0.63, 4, 0x3a2614, false);
    ft.line(0.46, 0.8, 0.44, 0.88, 0x6a6a6a, 2); ft.line(0.58, 0.8, 0.6, 0.88, 0x6a6a6a, 2);
    ft.circ(0.52, 0.76, 13, 0xf6efe0); ft.circ(0.52, 0.76, 9, 0xe0735a, false);
    ft.rect(0.66, 0.66, 0.16, 0.24, 0x5a4a6a, 3); ft.circ(0.74, 0.79, 7, 0x2a2a2a, false);
  },
  living(g, f, room, objs) {
    roomShell(g, room, "diamonds");
    const t = roomTools(g, room.rect, objs);
    const ft = roomTools(f, room.rect, objs);
    // staircase climbing to the floor above
    const steps = 6, sx = 0.52, sw = (0.98 - sx) / steps, sh = 0.78 / steps;
    const pts = [{ x: t.X(sx), y: t.Y(0.88) }];
    for (let i = 0; i < steps; i++) {
      pts.push({ x: t.X(sx + i * sw), y: t.Y(0.88 - (i + 1) * sh) });
      pts.push({ x: t.X(sx + (i + 1) * sw), y: t.Y(0.88 - (i + 1) * sh) });
    }
    pts.push({ x: t.X(0.98), y: t.Y(0.88) });
    g.fillStyle(0xd9a865, 1); g.fillPoints(pts, true);
    g.lineStyle(1.5, OUT, 0.7); g.strokePoints(pts, true);
    for (let i = 0; i < steps; i++) { g.fillStyle(0xf0c890, 1); g.fillRect(t.X(sx + i * sw), t.Y(0.88 - (i + 1) * sh), room.rect.w * sw, 2.5); }
    objs.push({ x: t.X(sx), y: t.Y(0.1), w: room.rect.w * (0.98 - sx), h: room.rect.h * 0.78 });
    // in front: banister, frame, sofa, plant
    for (let i = 0; i < steps; i++) ft.line(sx + (i + 0.5) * sw, 0.88 - (i + 1) * sh, sx + (i + 0.5) * sw, Math.max(0.03, 0.88 - (i + 1) * sh - 0.2), WOOD_DARK, 1.5);
    ft.line(sx + 0.02, 0.52, 0.97, 0.02, WOOD_DARK, 3);
    ft.rect(0.5, 0.5, 0.04, 0.38, WOOD, 1); ft.circ(0.52, 0.49, 3.5, WOOD_DARK);
    ft.rect(0.08, 0.12, 0.26, 0.24, 0xf2d16b, 2); ft.rect(0.11, 0.15, 0.2, 0.18, 0xbfe3f5, 0, false); ft.circ(0.21, 0.24, 5, 0xf28c8c, false);
    ft.rect(0.14, 0.62, 0.3, 0.16, 0xc0506e, 8);
    ft.rect(0.1, 0.7, 0.06, 0.18, 0xa83e5c, 4); ft.rect(0.42, 0.7, 0.06, 0.18, 0xa83e5c, 4);
    ft.rect(0.16, 0.74, 0.26, 0.12, 0xd8688a, 4);
    ft.rect(0.02, 0.8, 0.07, 0.1, 0xd9825b, 2); ft.leaves(0.055, 0.72, 7, 8, 0x5f9a3a);
  },
  kitchen(g, f, room, objs) {
    roomShell(g, room, "checks");
    const t = roomTools(g, room.rect, objs);
    const ft = roomTools(f, room.rect, objs);
    t.rect(0.72, 0.06, 0.26, 0.26, 0xbfe3f5, 2); t.line(0.85, 0.06, 0.85, 0.32, 0xffffff, 2); // window
    t.rect(0.32, 0.62, 0.66, 0.06, 0xfdf8ec, 2); // counter
    t.rect(0.34, 0.68, 0.62, 0.2, 0x8fc8a2, 2); // sage cabinets (not periwinkle: Espresso has to stand out from them)
    for (let k = 0; k < 3; k++) t.circ(0.44 + k * 0.2, 0.76, 2, 0x3f7a55, false);
    // in front: herb box, fridge, cookie jar, teapot
    ft.rect(0.74, 0.3, 0.22, 0.07, 0xd9825b, 2);
    // (two clumps with a gap in the middle, where Espresso peeks out: one big clump hid her completely)
    ft.leaves(0.775, 0.28, 6, 5, 0x5f9a3a); ft.leaves(0.925, 0.28, 6, 5, 0x6fb84a);
    ft.rect(0.04, 0.22, 0.24, 0.66, 0xf28c8c, 8);
    ft.line(0.04, 0.46, 0.28, 0.46, 0xc96a6a, 2); ft.rect(0.23, 0.3, 0.02, 0.1, 0xf6efe0, 1); ft.rect(0.23, 0.52, 0.02, 0.14, 0xf6efe0, 1);
    ft.rect(0.33, 0.5, 0.08, 0.12, 0xfff3c8, 3); ft.rect(0.32, 0.48, 0.1, 0.03, 0xf7d0e0, 1);
    ft.ell(0.55, 0.55, 11, 8, 0xf7d0e0); ft.line(0.62, 0.53, 0.68, 0.48, 0xf7d0e0, 3); ft.circ(0.55, 0.47, 2.5, 0xf7d0e0);
    // the periwinkle coffee machine on the counter (Espresso Bean's very rare hiding spot)
    ft.rect(0.7, 0.42, 0.14, 0.2, 0x8c9cf0, 4); // body
    ft.rect(0.7, 0.4, 0.14, 0.05, 0x6a78d0, 3); // top
    ft.rect(0.73, 0.49, 0.08, 0.03, 0x4a54a0, 1); // spout
    ft.rect(0.745, 0.54, 0.05, 0.07, 0xffffff, 2); // cup
    ft.circ(0.815, 0.465, 1.8, 0xf2f2ff, false);
  },
  sunroom(g, f, room, objs) {
    const r = room.rect;
    g.fillStyle(room.color, 1); g.fillRect(r.x, r.y, r.w, r.h);
    const t = roomTools(g, r, objs);
    const ft = roomTools(f, r, objs);
    for (let k = 0; k < 4; k++) { t.rect(0.04 + k * 0.165, 0.06, 0.13, 0.6, 0xd6f0ff, 6); t.line(0.105 + k * 0.165, 0.06, 0.105 + k * 0.165, 0.66, 0xffffff, 2); }
    g.fillStyle(0xe8b89a, 1); g.fillRect(r.x, r.y + r.h * 0.88, r.w, r.h * 0.12);
    // the back door (not an "object": tapping it is its own little secret)
    roomTools(g, r).rect(0.71, 0.16, 0.14, 0.72, 0x9a6a3c, 2);
    roomTools(g, r).rect(0.72, 0.18, 0.12, 0.7, 0x8fd3c7, 2);
    t.circ(0.78, 0.31, 7, 0xd6f0ff, false); g.lineStyle(1.5, OUT, 0.7); g.strokeCircle(t.X(0.78), t.Y(0.31), 7);
    g.lineStyle(1, 0x5fa89c, 1); g.strokeRect(t.X(0.735), t.Y(0.45), r.w * 0.09, r.h * 0.16); g.strokeRect(t.X(0.735), t.Y(0.66), r.w * 0.09, r.h * 0.16);
    g.fillStyle(0xf2d16b, 1); g.fillCircle(t.X(0.825), t.Y(0.56), 2.5);
    g.fillStyle(0xc06c84, 1); g.fillRoundedRect(t.X(0.725), t.Y(0.9), r.w * 0.11, 4, 2);
    // birdbath pedestal, bench frame, potted plant
    t.rect(0.48, 0.66, 0.04, 0.22, 0xd8d8d0, 1); t.rect(0.45, 0.86, 0.1, 0.04, 0xd8d8d0, 1);
    t.rect(0.22, 0.7, 0.24, 0.08, 0xc9a26b, 2);
    t.rect(0.23, 0.78, 0.015, 0.1, 0x9a6a3c, 0); t.rect(0.43, 0.78, 0.015, 0.1, 0x9a6a3c, 0);
    t.rect(0.6, 0.76, 0.045, 0.12, 0xd9825b, 2); t.leaves(0.622, 0.7, 7, 8, 0x6fb84a);
    // in front: ferns, birdbath bowl, cushions
    for (const fx of [0.14, 0.92]) {
      ft.line(fx, 0, fx, 0.2, 0x7a5a3a, 1);
      ft.rect(fx - 0.03, 0.2, 0.06, 0.08, 0xd9825b, 2);
      ft.leaves(fx, 0.36, 8, 10, 0x4f9a3a);
    }
    ft.ell(0.5, 0.64, 22, 5, 0xbcd9ee); ft.ell(0.5, 0.63, 18, 3, 0x9fd3f5, false);
    ft.rect(0.24, 0.58, 0.07, 0.12, 0xf2a0b8, 5); ft.rect(0.37, 0.58, 0.07, 0.12, 0xbfe3f5, 5);
  },
};

// Lori's basement rooms (the cat House Tour)
ROOM_ART.cellar = (g, f, room, objs) => {
  roomShell(g, room, "checks");
  const t = roomTools(g, room.rect, objs);
  const ft = roomTools(f, room.rect, objs);
  t.rect(0.36, 0.04, 0.22, 0.1, 0x9fb8c8, 1); t.rect(0.66, 0.04, 0.22, 0.1, 0x9fb8c8, 1); // little high windows
  t.rect(0.5, 0.3, 0.3, 0.04, 0x8a5a32, 1); // shelf
  t.circ(0.74, 0.2, 5, 0xf2d16b); // bare bulb
  // in front: bookcase, futon, laundry basket, boxes on the shelf
  ft.rect(0.1, 0.18, 0.18, 0.7, 0x8a5a32, 2);
  for (let k = 0; k < 4; k++) ft.rect(0.12, 0.22 + k * 0.16, 0.14, 0.1, [0xe84a5a, 0x3a8ae8, 0xf2d16b, 0x4ab85a][k], 0, false);
  ft.rect(0.32, 0.52, 0.34, 0.36, 0x6a7ab8, 6); ft.rect(0.32, 0.7, 0.34, 0.18, 0x5a6aa8, 4);
  ft.rect(0.78, 0.5, 0.18, 0.38, 0xd8c08a, 4); ft.line(0.79, 0.62, 0.95, 0.62, 0xb89a5a, 2); ft.line(0.79, 0.74, 0.95, 0.74, 0xb89a5a, 2);
  ft.rect(0.54, 0.28, 0.16, 0.02, 0x8a5a32, 0, false); ft.rect(0.54, 0.16, 0.08, 0.12, 0xc8965a, 1); ft.rect(0.62, 0.2, 0.08, 0.08, 0xb8864a, 1);
};
ROOM_ART.bathroom = (g, f, room, objs) => {
  roomShell(g, room, "checks");
  const t = roomTools(g, room.rect, objs);
  const ft = roomTools(f, room.rect, objs);
  t.rect(0.4, 0.04, 0.2, 0.1, 0x9fb8c8, 1); // high window
  t.ell(0.85, 0.22, 10, 13, 0xe8f4ff); // mirror
  t.line(0.08, 0.04, 0.3, 0.04, 0x9a9a9a, 2); // shower rail
  // in front: shower curtain, bathtub, toilet, sink cabinet
  ft.rect(0.1, 0.05, 0.14, 0.5, 0xf2a0b8, 2);
  for (let k = 0; k < 3; k++) ft.line(0.13 + k * 0.04, 0.06, 0.13 + k * 0.04, 0.54, 0xe0809a, 1);
  ft.rect(0.08, 0.56, 0.42, 0.3, 0xffffff, 10); ft.rect(0.08, 0.56, 0.42, 0.06, 0xe8f4ff, 4);
  ft.rect(0.58, 0.48, 0.14, 0.12, 0xffffff, 3); ft.ell(0.65, 0.7, 13, 9, 0xffffff); ft.rect(0.61, 0.74, 0.08, 0.14, 0xf0f0f0, 2);
  ft.rect(0.78, 0.5, 0.14, 0.38, 0x8ac8c0, 3); ft.rect(0.76, 0.46, 0.18, 0.05, 0xffffff, 2);
};

/** Lori's house: the same house, sitting up on a basement (the lawn is at the ground floor), no attic. */
function drawCatHouse(g) {
  // earth around the basement and a lawn at ground-floor level
  g.fillStyle(0x8a6a4a, 1); g.fillRect(-20, 436, HOUSE_W + 40, 170);
  g.fillStyle(0x6a4a2a, 0.5); for (let k = 0; k < 30; k++) g.fillCircle((k * 53) % (HOUSE_W + 40) - 20, 450 + ((k * 37) % 140), 2 + (k % 3));
  g.fillStyle(0x9fd88a, 1); g.fillRoundedRect(-20, 430, HOUSE_W + 40, 12, 6);
  // roof and chimney (the attic is only roof now)
  g.fillStyle(0xc9a0f2, 1); g.fillRect(262, 6, 26, 96);
  g.lineStyle(3, OUT, 1); g.strokeRect(262, 6, 26, 96);
  g.fillStyle(0xb48ae0, 1); g.fillRect(257, 0, 36, 9); g.strokeRect(257, 0, 36, 9);
  g.fillStyle(0xf2a7c3, 1); g.fillTriangle(180, -22, -8, 158, 368, 158);
  g.lineStyle(1.5, 0xd47fa2, 0.8);
  for (let y = 12; y < 150; y += 13) {
    const half = 188 * ((y + 22) / 180) - 10;
    for (let x = 180 - half + ((y / 13) % 2) * 9; x < 180 + half; x += 18) g.beginPath(), g.arc(x, y, 7, 0, Math.PI), g.strokePath();
  }
  g.lineStyle(3, OUT, 1); g.strokeTriangle(180, -22, -8, 158, 368, 158);
  g.fillStyle(0xfff6ee, 1); g.fillRect(10, 150, 340, 420);
  g.lineStyle(3, OUT, 1); g.strokeRect(10, 150, 340, 420);
}

/** One of Lori's cats, sitting (64×64): colours, stripes or patches, how round, eye colour. */
const CAT_LOOKS = {
  noodle: { fur: "#f6f2ea", patches: "#1d1a14", eyes: "#7ac85a" }, // white and black
  spooky: { fur: "#1d1a1e", eyes: "#f2d12a" }, // black
  toast: { fur: "#2a2018", mottle: ["#c8742a", "#8a4a1a"], eyes: "#e8a83a", fat: 1.35 }, // tortoiseshell, mostly black, very fat
  francis: { fur: "#2a2018", mottle: ["#c8742a", "#8a4a1a"], eyes: "#e8a83a", fat: 0.78 }, // the same, skinny
  sky: { fur: "#8a6440", stripes: "#2a1e14", eyes: "#9ac84a" }, // brown, black stripes
  callie: { fur: "#8a7a6a", stripes: "#3a3028", grey: true, eyes: "#a8b0b8" }, // older: greying fur, grey eyes
};
export function makeCatTexture(scene, id) {
  const key = `ht-cat-${id}`;
  if (scene.textures.exists(key)) return key;
  const L = CAT_LOOKS[id];
  const tex = scene.textures.createCanvas(key, 64, 64);
  const c = tex.getContext();
  const fat = L.fat ?? 1;
  c.lineWidth = 2.5; c.strokeStyle = "rgba(20,14,10,.95)"; c.lineJoin = "round";
  // tail
  c.beginPath(); c.moveTo(32 + 12 * fat, 54); c.quadraticCurveTo(58, 56, 54, 34); c.lineWidth = 7; c.strokeStyle = "rgba(20,14,10,.95)"; c.stroke(); c.lineWidth = 4; c.strokeStyle = L.fur; c.stroke();
  c.lineWidth = 2.5; c.strokeStyle = "rgba(20,14,10,.95)";
  // body
  c.fillStyle = L.fur; c.beginPath(); c.ellipse(32, 46, 13 * fat, 14, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  // head and ears
  c.beginPath(); c.moveTo(19, 22); c.lineTo(21, 8); c.lineTo(28, 16); c.lineTo(36, 16); c.lineTo(43, 8); c.lineTo(45, 22); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(32, 24, 13, 11, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.save(); c.beginPath(); c.ellipse(32, 46, 13 * fat - 1, 13, 0, 0, Math.PI * 2); c.ellipse(32, 24, 12, 10, 0, 0, Math.PI * 2); c.clip();
  if (L.patches) { c.fillStyle = L.patches; c.beginPath(); c.ellipse(24, 20, 7, 6, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(38, 46, 8 * fat, 7, 0.4, 0, Math.PI * 2); c.fill(); }
  if (L.mottle) for (let k = 0; k < 9; k++) { c.fillStyle = L.mottle[k % 2]; c.beginPath(); c.ellipse(20 + ((k * 13) % 26), 18 + ((k * 17) % 38), 3.5, 2.5, k, 0, Math.PI * 2); c.fill(); }
  if (L.stripes) { c.strokeStyle = L.stripes; c.lineWidth = 2; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(18, 34 + k * 4); c.quadraticCurveTo(32, 30 + k * 4, 46, 34 + k * 4); c.stroke(); } c.beginPath(); c.moveTo(28, 14); c.lineTo(30, 20); c.moveTo(36, 14); c.lineTo(34, 20); c.stroke(); }
  if (L.grey) { c.fillStyle = "rgba(200,200,205,.45)"; c.beginPath(); c.ellipse(32, 28, 9, 6, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(32, 48, 8, 9, 0, 0, Math.PI * 2); c.fill(); }
  c.restore();
  // eyes, nose
  for (const x of [27, 37]) { c.fillStyle = L.eyes; c.beginPath(); c.ellipse(x, 23, 3, 3.4, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = "#111"; c.fillRect(x - 0.7, 20.5, 1.4, 5); }
  c.fillStyle = "#e88a9a"; c.beginPath(); c.moveTo(30.5, 28); c.lineTo(33.5, 28); c.lineTo(32, 29.8); c.closePath(); c.fill();
  tex.refresh();
  return key;
}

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
    this.secret = data?.secret ?? null; // "dark" (MiEspresso) or "cats" (Lori the Lorikeet)
    this.secretGame = this.secret ? data?.secretGame ?? (this.secret === "dark" ? "espresso" : "lorikeet") : null;
  }

  create() {
    addPlayers(this, "housetour", { heather: [56, 846, 110, { depth: 12 }] }); // Heather playing along (no watcher: Espresso is the one hiding in the house)
    if (this.secret === "dark") this.cameras.main.setBackgroundColor(0x0a0c1a); else addPastelBackdrop(this);
    this.map = this.secret ? "classic" : mapFor("housetour");
    this.loriHouse = this.secret === "cats" || this.map === "lori";
    // Lori's six cats hide (not Espresso): in her secret game, and on the Lori's House map (at your level)
    this.cats = this.loriHouse;
    this.rooms = this.loriHouse ? CAT_ROOMS : ROOMS;
    this.level = this.secret === "dark" ? "hard" : this.secret ? "normal" : levelOf(getSettings().houseTourLevel);
    if (this.cats) {
      // Lori's six cats, one a round, in a random order; Noodle, Spooky and Toast only hide downstairs
      this.catOrder = Phaser.Utils.Array.Shuffle([...CATS]);
      const down = this.rooms.map((r, i) => (r.basement ? i : -1)).filter((i) => i >= 0);
      const up = this.rooms.map((r, i) => (r.basement ? -1 : i)).filter((i) => i >= 0);
      this.state = createGame({ level: this.level, rooms: this.rooms, roundsToWin: CATS.length, allowed: (round) => (this.catOrder[round - 1]?.basement ? down : up) });
    } else if (this.secret === "dark") {
      this.state = createGame({ level: this.level, roundsToWin: DARK_ROUNDS, zoomTime: DARK_ZOOM, oneZoomPerRoom: true });
    } else this.state = createGame({ level: this.level, rooms: this.rooms, coffeeChance: COFFEE_CHANCE });
    // 🎵/🏰 the DLC maps: the same rooms (the game still plays on ROOMS), with their own names, colours and furniture
    this.theme = !this.secret && !this.loriHouse ? (onMusicMap("housetour") ? THEMES.music : onCastleMap("housetour") ? THEMES.castle : null) : null;
    if (this.theme) this.rooms = this.rooms.map((room) => ({ ...room, ...this.theme.rooms[room.id] }));
    this.doorTaps = 0; // the back door, tapped in a row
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
    const front = this.add.graphics();
    this.objects = []; // furniture boxes, for "that's not the bird" taps
    this.castle = !this.secret && !this.loriHouse && onCastleMap("housetour"); // (🏰 the house is the storybook's castle)
    if (this.loriHouse) drawCatHouse(house); else if (this.castle) drawCastleHouse(house); else drawHouse(house, this.map === "winter");
    const helpers = { roomTools, roomShell, OUT };
    this.rooms.forEach((room) => (this.theme?.art[room.id] ?? ROOM_ART[room.id])(house, front, room, this.objects, helpers));
    if (this.map === "winter") drawWinter(house); // (on the house layer: behind the bird and furniture)
    // room outlines (walls between rooms), over everything
    front.lineStyle(3, OUT, 1);
    for (const room of this.rooms) if (room.id !== "attic") front.strokeRect(room.rect.x, room.rect.y, room.rect.w, room.rect.h);
    this.bird = this.add.image(0, 0, "__DEFAULT").setVisible(false);
    this.fx = this.add.graphics();
    this.world.add([house, this.bird, front, this.fx]);
    if (this.map === "winter") { const snowman = this.add.graphics(); drawSnowman(snowman); this.world.add(snowman); } // (in front of the house)
    if (this.map === "winter") {
      // snow falling past the screen
      this.snow = Array.from({ length: 40 }, () => this.add.circle(Math.random() * GAME_WIDTH, VIEW.y + Math.random() * VIEW.h, 1.5 + Math.random() * 2, 0xffffff, 0.85).setDepth(2));
      this.snow.forEach((f) => { f.speed = 20 + Math.random() * 30; f.sway = Math.random() * 6; });
    } else this.snow = null;
    // Every 5th game (or the next one after dev mode's "RIP"), a gravestone stands outside
    const games = (getSettings().houseTourGames || 0) + 1;
    setSetting("houseTourGames", games);
    this.graveShown = !this.secret && !this.loriHouse && (takeGraveNext() || games % GRAVE_EVERY === 0);
    if (this.graveShown) { const grave = this.add.graphics(); drawGrave(grave); this.world.add(grave); }
    // room name labels (only at full view)
    this.labels = this.rooms.map((room) => this.add.text(room.label?.x ?? room.rect.x + 4, room.label?.y ?? room.rect.y + 3, room.name, {
      fontFamily: FONT, fontSize: "8px", fontStyle: "bold", color: "#3d2a3a",
      stroke: "#ffffff", strokeThickness: 3,
    }).setOrigin(room.label ? 0.5 : 0, 0));
    this.world.add(this.labels);

    // HUD
    addHomeButton(this, () => this.askHome());
    this.muteButton = this.add.text(GAME_WIDTH - 14, 14, "", {
      fontFamily: FONT, fontSize: "22px", color: COLORS.text, // big, easy-to-hit 🔊 / 🔇
      backgroundColor: "#3a3226", padding: { x: 0, y: 7 }, fixedWidth: 50, align: "center",
    }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true })
      .onTap(() => { setSetting("sfx", !getSettings().sfx); this.updateMute(); });
    this.updateMute();
    this.add.text(GAME_WIDTH / 2, 50, this.secret === "dark" ? "MiEspresso" : this.cats ? "Lori's Cats" : "House Tour", {
      fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: this.secret === "dark" ? "#c8d4ff" : COLORS.ink,
    }).setOrigin(0.5);
    const hud = { fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: COLORS.ink };
    this.roundText = this.add.text(16, 82, "", hud).setOrigin(0, 0.5);
    this.scoreText = this.add.text(GAME_WIDTH - 16, 82, "", hud).setOrigin(1, 0.5);
    this.timerText = this.add.text(GAME_WIDTH / 2, 82, "", { ...hud, fontSize: "22px" }).setOrigin(0.5);
    this.timerBar = this.add.graphics();
    this.hearts = Array.from({ length: this.state.lives }, (_, i) => this.add.text(GAME_WIDTH / 2 + (i - (this.state.lives - 1) / 2) * 24, 119, "♥", {
      fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: "#e5484d",
    }).setOrigin(0.5));
    this.prompt = this.add.text(GAME_WIDTH / 2, 141, "", {
      fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);
    if (this.secret === "dark") [this.roundText, this.scoreText, this.timerText, this.prompt].forEach((t) => t.setColor("#c8d4ff"));
    if (this.secret === "dark") this.setupDark();

    // bottom button while zoomed in: Zoom Out Now
    this.zoomOutButton = this.add.text(GAME_WIDTH / 2, 808, "🔍 Zoom Out Now", {
      fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: COLORS.text, backgroundColor: "#3a3226", padding: { x: 16, y: 8 },
    }).setOrigin(0.5).setDepth(10).setVisible(false).setInteractive({ useHandCursor: true }).onTap(() => this.zoomOut());
    this.zoomBar = this.add.graphics().setDepth(10);

    this.hold = null; // a press-and-hold pick in progress
    this.holdRing = this.add.graphics().setDepth(40);
    this.input.on("pointerdown", (p) => this.onTap(p));
    this.input.on("pointermove", (p) => {
      if (this.hold && Math.hypot(p.x - this.hold.x, p.y - this.hold.y) > HOLD_SLOP) this.cancelHold();
    });
    this.input.on("pointerupoutside", () => this.cancelHold());
    this.input.on("pointerup", () => {
      if (!this.hold) return;
      this.cancelHold();
      this.prompt.setText(`Press and hold to scoop ${this.hiderName()} up.`);
    });
    this.setupRound();
  }

  /** Who's hiding this round: Espresso, or one of Lori's cats. */
  hiderName() {
    return this.cats ? this.catOrder[this.state.round - 1]?.name ?? "the cat" : "Espresso";
  }

  /** MiEspresso: lights out. The house is dim, and the flashlight shows only what's under your finger up close. */
  setupDark() {
    buildBirdinationTextures(this); // (the "bn-spot" spotlight: the flashlight's beam)
    this.dim = this.add.rectangle(GAME_WIDTH / 2, VIEW.y + VIEW.h / 2, GAME_WIDTH, VIEW.h, 0x05060f, 0.82).setDepth(3);
    this.beam = this.add.image(GAME_WIDTH / 2, 470, "bn-spot").setScale(FLASHLIGHT).setDepth(3).setVisible(false);
    // the beam is a dark sheet with a hole: keep it to the house's view
    const maskG = this.make.graphics({ add: false });
    maskG.fillStyle(0xffffff); maskG.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
    this.beam.setMask(maskG.createGeometryMask());
    this.input.on("pointermove", (p) => { if (this.zoomed) this.beam.setPosition(p.x, p.y); });
    // a few stars outside
    for (let k = 0; k < 30; k++) this.add.circle(Phaser.Math.Between(0, GAME_WIDTH), Phaser.Math.Between(150, 780), 1.2, 0xffffff, 0.6).setDepth(0);
  }

  // ---------- rounds ----------

  setupRound() {
    const st = this.state;
    if (!this.secret && !this.loriHouse && takeCoffeeNext()) st.hide = { ...COFFEE_SPOT }; // dev "bean": behind the coffee machine this round
    const room = this.rooms[st.hide.room];
    const look = BIRD_LOOKS[(st.round - 1) % BIRD_LOOKS.length];
    makeBirdTexture(this, "ht-bird", lerpColor(look[0], room.color, st.cfg.blend), lerpColor(look[1], room.color, st.cfg.blend * 0.8));
    this.placeBird();
    this.prompt.setText(this.cats ? `Round ${st.round}: find ${this.hiderName()}!` : this.secret === "dark" ? `Round ${st.round}: one look per room. Find her.` : `Round ${st.round}: Espresso is hiding — tap a room to look!`);
    this.updateHearts();
    this.updateHud();
  }

  /** Put the bird (and whatever it's tucked behind) at its hiding spot. */
  placeBird() {
    const st = this.state;
    const b = birdPosition(st);
    const size = BIRD_BASE * st.cfg.size;
    this.birdSize = size;
    // Tucked behind the furniture: the spot is the furniture's edge, and the
    // bird slides that way until `cover` of it is out of sight.
    const [dx, dy] = INTO[b.spot.into] ?? [0, 0];
    const shift = size * (st.cfg.cover - 0.5);
    // Espresso hides here (Heather's picture until you unlock an Espresso); Lori's house: this round's cat
    const piece = this.cats ? makeCatTexture(this, this.catOrder[st.round - 1].id) : pieceKey(this, "housetour");
    this.bird.setTexture(piece);
    if (piece === "ht-bird") this.bird.setDisplaySize(size, size); else fitPiece(this.bird, size * (this.cats ? 1.35 : 1), size * (this.cats ? 1.35 : 1));
    this.bird
      .setPosition(b.x + dx * shift, b.y + dy * shift).setVisible(true).setAlpha(1).setAngle(0);
    this.bird.setFlipX(b.spot.into === "right" || (b.spot.into === "down" && b.spot.x > 0.5));
    // back between the walls and the furniture
    this.world.remove(this.bird);
    this.world.addAt(this.bird, 1);
  }

  /** Make the bird pop out in front of everything (when caught or revealed). */
  revealBird() {
    this.world.bringToTop(this.bird);
  }

  // ---------- zooming ----------

  /** The house-coordinate box to zoom into for a tap at house x in a room. */
  zoomBox(roomIndex, hx) {
    const r = this.rooms[roomIndex].rect;
    if (r.w <= MAX_VIEW_W + 50) return { ...r };
    const x = Phaser.Math.Clamp(hx - MAX_VIEW_W / 2, r.x, r.x + r.w - MAX_VIEW_W);
    return { x, y: r.y, w: MAX_VIEW_W, h: r.h };
  }

  zoomIn(roomIndex, hx) {
    const st = this.state;
    if (alreadySearched(st, roomIndex)) { tick(); this.prompt.setText(`You've already searched the ${this.rooms[roomIndex].name} this round.`); return; }
    this.doorTaps = 0; // (the back door has to be tapped in a row)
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
        this.zoomed = { room: roomIndex, timeLeft: this.state.zoomTime };
        if (res.rustle) rustle();
      },
    });
    this.zoomOutButton.setVisible(true);
    this.prompt.setText(res.moved ? "You hear wings flutter somewhere in the house…" : `${this.rooms[roomIndex].name}: press and hold to scoop ${this.hiderName()} up!`);
    if (this.beam) { this.beam.setVisible(true); this.dim.setFillStyle(0x05060f, 0); }
    if (res.moved) chirp(1);
  }

  zoomOut(after) {
    if (!this.zoomed && !after) return;
    this.zoomed = null;
    this.cancelHold();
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
    if (this.beam) { this.beam.setVisible(false); this.dim.setFillStyle(0x05060f, 0.82); }
    if (!this.ended) this.prompt.setText("Tap a room to take a closer look.");
  }

  // ---------- input ----------

  onTap(p) {
    if (this.ended || this.dialog || this.busy) return;
    if (p.y < VIEW.y || p.y > VIEW.y + VIEW.h) return; // HUD / buttons
    const hx = (p.x - this.world.x) / this.world.scale;
    const hy = (p.y - this.world.y) / this.world.scale;
    if (this.graveShown && hx >= GRAVE.x - 6 && hx <= GRAVE.x + GRAVE.w + 10 && hy >= GRAVE.y - 4 && hy <= GRAVE.y + GRAVE.h + 4) return this.grave();
    if (!this.secret && !this.loriHouse && isBackDoor(hx, hy) && (!this.zoomed || this.rooms[this.zoomed.room].id === "sunroom")) return this.backDoor();
    const room = roomAt(hx, hy, this.rooms);
    if (this.beam) this.beam.setPosition(p.x, p.y);
    if (!this.zoomed) {
      if (room >= 0) this.zoomIn(room, hx);
      return;
    }
    if (room !== this.zoomed.room) return this.zoomOut();
    // Inside the room: start a press-and-hold; the pick happens when it fills
    // A fingertip covers a small ring, so touches get a bigger one that shows around it
    this.hold = { x: p.x, y: p.y, hx, hy, room, t: 0, pointer: p, r: p.wasTouch ? 40 : 22 };
  }

  cancelHold() {
    this.hold = null;
    this.holdRing?.clear();
  }

  /** The hold finished: that's a pick. */
  pickAt(room, hx, hy) {
    const radius = Math.max(this.birdSize * 0.9, 18 / this.world.scale);
    const res = tapAt(this.state, room, hx, hy, radius);
    if (res.caught) return this.caught(res.points);
    // tapped a piece of furniture that isn't hiding the bird: angry Heather
    if (this.objects.some((o) => hx >= o.x && hx <= o.x + o.w && hy >= o.y && hy <= o.y + o.h)) return this.wrong();
    // nothing there: a little puff
    tick();
    const puff = this.add.circle(hx, hy, 4, 0xffffff, 0.8);
    this.world.add(puff);
    this.tweens.add({ targets: puff, radius: 10, alpha: 0, duration: 300, onComplete: () => puff.destroy() });
  }

  wrong() {
    const left = wrongTap(this.state);
    feedbackWrong(this);
    this.updateHearts();
    this.prompt.setText(left ? "Not a bird! Feather mind, keep looking." : "Out of hearts!");
    if (!left) this.lose(`Out of hearts! ${this.hiderName()} was in the ${this.rooms[this.state.hide.room].name}.`);
  }

  updateHearts() {
    this.hearts.forEach((h, i) => h.setColor(i < this.state.lives ? "#e5484d" : "#c8bfb4").setAlpha(i < this.state.lives ? 1 : 0.6));
  }

  /**
   * Easter egg: the back door. Tap it once: "Oh i leave quite a birdpression…";
   * twice in a row: "5 Tweets to be exact…"; a third time and the house goes
   * dark: MiEspresso's mini-game (ui/SecretGames.js). Looking into a room in
   * between starts the count over.
   */
  /** Skipped MiEspresso's dark house, or back from it: the tour carries on (the back door's count starts over). */
  carryOnAfterSecret(name) {
    if (name !== "espresso") return; // (only its own hidden task froze anything)
    this.ended = false;
    this.doorTaps = 0;
  }

  backDoor() {
    tock();
    this.doorTaps += 1;
    if (this.doorTaps >= 3) {
      this.ended = true;
      this.cancelHold();
      return triggerSecretGame("espresso", this);
    }
    const line = DOOR_LINES[this.doorTaps - 1];
    const box = this.add.container(0, 0).setDepth(60);
    const dim = this.add.rectangle(GAME_WIDTH / 2, 422, GAME_WIDTH, 844, 0x000000, 0.7).setInteractive();
    box.add(dim);
    box.add(this.add.text(GAME_WIDTH / 2, 400, line, {
      fontFamily: '"Pacifico", cursive', fontSize: "26px", color: EGG_BLUE, align: "center",
      padding: { x: 8, y: 10 }, wordWrap: { width: GAME_WIDTH - 30 },
    }).setOrigin(0.5));
    box.add(this.add.text(GAME_WIDTH / 2, 480, "tap to go back to playing", { fontFamily: FONT, fontSize: "14px", color: "#d8d0c4" }).setOrigin(0.5));
    box.setAlpha(0);
    this.tweens.add({ targets: box, alpha: 1, duration: 200 });
    this.dialog = box;
    const opened = this.time.now;
    dim.on("pointerup", () => {
      if (this.time.now - opened < 300) return; // the tap that opened the door
      box.destroy();
      this.dialog = null;
    });
  }

  /** Easter egg: Feather's gravestone. The first time, it gives the secret Feather. */
  grave() {
    tock();
    const secret = unlockSecret("secret:feather", { banner: false });
    const cx = GAME_WIDTH / 2;
    const box = this.add.container(0, 0).setDepth(60);
    const dim = this.add.rectangle(cx, 422, GAME_WIDTH, 844, 0x000000, 0.86).setInteractive();
    box.add(dim);
    const pic = this.add.image(cx, 250, this.textures.exists("pet-secret:feather") ? "pet-secret:feather" : "secret-placeholder");
    const full = Math.min(180 / pic.width, 180 / pic.height);
    pic.setScale(0);
    box.add(pic);
    this.tweens.add({ targets: pic, scale: full, duration: 700, delay: 200, ease: "Sine.easeOut" });
    if (secret) {
      box.add(this.add.text(cx, 370, "✨ Secret bird unlocked! ✨", { fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: "#e8c8ff" }).setOrigin(0.5));
      this.time.delayedCall(300, () => chime());
    }
    box.add(this.add.text(cx, 430, "Feather", { fontFamily: FUNERAL_FONT, fontSize: "58px", color: "#ffffff", padding: { x: 10, y: 8 } }).setOrigin(0.5));
    box.add(this.add.text(cx, 504, "RIP 03-28-26", { fontFamily: FUNERAL_FONT, fontSize: "40px", color: RIP_YELLOW, padding: { x: 10, y: 8 } }).setOrigin(0.5));
    box.add(this.add.text(cx, 556, "🌼", { fontSize: "34px", padding: { x: 4, y: 4 } }).setOrigin(0.5));
    box.add(this.add.text(cx, 620, secret ? "find her in the Aviary · tap to keep playing" : "tap to go back to playing", {
      fontFamily: FONT, fontSize: "14px", color: "#d8d0c4",
    }).setOrigin(0.5));
    box.setAlpha(0);
    this.tweens.add({ targets: box, alpha: 1, duration: 400 });
    this.dialog = box;
    const opened = this.time.now;
    dim.on("pointerup", () => {
      if (this.time.now - opened < 800) return; // (the tap that opened it)
      box.destroy();
      this.dialog = null;
    });
  }

  // ---------- frame loop ----------

  update(_t, delta) {
    for (const f of this.snow ?? []) {
      f.y += (f.speed * delta) / 1000; f.sway += delta / 900;
      f.x += Math.sin(f.sway) * 0.3;
      if (f.y > VIEW.y + VIEW.h) { f.y = VIEW.y; f.x = Math.random() * GAME_WIDTH; }
    }
    if (this.ended || this.dialog) return this.cancelHold();
    const dt = delta / 1000;
    // iOS can swallow the touch end (system gesture, notification): stop if the finger is gone
    if (this.hold && !this.hold.pointer.isDown) this.cancelHold();
    if (this.hold) {
      const h = this.hold;
      h.t += delta;
      const p = Math.min(1, h.t / HOLD_MS);
      this.holdRing.clear();
      const w = h.r > 30 ? 6 : 4;
      this.holdRing.lineStyle(w, 0x000000, 0.3); this.holdRing.strokeCircle(h.x, h.y, h.r);
      this.holdRing.lineStyle(w, 0xf2d16b, 1);
      this.holdRing.beginPath(); this.holdRing.arc(h.x, h.y, h.r, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); this.holdRing.strokePath();
      if (p >= 1) {
        this.cancelHold();
        this.pickAt(h.room, h.hx, h.hy);
      }
    }
    if (tickTime(this.state, dt)) return this.timeUp();
    if (this.zoomed) {
      this.zoomed.timeLeft -= dt;
      const p = Math.max(0, this.zoomed.timeLeft / this.state.zoomTime);
      this.zoomBar.clear();
      this.zoomBar.fillStyle(0x000000, 0.2); this.zoomBar.fillRoundedRect(GAME_WIDTH / 2 - 80, 830, 160, 6, 3);
      this.zoomBar.fillStyle(0xf2d16b, 1); this.zoomBar.fillRoundedRect(GAME_WIDTH / 2 - 80, 830, 160 * p, 6, 3);
      if (this.zoomed.timeLeft <= 0) this.zoomOut();
    }
    this.updateHud();
  }

  updateHud() {
    const st = this.state;
    this.roundText.setText(`${this.quick ? "⚡ " : ""}Round ${st.round}/${st.roundsToWin}`);
    this.scoreText.setText(`Score ${st.score.toLocaleString()}`);
    this.timerText.setText(`${Math.ceil(st.timeLeft)}s`);
    this.timerText.setColor(st.timeLeft <= 10 ? "#e5484d" : this.secret === "dark" ? "#c8d4ff" : COLORS.ink);
    const g = this.timerBar;
    g.clear();
    const p = st.timeLeft / st.roundTime;
    g.fillStyle(0x000000, 0.18); g.fillRoundedRect(16, 99, GAME_WIDTH - 32, 7, 3.5);
    g.fillStyle(p > 0.5 ? 0x7fd67f : p > 0.22 ? 0xf2c14e : 0xe5484d, 1);
    if (p > 0) g.fillRoundedRect(16, 99, Math.max(7, (GAME_WIDTH - 32) * p), 7, 3.5);
  }

  updateMute() {
    this.muteButton.setText(getSettings().sfx ? "🔊" : "🔇");
  }

  // ---------- results ----------

  caught(points) {
    const st = this.state;
    this.busy = true;
    // the bird hops out of hiding with a happy chirp
    this.revealBird();
    chirp(3);
    this.time.delayedCall(140, () => chirp(5));
    this.tweens.add({ targets: this.bird, y: this.bird.y - this.birdSize * 1.2, scale: this.bird.scale * 1.6, duration: 260, yoyo: true, ease: "Back.easeOut" });
    this.tweens.add({ targets: this.bird, angle: { from: -12, to: 12 }, duration: 90, yoyo: true, repeat: 3 });
    const pts = this.add.text(GAME_WIDTH / 2, 380, `Found ${this.hiderName()}!  +${points}`, {
      fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color: "#ffffff", stroke: "#3d2a3a", strokeThickness: 6,
    }).setOrigin(0.5).setDepth(20);
    this.tweens.add({ targets: pts, y: 340, alpha: 0, delay: 700, duration: 600, onComplete: () => pts.destroy() });
    this.prompt.setText(`Found in the ${this.rooms[st.hide.room].name} with ${Math.ceil(st.timeLeft)}s to spare!`);
    this.updateHud();
    const next = () => this.zoomOut(() => {
      if (st.status === "won") return this.win();
      startRound(st, st.round + 1);
      this.setupRound();
    });
    // Espresso Bean: the first time she's found behind the coffee machine
    const bean = !this.secret && atCoffee(st) && !getWallet().birds.includes("secret:espresso-bean");
    this.time.delayedCall(1100, () => (bean
      ? showSecretPopup({ line: "That's that….You know the rest.", url: fullCollection().find((i) => i.id === "secret:espresso-bean")?.url ?? null, onDone: () => { unlockSecret("secret:espresso-bean"); next(); } })
      : next()));
  }

  timeUp() {
    this.lose(`Time's up! ${this.hiderName()} was in the ${this.rooms[this.state.hide.room].name}.`);
  }

  lose(message) {
    if (this.ended) return;
    this.ended = true;
    this.prompt.setText(message);
    this.saveBest();
    const show = () => {
      // show where it was
      this.revealBird();
      this.tweens.add({ targets: this.bird, scale: this.bird.scale * 2, duration: 300, yoyo: true, repeat: 1 });
      this.time.delayedCall(1300, () => (this.secret
        ? (this.dialog = secretLost(this, this.secretGame, this.secret === "dark" ? "She found you first. She had ONE rule." : "The cats are still out there, plotting."))
        : playJumpscare(this, { onRetry: () => this.scene.restart({ quick: this.quick }) })));
    };
    if (this.zoomed) this.zoomOut(show); else this.time.delayedCall(700, show);
  }

  saveBest() {
    if (this.secret) return;
    if (this.state.score > getSettings().houseTourBest) setSetting("houseTourBest", this.state.score);
  }

  win() {
    this.ended = true;
    if (this.secret) {
      feedbackCorrect(this);
      this.time.delayedCall(250, () => trill());
      return this.time.delayedCall(700, () => secretWon(this, this.secretGame, this.secret === "dark"
        ? "The lights flicker back on. Sabrina Espresso smiles… you followed the rules this time."
        : "All six cats are found! Noodle, Spooky, Toast, Francis, Sky and Callie are curled up together. Lori flies in to say thanks."));
    }
    earnPoints(this, { won: true, tier: tierOf(this.level), mistakes: (this.level === "hardcore" ? 1 : LIVES) - this.state.lives });
    this.saveBest();
    feedbackCorrect(this);
    this.time.delayedCall(250, () => trill());
    this.time.delayedCall(700, () => showDialog(this, {
      payout: payoutText(this),
      title: "Tour Complete!",
      message: this.cats
        ? `You found all ${CATS.length} of Lori's cats.\n${this.state.score.toLocaleString()} points`
        : `You found Espresso in all ${ROUNDS_TO_WIN} rounds.\n${this.state.score.toLocaleString()} points`,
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

