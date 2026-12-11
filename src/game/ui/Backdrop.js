// Pastel background shared by every screen. By default it slowly rotates
// through the colours below; the player can pick one fixed colour instead
// (home screen). The rotating colour comes from the clock, so it carries on
// seamlessly between screens. The page around the game follows too.

import { getSettings, setSetting } from "./Settings.js";
import { isSupporter } from "./Supporter.js";
import { MAP_SCENES, onCastleMap, onMusicMap } from "./Maps.js";
import { addMusicStage } from "./MusicMap.js";
import { addCastleHall } from "./CastleMap.js";

// 23 light pastels — all light enough that dark text stays readable on them
// (Some are named after the pet birds. Saves keep a colour by its place in the list, so renaming one changes nothing.)
// (the bird colours first, then the rest)
export const BACKDROP_COLORS = [
  { name: "Maysilee green", color: 0xa8cc8c }, // (a deeper green: still light enough for the dark text)
  { name: "Wednesday blue", color: 0xbcd9ee },
  { name: "Espresso periwinkle", color: 0xc3c6f0 },
  { name: "Canariana yellow", color: 0xf4e4a1 },
  { name: "Herbie teal", color: 0xbde6e6 },
  { name: "Heather's cheeks", color: 0xf9d3a5 },
  { name: "Heather grey", color: 0xd9d9de },
  { name: "Butterfly blue", color: 0xd4e9f7 },
  { name: "TreeTrunks lime", color: 0xd3e4b4 },
  { name: "Birdrielle orange", color: 0xf2ac6e }, // (a deeper orange: still light enough for the dark text)
  { name: "Pearl white", color: 0xf4f2ec },
  { name: "Lilac", color: 0xdcc8ec },
  { name: "Mint", color: 0xb5e2cf },
  { name: "Peach", color: 0xf7cdb0 },
  { name: "Dusty rose", color: 0xe6b8bc },
  { name: "Bubblegum pink", color: 0xf5bfd9 },
  { name: "Soft coral", color: 0xf2b3a2 },
  { name: "Lavender grey", color: 0xd3cde0 },
  { name: "Seafoam", color: 0xb8e0c4 },
  { name: "Lemon chiffon", color: 0xf6f0b0 },
  { name: "Blush", color: 0xf3c9c9 },
  { name: "Wisteria", color: 0xcbbbe6 },
  { name: "Sand", color: 0xead9bf },
];
const COLORS = BACKDROP_COLORS.map((c) => c.color);

// 8 more for supporters (logic/Supporter.js): picked by index 23…30, and in the rotation once you're a supporter
export const SUPPORTER_COLORS = [
  { name: "Cotton candy", color: 0xf7c6e6 },
  { name: "Honeydew", color: 0xdff2c4 },
  { name: "Marigold", color: 0xf8d68e },
  { name: "Orchid", color: 0xe7c3ef },
  { name: "Glacier", color: 0xc7dcf2 },
  { name: "Melon", color: 0xf9c8b4 },
  { name: "Key lime", color: 0xe6f0a6 },
  { name: "Rose gold", color: 0xf0cdc2 },
];
const ALL_COLORS = [...COLORS, ...SUPPORTER_COLORS.map((c) => c.color)];
const BASE_ROTATION = COLORS;
/** Is colour choice k a supporter colour? */
export const isSupporterColor = (k) => (typeof k === "number" && k >= COLORS.length) || isCustomColor(k);
/** Is this a custom colour ("#a1b2c3", picked with the colour wheel: a supporter perk)? */
export const isCustomColor = (k) => typeof k === "string" && /^#[0-9a-f]{6}$/i.test(k);

// while the colour picker is open, the background shows the colour being picked
let preview = null;
export function previewBackdrop(hex) { preview = isCustomColor(hex) ? parseInt(hex.slice(1), 16) : null; }

