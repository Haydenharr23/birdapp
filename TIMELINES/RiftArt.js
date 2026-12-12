// A Tear Through Timelines' pictures. Real pictures go in TIMELINES/Secret/
// (the Heather skins, named like the skin: "Pharaoh Heather.png") and
// TIMELINES/Assets/ (characters and the rift: "Ye Locked Away Witch.png",
// "The Entity.png", "rift.png"); `npm run skins` makes the game-sized copies in
// TIMELINES/art/ that this file picks up. Until then everything is a drawn
// placeholder, so the whole pack can be played now.

import { CHARACTERS, TIMELINE_PET_SKINS, TIMELINE_SECRETS, WORLDS } from "./PackData.js";
import { CASTLE_PETS } from "../ONCEUPONASEED/CastleArt.js";
import { defineLazyPicture, lazyReady } from "../src/game/ui/LazyArt.js";

// (import.meta.env only exists under Vite; the Node tests get no pictures)
const files = import.meta.env
  ? import.meta.glob("/TIMELINES/art/**/*.png", { eager: true, query: "?url", import: "default" })
  : {};

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "");
const real = {};
for (const [path, url] of Object.entries(files)) real[slug(path.split("/").pop().replace(/\.png$/i, ""))] = url;

// ---------- named pictures: monsters, bosses, artifacts, attacks ----------
// The game data names them ("Mummy", "The Kraken", "Ankh of Life"…). A picture with that name in
// TIMELINES/Assets/Monsters, Bosses, Artifacts or Attacks (then `npm run skins`) replaces the emoji.
export const PICTURES = {
  // monsters and characters in the mini-games (TIMELINES/Assets/Monsters)
  "Mummy": "🧟", "Patrol Monster": "👹", "Bouncer": "👺", "Cyclops": "👁️", "Evil Heather": "🦹",
  "Market Shopper": "🧍", "Rival Chariot Racer": "🐎", "Marble Lion": "🦁", "Venus Flytrap": "🪴", "Pterodactyl": "🦅",
  "T-Rex": "🦖", "Frozen Monster": "👹", "Snow-Monster": "👹", "Jellyfish": "🪼", "Giant Clam": "🐚", "Hermit Crab": "🦀",
  "Beach Bird": "🐦", "Security Drone": "🛸", "Falcon Mech": "🤖", "Village Baker": "🧑‍🍳", "Raccoon Bandit": "🦝",
  "Gargoyle Knight": "🗿", "Shadow Echo": "👤", "Stegosaurus": "🦕", "Raptor": "🦖", "Mosasaurus": "🐊",
  // the bosses (TIMELINES/Assets/Bosses; the T-Rex and the Snow-Monster are the monsters above)
  "The Great Sphinx": "🦁", "The Monster King": "🧌", "Shattered Heather": "🦹", "The War Elephant": "🐘", "The Kraken": "🦑",
  "MAINFRAME": "🖥️", "Unbeaten Dragonspresso": "🐉", "The Shadow Avatar": "🌑", "The Entity": "🌑",
  // what the bosses throw (TIMELINES/Assets/Attacks)
  "Multiverse Alien": "👾",
  "Scarab": "🪲", "Ink Blob": "⚫", "Lightning Bolt": "⚡", "Dark Orb": "🖤",
  // the artifacts (TIMELINES/Assets/Artifacts)
  ...Object.fromEntries(WORLDS.map((w) => [w.artifact, w.artifactIcon])),
};
// (every real picture is a lazy texture, "tl-pic-<name>": it loads the first time something draws it,
// and is let go again once nothing has for a while: ui/LazyArt.js. defineTimelineArt, at start-up.)
// (until her own picture is added, this timeline's Dragonspresso borrows the Castle pack's)
const borrowed = import.meta.env
  ? { "Unbeaten Dragonspresso": Object.values(import.meta.glob("/ONCEUPONASEED/art/skins/Legendary/Dragonspresso.png", { eager: true, query: "?url", import: "default" }))[0] }
  : {};
// Monsters that wear a bird's own picture (a pet or pack skin, by its texture key)
const WEARS = {
  "Evil Heather": () => "pet-pet:heather:red-hot-heather:rare", // (the Red Hot Heather skin: "Unlockable Skins/Rare/Heather - Red Hot Heather.png")
  "Beach Bird": () => TIMELINE_PET_SKINS.find((f) => f.slug === "pelicanna")?.key, // (Water World's friend: Birdkini Beach Friend)
  "Village Baker": () => CASTLE_PETS.find((p) => p.slug === "baker")?.key, // (Once Upon a Seed...'s Ye Olde Baker)
};
/**
 * Heather in a timeline's outfit (its secret skin, by slug): the skin's real picture once it's added;
 * until then her own picture (baseKey) wearing the skin's badge. Returns a texture key.
 */
