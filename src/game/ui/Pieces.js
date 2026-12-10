// Which bird you play as in each game (only pet birds with a picture count;
// common drawn birds never do).
//
//   • Birddoku, Preening, Flocking ("any"): no choosing. Every game the board
//     is filled with a fresh shuffle of all the pet birds you've collected,
//     lots of different birds on one board. Heather's picture until you have some.
//   • Each star bird's game is that bird only, once you've unlocked one of
//     them: Bubble Bird Pop → Wednesday, Retreat → Maysilee, Color Flock →
//     TreeTrunks, House Tour → Espresso. Until then: Retreat, Color Flock and
//     House Tour use that bird's plain picture (so the story always fits),
//     Bubble Bird Pop uses Heather.
//   • Cage Round Up: Heather only. Bubble Bird Pop: Heather, or any bird's witch look.
//   • Heather sitting at the bottom of a game ("<game>-heather": Nest Building,
//     Seed Rush, Color Flock, House Tour, Birditaire, Birdination) is picked
//     on that game's page too.
//   • Every Heather choice (those, Cage Round Up and Bubble Bird Pop): with a
//     default Heather picked in the Aviary (ui/HomeBirds.js titleHeatherKey),
//     it's always that one (Bubble Bird Pop can still pick a witch look).
//     With no default you pick one here; pick nothing and every game
//     shuffles classic Heather and the Heathers you own.
//   • The star birds watching the board (Nest Building → Canariana, Seed Rush
//     → Herbie, Bubble Bird Pop → Wednesday) can be dressed too
//     ("<game>-watcher"; Flocking → Puffin too), and so can the bird beside Heather
//     ("<game>-buddy": Birditaire → Butterfly, Birdination → Pearl); their
//     default is the bird's plain picture.
//   • Flocking's hiding birds are never Puffin or Heather (ANY_EXCLUDE): he
//     watches, she sits at the bottom. With no other pet birds, drawn birds hide.
//   • Secrets you've unlocked (with their own picture) are choices too, in
//     their bird's games ("Heather and Puffin" is a Heather; Big Mama a Herbie).
//     Never on the any-games' boards.
//   • DLC pack birds (BIRDSSEED, Once Upon a Seed... and every pack after, once
//     owned): any of them can be the bird you play as in every game (and
//     Heather's spot at the bottom), and they watch only for the pet bird
//     they're paired with (BIRDSSEED/PackData.js packCompanionOf: Birdyella →
//     Canariana, Birda → Herbie…; other packs: their own pet bird, so Princess
//     Canariana watches Nesting). Never secrets on the any-games' boards.
//     They only play on their own pack's map of each game (onPackMap): BIRDSSEED
//     birds on 🎵 Music Hall, Once Upon a Seed... birds on 🏰 Castle.
//   In those games you pick on the game's home page: one exact picture, or
//   🔀 Shuffle (a random one of the allowed birds you own, every game).
//   Pick nothing and it's 🔀 Shuffle as soon as there are 2 to shuffle (a
//   star bird's or watcher's looks you own; before you own any, its plain picture).
//
// Within one run of a game the choice stays put (cached on the scene until it shuts down).

import { defaultFirst, fullCollection, secretArtBorrowed } from "./PetArt.js";
import { PET_BIRDS, isWitchLook } from "../logic/Collection.js";
import { BIRDS } from "../logic/Birdination.js";
import { getSettings, setSetting } from "./Settings.js";
import { PACK, packCompanionOf } from "../../../BIRDSSEED/PackData.js";
import { MAPS, chosenMap } from "./Maps.js";
import { getWallet } from "./Points.js";
import { defaultHeather, titleHeatherKey } from "./HomeBirds.js";
import { cosmeticRandom } from "./CosmeticRandom.js"; // (looks and sounds: never the seeded randomness of a race or daily puzzle)