// A fixed colour is saved as its index, so a colour picked before the list was
// reordered is moved to its new place. Order 1: the first list; order 2: bird colours
// first and Birdrielle orange added; order 3 (now): Heather grey and Pearl white join the bird colours.
const OLD_ORDER = ["Maysilee sage", "Wednesday blue", "Lilac", "Mint", "Peach", "Espresso periwinkle", "Canariana yellow", "Dusty rose", "Bubblegum pink", "Soft coral",
  "Herbie teal", "Lavender grey", "Heather's cheeks", "Seafoam", "Butterfly blue", "Lemon chiffon", "Blush", "TreeTrunks lime", "Wisteria", "Sand",
  "Cotton candy", "Pearl white", "Honeydew", "Marigold", "Orchid", "Glacier", "Melon", "Key lime", "Heather grey", "Rose gold"];
const ORDER_2 = ["Maysilee green", "Wednesday blue", "Espresso periwinkle", "Canariana yellow", "Herbie teal", "Heather's cheeks", "Butterfly blue", "TreeTrunks lime", "Birdrielle orange",
  "Lilac", "Mint", "Peach", "Dusty rose", "Bubblegum pink", "Soft coral", "Lavender grey", "Seafoam", "Lemon chiffon", "Blush", "Wisteria", "Sand",
  "Cotton candy", "Pearl white", "Honeydew", "Marigold", "Orchid", "Glacier", "Melon", "Key lime", "Heather grey", "Rose gold"];
const BACKDROP_ORDER = 3;
export function migrateBackdropIndex(old, from = 1) {
  if (typeof old !== "number") return old;
  const list = from === 2 ? ORDER_2 : OLD_ORDER;
  const name = list[old] === "Maysilee sage" ? "Maysilee green" : list[old];
  const k = [...BACKDROP_COLORS, ...SUPPORTER_COLORS].findIndex((c) => c.name === name);
  return k >= 0 ? k : "rotate";
}
if (getSettings().backdropOrder !== BACKDROP_ORDER) {
  try { setSetting("backdrop", migrateBackdropIndex(getSettings().backdrop, getSettings().backdropOrder ?? 1)); setSetting("backdropOrder", BACKDROP_ORDER); } catch { /* no storage */ }
}

// "rotate" or a colour index — read once, updated by setBackdropChoice()
let choice = getSettings().backdrop;

export function getBackdropChoice() {
  return choice;
}

export function setBackdropChoice(value) {
  choice = value;
  setSetting("backdrop", value);
}
const HOLD_MS = 2500; // stay on each colour…
const FADE_MS = 3500; // …then blend into the next (21 colours ≈ a 2-minute loop; 31 for supporters)

