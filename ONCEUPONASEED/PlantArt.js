// The Sunroom's plants and tools (CastleGreenhouseScene), drawn in code onto
// canvas textures the first time they're needed. Each plant has three looks:
//   gh-plant-<n>        healthy
//   gh-plant-<n>-wilt   wilted: drooping and faded
//   gh-plant-<n>-dead   dead: bent over, dry and brown
// plus gh-sprout (a dead plant growing back) and the three needs' icons
// (gh-need-water, gh-need-sun, gh-need-feed). Drawn at 2× for sharp screens.

export const PLANT_W = 200; // texture size (shown at half size: 100 × 120)
export const PLANT_H = 240;
const OUT = "#1d1a14";
const DRY = "#8a6a3a";
const DEAD = "#5a4026";

// ---------- colour helpers ----------

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Blend colour a toward b by t (0..1). */
function mix(a, b, t) {
  const A = hex(a), B = hex(b);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}
/** A plant's colours, faded toward dry brown (wilted) or dead brown. */
const fade = (cols, look) => {
  if (look === "ok") return cols;
  const [to, t] = look === "wilt" ? [DRY, 0.5] : [DEAD, 0.85];
  return Object.fromEntries(Object.entries(cols).map(([k, v]) => [k, mix(v, to, t)]));
};

// ---------- drawing pieces ----------

/** Fill then outline the current path. */
function ink(ctx, fill, line = 4) {
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = line; ctx.strokeStyle = OUT; ctx.stroke();
}

/**
 * A stem from (x0, y0) up `len`, leaning by `lean` (-1..1), bent over by
 * `droop` (0 = upright, 1 = hanging). Returns its tip and the tip's angle (0 = up).
 */
function stalk(ctx, color, x0, y0, len, lean, droop, width = 7, margin = 46) {
  const side = lean < 0 ? -1 : 1;
  const cx = x0 + lean * len * 0.2, cy = y0 - len * 0.8;
  // (kept inside the picture, so a drooping head never gets cut off)
  const ex = Math.max(margin, Math.min(PLANT_W - margin, x0 + lean * len * 0.45 + side * len * 0.4 * droop));
  const ey = y0 - len * (1 - 0.5 * droop);
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, ex, ey);
  ctx.lineWidth = width + 5; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke();
  return { x: ex, y: ey, ang: Math.atan2(ey - cy, ex - cx) + Math.PI / 2 };
}

/** A pointed leaf from (x, y), pointing along `ang` (0 = up). */
function leaf(ctx, color, x, y, ang, len, wid) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(wid, -len * 0.5, 0, -len);
  ctx.quadraticCurveTo(-wid, -len * 0.5, 0, 0);
  ink(ctx, color, 3.5);
  ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, -len * 0.8);
  ctx.lineWidth = 2; ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.stroke();
  ctx.restore();
}

/** Draw fn at (x, y), turned by ang (heads are drawn pointing up from 0,0). */
function at(ctx, x, y, ang, fn) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); fn(); ctx.restore();
}

/** Petals around the middle: n ellipses at radius r. */
function ring(ctx, n, r, rx, ry, color, spin = 0) {
  for (let i = 0; i < n; i++) {
    const a = spin + (i / n) * Math.PI * 2;
    ctx.save(); ctx.rotate(a);
    ctx.beginPath(); ctx.ellipse(0, -r, rx, ry, 0, 0, Math.PI * 2);
    ink(ctx, color, 3);
    ctx.restore();
  }
}

/** A rounded rectangle path (works on older iPhones, which lack the built-in one). */
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

const disc = (ctx, x, y, r, color, line = 3.5) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ink(ctx, color, line); };

// ---------- the flower heads (pointing up from 0,0) ----------

