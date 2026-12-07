// Seed Rush artwork, drawn in code (HTML5 canvas) once at startup:
//   "seed-0" … "seed-5"  the six treats (see KINDS in logic/SeedRush.js)
//   "seed-6"              the rare glowing orb (logic/SeedRush.js ORB)
//   "seed-row", "seed-col", "seed-bomb"  markings laid over a treat that's a special
// Each texture is 128×128 and drawn centred, so it can be shown at any size.

const SIZE = 128;
const OUTLINE = "rgba(45, 30, 18, 0.85)";

function withCanvas(scene, key, draw) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, SIZE, SIZE);
  const ctx = tex.getContext();
  ctx.translate(SIZE / 2, SIZE / 2);
  draw(ctx);
  tex.refresh();
}

/** A soft shadow under each treat so it sits on the board. */
function shadow(ctx, w, h) {
  ctx.save();
  ctx.fillStyle = "rgba(60, 35, 15, 0.22)";
  ctx.beginPath();
  ctx.ellipse(4, 8, w, h, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function teardrop(ctx, w, h) {
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.bezierCurveTo(w * 1.1, -h * 0.35, w, h * 0.85, 0, h);
  ctx.bezierCurveTo(-w, h * 0.85, -w * 1.1, -h * 0.35, 0, -h);
  ctx.closePath();
}

const DRAW = [
  // 0 — Striped sunflower seed: dark grey teardrop with white/pale stripes
  (ctx) => {
    ctx.rotate(-0.35);
    shadow(ctx, 30, 44);
    teardrop(ctx, 30, 46);
    const g = ctx.createLinearGradient(-30, 0, 30, 0);
    g.addColorStop(0, "#3d3f45");
    g.addColorStop(0.5, "#5a5d66");
    g.addColorStop(1, "#33353a");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = "rgba(240, 240, 235, 0.9)";
    ctx.lineCap = "round";
    for (const x of [-15, -2, 11]) {
      ctx.lineWidth = x === -2 ? 6 : 4.5;
      ctx.beginPath();
      ctx.moveTo(x * 0.6, -40);
      ctx.quadraticCurveTo(x * 1.25, 0, x * 0.7, 42);
      ctx.stroke();
    }
    ctx.restore();
    teardrop(ctx, 30, 46);
    ctx.lineWidth = 4;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
  },
  // 1 — Golden millet spray: a stem with clustered yellow-gold grains
  (ctx) => {
    shadow(ctx, 28, 44);
    ctx.strokeStyle = "#a3782f";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, 50);
    ctx.quadraticCurveTo(4, 0, 0, -46);
    ctx.stroke();
    const grains = [];
    for (let i = 0; i < 9; i++) {
      const y = -40 + i * 10;
      const spread = 20 - Math.abs(i - 4) * 2.5;
      for (const side of [-1, 0, 1]) grains.push([side * spread * (0.6 + (i % 2) * 0.25), y + side * 2]);
    }
    for (const [x, y] of grains) {
      const g = ctx.createRadialGradient(x - 2, y - 2, 1, x, y, 8);
      g.addColorStop(0, "#fff3b0");
      g.addColorStop(0.55, "#f2c94c");
      g.addColorStop(1, "#c99a1e");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, 7.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "rgba(120, 80, 20, 0.7)";
      ctx.stroke();
    }
  },
  // 2 — Pumpkin seed (pepita): flat pale green oval with a lighter rim
  (ctx) => {
    ctx.rotate(0.45);
    shadow(ctx, 34, 44);
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 47, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#dfe8c0";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 1, 26, 39, 0, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(-8, -12, 4, 0, 0, 40);
    g.addColorStop(0, "#c6e2a0");
    g.addColorStop(1, "#7fae5a");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(-8, -12, 9, 16, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 47, 0, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
  },
  // 3 — Safflower seed: creamy white teardrop
  (ctx) => {
    ctx.rotate(0.25);
    shadow(ctx, 30, 42);
    teardrop(ctx, 30, 44);
    const g = ctx.createRadialGradient(-10, -10, 4, 0, 6, 50);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.6, "#f6efdc");
    g.addColorStop(1, "#ddd0b0");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "rgba(190, 170, 130, 0.6)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.quadraticCurveTo(6, 0, 2, 36);
    ctx.stroke();
    teardrop(ctx, 30, 44);
    ctx.lineWidth = 4;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
  },
  // 4 — Dried cranberry: ruby red, slightly wrinkled berry with a shine
  (ctx) => {
    shadow(ctx, 38, 38);
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r = 40 + Math.sin(a * 5) * 2.5 + Math.cos(a * 3) * 1.5;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r * 0.92;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    const g = ctx.createRadialGradient(-12, -14, 4, 0, 0, 46);
    g.addColorStop(0, "#e6475b");
    g.addColorStop(0.6, "#a3122a");
    g.addColorStop(1, "#6b0a1b");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(60, 5, 15, 0.9)";
    ctx.stroke();
    ctx.strokeStyle = "rgba(70, 0, 15, 0.45)";
    ctx.lineWidth = 2.5;
    for (const [x1, y1, x2, y2] of [[-18, 10, 6, 22], [8, -4, 26, 8], [-26, -6, -10, 0]]) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) / 2, y1 - 6, x2, y2);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    ctx.beginPath();
    ctx.ellipse(-14, -18, 9, 5, -0.6, 0, Math.PI * 2);
    ctx.fill();
  },
  // 5 — Peanut half: tan, textured, with a ridge down the middle
  (ctx) => {
    ctx.rotate(-0.2);
    shadow(ctx, 32, 44);
    ctx.beginPath();
    ctx.moveTo(0, -46);
    ctx.bezierCurveTo(34, -46, 38, -6, 22, 4);
    ctx.bezierCurveTo(34, 18, 30, 46, 0, 46);
    ctx.bezierCurveTo(-30, 46, -34, 18, -22, 4);
    ctx.bezierCurveTo(-38, -6, -34, -46, 0, -46);
    ctx.closePath();
    const g = ctx.createRadialGradient(-8, -10, 4, 0, 0, 52);
    g.addColorStop(0, "#f4d9a8");
    g.addColorStop(0.6, "#d9a866");
    g.addColorStop(1, "#b07d3d");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    ctx.strokeStyle = "rgba(150, 95, 40, 0.6)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-2, -36);
    ctx.quadraticCurveTo(4, 0, -2, 36);
    ctx.stroke();
    ctx.fillStyle = "rgba(140, 90, 40, 0.45)";
    for (const [x, y] of [[-16, -24], [14, -20], [-20, 22], [16, 26], [-10, 6], [12, 2], [2, -40]]) {
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  },
];

