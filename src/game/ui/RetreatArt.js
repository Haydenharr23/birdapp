// Retreat artwork, drawn in code once (the first time the game opens):
//   "rt-wall"   far wall: wallpaper, a window, picture frames (tiles sideways)
//   "rt-mid"    furniture silhouettes: sofa, plant, armchair, side table (tiles)
//   "rt-floor"  wooden floorboards (tiles)
//   "rt-dish", "rt-ball", "rt-books", "rt-cord", "rt-lamp", "rt-table", "rt-curtain"
//   "rt-hand"   the giant reaching hand
//   "rt-shelf"  the bookshelf sanctuary
//   "rt-feather" a feather (lives)

export const WALL_H = 400;
export const MID_H = 170;

function canvas(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  draw(tex.getContext(), w, h);
  tex.refresh();
}

const OUT = "rgba(50, 35, 25, 0.9)";

function rr(ctx, x, y, w, h, r, fill, stroke = OUT, lw = 2) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

export function buildRetreatTextures(scene, playH, overheadLen) {
  // Far wall (780 wide so it tiles smoothly)
  canvas(scene, "rt-wall", 780, WALL_H, (ctx, w, h) => {
    ctx.fillStyle = "#f6e7cf";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#efd9b8";
    for (let x = 0; x < w; x += 30) ctx.fillRect(x, 0, 12, h);
    // little leaf motif on the wallpaper
    ctx.fillStyle = "rgba(150, 175, 120, 0.35)";
    for (let x = 21; x < w; x += 60) for (let y = 20; y < h; y += 50) {
      ctx.beginPath(); ctx.ellipse(x, y + ((x / 60) % 2) * 25, 4, 7, 0.5, 0, Math.PI * 2); ctx.fill();
    }
    // window with a view of sky and a tree
    rr(ctx, 80, 70, 150, 170, 6, "#9a6a3c");
    rr(ctx, 90, 80, 130, 150, 2, "#bfe3f5", null);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.ellipse(130, 120, 22, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#7cb85a";
    ctx.beginPath(); ctx.arc(190, 200, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#9a6a3c";
    ctx.fillRect(152, 80, 6, 150); ctx.fillRect(90, 152, 130, 6);
    rr(ctx, 70, 236, 170, 12, 3, "#b98a55");
    // picture frames
    rr(ctx, 320, 90, 90, 70, 4, "#c8945a");
    rr(ctx, 330, 100, 70, 50, 2, "#f9d8a8", null);
    ctx.fillStyle = "#e07a5f"; ctx.beginPath(); ctx.arc(365, 125, 13, 0, Math.PI * 2); ctx.fill(); // a bird portrait
    ctx.fillStyle = "#f2d16b"; ctx.beginPath(); ctx.arc(372, 120, 5, 0, Math.PI * 2); ctx.fill();
    rr(ctx, 440, 110, 56, 70, 28, "#8a6a4a");
    rr(ctx, 448, 118, 40, 54, 20, "#d8ecd0", null);
    // wall clock
    ctx.beginPath(); ctx.arc(600, 120, 32, 0, Math.PI * 2); ctx.fillStyle = "#fffaf0"; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = "#6e4524"; ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(600, 120); ctx.lineTo(600, 98); ctx.moveTo(600, 120); ctx.lineTo(616, 128); ctx.stroke();
    // shelf with plants
    rr(ctx, 540, 230, 150, 10, 3, "#9a6a3c");
    rr(ctx, 560, 200, 26, 30, 4, "#d9825b"); ctx.fillStyle = "#5f9a3a";
    ctx.beginPath(); ctx.arc(573, 192, 15, 0, Math.PI * 2); ctx.fill();
    rr(ctx, 620, 206, 36, 24, 3, "#7f8fe0");
    // skirting board
    ctx.fillStyle = "#e3cba5"; ctx.fillRect(0, h - 26, w, 26);
    ctx.fillStyle = "#c9ad85"; ctx.fillRect(0, h - 26, w, 4);
  });

  // Furniture silhouettes (mid layer)
  canvas(scene, "rt-mid", 900, MID_H, (ctx, w, h) => {
    ctx.globalAlpha = 0.55;
    // sofa
    rr(ctx, 40, 50, 260, 80, 24, "#b5838d", null);
    rr(ctx, 20, 80, 50, 70, 18, "#a5737d", null);
    rr(ctx, 270, 80, 50, 70, 18, "#a5737d", null);
    rr(ctx, 60, 110, 220, 40, 10, "#c4939c", null);
    // floor lamp
    ctx.fillStyle = "#6e5a48"; ctx.fillRect(388, 30, 5, h - 30);
    ctx.beginPath(); ctx.moveTo(365, 40); ctx.lineTo(415, 40); ctx.lineTo(405, 5); ctx.lineTo(375, 5); ctx.closePath();
    ctx.fillStyle = "#f2d16b"; ctx.fill();
    // big plant
    rr(ctx, 480, 110, 50, 60, 8, "#c97b4a", null);
    ctx.fillStyle = "#5f9a3a";
    for (let i = 0; i < 7; i++) {
      ctx.beginPath(); ctx.ellipse(505 + Math.cos(i) * 22, 80 - (i % 3) * 18, 12, 30, i - 3, 0, Math.PI * 2); ctx.fill();
    }
    // armchair
    rr(ctx, 620, 60, 140, 90, 26, "#8fb8a8", null);
    rr(ctx, 640, 105, 100, 45, 10, "#a2cbbb", null);
    // side table with a cage (Heather's home!)
    ctx.fillStyle = "#7a5a3a"; ctx.fillRect(810, 100, 70, 10); ctx.fillRect(815, 110, 6, 60); ctx.fillRect(868, 110, 6, 60);
    ctx.strokeStyle = "#7a6a52"; ctx.lineWidth = 2;
    for (let x = 820; x <= 870; x += 8) { ctx.beginPath(); ctx.moveTo(x, 100); ctx.lineTo(x, 50); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(845, 50, 26, 12, 0, Math.PI, 0); ctx.stroke();
    ctx.globalAlpha = 1;
  });

  // Floorboards
  canvas(scene, "rt-floor", 240, 80, (ctx, w, h) => {
    ctx.fillStyle = "#c08a55"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#b07a48";
    for (let y = 0; y < h; y += 20) ctx.fillRect(0, y, w, 2);
    ctx.fillStyle = "#9a6a3c";
    for (let row = 0; row < 4; row++) ctx.fillRect(((row * 70) % w) + 20, row * 20, 2, 20);
    ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.fillRect(0, 0, w, 3);
  });

  // ---- obstacles (drawn so their bottom edge = the floor, or their bottom = the overhang) ----
  canvas(scene, "rt-dish", 40, 20, (ctx) => {
    ctx.beginPath(); ctx.moveTo(1, 3); ctx.lineTo(39, 3); ctx.lineTo(33, 19); ctx.lineTo(7, 19); ctx.closePath();
    ctx.fillStyle = "#4a7fd0"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = "#a8dcff"; ctx.beginPath(); ctx.ellipse(20, 4, 17, 3, 0, 0, Math.PI * 2); ctx.fill();
  });
  canvas(scene, "rt-ball", 32, 32, (ctx) => {
    ctx.beginPath(); ctx.arc(16, 16, 14, 0, Math.PI * 2); ctx.fillStyle = "#f2d16b"; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = "#e0735a"; ctx.fillRect(0, 10, 32, 6);
    ctx.fillStyle = "#4a7fd0"; ctx.fillRect(13, 0, 6, 32);
    ctx.restore();
    ctx.beginPath(); ctx.arc(16, 16, 14, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.beginPath(); ctx.arc(11, 10, 3, 0, Math.PI * 2); ctx.fill();
  });
  canvas(scene, "rt-books", 34, 42, (ctx) => {
    rr(ctx, 1, 29, 32, 12, 2, "#c0504d");
    rr(ctx, 4, 16, 27, 13, 2, "#4f81bd");
    rr(ctx, 2, 3, 30, 13, 2, "#9bbb59");
    ctx.fillStyle = "#f6efdc"; ctx.fillRect(30, 31, 2, 8); ctx.fillRect(28, 18, 2, 9); ctx.fillRect(29, 5, 2, 9);
  });
  canvas(scene, "rt-cord", 66, 12, (ctx) => {
    ctx.beginPath(); ctx.moveTo(0, 8);
    for (let x = 0; x <= 52; x += 4) ctx.lineTo(x, 7 + Math.sin(x / 5) * 3);
    ctx.lineWidth = 4; ctx.strokeStyle = "#2b2b2b"; ctx.lineCap = "round"; ctx.stroke();
    rr(ctx, 50, 2, 14, 9, 2, "#f0f0f0");
    ctx.fillStyle = "#888"; ctx.fillRect(63, 4, 3, 2); ctx.fillRect(63, 8, 3, 2);
  });
  // Overhead obstacles hang from the top of the room down to the overhang
  canvas(scene, "rt-lamp", 40, overheadLen, (ctx, w, h) => {
    ctx.fillStyle = "#3a3226"; ctx.fillRect(19, 0, 2, h - 26);
    ctx.beginPath(); ctx.moveTo(2, h - 2); ctx.lineTo(38, h - 2); ctx.lineTo(28, h - 28); ctx.lineTo(12, h - 28); ctx.closePath();
    ctx.fillStyle = "#e8a33a"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = "#fff6c0"; ctx.beginPath(); ctx.ellipse(20, h - 2, 10, 3, 0, 0, Math.PI * 2); ctx.fill();
  });
  canvas(scene, "rt-curtain", 56, overheadLen, (ctx, w, h) => {
    ctx.fillStyle = "#6e4524"; ctx.fillRect(0, 0, w, 6);
    ctx.beginPath(); ctx.moveTo(2, 6);
    ctx.lineTo(54, 6);
    for (let x = 54; x >= 2; x -= 13) ctx.quadraticCurveTo(x - 6, h + 4, x - 13, h - 4);
    ctx.closePath();
    ctx.fillStyle = "#c06c84"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.strokeStyle = "rgba(80, 20, 40, 0.35)";
    for (let x = 10; x < w; x += 13) { ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, h - 6); ctx.stroke(); }
  });
  // Coffee table: the slab's underside is the overhang; a tall vase of flowers on top
  canvas(scene, "rt-table", 100, 170, (ctx, w, h) => {
    ctx.fillStyle = "#5a3a1e";
    ctx.fillRect(84, h - 2, 6, 2);
    rr(ctx, 2, h - 18, 96, 16, 4, "#8a5a32");
    ctx.fillStyle = "#a8743f"; ctx.fillRect(4, h - 18, 92, 4);
    // vase + flowers
    rr(ctx, 38, h - 70, 24, 52, 10, "#7f8fe0");
    ctx.strokeStyle = "#4f8a3a"; ctx.lineWidth = 3;
    for (const [x, y] of [[30, 30], [50, 12], [70, 26], [42, 50], [62, 48]]) {
      ctx.beginPath(); ctx.moveTo(50, h - 68); ctx.lineTo(x, y + 14); ctx.stroke();
    }
    for (const [x, y, c] of [[30, 30, "#f2a0b8"], [50, 12, "#f2d16b"], [70, 26, "#e0735a"], [42, 50, "#ffffff"], [62, 48, "#c9a0f2"]]) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y + 10, 9, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = OUT; ctx.stroke();
    }
  });

  // The giant hand reaching from the left (fingertips at the right edge)
  canvas(scene, "rt-hand", 260, 170, (ctx) => {
    const skin = "#f1c6a5";
    const line = "rgba(120, 70, 50, 0.9)";
    ctx.lineWidth = 3; ctx.strokeStyle = line;
    // sleeve
    rr(ctx, 0, 52, 90, 76, 12, "#6c8fc7", line, 3);
    ctx.fillStyle = "#5a7db5"; ctx.fillRect(80, 54, 10, 72);
    // palm
    ctx.beginPath(); ctx.roundRect(84, 46, 90, 86, 30); ctx.fillStyle = skin; ctx.fill(); ctx.stroke();
    // fingers (reaching right, slightly curled)
    const fingers = [[50, 22], [72, 28], [94, 26], [114, 20]];
    fingers.forEach(([y, len], i) => {
      ctx.beginPath(); ctx.roundRect(160, y - 4 + i * 2, 50 + len, 18, 9); ctx.fillStyle = skin; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f8ddd0"; ctx.beginPath(); ctx.ellipse(160 + 50 + len - 8, y + 5 + i * 2, 5, 4, 0, 0, Math.PI * 2); ctx.fill();
    });
    // thumb
    ctx.beginPath(); ctx.roundRect(120, 118, 58, 20, 10); ctx.fillStyle = skin; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(160, 100, 80, 0.5)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(130, 90, 26, -0.6, 0.6); ctx.stroke();
  });

  // Bookshelf sanctuary
  canvas(scene, "rt-shelf", 130, 280, (ctx, w, h) => {
    rr(ctx, 2, 2, w - 4, h - 4, 6, "#7a4e2a", OUT, 3);
    rr(ctx, 10, 10, w - 20, h - 20, 3, "#5a3a1e", null);
    const colors = ["#c0504d", "#4f81bd", "#9bbb59", "#f2d16b", "#8064a2", "#f79646", "#4bacc6"];
    for (let s = 0; s < 4; s++) {
      const y = 10 + s * 65;
      ctx.fillStyle = "#8a5a32"; ctx.fillRect(10, y + 58, w - 20, 7);
      if (s === 2) {
        // a cozy nest spot with a little heart
        ctx.fillStyle = "#c9a26b"; ctx.beginPath(); ctx.ellipse(w / 2, y + 52, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#e0735a"; ctx.font = "22px sans-serif"; ctx.textAlign = "center"; ctx.fillText("♥", w / 2, y + 30);
        continue;
      }
      let x = 14;
      let k = s * 3;
      while (x < w - 22) {
        const bw = 9 + ((k * 7) % 8);
        const bh = 38 + ((k * 13) % 18);
        ctx.fillStyle = colors[k % colors.length];
        ctx.fillRect(x, y + 58 - bh, bw, bh);
        x += bw + 1; k++;
      }
    }
  });

  canvas(scene, "rt-feather", 30, 30, (ctx) => {
    ctx.translate(15, 15); ctx.rotate(-0.7);
    ctx.beginPath(); ctx.ellipse(0, 0, 6, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f2a0b8"; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 15); ctx.strokeStyle = "#7a5a4a"; ctx.stroke();
  });
}

// ---------- supporter maps (ui/Maps.js): the same layers, re-drawn ----------
//   "rt-wall-garden" / "rt-mid-garden" / "rt-floor-garden"       outside in the garden
//   "rt-wall-midnight" / "rt-mid-midnight" / "rt-floor-midnight" the house at night

const star = (ctx, x, y, r, color) => {
  ctx.fillStyle = color; ctx.beginPath();
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2; const rr2 = k % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
  ctx.closePath(); ctx.fill();
};
const flower = (ctx, x, y, r, petal, middle = "#f2d16b") => {
  ctx.fillStyle = petal;
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.75, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = middle; ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0, Math.PI * 2); ctx.fill();
};

export function buildRetreatMapTextures(scene, overheadLen) {
  buildRetreatMapObstacles(scene, overheadLen);
  // ---- the Garden ----
  canvas(scene, "rt-wall-garden", 780, WALL_H, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#9fd4f2"); sky.addColorStop(1, "#e4f4fb");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    // the sun and clouds
    ctx.fillStyle = "#fff3a8"; ctx.beginPath(); ctx.arc(640, 80, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    for (const [x, y, s] of [[120, 70, 1], [380, 110, 0.8], [560, 50, 0.7]]) {
      for (const [dx, dy, r] of [[0, 0, 24], [24, 6, 18], [-24, 6, 18], [10, -12, 16]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill(); }
    }
    // rolling hills
    ctx.fillStyle = "#a9d98a";
    ctx.beginPath(); ctx.moveTo(0, 270);
    for (let x = 0; x <= w; x += 10) ctx.lineTo(x, 262 + Math.sin((x / w) * Math.PI * 4) * 18);
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
    // a far-off tree
    ctx.fillStyle = "#7a5a3a"; ctx.fillRect(266, 196, 10, 70);
    ctx.fillStyle = "#6fb050"; ctx.beginPath(); ctx.arc(271, 186, 36, 0, Math.PI * 2); ctx.fill();
    // the picket fence
    for (let x = 4; x < w; x += 26) {
      ctx.beginPath(); ctx.moveTo(x, h - 26); ctx.lineTo(x, 292); ctx.lineTo(x + 9, 280); ctx.lineTo(x + 18, 292); ctx.lineTo(x + 18, h - 26); ctx.closePath();
      ctx.fillStyle = "#fffaf0"; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(90,70,50,0.5)"; ctx.stroke();
    }
    ctx.fillStyle = "#f3eadb"; ctx.fillRect(0, 312, w, 9); ctx.fillRect(0, 350, w, 9);
    // flowers along the fence
    const petals = ["#f2a0b8", "#f6d36b", "#c9a0f2", "#ffffff", "#f08a6a"];
    for (let x = 14, k = 0; x < w; x += 34, k++) {
      ctx.strokeStyle = "#4f8a3a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, h - 26); ctx.lineTo(x, h - 52 - (k % 3) * 8); ctx.stroke();
      flower(ctx, x, h - 54 - (k % 3) * 8, 6, petals[k % petals.length]);
    }
    // the grass edge
    ctx.fillStyle = "#7cc25a"; ctx.fillRect(0, h - 26, w, 26);
    ctx.fillStyle = "#68ad48"; ctx.fillRect(0, h - 26, w, 4);
  });
  canvas(scene, "rt-mid-garden", 900, MID_H, (ctx, w, h) => {
    ctx.globalAlpha = 0.6;
    // a bench
    ctx.fillStyle = "#a8743f"; ctx.fillRect(40, 70, 220, 14); ctx.fillRect(40, 100, 220, 14);
    ctx.fillStyle = "#7a5a3a"; ctx.fillRect(56, 84, 10, 86); ctx.fillRect(234, 84, 10, 86); ctx.fillRect(56, 40, 8, 44); ctx.fillRect(236, 40, 8, 44);
    // a bird bath
    ctx.fillStyle = "#c9cdd4"; ctx.fillRect(380, 80, 22, 90);
    ctx.beginPath(); ctx.ellipse(391, 76, 50, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#9fd4f2"; ctx.beginPath(); ctx.ellipse(391, 72, 40, 8, 0, 0, Math.PI * 2); ctx.fill();
    // sunflowers
    for (const [x, top] of [[510, 20], [548, 40], [586, 14]]) {
      ctx.strokeStyle = "#4f8a3a"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x, top + 20); ctx.stroke();
      flower(ctx, x, top + 18, 13, "#f5c518", "#7a4e2a");
    }
    // a hedge
    ctx.fillStyle = "#4f9a3a";
    for (let x = 650; x < 880; x += 34) { ctx.beginPath(); ctx.arc(x, 110, 40, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillRect(620, 110, 270, 60);
    ctx.globalAlpha = 1;
  });
  canvas(scene, "rt-floor-garden", 240, 80, (ctx, w, h) => {
    ctx.fillStyle = "#7cc25a"; ctx.fillRect(0, 0, w, h);
    // stepping stones on the grass
    ctx.fillStyle = "#c9c2b4";
    for (const [x, y] of [[30, 30], [110, 46], [190, 28]]) { ctx.beginPath(); ctx.ellipse(x, y, 30, 13, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = "#5f9a3a"; ctx.lineWidth = 2;
    for (let x = 6; x < w; x += 12) { ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + 3, h - 10 - (x % 7)); ctx.stroke(); }
    ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fillRect(0, 0, w, 3);
  });

  // ---- Midnight ----
  canvas(scene, "rt-wall-midnight", 780, WALL_H, (ctx, w, h) => {
    ctx.fillStyle = "#2a2f5a"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#323866";
    for (let x = 0; x < w; x += 30) ctx.fillRect(x, 0, 12, h);
    for (let x = 18; x < w; x += 60) for (let y = 24; y < h - 40; y += 54) star(ctx, x, y + ((x / 60) % 2) * 27, 4, "rgba(242,209,107,0.35)");
    // the window: a starry sky and a big moon
    rr(ctx, 80, 70, 150, 170, 6, "#4a3a5a");
    rr(ctx, 90, 80, 130, 150, 2, "#121636", null);
    ctx.fillStyle = "#fdf3c4"; ctx.beginPath(); ctx.arc(175, 120, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#121636"; ctx.beginPath(); ctx.arc(186, 113, 19, 0, Math.PI * 2); ctx.fill();
    for (const [x, y] of [[105, 100], [130, 150], [110, 200], [200, 190], [160, 210], [140, 95]]) star(ctx, x, y, 3, "#ffffff");
    ctx.fillStyle = "#4a3a5a"; ctx.fillRect(152, 80, 6, 150); ctx.fillRect(90, 152, 130, 6);
    rr(ctx, 70, 236, 170, 12, 3, "#5a4a6a");
    // frames, the clock and a glowing night-light
    rr(ctx, 320, 90, 90, 70, 4, "#6a5a7a"); rr(ctx, 330, 100, 70, 50, 2, "#3a4070", null);
    star(ctx, 365, 125, 12, "#f2d16b");
    rr(ctx, 440, 110, 56, 70, 28, "#5a4a6a"); rr(ctx, 448, 118, 40, 54, 20, "#3a4a6a", null);
    ctx.beginPath(); ctx.arc(600, 120, 32, 0, Math.PI * 2); ctx.fillStyle = "#e8e2f0"; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = "#5a4a6a"; ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(600, 120); ctx.lineTo(600, 96); ctx.moveTo(600, 120); ctx.lineTo(604, 98); ctx.stroke(); // nearly midnight
    const glow = ctx.createRadialGradient(640, 300, 4, 640, 300, 60);
    glow.addColorStop(0, "rgba(255,226,140,0.7)"); glow.addColorStop(1, "rgba(255,226,140,0)");
    ctx.fillStyle = glow; ctx.fillRect(560, 230, 160, 140);
    rr(ctx, 628, 288, 24, 24, 8, "#ffe28c", null);
    ctx.fillStyle = "#1e2246"; ctx.fillRect(0, h - 26, w, 26);
    ctx.fillStyle = "#3a3f70"; ctx.fillRect(0, h - 26, w, 4);
  });
  canvas(scene, "rt-mid-midnight", 900, MID_H, (ctx, w, h) => {
    ctx.globalAlpha = 0.7;
    rr(ctx, 40, 50, 260, 80, 24, "#4a4078", null);
    rr(ctx, 20, 80, 50, 70, 18, "#3e3668", null);
    rr(ctx, 270, 80, 50, 70, 18, "#3e3668", null);
    rr(ctx, 60, 110, 220, 40, 10, "#554a88", null);
    // the lamp, glowing
    ctx.fillStyle = "#2a2440"; ctx.fillRect(388, 30, 5, h - 30);
    const glow = ctx.createRadialGradient(390, 26, 4, 390, 26, 70);
    glow.addColorStop(0, "rgba(255,226,140,0.8)"); glow.addColorStop(1, "rgba(255,226,140,0)");
    ctx.fillStyle = glow; ctx.fillRect(310, 0, 160, 110);
    ctx.beginPath(); ctx.moveTo(365, 40); ctx.lineTo(415, 40); ctx.lineTo(405, 5); ctx.lineTo(375, 5); ctx.closePath();
    ctx.fillStyle = "#ffe28c"; ctx.fill();
    rr(ctx, 480, 110, 50, 60, 8, "#5a3a5a", null);
    ctx.fillStyle = "#2f5a4a";
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(505 + Math.cos(i) * 22, 80 - (i % 3) * 18, 12, 30, i - 3, 0, Math.PI * 2); ctx.fill(); }
    rr(ctx, 620, 60, 140, 90, 26, "#3e5a70", null);
    rr(ctx, 640, 105, 100, 45, 10, "#4a6a80", null);
    // Heather's cage, covered for the night
    ctx.fillStyle = "#2a2440"; ctx.fillRect(810, 100, 70, 10); ctx.fillRect(815, 110, 6, 60); ctx.fillRect(868, 110, 6, 60);
    ctx.fillStyle = "#6a4a8a"; ctx.beginPath(); ctx.moveTo(812, 100); ctx.quadraticCurveTo(845, 20, 878, 100); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
  });
  canvas(scene, "rt-floor-midnight", 240, 80, (ctx, w, h) => {
    ctx.fillStyle = "#5a4a5a"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#4a3a4a";
    for (let y = 0; y < h; y += 20) ctx.fillRect(0, y, w, 2);
    ctx.fillStyle = "#3a2a3a";
    for (let row = 0; row < 4; row++) ctx.fillRect(((row * 70) % w) + 20, row * 20, 2, 20);
    ctx.fillStyle = "rgba(200,210,255,0.12)"; ctx.fillRect(0, 0, w, 3); // moonlight on the boards
  });
}

// ---------- each map's own obstacles (same sizes as the house ones, so the hitboxes match) ----------
//   garden:   flower pot, apple, watering can, hose, bird feeder, vines, picnic table
//   midnight: slipper, ball of yarn, pillows, fairy lights, star lantern, starry curtain, nightstand
const glow = (ctx, x, y, r, color) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
};

function buildRetreatMapObstacles(scene, overheadLen) {
  // ---- the Garden ----
  canvas(scene, "rt-dish-garden", 40, 20, (ctx) => { // a flower pot with a little seedling
    ctx.strokeStyle = "#4f8a3a"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(20, 6); ctx.lineTo(20, 1); ctx.stroke();
    ctx.fillStyle = "#6fbf4a"; ctx.beginPath(); ctx.ellipse(16, 2, 4, 2, -0.4, 0, Math.PI * 2); ctx.ellipse(24, 2, 4, 2, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(5, 7); ctx.lineTo(35, 7); ctx.lineTo(31, 19); ctx.lineTo(9, 19); ctx.closePath();
    ctx.fillStyle = "#d0703f"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    rr(ctx, 2, 4, 36, 5, 2, "#e08a55");
  });
  canvas(scene, "rt-ball-garden", 32, 32, (ctx) => { // a rolling apple
    ctx.beginPath(); ctx.arc(11, 17, 11, 0, Math.PI * 2); ctx.arc(21, 17, 11, 0, Math.PI * 2);
    ctx.fillStyle = "#d8403a"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = "#d8403a"; ctx.fillRect(10, 9, 12, 18);
    ctx.strokeStyle = "#5a3a1e"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(16, 9); ctx.lineTo(17, 2); ctx.stroke();
    ctx.fillStyle = "#6fbf4a"; ctx.beginPath(); ctx.ellipse(22, 4, 5, 2.5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.beginPath(); ctx.arc(9, 13, 3, 0, Math.PI * 2); ctx.fill();
  });
  canvas(scene, "rt-books-garden", 34, 42, (ctx) => { // a watering can
    ctx.strokeStyle = OUT; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(22, 26); ctx.lineTo(32, 12); ctx.lineWidth = 4; ctx.strokeStyle = "#3f8f8a"; ctx.stroke(); // spout
    rr(ctx, 29, 8, 5, 6, 1, "#3f8f8a");
    ctx.beginPath(); ctx.arc(14, 14, 8, Math.PI, 0); ctx.lineWidth = 3; ctx.strokeStyle = "#2f6f6a"; ctx.stroke(); // handle
    rr(ctx, 2, 14, 24, 27, 4, "#4fb0a8");
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(5, 17, 4, 20);
    ctx.fillStyle = "#a8dcff"; for (const [x, y] of [[33, 18], [31, 22]]) { ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fill(); }
  });
  canvas(scene, "rt-cord-garden", 66, 12, (ctx) => { // a garden hose and its nozzle
    ctx.beginPath(); ctx.moveTo(0, 8);
    for (let x = 0; x <= 50; x += 4) ctx.lineTo(x, 7 + Math.sin(x / 6) * 3);
    ctx.lineWidth = 5; ctx.strokeStyle = "#3f9a3a"; ctx.lineCap = "round"; ctx.stroke();
    rr(ctx, 48, 3, 8, 8, 2, "#e8c040");
    rr(ctx, 55, 4, 10, 6, 2, "#c0c0c0");
  });
  canvas(scene, "rt-lamp-garden", 40, overheadLen, (ctx, w, h) => { // a hanging bird feeder
    ctx.fillStyle = "#8a6a3a"; ctx.fillRect(19, 0, 2, h - 34);
    ctx.beginPath(); ctx.moveTo(0, h - 22); ctx.lineTo(20, h - 36); ctx.lineTo(40, h - 22); ctx.closePath();
    ctx.fillStyle = "#c0504d"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    rr(ctx, 7, h - 22, 26, 16, 2, "#e8c890");
    ctx.fillStyle = "#3a2a1a"; ctx.beginPath(); ctx.arc(20, h - 14, 4, 0, Math.PI * 2); ctx.fill();
    rr(ctx, 3, h - 6, 34, 5, 2, "#a8743f");
    ctx.fillStyle = "#d8b060"; for (const x of [9, 14, 27, 31]) { ctx.beginPath(); ctx.arc(x, h - 7, 1.5, 0, Math.PI * 2); ctx.fill(); }
  });
  canvas(scene, "rt-curtain-garden", 56, overheadLen, (ctx, w, h) => { // vines hanging from a branch
    rr(ctx, 0, 0, w, 8, 4, "#7a5a32");
    for (let k = 0; k < 5; k++) {
      const x = 6 + k * 11, end = h - 2 - (k % 2) * 8;
      ctx.strokeStyle = "#3f7a2a"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x, 6); ctx.quadraticCurveTo(x + (k % 2 ? 4 : -4), end / 2, x, end); ctx.stroke();
      for (let y = 14; y < end; y += 12) {
        ctx.fillStyle = (y / 12 + k) % 2 < 1 ? "#6fbf4a" : "#4f9a3a";
        ctx.beginPath(); ctx.ellipse(x + ((y / 12) % 2 < 1 ? 4 : -4), y, 5, 3, (y / 12) % 2 < 1 ? 0.6 : -0.6, 0, Math.PI * 2); ctx.fill();
      }
      flower(ctx, x, end, 2.5, k % 2 ? "#f2a0b8" : "#ffffff");
    }
  });
  canvas(scene, "rt-table-garden", 100, 170, (ctx, w, h) => { // a picnic table with a pie and a basket
    rr(ctx, 2, h - 18, 96, 16, 3, "#b88a52");
    ctx.strokeStyle = "rgba(90,58,30,0.5)"; ctx.lineWidth = 1.5;
    for (const x of [26, 50, 74]) { ctx.beginPath(); ctx.moveTo(x, h - 17); ctx.lineTo(x, h - 3); ctx.stroke(); }
    // checked cloth
    ctx.fillStyle = "#ffffff"; ctx.fillRect(10, h - 22, 80, 6);
    ctx.fillStyle = "#e0505a"; for (let x = 10; x < 90; x += 8) ctx.fillRect(x, h - 22, 4, 6);
    // a pie
    ctx.fillStyle = "#e8b060"; ctx.beginPath(); ctx.ellipse(30, h - 26, 16, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.strokeStyle = "#b8803a"; ctx.lineWidth = 1.5; for (const x of [22, 30, 38]) { ctx.beginPath(); ctx.moveTo(x, h - 31); ctx.lineTo(x, h - 21); ctx.stroke(); }
    // a picnic basket
    rr(ctx, 54, h - 46, 32, 24, 4, "#c89050");
    ctx.strokeStyle = "rgba(90,58,30,0.6)"; ctx.lineWidth = 1;
    for (let y = h - 42; y < h - 22; y += 5) { ctx.beginPath(); ctx.moveTo(55, y); ctx.lineTo(85, y); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(70, h - 46, 12, Math.PI, 0); ctx.lineWidth = 3; ctx.strokeStyle = "#9a6a32"; ctx.stroke();
    flower(ctx, 62, h - 50, 4, "#f2d16b", "#e0735a");
  });

  // ---- Midnight ----
  canvas(scene, "rt-dish-midnight", 40, 20, (ctx) => { // a fuzzy slipper
    ctx.beginPath(); ctx.moveTo(2, 18); ctx.quadraticCurveTo(0, 6, 12, 6); ctx.lineTo(28, 8); ctx.quadraticCurveTo(39, 10, 38, 18); ctx.closePath();
    ctx.fillStyle = "#c9a0f2"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = "#f6efff"; ctx.beginPath(); ctx.ellipse(13, 8, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(31, 9, 4, 0, Math.PI * 2); ctx.fill(); // pompom
    rr(ctx, 1, 16, 38, 3, 1, "#7a5aa0", null);
  });
  canvas(scene, "rt-ball-midnight", 32, 32, (ctx) => { // a ball of yarn
    ctx.beginPath(); ctx.arc(16, 16, 14, 0, Math.PI * 2); ctx.fillStyle = "#5a8ae0"; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = "#8ab4ff"; ctx.lineWidth = 1.5;
    for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.ellipse(16 + k * 4, 16, 6, 16, 0.5, 0, Math.PI * 2); ctx.stroke(); }
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(0, 16 + k * 6); ctx.lineTo(32, 10 + k * 6); ctx.stroke(); }
    ctx.restore();
    ctx.beginPath(); ctx.arc(16, 16, 14, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
  });
  canvas(scene, "rt-books-midnight", 34, 42, (ctx) => { // a pile of pillows
    rr(ctx, 1, 28, 32, 13, 6, "#7f8fe0");
    rr(ctx, 3, 15, 28, 13, 6, "#f2a0b8");
    rr(ctx, 5, 3, 25, 12, 6, "#f6efdc");
    star(ctx, 17, 9, 4, "#f2d16b"); star(ctx, 10, 34, 3, "#ffffff"); star(ctx, 24, 34, 3, "#ffffff");
  });
  canvas(scene, "rt-cord-midnight", 66, 12, (ctx) => { // a string of fairy lights
    ctx.beginPath(); ctx.moveTo(0, 6);
    for (let x = 0; x <= 66; x += 3) ctx.lineTo(x, 5 + Math.sin(x / 6) * 2);
    ctx.lineWidth = 1.5; ctx.strokeStyle = "#2a3a2a"; ctx.stroke();
    const cols = ["#ffe070", "#ff8ab0", "#8ad8ff", "#a0ff9a"];
    for (let k = 0; k < 6; k++) {
      const x = 5 + k * 11, y = 7 + Math.sin(x / 6) * 2;
      glow(ctx, x, y, 6, "rgba(255,240,180,0.6)");
      ctx.fillStyle = cols[k % 4]; ctx.beginPath(); ctx.ellipse(x, y + 1, 2.5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    }
  });
  canvas(scene, "rt-lamp-midnight", 40, overheadLen, (ctx, w, h) => { // a glowing paper star lantern
    ctx.fillStyle = "#c8c0d8"; ctx.fillRect(19, 0, 2, h - 36);
    glow(ctx, 20, h - 18, 22, "rgba(255,230,140,0.55)");
    star(ctx, 20, h - 18, 17, "#f2d16b");
    ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    star(ctx, 20, h - 18, 8, "#fff6c0");
  });
  canvas(scene, "rt-curtain-midnight", 56, overheadLen, (ctx, w, h) => { // a navy curtain with stars and moons
    ctx.fillStyle = "#3a2a3a"; ctx.fillRect(0, 0, w, 6);
    ctx.beginPath(); ctx.moveTo(2, 6); ctx.lineTo(54, 6);
    for (let x = 54; x >= 2; x -= 13) ctx.quadraticCurveTo(x - 6, h + 4, x - 13, h - 4);
    ctx.closePath();
    ctx.fillStyle = "#2a3a7a"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.save(); ctx.clip();
    for (let y = 24, k = 0; y < h; y += 34, k++) {
      for (let x = 8 + (k % 2) * 12; x < w; x += 24) {
        if ((x + y) % 3 === 0) { ctx.fillStyle = "#f2e6a0"; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#2a3a7a"; ctx.beginPath(); ctx.arc(x + 2, y - 1, 3.5, 0, Math.PI * 2); ctx.fill(); }
        else star(ctx, x, y, 3.5, "#f2e6a0");
      }
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(0,0,30,0.4)";
    for (let x = 10; x < w; x += 13) { ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, h - 6); ctx.stroke(); }
  });
  canvas(scene, "rt-table-midnight", 100, 170, (ctx, w, h) => { // a nightstand with a little lamp and an alarm clock
    rr(ctx, 2, h - 18, 96, 16, 3, "#5a3a4a");
    ctx.fillStyle = "#6e4a5a"; ctx.fillRect(4, h - 18, 92, 4);
    rr(ctx, 40, h - 14, 20, 8, 2, "#7a5a6a"); ctx.fillStyle = "#e8c890"; ctx.fillRect(48, h - 11, 4, 2); // drawer knob
    // the bedside lamp, glowing
    glow(ctx, 30, h - 58, 34, "rgba(255,225,140,0.5)");
    rr(ctx, 27, h - 46, 6, 28, 2, "#c8b090");
    rr(ctx, 20, h - 20, 20, 4, 2, "#a89070");
    ctx.beginPath(); ctx.moveTo(14, h - 44); ctx.lineTo(46, h - 44); ctx.lineTo(38, h - 70); ctx.lineTo(22, h - 70); ctx.closePath();
    ctx.fillStyle = "#ffe8a8"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    // the alarm clock: nearly midnight
    ctx.fillStyle = "#c0504d"; for (const x of [63, 81]) { ctx.beginPath(); ctx.arc(x, h - 40, 4, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath(); ctx.arc(72, h - 30, 11, 0, Math.PI * 2); ctx.fillStyle = "#e0505a"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.beginPath(); ctx.arc(72, h - 30, 8, 0, Math.PI * 2); ctx.fillStyle = "#fff6e0"; ctx.fill();
    ctx.strokeStyle = "#3a2a1a"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(72, h - 30); ctx.lineTo(72, h - 36); ctx.moveTo(72, h - 30); ctx.lineTo(71, h - 35); ctx.stroke();
    ctx.fillStyle = "#3a2a1a"; ctx.fillRect(65, h - 20, 2, 3); ctx.fillRect(77, h - 20, 2, 3);
  });
}

// ---------- 🏰 the Castle map (Once Upon a Seed..., ui/Maps.js) ----------
//   "rt-wall-castle" / "rt-mid-castle" / "rt-floor-castle": Maysilee runs down a castle hall
//   (the obstacles stay the house's own: the same hitboxes, and the hand still chases him)
export function buildRetreatCastleTextures(scene) {
  canvas(scene, "rt-wall-castle", 780, WALL_H, (ctx, w, h) => {
    ctx.fillStyle = "#b8b0c4"; ctx.fillRect(0, 0, w, h);
    // stone bricks, a little uneven in colour
    const shades = ["#aea6bc", "#c2bace", "#b4acc2", "#a69eb4"];
    for (let row = 0, y = 0; y < h; row++, y += 30) {
      for (let x = row % 2 ? -32 : 0, k = 0; x < w; x += 64, k++) {
        ctx.fillStyle = shades[(row * 3 + k) % 4]; ctx.fillRect(x + 1, y + 1, 62, 28);
      }
    }
    ctx.strokeStyle = "rgba(60,50,80,0.35)"; ctx.lineWidth = 2;
    for (let row = 0, y = 0; y < h; row++, y += 30) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      for (let x = row % 2 ? 32 : 0; x < w; x += 64) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 30); ctx.stroke(); }
    }
    // a tall arched window: night sky, a moon, stars
    ctx.fillStyle = "#4a4260"; ctx.beginPath(); ctx.moveTo(70, 270); ctx.lineTo(70, 120); ctx.arc(140, 120, 70, Math.PI, 0); ctx.lineTo(210, 270); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#1c1a3c"; ctx.beginPath(); ctx.moveTo(82, 262); ctx.lineTo(82, 120); ctx.arc(140, 120, 58, Math.PI, 0); ctx.lineTo(198, 262); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fdf3c4"; ctx.beginPath(); ctx.arc(168, 104, 16, 0, Math.PI * 2); ctx.fill();
    for (const [x, y] of [[104, 120], [120, 190], [176, 210], [150, 150], [100, 236]]) star(ctx, x, y, 3, "#ffffff");
    ctx.fillStyle = "#4a4260"; ctx.fillRect(137, 62, 6, 200); ctx.fillRect(82, 170, 116, 6);
    rr(ctx, 60, 262, 160, 14, 3, "#8a8298");
    // the queen's banner: purple with a gold crown, swallowtail end
    ctx.fillStyle = "#5a4a3a"; ctx.fillRect(318, 30, 124, 8);
    ctx.fillStyle = "#6a3fb0"; ctx.beginPath(); ctx.moveTo(330, 38); ctx.lineTo(430, 38); ctx.lineTo(430, 230); ctx.lineTo(380, 200); ctx.lineTo(330, 230); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = "#f5d23a"; ctx.fillRect(338, 38, 6, 180); ctx.fillRect(416, 38, 6, 180);
    ctx.beginPath(); ctx.moveTo(356, 128); ctx.lineTo(356, 96); ctx.lineTo(368, 114); ctx.lineTo(380, 88); ctx.lineTo(392, 114); ctx.lineTo(404, 96); ctx.lineTo(404, 128); ctx.closePath(); ctx.fill();
    // a torch in an iron sconce, glowing
    const glow = ctx.createRadialGradient(560, 150, 4, 560, 150, 90);
    glow.addColorStop(0, "rgba(255,190,90,0.6)"); glow.addColorStop(1, "rgba(255,190,90,0)");
    ctx.fillStyle = glow; ctx.fillRect(460, 50, 200, 200);
    ctx.fillStyle = "#3a3440"; ctx.fillRect(554, 160, 12, 50); ctx.beginPath(); ctx.moveTo(540, 160); ctx.lineTo(580, 160); ctx.lineTo(560, 178); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ff7a2a"; ctx.beginPath(); ctx.ellipse(560, 142, 14, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffe066"; ctx.beginPath(); ctx.ellipse(560, 148, 7, 12, 0, 0, Math.PI * 2); ctx.fill();
    // a shield with crossed swords
    ctx.strokeStyle = "#8a8a9a"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(650, 80); ctx.lineTo(740, 190); ctx.moveTo(740, 80); ctx.lineTo(650, 190); ctx.stroke();
    ctx.fillStyle = "#c0a040"; ctx.fillRect(644, 74, 14, 8); ctx.fillRect(732, 74, 14, 8);
    ctx.fillStyle = "#3a5aa8"; ctx.beginPath(); ctx.moveTo(668, 100); ctx.lineTo(722, 100); ctx.lineTo(722, 140); ctx.quadraticCurveTo(695, 180, 668, 140); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = "#f5d23a"; ctx.fillRect(692, 104, 6, 56); ctx.fillRect(672, 122, 46, 6);
    // the skirting stones
    ctx.fillStyle = "#7a7290"; ctx.fillRect(0, h - 26, w, 26);
    ctx.fillStyle = "#9a92ac"; ctx.fillRect(0, h - 26, w, 4);
  });
  canvas(scene, "rt-mid-castle", 900, MID_H, (ctx, w, h) => {
    ctx.globalAlpha = 0.75;
    // a suit of armour
    rr(ctx, 60, 20, 40, 40, 16, "#a8acb8", null); ctx.fillStyle = "#2a2a34"; ctx.fillRect(66, 36, 28, 5);
    rr(ctx, 52, 60, 56, 60, 10, "#9aa0ae", null);
    ctx.fillStyle = "#8a90a0"; ctx.fillRect(58, 120, 16, h - 120); ctx.fillRect(86, 120, 16, h - 120);
    ctx.strokeStyle = "#6a6a7a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(122, 10); ctx.lineTo(122, h); ctx.stroke();
    ctx.fillStyle = "#c0c4d0"; ctx.beginPath(); ctx.moveTo(122, 0); ctx.lineTo(132, 22); ctx.lineTo(112, 22); ctx.closePath(); ctx.fill();
    // the throne
    rr(ctx, 300, 10, 120, 140, 20, "#7a3a9a", null);
    rr(ctx, 312, 24, 96, 90, 14, "#9a5ac0", null);
    rr(ctx, 290, 110, 140, 30, 8, "#6a2a8a", null);
    ctx.fillStyle = "#c8a040"; ctx.fillRect(296, 140, 12, h - 140); ctx.fillRect(412, 140, 12, h - 140);
    ctx.fillStyle = "#f5d23a"; for (const x of [320, 360, 400]) { ctx.beginPath(); ctx.arc(x, 14, 8, 0, Math.PI * 2); ctx.fill(); }
    // barrels and a sack of seed
    rr(ctx, 560, 80, 60, 90, 18, "#8a5a32", null); ctx.fillStyle = "#4a3a2a"; ctx.fillRect(560, 100, 60, 6); ctx.fillRect(560, 144, 60, 6);
    rr(ctx, 620, 100, 50, 70, 16, "#9a6a3a", null); ctx.fillStyle = "#4a3a2a"; ctx.fillRect(620, 118, 50, 5);
    rr(ctx, 690, 110, 60, 60, 24, "#d8c090", null); ctx.fillStyle = "#b89a60"; ctx.fillRect(708, 104, 24, 10);
    // a candelabra
    ctx.fillStyle = "#c8a040"; ctx.fillRect(838, 40, 6, h - 40); ctx.fillRect(810, 60, 62, 5);
    for (const x of [812, 841, 868]) { ctx.fillStyle = "#f6ecd2"; ctx.fillRect(x - 3, 36, 8, 24); ctx.fillStyle = "#ffb347"; ctx.beginPath(); ctx.ellipse(x + 1, 30, 4, 7, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  });
  canvas(scene, "rt-floor-castle", 240, 80, (ctx, w, h) => {
    ctx.fillStyle = "#8a8298"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#7a7288";
    for (let row = 0; row < 3; row++) for (let x = (row % 2) * 40; x < w; x += 80) ctx.fillRect(x + 2, row * 27 + 2, 76, 23);
    ctx.fillStyle = "rgba(106,63,176,0.55)"; ctx.fillRect(0, 30, w, 22); // the royal carpet
    ctx.fillStyle = "rgba(245,210,58,0.7)"; ctx.fillRect(0, 30, w, 3); ctx.fillRect(0, 49, w, 3);
    ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fillRect(0, 0, w, 3);
  });
}
