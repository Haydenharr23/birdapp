// Birditaire cards. The faces are the cockatiel photo cards in
// art/birditaire/cards/<colour>/<rank>.png (game-size copies in
// public/assets/images/birditaire/), loaded by BootScene as "card-src-<suit>-<rank>".
// At startup each one is copied onto a canvas with a crisp rank badge added
// just under the printed rank word, so the rank stays readable when the cards
// are small and overlapping on a phone:
//   "card-<suit>-<rank>"   e.g. "card-orange-12" (the Queen of Orange)
//   "card-back"            perch-wood back with a feather
//   "suit-<suit>"          a little colour chip for empty foundation slots

import { RANK_NAMES, SUITS } from "../logic/Birditaire.js";

export const CARD_TEX_W = 120;
export const CARD_TEX_H = 213; // the photo cards are 9:16

const css = (hex) => `#${hex.toString(16).padStart(6, "0")}`;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawFace(ctx, source, suit, rank) {
  // the photo, with rounded corners
  ctx.save();
  roundRect(ctx, 0, 0, CARD_TEX_W, CARD_TEX_H, 10);
  ctx.clip();
  ctx.drawImage(source, 0, 0, CARD_TEX_W, CARD_TEX_H);
  ctx.restore();
  // rank badge, just below the printed word (top ~17% of the card)
  const label = RANK_NAMES[rank];
  const w = label.length > 1 ? 40 : 30;
  roundRect(ctx, 5, 37, w, 28, 7);
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = css(suit.ink);
  ctx.stroke();
  ctx.fillStyle = css(suit.ink);
  ctx.font = "bold 23px system-ui, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 5 + w / 2, 52);
  // outline
  roundRect(ctx, 1, 1, CARD_TEX_W - 2, CARD_TEX_H - 2, 10);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(40,30,20,0.7)";
  ctx.stroke();
}

function drawBack(ctx) {
  const W = CARD_TEX_W, H = CARD_TEX_H;
  roundRect(ctx, 1, 1, W - 2, H - 2, 10);
  ctx.fillStyle = "#8a5a32"; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = "rgba(40,25,10,0.85)"; ctx.stroke();
  ctx.save();
  roundRect(ctx, 8, 8, W - 16, H - 16, 7); ctx.clip();
  ctx.fillStyle = "#a8743f"; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(90,55,25,0.35)"; ctx.lineWidth = 1.5;
  for (let y = 4; y < H; y += 7) {
    ctx.beginPath(); ctx.moveTo(0, y);
    for (let x = 0; x <= W; x += 10) ctx.lineTo(x, y + Math.sin(x / 13 + y) * 1.5);
    ctx.stroke();
  }
  ctx.translate(W / 2, H / 2); ctx.rotate(-0.4);
  ctx.beginPath(); ctx.ellipse(0, 0, 15, 50, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#f2d16b"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#6e4524"; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(0, 58); ctx.stroke();
  ctx.strokeStyle = "rgba(110,69,36,0.5)"; ctx.lineWidth = 1;
  for (let y = -38; y < 42; y += 8) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(-13, y - 6); ctx.moveTo(0, y); ctx.lineTo(13, y - 6); ctx.stroke(); }
  ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = "#f2d16b";
  roundRect(ctx, 8, 8, W - 16, H - 16, 7); ctx.stroke();
}