/** Zip arrows across the treat: Line Shredder (row = horizontal, col = vertical). */
function drawShredder(ctx, vertical) {
  if (vertical) ctx.rotate(Math.PI / 2);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const y of [-14, 14]) {
    for (const [color, width] of [["rgba(40, 25, 10, 0.75)", 11], ["#ffffff", 6]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(-50, y);
      ctx.lineTo(50, y);
      ctx.moveTo(-50, y);
      ctx.lineTo(-38, y - 9);
      ctx.moveTo(-50, y);
      ctx.lineTo(-38, y + 9);
      ctx.moveTo(50, y);
      ctx.lineTo(38, y - 9);
      ctx.moveTo(50, y);
      ctx.lineTo(38, y + 9);
      ctx.stroke();
    }
  }
}

/** A glowing ring with a little fuse spark: Seed Bomb. */
function drawBomb(ctx) {
  const g = ctx.createRadialGradient(0, 0, 30, 0, 0, 62);
  g.addColorStop(0, "rgba(255, 170, 50, 0)");
  g.addColorStop(0.7, "rgba(255, 150, 40, 0.55)");
  g.addColorStop(1, "rgba(255, 120, 20, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(40, 25, 10, 0.75)";
  ctx.beginPath();
  ctx.arc(0, 0, 50, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = "#ffcf5a";
  ctx.beginPath();
  ctx.arc(0, 0, 50, 0, Math.PI * 2);
  ctx.stroke();
  // fuse spark at the top right
  ctx.fillStyle = "#fff4c2";
  ctx.strokeStyle = "#ff8a00";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const r = i % 2 === 0 ? 14 : 6;
    const x = 38 + Math.cos(a) * r;
    const y = -38 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/** The glowing orb: a striped seed swallowed in a golden-green glow, with a sparkle. */
function drawOrb(ctx) {
  const halo = ctx.createRadialGradient(0, 0, 10, 0, 0, 62);
  halo.addColorStop(0, "rgba(255,255,200,0.95)"); halo.addColorStop(0.55, "rgba(180,255,120,0.55)"); halo.addColorStop(1, "rgba(120,255,160,0)");
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(-12, -14, 4, 0, 0, 40);
  g.addColorStop(0, "#ffffff"); g.addColorStop(0.4, "#f6ff9a"); g.addColorStop(1, "#5ad86a");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = "rgba(30,90,40,0.9)"; ctx.stroke();
  // a striped seed inside
  ctx.save(); ctx.rotate(-0.35);
  teardrop(ctx, 13, 22); ctx.fillStyle = "rgba(61,63,69,0.85)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 3;
  for (const x of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(x, -16); ctx.lineTo(x * 1.3, 16); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? 4 : 11; ctx.lineTo(24 + Math.cos(a) * r, -24 + Math.sin(a) * r); } ctx.closePath(); ctx.fill();
}

export function buildSeedTextures(scene) {
  DRAW.forEach((draw, k) => withCanvas(scene, `seed-${k}`, draw));
  withCanvas(scene, "seed-6", drawOrb);
  withCanvas(scene, "seed-row", (ctx) => drawShredder(ctx, false));
  withCanvas(scene, "seed-col", (ctx) => drawShredder(ctx, true));
  withCanvas(scene, "seed-bomb", drawBomb);
}