/** "any", or the list of birds allowed. */
export const PIECE_GAMES = {
  birddoku: "any", preening: "any", flocking: "any",
  roundup: ["Heather"],
  bubble: ["Heather"], // the bird at the launcher (Heather, or any bird's witch look: PIECE_EXTRAS); Wednesday watches ("bubble-watcher")
  "nest-watcher": ["Canariana"],
  "flocking-watcher": ["Puffin"],
  "seedrush-watcher": ["Herbie"],
  "bubble-watcher": ["Wednesday"],
  colorflock: ["TreeTrunks"],
  retreat: ["Maysilee"],
  housetour: ["Espresso"],
  // Heather sitting at the bottom of the game, playing along (ui/Players.js)
  "nest-heather": ["Heather"], "seedrush-heather": ["Heather"], "colorflock-heather": ["Heather"],
  "housetour-heather": ["Heather"], "birditaire-heather": ["Heather"], "birdination-heather": ["Heather"],
  "flocking-heather": ["Heather"],
  // the game's own bird beside Heather (ui/Players.js)
  "birditaire-buddy": ["Butterfly"], "birdination-buddy": ["Pearl"],
};
/** Birds an any-game never puts on its board (they have their own spot in that game). */
export const ANY_EXCLUDE = { flocking: ["Puffin", "Heather"] };
/** More looks a game allows besides its birds: Bubble Bird Pop takes any bird's witch look (Witchspresso, Witcherbie…). */
export const PIECE_EXTRAS = { bubble: isWitchLook };
/** Extra choices shown on another game's page: piece id → the game it belongs to. */
export const PIECE_PAGE = {
  "nest-watcher": "nest", "seedrush-watcher": "seedrush", "bubble-watcher": "bubble", "flocking-watcher": "flocking",
  "nest-heather": "nest", "seedrush-heather": "seedrush", "colorflock-heather": "colorflock",
  "housetour-heather": "housetour", "birditaire-heather": "birditaire", "birdination-heather": "birdination",
  "flocking-heather": "flocking",
  "birditaire-buddy": "birditaire", "birdination-buddy": "birdination",
};
/** A Heather choice: Cage Round Up, Bubble Bird Pop's launcher, and Heather at the bottom of a game. */
export const isHeatherPiece = (game) => { const r = PIECE_GAMES[game]; return Array.isArray(r) && r.length === 1 && r[0] === "Heather"; };
export const isWatcher = (id) => id.endsWith("-watcher");
/** A watcher or a buddy: the game's own bird, alongside (its plain picture until you pick). */
const isCompanion = (id) => isWatcher(id) || id.endsWith("-buddy");
export const SHUFFLE = "shuffle";
export const isAnyGame = (game) => PIECE_GAMES[game] === "any";
/** Games whose only bird isn't Heather: Heather is only offered until you own one of that bird. */
const ownBird = (game) => {
  const rule = PIECE_GAMES[game];
  return Array.isArray(rule) && rule.length === 1 && rule[0] !== "Heather" ? rule[0] : null;
};

/**
 * DLC pack birds are only playable on their own pack's map of that game (a
 * BIRDSSEED bird on 🎵 Music Hall, a Once Upon a Seed... bird on 🏰 Castle).
 * game: a piece id ("nest-watcher" is Nesting's page).
 */
export function onPackMap(game, item) {
  if (!item?.pack) return true;
  const page = PIECE_PAGE[game] ?? game;
  const map = (MAPS[page] ?? []).find((m) => m.pack && !m.play && (m.pack === true ? item.pack === PACK : m.pack === item.pack));
  return !!map && chosenMap(page) === map.id;
}

