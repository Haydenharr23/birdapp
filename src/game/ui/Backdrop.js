// Pastel background shared by every screen. By default it slowly rotates
// through the colours below; the player can pick one fixed colour instead
// (home screen). The rotating colour comes from the clock, so it carries on
// seamlessly between screens. The page around the game follows too.

import { getSettings, setSetting } from "./Settings.js";

export const BACKDROP_COLORS = [
  { name: "Sage green", color: 0xc5d6b0 },
  { name: "Sky blue", color: 0xbcd9ee },
  { name: "Lilac", color: 0xdcc8ec },
  { name: "Mint", color: 0xb5e2cf },
  { name: "Peach", color: 0xf7cdb0 },
  { name: "Periwinkle", color: 0xc3c6f0 },
];
const COLORS = BACKDROP_COLORS.map((c) => c.color);

// "rotate" or a colour index — read once, updated by setBackdropChoice()
let choice = getSettings().backdrop;

export function getBackdropChoice() {
  return choice;
}

export function setBackdropChoice(value) {
  choice = value;
  setSetting("backdrop", value);
}
const HOLD_MS = 3500; // stay on each colour…
const FADE_MS = 4500; // …then blend into the next

function mix(a, b, t) {
  const ch = (shift) => Math.round(((a >> shift) & 255) + ((((b >> shift) & 255) - ((a >> shift) & 255)) * t));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** The backdrop colour at a moment in time. */
export function backdropColor(now = performance.now()) {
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
  return choice === "rotate" || COLORS[choice] === undefined ? backdropColor() : COLORS[choice];
}

// How dark the home screen cards (and boards that match them) are, as a
// multiple of the background colour showing right now.
export const SHADES = {
  card: 0.62,
  cardHover: 0.7,
  strip: 0.48,
  chip: 0.36,
};

/** A darker (f < 1) or lighter (f > 1) version of a colour. */
export function shade(color, f) {
  const ch = (shift) => Math.max(0, Math.min(255, Math.round(((color >> shift) & 255) * f)));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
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
}
