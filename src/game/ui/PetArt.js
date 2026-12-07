// The pet bird pictures. The originals live in "Unlockable Skins/<Tier>/"
// (Uncommon, Rare, Legendary, Secret); `npm run skins` (scripts/prepare-skins.mjs)
// makes 512px copies in src/assets/skins/<tier>/, and Vite bundles every copy
// and hands us its URL here, so nothing needs listing by hand.
//
//   <tier>/Espresso - Witchspresso.png → Espresso, shown as "Witchspresso"
//   <tier>/Canariana/Golden.png        → Canariana, shown as "Golden"
//   <tier>/Heather 5.png               → Heather, shown as "Heather 5"
// A skin name ending in "!" is shown with "?!" (file names can't hold "?").
//   <tier>/Heather - Moonther [egg].png → egg-only: hatches only from the
//                                  Heather Egg, never from standard eggs
//   Legendary/Heather - Cat Nap [supporter].png → a supporter bird: given to
//                                  everyone who donates (logic/Supporter.js), never hatched
//   secret/<file>.png             → the picture for that secret (logic/Collection.js SECRETS `art`)

import { PET_BIRDS, SECRETS, collection } from "../logic/Collection.js";

// (import.meta.env only exists under Vite; the Node tests get no pictures)
const files = import.meta.env
  ? import.meta.glob("/src/assets/skins/**/*.png", { eager: true, query: "?url", import: "default" })
  : {};

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const knownBird = (name) => PET_BIRDS.find((b) => b.toLowerCase() === name.toLowerCase()) ?? name;