const HEADS = {
  tulip(ctx, c) {
    ctx.beginPath();
    ctx.moveTo(-17, -4);
    ctx.quadraticCurveTo(-22, -26, -14, -40); ctx.lineTo(-6, -28);
    ctx.lineTo(0, -44); ctx.lineTo(6, -28);
    ctx.lineTo(14, -40); ctx.quadraticCurveTo(22, -26, 17, -4);
    ctx.quadraticCurveTo(0, 6, -17, -4);
    ink(ctx, c.petal);
    ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, -30);
    ctx.lineWidth = 3; ctx.strokeStyle = c.petal2; ctx.stroke();
  },
  sunflower(ctx, c) {
    ctx.translate(0, -26);
    ring(ctx, 14, 22, 6, 13, c.petal);
    disc(ctx, 0, 0, 15, c.center);
    ctx.fillStyle = c.petal2;
    for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 3 + (i % 4) * 3; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.8, 0, Math.PI * 2); ctx.fill(); }
  },
  rose(ctx, c) {
    ctx.translate(0, -20);
    leaf(ctx, c.leaf, -4, 14, -2.2, 14, 6); leaf(ctx, c.leaf, 4, 14, 2.2, 14, 6);
    disc(ctx, 0, 0, 19, c.petal);
    ctx.lineWidth = 3; ctx.strokeStyle = c.petal2; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(0, 0, 13, 0.4, 2.8); ctx.stroke();
    ctx.beginPath(); ctx.arc(1, -1, 8, 3.4, 5.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, 4.5); ctx.stroke();
  },
  hibiscus(ctx, c) {
    ctx.translate(0, -24);
    for (let i = 0; i < 5; i++) {
      ctx.save(); ctx.rotate((i / 5) * Math.PI * 2);
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-16, -8, -16, -26, 0, -24); ctx.bezierCurveTo(16, -26, 16, -8, 0, 0);
      ink(ctx, c.petal, 3); ctx.restore();
    }
    disc(ctx, 0, 0, 6, c.petal2, 2.5);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(10, -20);
    ctx.lineWidth = 3; ctx.strokeStyle = c.center; ctx.stroke();
    disc(ctx, 10, -20, 3.5, c.center, 2);
  },
  daisy(ctx, c) {
    ctx.translate(0, -22);
    ring(ctx, 12, 15, 5, 11, c.petal);
    disc(ctx, 0, 0, 8, c.center);
  },
  blossom(ctx, c) { // one small cherry blossom
    ring(ctx, 5, 7, 6, 7, c.petal, 0.3);
    disc(ctx, 0, 0, 3.5, c.center, 2);
  },
  clover(ctx, c) { // three heart-shaped leaflets
    for (let i = -1; i <= 1; i++) {
      ctx.save(); ctx.rotate(i * 1.15);
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-18, -8, -14, -26, -3, -20); ctx.lineTo(0, -16); ctx.lineTo(3, -20);
      ctx.bezierCurveTo(14, -26, 18, -8, 0, 0);
      ink(ctx, c.leaf, 3); ctx.restore();
    }
    ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, -12);
    ctx.lineWidth = 2; ctx.strokeStyle = c.petal2; ctx.stroke();
  },
  frond(ctx, c) { // a fern leaf: a long midrib with little leaflets
    ctx.lineCap = "round";
    for (let i = 0; i < 7; i++) {
      const y = -6 - i * 9, len = 18 - i * 2;
      leaf(ctx, c.leaf, 0, y, -1.2, len, 5); leaf(ctx, c.leaf, 0, y, 1.2, len, 5);
    }
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -70);
    ctx.lineWidth = 3; ctx.strokeStyle = c.stem; ctx.stroke();
  },
};

// ---------- the nine plants ----------

