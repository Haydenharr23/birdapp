// More bird portraits for Birdination and the Aviary (see BirdArt.js for the
// first 20). Same rules: 300×300 canvas, facing right, and each bird's
// signature feature sits at its spotlight focal point in logic/Birdination.js.
// Most small birds use songbird() from BirdArtKit.js; the odd shapes (waders,
// owls, penguins, giants) are drawn by hand.

import {
  LINE, bars, beak, circle, ellipse, eye, feet, fill, ground, leg, path, perch, songbird, speckle, strokeLines, tube, water,
} from "./BirdArtKit.js";

/** Clip to a circle and run fn (for caps and face patches on a round head). */
function inCircle(ctx, x, y, r, fn) {
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip(); fn(); ctx.restore();
  ctx.lineWidth = 3; ctx.strokeStyle = LINE; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
}
function blob(ctx, x, y, rx, ry, rot, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill();
}

export const MORE_DRAW = {
  // ---------- garden & songbirds ----------
  robin(ctx) {
    songbird(ctx, {
      body: "#5a5048", head: "#2a2622", belly: "#e2662a", bellyW: 0.72, bellyH: 0.8, wing: "#4a423c",
      tail: { color: "#3a342e" }, beak: { type: "thin", color: "#f2b81a", len: 20 },
      onHead: (c, g) => strokeLines(c, [[g.ex - 6, g.ey - 6, g.ex, g.ey - 8, g.ex + 6, g.ey - 6], [g.ex - 6, g.ey + 6, g.ex, g.ey + 8, g.ex + 6, g.ey + 6]], "#f4f0ea", 2.5),
    });
  },
  sparrow(ctx) {
    songbird(ctx, {
      body: "#b08458", belly: "#cfc8b8", wing: "#8a5a32", head: "#b08458", tail: { color: "#7a5030" },
      beak: { type: "cone", color: "#3a3a3a", len: 16 },
      afterBody: (c, g) => bars(c, g.wx, g.wy, 32, 24, g.rot, 8, "#2a1a10", 2.5, 0.4),
      onHead: (c, g) => {
        inCircle(c, g.hx, g.hy, g.hr, () => {
          blob(c, g.hx - 2, g.hy - 18, 26, 14, 0, "#8a8a8a"); // grey crown
          blob(c, g.hx - 10, g.hy - 2, 16, 6, -0.2, "#9a5a2a"); // chestnut behind the eye
          blob(c, g.hx + 4, g.hy + 10, 14, 9, 0, "#e8e2d6"); // pale cheek
        });
        ellipse(c, g.hx + 14, g.hy + 20, 11, 13, 0, "#1a1a1a"); // black bib
      },
    });
  },
  goldfinch(ctx) {
    songbird(ctx, {
      body: "#f6d21a", head: "#f6d21a", wing: "#1a1a1a", tail: { color: "#1a1a1a" }, beak: { type: "cone", color: "#f0a070", len: 17 },
      afterBody: (c, g) => strokeLines(c, [[g.wx - 22, g.wy + 4, g.wx + 18, g.wy - 10], [g.wx - 20, g.wy + 14, g.wx + 18, g.wy]], "#f8f8f4", 3.5),
      onHead: (c, g) => inCircle(c, g.hx, g.hy, g.hr, () => blob(c, g.hx + 12, g.hy - 16, 16, 11, 0.3, "#1a1a1a")),
    });
  },
  mockingbird(ctx) {
    songbird(ctx, {
      body: "#8e9092", belly: "#ecebe6", wing: "#4a4c50", head: "#8e9092", tail: { color: "#3a3c40", len: 84, w: 20 },
      beak: { type: "thin", color: "#2a2a2a", len: 20 }, eyeRing: "#e0b840", eyeR: 3.4,
      afterTail: (c, g) => strokeLines(c, [[g.tailBase[0] - 6, g.tailBase[1] + 6, g.tailTip[0] - 8, g.tailTip[1] + 8]], "#f4f4f0", 3),
      afterBody: (c, g) => { ellipse(c, g.wx + 2, g.wy + 2, 13, 7, g.rot, "#f8f8f4", false); strokeLines(c, [[g.wx - 18, g.wy + 14, g.wx + 14, g.wy + 4]], "#f4f4f0", 2); },
      onHead: (c, g) => strokeLines(c, [[g.ex - 12, g.ey + 2, g.ex + 10, g.ey + 2]], "#3a3a3a", 2.5),
    });
  },
  woodpecker(ctx) {
    // tree trunk
    ctx.fillStyle = "#7a5634"; ctx.fillRect(40, 0, 62, 300);
    ctx.strokeStyle = LINE; ctx.lineWidth = 3; ctx.strokeRect(40, -4, 62, 308);
    strokeLines(ctx, [[56, 20, 52, 90], [86, 60, 90, 140], [60, 170, 56, 250], [84, 200, 88, 290]], "#5a3a20", 3);
    path(ctx, [[110, 214], [100, 268], [120, 262], [128, 214]]); fill(ctx, "#1a1a1a"); // stiff tail
    ellipse(ctx, 134, 170, 30, 58, 0.15, "#f8f8f4"); // white belly
    ellipse(ctx, 118, 160, 22, 52, 0.15, "#1a1a1a"); // black back
    ellipse(ctx, 120, 192, 16, 20, 0.15, "#f8f8f4", false); // white wing patch
    circle(ctx, 152, 100, 27, "#d8202a"); // all-red head (the feature)
    ellipse(ctx, 146, 124, 18, 6, 0.1, "#b81a22", false);
    beak(ctx, "dagger", 176, 100, 34, "#4a4a4a");
    eye(ctx, 160, 94, 4);
    strokeLines(ctx, [[112, 216, 102, 222], [114, 222, 104, 232]], "#4a4a4a", 4);
  },
  crow(ctx) {
    songbird(ctx, {
      body: "#1a1a22", head: "#1a1a22", wing: "#22222c", tail: { color: "#1a1a22", len: 72, w: 42, angle: 2.5 },
      beak: { type: "cone", color: "#26262e", len: 26 }, eyeColor: "#3a2a1a",
      afterTail: (c, g) => strokeLines(c, [[g.tailBase[0], g.tailBase[1], g.tailTip[0] + 12, g.tailTip[1] - 14], [g.tailBase[0], g.tailBase[1], g.tailTip[0] - 6, g.tailTip[1] + 14]], "rgba(110,120,220,0.5)", 2),
      afterBody: (c, g) => strokeLines(c, [[g.wx - 20, g.wy - 6, g.wx + 4, g.wy - 16], [g.wx - 16, g.wy + 6, g.wx + 12, g.wy - 6]], "rgba(110,120,220,0.55)", 3),
    });
  },
  wren(ctx) {
    songbird(ctx, {
      bw: 44, bh: 34, body: "#a8642a", belly: "#eac58e", wing: "#8f5020", head: "#a8642a",
      tail: { color: "#8f5020", angle: -2.25, len: 56, w: 18 }, beak: { type: "thin", color: "#5a4a3a", len: 22, dy: 4 },
      afterTail: (c, g) => { for (let k = 1; k < 5; k++) { const x = g.tailBase[0] + g.tailDir[0] * k * 11, y = g.tailBase[1] + g.tailDir[1] * k * 11; strokeLines(c, [[x - 8, y + 4, x + 8, y - 2]], "#3a2010", 2); } },
      afterBody: (c, g) => bars(c, g.wx, g.wy, 28, 22, g.rot, 7, "#3a2010", 2),
      onHead: (c, g) => { strokeLines(c, [[g.hx - 18, g.hy - 4, g.ex, g.ey - 7, g.hx + 20, g.hy - 6]], "#f8f4ea", 4.5); strokeLines(c, [[g.hx - 16, g.hy + 4, g.ex - 2, g.ey + 5]], "#5a3010", 3); },
    });
  },
  bluebird(ctx) {
    songbird(ctx, {
      body: "#3a6ad8", head: "#3a6ad8", belly: "#d8783a", bellyW: 0.7, bellyH: 0.78, wing: "#2a58c8", tail: { color: "#2a58c8" },
      beak: { type: "thin", color: "#2a2a2a", len: 18 },
      afterBody: (c, g) => { blob(c, g.cx + 8, g.cy + 26, 20, 7, g.rot, "#f2ece0"); strokeLines(c, [[g.wx - 24, g.wy + 8, g.wx + 18, g.wy - 6]], "#1a3a90", 2); },
    });
  },
  // p: colour overrides for the colour morphs (ui/BirdArtVariants.js); p.marks(c, g) draws patches
  canary(ctx, p = {}) {
    songbird(ctx, {
      body: p.body ?? "#f8dc30", head: p.head ?? p.body ?? "#f8dc30", wing: p.wing ?? "#efc818", tail: { color: p.tail ?? "#e8c010" }, beak: { type: "cone", color: "#f0c0a0", len: 16 },
      eyeColor: p.eye,
      afterBody: (c, g) => { p.marks?.(c, g); strokeLines(c, [[g.wx - 20, g.wy + 6, g.wx + 16, g.wy - 6], [g.wx - 16, g.wy + 14, g.wx + 18, g.wy + 2]], p.streak ?? "#d8a810", 2); },
      onHead: p.headMarks,
    });
  },
  zebrafinch(ctx) {
    songbird(ctx, {
      bw: 44, bh: 32, body: "#9a9a9e", belly: "#f0e8dc", wing: "#8a8a8e", head: "#9a9a9e",
      tail: { color: "#1a1a1a", len: 46, w: 18 }, beak: { type: "cone", color: "#e8401a", len: 19 },
      afterTail: (c, g) => { for (let k = 1; k < 4; k++) { const x = g.tailBase[0] + g.tailDir[0] * k * 11, y = g.tailBase[1] + g.tailDir[1] * k * 11; strokeLines(c, [[x - 9, y - 4, x + 9, y + 4]], "#f8f8f4", 3); } },
      afterBody: (c, g) => { ellipse(c, g.cx + 14, g.cy + 2, 16, 10, g.rot, "#b8642a", false); speckle(c, g.cx + 14, g.cy + 2, 15, 9, g.rot, 8, "#f8f8f4", 2.2, 3); },
      onHead: (c, g) => {
        ellipse(c, g.hx + 4, g.hy + 8, 9, 8, 0, "#f08a3a", false); // orange cheek
        strokeLines(c, [[g.ex - 1, g.ey + 4, g.ex - 3, g.ey + 18]], "#f8f8f4", 4);
        strokeLines(c, [[g.ex + 2, g.ey + 4, g.ex, g.ey + 18]], "#1a1a1a", 2.5);
        strokeLines(c, [[g.hx + 10, g.hy + 18, g.hx + 20, g.hy + 18], [g.hx + 8, g.hy + 23, g.hx + 18, g.hy + 23]], "#1a1a1a", 2);
      },
    });
  },
  starling(ctx) {
    songbird(ctx, {
      body: "#1e2230", head: "#1e2230", wing: "#2a2e3a", tail: { color: "#1e2230", len: 44, w: 20 }, beak: { type: "thin", color: "#f2c830", len: 24 },
      afterBody: (c, g) => {
        strokeLines(c, [[g.cx - 30, g.cy + 6, g.cx + 30, g.cy - 20]], "rgba(150,90,200,0.6)", 6);
        strokeLines(c, [[g.cx - 24, g.cy + 18, g.cx + 34, g.cy - 6]], "rgba(70,170,120,0.55)", 5);
        speckle(c, g.cx, g.cy, g.bw - 3, g.bh - 3, g.rot, 46, "#f4f0e6", 2.4, 11);
      },
      onHead: (c, g) => { speckle(c, g.hx, g.hy, 20, 20, 0, 8, "#e8e4d8", 1.6, 5); blob(c, g.hx, g.hy - 4, 12, 8, 0, "rgba(150,90,200,0.4)"); },
    });
  },

  // ---------- birds of prey ----------
  falcon(ctx) {
    songbird(ctx, {
      bw: 44, bh: 62, rot: 0.25, cy: 170, hx: 174, hy: 100, hr: 28, body: "#5a6478", belly: "#f0e8dc", bellyW: 0.62, bellyH: 0.7,
      wing: "#4a5468", head: "#3a4050", tail: { color: "#4a5468", angle: 1.9, len: 104, w: 26 },
      beak: { type: "raptor", color: "#5a6a8a", len: 22, dy: 6 }, eyeRing: "#f2c22a", legs: "#f2c22a",
      afterBody: (c, g) => bars(c, g.cx + 10, g.cy + 10, g.bw * 0.6, g.bh * 0.68, g.rot, 9, "#4a4a5a", 2, 0.1),
      onHead: (c, g) => { inCircle(c, g.hx, g.hy, g.hr, () => { blob(c, g.hx + 8, g.hy + 16, 14, 13, 0, "#f4f0ea"); blob(c, g.hx + 4, g.hy + 16, 6, 14, 0.1, "#2a2e3a"); }); },
    });
  },
  redtailedhawk(ctx) {
    songbird(ctx, {
      bw: 46, bh: 62, rot: 0.25, cy: 170, hx: 174, hy: 100, hr: 28, body: "#7a5232", belly: "#f2e8d8", wing: "#5a3a22", head: "#6a4628",
      tail: { color: "#c8582a", angle: 1.95, len: 108, w: 38 }, beak: { type: "raptor", color: "#4a4a4a", len: 22, dy: 6 },
      eyeColor: "#4a2a10", legs: "#f2c22a",
      afterTail: (c, g) => { const [x, y] = g.tailTip; strokeLines(c, [[x - 22, y - 10, x + 16, y + 4]], "#3a2010", 3); },
      afterBody: (c, g) => speckle(c, g.cx + 10, g.cy + 30, 26, 12, 0, 16, "#5a3a22", 3, 9),
      onHead: (c, g) => inCircle(c, g.hx, g.hy, g.hr, () => blob(c, g.hx + 10, g.hy + 20, 12, 10, 0, "#f2e8d8")),
    });
  },
  harrishawk(ctx) {
    songbird(ctx, {
      bw: 46, bh: 62, rot: 0.25, cy: 170, hx: 174, hy: 100, hr: 28, body: "#3a2a22", wing: "#3a2a22", head: "#3a2a22",
      tail: { color: "#1a1a1a", angle: 1.95, len: 108, w: 32 }, beak: { type: "raptor", color: "#3a3a3a", len: 22, dy: 6 },
      eyeColor: "#4a2a10", eyeRing: "#f2c22a", legs: "#f2c22a",
      afterTail: (c, g) => {
        const [bx, by] = g.tailBase, [dx, dy] = g.tailDir;
        const at = (k) => [bx + dx * k, by + dy * k];
        const [x1, y1] = at(60), [x2, y2] = at(104);
        strokeLines(c, [[x1 - 14, y1 - 2, x1 + 14, y1 + 4]], "#f8f8f4", 8);
        strokeLines(c, [[x2 - 15, y2 - 3, x2 + 15, y2 + 3]], "#f8f8f4", 6);
      },
      afterBody: (c, g) => { ellipse(c, g.wx + 10, g.wy - 16, 18, 24, g.rot, "#a8542a", false); ellipse(c, g.cx + 8, g.cy + 40, 14, 8, 0, "#a8542a", false); },
      onHead: (c, g) => blob(c, g.bx - 2, g.by - 4, 6, 5, 0, "#f2c22a"),
    });
  },
  barnowl(ctx) {
    perch(ctx);
    ellipse(ctx, 104, 184, 20, 50, 0.15, "#d8a460");
    ellipse(ctx, 196, 184, 20, 50, -0.15, "#d8a460");
    ellipse(ctx, 150, 172, 54, 64, 0, "#e0b070");
    ellipse(ctx, 152, 192, 38, 44, 0, "#f8f2e6", false);
    speckle(ctx, 152, 192, 36, 42, 0, 14, "#8a6a4a", 1.6, 4);
    circle(ctx, 150, 104, 46, "#e0b070");
    // heart-shaped white face (the feature)
    ctx.beginPath(); ctx.moveTo(150, 80);
    ctx.bezierCurveTo(118, 50, 86, 100, 150, 150); ctx.bezierCurveTo(214, 100, 182, 50, 150, 80);
    ctx.fillStyle = "#fbf8f2"; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = "#c8945a"; ctx.stroke();
    strokeLines(ctx, [[150, 84, 150, 112]], "#e8d8c0", 4);
    eye(ctx, 133, 104, 6.5); eye(ctx, 167, 104, 6.5);
    path(ctx, [[146, 114], [154, 114], [150, 128]]); fill(ctx, "#e8c8a8", true, 2);
    feet(ctx, [138, 162], 236, "#c8a080");
  },
  greathornedowl(ctx) {
    perch(ctx);
    ellipse(ctx, 150, 176, 56, 64, 0, "#8a6a48");
    bars(ctx, 150, 176, 56, 64, 0, 9, "#4a3422", 2);
    ellipse(ctx, 152, 192, 36, 44, 0, "#c8a882", false);
    bars(ctx, 152, 192, 36, 44, 0, 7, "#5a4028", 2);
    // feathery ear tufts (the feature)
    path(ctx, [[114, 70], [100, 22], [136, 58]]); fill(ctx, "#6a4a2e");
    path(ctx, [[186, 70], [200, 22], [164, 58]]); fill(ctx, "#6a4a2e");
    circle(ctx, 150, 94, 42, "#8a6a48");
    ellipse(ctx, 131, 98, 19, 19, 0, "#c8884a", false);
    ellipse(ctx, 169, 98, 19, 19, 0, "#c8884a", false);
    strokeLines(ctx, [[116, 80, 146, 86], [184, 80, 154, 86]], "#3a2614", 3);
    ellipse(ctx, 150, 134, 18, 7, 0, "#fbf8f2", false);
    for (const x of [131, 169]) { circle(ctx, x, 98, 9.5, "#f2c42a"); circle(ctx, x, 98, 4.6, "#111", false); }
    path(ctx, [[145, 108], [155, 108], [150, 122]]); fill(ctx, "#3a3a3a", true, 2);
    feet(ctx, [138, 162], 236, "#c8a888");
  },
  condor(ctx) {
    perch(ctx);
    path(ctx, [[110, 214], [86, 262], [130, 266], [140, 220]]); fill(ctx, "#1a1a1a");
    ellipse(ctx, 140, 178, 62, 64, 0.15, "#1a1a1a");
    ellipse(ctx, 120, 186, 40, 54, 0.25, "#2a2a2a");
    ellipse(ctx, 118, 176, 30, 11, 1.0, "#ecece6", false); // white wing panel
    // fluffy white neck ruff (the feature)
    for (let k = 0; k < 7; k++) circle(ctx, 150 + k * 8, 126 + Math.sin(k) * 3, 9, "#fbfbf8", false);
    ellipse(ctx, 174, 124, 32, 14, 0.1, "#fbfbf8");
    circle(ctx, 186, 96, 22, "#b8746a"); // bare head
    ellipse(ctx, 186, 72, 14, 7, 0, "#8a4a42");
    strokeLines(ctx, [[176, 104, 190, 110]], "#8a4a42", 2);
    beak(ctx, "raptor", 204, 98, 22, "#e8dcc8");
    eye(ctx, 192, 90, 3.4);
    feet(ctx, [142, 164], 236, "#6a6a6a");
  },
};

