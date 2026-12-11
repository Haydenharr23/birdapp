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

// ---------- 🎵 Music Hall and 🏰 Castle orbs (the DLC maps) ----------
// Same six orb colours (so the pops' bursts match), each with its own SHAPE inside.
// Still snacks (birds love food!), with one non-food orb per map:
//   music  0 cotton candy · 1 cherries · 2 popcorn · 3 green grapes · 4 nacho chip · 5 🎵 music note
//   castle 0 blueberry tart · 1 apple · 2 bread loaf · 3 pear · 4 cheese wedge · 5 💎 gem

const MUSIC_DRAW = [
  (ctx) => { // blue cotton candy on a paper cone
    ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(8, 8); ctx.lineTo(0, 40); ctx.closePath(); outlined(ctx, "#f6efe0", 3);
    for (const [x, y, r] of [[-14, -6, 16], [14, -6, 16], [0, -22, 18], [0, 0, 16]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = "#6f86e8"; ctx.fill(); }
    ctx.beginPath(); ctx.arc(0, -10, 30, Math.PI * 0.95, Math.PI * 2.05); ctx.lineWidth = 3; ctx.strokeStyle = OUTLINE; ctx.stroke();
    dot(ctx, -10, -18, 4, "#b8c6ff"); dot(ctx, 8, -26, 3, "#b8c6ff");
  },
  (ctx) => { // a pair of cherries
    ctx.strokeStyle = "#4f7a2a"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-14, 8); ctx.quadraticCurveTo(-6, -24, 8, -36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, 4); ctx.quadraticCurveTo(14, -20, 8, -36); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(16, -34, 12, 6, 0.4, 0, Math.PI * 2); outlined(ctx, "#6fb84a", 3);
    for (const [x, y] of [[-16, 18], [16, 14]]) { ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); outlined(ctx, "#d0263f"); dot(ctx, x - 6, y - 6, 4, "#ff9fb0"); }
  },
  (ctx) => { // a striped popcorn box
    ctx.beginPath(); ctx.moveTo(-24, -4); ctx.lineTo(24, -4); ctx.lineTo(18, 38); ctx.lineTo(-18, 38); ctx.closePath(); outlined(ctx, "#ffffff");
    ctx.fillStyle = "#e0304a"; for (const x of [-14, 0, 14]) { ctx.beginPath(); ctx.moveTo(x - 4, -4); ctx.lineTo(x + 4, -4); ctx.lineTo(x * 0.75 + 3, 38); ctx.lineTo(x * 0.75 - 3, 38); ctx.closePath(); ctx.fill(); }
    for (const [x, y] of [[-18, -10], [-6, -16], [6, -12], [18, -10], [0, -26], [-12, -26], [12, -24]]) { ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); outlined(ctx, "#fff6d0", 2.5); }
  },
  (ctx) => { // a bunch of green grapes
    for (const [x, y] of [[-16, -12], [0, -14], [16, -12], [-8, 2], [8, 2], [0, 18], [-14, 14], [14, 14], [0, 32]]) { ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); outlined(ctx, "#8cc65a", 3); dot(ctx, x - 3, y - 3, 2.5, "#d8f5b8"); }
    ctx.strokeStyle = "#6e4524"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(4, -38); ctx.stroke();
  },
  (ctx) => { // a nacho chip with a little cheese
    ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(34, 28); ctx.lineTo(-34, 28); ctx.closePath(); outlined(ctx, "#f0b03a");
    ctx.beginPath(); ctx.moveTo(-16, -2); ctx.quadraticCurveTo(0, 8, 16, -2); ctx.lineTo(12, 12); ctx.quadraticCurveTo(0, 18, -12, 12); ctx.closePath(); ctx.fillStyle = "#ffd84a"; ctx.fill();
    for (const [x, y] of [[-14, 18], [10, 20], [0, -12]]) dot(ctx, x, y, 2.5, "#c87a1a");
  },
  (ctx) => { // the non-food orb: a pair of eighth notes
    ctx.beginPath(); ctx.ellipse(-16, 20, 13, 10, -0.4, 0, Math.PI * 2); outlined(ctx, "#8a1a6a");
    ctx.beginPath(); ctx.ellipse(18, 12, 13, 10, -0.4, 0, Math.PI * 2); outlined(ctx, "#8a1a6a");
    ctx.beginPath(); ctx.moveTo(-6, 18); ctx.lineTo(-6, -28); ctx.lineTo(28, -36); ctx.lineTo(28, 10); ctx.lineTo(22, 10); ctx.lineTo(22, -26); ctx.lineTo(0, -21); ctx.lineTo(0, 18); ctx.closePath();
    outlined(ctx, "#8a1a6a", 3);
  },
];

