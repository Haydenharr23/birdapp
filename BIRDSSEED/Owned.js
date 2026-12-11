// Does this player have the BIRDSSEED pack? (Light on purpose: ui/PetArt.js
// asks on every collection lookup.)
//
//   App Store build: only an Apple purchase counts (ui/Store.js refreshPurchases
//   lists it in settings.support.store), never the code.
//   Website: bought through Stripe (ui/WebPayments.js), or the code "HIATUS"
//   in Settings → 🔑 Codes.

import { getSettings, setSetting } from "../src/game/ui/Settings.js";
import { APP_STORE } from "../src/game/Release.js";
import { PACK } from "./PackData.js";

export const PACK_CODE = "hiatus";
export const PACK_PRODUCT_ID = "com.fallingfeathers.game.birdsseed"; // (App Store Connect: a non-consumable)
export const PACK_WEB_PRICE = 6; // US$ on the website (Stripe)

const listeners = new Set();
/** Run fn when the pack is unlocked (returns an unsubscribe). */
export function onPackChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
const changed = () => {
  for (const fn of listeners) { try { fn(); } catch (e) { console.error(e); } }
  // a pack newly yours (a code, a web purchase, an Apple purchase): reload the game so all of it loads in
  const now = ownedPacks();
  const gained = lastOwned ? now.filter((p) => !lastOwned.includes(p)) : [];
  lastOwned = now;
  if (gained.length) reloadForPacks(gained);
};

// ---------- reload when a pack is unlocked ----------

const PACK_NAMES = { [PACK]: "🎤 BIRDSSEED", castle: "🏰 Once Upon a Seed...", timelines: "🌀 A Tear Through Timelines" };
const RELOAD_FLAG = "pack-unlocked";
let lastOwned = null;
const ownedPacks = () => Object.keys(PACK_NAMES).filter((p) => ownsPack(p));

function reloadForPacks(packs) {
  try { sessionStorage.setItem(RELOAD_FLAG, packs.join(",")); } catch { /* private mode */ }
  // (time to read the unlock message; and never in the middle of a game: it waits for a menu)
  const MENUS = /^(TitleScene|HomeScene|AviaryScene|ShopScene|CastleShopScene|RiftShopScene|DonateScene|FriendsScene|CastleScene|RiftHallScene)$/;
  const inGame = () => (globalThis.__ffGame?.scene?.getScenes(true) ?? []).some((sc) => !MENUS.test(sc.scene.key));
  const tryReload = () => {
    if (inGame()) { setTimeout(tryReload, 2000); return; }
    try { window.location.reload(); } catch { /* not a browser (tests) */ }
  };
  setTimeout(tryReload, 1500);
}

/**
 * On start-up (BootScene, after the save is loaded): remember which packs you own, so a new one
 * reloads the game, and after such a reload, say which pack it was.
 */
export function rememberOwnedPacks() {
  lastOwned = ownedPacks();
  let flag = null;
  try { flag = sessionStorage.getItem(RELOAD_FLAG); sessionStorage.removeItem(RELOAD_FLAG); } catch { /* private mode */ }
  if (!flag) return;
  const names = flag.split(",").map((p) => PACK_NAMES[p]).filter(Boolean);
  if (names.length) setTimeout(() => import("../src/game/ui/Secrets.js").then((S) => S.showUnlockBanner("✨ Pack unlocked!", names.join(" + "), null)).catch(() => {}), 1800);
}

// Every pack works the same way (BIRDSSEED, and Once Upon a Seed... in
// ONCEUPONASEED/): pass its id; with none, it's BIRDSSEED.
const record = (pack) => getSettings().packs?.[pack] || {};
export function ownsPack(pack = PACK) {
  const bought = (getSettings().support?.store || []).includes(pack);
  if (APP_STORE) return bought;
  const r = record(pack);
  return bought || !!r.web || !!r.code;
}

/** Remember the pack as unlocked: how = "web" or "code" (Apple purchases come through ui/Store.js). */
export function unlockPack(how, pack = PACK) {
  const packs = { ...(getSettings().packs || {}) };
  packs[pack] = { ...(packs[pack] || {}), [how]: true };
  setSetting("packs", packs);
  changed();
}
export const notifyPackChange = changed;

/** The code: website only (Apple only allows unlocks bought with in-app purchase). */
export const isPackCode = (text) => !APP_STORE && String(text ?? "").trim().toLowerCase().replace(/[^a-z]/g, "") === PACK_CODE;

/** Dev mode: take the pack away again (the website's code and web purchase). */
export function clearPack(pack = PACK) {
  const packs = { ...(getSettings().packs || {}) };
  delete packs[pack];
  setSetting("packs", packs);
  changed();
}
