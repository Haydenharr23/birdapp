// The BIRDSSEED pictures (game-sized copies in BIRDSSEED/skins/, made by
// `npm run skins`), matched to the skins and secrets in PackData.js by file name.

import { PACK_SECRETS, PACK_SKINS } from "./PackData.js";

// (import.meta.env only exists under Vite; the Node tests get no pictures)
const files = import.meta.env
  ? import.meta.glob("/BIRDSSEED/skins/**/*.png", { eager: true, query: "?url", import: "default" })
  : {};

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
const byName = {};
for (const [path, url] of Object.entries(files)) {
  const [tier, file] = path.replace(/^\/BIRDSSEED\/skins\//, "").split("/");
  byName[`${tier}/${slug(file.replace(/\.png$/i, ""))}`] = url;
}

/** The pack's skins with their picture URLs (only those whose picture exists, under Vite). */
export const PACK_PETS = PACK_SKINS
  .map((s) => ({ ...s, url: byName[`${s.tier}/${slug(s.art)}`] }))
  .filter((s) => s.url || !import.meta.env);

/** secret id → picture URL */
export const PACK_SECRET_ART = Object.fromEntries(PACK_SECRETS
  .map((s) => [s.id, byName[`secret/${slug(s.art)}`] ?? (s.fallbackArt ? byName[s.fallbackArt.replace(/[^/]+$/, slug)] : undefined)])
  .filter(([, url]) => url));

/** Pictures that aren't skins (BIRDSSEED/Assets): Bird'dela's gauntlet. */
export const GAUNTLET_URL = byName["assets/gauntlet"] ?? null;