const CASTLE_DRAW = [
  (ctx) => { // a blueberry tart
    ctx.beginPath(); ctx.ellipse(0, 8, 36, 22, 0, 0, Math.PI * 2); outlined(ctx, "#e0b070");
    ctx.beginPath(); ctx.ellipse(0, 4, 28, 15, 0, 0, Math.PI * 2); ctx.fillStyle = "#3a3a9a"; ctx.fill();
    for (const [x, y] of [[-14, 2], [0, -2], [14, 2], [-6, 10], [8, 10]]) dot(ctx, x, y, 5, "#5a6ad8");
    ctx.strokeStyle = "#c08a4a"; ctx.lineWidth = 2; for (let k = -24; k <= 24; k += 8) { ctx.beginPath(); ctx.moveTo(k, 22); ctx.lineTo(k, 28); ctx.stroke(); }
  },
  (ctx) => { // a red apple with a leaf
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.bezierCurveTo(-40, -36, -44, 30, -8, 34); ctx.quadraticCurveTo(0, 30, 8, 34); ctx.bezierCurveTo(44, 30, 40, -36, 0, -20); ctx.closePath();
    outlined(ctx, "#d0263f");
    ctx.beginPath(); ctx.roundRect(-3, -36, 6, 18, 3); outlined(ctx, "#6e4524", 2);
    ctx.beginPath(); ctx.ellipse(14, -30, 12, 6, -0.5, 0, Math.PI * 2); outlined(ctx, "#5f9a3a", 3);
  },
  (ctx) => { // a crusty bread loaf
    ctx.beginPath(); ctx.ellipse(0, 4, 38, 24, 0, 0, Math.PI * 2); outlined(ctx, "#d8a050");
    ctx.strokeStyle = "#f6dca0"; ctx.lineWidth = 4;
    for (const x of [-18, 0, 18]) { ctx.beginPath(); ctx.moveTo(x - 6, -8); ctx.lineTo(x + 6, 12); ctx.stroke(); }
  },
  (ctx) => { // a green pear
    ctx.beginPath(); ctx.moveTo(0, -30); ctx.bezierCurveTo(-14, -30, -12, -6, -24, 10); ctx.bezierCurveTo(-34, 30, -16, 40, 0, 40); ctx.bezierCurveTo(16, 40, 34, 30, 24, 10); ctx.bezierCurveTo(12, -6, 14, -30, 0, -30); ctx.closePath();
    outlined(ctx, "#9ccc4a");
    ctx.beginPath(); ctx.roundRect(-2, -42, 5, 14, 2); outlined(ctx, "#6e4524", 2);
    ctx.beginPath(); ctx.ellipse(-12, 16, 5, 10, 0.3, 0, Math.PI * 2); ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.fill();
  },
  (ctx) => { // a wedge of cheese
    ctx.beginPath(); ctx.moveTo(-34, 22); ctx.lineTo(34, 22); ctx.lineTo(34, -6); ctx.lineTo(-34, 4); ctx.closePath(); outlined(ctx, "#f0b83a");
    ctx.beginPath(); ctx.moveTo(-34, 4); ctx.lineTo(34, -6); ctx.lineTo(20, -24); ctx.closePath(); outlined(ctx, "#ffd870");
    for (const [x, y, r] of [[-14, 12, 5], [10, 8, 4], [24, 14, 3], [12, -10, 3]]) dot(ctx, x, y, r, "#d8962a");
  },
  (ctx) => { // the non-food orb: a cut gem
    ctx.beginPath(); ctx.moveTo(-34, -10); ctx.lineTo(-18, -30); ctx.lineTo(18, -30); ctx.lineTo(34, -10); ctx.lineTo(0, 36); ctx.closePath();
    outlined(ctx, "#d6339a");
    ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-34, -10); ctx.lineTo(34, -10); ctx.moveTo(-10, -10); ctx.lineTo(0, 36); ctx.lineTo(10, -10); ctx.moveTo(-18, -30); ctx.lineTo(-10, -10); ctx.moveTo(18, -30); ctx.lineTo(10, -10); ctx.stroke();
  },
];

/** The DLC maps' orbs: theme "music" or "castle". Returns the texture prefix ("mfruit-" / "cfruit-"), or "fruit-". */
export function buildThemedFruitTextures(scene, theme) {
  const draws = theme === "music" ? MUSIC_DRAW : theme === "castle" ? CASTLE_DRAW : null;
  if (!draws) return "fruit-";
  const prefix = theme === "music" ? "mfruit-" : "cfruit-";
  draws.forEach((draw, i) => withCanvas(scene, `${prefix}${i}`, (ctx) => { orb(ctx, ORB[i]); draw(ctx); shine(ctx); }));
  return prefix;
}
