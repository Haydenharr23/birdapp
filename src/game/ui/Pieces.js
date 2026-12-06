// Which bird you play as in each game (only pet birds with a picture count;
// common drawn birds never do).
//
//   • Birddoku, Preening, Flocking ("any"): no choosing. Every game the board
//     is filled with a fresh shuffle of all the pet birds you've collected,
//     lots of different birds on one board. Heather's picture until you have some.
//   • Retreat: Maysilee only. House Tour: Espresso only. Until you collect one,
//     the bird's first picture is used.
//   • Cage Round Up: Heather only. Bubble Bird Pop / Color Flock: the star
//     bird or Heather. Heather's picture is the default.
//   In the single-bird games you pick on the game's home page: one exact
//   picture, or 🔀 Shuffle (a random one of the allowed birds you own, every game).
//
// Within one run of a game the choice stays put (cached on the scene until it shuts down).

import { TIERS } from "../logic/Collection.js";
import { fullCollection } from "./PetArt.js";
import { getSettings, setSetting } from "./Settings.js";
import { getWallet } from "./Points.js";

/** "any", or the list of birds allowed. */
export const PIECE_GAMES = {
  birddoku: "any", preening: "any", flocking: "any",
  roundup: ["Heather"],
  bubble: ["Wednesday", "Heather"],
  colorflock: ["TreeTrunks", "Heather"],
  retreat: ["Maysilee"],
  housetour: ["Espresso"],
};
export const SHUFFLE = "shuffle";
export const isAnyGame = (game) => PIECE_GAMES[game] === "any";
/** Games whose only bird isn't Heather: their default is that bird, not Heather. */
const ownBird = (game) => {
  const rule = PIECE_GAMES[game];
  return Array.isArray(rule) && rule.length === 1 && rule[0] !== "Heather" ? rule[0] : null;
};

const allowed = (game, item) => {
  const rule = PIECE_GAMES[game];
  if (!rule || item.tier === "common" || !item.url || !item.bird) return false;
  return rule === "any" || rule.includes(item.bird);
};

/** The games you could play as this item in. */
export const gamesFor = (item) => Object.keys(PIECE_GAMES).filter((g) => allowed(g, item));

/** The allowed pet birds you own for this game. */
export function ownedPieces(game) {
  const wallet = getWallet();
  return fullCollection().filter((i) => allowed(game, i) && wallet.birds.includes(i.id));
}

/** The default piece: Heather's picture, or (Retreat/House Tour) that bird's first picture. */
function defaultPiece(game) {
  const bird = ownBird(game);
  if (!bird) return { id: null, name: "Heather", key: null };
  const first = fullCollection().filter((i) => i.bird === bird && i.url && i.tier !== "secret")
    .sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier))[0];
  return { id: null, name: bird, key: first?.key ?? null };
}

/** A single-bird game's choices: the default (not offered for Retreat/House Tour once you own one), 🔀 Shuffle (2+ owned), then each one owned. */
export function pieceOptions(game) {
  const owned = ownedPieces(game);
  const base = ownBird(game) && owned.length ? [] : [defaultPiece(game)];
  const shuffle = owned.length >= 2 ? [{ id: SHUFFLE, name: "Shuffle", key: null, shuffle: true }] : [];
  return [...base, ...shuffle, ...owned];
}

/** The chosen option (the first one if nothing, or something no longer owned, is chosen). */
export function chosenPiece(game) {
  const id = getSettings().pieces?.[game];
  const options = pieceOptions(game);
  return options.find((o) => o.id === id) ?? options[0];
}

export function choosePiece(game, id) {
  setSetting("pieces", { ...(getSettings().pieces || {}), [game]: id });
}

export function shuffled(list, random = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** The texture keys this run of the game uses (one for single-bird games, a shuffled flock for "any"). */
function runKeys(scene, game, fallback) {
  if (scene.__pieceKeys?.[game]) return scene.__pieceKeys[game];
  const has = (k) => k && scene.textures.exists(k);
  let keys;
  if (isAnyGame(game)) keys = shuffled(ownedPieces(game).map((i) => i.key).filter(has));
  else {
    const pick = chosenPiece(game);
    const owned = ownedPieces(game).filter((i) => has(i.key));
    keys = [pick.shuffle ? owned[Math.floor(Math.random() * owned.length)]?.key : pick.key].filter(has);
  }
  if (!keys.length) keys = [fallback];
  if (!scene.__pieceKeys) {
    scene.__pieceKeys = {};
    scene.events.once("shutdown", () => { scene.__pieceKeys = null; });
  }
  return (scene.__pieceKeys[game] = keys);
}

/**
 * The texture to draw a piece with (fallback: the game's usual one).
 * n: which bird on the board (in the "any" games different n get different birds).
 */
export function pieceKey(scene, game, fallback = "heather", n = 0) {
  const keys = runKeys(scene, game, fallback);
  return keys[Math.abs(n) % keys.length];
}

/** Size a piece to fit a w×h box without stretching (pet pictures may not be square). */
export function fitPiece(img, w, h = w) {
  img.setScale(Math.min(w / img.width, h / img.height));
  return img;
}