const G = "#4f9a3a", L = "#6cc04a";
/** Each plant: its colours and how to draw it (droop 0..1). */
export const PLANTS = [
  { name: "Tulip", cols: { stem: G, leaf: L, petal: "#e8404a", petal2: "#ff8a8a" },
    draw(ctx, c, d) { leaf(ctx, c.leaf, 100, 236, -0.35 - d * 0.8, 70, 14); leaf(ctx, c.leaf, 100, 236, 0.4 + d * 0.9, 60, 12); const t = stalk(ctx, c.stem, 100, 236, 150, 0, d); at(ctx, t.x, t.y, t.ang, () => HEADS.tulip(ctx, c)); } },
  { name: "Sunflower", cols: { stem: G, leaf: L, petal: "#ffcf2a", petal2: "#3a2210", center: "#7a4a1a" },
    draw(ctx, c, d) { const t = stalk(ctx, c.stem, 100, 236, 160, 0.05, d, 9, 72); /* (a big head: more room) */ leaf(ctx, c.leaf, 100, 180, -1.1 - d * 0.6, 40, 14); leaf(ctx, c.leaf, 102, 150, 1.1 + d * 0.6, 40, 14); at(ctx, t.x, t.y, t.ang, () => HEADS.sunflower(ctx, c)); } },
  { name: "Rose", cols: { stem: "#3f7a32", leaf: "#5aa040", petal: "#c8203a", petal2: "#7a0a1e" },
    draw(ctx, c, d) { const t = stalk(ctx, c.stem, 100, 236, 145, -0.05, d); leaf(ctx, c.leaf, 99, 190, -1.0 - d * 0.7, 30, 11); leaf(ctx, c.leaf, 100, 165, 1.0 + d * 0.7, 28, 10); at(ctx, t.x, t.y, t.ang, () => HEADS.rose(ctx, c)); } },
  { name: "Fern", cols: { stem: "#3f8a32", leaf: "#5ab846" },
    draw(ctx, c, d) { [-0.9, -0.45, 0, 0.45, 0.9].forEach((lean) => { const t = stalk(ctx, c.stem, 100, 236, 60, lean * 0.7, d * 0.5, 4); at(ctx, t.x, t.y, t.ang * (1 - d * 0.3), () => HEADS.frond(ctx, c)); }); } },
  { name: "Hibiscus", cols: { stem: G, leaf: "#3f9a46", petal: "#ff4a8a", petal2: "#9a1040", center: "#ffd84a" },
    draw(ctx, c, d) { leaf(ctx, c.leaf, 100, 236, -0.7 - d * 0.6, 55, 18); leaf(ctx, c.leaf, 100, 236, 0.7 + d * 0.6, 55, 18); const t = stalk(ctx, c.stem, 100, 236, 140, 0.1, d); at(ctx, t.x, t.y, t.ang, () => HEADS.hibiscus(ctx, c)); } },
  { name: "Daisies", cols: { stem: G, leaf: L, petal: "#ffffff", center: "#ffc82a" },
    draw(ctx, c, d) { [[-0.55, 120], [0.1, 155], [0.6, 110]].forEach(([lean, len]) => { const t = stalk(ctx, c.stem, 100, 236, len, lean, d, 5); at(ctx, t.x, t.y, t.ang, () => HEADS.daisy(ctx, c)); }); } },
  { name: "Cactus", cols: { stem: "#3a8a4a", leaf: "#4aa85a", petal: "#ff6ab0", center: "#ffd84a", spine: "#f8f0d0" },
    draw(ctx, c, d) {
      // (a cactus doesn't droop: it leans and shrivels)
      ctx.save(); ctx.translate(100, 236); ctx.rotate(d * 0.35); ctx.scale(1 - d * 0.12, 1 - d * 0.18);
      const body = (x, y, w, h) => { ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x - w, y - h + w); ctx.arc(x, y - h + w, w, Math.PI, 0); ctx.lineTo(x + w, y); ctx.closePath(); ink(ctx, c.leaf, 4); };
      // arms, then the trunk over them
      ctx.beginPath(); ctx.moveTo(-18, -60); ctx.lineTo(-40, -60); ctx.lineTo(-40, -96); ctx.lineWidth = 22; ctx.strokeStyle = OUT; ctx.lineCap = "round"; ctx.stroke(); ctx.lineWidth = 15; ctx.strokeStyle = c.leaf; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(18, -84); ctx.lineTo(38, -84); ctx.lineTo(38, -112); ctx.lineWidth = 22; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 15; ctx.strokeStyle = c.leaf; ctx.stroke();
      body(0, 0, 22, 160);
      ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(-8, -140); ctx.moveTo(8, -6); ctx.lineTo(8, -140);
      ctx.lineWidth = 2.5; ctx.strokeStyle = c.stem; ctx.stroke();
      ctx.strokeStyle = c.spine; ctx.lineWidth = 2;
      for (let y = -20; y > -140; y -= 22) for (const x of [-22, 22]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sign(x) * 7, y - 4); ctx.stroke(); }
      if (d < 1) at(ctx, 0, -158, 0, () => HEADS.blossom(ctx, c));
      ctx.restore();
    } },
  { name: "Cherry Blossom", cols: { stem: "#6a4a2a", leaf: L, petal: "#ffb8d0", center: "#e0507a" },
    draw(ctx, c, d) {
      const t = stalk(ctx, c.stem, 100, 236, 150, -0.05, d * 0.6, 8);
      const twigs = [[0.7, 55, 0.35], [0.45, 50, -0.6], [0.25, 45, 0.7], [0, 0, 0]];
      for (const [f, len, lean] of twigs) {
        const bx = 100 + (t.x - 100) * (1 - f), by = 236 + (t.y - 236) * (1 - f);
        const tip = len ? stalk(ctx, c.stem, bx, by, len, lean, d, 4) : t;
        at(ctx, tip.x, tip.y, 0, () => HEADS.blossom(ctx, c));
        if (len) at(ctx, (bx + tip.x) / 2, (by + tip.y) / 2 + 4, 0, () => HEADS.blossom(ctx, c));
      }
    } },
  { name: "Clover", cols: { stem: G, leaf: "#3fae4a", petal2: "#2a7a32" },
    draw(ctx, c, d) { [[-0.7, 80], [-0.2, 105], [0.35, 95], [0.8, 70]].forEach(([lean, len]) => { const t = stalk(ctx, c.stem, 100, 236, len, lean, d, 4); at(ctx, t.x, t.y, t.ang, () => HEADS.clover(ctx, c)); }); } },
];

