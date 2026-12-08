// Pearl's barn birds — farm and livestock birds, drawn in code like the other
// Birdination portraits ("bn-<id>", 300×300, facing right). They only show up in
// Pearl's barn game and hatch from Pearl's egg (see BARN_BIRDS in logic/Birdination.js).

import { ART_SIZE, BARN_BIRDS } from "../logic/Birdination.js";
import { circle, ellipse, eye, feet, fill, path, rng, speckle, tube } from "./BirdArtKit.js";
import { MORE_DRAW } from "./BirdArtMore.js";
import { drawButtonQuail } from "./BirdArtNew.js";

/** Straw on the barn floor, with a few loose stalks. */
function straw(ctx, y = 262) {
  ctx.fillStyle = "#d9b45a"; ctx.fillRect(0, y, 300, 300 - y);
  const r = rng(11);
  ctx.strokeStyle = "rgba(150,110,40,0.7)"; ctx.lineWidth = 2;
  for (let k = 0; k < 26; k++) {
    const x = r() * 300, yy = y + 4 + r() * (300 - y - 6), a = (r() - 0.5) * 1.2;
    ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + Math.cos(a) * 18, yy + Math.sin(a) * 6); ctx.stroke();
  }
}

/** A chicken: o = { body, wing, neck, head, tail: [3 colours], comb, wattle, face, beak, legs, tailUp, fluff, crest, spots } */
function chicken(ctx, o) {
  straw(ctx);
  feet(ctx, [134, 158], 262, o.legs ?? "#f2b830");
  const tails = o.tail ?? [o.body, o.wing, o.body];
  tails.forEach((c, k) => {
    ctx.save(); ctx.translate(92, 176); ctx.rotate(-0.25 + k * 0.4);
    const h = o.tailUp ?? 100;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-30, -h * 0.8, -4, -h); ctx.quadraticCurveTo(-6, -h * 0.6, 18, -6); ctx.closePath(); fill(ctx, c);
    ctx.restore();
  });
  ellipse(ctx, 140, 192, 64, 54, 0, o.body);
  if (o.spots) speckle(ctx, 140, 196, 54, 44, 0, 70, o.spots, 3, 5);
  ellipse(ctx, 124, 196, 36, 28, -0.2, o.wing, false);
  if (o.fluff) {
    // silkie fluff: soft bumps all round
    const r = rng(3);
    for (let k = 0; k < 22; k++) { const a = r() * Math.PI * 2; circle(ctx, 140 + Math.cos(a) * 58, 192 + Math.sin(a) * 48, 12 + r() * 6, o.body, false); }
  }
  ellipse(ctx, 170, 140, 26, 40, 0.2, o.neck ?? o.body, false);
  circle(ctx, 176, 100, 24, o.head ?? o.neck ?? o.body);
  if (o.crest) { const r = rng(9); for (let k = 0; k < 14; k++) circle(ctx, 162 + r() * 30, 70 + r() * 20, 9 + r() * 4, o.crest, false); }
  if (o.comb) {
    ctx.beginPath(); ctx.moveTo(158, 84);
    const s = o.combSize ?? 1;
    for (const [x, y] of [[160, 84 - 18 * s], [168, 76], [174, 84 - 26 * s], [182, 74], [190, 84 - 22 * s], [194, 80]]) ctx.lineTo(x, y);
    ctx.quadraticCurveTo(178, 90, 158, 84); fill(ctx, o.comb);
  }
  if (o.wattle) ellipse(ctx, 196, 120, 8 * (o.combSize ?? 1), 13 * (o.combSize ?? 1), 0, o.wattle);
  ellipse(ctx, 180, 104, 7, 6, 0, o.face ?? "#e04a3a", false);
  eye(ctx, 184, 96, 3.6, "#c87a1a");
  circle(ctx, 184, 96, 1.8, "#111", false);
  path(ctx, [[196, 98], [214, 104], [196, 110]]); fill(ctx, o.beak ?? "#f2b830");
}

