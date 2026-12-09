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
const changed = () => { for (const fn of listeners) fn(); };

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
