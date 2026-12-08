// The newer bird portraits: the drawn uncommon birds and the parrots, conures
// and parrotlets added to the common tier. Same rules as BirdArt.js and
// BirdArtMore.js: 300×300 canvas, facing right, and each bird's signature
// feature sits at its spotlight focal point in logic/Birdination.js.

import {
  LINE, beak, circle, ellipse, eye, feet, fill, ground, leg, path, perch, songbird, speckle, strokeLines, tube, water,
} from "./BirdArtKit.js";

/** Clip to a circle and run fn (caps, cheeks and face patches on a round head), then re-outline it. */
function inCircle(ctx, x, y, r, fn) {
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip(); fn(); ctx.restore();
  ctx.lineWidth = 3; ctx.strokeStyle = LINE; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
}
function blob(ctx, x, y, rx, ry, rot, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill();
}
/** Clip to the body ellipse (g) and run fn, then re-outline it. */
function inBody(ctx, g, fn) {
  ctx.save(); ctx.beginPath(); ctx.ellipse(g.cx, g.cy, g.bw, g.bh, g.rot, 0, Math.PI * 2); ctx.clip(); fn(); ctx.restore();
  ctx.lineWidth = 3; ctx.strokeStyle = LINE; ctx.beginPath(); ctx.ellipse(g.cx, g.cy, g.bw, g.bh, g.rot, 0, Math.PI * 2); ctx.stroke();
}

/**
 * A small parrot (conures, parrotlets, Australian parrots) on a perch, built on songbird():
 * o: songbird options, plus
 *   cap — crown colour · cheek — cheek patch · mask — a patch round the eye · throat — throat band
 *   scallop — scalloped chest (edge colour) · belly — belly patch · rump — rump patch above the tail
 *   flight — wing-edge (flight feather) colour · shoulder — shoulder patch · eyeStreak — a streak behind the eye
 */
function parrot(ctx, o) {
  return songbird(ctx, {
    beak: { type: "hook", color: "#e8dcc8", len: 18 }, tail: { color: o.tailColor ?? o.wing ?? o.body, len: o.tailLen ?? 78, shape: "pointed" },
    ...o,
    afterTail: (c, g) => {
      if (o.rump) blob(c, g.tailBase[0] + 6, g.tailBase[1] - 8, 16, 11, -0.4, o.rump);
      o.afterTail?.(c, g);
    },
    afterBody: (c, g) => {
      if (o.belly2) inBody(c, g, () => blob(c, g.cx + 22, g.cy + 18, 26, 18, g.rot, o.belly2));
      if (o.flight) ellipse(c, g.wx - 16, g.wy + 10, 18, 9, g.rot, o.flight, false);
      if (o.shoulder) ellipse(c, g.wx + 6, g.wy - 10, 16, 12, g.rot, o.shoulder, false);
      if (o.scallop) {
        c.strokeStyle = o.scallop; c.lineWidth = 2;
        for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(g.hx - 22 + k * 10 + r * 3, g.hy + 28 + r * 9, 5, 0.3, Math.PI - 0.3); c.stroke(); }
      }
      o.afterBody2?.(c, g);
    },
    onHead: (c, g) => {
      inCircle(c, g.hx, g.hy, g.hr, () => {
        if (o.cap) blob(c, g.hx - 2, g.hy - 18, 26, 13, 0, o.cap);
        if (o.cheek) blob(c, g.hx + 4, g.hy + 8, 15, 12, 0, o.cheek);
        if (o.mask) blob(c, g.ex, g.ey, 11, 9, 0, o.mask);
        if (o.throat) blob(c, g.hx + 8, g.hy + 22, 18, 7, 0, o.throat);
      });
      if (o.eyeStreak) { c.strokeStyle = o.eyeStreak; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(g.ex - 6, g.ey); c.lineTo(g.ex - 18, g.ey + 2); c.stroke(); }
      o.onHead2?.(c, g);
    },
  });
}

