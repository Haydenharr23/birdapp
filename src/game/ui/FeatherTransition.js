// Feather transition: a flurry of pastel feathers tumbles down the screen,
// the screen changes behind them at the busiest moment, and they finish
// falling away. Used for EVERY screen change (see main.js, which routes all
// scene starts/restarts through here).
//
// It's an HTML canvas over the game, so it keeps playing while the old screen
// is replaced by the new one. Taps are blocked while it runs.

import { BACKDROP_COLORS, currentBackdropColor } from "./Backdrop.js";
import { resetTouch } from "./Tap.js";
import { cosmeticRandom } from "./CosmeticRandom.js"; // (looks and sounds: never the seeded randomness of a race or daily puzzle)

const DURATION = 1100; // ms, whole transition
const SWAP_AT = 480; // ms, when the screen actually changes (feathers are thickest)
const FEATHERS = 46;

let active = null; // the transition in progress: { swap, swapped }

const hex = (c) => `#${c.toString(16).padStart(6, "0")}`;

/** One feather: a soft vane with a quill down the middle. */
function drawFeather(ctx, f) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.rot);
  const len = f.size;
  const wid = f.size * 0.32;
  ctx.beginPath();
  ctx.moveTo(0, -len / 2);
  ctx.quadraticCurveTo(wid, -len * 0.15, wid * 0.55, len * 0.32);
  ctx.quadraticCurveTo(0, len * 0.45, -wid * 0.55, len * 0.32);
  ctx.quadraticCurveTo(-wid, -len * 0.15, 0, -len / 2);
  ctx.fillStyle = f.color;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(61, 53, 41, 0.45)";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -len / 2 + 2);
  ctx.lineTo(0, len / 2 + 4);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

/**
 * Play the transition and call `swap` when the screen should change.
 * While a transition is running:
 *  - before its screen change has happened, a new request REPLACES it, so
 *    there's still exactly one change — to wherever was asked for last;
 *  - after the change, requests are leftovers from the old screen and are
 *    ignored (they must never switch you away from the screen you just reached).
 */
export function featherTransition(swap) {
  if (active) {
    if (!active.swapped) active.swap = swap;
    return false;
  }
  const me = { swap, swapped: false };
  active = me;

  const W = window.innerWidth;
  const H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement("canvas");
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  Object.assign(canvas.style, {
    position: "fixed", inset: "0", width: `${W}px`, height: `${H}px`,
    zIndex: "900", pointerEvents: "auto", touchAction: "none",
  });
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);

  const palette = [...BACKDROP_COLORS.map((c) => hex(c.color)), "#ffffff", "#ffffff"];
  const fall = H * 1.9; // how far each feather travels during the transition
  const feathers = Array.from({ length: FEATHERS }, () => ({
    x: cosmeticRandom() * W,
    y0: -40 - cosmeticRandom() * H * 0.95, // staggered above the screen
    speed: (fall / DURATION) * (0.85 + cosmeticRandom() * 0.4), // px per ms
    sway: cosmeticRandom() * Math.PI * 2,
    swayAmp: 12 + cosmeticRandom() * 22,
    spin: (cosmeticRandom() - 0.5) * 0.012,
    rot0: (cosmeticRandom() - 0.5) * 1.4,
    size: 26 + cosmeticRandom() * 26,
    color: palette[Math.floor(cosmeticRandom() * palette.length)],
  }));
  const veil = hex(currentBackdropColor());

  const t0 = performance.now();
  let finished = false;
  const doSwap = () => {
    if (me.swapped) return;
    me.swapped = true;
    try { me.swap(); } catch (e) { console.error(e); }
  };
  const finish = () => {
    if (finished) return;
    finished = true;
    doSwap();
    canvas.remove();
    active = null;
    resetTouch(); // a finger lifted while the feathers covered the game never reached it
  };
  // Safety net: if animation frames stall (e.g. the tab was hidden), still finish
  setTimeout(finish, DURATION + 600);
  const frame = (now) => {
    const t = now - t0;
    ctx.clearRect(0, 0, W, H);

    // A soft veil in the background colour hides the moment the screen changes
    const veilAlpha = t < SWAP_AT ? (t / SWAP_AT) * 0.6 : Math.max(0, 0.6 * (1 - (t - SWAP_AT) / (DURATION - SWAP_AT)));
    ctx.globalAlpha = veilAlpha;
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;

    for (const f of feathers) {
      f.y = f.y0 + f.speed * t;
      f.x += Math.sin(f.sway + t * 0.006) * 0.6;
      f.rot = f.rot0 + Math.sin(f.sway + t * 0.005) * 0.5 + f.spin * t;
      drawFeather(ctx, { ...f, x: f.x + Math.sin(f.sway + t * 0.004) * f.swayAmp });
    }

    if (t >= SWAP_AT) doSwap();
    if (finished) return;
    if (t < DURATION) requestAnimationFrame(frame);
    else finish();
  };
  requestAnimationFrame(frame);
  return true;
}