function mix(a, b, t) {
  const ch = (shift) => Math.round(((a >> shift) & 255) + ((((b >> shift) & 255) - ((a >> shift) & 255)) * t));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** The backdrop colour at a moment in time. */
export function backdropColor(now = performance.now()) {
  const COLORS = isSupporter() ? ALL_COLORS : BASE_ROTATION; // (supporters rotate through every preset colour)
  const period = HOLD_MS + FADE_MS;
  const t = now % (period * COLORS.length);
  const k = Math.floor(t / period);
  const within = t - k * period;
  const from = COLORS[k];
  const to = COLORS[(k + 1) % COLORS.length];
  if (within < HOLD_MS) return from;
  const p = (within - HOLD_MS) / FADE_MS;
  return mix(from, to, p * p * (3 - 2 * p)); // smooth ease in/out
}

/** The background colour showing right now (rotating or fixed). */
export function currentBackdropColor() {
  if (preview !== null) return preview;
  if (isCustomColor(choice)) return isSupporter() ? parseInt(choice.slice(1), 16) : backdropColor();
  if (choice === "rotate" || ALL_COLORS[choice] === undefined) return backdropColor();
  if (isSupporterColor(choice) && !isSupporter()) return backdropColor(); // (supporter colours need support)
  return ALL_COLORS[choice];
}

// How dark the home screen cards (and boards that match them) are. These are
// target BRIGHTNESSES (0 = black, 1 = white), not multipliers: tone() darkens
// any background colour to the same brightness, so a pale yellow and a lilac
// give equally dark cards and white text reads well on every colour.
export const SHADES = {
  card: 0.5,
  cardHover: 0.57,
  strip: 0.39,
  chip: 0.3,
};

/** Perceived brightness of a colour, 0 (black) … 1 (white). */
export function brightness(color) {
  return (0.299 * ((color >> 16) & 255) + 0.587 * ((color >> 8) & 255) + 0.114 * (color & 255)) / 255;
}

/** The same hue as `color`, darkened (or lightened) to a target brightness. */
export function tone(color, target) {
  return shade(color, target / Math.max(0.01, brightness(color)));
}

/** A darker (f < 1) or lighter (f > 1) version of a colour. */
export function shade(color, f) {
  const ch = (shift) => Math.max(0, Math.min(255, Math.round(((color >> shift) & 255) * f)));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/**
 * Call draw(colour) now and again whenever the background colour changes
 * (it rotates), for boards and scenery that follow the background.
 * Returns a function that forces a redraw with the current colour.
 */
export function followBackdrop(scene, draw) {
  let last = null;
  const check = () => {
    const c = currentBackdropColor();
    if (c !== last) { last = c; draw(c); }
  };
  check();
  scene.events.on("update", check);
  scene.events.once("shutdown", () => scene.events.off("update", check));
  return () => draw(last ?? currentBackdropColor());
}

/** Give a scene the pastel background — rotating or fixed (call in create()). */
export function addPastelBackdrop(scene) {
  const apply = () => {
    const c = currentBackdropColor();
    scene.cameras.main.setBackgroundColor(c);
    document.body.style.background = `#${c.toString(16).padStart(6, "0")}`;
  };
  apply();
  scene.events.on("update", apply);
  scene.events.once("shutdown", () => scene.events.off("update", apply));
  // 🎵 a game on the BIRDSSEED Music Hall map gets the concert stage behind it (ui/MusicMap.js)
  const game = MAP_SCENES[scene.scene.key];
  if (game && !scene.sys.settings.data?.secret && onMusicMap(game)) addMusicStage(scene);
  // 🏰 …and on Once Upon a Seed...'s Castle map, the castle hall (ui/CastleMap.js)
  // (not House Tour: there the house itself becomes the castle, out on its lawn, so a hall behind it would make no sense)
  if (game && !scene.sys.settings.data?.secret && onCastleMap(game) && !OWN_CASTLE.has(scene.scene.key)) addCastleHall(scene);
}

// ---------- dark buttons follow the backdrop ----------
// Every dark button and label in the app was drawn in DARK. Instead of
// fixing each one, Text objects with that background are re-coloured to the
// backdrop's colour darkened to SHADES.chip (like the home page chips), and
// keep following it as it rotates. (Installed once from main.js.)
/** Scenes that draw their own castle on the 🏰 Castle map (no castle hall behind them). */
const OWN_CASTLE = new Set(["HouseTourScene"]);
export const DARK = 0x3a3226;
const DARK_CSS = "#3a3226";
export const darkTone = () => tone(currentBackdropColor(), SHADES.chip);
const css = (c) => `#${c.toString(16).padStart(6, "0")}`;

export function installDarkTone(Phaser) {
  const Text = Phaser.GameObjects.Text.prototype;
  const setBg = Text.setBackgroundColor;
  Text.setBackgroundColor = function (color) {
    const dark = typeof color === "string" && color.toLowerCase() === DARK_CSS;
    if (dark) watch(this);
    else if (this.__dark) unwatch(this);
    return setBg.call(this, dark ? css(darkTone()) : color);
  };
  const factory = Phaser.GameObjects.GameObjectFactory.prototype;
  const text = factory.text;
  factory.text = function (...args) {
    const t = text.apply(this, args);
    if (String(t.style.backgroundColor).toLowerCase() === DARK_CSS) t.setBackgroundColor(DARK_CSS);
    return t;
  };
  function watch(t) {
    if (t.__dark) return;
    t.__dark = true;
    const scene = t.scene;
    if (!scene.__darkTexts) {
      const list = (scene.__darkTexts = new Set());
      followBackdrop(scene, () => { const c = css(darkTone()); for (const x of list) if (x.scene) setBg.call(x, c); });
      scene.events.once("shutdown", () => { list.clear(); scene.__darkTexts = null; });
    }
    scene.__darkTexts.add(t);
    t.once("destroy", () => unwatch(t));
  }
  function unwatch(t) {
    t.__dark = false;
    t.scene?.__darkTexts?.delete(t);
  }
}
