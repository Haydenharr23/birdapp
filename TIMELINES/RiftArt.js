// A Tear Through Timelines' pictures. Real pictures go in TIMELINES/Secret/
// (the Heather skins, named like the skin: "Pharaoh Heather.png") and
// TIMELINES/Assets/ (characters and the rift: "Ye Ancient Witch.png",
// "The Entity.png", "rift.png"); `npm run skins` makes the game-sized copies in
// TIMELINES/art/ that this file picks up. Until then everything is a drawn
// placeholder, so the whole pack can be played now.

import { CHARACTERS, TIMELINE_SECRETS } from "./PackData.js";

// (import.meta.env only exists under Vite; the Node tests get no pictures)
const files = import.meta.env
  ? import.meta.glob("/TIMELINES/art/**/*.png", { eager: true, query: "?url", import: "default" })
  : {};

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "");
const real = {};
for (const [path, url] of Object.entries(files)) real[slug(path.split("/").pop().replace(/\.png$/i, ""))] = url;

/** A placeholder picture (a data URL): an emoji on a disc of its colour. Null outside a browser. */
export function placeholderUrl([emoji, color], { ring = "#1d1a14" } = {}) {
  if (!import.meta.env || typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext?.("2d");
  if (!ctx) return null;
  const g = ctx.createRadialGradient(118, 100, 16, 128, 128, 120);
  g.addColorStop(0, "#ffffff"); g.addColorStop(0.35, color); g.addColorStop(1, "#1a1028");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(128, 128, 112, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 9; ctx.strokeStyle = ring; ctx.stroke();
  ctx.font = "118px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(emoji, 128, 138);
  return c.toDataURL("image/png");
}

/** secret id → picture URL (real or placeholder) */
export const TIMELINE_SECRET_ART = Object.fromEntries(TIMELINE_SECRETS
  .map((s) => [s.id, real[slug(s.art)] ?? placeholderUrl(s.look, { ring: "#b04ad8" })])
  .filter(([, url]) => url));

/** A real picture added to TIMELINES/Assets (by name), or null. */
export const assetUrl = (name) => real[slug(name)] ?? null;

/**
 * A character's texture key (loading its real picture the first time, if there is one;
 * else a placeholder disc). who: a key of CHARACTERS ("witch", "entity", "bouncer").
 */
export function charKey(scene, who) {
  const c = CHARACTERS[who] ?? CHARACTERS.narrator;
  const key = `tl-char-${who}`;
  if (scene.textures.exists(key)) return key;
  const url = (c.art && assetUrl(c.art)) || placeholderUrl(c.look);
  if (url) {
    const img = new Image();
    img.onload = () => { if (!scene.textures.exists(key)) scene.textures.addImage(key, img); scene.events.emit("tl-art", key); };
    img.src = url;
  }
  return emojiDisc(scene, c.look[0], c.look[1]);
}

/** A soft disc with an emoji on it (an instant placeholder texture). */
export function emojiDisc(scene, emoji, tint = "#c8b8e8", size = 160) {
  const key = `tl-disc-${emoji}-${tint}-${size}`;
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, size, size);
  const ctx = tex.getContext();
  const r = size / 2;
  const g = ctx.createRadialGradient(r, r * 0.9, r * 0.1, r, r, r * 0.92);
  g.addColorStop(0, "#ffffff"); g.addColorStop(1, tint);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(r, r, r * 0.88, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = size * 0.03; ctx.strokeStyle = "rgba(20,14,30,.9)"; ctx.stroke();
  ctx.font = `${Math.round(size * 0.5)}px 'Apple Color Emoji','Segoe UI Emoji',sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(emoji, r, r * 1.08);
  tex.refresh();
  return key;
}

/** An emoji as a texture (no disc): props, obstacles, artifacts. */
export function emojiTex(scene, emoji, size = 96) {
  const key = `tl-emo-${emoji}-${size}`;
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, size, size);
  const ctx = tex.getContext();
  ctx.font = `${Math.round(size * 0.82)}px 'Apple Color Emoji','Segoe UI Emoji',sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(emoji, size / 2, size * 0.56);
  tex.refresh();
  return key;
}

/**
 * The rift: a real picture (TIMELINES/Assets/rift.png, tinted to each timeline's colour) or a
 * swirling tear drawn in code. Returns a texture key; tint the image with the timeline's colour.
 */
export function riftKey(scene) {
  const key = "tl-rift";
  if (scene.textures.exists("tl-rift-real")) return "tl-rift-real";
  const url = assetUrl("rift");
  if (url && !scene.__riftLoading) {
    scene.__riftLoading = true;
    const img = new Image();
    img.onload = () => { if (!scene.textures.exists("tl-rift-real")) scene.textures.addImage("tl-rift-real", img); scene.events.emit("tl-art", "tl-rift-real"); };
    img.src = url;
  }
  if (scene.textures.exists(key)) return key;
  const W = 160, H = 220;
  const tex = scene.textures.createCanvas(key, W, H);
  const ctx = tex.getContext();
  // a jagged, glowing tear: white at its heart, fading out (tinted per timeline)
  const glow = ctx.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W / 2);
  glow.addColorStop(0, "rgba(255,255,255,1)"); glow.addColorStop(0.35, "rgba(255,255,255,.75)"); glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.ellipse(W / 2, H / 2, W / 2 - 4, H / 2 - 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(30,10,50,.95)";
  ctx.beginPath();
  const pts = 18;
  for (let k = 0; k <= pts; k++) {
    const t = (k / pts) * Math.PI * 2;
    const jag = k % 2 ? 0.62 : 1;
    const x = W / 2 + Math.cos(t) * (W * 0.2) * jag;
    const y = H / 2 + Math.sin(t) * (H * 0.36) * (k % 2 ? 0.8 : 1);
    if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 3; ctx.stroke();
  for (let k = 0; k < 14; k++) { // sparks
    ctx.fillStyle = "rgba(255,255,255,.9)";
    ctx.beginPath(); ctx.arc(W / 2 + (Math.random() - 0.5) * W * 0.8, H / 2 + (Math.random() - 0.5) * H * 0.8, 1 + Math.random() * 2, 0, Math.PI * 2); ctx.fill();
  }
  tex.refresh();
  return key;
}
