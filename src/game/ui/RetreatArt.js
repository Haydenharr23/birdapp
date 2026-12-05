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