// ---------- the Starlight deck (a supporter deck, ui/Maps.js) ----------
//   "card-sl-<suit>-<rank>"  the same photos in a midnight-blue frame with gold stars
//   "card-back-sl"           a starry night sky with a crescent moon
const NAVY = "#1c2150";
const GOLD = "#f2c84a";
function starShape(ctx, x, y, r) {
  ctx.beginPath();
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2; const rr = k % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath();
}
function drawFaceStarlight(ctx, source, suit, rank) {
  const W = CARD_TEX_W, H = CARD_TEX_H, B = 6;
  roundRect(ctx, 0, 0, W, H, 10); ctx.fillStyle = NAVY; ctx.fill();
  ctx.save(); roundRect(ctx, B, B, W - B * 2, H - B * 2, 7); ctx.clip();
  ctx.drawImage(source, B, B, W - B * 2, H - B * 2);
  ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = GOLD; roundRect(ctx, B, B, W - B * 2, H - B * 2, 7); ctx.stroke();
  ctx.fillStyle = GOLD;
  for (const [x, y] of [[B + 1, H - B - 1], [W - B - 1, H - B - 1], [W - B - 1, B + 1]]) { starShape(ctx, x, y, 6); ctx.fill(); }
  // rank badge: midnight blue with gold
  const label = RANK_NAMES[rank];
  const w = label.length > 1 ? 40 : 30;
  roundRect(ctx, 8, 37, w, 28, 7); ctx.fillStyle = NAVY; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = css(suit.hex); ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 23px system-ui, Arial, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(label, 8 + w / 2, 52);
  roundRect(ctx, 1, 1, W - 2, H - 2, 10); ctx.lineWidth = 2; ctx.strokeStyle = "rgba(10,10,30,0.9)"; ctx.stroke();
}
function drawBackStarlight(ctx) {
  const W = CARD_TEX_W, H = CARD_TEX_H;
  roundRect(ctx, 1, 1, W - 2, H - 2, 10);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#141a40"); g.addColorStop(1, "#3c2f72");
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = "rgba(10,10,30,0.9)"; ctx.stroke();
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let k = 0; k < 40; k++) { ctx.beginPath(); ctx.arc(10 + rnd() * (W - 20), 10 + rnd() * (H - 20), 0.6 + rnd() * 1.3, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = GOLD;
  for (const [x, y, r] of [[30, 40, 6], [92, 64, 4], [40, 170, 5], [88, 182, 7]]) { starShape(ctx, x, y, r); ctx.fill(); }
  // the crescent moon, with a feather resting on it
  ctx.fillStyle = "#fdf3c4"; ctx.beginPath(); ctx.arc(W / 2, H / 2, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2a2560"; ctx.beginPath(); ctx.arc(W / 2 + 13, H / 2 - 9, 26, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(W / 2 - 4, H / 2 + 18); ctx.rotate(-0.9);
  ctx.beginPath(); ctx.ellipse(0, 0, 6, 18, 0, 0, Math.PI * 2); ctx.fillStyle = GOLD; ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = "#8a6400"; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(0, 22); ctx.stroke();
  ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = GOLD; roundRect(ctx, 8, 8, W - 16, H - 16, 7); ctx.stroke();
}

// ---------- 🎵 Music Hall and 🏰 Castle card backs (the DLC maps; the faces stay classic) ----------
//   "card-back-music"   black velvet with a gold record and notes
//   "card-back-castle"  royal red with a gold crown and a stone border
function drawBackMusic(ctx) {
  const W = CARD_TEX_W, H = CARD_TEX_H;
  roundRect(ctx, 1, 1, W - 2, H - 2, 10);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#2a1a3a"); g.addColorStop(1, "#14101e");
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = "rgba(0,0,0,0.9)"; ctx.stroke();
  // piano keys along the top and bottom
  for (const y of [10, H - 30]) {
    ctx.fillStyle = "#fbf8f2"; ctx.fillRect(10, y, W - 20, 20);
    ctx.fillStyle = "#14101e";
    for (let x = 10; x < W - 12; x += 12.5) { ctx.fillRect(x, y, 1, 20); }
    for (let k = 1; k < 8; k++) if (k % 7 !== 3) ctx.fillRect(10 + k * 12.5 - 3.5, y, 7, 12);
  }
  // a gold record in the middle
  ctx.fillStyle = "#1a1620"; ctx.beginPath(); ctx.arc(W / 2, H / 2, 38, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(242,209,107,0.55)"; ctx.lineWidth = 1.2;
  for (const r of [16, 22, 28, 34]) { ctx.beginPath(); ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = "#f2d16b"; ctx.beginPath(); ctx.arc(W / 2, H / 2, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#14101e"; ctx.beginPath(); ctx.arc(W / 2, H / 2, 2.5, 0, Math.PI * 2); ctx.fill();
  // little notes in the corners
  ctx.fillStyle = "#ff8ab0";
  for (const [x, y] of [[26, 52], [92, 160]]) { ctx.beginPath(); ctx.ellipse(x, y, 5, 4, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x + 3.5, y - 16, 2, 16); ctx.fillRect(x + 3.5, y - 16, 7, 3); }
  ctx.lineWidth = 2; ctx.strokeStyle = "#f2d16b"; roundRect(ctx, 6, 6, W - 12, H - 12, 7); ctx.stroke();
}
function drawBackCastle(ctx) {
  const W = CARD_TEX_W, H = CARD_TEX_H;
  roundRect(ctx, 1, 1, W - 2, H - 2, 10);
  ctx.fillStyle = "#a8a090"; ctx.fill(); // the stone border
  ctx.lineWidth = 2; ctx.strokeStyle = "rgba(40,30,20,0.9)"; ctx.stroke();
  ctx.strokeStyle = "rgba(90,80,64,0.6)"; ctx.lineWidth = 1;
  for (let y = 8; y < H; y += 10) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.save();
  roundRect(ctx, 10, 10, W - 20, H - 20, 6); ctx.clip();
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#b8384a"); g.addColorStop(1, "#7a1a2a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // a faint diamond lattice, like a tapestry
  ctx.strokeStyle = "rgba(242,209,107,0.25)"; ctx.lineWidth = 1;
  for (let k = -H; k < W + H; k += 16) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + H, H); ctx.stroke(); ctx.beginPath(); ctx.moveTo(k, H); ctx.lineTo(k + H, 0); ctx.stroke(); }
  ctx.restore();
  // a gold crown over a little shield
  const cx = W / 2, cy = H / 2;
  ctx.fillStyle = "#2a4ab8"; ctx.beginPath(); ctx.moveTo(cx - 22, cy - 4); ctx.lineTo(cx + 22, cy - 4); ctx.lineTo(cx + 22, cy + 16); ctx.quadraticCurveTo(cx + 20, cy + 36, cx, cy + 44); ctx.quadraticCurveTo(cx - 20, cy + 36, cx - 22, cy + 16); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = "#f2d16b"; ctx.stroke();
  ctx.fillStyle = "#f2d16b"; ctx.fillRect(cx - 3, cy, 6, 38); ctx.fillRect(cx - 18, cy + 12, 36, 6);
  ctx.beginPath(); ctx.moveTo(cx - 24, cy - 10); ctx.lineTo(cx - 24, cy - 36); ctx.lineTo(cx - 12, cy - 22); ctx.lineTo(cx, cy - 42); ctx.lineTo(cx + 12, cy - 22); ctx.lineTo(cx + 24, cy - 36); ctx.lineTo(cx + 24, cy - 10); ctx.closePath();
  ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#8a6400"; ctx.stroke();
  for (const [x, c] of [[-12, "#2a4ab8"], [0, "#e0304a"], [12, "#2a4ab8"]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx + x, cy - 17, 3, 0, Math.PI * 2); ctx.fill(); }
  ctx.lineWidth = 2; ctx.strokeStyle = "#f2d16b"; roundRect(ctx, 10, 10, W - 20, H - 20, 6); ctx.stroke();
}

const RANKS = ["ace", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "jack", "queen", "king"];

/** Birditaire's photo cards (one folder per colour, one file per rank): loaded in its preload(), when you press play. */
export function preloadCardImages(scene) {
  for (const suit of ["dark", "light", "orange", "yellow"]) {
    RANKS.forEach((rank, i) => {
      const key = `card-src-${suit}-${i + 1}`;
      if (!scene.textures.exists(key)) scene.load.image(key, `assets/images/birditaire/${suit}/${rank}.png`);
    });
  }
}

/** Let go of the card photos and faces when you leave Birditaire (~6 megapixels). */
export function freeCardTextures(scene) {
  for (const key of scene.textures.getTextureKeys()) {
    if (/^card-(src-|sl-)?(dark|light|orange|yellow)-\d+$/.test(key)) scene.textures.remove(key);
  }
}

export function buildCardTextures(scene) {
  const make = (key, w, h, draw) => {
    if (scene.textures.exists(key)) return;
    const tex = scene.textures.createCanvas(key, w, h);
    draw(tex.getContext());
    tex.refresh();
  };
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 13; rank++) {
      const src = `card-src-${suit.id}-${rank}`;
      if (!scene.textures.exists(src)) continue;
      const image = scene.textures.get(src).getSourceImage();
      make(`card-${suit.id}-${rank}`, CARD_TEX_W, CARD_TEX_H, (ctx) => drawFace(ctx, image, suit, rank));
      make(`card-sl-${suit.id}-${rank}`, CARD_TEX_W, CARD_TEX_H, (ctx) => drawFaceStarlight(ctx, image, suit, rank));
    }
    make(`suit-${suit.id}`, 48, 48, (ctx) => {
      roundRect(ctx, 4, 4, 40, 40, 9);
      ctx.fillStyle = css(suit.hex); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = css(suit.ink); ctx.stroke();
      ctx.fillStyle = css(suit.ink);
      ctx.font = "bold 22px system-ui, Arial, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("A", 24, 25);
    });
  }
  // The joker (JokerFly): a jester-hat card, same on both decks
  make("card-joker-0", CARD_TEX_W, CARD_TEX_H, drawJoker);
  make("card-sl-joker-0", CARD_TEX_W, CARD_TEX_H, drawJoker);
  make("card-back", CARD_TEX_W, CARD_TEX_H, drawBack);
  make("card-back-sl", CARD_TEX_W, CARD_TEX_H, drawBackStarlight);
  make("card-back-music", CARD_TEX_W, CARD_TEX_H, drawBackMusic);
  make("card-back-castle", CARD_TEX_W, CARD_TEX_H, drawBackCastle);
}

/** The joker card: a purple-and-gold jester hat with bells, "JOKER" top and bottom. */
function drawJoker(ctx) {
  const W = CARD_TEX_W, H = CARD_TEX_H;
  roundRect(ctx, 0, 0, W, H, 10);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#fff6e0"); g.addColorStop(1, "#f3e0ff");
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = "#6a2a8a"; ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = "#d4a017"; roundRect(ctx, 7, 7, W - 14, H - 14, 7); ctx.stroke();
  ctx.fillStyle = "#6a2a8a"; ctx.font = "bold 20px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("JOKER", W / 2, 28);
  ctx.save(); ctx.translate(W / 2, H - 28); ctx.rotate(Math.PI); ctx.fillText("JOKER", 0, 0); ctx.restore();
  // hat: three floppy points
  const cx = W / 2, base = H / 2 + 26;
  const points = [[cx - 46, base - 58, "#8a3ab8"], [cx, base - 82, "#e0a020"], [cx + 46, base - 58, "#c02a4a"]];
  for (const [px, py, col] of points) {
    ctx.beginPath(); ctx.moveTo(cx - 34, base); ctx.quadraticCurveTo((cx + px) / 2 - 6, py + 30, px, py);
    ctx.quadraticCurveTo((cx + px) / 2 + 10, py + 40, cx + 34, base); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#3a1a4a"; ctx.stroke();
  }
  for (const [px, py] of points) {
    ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fillStyle = "#ffd84a"; ctx.fill(); ctx.stroke();
  }
  // band with diamonds
  roundRect(ctx, cx - 40, base - 4, 80, 18, 6); ctx.fillStyle = "#3a1a4a"; ctx.fill();
  ctx.fillStyle = "#ffd84a";
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 15, base); ctx.lineTo(cx + i * 15 + 5, base + 5); ctx.lineTo(cx + i * 15, base + 10); ctx.lineTo(cx + i * 15 - 5, base + 5); ctx.fill(); }
}