export const NEW_DRAW = {
  // ================= uncommon (drawn) =================
  gibber(ctx) {
    // a "posture canary": tall, thin, hunched over, with curly frilled feathers
    perch(ctx, 252);
    tube(ctx, [134, 236], [[132, 252]], "#e8c8b0", 4); tube(ctx, [150, 234], [[154, 252]], "#e8c8b0", 4); // long legs
    path(ctx, [[122, 214], [100, 286], [116, 290], [138, 222]]); fill(ctx, "#e8d070"); // tail, straight down
    ellipse(ctx, 140, 168, 30, 64, 0.12, "#f4e48a"); // tall body
    ellipse(ctx, 128, 160, 18, 44, 0.18, "#e8d070"); // folded wing
    // hunched shoulders and a neck bent forward and down
    tube(ctx, [146, 116], [[160, 92, 182, 112]], "#f4e48a", 22);
    circle(ctx, 188, 120, 16, "#f4e48a");
    // the frills: curly feathers on the chest and shoulders (the feature)
    ctx.strokeStyle = "#d8b850"; ctx.lineWidth = 2.2; ctx.lineCap = "round";
    for (const [x, y, s] of [[160, 140, 1], [166, 156, 1], [164, 174, 1], [158, 190, 1], [150, 128, -1], [118, 128, -1], [124, 116, -1], [170, 166, 1]]) {
      ctx.beginPath(); ctx.arc(x, y, 7, s > 0 ? -1.4 : 1.8, s > 0 ? 1.6 : 4.8); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 3 * s, y + 4, 4, s > 0 ? -1 : 2, s > 0 ? 2 : 5); ctx.stroke();
    }
    beak(ctx, "cone", 202, 124, 12, "#f0c0a0");
    eye(ctx, 193, 116, 3.4);
  },
  scarletibis(ctx) {
    water(ctx, 238, "#8ab8c8");
    leg(ctx, 118, 196, 116, 256, "#e8502a", 4); leg(ctx, 132, 196, 140, 254, "#e8502a", 4);
    ellipse(ctx, 128, 172, 60, 32, -0.12, "#e8402a");
    path(ctx, [[72, 172], [44, 186], [76, 186]]); fill(ctx, "#d8301e"); // tail
    ellipse(ctx, 116, 168, 38, 18, -0.12, "#d8301e", false); // wing
    ctx.fillStyle = "#1a1a1a"; ctx.beginPath(); ctx.ellipse(84, 176, 10, 5, -0.2, 0, Math.PI * 2); ctx.fill(); // black wingtips
    tube(ctx, [176, 160], [[194, 140, 198, 116]], "#e8402a", 18); // neck
    circle(ctx, 204, 110, 15, "#e8402a");
    // long, down-curved bill (the feature)
    tube(ctx, [216, 110], [[262, 112, 276, 158]], "#b8302a", 6);
    ellipse(ctx, 208, 108, 6, 5, 0, "#f07060", false); // bare face
    eye(ctx, 206, 105, 3);
  },
  scarlettanager(ctx) {
    songbird(ctx, {
      body: "#e02a2a", head: "#e02a2a", wing: "#151515", tail: { color: "#151515" }, beak: { type: "cone", color: "#c8c0a8", len: 17 },
      afterBody: (c, g) => strokeLines(c, [[g.wx - 22, g.wy + 4, g.wx + 18, g.wy - 8], [g.wx - 18, g.wy + 14, g.wx + 18, g.wy + 2]], "#3a3a3a", 2),
    });
  },
  paradisetanager(ctx) {
    songbird(ctx, {
      body: "#151515", belly: "#2ac0d8", bellyW: 0.66, bellyH: 0.74, wing: "#151515", head: "#9ae83a", tail: { color: "#151515" },
      beak: { type: "cone", color: "#2a2a2a", len: 15 },
      afterTail: (c, g) => blob(c, g.tailBase[0] + 4, g.tailBase[1] - 4, 18, 12, -0.4, "#e8302a"), // red rump
      afterBody: (c, g) => ellipse(c, g.wx - 4, g.wy - 2, 18, 9, g.rot, "#3a6ad8", false), // blue shoulder
      onHead: (c, g) => inCircle(c, g.hx, g.hy, g.hr, () => blob(c, g.hx + 6, g.hy + 18, 20, 10, 0, "#1a1a1a")), // dark chin
    });
  },
  turkeyvulture(ctx) {
    // a dead branch
    ctx.beginPath(); ctx.roundRect(20, 238, 260, 14, 7); fill(ctx, "#8a7a6a");
    path(ctx, [[220, 240], [262, 206], [268, 212], [232, 244]]); fill(ctx, "#8a7a6a");
    feet(ctx, [134, 160], 238, "#e8d8c8");
    path(ctx, [[96, 196], [52, 266], [80, 272], [118, 210]]); fill(ctx, "#2a221e"); // tail
    ellipse(ctx, 140, 172, 62, 58, 0.25, "#3a302a"); // big dark body
    ellipse(ctx, 128, 176, 46, 50, 0.35, "#2a221e"); // folded wings
    ctx.strokeStyle = "#8a7a6a"; ctx.lineWidth = 3; // pale flight feather edges
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(96 + k * 8, 200 + k * 6); ctx.lineTo(118 + k * 8, 216 + k * 6); ctx.stroke(); }
    ellipse(ctx, 178, 124, 24, 18, -0.4, "#2a221e"); // ruff at the neck
    // small, bare red head (the feature)
    circle(ctx, 204, 104, 17, "#d8402a");
    ctx.strokeStyle = "#a82a1e"; ctx.lineWidth = 1.5;
    for (const [x, y] of [[196, 96], [200, 112], [208, 116], [192, 106]]) { ctx.beginPath(); ctx.arc(x, y, 4, 0.2, 2.6); ctx.stroke(); }
    beak(ctx, "hook", 218, 102, 18, "#f2ecd8");
    eye(ctx, 208, 98, 3.2, "#4a2a1a");
  },
  cassowary(ctx) {
    ground(ctx, "#5a7a3a", 266);
    leg(ctx, 112, 228, 104, 270, "#7a7a6a", 10); leg(ctx, 138, 228, 150, 270, "#7a7a6a", 10);
    ellipse(ctx, 124, 190, 72, 52, -0.1, "#151515"); // shaggy black body
    ctx.strokeStyle = "#3a3a3a"; ctx.lineWidth = 2;
    for (let k = 0; k < 16; k++) { const x = 66 + k * 7; ctx.beginPath(); ctx.moveTo(x, 172 + (k % 3) * 8); ctx.lineTo(x - 6, 226 + (k % 4) * 4); ctx.stroke(); }
    // blue neck with a red nape
    tube(ctx, [172, 170], [[186, 130, 190, 94]], "#3a8ad8", 22);
    tube(ctx, [166, 168], [[176, 140, 180, 116]], "#e02a3a", 8);
    ellipse(ctx, 196, 134, 6, 13, 0.1, "#e02a3a"); ellipse(ctx, 206, 132, 5, 11, -0.1, "#e02a3a"); // wattles
    circle(ctx, 194, 84, 15, "#4a9ae8");
    // the tall casque (the feature)
    ctx.beginPath(); ctx.moveTo(182, 76); ctx.quadraticCurveTo(178, 30, 196, 24); ctx.quadraticCurveTo(212, 34, 206, 78); ctx.closePath(); fill(ctx, "#9a7a4a");
    beak(ctx, "dagger", 206, 88, 26, "#1a1a1a");
    eye(ctx, 198, 80, 3.4, "#8a4a1a");
  },
  albatross(ctx) {
    ctx.fillStyle = "#cfe6f2"; ctx.fillRect(0, 0, 300, 228); // sky
    water(ctx, 228, "#4a8ab8");
    // enormous long, narrow wings (the feature): dark above, held straight out
    path(ctx, [[150, 140], [96, 128], [20, 138], [14, 148], [96, 152], [150, 156]]); fill(ctx, "#3a3a40");
    path(ctx, [[160, 140], [212, 126], [286, 134], [292, 144], [212, 152], [160, 156]]); fill(ctx, "#3a3a40");
    ellipse(ctx, 156, 150, 42, 15, 0, "#f8f8f4"); // white body
    path(ctx, [[116, 146], [100, 152], [116, 158]]); fill(ctx, "#f8f8f4"); // tail
    circle(ctx, 198, 146, 12, "#f8f8f4");
    beak(ctx, "hook", 207, 148, 18, "#f0b8a8");
    eye(ctx, 201, 143, 2.6);
  },
  kingfisher(ctx) {
    water(ctx, 254, "#6aa8c8");
    songbird(ctx, {
      cx: 138, cy: 186, bw: 44, bh: 32, hr: 28, hx: 184, hy: 128,
      body: "#1a8ad0", belly: "#f08a2a", bellyW: 0.7, bellyH: 0.78, wing: "#1a6aa8", head: "#1a7ac0",
      tail: { color: "#1a6aa8", len: 34, w: 16 }, legs: "#e8603a",
      beak: { type: "dagger", color: "#1a1a1a", len: 44, dy: 6 },
      afterBody: (c, g) => { c.fillStyle = "#4ad0f0"; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(g.wx - 18 + k * 7, g.wy - 6 + (k % 2) * 6, 2.2, 0, Math.PI * 2); c.fill(); } },
      onHead: (c, g) => inCircle(c, g.hx, g.hy, g.hr, () => {
        blob(c, g.hx + 4, g.hy + 4, 18, 8, 0.1, "#f08a2a"); // orange cheek
        blob(c, g.hx - 6, g.hy + 18, 12, 8, 0, "#f8f4ec"); // white neck patch
      }),
    });
  },

  // ================= common: conures =================
  goldencappedconure(ctx) {
    parrot(ctx, { body: "#4ab83a", wing: "#3a9a30", head: "#4ab83a", cap: "#f6c81a", cheek: "#f2602a", belly2: "#f2602a", flight: "#2a5ad8", eyeRing: "#f0f0f0", beak: { type: "hook", color: "#1a1a1a", len: 18 } });
  },
  blackcappedconure(ctx) {
    parrot(ctx, { body: "#4aa83a", wing: "#3a8a30", head: "#4aa83a", cap: "#2a1e1a", cheek: "#6ab85a", scallop: "#e8e2d0", belly2: "#8a2a2a", tailColor: "#8a2a2a", eyeRing: "#f0f0f0", beak: { type: "hook", color: "#3a3a3a", len: 18 } });
  },
  greencheekedconure(ctx) {
    parrot(ctx, { body: "#4ab83a", wing: "#3a9a30", head: "#5a4a40", cheek: "#5ac04a", scallop: "#d8d0c0", belly2: "#a8302a", tailColor: "#8a2a24", flight: "#2a5ad8", eyeRing: "#f0f0f0", beak: { type: "hook", color: "#2a2a2a", len: 18 } });
  },
  crimsonbelliedconure(ctx) {
    parrot(ctx, { body: "#4ab83a", wing: "#3a9a30", head: "#4a4038", cheek: "#5ac04a", scallop: "#f0eadc", belly2: "#e0202a", tailColor: "#8a2a24", flight: "#2a6ae0", eyeRing: "#f0f0f0", beak: { type: "hook", color: "#2a2a2a", len: 18 } });
  },
  maroonbelliedconure(ctx) {
    parrot(ctx, { body: "#5aa840", wing: "#4a8a34", head: "#6a5a40", cheek: "#7ab060", scallop: "#c8b890", belly2: "#7a2a24", tailColor: "#7a2a24", eyeRing: "#e8e0d0", beak: { type: "hook", color: "#4a4a4a", len: 18 } });
  },
  bluethroatedconure(ctx) {
    parrot(ctx, { body: "#4ab83a", wing: "#3a9a30", head: "#3a3028", cheek: "#e0302a", throat: "#3a6ae0", scallop: "#3a6ae0", belly2: "#c8302a", tailColor: "#7a2a24", shoulder: "#e0302a", eyeRing: "#e8e0d0", beak: { type: "hook", color: "#2a2a2a", len: 18 } });
  },
  // ================= common: parrotlets (tiny, short-tailed) =================
  bluewingedparrotlet(ctx) {
    parrot(ctx, { bw: 42, bh: 32, hr: 21, body: "#7ad04a", wing: "#5ab83a", head: "#8ad85a", tailLen: 40, flight: "#3a5ad8", shoulder: "#3a6ae0", beak: { type: "hook", color: "#f0e6d0", len: 15 } });
  },
  pacificparrotlet(ctx) {
    parrot(ctx, { bw: 42, bh: 32, hr: 21, body: "#7ac85a", wing: "#5aa84a", head: "#9ad870", tailLen: 40, rump: "#3a6ae0", eyeStreak: "#3a6ae0", flight: "#3a6ae0", beak: { type: "hook", color: "#f0d8c8", len: 15 } });
  },
  spectacledparrotlet(ctx) {
    parrot(ctx, { bw: 42, bh: 32, hr: 21, body: "#6ac84a", wing: "#4aa83a", head: "#8ad860", tailLen: 40, eyeRing: "#2a7ae8", eyeR: 3.6, flight: "#2a6ad8", beak: { type: "hook", color: "#f0dcc8", len: 15 } });
  },
  // ================= common: Australian parrots (long tails) =================
  redrumpedparrot(ctx) {
    parrot(ctx, { body: "#5ac87a", wing: "#4aa860", head: "#6ad88a", tailColor: "#3a8a7a", tailLen: 100, rump: "#e0302a", belly2: "#f2d83a", flight: "#3a6ad8", beak: { type: "hook", color: "#2a2a2a", len: 16 } });
  },
  bourkesparrot(ctx) {
    parrot(ctx, {
      body: "#a8846a", wing: "#8a6a50", head: "#a8846a", belly2: "#f2a0b8", tailColor: "#6a5a8a", tailLen: 92, flight: "#5a6ad8", beak: { type: "hook", color: "#c8b8a8", len: 15 },
      onHead2: (c, g) => { c.strokeStyle = "#5a7ae8"; c.lineWidth = 4; c.beginPath(); c.arc(g.hx, g.hy, g.hr - 4, -1.0, -0.2); c.stroke(); }, // blue forehead band
      afterBody2: (c, g) => { c.strokeStyle = "#c8a888"; c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(g.wx - 18 + k * 9, g.wy, 5, 0.4, Math.PI - 0.4); c.stroke(); } },
    });
  },
  princessparrot(ctx) {
    parrot(ctx, { body: "#a8d07a", wing: "#8ac060", head: "#b8d890", cap: "#8ab8e8", throat: "#f28ab0", cheek: "#f6a8c8", tailColor: "#7aa080", tailLen: 120, shoulder: "#c8e85a", beak: { type: "hook", color: "#e8603a", len: 16 } });
  },
  regentparrot(ctx) {
    parrot(ctx, { body: "#e8d23a", wing: "#3a4a2a", head: "#ecd83e", tailColor: "#1e2a1e", tailLen: 112, shoulder: "#f2d83a", beak: { type: "hook", color: "#d8303a", len: 17 },
      afterBody2: (c, g) => { c.strokeStyle = "#e0302a"; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.moveTo(g.wx - 20, g.wy + 4); c.lineTo(g.wx + 12, g.wy - 8); c.stroke(); } }); // the red wing stripe
  },
  superbparrot(ctx) {
    parrot(ctx, { body: "#4ac83a", wing: "#3aa830", head: "#4ac83a", cheek: "#f6e030", mask: "#f6e030", throat: "#e0302a", tailColor: "#3a9a3a", tailLen: 116, flight: "#2a6ad8", beak: { type: "hook", color: "#e8603a", len: 17 } });
  },
  redwingedparrot(ctx) {
    parrot(ctx, { body: "#5ad83a", wing: "#3aa830", head: "#6ae04a", tailColor: "#3a8a3a", tailLen: 96, beak: { type: "hook", color: "#e8603a", len: 18 },
      afterBody2: (c, g) => { ellipse(c, g.wx - 2, g.wy - 2, 26, 15, g.rot, "#e0202a"); ellipse(c, g.wx - 20, g.wy - 6, 10, 7, g.rot, "#1a2a5a", false); } }); // the big red shoulder, dark blue back
  },
  // ================= common: a finch =================
  waxbill(ctx) {
    songbird(ctx, {
      bw: 42, bh: 30, hr: 20, body: "#b8a088", belly: "#e8d8c8", wing: "#9a8268", head: "#c8b098", tail: { color: "#6a5440", len: 60, w: 14 },
      beak: { type: "cone", color: "#e0202a", len: 14 }, legs: "#5a4a40",
      afterBody: (c, g) => { inBody(c, g, () => { c.strokeStyle = "#7a6450"; c.lineWidth = 1.5; for (let x = g.cx - 46; x < g.cx + 46; x += 6) { c.beginPath(); c.moveTo(x, g.cy - 30); c.lineTo(x + 4, g.cy + 30); c.stroke(); } }); blob(c, g.cx + 16, g.cy + 14, 12, 8, g.rot, "#e86a6a"); },
      onHead: (c, g) => { c.strokeStyle = "#e0202a"; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.moveTo(g.ex - 10, g.ey + 1); c.lineTo(g.ex + 8, g.ey + 2); c.stroke(); }, // the red eye stripe
    });
  },
};