export const PETS = [];
const secretArt = {};
for (const [path, url] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))) {
  const parts = path.replace(/^\/src\/assets\/skins\//, "").split("/");
  const tier = parts[0].toLowerCase();
  const file = parts.at(-1).replace(/\.[a-z]+$/i, "").trim();
  if (tier === "secret") {
    const s = SECRETS.find((x) => slug(x.art) === slug(file));
    if (s) secretArt[s.id] = url;
    continue;
  }
  let bird, skin = null;
  if (parts.length >= 3) { bird = parts[1]; skin = file; }
  else if (file.includes(" - ")) [bird, skin] = file.split(/\s+-\s+/);
  else { const m = file.match(/^(.*?)\s*(\d+)?$/); bird = m[1]; skin = m[2] ?? null; }
  const eggOnly = /\[egg\]/i.test(skin ?? "");
  const supporterOnly = /\[supporter\]/i.test(skin ?? ""); // a thank-you bird: given to supporters, never hatched
  if (skin) skin = skin.replace(/\s*\[(egg|supporter)\]\s*/gi, " ").trim();
  bird = knownBird(bird.trim());
  const id = `pet:${slug(bird)}:${slug(skin ?? "default")}:${tier}`;
  const shown = skin && !/^\d+$/.test(skin) ? skin.replace(/(?<!\?)!$/, "?!") : skin ? `${bird} ${skin}` : bird;
  PETS.push({ id, tier, bird, skin, name: shown, url, key: `pet-${id}`, ...(eggOnly && { eggOnly }), ...(supporterOnly && { supporterOnly }) });
}
// Skins that are in the game before their picture is: a drawn stand-in until a
// file with that name is added (e.g. "Unlockable Skins/Uncommon/Puffin - Sad Puffin.png").
const PLACEHOLDER_PETS = [
  { tier: "uncommon", bird: "Puffin", skin: "Sad Puffin", emoji: "🥺", color: "#8ab0e8" }, // Puffin when his flock is gone (Lovin)
];
function standIn(label, emoji, color) {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(128, 110, 10, 128, 128, 118);
  g.addColorStop(0, "#ffffff"); g.addColorStop(1, color);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(128, 128, 112, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 8; ctx.strokeStyle = "rgba(30,22,18,.9)"; ctx.stroke();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "110px sans-serif"; ctx.fillText(emoji, 128, 116);
  ctx.font = "bold 26px system-ui, sans-serif"; ctx.fillStyle = "#1d1a14"; ctx.fillText(label, 128, 200);
  return c.toDataURL("image/png");
}
if (import.meta.env) {
  for (const p of PLACEHOLDER_PETS) {
    if (PETS.some((x) => x.bird === p.bird && x.skin?.toLowerCase() === p.skin.toLowerCase())) continue; // the real picture is in
    const id = `pet:${slug(p.bird)}:${slug(p.skin)}:${p.tier}`;
    const url = standIn(p.skin, p.emoji, p.color);
    if (url) PETS.push({ id, tier: p.tier, bird: p.bird, skin: p.skin, name: p.skin, url, key: `pet-${id}`, standIn: true });
  }
}
// Secrets without their own picture yet borrow their bird's plain picture
// ("Pearl - Pearl.png"), so every secret and its mini-game can be played and
// tested now. Dropping in the real file (named like the secret's `art`) replaces it.
const borrowedArt = new Set();
if (import.meta.env) {
  for (const s of SECRETS) {
    if (secretArt[s.id]) continue;
    const plain = PETS.find((p) => p.bird === s.bird && !p.standIn && p.skin?.toLowerCase() === s.bird.toLowerCase())
      ?? PETS.find((p) => p.bird === s.bird && !p.standIn && p.tier === "uncommon");
    if (plain) { secretArt[s.id] = plain.url; borrowedArt.add(s.id); }
  }
}
/** Is this secret showing its bird's plain picture until its own is added? */
export const secretArtBorrowed = (id) => borrowedArt.has(id);

/** Sad Puffin's picture (Lovin), or null if it isn't loaded. */
export const sadPuffinKey = (scene) => {
  const p = PETS.find((x) => x.bird === "Puffin" && /^sad puffin$/i.test(x.skin ?? ""));
  return p && scene.textures.exists(p.key) ? p.key : null;
};

/** Sort order for one bird's pictures: lowest tier first, and its plain default ("Heather - Heather") first of all. */
export const defaultFirst = (a, b) =>
  (["uncommon", "rare", "legendary", "secret"].indexOf(a.tier) - ["uncommon", "rare", "legendary", "secret"].indexOf(b.tier))
  || ((a.skin === a.bird ? 0 : 1) - (b.skin === b.bird ? 0 : 1));

/** Does this secret have a picture? (Always yes in the Node tests, which have no pictures.) */
export const secretHasArt = (id) => !import.meta.env || !!secretArt[id] || !!SECRETS.find((s) => s.id === id)?.placeholder;

/** The whole collection (secrets only if they have a picture), with picture keys filled in. */
export function fullCollection() {
  return collection(PETS, secretHasArt).map((item) => (item.tier === "secret" && secretArt[item.id] ? { ...item, key: `pet-${item.id}`, url: secretArt[item.id] } : item));
}

/** Load every pet/secret picture (call from BootScene.preload). */
export function preloadPetArt(scene) {
  for (const item of fullCollection()) if (item.url) scene.load.image(item.key, item.url);
}

/** A ✨ placeholder for secrets that don't have a picture yet ("secret-placeholder"). */
export function buildSecretPlaceholder(scene) {
  if (scene.textures.exists("secret-placeholder")) return;
  const tex = scene.textures.createCanvas("secret-placeholder", 256, 256);
  const ctx = tex.getContext();
  const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 120);
  g.addColorStop(0, "#f6e6ff"); g.addColorStop(1, "#8a3ab8");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(128, 128, 112, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 8; ctx.strokeStyle = "rgba(30,22,18,0.9)"; ctx.stroke();
  ctx.font = "120px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("✨", 128, 136);
  tex.refresh();
}

/** The texture to show for an item (a placeholder for secrets without art). */
export const itemKey = (scene, item) => (item.key && scene.textures.exists(item.key) ? item.key : "secret-placeholder");