/** anyMap: ignore the pack-map rule (which games a bird could ever be played in). */
const allowed = (game, item, anyMap = false) => {
  const rule = PIECE_GAMES[game];
  // common birds are never playable (not even for supporters); secrets only with their own picture, and not on the any-games' boards
  if (!rule || item.tier === "common" || !item.url || !item.bird) return false;
  if (item.pack) {
    if (!anyMap && !onPackMap(game, item)) return false; // (only on that pack's own map)
    // every DLC pack's birds: the bird you play as in every game; a watcher/buddy only for the pet bird it's paired with
    if (isCompanion(game)) return rule.includes(packCompanionOf(item) ?? (PET_BIRDS.includes(item.bird) ? item.bird : null));
    return rule !== "any" || item.tier !== "secret";
  }
  if (item.tier === "secret" && (rule === "any" || secretArtBorrowed(item.id))) return false;
  if (rule === "any" && ANY_EXCLUDE[game]?.includes(item.bird)) return false;
  return rule === "any" || rule.includes(item.bird) || !!PIECE_EXTRAS[game]?.(item);
};

/** The games you could play as this item in. */
export const gamesFor = (item) => [...new Set(Object.keys(PIECE_GAMES).filter((g) => allowed(g, item, true)).map((g) => PIECE_PAGE[g] ?? g))];

/** The allowed pet birds you own for this game. */
export function ownedPieces(game) {
  const wallet = getWallet();
  return fullCollection().filter((i) => allowed(game, i) && wallet.birds.includes(i.id));
}

// ---------- the any-games' shuffle (Settings: common birds, my picks) ----------
export const MAX_BOARD_PICKS = 10;
/** Can this bird be on the any-games' boards? (pets always; common birds when that setting is on) */
export const boardEligible = (item) => allowed("birddoku", item) || (!!item.drawn && !!getSettings().shuffleCommons); // (drawn birds: common, uncommon and colour morphs)
export const boardPicks = () => (getSettings().boardPicks || []).slice(0, MAX_BOARD_PICKS);
export const isBoardPick = (item) => boardPicks().includes(item.id);
/** Pick / unpick a bird for the boards. Returns false if the 10 are full. */
export function toggleBoardPick(item) {
  const picks = boardPicks();
  if (picks.includes(item.id)) { setSetting("boardPicks", picks.filter((id) => id !== item.id)); return true; }
  if (picks.length >= MAX_BOARD_PICKS) return false;
  setSetting("boardPicks", [...picks, item.id]);
  return true;
}
/** The birds an any-game shuffles: your pets (+ commons if that's on), only your picks if that's on and you've picked any. */
export function boardPool(game = "birddoku") {
  const wallet = getWallet();
  const pool = fullCollection().filter((i) => wallet.birds.includes(i.id) && boardEligible(i) && !ANY_EXCLUDE[game]?.includes(i.bird) && onPackMap(game, i));
  if (!getSettings().shufflePicksOnly) return pool;
  const picks = boardPicks();
  const picked = pool.filter((i) => picks.includes(i.id));
  return picked.length ? picked : pool;
}

/** Games that start as their own bird's plain picture rather than Heather. */
const STARTS_AS_BIRD = new Set(["retreat", "colorflock", "housetour"]);

/** The default piece: Heather's classic picture (watchers and STARTS_AS_BIRD games: the bird's plain picture). */
function defaultPiece(game) {
  if (!isCompanion(game) && !STARTS_AS_BIRD.has(game)) return { id: null, name: "Heather", key: null };
  const bird = PIECE_GAMES[game][0];
  const first = fullCollection().filter((i) => i.bird === bird && i.url && i.tier !== "secret").sort(defaultFirst)[0];
  return { id: null, name: first?.name ?? bird, key: first?.key ?? null };
}

/**
 * A single-bird game's choices (pure: tests call it directly).
 *   owned: the allowed birds you own; def: the default piece (classic Heather / the bird's plain picture);
 *   heather: your default Heather from the Aviary (Heather choices only), or null.
 * Heather choices: with a default Heather, just that one (+ witch looks in Bubble Bird Pop);
 * otherwise classic Heather, 🔀 Shuffle (once you own a Heather), then each Heather you own.
 * Others: the plain picture (star-bird games: only until you own that bird), 🔀 Shuffle (2+ owned), then each one owned.
 */
