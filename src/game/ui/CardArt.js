// Birditaire playing cards, drawn in code (HTML5 canvas) once at startup at
// 2× resolution, so they stay crisp at phone size:
//   "card-<suit>-<rank>"  e.g. "card-cardinals-12" (the Queen of Cardinals)
//   "card-back"           perch-wood back with a feather
// Every suit has its own bird silhouette as well as its own colour:
//   Cardinals (crimson) — crested songbird      Orioles (amber) — round, crestless, black hood
//   Ravens (charcoal)   — heavy-beaked, crestless  Blue Jays (navy) — crested, barred tail
// So cards of the same colour family (warm or cool) can still be told apart.

import { RANK_NAMES, SUITS } from "../logic/Birditaire.js";

export const CARD_TEX_W = 100;
export const CARD_TEX_H = 140;

const css = (hex) => `#${hex.toString(16).padStart(6, "0")}`;
const PAPER = "#fffaf0";
const INK = "#2a2420";

/**
 * A suit emblem — a little bird facing right — centred on (0,0), about `s` px tall.
 * suitIndex: 0 cardinals, 1 orioles, 2 ravens, 3 blue jays.
 */
export function drawEmblem(ctx, suitIndex, s, color) {
  const k = s / 40;
  ctx.save();
  ctx.scale(k, k);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineJoin = "round";
  // tail
  ctx.beginPath();
  if (suitIndex === 3) { ctx.moveTo(-10, 4); ctx.lineTo(-22, 14); ctx.lineTo(-17, 18); ctx.lineTo(-6, 9); }
  else if (suitIndex === 2) { ctx.moveTo(-10, 4); ctx.lineTo(-23, 9); ctx.lineTo(-21, 15); ctx.lineTo(-7, 10); }
  else { ctx.moveTo(-10, 4); ctx.lineTo(-20, 12); ctx.lineTo(-14, 14); ctx.lineTo(-6, 9); }
  ctx.closePath(); ctx.fill();
  // body
  ctx.beginPath();
  if (suitIndex === 1) ctx.ellipse(0, 4, 13, 11, -0.15, 0, Math.PI * 2); // plump oriole
  else ctx.ellipse(-1, 4, 13, 9, -0.35, 0, Math.PI * 2);
  ctx.fill();
  // head
  const hx = suitIndex === 1 ? 10 : 9;
  const hy = suitIndex === 1 ? -7 : -6;
  ctx.beginPath(); ctx.arc(hx, hy, suitIndex === 2 ? 7.5 : 7, 0, Math.PI * 2); ctx.fill();
  // crest (cardinal, blue jay)
  if (suitIndex === 0 || suitIndex === 3) {
    ctx.beginPath(); ctx.moveTo(hx - 5, hy - 3); ctx.lineTo(hx - 6, hy - 15); ctx.lineTo(hx + 3, hy - 5); ctx.closePath(); ctx.fill();
  }
  // beak
  ctx.beginPath();
  if (suitIndex === 2) { ctx.moveTo(hx + 5, hy - 3); ctx.lineTo(hx + 17, hy + 1); ctx.lineTo(hx + 5, hy + 4); } // heavy raven beak
  else if (suitIndex === 0) { ctx.moveTo(hx + 5, hy - 2); ctx.lineTo(hx + 12, hy + 1); ctx.lineTo(hx + 5, hy + 4); } // stout seed beak
  else { ctx.moveTo(hx + 6, hy - 1); ctx.lineTo(hx + 13, hy + 1); ctx.lineTo(hx + 6, hy + 3); }
  ctx.closePath();
  ctx.fillStyle = suitIndex === 0 ? "#f2a13a" : suitIndex === 1 ? "#3a3a3a" : color;
  ctx.fill();
  // markings
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath(); ctx.arc(hx + 2, hy - 1, 1.6, 0, Math.PI * 2); ctx.fill(); // eye shine
  if (suitIndex === 0) { // black mask
    ctx.fillStyle = "#1a1a1a"; ctx.beginPath(); ctx.moveTo(hx + 1, hy - 3); ctx.lineTo(hx + 7, hy + 1); ctx.lineTo(hx + 2, hy + 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(hx + 2, hy - 1, 1.2, 0, Math.PI * 2); ctx.fill();
  }
  if (suitIndex === 1) { // black hood + wing bar
    ctx.fillStyle = "#1a1a1a"; ctx.beginPath(); ctx.arc(hx, hy, 7, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(hx + 2, hy - 1, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#1a1a1a"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-8, 2); ctx.lineTo(3, 5); ctx.stroke();
  }
  if (suitIndex === 3) { // white belly + tail bars
    ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.beginPath(); ctx.ellipse(4, 8, 6, 4, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 1.5;
    for (const t of [0.35, 0.65]) { ctx.beginPath(); ctx.moveTo(-10 - 12 * t, 4 + 10 * t); ctx.lineTo(-6 - 11 * t, 9 + 9 * t); ctx.stroke(); }
  }
  if (suitIndex === 2) { // glossy wing line
    ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, 2); ctx.quadraticCurveTo(0, -2, 7, 3); ctx.stroke();
  }
  ctx.restore();
}

function cardShape(ctx, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(1.5, 1.5, CARD_TEX_W - 3, CARD_TEX_H - 3, 9);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

/** Crown (K), tiara (Q) or cap (J) on a court bird's head at (x, y). */
function headwear(ctx, rank, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#f2c94c";
  ctx.strokeStyle = "#8a6a10";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (rank === 13) {
    ctx.moveTo(-10, 4); ctx.lineTo(-10, -6); ctx.lineTo(-5, 0); ctx.lineTo(0, -9); ctx.lineTo(5, 0); ctx.lineTo(10, -6); ctx.lineTo(10, 4);
  } else if (rank === 12) {
    ctx.moveTo(-9, 4); ctx.quadraticCurveTo(0, -10, 9, 4); ctx.lineTo(5, 4); ctx.quadraticCurveTo(0, -3, -5, 4);
  } else {
    ctx.moveTo(-9, 4); ctx.quadraticCurveTo(-8, -6, 3, -5); ctx.lineTo(12, 2); ctx.lineTo(12, 4);
  }
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  if (rank === 13) for (const px of [-10, 0, 10]) { ctx.fillStyle = "#e0485a"; ctx.beginPath(); ctx.arc(px, px === 0 ? -9 : -6, 2, 0, Math.PI * 2); ctx.fill(); }
  if (rank === 12) { ctx.fillStyle = "#7fd0f0"; ctx.beginPath(); ctx.arc(0, -3, 2.2, 0, Math.PI * 2); ctx.fill(); }
  if (rank === 11) { ctx.fillStyle = "#e0485a"; ctx.beginPath(); ctx.ellipse(-4, -7, 2, 6, -0.6, 0, Math.PI * 2); ctx.fill(); } // a feather in the cap
  ctx.restore();
}

function drawFace(ctx, suitIndex, rank) {
  const suit = SUITS[suitIndex];
  const color = css(suit.hex);
  cardShape(ctx, PAPER, "rgba(60,45,30,0.55)");
  // Corner indices (top-left, and rotated bottom-right)
  const corner = () => {
    ctx.fillStyle = color;
    ctx.font = `bold ${rank === 10 ? 26 : 29}px Georgia, 'Times New Roman', serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(RANK_NAMES[rank], 18, 30);
    ctx.save(); ctx.translate(18, 45); drawEmblem(ctx, suitIndex, 20, color); ctx.restore();
  };
  corner();
  ctx.save(); ctx.translate(CARD_TEX_W, CARD_TEX_H); ctx.rotate(Math.PI); corner(); ctx.restore();

  const cx = CARD_TEX_W / 2 + 6;
  const cy = CARD_TEX_H / 2 + 4;
  if (rank >= 11) {
    // Court card: framed portrait of the suit's bird wearing its headwear
    ctx.save();
    ctx.beginPath(); ctx.roundRect(30, 26, 60, 90, 6);
    ctx.fillStyle = `${color}22`; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = color; ctx.stroke();
    ctx.clip();
    // a little perch
    ctx.fillStyle = "#8a5a32"; ctx.fillRect(30, 96, 60, 5);
    ctx.translate(60, 74);
    drawEmblem(ctx, suitIndex, 46, color);
    headwear(ctx, rank, 10, -22);
    ctx.restore();
    ctx.fillStyle = color;
    ctx.font = "bold 13px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(["Jack", "Queen", "King"][rank - 11], 60, 112);
    return;
  }
  if (rank === 1) {
    // Ace: one big bird in a laurel ring
    ctx.save(); ctx.translate(cx - 4, cy);
    ctx.strokeStyle = `${color}55`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.stroke();
    drawEmblem(ctx, suitIndex, 44, color);
    ctx.restore();
    return;
  }
  // Pip cards: the rank's number of small birds in two columns, plus one in the middle for odd counts
  const n = rank;
  const cols = n <= 3 ? 1 : 2;
  const per = cols === 1 ? n : Math.floor(n / 2);
  const pts = [];
  const x0 = cols === 1 ? cx - 4 : cx - 18;
  const span = 74;
  for (let c = 0; c < cols; c++) for (let i = 0; i < per; i++) {
    pts.push([x0 + c * 28, cy - span / 2 + (per === 1 ? span / 2 : (i * span) / (per - 1))]);
  }
  if (cols === 2 && n % 2) pts.push([cx - 4, cy]);
  const size = n <= 6 ? 20 : 17;
  for (const [x, y] of pts) { ctx.save(); ctx.translate(x, y); drawEmblem(ctx, suitIndex, size, color); ctx.restore(); }
}

function drawBack(ctx) {
  cardShape(ctx, "#8a5a32", "rgba(40,25,10,0.8)");
  ctx.save();
  ctx.beginPath(); ctx.roundRect(7, 7, CARD_TEX_W - 14, CARD_TEX_H - 14, 6); ctx.clip();
  ctx.fillStyle = "#a8743f"; ctx.fillRect(0, 0, CARD_TEX_W, CARD_TEX_H);
  // wood grain
  ctx.strokeStyle = "rgba(90,55,25,0.35)"; ctx.lineWidth = 1.5;
  for (let y = 4; y < CARD_TEX_H; y += 7) {
    ctx.beginPath(); ctx.moveTo(0, y);
    for (let x = 0; x <= CARD_TEX_W; x += 10) ctx.lineTo(x, y + Math.sin(x / 13 + y) * 1.5);
    ctx.stroke();
  }
  // a feather in the middle
  ctx.translate(CARD_TEX_W / 2, CARD_TEX_H / 2); ctx.rotate(-0.5);
  ctx.beginPath(); ctx.ellipse(0, 0, 12, 34, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#f2d16b"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#6e4524"; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -32); ctx.lineTo(0, 40); ctx.stroke();
  ctx.strokeStyle = "rgba(110,69,36,0.5)"; ctx.lineWidth = 1;
  for (let y = -24; y < 28; y += 7) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(-10, y - 5); ctx.moveTo(0, y); ctx.lineTo(10, y - 5); ctx.stroke(); }
  ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = "#f2d16b";
  ctx.beginPath(); ctx.roundRect(7, 7, CARD_TEX_W - 14, CARD_TEX_H - 14, 6); ctx.stroke();
}

export function buildCardTextures(scene) {
  const make = (key, draw) => {
    if (scene.textures.exists(key)) return;
    const tex = scene.textures.createCanvas(key, CARD_TEX_W, CARD_TEX_H);
    draw(tex.getContext());
    tex.refresh();
  };
  SUITS.forEach((suit, si) => {
    for (let rank = 1; rank <= 13; rank++) make(`card-${suit.id}-${rank}`, (ctx) => drawFace(ctx, si, rank));
  });
  make("card-back", drawBack);
  // Small emblem textures (foundation slots, icons)
  SUITS.forEach((suit, si) => {
    const key = `emblem-${suit.id}`;
    if (scene.textures.exists(key)) return;
    const tex = scene.textures.createCanvas(key, 64, 64);
    const ctx = tex.getContext();
    ctx.translate(30, 34);
    drawEmblem(ctx, si, 52, css(suit.hex));
    tex.refresh();
  });
}

export { INK };
