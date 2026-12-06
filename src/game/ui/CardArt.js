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
  make("card-back", CARD_TEX_W, CARD_TEX_H, drawBack);
}
