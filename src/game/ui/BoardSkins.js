// 🎨 Board looks for the DLC maps: 🎵 Music Hall (BIRDSSEED) and 🏰 Castle
// (Once Upon a Seed...). Only colours and textures: the boards play the same.
//
//   boardSkin(game)                → "music" | "castle" | null (the map chosen for that game)
//   paintSquare(g, skin, x, y, w, h, i) ← one board square in the skin's look
//   SKIN_FRAME[skin]               ← the colour round the board
//   regionColour(skin, index, base) ← Birddoku's region colours, re-dyed per map

import { onCastleMap, onMusicMap } from "./Maps.js";

export const boardSkin = (game) => (onMusicMap(game) ? "music" : onCastleMap(game) ? "castle" : null);

export const SKIN_FRAME = { music: 0x24202e, castle: 0x8a8274 };

// Birddoku's 12 region colours (same order and look-alike groups as logic/Birddoku.js PALETTE)
const REGIONS = {
  // stage-light pastels: pinks, golds, cyans and purples
  music: [0xf3a6c8, 0xffc59a, 0xffe58a, 0xb8e89a, 0x9fe6d6, 0x9fd4ff, 0xb3b6ff, 0xd8b0ff, 0xff9fd8, 0xff9f8a, 0x9ff0f0, 0xcfc6e8],
  // tapestry tones: rose, ochre, moss, slate and heather
  castle: [0xd8a0a4, 0xe0b890, 0xe8d290, 0xb8c898, 0xa8d0b8, 0xa8c4dc, 0xb0b4e0, 0xc8b0dc, 0xe0a8c8, 0xd89c8c, 0xa8d4d0, 0xc4bcc8],
};
export const regionColour = (skin, index, base) => REGIONS[skin]?.[index] ?? base;

/** A board square. Music: stage boards with a soft spotlight. Castle: a flagstone. */
export function paintSquare(g, skin, x, y, w, h, i) {
  if (skin === "music") {
    g.fillStyle(i % 2 ? 0xd4a46a : 0xe0b27a, 1); g.fillRect(x, y, w, h); // (light maple: the X marks and pieces stay easy to see)
    g.lineStyle(1, 0xa87a44, 0.55);
    for (let k = 1; k < 3; k++) g.lineBetween(x, y + (k * h) / 3, x + w, y + (k * h) / 3);
    g.fillStyle(0xfff1a8, 0.14); g.fillEllipse(x + w / 2, y + h * 0.6, w * 0.8, h * 0.4);
  } else if (skin === "castle") {
    g.fillStyle([0xc4bcac, 0xb8b0a0, 0xccc4b4][i % 3], 1); g.fillRect(x, y, w, h);
    g.lineStyle(1, 0x7a7264, 0.6);
    g.lineBetween(x, y + h / 2, x + w, y + h / 2);
    const a = i % 2 ? 0.3 : 0.65;
    g.lineBetween(x + w * a, y, x + w * a, y + h / 2);
    g.lineBetween(x + w * (1 - a), y + h / 2, x + w * (1 - a), y + h);
  }
}

/** Birddoku: a faint texture over a region square (notes on the stage, stone lines in the castle). */
export function textureSquare(g, skin, x, y, w, h, i) {
  if (skin === "music") {
    if (i % 3 !== 0) return;
    g.fillStyle(0xffffff, 0.35);
    g.fillEllipse(x + w * 0.4, y + h * 0.66, w * 0.18, h * 0.13);
    g.fillRect(x + w * 0.48, y + h * 0.3, Math.max(1.5, w * 0.04), h * 0.36);
  } else if (skin === "castle") {
    g.lineStyle(1, 0x000000, 0.12);
    g.lineBetween(x, y + h / 2, x + w, y + h / 2);
    g.lineBetween(x + w * (i % 2 ? 0.3 : 0.7), y, x + w * (i % 2 ? 0.3 : 0.7), y + h / 2);
  }
}
