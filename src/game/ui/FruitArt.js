// Bubble Bird Pop artwork, drawn in code once at startup: "fruit-0" … "fruit-5",
// glossy orbs with a bird-safe fruit inside (see FRUITS in logic/BubbleBirdPop.js).
// Every fruit has its own SHAPE as well as its own colour, so they can be told
// apart without colour:
//   0 blueberry    round berry with a five-point crown
//   1 strawberry   heart shape with seeds and a leafy top
//   2 banana slice cream disc with a little star of seeds in the middle
//   3 kiwi slice   green disc, pale core, ring of black seeds
//   4 mango cube   rounded golden square, criss-cross scored
//   5 dragonfruit  magenta oval with green flame-scales and a speckled white middle

const SIZE = 128;
const OUTLINE = "rgba(40, 28, 20, 0.85)";

const ORB = [
  ["#dfe4ff", "#7f8fe0"], // blueberry
  ["#ffd9e2", "#e86a86"], // strawberry
  ["#fff6d8", "#e8cf7a"], // banana
  ["#e2f5d2", "#86c25a"], // kiwi
  ["#ffe8c2", "#f0a83a"], // mango
  ["#ffd8f0", "#d65aa8"], // dragonfruit
];

function withCanvas(scene, key, draw) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, SIZE, SIZE);
  const ctx = tex.getContext();
  ctx.translate(SIZE / 2, SIZE / 2);
  draw(ctx);
  tex.refresh();
}

function orb(ctx, [inner, outer]) {
  const g = ctx.createRadialGradient(-18, -22, 6, 0, 0, 62);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.25, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
}

function shine(ctx) {
  ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
  ctx.beginPath();
  ctx.ellipse(-26, -34, 15, 8, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

function outlined(ctx, fill, width = 4) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = width;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
}

function dot(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

const DRAW = [
  // Blueberry
  (ctx) => {
    ctx.beginPath();
    ctx.arc(0, 4, 36, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(-10, -8, 4, 0, 4, 38);
    g.addColorStop(0, "#6f86e8");
    g.addColorStop(1, "#28307a");
    outlined(ctx, g);
    // five-point crown on top
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? 6 : 14;
      ctx.lineTo(Math.cos(a) * rr, -18 + Math.sin(a) * rr * 0.7);
    }
    ctx.closePath();
    outlined(ctx, "#1c2258", 3);
    dot(ctx, -14, -6, 6, "rgba(255,255,255,0.35)");
  },
  // Strawberry (heart)
  (ctx) => {
    ctx.beginPath();
    ctx.moveTo(0, 42);
    ctx.bezierCurveTo(-44, 10, -40, -26, -16, -26);
    ctx.bezierCurveTo(-6, -26, 0, -20, 0, -18);
    ctx.bezierCurveTo(0, -20, 6, -26, 16, -26);
    ctx.bezierCurveTo(40, -26, 44, 10, 0, 42);
    ctx.closePath();
    outlined(ctx, "#e3263f");
    for (const [x, y] of [[-16, -10], [0, -6], [16, -10], [-20, 6], [-6, 10], [8, 10], [20, 6], [-10, 22], [6, 24], [0, 34]])
      { ctx.save(); ctx.translate(x, y); ctx.fillStyle = "#ffe14a"; ctx.beginPath(); ctx.ellipse(0, 0, 2.2, 3.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    // leafy top
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + (i * Math.PI) / 4;
      ctx.moveTo(0, -24);
      ctx.quadraticCurveTo(Math.cos(a) * 14, -24 + Math.sin(a) * 6 - 6, Math.cos(a) * 22, -24 + Math.sin(a) * 10);
    }
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#2f8a2f";
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.fillStyle = "#2f8a2f";
    ctx.fillRect(-3, -40, 6, 14);
  },
  // Banana slice
  (ctx) => {
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    outlined(ctx, "#fff1b8");
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fillStyle = "#fbe7a0";
    ctx.fill();
    // three-arm seed star
    ctx.strokeStyle = "#b08a3a";
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
      ctx.stroke();
      dot(ctx, Math.cos(a) * 14, Math.sin(a) * 14, 3, "#7a5a22");
    }
  },
  // Kiwi slice
  (ctx) => {
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    outlined(ctx, "#8a6a3a");
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fillStyle = "#6fc23a";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fillStyle = "#f2f7d8";
    ctx.fill();
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI * 2) / 14;
      ctx.save();
      ctx.translate(Math.cos(a) * 19, Math.sin(a) * 19);
      ctx.rotate(a);
      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.ellipse(0, 0, 4, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  },
  // Mango cube
  (ctx) => {
    ctx.save();
    ctx.rotate(0.15);
    ctx.beginPath();
    ctx.roundRect(-32, -32, 64, 64, 12);
    const g = ctx.createLinearGradient(-32, -32, 32, 32);
    g.addColorStop(0, "#ffd04a");
    g.addColorStop(1, "#f08a1a");
    outlined(ctx, g);
    ctx.strokeStyle = "rgba(150, 70, 0, 0.6)";
    ctx.lineWidth = 3;
    for (const t of [-11, 11]) {
      ctx.beginPath(); ctx.moveTo(t, -30); ctx.lineTo(t, 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-30, t); ctx.lineTo(30, t); ctx.stroke();
    }
    ctx.restore();
  },
  // Dragonfruit
  (ctx) => {
    ctx.beginPath();
    ctx.ellipse(0, 4, 30, 38, 0, 0, Math.PI * 2);
    outlined(ctx, "#e0217f");
    // green flame scales
    ctx.fillStyle = "#3aa83a";
    for (const [x, y, a] of [[-30, -6, -0.9], [30, -6, 0.9], [-28, 22, -1.6], [28, 22, 1.6], [0, -36, 0]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(-6, 4); ctx.quadraticCurveTo(0, -4, 0, -16); ctx.quadraticCurveTo(2, -4, 6, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // speckled white middle
    ctx.beginPath();
    ctx.ellipse(0, 6, 17, 23, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#fbf6f8";
    ctx.fill();
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, rr = 4 + (i % 4) * 4;
      dot(ctx, Math.cos(a) * rr * 0.8, 6 + Math.sin(a) * rr, 1.6, "#222");
    }
  },
];

export function buildFruitTextures(scene) {
  DRAW.forEach((draw, i) =>
    withCanvas(scene, `fruit-${i}`, (ctx) => {
      orb(ctx, ORB[i]);
      ctx.save();
      ctx.scale(1.12, 1.12);
      draw(ctx);
      ctx.restore();
      shine(ctx);
    })
  );
}
