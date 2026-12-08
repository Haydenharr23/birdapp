// Colour morphs of a few common birds (VARIANTS in logic/Birdination.js):
// each is its base bird's drawing (BirdArt.js / BirdArtMore.js) with its own
// colours, plus a few markings (pearl spots, pied patches, speckles, bars).
// Keys are the variant ids; values are the overrides the base drawing takes.

import { LINE, rng } from "./BirdArtKit.js";

/** Spots scattered inside an ellipse (clipped), seeded so they land the same way every time. */
function dots(cx, cy, rx, ry, rot, n, color, size, seed) {
  return (ctx) => {
    const r = rng(seed);
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = color;
    for (let k = 0; k < n; k++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r());
      ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, size * (0.7 + r() * 0.6), size * 0.6 * (0.7 + r() * 0.6), rot, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };
}
/** A few big soft patches inside an ellipse (pied birds), redrawing the outline over them. */
function patches(cx, cy, rx, ry, rot, color, spots) {
  return (ctx) => {
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = color;
    for (const [x, y, a, b] of spots) { ctx.beginPath(); ctx.ellipse(x, y, a, b, rot, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    ctx.lineWidth = 3; ctx.strokeStyle = LINE; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); ctx.stroke();
  };
}
/** Barring across an ellipse (Barred Rock hens). */
function barring(cx, cy, rx, ry, rot, gap, color) {
  return (ctx) => {
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = color; ctx.lineWidth = 3.2;
    for (let y = cy - ry; y < cy + ry; y += gap) { ctx.beginPath(); ctx.moveTo(cx - rx, y); ctx.quadraticCurveTo(cx, y + 6, cx + rx, y); ctx.stroke(); }
    ctx.restore();
  };
}

// Pearl and pied cockatiel markings sit on the wing (125,170) and body (140,165)
const COCKATIEL_WING = [125, 170, 30, 55, 0.4];
const COCKATIEL_BODY = [140, 165, 52, 72, 0.35];
const CHICKEN_BODY = [140, 192, 64, 54, 0];

export const VARIANT_LOOKS = {
  // ---------- Cockatiel ----------
  "cockatiel-lutino": { body: "#f6efd6", wing: "#f2e6c0", tail: "#efe2b8", patch: "#fffdf4", head: "#f8de6a", eye: "#a8202a", beak: "#e8c8a8", feet: "#e8b8a8" },
  "cockatiel-whiteface": { head: "#f4f4f0", crest: "#f4f4f0", crest2: "#d8d8d4", cheek: null, body: "#8e8e94", wing: "#76767c", tail: "#6e6e74" },
  "cockatiel-pearl": {
    body: "#b4a890", wing: "#8a7c62", tail: "#9a8a6e", patch: "#f6efd8",
    wingMarks: dots(...COCKATIEL_WING, 34, "#f6e8b8", 4.2, 5),
  },
  "cockatiel-cinnamon": { body: "#b49a82", wing: "#9a7e66", tail: "#8e745c", patch: "#f2e8da", feet: "#d8a898" },
  "cockatiel-pied": {
    bodyMarks: patches(...COCKATIEL_BODY, "#f6ecc8", [[160, 196, 26, 22], [118, 128, 18, 14], [152, 222, 18, 12]]),
    wingMarks: patches(...COCKATIEL_WING, "#f6ecc8", [[118, 196, 16, 22], [134, 152, 10, 10]]),
  },

  // ---------- Budgerigar ----------
  "budgie-blue": { body: "#5aa8e8", back: "#f6f6f2", face: "#f6f6f2", tail: "#2a4ab0", cheek: "#3a3a9a" },
  "budgie-white": { body: "#e8f2fa", back: "#ffffff", face: "#ffffff", tail: "#c8d8e8", bars: "#b8c4d0", spots: "#c0ccd8", cheek: "#c8c8e8" },
  "budgie-yellow": { body: "#f6e04a", back: "#faec7a", face: "#fcf2a0", tail: "#f2e6a0", bars: "#e8d470", spots: "#f0dc80", cheek: "#f2f2f0", eye: "#a8202a", cere: "#e8b8c8" },
  "budgie-violet": { body: "#8a5ad0", back: "#f6f6f2", face: "#f6f6f2", tail: "#4a2a90", cheek: "#5a3aa8" },
  "budgie-grey": { body: "#9a9ca4", back: "#f2f2ee", face: "#f2f2ee", tail: "#4a4c54", cheek: "#6a6c7a" },

  // ---------- Indian Ringneck ----------
  "ringneck-blue": { body: "#7ab8e8", wing: "#5a98d0", tail: "#4a7ab8", ring: "#e8f0f8" },
  "ringneck-lutino": { body: "#f6e04a", wing: "#eed040", tail: "#e8d060", ring: "#f8a8c0", collar: "#f2f2f0", eye: "#a8202a" },
  "ringneck-turquoise": { body: "#5ac8b8", wing: "#3ab0a0", tail: "#3a98a8", ring: "#f0a8c0" },
  "ringneck-violet": { body: "#9a7ad0", wing: "#7a5ab8", tail: "#6a4aa8", ring: "#f0d0e8" },
  "ringneck-albino": { body: "#f8f8f4", wing: "#ececea", tail: "#e4e4e0", ring: null, collar: "#f8f8f4", eye: "#c8303a" },

  // ---------- Canary ----------
  "canary-redfactor": { body: "#f27a3a", wing: "#e0662a", tail: "#d85a24", streak: "#c8501e" },
  "canary-white": { body: "#f8f6f0", wing: "#ecebe4", tail: "#e2e0d8", streak: "#d0cec4" },
  "canary-variegated": {
    marks: (c, g) => patches(g.wx, g.wy, g.bw * 0.66, g.bh * 0.72, g.rot, "#5a7a3a", [[g.wx - 14, g.wy + 4, 14, 10], [g.wx + 12, g.wy - 8, 10, 7]])(c),
    headMarks: (c, g) => { c.fillStyle = "#5a7a3a"; c.beginPath(); c.ellipse(g.hx - 8, g.hy - 12, 11, 7, -0.3, 0, Math.PI * 2); c.fill(); },
  },
  "canary-cinnamon": { body: "#c89a6a", wing: "#a87a4a", tail: "#9a6e44", streak: "#7a5430", eye: "#5a1a1a" },

  // ---------- Chicken ----------
  "chicken-black": { body: "#1e2226", wing: "#2a3036", neck: "#2a2e34", head: "#2a2e34", tail: ["#1a2a24", "#24343a"], wingLines: "rgba(90,140,120,0.6)", legs: "#4a4a50" },
  "chicken-white": { body: "#f8f6f0", wing: "#ecebe4", neck: "#fbfaf4", head: "#fbfaf4", tail: ["#f2f0ea", "#e6e4dc"], wingLines: "rgba(200,190,170,0.7)" },
  "chicken-buff": { body: "#e8b86a", wing: "#d8a456", neck: "#f0c87a", head: "#f0c87a", tail: ["#d09a4a", "#c08a3e"], wingLines: "rgba(255,240,200,0.6)", legs: "#f2d0a0" },
  "chicken-speckled": {
    body: "#8a3a1e", wing: "#7a321a", neck: "#a84a24", head: "#a84a24", tail: ["#1a1a1a", "#2a2a2a"],
    bodyMarks: (ctx) => { dots(...CHICKEN_BODY, 46, "#1a1a1a", 6, 9)(ctx); dots(...CHICKEN_BODY, 40, "#fffaf0", 3.4, 13)(ctx); },
  },
  "chicken-barred": {
    body: "#6a6a6a", wing: "#5a5a5a", neck: "#7a7a7a", head: "#7a7a7a", tail: ["#3a3a3a", "#4a4a4a"], wingLines: "rgba(240,240,240,0.7)",
    bodyMarks: barring(...CHICKEN_BODY, 9, "#efefea"),
  },
};