export function buildOptions(game, owned, def, heather = null) {
  const shuffle = { id: SHUFFLE, name: "Shuffle", key: null, shuffle: true };
  if (isHeatherPiece(game)) {
    const heathers = owned.filter((o) => o.bird === "Heather");
    const extras = owned.filter((o) => o.bird !== "Heather"); // (Bubble Bird Pop's witch looks of other birds)
    if (heather) return [{ ...heather, isDefault: true }, ...extras];
    return [def, ...(heathers.length ? [shuffle] : []), ...heathers, ...extras];
  }
  const base = isCompanion(game)
    ? (owned.some((o) => o.key === def.key) ? [] : [def]) // (a watcher's plain picture you own is already in the list)
    : ownBird(game) && owned.some((o) => o.bird === ownBird(game)) ? [] : [def]; // (the plain picture stays until you own one of that bird itself)
  return [...base, ...(owned.length >= 2 ? [shuffle] : []), ...owned];
}

/** Your default Heather from the Aviary, if she may play here (a pack Heather only on her pack's map). */
export const heatherHere = (game) => { const h = defaultHeather(); return h && onPackMap(game, h) ? h : null; };

export function pieceOptions(game) {
  return buildOptions(game, ownedPieces(game), defaultPiece(game), isHeatherPiece(game) ? heatherHere(game) : null);
}

/**
 * The chosen option from a list (pure): the one you picked, if it's still there;
 * picked nothing (or it's gone) → 🔀 Shuffle when there's one, else the first.
 * (A default Heather from the Aviary comes first and has no Shuffle, so it wins.)
 */
export function pickOption(options, id) {
  if (id !== undefined) {
    const picked = options.find((o) => o.id === id);
    if (picked) return picked;
  }
  return options.find((o) => o.shuffle) ?? options[0];
}

export const chosenPiece = (game) => pickOption(pieceOptions(game), getSettings().pieces?.[game]);

/** The birds 🔀 Shuffle picks from (pure): a Heather choice shuffles classic Heather and your Heathers; others, the looks you own. */
export function shufflePool(game, options) {
  const real = options.filter((o) => !o.shuffle);
  return isHeatherPiece(game) ? real.filter((o) => !o.bird || o.bird === "Heather") : real.filter((o) => o.id);
}

export function choosePiece(game, id) {
  setSetting("pieces", { ...(getSettings().pieces || {}), [game]: id });
}

export function shuffled(list, random = cosmeticRandom) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** The texture keys this run of the game uses (one for single-bird games, a shuffled flock for "any"). */
function runKeys(scene, game, fallback) {
  if (scene.__pieceKeys?.[game]) return scene.__pieceKeys[game];
  const has = (k) => k && scene.textures.exists(k);
  let keys;
  if (isAnyGame(game)) {
    keys = shuffled(boardPool(game).map((i) => i.key).filter(has));
    if (!keys.length && ANY_EXCLUDE[game]) keys = shuffled(BIRDS.map((b) => `bn-${b.id}`).filter(has)); // (drawn birds, not Heather)
  }
  else {
    const options = pieceOptions(game);
    const pick = pickOption(options, getSettings().pieces?.[game]);
    const classic = isHeatherPiece(game) ? "heather" : fallback; // (classic Heather's picture; the bird's plain one)
    const keyOf = (o) => o.key ?? classic;
    const pool = pick.shuffle ? shufflePool(game, options).map(keyOf).filter(has) : [];
    keys = [pick.shuffle ? pool[Math.floor(cosmeticRandom() * pool.length)] : keyOf(pick)].filter(has);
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
  if (fallback === "heather") fallback = heatherHere(game) ? titleHeatherKey(scene) : "heather"; // (your default Heather; a pack one only on her pack's map)
  const keys = runKeys(scene, game, fallback);
  return keys[Math.abs(n) % keys.length];
}

/** Size a piece to fit a w×h box without stretching (pet pictures may not be square). */
export function fitPiece(img, w, h = w) {
  img.setScale(Math.min(w / img.width, h / img.height));
  return img;
}