const LOOKS = { ok: 0, wilt: 0.75, dead: 1 };

/** Make (once) a canvas texture and draw on it. */
function make(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  draw(ctx);
  tex.refresh();
  return key;
}

/** A plant's texture key for a look ("ok", "wilt" or "dead"), drawn the first time. */
export function plantKey(scene, n, look = "ok") {
  const p = PLANTS[n % PLANTS.length];
  const key = `gh-plant-${n}${look === "ok" ? "" : `-${look}`}`;
  return make(scene, key, PLANT_W, PLANT_H, (ctx) => {
    const c = fade(p.cols, look);
    p.draw(ctx, c, LOOKS[look]);
    if (look === "dead") { // a couple of fallen petals or leaves on the soil
      ctx.fillStyle = c.petal ?? c.leaf; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
      for (const [x, a] of [[64, 0.6], [140, -0.4]]) { ctx.beginPath(); ctx.ellipse(x, 232, 9, 5, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    }
  });
}

/** A seedling: a dead plant growing back. */
export function sproutKey(scene) {
  return make(scene, "gh-sprout", PLANT_W, PLANT_H, (ctx) => {
    const t = stalk(ctx, G, 100, 236, 50, 0, 0, 6);
    leaf(ctx, L, t.x, t.y, -1.0, 34, 12);
    leaf(ctx, L, t.x, t.y, 1.0, 34, 12);
  });
}

// ---------- the needs: water, sun, fertilizer ----------

export const ICON = 128; // icon texture size (shown at 32 to 56)
const ICONS = {
  water(ctx) { // a blue drop with a shine
    ctx.beginPath(); ctx.moveTo(64, 10);
    ctx.bezierCurveTo(74, 34, 102, 58, 102, 82); ctx.arc(64, 82, 38, 0, Math.PI); ctx.bezierCurveTo(26, 58, 54, 34, 64, 10);
    ink(ctx, "#3a9cff", 6);
    ctx.beginPath(); ctx.ellipse(48, 84, 7, 14, 0.3, 0, Math.PI * 2); ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.fill();
  },
  sun(ctx) { // a smiling sun with rays
    ctx.save(); ctx.translate(64, 64);
    for (let i = 0; i < 10; i++) {
      ctx.save(); ctx.rotate((i / 10) * Math.PI * 2);
      ctx.beginPath(); ctx.moveTo(-9, -36); ctx.lineTo(0, -60); ctx.lineTo(9, -36); ctx.closePath();
      ink(ctx, "#ffb020", 4); ctx.restore();
    }
    disc(ctx, 0, 0, 36, "#ffd84a", 6);
    ctx.fillStyle = OUT;
    ctx.beginPath(); ctx.arc(-12, -6, 4, 0, Math.PI * 2); ctx.arc(12, -6, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 4, 14, 0.3, Math.PI - 0.3); ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.restore();
  },
  feed(ctx) { // a fertilizer bottle with a leaf on its label
    rr(ctx, 50, 8, 28, 18, 4); ink(ctx, "#5a3a8a", 5);
    ctx.beginPath(); ctx.moveTo(54, 26); ctx.lineTo(54, 40); ctx.quadraticCurveTo(26, 50, 26, 76); ctx.lineTo(26, 108);
    ctx.quadraticCurveTo(26, 120, 38, 120); ctx.lineTo(90, 120); ctx.quadraticCurveTo(102, 120, 102, 108); ctx.lineTo(102, 76);
    ctx.quadraticCurveTo(102, 50, 74, 40); ctx.lineTo(74, 26); ctx.closePath();
    ink(ctx, "#a070e0", 6);
    rr(ctx, 36, 68, 56, 38, 6); ink(ctx, "#f8f0d8", 4);
    leaf(ctx, "#4aa83a", 64, 100, 0, 28, 10);
  },
};
/** A need's icon texture key ("water", "sun" or "feed"). */
export const needKey = (scene, need) => make(scene, `gh-need-${need}`, ICON, ICON, ICONS[need]);
