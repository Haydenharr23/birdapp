// Piece artwork. Each piece type uses one image from public/assets/images/nest-building/:
//   X → feathers, O → paper, L → straw, V → sticks, T → seeds
// The images are all 256×256. BootScene turns each one into a rounded tile
// texture ("piece-X", "piece-O", …) once at startup; pieces are then just
// images of that texture, shown at the same size on screen.
import { buildBerryTile } from "./BerryArt.js";

export const PIECE_IMAGES = {
  X: "feathers",
  O: "paper",
  L: "straw",
  V: "sticks",
  T: "seeds",
};

// Forest Floor (a supporter map, ui/Maps.js) brings back the first piece art:
// feathers, leaves, grass, sticks and rock, in nest-building/forest/
export const FOREST_IMAGES = {
  X: "forest/feathers",
  O: "forest/leaves",
  L: "forest/grass",
  V: "forest/sticks",
  T: "forest/rock",
};
const SETS = { "": PIECE_IMAGES, "forest-": FOREST_IMAGES };

const TEXTURE_SIZE = 256;

// which set the pieces are drawn from right now ("" = the classic Meadow; NestBuildingScene sets it)
let pieceSet = "";
export function setPieceSet(map) { pieceSet = map === "forest" ? "forest-" : ""; }

/** Load the raw images (call from a scene's preload). */
export function preloadPieceImages(scene) {
  for (const set of Object.values(SETS)) for (const name of Object.values(set)) {
    scene.load.image(name, `assets/images/nest-building/${name}.png`);
  }
}

/**
 * Build a rounded, outlined tile texture for every piece type
 * (call once, after the images have loaded).
 */
export function buildPieceTextures(scene) {
  const size = TEXTURE_SIZE;
  const radius = size * 0.15;
  const border = size * 0.035;

  for (const [prefix, set] of Object.entries(SETS)) for (const [type, name] of Object.entries(set)) {
    const key = `piece-${prefix}${type}`;
    if (scene.textures.exists(key)) continue;

    const tex = scene.textures.createCanvas(key, size, size);
    const ctx = tex.getContext();
    const img = scene.textures.get(name).getSourceImage();

    // Clip to a rounded square and draw the image filling it
    roundedRect(ctx, border / 2, border / 2, size - border, size - border, radius);
    ctx.save();
    ctx.clip();
    ctx.drawImage(img, 0, 0, size, size);
    ctx.restore();

    // Dark outline so neighbouring tiles stay separate
    ctx.lineWidth = border;
    ctx.strokeStyle = "rgba(20, 16, 10, 0.85)";
    ctx.stroke();

    tex.refresh();
  }
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A piece image of `type`, `size` pixels square, centred on its position. */
export function createPieceSprite(scene, type, size) {
  if (type === "berry") return scene.add.image(0, 0, buildBerryTile(scene)).setDisplaySize(size, size);
  return scene.add.image(0, 0, `piece-${pieceSet}${type}`).setDisplaySize(size, size);
}