// ---------- the rest are added below ----------
Object.assign(MORE_DRAW, {
  // ---------- parrots, doves & friends ----------
  lovebird(ctx) {
    perch(ctx, 235);
    const one = (tx, sx) => {
      ctx.save(); ctx.translate(tx, 70); ctx.scale(sx, 0.7);
      songbird(ctx, {
        perch: false, body: "#5ab84a", wing: "#4aa03a", head: "#5ab84a", tail: { color: "#3a7ad8", len: 34, w: 22 },
        beak: { type: "hook", color: "#f0e0c0", len: 17 },
        onHead: (c, g) => inCircle(c, g.hx, g.hy, g.hr, () => { blob(c, g.hx + 8, g.hy + 6, 20, 18, 0, "#f2806a"); blob(c, g.hx + 10, g.hy - 10, 14, 9, 0, "#e8504a"); }),
      });
      ctx.restore();
    };
    one(-12, 0.7);
    one(312, -0.7);
  },
  conure(ctx) {
    songbird(ctx, {
      body: "#f6a81a", belly: "#f8c030", wing: "#3aa04a", head: "#f8b820", tail: { color: "#3aa04a", len: 70, w: 18 },
      beak: { type: "hook", color: "#1a1a1a", len: 20 }, eyeRing: "#f0f0f0",
      afterBody: (c, g) => ellipse(c, g.wx - 16, g.wy + 10, 16, 8, g.rot, "#2a5ad8", false),
      onHead: (c, g) => inCircle(c, g.hx, g.hy, g.hr, () => blob(c, g.hx + 6, g.hy + 6, 18, 16, 0, "#f2602a")),
    });
  },
  ringneck(ctx, p = {}) {
    songbird(ctx, {
      body: p.body ?? "#7ac84a", head: p.head ?? p.body ?? "#7ac84a", wing: p.wing ?? "#5aa83a", tail: { color: p.tail ?? "#4aa0a8", len: 100, shape: "pointed" },
      beak: { type: "hook", color: "#d8202a", len: 20 }, eyeColor: p.eye,
      onHead: (c, g) => {
        c.lineCap = "round";
        if (p.ring !== null) { c.strokeStyle = p.ring ?? "#f08aa8"; c.lineWidth = 4; c.beginPath(); c.arc(g.hx, g.hy, g.hr + 4, 0.3, 2.4); c.stroke(); }
        c.strokeStyle = p.collar ?? "#1a1a1a"; c.lineWidth = 4; c.beginPath(); c.arc(g.hx, g.hy, g.hr - 1, 0.5, 2.0); c.stroke();
      },
    });
  },
  quaker(ctx) {
    songbird(ctx, {
      body: "#6ac04a", wing: "#4aa03a", head: "#bfc6c0", tail: { color: "#4a9a8a", len: 70, w: 18 }, beak: { type: "hook", color: "#f0b890", len: 18 },
      afterBody: (c, g) => {
        ellipse(c, g.hx - 10, g.hy + 34, 24, 26, -0.3, "#c8cec8", false);
        for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { c.strokeStyle = "#8a948a"; c.lineWidth = 1.6; c.beginPath(); c.arc(g.hx - 22 + k * 10, g.hy + 24 + r * 10, 5, 0.3, Math.PI - 0.3); c.stroke(); }
      },
    });
  },
  diamonddove(ctx) {
    songbird(ctx, {
      bw: 44, bh: 32, body: "#a8b4c0", wing: "#98a4b0", head: "#b4c0cc", tail: { color: "#8a96a2", len: 86, w: 14 },
      beak: { type: "thin", color: "#5a5a5a", len: 14 }, eyeRing: "#e8402a", eyeR: 3.6, legs: "#d8808a",
      afterBody: (c, g) => speckle(c, g.wx, g.wy, 26, 18, g.rot, 12, "#fbfbf8", 2, 21),
    });
  },
  bleedingheart(ctx) {
    ground(ctx, "#8a7a5a");
    songbird(ctx, {
      perch: false, cy: 212, body: "#7a8aa0", head: "#5a6a80", belly: "#f4eee6", bellyW: 0.66, bellyH: 0.76, wing: "#6a7a90",
      tail: { color: "#5a6a80", len: 40, w: 18 }, beak: { type: "thin", color: "#2a2a2a", len: 16 }, perchY: 262, legs: "#d0808a",
      afterBody: (c, g) => {
        blob(c, g.cx + 30, g.cy - 14, 9, 12, 0.2, "#d8202a"); // the red "wound" patch
        blob(c, g.cx + 28, g.cy - 2, 4, 6, 0.1, "#e8504a");
        strokeLines(c, [[g.wx - 24, g.wy, g.wx + 16, g.wy - 12]], "#3a4a60", 2);
      },
    });
  },
  cockatoo(ctx) {
    songbird(ctx, {
      body: "#f8f8f4", head: "#f8f8f4", wing: "#ececE6", tail: { color: "#e8e8e0", len: 62, w: 24 }, beak: { type: "hook", color: "#2a2a2a", len: 23 },
      beforeHead: (c, g) => {
        // swept-forward yellow crest (the feature)
        for (let k = 0; k < 5; k++) {
          path(c, [[g.hx - 14 + k * 4, g.hy - 10], [g.hx - 34 + k * 13, g.hy - 66 + Math.abs(k - 2) * 6], [g.hx - 4 + k * 4, g.hy - 18]]);
          fill(c, "#f8d62a");
        }
      },
      onHead: (c, g) => blob(c, g.hx + 6, g.hy + 4, 7, 6, 0, "#f6ecb0"),
    });
  },
  macaw(ctx) {
    songbird(ctx, {
      bw: 54, bh: 40, body: "#d8202a", head: "#d8202a", wing: "#f6c21a", tail: { color: "#d8202a", len: 116, shape: "pointed" },
      beak: { type: "hook", color: "#f0ece0", len: 27 },
      afterTail: (c, g) => strokeLines(c, [[g.tailBase[0], g.tailBase[1], g.tailTip[0] + 6, g.tailTip[1] - 4]], "#2a5ad8", 6),
      afterBody: (c, g) => { ellipse(c, g.wx - 10, g.wy + 12, 28, 15, g.rot, "#2a5ad8"); ellipse(c, g.wx + 12, g.wy - 6, 14, 10, g.rot, "#3aa04a", false); },
      onHead: (c, g) => { ellipse(c, g.hx + 8, g.hy + 2, 12, 10, 0, "#f4f0ea", false); strokeLines(c, [[g.hx + 2, g.hy + 4, g.hx + 14, g.hy + 4], [g.hx + 4, g.hy + 8, g.hx + 14, g.hy + 8]], "#c8202a", 1.2); },
    });
  },
  magpie(ctx) {
    songbird(ctx, {
      body: "#1a1a22", belly: "#f8f8f4", wing: "#1a1a22", head: "#1a1a22", tail: { color: "#1e4a5a", len: 112, w: 18 },
      beak: { type: "cone", color: "#1a1a1a", len: 22 },
      afterTail: (c, g) => strokeLines(c, [[g.tailBase[0], g.tailBase[1], g.tailTip[0], g.tailTip[1]]], "rgba(90,200,170,0.6)", 4),
      afterBody: (c, g) => { ellipse(c, g.wx + 4, g.wy - 6, 24, 9, g.rot, "#fbfbf8", false); strokeLines(c, [[g.wx - 24, g.wy + 10, g.wx + 10, g.wy + 4]], "rgba(90,130,220,0.7)", 3); },
    });
  },
  hoatzin(ctx) {
    songbird(ctx, {
      body: "#7a5a3a", belly: "#d8b884", wing: "#5a3a22", head: "#8a6a48", tail: { color: "#5a3a22", len: 84, w: 32 },
      beak: { type: "cone", color: "#3a3a3a", len: 16 }, eyeColor: "#c8202a",
      afterTail: (c, g) => strokeLines(c, [[g.tailTip[0] + 10, g.tailTip[1] - 12, g.tailTip[0] - 10, g.tailTip[1] + 12]], "#e8c890", 6),
      afterBody: (c, g) => strokeLines(c, [[g.wx - 26, g.wy + 6, g.wx + 18, g.wy - 10]], "#e8d0a0", 3),
      beforeHead: (c, g) => {
        // spiky crest (the feature)
        for (let k = 0; k < 9; k++) {
          const tx = g.hx - 34 + k * 7, ty = g.hy - 52 + Math.abs(k - 4) * 4;
          strokeLines(c, [[g.hx - 4, g.hy - 14, tx, ty]], "#c8783a", 3);
          circle(c, tx, ty, 2.6, "#5a3018", false);
        }
      },
      onHead: (c, g) => ellipse(c, g.ex + 2, g.ey + 2, 11, 9, 0, "#4a9ad8", false),
    });
  },

  // ---------- waders, water & giants ----------
  heron(ctx) {
    water(ctx, 238);
    leg(ctx, 140, 200, 136, 262, "#6a6040");
    leg(ctx, 156, 200, 160, 262, "#6a6040");
    ellipse(ctx, 140, 182, 60, 34, -0.3, "#8a9cb0");
    strokeLines(ctx, [[100, 200, 70, 222], [108, 204, 82, 228], [116, 206, 96, 232]], "#c8d4e0", 3); // back plumes
    tube(ctx, [172, 164], [[214, 142, 186, 112], [164, 92, 188, 76]], "#b8c4d0", 16);
    ellipse(ctx, 194, 72, 19, 13, 0, "#f4f2ee");
    strokeLines(ctx, [[188, 64, 156, 54], [192, 66, 160, 64]], "#1a1a1a", 5); // black head plume
    beak(ctx, "dagger", 208, 74, 52, "#e8b830");
    circle(ctx, 199, 70, 4.5, "#f2d23a", false); eye(ctx, 199, 70, 2.4);
  },
  turkey(ctx) {
    ground(ctx, "#8aa85a");
    leg(ctx, 140, 220, 136, 262, "#d8a080", 6);
    leg(ctx, 164, 220, 168, 262, "#d8a080", 6);
    for (let k = 0; k < 11; k++) { // fanned tail
      const a = -Math.PI * 0.95 + (k * Math.PI * 0.75) / 10;
      ellipse(ctx, 116 + Math.cos(a) * 62, 176 + Math.sin(a) * 66, 18, 50, a + Math.PI / 2, "#6a4a2a");
    }
    for (let k = 0; k < 11; k++) {
      const a = -Math.PI * 0.95 + (k * Math.PI * 0.75) / 10;
      blob(ctx, 116 + Math.cos(a) * 100, 176 + Math.sin(a) * 106, 14, 7, a + Math.PI / 2, "#e0c088");
    }
    ellipse(ctx, 150, 192, 56, 48, 0, "#4a3422");
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { ctx.strokeStyle = "#a8783a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(124 + k * 16 + (r % 2) * 8, 168 + r * 14, 7, 0.3, Math.PI - 0.3); ctx.stroke(); }
    ellipse(ctx, 140, 204, 32, 22, -0.1, "#5a3e28");
    bars(ctx, 140, 204, 32, 22, -0.1, 8, "#e8e0d0", 2);
    tube(ctx, [176, 168], [[200, 140, 196, 112]], "#8ab0d8", 14);
    circle(ctx, 198, 104, 16, "#8ab0d8");
    ellipse(ctx, 204, 130, 8, 15, 0, "#d8202a"); // wattle
    tube(ctx, [206, 94], [[218, 98, 216, 122]], "#d8202a", 5); // snood
    beak(ctx, "cone", 211, 106, 12, "#d8c8a0");
    eye(ctx, 202, 100, 3);
  },
  loon(ctx) {
    ellipse(ctx, 140, 196, 86, 30, 0, "#1a1a1a");
    ctx.save(); ctx.beginPath(); ctx.ellipse(140, 196, 84, 28, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = "#f4f4f0"; // checkered back (the feature)
    for (let r = 0; r < 4; r++) for (let k = 0; k < 14; k++) ctx.fillRect(70 + k * 10 + (r % 2) * 5, 174 + r * 8, 4.5, 4);
    ctx.restore();
    ellipse(ctx, 198, 168, 18, 32, 0.1, "#1a2a22");
    strokeLines(ctx, [[188, 160, 196, 164], [190, 166, 198, 170], [204, 162, 210, 158]], "#f4f4f0", 2.4);
    ellipse(ctx, 210, 138, 24, 18, 0, "#1a2a22");
    blob(ctx, 204, 132, 12, 7, -0.3, "rgba(60,160,110,0.5)");
    beak(ctx, "dagger", 230, 142, 36, "#1a1a1a");
    circle(ctx, 218, 134, 4.5, "#d8202a", false); eye(ctx, 218, 134, 2.2);
    water(ctx, 208, "#5a8ab0");
  },
  stork(ctx) {
    ground(ctx, "#8ab85a");
    leg(ctx, 136, 190, 132, 262, "#e0402a");
    leg(ctx, 154, 190, 160, 262, "#e0402a");
    ellipse(ctx, 140, 172, 58, 34, -0.25, "#fbfbf8");
    ellipse(ctx, 118, 182, 46, 20, -0.15, "#1a1a1a");
    tube(ctx, [170, 158], [[188, 130, 184, 100]], "#fbfbf8", 16);
    circle(ctx, 188, 92, 14, "#fbfbf8");
    beak(ctx, "dagger", 199, 94, 50, "#e0402a"); // long red bill (the feature)
    eye(ctx, 192, 88, 3);
  },
  emu(ctx) {
    ground(ctx, "#c8a86a", 266);
    leg(ctx, 134, 200, 128, 266, "#7a7a72", 8);
    leg(ctx, 158, 200, 164, 266, "#7a7a72", 8);
    ellipse(ctx, 142, 172, 70, 50, -0.1, "#6a5038");
    const r = [3, 7, 11, 13, 17, 19, 23];
    for (let k = 0; k < 26; k++) { const x = 84 + (k * 37) % 118, y = 140 + (k * r[k % 7]) % 64; strokeLines(ctx, [[x, y, x - 4, y + 14]], "#3a2a1a", 2.5); }
    tube(ctx, [178, 150], [[194, 112, 190, 76]], "#8a9aa8", 16);
    strokeLines(ctx, [[184, 120, 190, 126], [186, 104, 192, 110], [188, 90, 194, 94]], "#4a4038", 2);
    ellipse(ctx, 194, 68, 19, 15, 0, "#5a4a3a");
    ellipse(ctx, 202, 72, 10, 8, 0, "#7aa8d0", false);
    beak(ctx, "cone", 211, 72, 16, "#3a3a3a");
    eye(ctx, 200, 66, 3.2, "#a8502a");
  },
  ostrich(ctx) {
    ground(ctx, "#d8c08a", 270);
    leg(ctx, 136, 186, 130, 270, "#d8a8a0", 9);
    leg(ctx, 160, 186, 168, 270, "#d8a8a0", 9);
    ellipse(ctx, 140, 160, 72, 48, -0.05, "#1a1a1a");
    // white wing and tail plumes (the feature)
    ellipse(ctx, 72, 150, 26, 17, -0.5, "#fbfbf8");
    ellipse(ctx, 104, 190, 22, 13, 0.3, "#fbfbf8");
    ellipse(ctx, 130, 198, 20, 11, 0.1, "#fbfbf8");
    strokeLines(ctx, [[60, 146, 82, 154], [96, 188, 112, 192]], "#d8d8d0", 2);
    tube(ctx, [182, 136], [[200, 92, 192, 58]], "#e8b8b0", 13);
    ellipse(ctx, 198, 50, 17, 13, 0, "#d8b0a8");
    beak(ctx, "cone", 212, 54, 18, "#e8c0a0");
    circle(ctx, 202, 46, 5.5, "#2a1a10", false); circle(ctx, 204, 44, 1.8, "#fff", false);
    strokeLines(ctx, [[198, 40, 196, 37], [202, 39, 202, 36], [206, 40, 208, 37]], "#1a1a1a", 1.5);
  },
  shoebill(ctx) {
    water(ctx, 250, "#6a9a8a");
    leg(ctx, 140, 200, 136, 262, "#4a4a4a", 6);
    leg(ctx, 158, 200, 162, 262, "#4a4a4a", 6);
    ellipse(ctx, 146, 172, 50, 54, 0.2, "#8a96a2");
    ellipse(ctx, 132, 180, 32, 44, 0.3, "#6e7a88", false);
    ellipse(ctx, 168, 128, 22, 28, 0, "#8a96a2");
    circle(ctx, 172, 98, 30, "#9aa6b2");
    path(ctx, [[146, 88], [136, 80], [148, 96]]); fill(ctx, "#9aa6b2", true, 2);
    // huge shoe-shaped bill (the feature)
    ctx.beginPath(); ctx.moveTo(188, 84); ctx.quadraticCurveTo(240, 80, 248, 108); ctx.quadraticCurveTo(252, 124, 238, 128);
    ctx.lineTo(198, 124); ctx.quadraticCurveTo(184, 110, 188, 84); ctx.closePath(); fill(ctx, "#c8b89a");
    speckle(ctx, 220, 106, 26, 16, 0.1, 10, "#9a8a6a", 2.6, 13);
    strokeLines(ctx, [[196, 112, 238, 116]], "#8a7a5a", 2);
    circle(ctx, 178, 90, 5.5, "#e8e8c8", false); circle(ctx, 178, 90, 2.4, "#111", false);
  },
  booby(ctx) {
    ctx.beginPath(); ctx.moveTo(20, 300); ctx.quadraticCurveTo(150, 236, 280, 300); ctx.closePath(); fill(ctx, "#a8988a");
    strokeLines(ctx, [[142, 222, 140, 252], [166, 222, 170, 252]], "#3ab0e0", 6);
    // bright blue feet (the feature)
    for (const x of [140, 172]) { path(ctx, [[x - 20, 262], [x + 22, 260], [x + 2, 246]]); fill(ctx, "#3ab0e0"); }
    path(ctx, [[108, 200], [80, 236], [120, 222]]); fill(ctx, "#5a3e28");
    ellipse(ctx, 148, 178, 48, 56, 0.1, "#f8f4ee");
    ellipse(ctx, 126, 174, 32, 50, 0.2, "#7a5a3a");
    for (let r = 0; r < 4; r++) { ctx.strokeStyle = "#c8b49a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(126, 150 + r * 14, 9, 0.3, Math.PI - 0.3); ctx.stroke(); }
    circle(ctx, 172, 104, 26, "#efe6d8");
    strokeLines(ctx, [[160, 96, 166, 104], [168, 88, 172, 96], [158, 112, 164, 118]], "#8a6a4a", 2);
    beak(ctx, "dagger", 194, 108, 40, "#7a8aa0");
    circle(ctx, 180, 100, 5, "#e8e070", false); circle(ctx, 180, 100, 2, "#111", false);
  },
  pheasant(ctx) {
    ground(ctx, "#b8a870");
    path(ctx, [[104, 192], [14, 230], [20, 244], [110, 206]]); fill(ctx, "#b8945a"); // long tail
    for (let k = 1; k < 7; k++) strokeLines(ctx, [[104 - k * 13, 196 + k * 5, 108 - k * 13, 206 + k * 5]], "#4a2a1a", 2);
    leg(ctx, 142, 220, 138, 262, "#8a8a8a");
    leg(ctx, 160, 220, 164, 262, "#8a8a8a");
    ellipse(ctx, 148, 192, 56, 40, -0.15, "#c8783a");
    speckle(ctx, 148, 192, 54, 38, -0.15, 26, "#4a2a1a", 2.6, 17);
    ellipse(ctx, 134, 188, 32, 22, -0.15, "#b8a882");
    ellipse(ctx, 186, 156, 16, 26, 0.3, "#1e6a4a");
    ellipse(ctx, 182, 170, 17, 5, 0.3, "#fbfbf8", false); // white neck ring
    circle(ctx, 194, 128, 19, "#1e5a4a");
    blob(ctx, 186, 120, 9, 6, -0.4, "rgba(150,90,200,0.5)");
    ellipse(ctx, 198, 130, 9, 11, 0, "#e0202a"); // red face
    path(ctx, [[186, 112], [178, 102], [192, 110]]); fill(ctx, "#1e5a4a", true, 2);
    beak(ctx, "cone", 211, 132, 13, "#e8d8a8");
    eye(ctx, 199, 127, 2.6);
  },
  hornbill(ctx) {
    perch(ctx);
    path(ctx, [[108, 200], [60, 262], [92, 270], [124, 210]]); fill(ctx, "#f4f0e6");
    strokeLines(ctx, [[80, 238, 106, 248]], "#1a1a1a", 7);
    ellipse(ctx, 140, 180, 56, 46, -0.3, "#1a1a1a");
    blob(ctx, 152, 206, 28, 14, -0.3, "#f4f0e6");
    strokeLines(ctx, [[104, 192, 164, 160]], "#f2e6a0", 6);
    ellipse(ctx, 172, 146, 18, 24, 0, "#efe0a0");
    circle(ctx, 180, 120, 24, "#1a1a1a");
    // huge yellow bill + casque (the feature)
    ctx.beginPath(); ctx.moveTo(196, 114); ctx.quadraticCurveTo(240, 112, 264, 152); ctx.quadraticCurveTo(236, 136, 198, 134); ctx.closePath(); fill(ctx, "#f6c82a");
    ctx.beginPath(); ctx.moveTo(192, 110); ctx.quadraticCurveTo(204, 86, 238, 94); ctx.quadraticCurveTo(250, 104, 242, 114); ctx.quadraticCurveTo(220, 108, 196, 116); ctx.closePath(); fill(ctx, "#f2b81a");
    strokeLines(ctx, [[238, 96, 244, 112]], "#1a1a1a", 3);
    circle(ctx, 186, 114, 4.5, "#c8202a", false); circle(ctx, 186, 114, 2, "#111", false);
    feet(ctx, [140, 162], 236, "#5a5a5a");
  },
  secretarybird(ctx) {
    ground(ctx, "#c8b47a", 268);
    leg(ctx, 138, 194, 134, 268, "#e0b0a0", 5);
    leg(ctx, 154, 194, 160, 268, "#e0b0a0", 5);
    ellipse(ctx, 140, 200, 10, 18, 0, "#1a1a1a"); ellipse(ctx, 156, 200, 10, 18, 0, "#1a1a1a");
    strokeLines(ctx, [[104, 176, 34, 214], [106, 180, 44, 222]], "#8a8e94", 4);
    ellipse(ctx, 146, 166, 52, 34, -0.2, "#b8bcc0");
    ellipse(ctx, 124, 178, 36, 16, -0.1, "#1a1a1a");
    tube(ctx, [176, 150], [[188, 122, 184, 96]], "#c8ccd0", 14);
    // quill-like black crest (the feature)
    for (const [x, y] of [[132, 56], [138, 70], [146, 50], [152, 66], [160, 54], [140, 82]]) {
      strokeLines(ctx, [[178, 84, x, y]], "#1a1a1a", 3);
      ellipse(ctx, x, y, 5, 3, Math.atan2(y - 84, x - 178), "#1a1a1a", false);
    }
    circle(ctx, 186, 88, 16, "#c8ccd0");
    ellipse(ctx, 194, 88, 11, 9, 0, "#f2762a", false); // orange face
    beak(ctx, "raptor", 200, 90, 15, "#8a8a9a");
    eye(ctx, 194, 85, 3);
  },
  swan(ctx) {
    ellipse(ctx, 138, 196, 80, 34, 0, "#fbfbf8");
    ellipse(ctx, 124, 178, 58, 26, -0.2, "#f2f2ee");
    strokeLines(ctx, [[84, 186, 120, 176], [92, 194, 132, 184], [100, 172, 140, 166]], "#d8d8d4", 2);
    tube(ctx, [196, 186], [[222, 150, 192, 130], [170, 112, 194, 92]], "#fbfbf8", 18);
    ellipse(ctx, 198, 88, 17, 13, 0, "#fbfbf8");
    // orange bill with a black knob (the feature)
    path(ctx, [[208, 82], [240, 94], [236, 103], [206, 96]]); fill(ctx, "#f2762a");
    circle(ctx, 211, 82, 6, "#1a1a1a", false);
    blob(ctx, 209, 90, 5, 6, 0, "#1a1a1a");
    eye(ctx, 198, 84, 2.8);
    water(ctx, 208);
  },
  kiwi(ctx) {
    ground(ctx, "#6a5a3a", 250);
    speckle(ctx, 150, 275, 150, 25, 0, 30, "#8a6a3a", 4, 31);
    leg(ctx, 130, 236, 128, 250, "#c8b49a", 7);
    leg(ctx, 156, 236, 158, 250, "#c8b49a", 7);
    ellipse(ctx, 140, 198, 64, 48, 0, "#8a6a42");
    for (let k = 0; k < 40; k++) { const a = k * 2.4, d = 10 + (k * 7) % 40; const x = 140 + Math.cos(a) * d * 1.3, y = 198 + Math.sin(a) * d; strokeLines(ctx, [[x, y, x - 3, y + 7]], "#5a4428", 2); }
    circle(ctx, 196, 178, 18, "#8a6a42");
    // long thin bill, nostrils at the tip (the feature)
    tube(ctx, [210, 184], [[240, 196, 262, 236]], "#e8d8b8", 5);
    circle(ctx, 259, 230, 1.8, "#3a2a1a", false); circle(ctx, 262, 234, 1.8, "#3a2a1a", false);
    strokeLines(ctx, [[208, 182, 226, 172], [208, 186, 228, 184]], "#3a2a1a", 1.2);
    eye(ctx, 200, 172, 3);
  },

  // ---------- penguins ----------
  rockhopper(ctx) {
    ctx.beginPath(); ctx.moveTo(30, 270); ctx.quadraticCurveTo(150, 226, 270, 270); ctx.lineTo(270, 300); ctx.lineTo(30, 300); ctx.closePath(); fill(ctx, "#8a8a8a");
    feet(ctx, [140, 162], 256, "#e8a0a0");
    ellipse(ctx, 150, 182, 46, 64, 0, "#1a1f2a");
    ellipse(ctx, 158, 194, 30, 50, 0, "#fbfbf6", false);
    ellipse(ctx, 106, 186, 12, 40, 0.25, "#1a1f2a");
    circle(ctx, 156, 104, 30, "#1a1f2a");
    // spiky yellow eyebrow crest (the feature)
    strokeLines(ctx, [[180, 92, 160, 88, 140, 84]], "#f6d21a", 4);
    for (const [x, y] of [[128, 70], [126, 80], [132, 62], [124, 90]]) strokeLines(ctx, [[146, 86, x, y]], "#f6d21a", 3);
    path(ctx, [[180, 104], [206, 112], [180, 118]]); fill(ctx, "#e8502a");
    circle(ctx, 170, 100, 4.6, "#d8202a", false); eye(ctx, 170, 100, 2.4);
  },
  adelie(ctx) {
    ctx.fillStyle = "#e8f4fb"; ctx.fillRect(0, 262, 300, 38);
    feet(ctx, [138, 164], 262, "#e8a0a0");
    ellipse(ctx, 150, 178, 50, 72, 0, "#1a1f2a");
    ellipse(ctx, 160, 192, 34, 58, 0, "#fbfbf6", false);
    ellipse(ctx, 104, 184, 13, 44, 0.25, "#1a1f2a");
    circle(ctx, 156, 98, 30, "#1a1f2a");
    circle(ctx, 168, 94, 8.5, "#fbfbf8", false); // white eye-ring (the feature)
    eye(ctx, 168, 94, 4);
    path(ctx, [[182, 100], [202, 105], [182, 110]]); fill(ctx, "#2a2a2a");
    blob(ctx, 186, 103, 3, 3, 0, "#c8503a");
  },

  // ---------- strange & spectacular ----------
  frogmouth(ctx) {
    perch(ctx);
    path(ctx, [[130, 214], [118, 268], [150, 268], [154, 216]]); fill(ctx, "#7a746a");
    ellipse(ctx, 150, 172, 48, 64, 0.05, "#8a8478");
    speckle(ctx, 150, 172, 46, 62, 0.05, 30, "#5a5448", 2.6, 19);
    strokeLines(ctx, [[130, 140, 128, 200], [150, 136, 150, 210], [170, 140, 172, 200]], "#6a6458", 2);
    circle(ctx, 162, 106, 34, "#9a948a");
    speckle(ctx, 162, 106, 32, 32, 0, 14, "#6a6458", 2, 23);
    // wide, frog-like mouth (the feature)
    ellipse(ctx, 188, 124, 30, 12, 0.1, "#b8a88a");
    strokeLines(ctx, [[162, 124, 214, 128]], "#5a4a3a", 2);
    strokeLines(ctx, [[178, 112, 196, 104], [184, 114, 204, 108]], "#5a5448", 2);
    circle(ctx, 174, 98, 7, "#f2a21a", false); circle(ctx, 174, 98, 3, "#111", false);
  },
  lyrebird(ctx) {
    ground(ctx, "#6a8a4a");
    // filmy tail feathers between the two lyre curves
    for (let k = 0; k < 12; k++) strokeLines(ctx, [[138, 222, 64 + k * 7, 60 + Math.abs(k - 6) * 6]], "rgba(240,236,230,0.85)", 1.6);
    const lyre = (pts) => {
      const trace = () => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); ctx.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]); };
      trace(); ctx.strokeStyle = LINE; ctx.lineWidth = 14; ctx.stroke();
      trace(); ctx.strokeStyle = "#b87a3a"; ctx.lineWidth = 9; ctx.stroke();
    };
    lyre([136, 222, 60, 190, 34, 90, 76, 46]); // the lyre-shaped tail (the feature)
    lyre([142, 220, 152, 150, 164, 80, 124, 50]);
    leg(ctx, 166, 236, 164, 262, "#5a5a5a");
    leg(ctx, 182, 236, 186, 262, "#5a5a5a");
    ellipse(ctx, 170, 214, 40, 28, -0.2, "#7a5a42");
    circle(ctx, 204, 182, 16, "#7a5a42");
    beak(ctx, "thin", 218, 184, 16, "#2a2a2a");
    eye(ctx, 208, 178, 2.8);
  },
  nightjar(ctx) {
    perch(ctx, 206);
    path(ctx, [[96, 182], [40, 196], [44, 206], [104, 196]]); fill(ctx, "#7a5a3a");
    ellipse(ctx, 148, 186, 68, 22, -0.05, "#8a6a4a");
    circle(ctx, 202, 176, 20, "#8a6a4a");
    // bark-like camouflage (the feature)
    speckle(ctx, 148, 186, 66, 20, -0.05, 40, "#3a2a1a", 2.4, 27);
    speckle(ctx, 148, 186, 66, 20, -0.05, 20, "#d8c098", 2.2, 29);
    strokeLines(ctx, [[96, 184, 140, 180], [110, 192, 170, 188], [130, 178, 190, 176]], "#4a3420", 2);
    speckle(ctx, 202, 176, 18, 18, 0, 10, "#3a2a1a", 1.8, 33);
    blob(ctx, 168, 192, 6, 3, 0, "#f4f0e6");
    path(ctx, [[220, 176], [230, 180], [220, 182]]); fill(ctx, "#3a2a1a", true, 1.5);
    strokeLines(ctx, [[220, 176, 234, 170], [220, 178, 236, 178]], "#3a2a1a", 1);
    eye(ctx, 207, 170, 4.6, "#1a1210");
  },
  birdofparadise(ctx) {
    perch(ctx);
    // golden flank plumes (the feature)
    for (let k = 0; k < 9; k++) {
      const a = 2.5 + k * 0.17, x = 136 + Math.cos(a) * 62, y = 192 + Math.sin(a) * 62;
      ctx.globalAlpha = 0.92; ellipse(ctx, x, y, 64, 10, a, k % 2 ? "#f6c84a" : "#f8dc78"); ctx.globalAlpha = 1;
    }
    strokeLines(ctx, [[150, 228, 120, 296], [158, 228, 140, 298]], "#3a2a1a", 1.6); // tail wires
    ellipse(ctx, 160, 190, 34, 44, 0.2, "#6a2a1a");
    circle(ctx, 182, 140, 21, "#f2d23a");
    ellipse(ctx, 190, 158, 14, 10, 0, "#2a8a5a"); // green throat
    beak(ctx, "thin", 200, 142, 18, "#9ab0c8");
    circle(ctx, 189, 135, 5.6, "#f8e870", false); eye(ctx, 189, 135, 3);
    feet(ctx, [152, 170], 236, "#7a8aa0");
  },
  potoo(ctx) {
    // a dead stump; the potoo pretends to be the top of it
    ctx.fillStyle = "#7a6a58"; ctx.fillRect(116, 170, 70, 140);
    ctx.strokeStyle = LINE; ctx.lineWidth = 3; ctx.strokeRect(116, 170, 70, 140);
    strokeLines(ctx, [[130, 190, 128, 280], [168, 200, 170, 290]], "#5a4a3a", 3);
    path(ctx, [[134, 168], [126, 230], [150, 236], [166, 168]]); fill(ctx, "#8a8278");
    ellipse(ctx, 150, 124, 32, 62, 0, "#8a8278");
    strokeLines(ctx, [[136, 100, 134, 170], [150, 96, 150, 180], [164, 100, 166, 170]], "#5a5448", 2);
    speckle(ctx, 150, 124, 30, 60, 0, 24, "#5a5448", 2.2, 37);
    ellipse(ctx, 151, 68, 28, 26, 0, "#8a8278");
    path(ctx, [[151, 46], [145, 58], [157, 58]]); fill(ctx, "#5a5448", true, 2);
    // huge yellow eyes (the feature)
    for (const x of [140, 163]) { circle(ctx, x, 72, 10, "#f2c42a"); circle(ctx, x, 72, 4.4, "#111", false); circle(ctx, x + 2, 69, 1.6, "#fff", false); }
  },
});