export function outfitKey(scene, skinSlug, baseKey) {
  const item = TIMELINE_SECRETS.find((s) => s.slug === skinSlug);
  if (!item) return baseKey;
  if (real[slug(item.art)] && scene.textures.exists(`pet-${item.id}`)) return `pet-${item.id}`; // (the skin's own picture: a lazy texture, ui/PetArt.js)
  const key = `tl-outfit-${skinSlug}-${baseKey}`;
  if (scene.textures.exists(key)) return key;
  const src = lazyReady(scene, baseKey) ? scene.textures.get(baseKey).getSourceImage() : null; // (a bird picture that isn't loaded: her plain picture, ui/LazyArt.js)
  if (!src?.width) return baseKey;
  const S = 256, tex = scene.textures.createCanvas(key, S, S), ctx = tex.getContext();
  const sc = Math.min(S / src.width, S / src.height) * 0.92;
  ctx.drawImage(src, (S - src.width * sc) / 2, S - src.height * sc, src.width * sc, src.height * sc);
  // the badge: the outfit's emoji on a disc of its colour
  const [emoji, color] = item.look;
  ctx.beginPath(); ctx.arc(S - 52, 52, 44, 0, Math.PI * 2);
  ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = "#1d1a14"; ctx.stroke();
  ctx.font = "56px 'Apple Color Emoji','Segoe UI Emoji',sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(emoji, S - 52, 56);
  tex.refresh();
  return key;
}

/** Is there a real picture for this name? */
export const hasPicture = (name) => !!real[slug(name)];
/** A named picture's texture: the real one once it's loaded, else null. */
function pictureKey(scene, name) {
  const key = `tl-pic-${slug(name)}`;
  if (scene.textures.exists(key)) return key;
  const worn = WEARS[name]?.();
  return worn && scene.textures.exists(worn) ? worn : null;
}

/**
 * Call once, as the game starts (BootScene): every real Timelines picture (monsters, bosses, artifacts,
 * attacks, characters) as a lazy texture. They take no memory until a Timelines screen draws them.
 */
export function defineTimelineArt(textures) {
  for (const [name, url] of Object.entries(real)) defineLazyPicture(textures, `tl-pic-${name}`, url);
  for (const [name, url] of Object.entries(borrowed)) if (url && !real[slug(name)]) defineLazyPicture(textures, `tl-pic-${slug(name)}`, url);
  for (const who of Object.keys(CHARACTERS)) { const url = charUrl(who); if (url) defineLazyPicture(textures, `tl-char-${who}`, url); }
}

// ---------- the official textures (TIMELINES/Assets/Textures/*.svg, scripts/gen-timeline-textures.mjs) ----------
// Every prop, obstacle, item and vehicle, the rift and the pedestals. The
// characters, monsters, skins and artifacts aren't here: they stay placeholders
// until their real pictures are added.
const svgFiles = import.meta.env
  ? import.meta.glob("/TIMELINES/Assets/Textures/*.svg", { eager: true, query: "?url", import: "default" })
  : {};
