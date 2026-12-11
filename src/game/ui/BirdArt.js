// Birdination's bird portraits (the first 20 here, the rest in BirdArtMore.js), drawn in code (canvas) once at startup:
// "bn-<id>", ART_SIZE × ART_SIZE (see BIRDS in logic/Birdination.js — each
// bird's signature feature is drawn right at its spotlight focal point).
// Also "bn-spot": the soft-edged spotlight overlay (black with a clear hole).

import { ART_SIZE, BIRDS, VARIANTS } from "../logic/Birdination.js";

import { LINE, circle, ellipse, eye, feet, fill, path, perch } from "./BirdArtKit.js";
import { MORE_DRAW } from "./BirdArtMore.js";
import { NEW_DRAW } from "./BirdArtNew.js";
import { VARIANT_LOOKS } from "./BirdArtVariants.js";
import { buildBarnTextures } from "./BirdArtBarn.js";

const DRAW = {
  // p: colour overrides for the colour morphs (ui/BirdArtVariants.js); p.wingMarks / p.bodyMarks draw extra markings
  cockatiel(ctx, p = {}) {
    perch(ctx);
    // tail
    path(ctx, [[110, 180], [40, 270], [62, 276], [130, 200]]); fill(ctx, p.tail ?? "#8f8f8f");
    // grey body
    ellipse(ctx, 140, 165, 52, 72, 0.35, p.body ?? "#a6a6a6");
    p.bodyMarks?.(ctx);
    // wing with white patch
    ellipse(ctx, 125, 170, 30, 55, 0.4, p.wing ?? "#8a8a8a");
    ellipse(ctx, 140, 140, 16, 26, 0.4, p.patch ?? "#f4f4f0", false);
    p.wingMarks?.(ctx);
    // yellow head + crest
    circle(ctx, 172, 98, 34, p.head ?? "#f6dc5a");
    path(ctx, [[160, 70], [150, 18], [168, 22], [176, 68]]); fill(ctx, p.crest ?? p.head ?? "#f6dc5a");
    path(ctx, [[172, 68], [175, 26], [188, 34], [184, 70]]); fill(ctx, p.crest2 ?? "#e8c840");
    // orange cheek patch
    if (p.cheek !== null) circle(ctx, 182, 106, 12, p.cheek ?? "#f08a3a", false);
    eye(ctx, 186, 88, 5, p.eye ?? "#111");
    path(ctx, [[204, 94], [218, 102], [204, 110]]); fill(ctx, p.beak ?? "#9a8a8a");
    feet(ctx, [142, 162], 236, p.feet);
    p.after?.(ctx); // (the drawn pet birds' extras: Heather's angry eyebrows)
  },
  bluejay(ctx) {
    perch(ctx);
    // tail with bars
    path(ctx, [[96, 196], [30, 262], [52, 276], [120, 214]]); fill(ctx, "#3f78c8");
    ctx.strokeStyle = "#111"; ctx.lineWidth = 3;
    for (let k = 1; k < 4; k++) { const t = k / 4; ctx.beginPath(); ctx.moveTo(96 - 66 * t, 196 + 66 * t); ctx.lineTo(120 - 68 * t, 214 + 62 * t); ctx.stroke(); }
    // body: blue back, white belly
    ellipse(ctx, 150, 168, 56, 62, 0.3, "#5a90d8");
    ellipse(ctx, 172, 186, 34, 38, 0.2, "#f2f2ee", false);
    // barred wing (the feature)
    ellipse(ctx, 132, 172, 34, 48, 0.45, "#3f78c8");
    ctx.save(); ctx.beginPath(); ctx.ellipse(132, 172, 34, 48, 0.45, 0, Math.PI * 2); ctx.clip();
    for (let y = 136; y < 222; y += 10) { ctx.fillStyle = "#111"; ctx.fillRect(90, y, 90, 3.5); }
    ctx.fillStyle = "#fff"; for (let y = 141; y < 222; y += 20) ctx.fillRect(98, y + 2, 14, 4);
    ctx.restore();
    // head with crest + black necklace
    circle(ctx, 186, 102, 30, "#5a90d8");
    path(ctx, [[170, 80], [158, 44], [190, 74]]); fill(ctx, "#5a90d8");
    ellipse(ctx, 196, 112, 18, 13, 0, "#f2f2ee", false);
    ctx.strokeStyle = "#111"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(190, 108, 24, 0.2, 2.1); ctx.stroke();
    eye(ctx, 196, 96, 5);
    path(ctx, [[212, 98], [232, 104], [212, 110]]); fill(ctx, "#222");
    feet(ctx, [146, 168], 236, "#333");
  },
  toucan(ctx) {
    perch(ctx);
    path(ctx, [[90, 190], [70, 270], [96, 272], [112, 200]]); fill(ctx, "#111");
    ellipse(ctx, 118, 170, 46, 66, 0.15, "#1a1a1a");
    ellipse(ctx, 132, 128, 26, 20, 0.1, "#fffbe8", false); // white throat
    circle(ctx, 128, 108, 28, "#1a1a1a");
    circle(ctx, 140, 104, 10, "#5ab0f0", false); eye(ctx, 140, 104, 5);
    // huge beak: orange-yellow with red line and black tip
    ctx.beginPath(); ctx.moveTo(150, 92); ctx.quadraticCurveTo(230, 74, 278, 116); ctx.quadraticCurveTo(228, 130, 152, 124); ctx.closePath();
    const g = ctx.createLinearGradient(150, 90, 278, 120); g.addColorStop(0, "#f6d23a"); g.addColorStop(0.7, "#f39a1e"); g.addColorStop(1, "#e8602a");
    fill(ctx, g);
    ctx.beginPath(); ctx.moveTo(254, 104); ctx.quadraticCurveTo(268, 108, 278, 116); ctx.quadraticCurveTo(266, 120, 254, 121); ctx.closePath(); fill(ctx, "#111", false);
    ctx.strokeStyle = "#d8302a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(156, 110); ctx.quadraticCurveTo(210, 104, 252, 112); ctx.stroke();
    feet(ctx, [112, 132], 236, "#5a7ab0");
  },
  flamingo(ctx) {
    // water
    ctx.fillStyle = "rgba(120,190,230,0.35)"; ctx.fillRect(0, 262, 300, 38);
    // legs
    ctx.strokeStyle = "#e8708a"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(118, 200); ctx.lineTo(120, 280); ctx.moveTo(126, 200); ctx.lineTo(140, 240); ctx.lineTo(118, 244); ctx.stroke();
    // body
    ellipse(ctx, 110, 180, 56, 34, -0.15, "#f7a0b4");
    path(ctx, [[60, 180], [24, 196], [62, 196]]); fill(ctx, "#f28aa2");
    ellipse(ctx, 100, 176, 34, 20, -0.15, "#f28aa2", false);
    // S-shaped neck
    ctx.strokeStyle = LINE; ctx.lineWidth = 17; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(148, 168); ctx.bezierCurveTo(196, 150, 120, 120, 150, 86); ctx.quadraticCurveTo(162, 72, 178, 80); ctx.stroke();
    ctx.strokeStyle = "#f7a0b4"; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(148, 168); ctx.bezierCurveTo(196, 150, 120, 120, 150, 86); ctx.quadraticCurveTo(162, 72, 178, 80); ctx.stroke();
    circle(ctx, 180, 82, 14, "#f7a0b4");
    eye(ctx, 182, 78, 3.5, "#f2c94c");
    // bent bill: pale pink, sharply bent, black tip
    ctx.beginPath(); ctx.moveTo(190, 78); ctx.lineTo(210, 84); ctx.quadraticCurveTo(218, 96, 210, 112); ctx.lineTo(200, 106); ctx.quadraticCurveTo(204, 96, 190, 90); ctx.closePath(); fill(ctx, "#ffe0e6");
    ctx.beginPath(); ctx.moveTo(214, 98); ctx.quadraticCurveTo(216, 106, 210, 112); ctx.lineTo(202, 106); ctx.quadraticCurveTo(206, 101, 206, 96); ctx.closePath(); fill(ctx, "#111", false);
  },
  snowyowl(ctx) {
    perch(ctx, 244);
    // round white body with dark speckles
    ellipse(ctx, 150, 170, 74, 82, 0, "#f6f6f2");
    ctx.fillStyle = "#2a2a2a";
    for (let k = 0; k < 46; k++) {
      const a = k * 2.399, r = 30 + (k % 7) * 8;
      const x = 150 + Math.cos(a) * r * 0.9, y = 190 + Math.sin(a) * r * 0.6;
      ctx.beginPath(); ctx.ellipse(x, y, 4, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    }
    // face disc with golden eyes
    ellipse(ctx, 150, 104, 52, 44, 0, "#fbfbf8");
    for (let k = 0; k < 10; k++) { ctx.fillStyle = "#3a3a3a"; ctx.beginPath(); ctx.ellipse(110 + k * 9, 70 + (k % 2) * 4, 2.5, 1.6, 0, 0, Math.PI * 2); ctx.fill(); }
    for (const x of [130, 170]) {
      circle(ctx, x, 104, 14, "#f2c42a");
      circle(ctx, x, 104, 7, "#111", false);
      circle(ctx, x + 3, 100, 2.5, "#fff", false);
    }
    path(ctx, [[144, 114], [156, 114], [150, 128]]); fill(ctx, "#2a2a2a");
    feet(ctx, [132, 168], 244, "#eee");
  },
  budgie(ctx, p = {}) {
    perch(ctx);
    path(ctx, [[104, 196], [56, 272], [76, 278], [122, 208]]); fill(ctx, p.tail ?? "#2a5ab0");
    // green belly
    ellipse(ctx, 156, 176, 46, 64, 0.2, p.body ?? "#6cc04a");
    // back with wavy black-and-yellow bars (the feature)
    ellipse(ctx, 130, 160, 36, 54, 0.35, p.back ?? "#f2e04a");
    ctx.save(); ctx.beginPath(); ctx.ellipse(130, 160, 36, 54, 0.35, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = p.bars ?? "#111"; ctx.lineWidth = 3.5;
    for (let y = 108; y < 220; y += 9) {
      ctx.beginPath();
      for (let x = 90; x <= 175; x += 5) ctx.lineTo(x, y + Math.sin(x / 7) * 3 + (x - 90) * 0.25);
      ctx.stroke();
    }
    ctx.restore();
    // yellow face with spots
    circle(ctx, 176, 104, 28, p.face ?? "#f6e45a");
    for (const [x, y] of [[166, 126], [178, 128], [190, 124]]) circle(ctx, x, y, 3, p.spots ?? "#111", false);
    ctx.fillStyle = p.cheek ?? "#3a3a8a"; ctx.beginPath(); ctx.ellipse(194, 118, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
    eye(ctx, 184, 98, 4.5, p.eye ?? "#111");
    path(ctx, [[198, 100], [208, 108], [198, 114]]); fill(ctx, "#e8b860");
    circle(ctx, 196, 96, 4, p.cere ?? "#7a9ad8", false); // blue cere
    feet(ctx, [144, 164], 236, "#b0a0c0");
    p.after?.(ctx); // (the drawn pet birds' extras: Butterfly's spots)
  },
  cardinal(ctx) {
    perch(ctx);
    path(ctx, [[104, 190], [40, 262], [64, 274], [124, 206]]); fill(ctx, "#b81e2e");
    ellipse(ctx, 146, 166, 54, 66, 0.3, "#d6283a");
    ellipse(ctx, 128, 170, 30, 50, 0.4, "#b81e2e", false);
    // head + tall red crest
    circle(ctx, 174, 98, 30, "#d6283a");
    path(ctx, [[156, 82], [146, 34], [184, 74]]); fill(ctx, "#d6283a");
    // black face mask around the beak
    ctx.beginPath(); ctx.moveTo(176, 90); ctx.quadraticCurveTo(208, 84, 212, 98); ctx.quadraticCurveTo(206, 124, 180, 118); ctx.closePath(); fill(ctx, "#111", false);
    eye(ctx, 184, 94, 4.5);
    circle(ctx, 186, 92, 1.5, "#fff", false);
    // stout orange-red seed beak
    path(ctx, [[198, 92], [220, 101], [198, 112]]); fill(ctx, "#f2763a");
    feet(ctx, [144, 166], 236, "#c98a8a");
  },
  puffin(ctx) {
    // rock
    ctx.beginPath(); ctx.moveTo(30, 270); ctx.quadraticCurveTo(150, 226, 270, 270); ctx.lineTo(270, 300); ctx.lineTo(30, 300); ctx.closePath(); fill(ctx, "#8a8a8a");
    feet(ctx, [140, 160], 254, "#f2763a");
    ellipse(ctx, 150, 180, 50, 72, 0, "#1a1a1a");
    ellipse(ctx, 160, 196, 32, 52, 0, "#f6f6f2", false);
    // white face
    circle(ctx, 172, 108, 32, "#1a1a1a");
    ellipse(ctx, 176, 110, 24, 22, 0, "#ecece6", false);
    eye(ctx, 178, 104, 4.5);
    ctx.strokeStyle = "#e85a3a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(178, 104, 7, 0, Math.PI * 2); ctx.stroke();
    // big striped triangular beak
    path(ctx, [[196, 94], [236, 108], [196, 126]]); fill(ctx, "#f2763a");
    ctx.save(); path(ctx, [[196, 94], [236, 108], [196, 126]]); ctx.clip();
    ctx.fillStyle = "#6a7a8a"; ctx.fillRect(196, 90, 9, 40);
    ctx.fillStyle = "#f2c94c"; ctx.fillRect(205, 90, 4, 40);
    ctx.strokeStyle = "#f6c0a0"; ctx.lineWidth = 2;
    for (const x of [214, 222]) { ctx.beginPath(); ctx.moveTo(x, 96); ctx.lineTo(x, 124); ctx.stroke(); }
    ctx.restore();
  },
  peacock(ctx) {
    // fanned tail full of eye-spots
    for (let k = 0; k < 9; k++) {
      const a = -Math.PI * 0.95 + (k * Math.PI * 0.9) / 8;
      const x = 150 + Math.cos(a) * 110, y = 200 + Math.sin(a) * 120;
      ctx.strokeStyle = "#2a6a3a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(150, 200); ctx.lineTo(x, y); ctx.stroke();
      ellipse(ctx, x, y, 22, 26, a + Math.PI / 2, "#3a9a5a", false);
    }
    // the featured eye-spot (top left)
    const spot = (x, y, s) => {
      ellipse(ctx, x, y, 22 * s, 26 * s, 0.4, "#3aa060", false);
      ellipse(ctx, x, y, 16 * s, 19 * s, 0.4, "#f2c94c", false);
      ellipse(ctx, x, y, 11 * s, 14 * s, 0.4, "#2ab0a0", false);
      ellipse(ctx, x, y + 1, 7 * s, 9 * s, 0.4, "#1a3a9a", false);
      ellipse(ctx, x - 1, y, 3.5 * s, 4.5 * s, 0.4, "#0a1a4a", false);
    };
    for (let k = 0; k < 9; k++) {
      const a = -Math.PI * 0.95 + (k * Math.PI * 0.9) / 8;
      spot(150 + Math.cos(a) * 110, 200 + Math.sin(a) * 120, 0.8);
    }
    spot(92, 86, 1.25);
    for (let k = 0; k < 5; k++) { const a = -Math.PI * 0.7 + k * 0.32; spot(150 + Math.cos(a) * 66, 200 + Math.sin(a) * 70, 0.6); }
    // blue body
    ellipse(ctx, 150, 214, 22, 40, 0, "#1a5ad0");
    ctx.strokeStyle = LINE; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(150, 190); ctx.quadraticCurveTo(158, 166, 152, 150); ctx.stroke();
    ctx.strokeStyle = "#1a5ad0"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(150, 190); ctx.quadraticCurveTo(158, 166, 152, 150); ctx.stroke();
    circle(ctx, 152, 146, 9, "#1a5ad0");
    for (let k = 0; k < 3; k++) { ctx.strokeStyle = "#1a5ad0"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(152, 138); ctx.lineTo(146 + k * 6, 124); ctx.stroke(); circle(ctx, 146 + k * 6, 123, 2, "#1a5ad0", false); }
    eye(ctx, 155, 144, 2.2);
  },
  penguin(ctx) {
    ctx.fillStyle = "#e8f4fb"; ctx.fillRect(0, 262, 300, 38);
    feet(ctx, [136, 166], 262, "#333");
    ellipse(ctx, 150, 176, 62, 88, 0, "#1a1f2a");
    ellipse(ctx, 156, 190, 44, 70, 0, "#fbfbf6", false);
    // golden neck patch (the feature) fading into pale yellow chest
    const g = ctx.createLinearGradient(150, 96, 150, 160); g.addColorStop(0, "#f2a51e"); g.addColorStop(1, "rgba(250,240,190,0.9)");
    ctx.beginPath(); ctx.ellipse(168, 120, 18, 30, -0.3, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    // black head
    circle(ctx, 152, 88, 30, "#1a1f2a");
    ctx.beginPath(); ctx.ellipse(172, 98, 8, 12, -0.4, 0, Math.PI * 2); ctx.fillStyle = "#f6b830"; ctx.fill(); // ear patch
    eye(ctx, 162, 84, 3.5);
    // long beak with orange stripe
    path(ctx, [[176, 86], [210, 96], [176, 98]]); fill(ctx, "#1a1f2a");
    ctx.strokeStyle = "#f2763a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(180, 95); ctx.lineTo(202, 96); ctx.stroke();
    // flipper
    ellipse(ctx, 102, 182, 14, 46, 0.25, "#1a1f2a");
  },
  hummingbird(ctx) {
    // flower
    ctx.strokeStyle = "#4f8a3a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(264, 300); ctx.quadraticCurveTo(250, 200, 262, 150); ctx.stroke();
    for (let k = 0; k < 5; k++) ellipse(ctx, 262 + Math.cos(k * 1.25) * 10, 140 + Math.sin(k * 1.25) * 10, 9, 14, k * 1.25, "#e05a9a");
    // blurred wings
    ctx.globalAlpha = 0.45;
    ellipse(ctx, 120, 92, 22, 66, -0.9, "#c8dcd0", false);
    ellipse(ctx, 108, 120, 18, 58, -1.3, "#c8dcd0", false);
    ctx.globalAlpha = 1;
    // tail
    path(ctx, [[110, 170], [60, 214], [76, 224], [126, 184]]); fill(ctx, "#3a6a4a");
    // green body, pale belly
    ellipse(ctx, 140, 158, 40, 26, -0.45, "#3aa06a");
    ellipse(ctx, 150, 168, 22, 13, -0.45, "#e8efe0", false);
    // head + ruby throat gorget (the feature)
    circle(ctx, 172, 124, 18, "#3aa06a");
    ctx.beginPath(); ctx.moveTo(160, 128); ctx.quadraticCurveTo(170, 150, 186, 136); ctx.quadraticCurveTo(182, 128, 176, 126); ctx.closePath();
    const g = ctx.createLinearGradient(160, 126, 186, 146); g.addColorStop(0, "#ff3a4a"); g.addColorStop(0.5, "#c8102a"); g.addColorStop(1, "#ff6a5a");
    ctx.fillStyle = g; ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.beginPath(); ctx.ellipse(170, 134, 4, 2, -0.5, 0, Math.PI * 2); ctx.fill();
    eye(ctx, 178, 118, 3.2);
    // long needle beak
    ctx.strokeStyle = "#1a1a1a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(188, 120); ctx.lineTo(246, 132); ctx.stroke();
  },
  eagle(ctx) {
    perch(ctx);
    path(ctx, [[110, 200], [70, 272], [130, 276], [140, 210]]); fill(ctx, "#f6f6f2"); // white tail
    ellipse(ctx, 140, 170, 58, 74, 0.2, "#5a3a22");
    ellipse(ctx, 122, 176, 32, 58, 0.35, "#4a2e1a", false);
    // white head
    circle(ctx, 178, 98, 34, "#fbfbf8");
    ellipse(ctx, 160, 124, 26, 14, 0.2, "#fbfbf8", false);
    // fierce brow + eye
    ctx.fillStyle = "#f2c42a"; ctx.beginPath(); ctx.arc(188, 92, 5.5, 0, Math.PI * 2); ctx.fill();
    circle(ctx, 189, 92, 2.6, "#111", false);
    ctx.strokeStyle = "#5a5a5a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(180, 84); ctx.lineTo(196, 86); ctx.stroke();
    // hooked yellow beak
    ctx.beginPath(); ctx.moveTo(200, 88); ctx.quadraticCurveTo(232, 86, 236, 104); ctx.quadraticCurveTo(234, 116, 226, 112); ctx.quadraticCurveTo(226, 104, 218, 104); ctx.lineTo(202, 108); ctx.closePath(); fill(ctx, "#f6c22a");
    feet(ctx, [140, 162], 236, "#f6c22a");
  },
  lorikeet(ctx) {
    perch(ctx);
    path(ctx, [[120, 200], [84, 280], [106, 284], [140, 210]]); fill(ctx, "#2f9a44"); // long green tail
    ellipse(ctx, 148, 168, 44, 64, -0.15, "#2fae4a");
    ellipse(ctx, 128, 176, 24, 50, -0.1, "#24903c", false); // wing
    // orange-red chest edged in yellow
    ellipse(ctx, 166, 148, 28, 30, -0.1, "#f2c230", false);
    ellipse(ctx, 166, 146, 24, 26, -0.1, "#f2542a", false);
    ctx.fillStyle = "#3a4fd0"; ctx.beginPath(); ctx.ellipse(160, 186, 18, 12, 0, 0, Math.PI * 2); ctx.fill(); // blue belly
    // violet-blue head (the feature) with a red hooked beak
    circle(ctx, 174, 94, 32, "#3a4fd0");
    ctx.fillStyle = "#6a5ae0"; ctx.beginPath(); ctx.ellipse(166, 82, 16, 10, -0.3, 0, Math.PI * 2); ctx.fill();
    circle(ctx, 188, 90, 7, "#f2763a", false);
    eye(ctx, 188, 90, 4);
    ctx.beginPath(); ctx.moveTo(200, 92); ctx.quadraticCurveTo(226, 94, 222, 118); ctx.quadraticCurveTo(212, 110, 200, 110); ctx.closePath(); fill(ctx, "#e8322a");
    feet(ctx, [146, 166], 236, "#8a8a8a");
  },
  africangrey(ctx) {
    // bright red tail (the feature) hangs below the perch
    path(ctx, [[126, 196], [94, 262], [118, 272], [140, 266], [150, 204]]); fill(ctx, "#d8202a");
    ctx.strokeStyle = "rgba(120,10,15,0.55)"; ctx.lineWidth = 2;
    for (const [a, b] of [[[132, 210], [112, 262]], [[142, 210], [130, 268]]]) { ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); }
    perch(ctx, 206);
    ellipse(ctx, 152, 142, 48, 66, -0.1, "#9aa0a8");
    ellipse(ctx, 134, 150, 28, 52, -0.05, "#7a808a", false); // darker wing
    // scalloped feathers
    ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = 2;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { ctx.beginPath(); ctx.arc(150 + c * 14 - r * 2, 120 + r * 16, 7, 0.2, Math.PI - 0.2); ctx.stroke(); }
    circle(ctx, 166, 74, 32, "#a6acb4");
    ellipse(ctx, 180, 76, 16, 15, 0, "#eef0f2", false); // pale face patch
    circle(ctx, 182, 72, 6, "#f2e6a0", false);
    eye(ctx, 182, 72, 3.2);
    // black hooked beak
    ctx.beginPath(); ctx.moveTo(194, 70); ctx.quadraticCurveTo(222, 70, 218, 96); ctx.quadraticCurveTo(208, 90, 196, 90); ctx.closePath(); fill(ctx, "#1a1a1a");
    feet(ctx, [146, 166], 206, "#6a6a6a");
  },
  raven(ctx) {
    perch(ctx);
    path(ctx, [[96, 196], [44, 236], [56, 252], [74, 246], [120, 214]]); fill(ctx, "#1c1c26"); // wedge tail
    ellipse(ctx, 136, 168, 66, 46, -0.35, "#1c1c26");
    // blue-purple sheen
    ctx.strokeStyle = "rgba(110,120,220,0.55)"; ctx.lineWidth = 3;
    for (const k of [0, 1, 2]) { ctx.beginPath(); ctx.arc(126 + k * 10, 160 + k * 4, 30, -2.6, -1.8); ctx.stroke(); }
    circle(ctx, 186, 104, 30, "#1c1c26");
    // shaggy throat feathers (part of the feature)
    ctx.beginPath(); ctx.moveTo(172, 124);
    for (let k = 0; k < 6; k++) ctx.lineTo(176 + k * 5, 140 + (k % 2) * 8);
    ctx.lineTo(206, 120); ctx.closePath(); fill(ctx, "#1c1c26");
    eye(ctx, 192, 96, 4, "#3a2a1a");
    // heavy black bill
    ctx.beginPath(); ctx.moveTo(206, 92); ctx.quadraticCurveTo(240, 94, 248, 110); ctx.quadraticCurveTo(232, 120, 206, 118); ctx.closePath(); fill(ctx, "#262630");
    ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(210, 104); ctx.lineTo(240, 108); ctx.stroke();
    feet(ctx, [146, 168], 236, "#2a2a2a");
  },
  goose(ctx) {
    ctx.fillStyle = "#9ac56a"; ctx.fillRect(0, 262, 300, 38);
    feet(ctx, [126, 150], 262, "#1a1a1a");
    path(ctx, [[66, 190], [34, 176], [44, 206]]); fill(ctx, "#1a1a1a"); // black tail
    ellipse(ctx, 128, 204, 72, 44, -0.08, "#8a7058");
    ellipse(ctx, 160, 214, 36, 28, 0, "#e8e0d2", false); // pale breast
    ellipse(ctx, 110, 196, 46, 24, -0.15, "#6e5642", false); // wing
    ctx.strokeStyle = "rgba(240,230,215,0.6)"; ctx.lineWidth = 2;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(80 + k * 16, 188 + k * 2); ctx.lineTo(92 + k * 16, 204 + k * 2); ctx.stroke(); }
    // long black neck + head with the white chin strap (the feature)
    ctx.strokeStyle = LINE; ctx.lineWidth = 26; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(170, 186); ctx.quadraticCurveTo(170, 120, 182, 84); ctx.stroke();
    ctx.strokeStyle = "#1a1a1a"; ctx.lineWidth = 20;
    ctx.beginPath(); ctx.moveTo(170, 186); ctx.quadraticCurveTo(170, 120, 182, 84); ctx.stroke();
    ellipse(ctx, 188, 74, 24, 17, 0.1, "#1a1a1a");
    ctx.beginPath(); ctx.ellipse(180, 84, 13, 8, 0.4, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill();
    eye(ctx, 196, 68, 3.2);
    path(ctx, [[208, 70], [234, 76], [208, 84]]); fill(ctx, "#1a1a1a");
  },
  chicken(ctx, p = {}) {
    ctx.fillStyle = "#c9a86a"; ctx.fillRect(0, 262, 300, 38);
    feet(ctx, [134, 158], 262, p.legs ?? "#f2b830");
    // arching black-green tail feathers
    const tail = p.tail ?? ["#1e3a2a", "#2a4a34"];
    for (const [a, c] of [[-0.2, tail[0]], [0.2, tail[1]], [0.6, tail[0]]]) {
      ctx.save(); ctx.translate(92, 176); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-30, -80, -4, -100); ctx.quadraticCurveTo(-6, -60, 18, -6); ctx.closePath(); fill(ctx, c);
      ctx.restore();
    }
    ellipse(ctx, 140, 192, 64, 54, 0, p.body ?? "#c8622a");
    p.bodyMarks?.(ctx); // (speckles or barring, clipped to the body)
    ellipse(ctx, 124, 196, 36, 28, -0.2, p.wing ?? "#a84a1e", false); // wing
    ctx.strokeStyle = p.wingLines ?? "rgba(255,210,150,0.6)"; ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(124, 196, 12 + k * 8, 0.3, 1.6); ctx.stroke(); }
    ellipse(ctx, 170, 140, 26, 40, 0.2, p.neck ?? "#e08a3a", false); // neck hackles
    circle(ctx, 176, 100, 24, p.head ?? p.neck ?? "#e08a3a");
    p.headMarks?.(ctx);
    // red comb + wattles (the feature)
    ctx.beginPath(); ctx.moveTo(158, 84);
    for (const [x, y] of [[160, 66], [168, 76], [174, 58], [182, 74], [190, 62], [194, 80]]) ctx.lineTo(x, y);
    ctx.quadraticCurveTo(178, 90, 158, 84); fill(ctx, "#e02a2a");
    ellipse(ctx, 196, 120, 8, 13, 0, "#e02a2a");
    ellipse(ctx, 180, 104, 7, 6, 0, "#e04a3a", false); // red face
    eye(ctx, 184, 96, 3.6, "#c87a1a");
    circle(ctx, 184, 96, 1.8, "#111", false);
    path(ctx, [[196, 98], [214, 104], [196, 110]]); fill(ctx, "#f2b830");
  },
  duck(ctx) {
    // pond
    ctx.fillStyle = "#7ab8d8"; ctx.fillRect(0, 222, 300, 78);
    ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 3;
    for (const [x, y] of [[40, 248], [210, 262], [120, 284]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40, y); ctx.stroke(); }
    ellipse(ctx, 138, 200, 76, 38, 0, "#c8c2b8");
    ellipse(ctx, 196, 194, 28, 28, 0, "#7a3a22", false); // chestnut breast
    ellipse(ctx, 116, 190, 48, 20, -0.08, "#8a7a6a", false); // wing
    ctx.fillStyle = "#3a5ad8"; ctx.fillRect(96, 192, 26, 8); // blue speculum
    // curly black tail
    ctx.fillStyle = "#1a1a1a"; ctx.beginPath(); ctx.ellipse(64, 192, 14, 9, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#1a1a1a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(66, 178, 7, 0.5, Math.PI * 1.6); ctx.stroke();
    // white neck ring, glossy green head (the feature)
    ellipse(ctx, 188, 160, 16, 22, 0, "#7a3a22", false);
    ellipse(ctx, 186, 138, 17, 5, 0, "#ffffff", false);
    circle(ctx, 186, 106, 28, "#1f7a4a");
    ctx.fillStyle = "rgba(120,80,200,0.45)"; ctx.beginPath(); ctx.ellipse(176, 96, 12, 8, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(180,255,200,0.4)"; ctx.beginPath(); ctx.ellipse(196, 116, 8, 5, 0.4, 0, Math.PI * 2); ctx.fill();
    eye(ctx, 196, 98, 3.4);
    // yellow bill
    ctx.beginPath(); ctx.moveTo(208, 102); ctx.quadraticCurveTo(240, 100, 242, 112); ctx.quadraticCurveTo(232, 120, 208, 116); ctx.closePath(); fill(ctx, "#f2c830");
  },
  pigeon(ctx) {
    ctx.fillStyle = "#b8b4a8"; ctx.fillRect(0, 262, 300, 38);
    feet(ctx, [140, 162], 262, "#e07a8a");
    path(ctx, [[86, 196], [44, 214], [50, 230], [100, 212]]); fill(ctx, "#5a6070"); // tail
    ellipse(ctx, 140, 196, 64, 46, -0.12, "#8f96a8");
    ellipse(ctx, 124, 190, 40, 26, -0.12, "#aab0c0", false); // wing
    ctx.fillStyle = "#1a1a24"; ctx.fillRect(104, 196, 34, 5); ctx.fillRect(108, 206, 34, 5); // two wing bars
    // iridescent green-purple neck (the feature)
    ctx.beginPath(); ctx.ellipse(178, 142, 26, 34, 0.2, 0, Math.PI * 2);
    const g = ctx.createLinearGradient(160, 116, 196, 170); g.addColorStop(0, "#3aa070"); g.addColorStop(0.5, "#8a4ab0"); g.addColorStop(1, "#3aa070");
    fill(ctx, g);
    circle(ctx, 186, 104, 22, "#7a8296");
    circle(ctx, 192, 98, 5, "#f2763a", false);
    eye(ctx, 192, 98, 2.8);
    ellipse(ctx, 206, 102, 5, 3, 0, "#f0f0f0", false); // white cere
    path(ctx, [[204, 104], [222, 108], [204, 112]]); fill(ctx, "#3a3a3a");
  },
  dove(ctx) {
    perch(ctx);
    path(ctx, [[110, 194], [48, 262], [66, 268], [128, 210]]); fill(ctx, "#a88a6e"); // long pointed tail
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(52, 262); ctx.lineTo(64, 266); ctx.stroke();
    ellipse(ctx, 152, 172, 58, 40, -0.25, "#d4b496");
    // tan wing with black spots (the feature)
    ellipse(ctx, 132, 168, 40, 24, -0.2, "#bfa080", false);
    for (const [x, y] of [[112, 168], [124, 160], [134, 176], [146, 164], [120, 180], [140, 154]]) ellipse(ctx, x, y, 5, 3.5, -0.2, "#1a1a1a", false);
    ellipse(ctx, 178, 160, 22, 20, 0, "#e4c4b0", false); // rosy breast
    circle(ctx, 196, 120, 20, "#c8aa8e");
    circle(ctx, 202, 116, 6, "#9ac8e8", false); // pale blue eye-ring
    eye(ctx, 202, 116, 3);
    ellipse(ctx, 200, 130, 4, 2.5, 0.3, "#1a1a1a", false); // cheek spot
    ctx.strokeStyle = "#2a2a2a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(214, 120); ctx.lineTo(228, 124); ctx.stroke();
    feet(ctx, [150, 170], 236, "#d8808a");
  },
};

export function buildBirdinationTextures(scene) {
  for (const bird of BIRDS) {
    const key = `bn-${bird.id}`;
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, ART_SIZE, ART_SIZE);
    const ctx = tex.getContext();
    ctx.lineJoin = "round";
    (DRAW[bird.id] ?? MORE_DRAW[bird.id] ?? NEW_DRAW[bird.id])(ctx);
    tex.refresh();
  }
  // colour morphs: the base bird's drawing in the morph's colours (BirdArtVariants.js)
  for (const v of VARIANTS) {
    const key = `bn-${v.id}`;
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, ART_SIZE, ART_SIZE);
    const ctx = tex.getContext();
    ctx.lineJoin = "round";
    (DRAW[v.base] ?? MORE_DRAW[v.base])(ctx, VARIANT_LOOKS[v.id]);
    tex.refresh();
  }
  buildBarnTextures(scene); // Pearl's barn birds (BirdArtBarn.js)
  // Spotlight overlay: black everywhere except a soft-edged hole (radius 40 of 800)
  if (!scene.textures.exists("bn-spot")) {
    const S = 800;
    const tex = scene.textures.createCanvas("bn-spot", S, S);
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(S / 2, S / 2, 30, S / 2, S / 2, 52);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.75, "rgba(0,0,0,0.55)");
    g.addColorStop(1, "rgba(0,0,0,1)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    // a faint warm glow at the centre
    const glow = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, 40);
    glow.addColorStop(0, "rgba(255,240,200,0.12)");
    glow.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, S, S);
    tex.refresh();
  }
}
