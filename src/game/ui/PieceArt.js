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
// The Music Hall and Castle maps have their own tiles (nest-building/music/, nest-building/castle/),
// loaded only when you play on that map (NestBuildingScene's preload: preloadMapPieces)
const packSet = (dir) => Object.fromEntries(Object.entries(PIECE_IMAGES).map(([t, name]) => [t, `${dir}/${name}`]));
const SETS = { "": PIECE_IMAGES, "forest-": FOREST_IMAGES, "music-": packSet("music"), "castle-": packSet("castle") };
const BOOT_SETS = ["", "forest-"];
const MAP_SETS = { forest: "forest-", music: "music-", castle: "castle-" };

const TEXTURE_SIZE = 256;

// which set the pieces are drawn from right now ("" = the classic Meadow; NestBuildingScene sets it)
let pieceSet = "";
export function setPieceSet(map) { pieceSet = MAP_SETS[map] ?? ""; }

/** Load the raw images for the classic and Forest tiles (BootScene's preload). */
export function preloadPieceImages(scene) {
  for (const prefix of BOOT_SETS) for (const name of Object.values(SETS[prefix])) {
    scene.load.image(name, `assets/images/nest-building/${name}.png`);
  }
}

/** A map's own tiles (Music Hall, Castle): load them in the game's preload, only when that map is chosen (then buildPieceTextures in create). */
export function preloadMapPieces(scene, map) {
  const prefix = MAP_SETS[map];
  if (!prefix || BOOT_SETS.includes(prefix)) return;
  const dir = prefix.slice(0, -1);
  for (const name of [...Object.values(SETS[prefix]), `${dir}/strawberry`]) {
    if (!scene.textures.exists(name)) scene.load.image(name, `assets/images/nest-building/${name}.png`);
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
    if (scene.textures.exists(key) || !scene.textures.exists(name)) continue; // (a map's tiles: built once they've loaded)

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
  if (type === "berry") return scene.add.image(0, 0, buildBerryTile(scene, pieceSet.slice(0, -1))).setDisplaySize(size, size);
  const key = `piece-${pieceSet}${type}`;
  return scene.add.image(0, 0, scene.textures.exists(key) ? key : `piece-${type}`).setDisplaySize(size, size); // (a map's tile that didn't load → the classic one)
}