/** A farm duck: o = { body, wing, head, bill, face, neckRing } */
function duck(ctx, o) {
  straw(ctx, 250);
  feet(ctx, [128, 152], 250, "#f2962a");
  ellipse(ctx, 138, 196, 76, 40, 0, o.body);
  ellipse(ctx, 116, 188, 48, 22, -0.08, o.wing, false);
  ctx.fillStyle = o.body; ctx.beginPath(); ctx.ellipse(64, 184, 16, 10, 0.4, 0, Math.PI * 2); ctx.fill();
  ellipse(ctx, 186, 156, 18, 26, 0, o.body, false);
  circle(ctx, 186, 110, 28, o.head ?? o.body);
  if (o.face) { ellipse(ctx, 192, 108, 18, 14, 0, o.face, false); circle(ctx, 204, 98, 7, o.face, false); circle(ctx, 182, 118, 6, o.face, false); }
  eye(ctx, 194, 102, 3.4);
  ctx.beginPath(); ctx.moveTo(208, 106); ctx.quadraticCurveTo(240, 104, 242, 116); ctx.quadraticCurveTo(232, 124, 208, 120); ctx.closePath(); fill(ctx, o.bill);
}

const DRAW = {
  buttonquail(ctx) { straw(ctx); drawButtonQuail(ctx); },
  rooster(ctx) {
    chicken(ctx, { body: "#b8401e", wing: "#8a2a14", neck: "#f2a83a", head: "#f2a83a", tail: ["#1a3a2a", "#2a5a3a", "#14301e"], tailUp: 130, comb: "#e01a1a", combSize: 1.5, wattle: "#e01a1a" });
  },
  silkie(ctx) {
    chicken(ctx, { body: "#fbf8f2", wing: "#efeae0", neck: "#fbf8f2", tail: ["#f6f2ea", "#fbf8f2", "#f2eee6"], tailUp: 50, fluff: true, crest: "#ffffff", face: "#3a4a7a", beak: "#8a8a9a", legs: "#5a6a8a", comb: "#5a3a6a", combSize: 0.5 });
  },
  rhodered(ctx) {
    chicken(ctx, { body: "#7a1e10", wing: "#5a140a", neck: "#8a2a14", tail: ["#1a1a1a", "#2a1a14", "#1a1a1a"], tailUp: 70, comb: "#e02a2a", wattle: "#e02a2a", combSize: 0.9 });
  },
  guinea(ctx) {
    straw(ctx);
    feet(ctx, [134, 158], 262, "#e8a060");
    ellipse(ctx, 138, 196, 70, 50, 0.1, "#4a4a58");
    speckle(ctx, 138, 196, 62, 42, 0.1, 110, "#ffffff", 2.4, 13);
    tube(ctx, [180, 168], [[196, 140, 190, 118]], "#5a4a6a", 14);
    circle(ctx, 194, 104, 18, "#e8f0f8");
    ellipse(ctx, 188, 104, 12, 14, 0, "#7ab0e0", false); // pale blue face
    path(ctx, [[186, 88], [192, 66], [200, 88]]); fill(ctx, "#c8803a"); // bony casque (the feature)
    ellipse(ctx, 204, 122, 6, 9, 0, "#e02a2a");
    eye(ctx, 198, 100, 3.2);
    path(ctx, [[208, 102], [222, 108], [208, 112]]); fill(ctx, "#e8b080");
  },
  quail(ctx) {
    straw(ctx);
    feet(ctx, [140, 158], 262, "#e0a87a");
    ellipse(ctx, 148, 210, 66, 46, 0, "#a07a50");
    speckle(ctx, 148, 210, 58, 38, 0, 80, "#4a3220", 3, 21);
    ellipse(ctx, 132, 206, 40, 24, -0.15, "#8a6440", false);
    for (let k = 0; k < 4; k++) { ctx.strokeStyle = "#f2e0b0"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(104 + k * 14, 198 + k * 3); ctx.lineTo(118 + k * 14, 206 + k * 3); ctx.stroke(); }
    circle(ctx, 196, 162, 26, "#9a7048");
    ctx.strokeStyle = "#f2ead0"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(196, 162, 18, -2.4, -0.4); ctx.stroke(); // pale eyebrow stripe (the feature)
    ellipse(ctx, 200, 178, 14, 8, 0.2, "#c8502a", false); // rusty throat
    eye(ctx, 204, 158, 3.2);
    path(ctx, [[218, 162], [230, 166], [218, 170]]); fill(ctx, "#3a3a3a");
  },
  pekin(ctx) {
    duck(ctx, { body: "#fffdf4", wing: "#f4efe0", bill: "#f29a2a" });
  },
  muscovy(ctx) {
    duck(ctx, { body: "#24242a", wing: "#3a5a4a", head: "#f6f6f2", face: "#c8201a", bill: "#e8c8b8" });
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.ellipse(118, 180, 18, 8, -0.1, 0, Math.PI * 2); ctx.fill(); // white wing patch
  },
  embden(ctx) {
    straw(ctx);
    feet(ctx, [126, 150], 262, "#f29a2a");
    path(ctx, [[66, 190], [34, 176], [44, 206]]); fill(ctx, "#f2f2ee");
    ellipse(ctx, 128, 204, 72, 44, -0.08, "#fbfbf8");
    ellipse(ctx, 110, 196, 46, 24, -0.15, "#eeeeea", false);
    tube(ctx, [170, 186], [[170, 120, 182, 84]], "#fbfbf8", 20);
    ellipse(ctx, 188, 74, 24, 17, 0.1, "#fbfbf8");
    eye(ctx, 196, 68, 3.2, "#2a6ab8");
    path(ctx, [[206, 64], [238, 74], [206, 86]]); fill(ctx, "#f2862a"); // bright orange bill (the feature)
  },
  whiteturkey(ctx) {
    straw(ctx);
    feet(ctx, [136, 164], 262, "#e8b0a0");
    for (let k = 0; k < 11; k++) {
      const a = -Math.PI * 0.95 + (k * Math.PI * 0.75) / 10;
      ellipse(ctx, 116 + Math.cos(a) * 62, 176 + Math.sin(a) * 66, 18, 50, a + Math.PI / 2, "#f6f4ee");
    }
    ellipse(ctx, 150, 196, 60, 50, 0, "#fbfaf6");
    ellipse(ctx, 138, 204, 32, 22, -0.1, "#eeeae2", false);
    tube(ctx, [180, 170], [[204, 140, 198, 112]], "#e8a0a8", 14);
    circle(ctx, 200, 100, 16, "#f0b0b8");
    ellipse(ctx, 210, 128, 8, 18, 0.2, "#e02a2a"); // red wattle (the feature)
    path(ctx, [[204, 86], [212, 74], [216, 104]]); fill(ctx, "#d82a2a"); // snood
    eye(ctx, 204, 96, 3);
    path(ctx, [[214, 98], [226, 102], [214, 106]]); fill(ctx, "#e8c8a0");
  },
  barnswallow(ctx) {
    // on a barn rafter
    ctx.fillStyle = "#6a3a1e"; ctx.fillRect(0, 230, 300, 22);
    ctx.strokeStyle = "rgba(40,20,8,0.6)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 240); ctx.lineTo(300, 241); ctx.stroke();
    // long forked tail (the feature)
    path(ctx, [[104, 200], [30, 262], [70, 222], [44, 276], [120, 214]]); fill(ctx, "#1e3a7a");
    ellipse(ctx, 150, 190, 56, 34, -0.2, "#2a4a9a");
    ellipse(ctx, 166, 204, 34, 22, -0.1, "#f2d8b0", false);
    ellipse(ctx, 132, 186, 52, 16, -0.25, "#1a2e6a", false);
    circle(ctx, 196, 156, 22, "#2a4a9a");
    ellipse(ctx, 204, 170, 14, 10, 0.2, "#b8461e", false); // rusty throat
    circle(ctx, 210, 152, 6, "#b8461e", false);
    eye(ctx, 200, 150, 3);
    path(ctx, [[216, 154], [228, 158], [216, 162]]); fill(ctx, "#1a1a1a");
    feet(ctx, [150, 166], 234, "#3a2a2a");
  },
  homingpigeon(ctx) {
    straw(ctx);
    feet(ctx, [140, 162], 262, "#e07a8a");
    path(ctx, [[86, 196], [44, 214], [50, 230], [100, 212]]); fill(ctx, "#d8d4cc");
    ellipse(ctx, 140, 196, 64, 46, -0.12, "#f2f0ea");
    ellipse(ctx, 124, 190, 40, 26, -0.12, "#e4e0d8", false);
    ctx.fillStyle = "#8a6a4a"; ctx.fillRect(104, 196, 34, 5); ctx.fillRect(108, 206, 34, 5); // checker bars
    ellipse(ctx, 178, 142, 26, 34, 0.2, "#e8e4dc");
    circle(ctx, 186, 104, 22, "#f2f0ea");
    // a little leg band (the feature)
    ctx.fillStyle = "#3a8ae8"; ctx.fillRect(136, 252, 8, 6);
    circle(ctx, 192, 98, 5, "#f2763a", false);
    eye(ctx, 192, 98, 2.8);
    ellipse(ctx, 206, 102, 6, 3.5, 0, "#ffffff", false);
    path(ctx, [[204, 104], [222, 108], [204, 112]]); fill(ctx, "#c8a8a0");
  },
};

