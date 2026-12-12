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
// The BIRDSSEED pack's pictures come from BIRDSSEED/PackArt.js, and only show
// once the pack is owned (BIRDSSEED/Owned.js).

import { PET_BIRDS, SECRETS, collection } from "../logic/Collection.js";
import { PACK_PETS, PACK_SECRET_ART } from "../../../BIRDSSEED/PackArt.js";
import { ownsPack } from "../../../BIRDSSEED/Owned.js";
import { CASTLE_PETS, CASTLE_SECRET_ART } from "../../../ONCEUPONASEED/CastleArt.js";
import { TIMELINE_SECRET_ART } from "../../../TIMELINES/RiftArt.js";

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
PETS.push(...PACK_PETS); // the BIRDSSEED skins (egg-only: only the BIRDSSEED Egg hatches them)
Object.assign(secretArt, PACK_SECRET_ART);
PETS.push(...CASTLE_PETS); // Once Upon a Seed...'s skins (won in CastleCrawl, never hatched)
Object.assign(secretArt, CASTLE_SECRET_ART, TIMELINE_SECRET_ART);
// Looks that only hatch once you own a secret (logic/Collection.js eggPool)
const NEEDS_SECRET = [{ bird: "Puffin", skin: /^sad puffin$/i, secret: "secret:puffin-1" }]; // Sad Puffin: after Lovin
for (const p of PETS) {
  const rule = NEEDS_SECRET.find((r) => r.bird === p.bird && r.skin.test(p.skin ?? ""));
  if (rule) p.needsSecret = rule.secret;
}
// Secrets without their own picture yet borrow their bird's plain picture
// ("Pearl - Pearl.png"), so every secret and its mini-game can be played and
// tested now. Dropping in the real file (named like the secret's `art`) replaces it.
const borrowedArt = new Set();
if (import.meta.env) {
  for (const s of SECRETS) {
    if (secretArt[s.id]) continue;
    const plain = PETS.find((p) => p.bird === s.bird && p.skin?.toLowerCase() === s.bird.toLowerCase())
      ?? PETS.find((p) => p.bird === s.bird && p.tier === "uncommon");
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

/**
 * The whole collection (secrets only if they have a picture), with picture keys filled in.
 * A pack's birds only while that pack is owned (all: true = them too, regardless).
 */
export function fullCollection({ all = false } = {}) {
  const owned = {};
  const has = (pack) => (owned[pack] ??= ownsPack(pack));
  return collection(PETS, secretHasArt)
    .filter((item) => all || !item.pack || has(item.pack))
    .map((item) => (item.tier === "secret" && secretArt[item.id] ? { ...item, key: `pet-${item.id}`, url: secretArt[item.id] } : item));
}

/**
 * Pet pictures are kept at PET_MAX px at most. The 512px files, all ~200 of them held at once, came to
 * ~200 MB of graphics memory (plus their decoded copies), and the Aviary (which draws nearly every one)
 * pushed phones over the edge: Safari reloaded the page. They're never drawn bigger than ~170px on screen.
 */
const PET_MAX = 320;
const petUrls = {}; // texture key → the picture's original URL (a shrunk copy is a canvas, with no .src)

/** A pet picture's URL, for HTML pop-ups (null: none). */
export function petPictureUrl(scene, key) {
  if (petUrls[key]) return petUrls[key];
  try { return scene.textures.get(key).getSourceImage().src ?? null; } catch { return null; }
}

function shrinkPet(scene, key) {
  try {
    const img = scene.textures.get(key).getSourceImage();
    const k = PET_MAX / Math.max(img.width, img.height);
    if (!(k < 1)) return;
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.width * k));
    c.height = Math.max(1, Math.round(img.height * k));
    const ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, c.width, c.height);
    scene.textures.remove(key); // (nothing shows it yet: this runs the moment it finishes loading)
    scene.textures.addCanvas(key, c);
  } catch (e) { console.error(e); }
}

/** Load every pet/secret picture (call from BootScene.preload), the pack's too (so buying it needs no reload). */
export function preloadPetArt(scene, { only = null } = {}) {
  for (const item of fullCollection({ all: true })) {
    if (!item.url || scene.textures.exists(item.key) || (only && !only.includes(item.id))) continue; // (already loaded at start-up)
    petUrls[item.key] = item.url;
    scene.load.once(`filecomplete-image-${item.key}`, () => shrinkPet(scene, item.key));
    scene.load.image(item.key, item.url);
  }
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
