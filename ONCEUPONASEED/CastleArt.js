// Once Upon a Seed...'s pictures. Real pictures go in ONCEUPONASEED/Skins/
// and ONCEUPONASEED/Secret/, named like the skin ("Ye Olde Baker.png",
// "Doin' Time.png"); `npm run skins` makes the game-sized copies in
// ONCEUPONASEED/art/ that this file picks up. Until a skin has one, it gets a
// drawn placeholder (an emoji on a coloured disc), so everything can be
// played and collected now. CastleCrawl draws every character with these too,
// so new pictures show up in the game by themselves.

import { CASTLE_SECRETS, CASTLE_SKINS } from "./PackData.js";

// (import.meta.env only exists under Vite; the Node tests get no pictures)
const files = import.meta.env
  ? import.meta.glob("/ONCEUPONASEED/art/**/*.png", { eager: true, query: "?url", import: "default" })
  : {};

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "");
const real = {};
for (const [path, url] of Object.entries(files)) {
  const [folder, file] = path.replace(/^\/ONCEUPONASEED\/art\//, "").split("/");
  real[`${folder}/${slug(file.replace(/\.png$/i, ""))}`] = url;
}

/** A placeholder picture (a data URL): the skin's emoji on a disc of its colour. Null outside a browser. */
function placeholder([emoji, color], { secret = false, legendary = false } = {}) {
  if (!import.meta.env || typeof document === "undefined") return null; // (the Node tests: no pictures)
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext?.("2d");
  if (!ctx) return null;
  const g = ctx.createRadialGradient(118, 100, 16, 128, 128, 120);
  g.addColorStop(0, "#ffffff"); g.addColorStop(0.35, color); g.addColorStop(1, shade(color, -0.45));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(128, 128, 112, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 9; ctx.strokeStyle = secret ? "#b04ad8" : legendary ? "#f2b81a" : "#1d1a14"; ctx.stroke();
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(29,26,20,.85)"; ctx.beginPath(); ctx.arc(128, 128, 117, 0, Math.PI * 2); ctx.stroke();
  ctx.font = "118px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(emoji, 128, 138);
  return c.toDataURL("image/png");
}
function shade(css, f) {
  const n = parseInt(css.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v + (f < 0 ? v * f : (255 - v) * f))));
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((v) => ch(v).toString(16).padStart(2, "0")).join("")}`;
}

/** The skins with their picture URLs: the real picture if it's been added, else the placeholder. */
export const CASTLE_PETS = CASTLE_SKINS
  .map((s) => {
    const url = real[`skins/${slug(s.art)}`] ?? placeholder(s.look, { legendary: s.tier === "legendary" });
    return { ...s, url, placeholderArt: !real[`skins/${slug(s.art)}`] };
  })
  .filter((s) => s.url || !import.meta.env);

/** secret id → picture URL (real or placeholder) */
export const CASTLE_SECRET_ART = Object.fromEntries(CASTLE_SECRETS
  .map((s) => [s.id, real[`secret/${slug(s.art)}`] ?? placeholder(s.look, { secret: true })])
  .filter(([, url]) => url));

/** The texture key of a pack skin or secret (by slug), as loaded by BootScene (preloadPetArt). */
export const castleKey = (slugName) => {
  const s = CASTLE_SKINS.find((x) => x.slug === slugName);
  if (s) return s.key;
  const sec = CASTLE_SECRETS.find((x) => x.slug === slugName);
  return sec ? `pet-${sec.id}` : null;
};