/** Draw every barn bird once ("bn-<id>"). */
export function buildBarnTextures(scene) {
  for (const bird of BARN_BIRDS) {
    const key = `bn-${bird.id}`;
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, ART_SIZE, ART_SIZE);
    const ctx = tex.getContext();
    ctx.lineJoin = "round";
    (DRAW[bird.id] ?? MORE_DRAW[bird.id])(ctx); // (the pheasant moved here from the common birds and keeps its drawing)
    tex.refresh();
  }
}

/** The axe that sometimes turns up in Birdination ("bn-axe"). Its answer is "Pearl". */
export function buildAxeTexture(scene) {
  if (scene.textures.exists("bn-axe")) return;
  const tex = scene.textures.createCanvas("bn-axe", ART_SIZE, ART_SIZE);
  const ctx = tex.getContext();
  ctx.lineJoin = "round";
  // wooden handle, leaning
  ctx.save(); ctx.translate(150, 160); ctx.rotate(-0.55);
  ctx.beginPath(); ctx.roundRect(-9, -40, 18, 190, 8); fill(ctx, "#8a5a2a");
  ctx.strokeStyle = "rgba(60,30,10,0.6)"; ctx.lineWidth = 2;
  for (const y of [0, 40, 80, 120]) { ctx.beginPath(); ctx.moveTo(-5, y); ctx.lineTo(4, y + 18); ctx.stroke(); }
  // the head
  path(ctx, [[-10, -44], [70, -86], [86, -40], [76, 6], [-10, -16]]); fill(ctx, "#9aa2aa");
  path(ctx, [[70, -86], [86, -40], [76, 6], [70, -10], [74, -46]]); fill(ctx, "#d8dee4", false);
  // red drips on the blade
  ctx.fillStyle = "#a8101a";
  for (const [x, y, h] of [[78, -30, 26], [72, -6, 18], [62, -60, 14]]) {
    ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y); ctx.lineTo(x + 3, y + h); ctx.arc(x, y + h, 3, 0, Math.PI); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // a stray yellow feather on the floor
  ctx.save(); ctx.translate(220, 262); ctx.rotate(0.4);
  ellipse(ctx, 0, 0, 22, 7, 0, "#f6dc5a");
  ctx.restore();
  tex.refresh();
}