/** Pearl's button quail (a barn bird): tiny and round, with a striped face. Drawn on the barn's straw by BirdArtBarn.js. */
export function drawButtonQuail(ctx) {
  feet(ctx, [146, 162], 262, "#e8a86a");
  ellipse(ctx, 150, 220, 56, 40, 0, "#8a7058");
  speckle(ctx, 150, 220, 50, 34, 0, 60, "#3a2a1a", 2.6, 31);
  ellipse(ctx, 176, 222, 26, 22, 0, "#6a7a9a", false); // blue-grey chest
  ellipse(ctx, 160, 232, 18, 12, 0, "#a84a2a", false); // chestnut belly
  ellipse(ctx, 132, 214, 32, 20, -0.15, "#6a5440", false); // wing
  circle(ctx, 192, 176, 22, "#7a6048");
  // black-and-white striped face (the feature)
  inCircle(ctx, 192, 176, 22, () => {
    blob(ctx, 200, 190, 16, 9, 0.1, "#151515");
    blob(ctx, 200, 184, 16, 3, 0.1, "#f8f4ec");
    blob(ctx, 198, 196, 14, 3, 0.1, "#f8f4ec");
  });
  eye(ctx, 198, 172, 3);
  beak(ctx, "cone", 212, 178, 11, "#2a2a2a");
}