const official = {}; // name → <img> (loading starts as soon as the game does)
if (typeof Image !== "undefined") {
  for (const [path, url] of Object.entries(svgFiles)) {
    const img = new Image();
    img.src = url;
    official[path.split("/").pop().replace(/\.svg$/, "")] = img;
  }
}
/** Names the game data uses for a texture, with the emoji shown if its texture isn't there. */
const FALLBACK = {
  obelisk: "🗿", eyeball: "👁️", shell: "🐚", "shard-a": "🔺", "shard-b": "🔻", gem: "💎", "trash-can": "🗑️", crate: "📦",
  "hover-car-red": "🚗", "hover-car-blue": "🚙", "hover-car-yellow": "🚕", bun: "🍔", slime: "🟢", worm: "🪱", cheese: "🧀", lettuce: "🥬",
  bucket: "🪣", "sand-tower": "🏰", starfish: "⭐", flag: "🚩", shield: "🛡️", helmet: "⛑️", feather: "🪶", bolt: "🔩", strap: "🎗️", swords: "⚔️",
  bread: "🍞", pie: "🥧", wheat: "🌾", carrot: "🥕", drumstick: "🍗", pillar: "🏛️", rock: "🪨", amphora: "🏺", icicle: "🧊", bone: "🦴",
};
/** Emoji still written in the game (props, items) → their texture. (Not the ones a monster or artifact also uses.) */
const ALIAS = {
  "🌴": "palm", "🐫": "camel", "🏜️": "dunes", "🏚️": "haunted-house", "🦇": "bat", "🕸️": "web", "🪞": "mirror", "✨": "sparkle", "🔷": "crystal",
  "🏛️": "temple", "⛲": "fountain", "🏺": "amphora", "🌋": "volcano", "🌿": "fern", "🏔️": "mountain", "❄️": "snowflake", "🧊": "ice-block",
  "🐠": "fish", "⛱️": "umbrella", "🏙️": "city", "📡": "dish", "💾": "disk", "🏘️": "cottage", "🐔": "chicken", "🌾": "wheat", "🌌": "galaxy",
  "🪐": "planet", "🕯️": "candle", "🪨": "rock", "🌪️": "sandstorm", "🛢️": "barrel", "🔥": "fire", "🌲": "pine", "⛄": "snowman", "🪸": "coral",
  "🌊": "wave", "🫧": "bubble", "⚡": "boost", "🏐": "ball", "🥥": "coconut", "☀️": "sun", "🪲": "scarab-seal", "🕳️": "grate", "🏟️": "coliseum",
  "💧": "waterdrop", "🔋": "battery", "🧱": "firewall", "🦴": "bone", "➶": "arrow", "🧥": "cloak", "🪶": "feather", "🏰": "castle", "🔨": "hammer",
  "🥖": "baguette", "🪟": "window", "🍎": "apple", "📜": "scroll", "📋": "clipboard", "🍞": "bread", "🥧": "pie", "🥕": "carrot", "🍗": "drumstick",
};

/**
 * An official texture's key (made the first time it's asked for), or null if it isn't
 * loaded yet. A real picture with the same name in TIMELINES/Assets/ (PNG) wins.
 */
export function officialKey(scene, name) {
  const key = `tl-tex-${name}`;
  if (scene.textures.exists(key)) return key;
  const png = real[slug(name)];
  const img = png ? Object.assign(new Image(), { src: png }) : official[name];
  if (!img || !img.complete || !img.naturalWidth) return null;
  const w = img.naturalWidth || 256, h = img.naturalHeight || 256;
  const scale = 256 / Math.max(w, h);
  const tex = scene.textures.createCanvas(key, Math.round(w * scale), Math.round(h * scale));
  tex.getContext().drawImage(img, 0, 0, tex.width, tex.height);
  tex.refresh();
  return key;
}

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

/** The pack's skins (friends, Ye Locked Away Witch, bosses, monsters) with their picture URLs: the real picture, else a placeholder. */
export const TIMELINE_PETS = TIMELINE_PET_SKINS
  .map((s) => ({ ...s, url: real[slug(s.art)] ?? placeholderUrl(s.look, { ring: s.tier === "legendary" ? "#f2b81a" : "#1d1a14" }), placeholderArt: !real[slug(s.art)] }))
  .filter((s) => s.url || !import.meta.env);

/** A real picture added to TIMELINES/Assets (by name), or null. */
export const assetUrl = (name) => real[slug(name)] ?? null;

/**
 * A character's texture key (loading its real picture the first time, if there is one;
 * else a placeholder disc). who: a key of CHARACTERS ("witch", "entity", "bouncer").
 */
// The witch: until her own Timelines picture (a plain, weary Ancient Witch) is added, she wears
// her picture from Once Upon a Seed...
const castleWitch = import.meta.env
  ? Object.values(import.meta.glob("/ONCEUPONASEED/art/skins/Legendary/Ye Ancient Witch.png", { eager: true, query: "?url", import: "default" }))[0]
  : null;
// (the ghost borrows her living picture until hers is added)
function charUrl(who) {
  const c = CHARACTERS[who];
  return (c?.art && assetUrl(c.art)) || (who === "ghost" && assetUrl(CHARACTERS.witch.art)) || (who === "witch" || who === "ghost" ? castleWitch : null);
}

export function charKey(scene, who) {
  const c = CHARACTERS[who] ?? CHARACTERS.narrator;
  const key = `tl-char-${who}`;
  if (scene.textures.exists(key)) return key;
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
  // (a named picture: its real picture, or its emoji)
  if (PICTURES[emoji]) return pictureKey(scene, emoji) ?? emojiTex(scene, PICTURES[emoji], size);
  // (a texture name, or an emoji that has an official texture)
  const name = FALLBACK[emoji] ? emoji : ALIAS[emoji];
  if (name) {
    const k = officialKey(scene, name);
    if (k) return k;
    emoji = FALLBACK[emoji] ?? emoji;
  }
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
  const svg = officialKey(scene, "rift"); // (the official rift texture)
  if (svg) return svg;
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
