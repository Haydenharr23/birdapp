// Apple in-app purchases for the support tiers (App Store build only).
//
// Supporter is "pay what you want": the player picks an amount (SUPPORT_OPTIONS),
// each a one-time (non-consumable) purchase in App Store Connect. Apple only
// allows fixed prices, so each amount is its own product; any one unlocks Supporter.
// The BIRDSSEED pack is one more one-time purchase (PACK_PRODUCT_ID, tier "birdsseed"),
// and so is Once Upon a Seed... (CASTLE_PRODUCT_ID, tier "castle").
// Purchases come back on a new phone (or after reinstalling) with Restore.

import { Capacitor } from "@capacitor/core";
import { NativePurchases } from "@capgo/native-purchases";
import { TIERS } from "../logic/Supporter.js";
import { setStorePurchases } from "./Supporter.js";
import { PACK_PRODUCT_ID, notifyPackChange } from "../../../BIRDSSEED/Owned.js";
import { PACK } from "../../../BIRDSSEED/PackData.js";
import { CASTLE, CASTLE_PRODUCT_ID } from "../../../ONCEUPONASEED/PackData.js";

/** The amounts a player can choose (dollars), each with its App Store product. Keep in step with App Store Connect. */
export const SUPPORT_OPTIONS = [
  { amount: 2.99, productId: "com.fallingfeathers.game.supporter3" },
  { amount: 4.99, productId: "com.fallingfeathers.game.supporter" },
  { amount: 9.99, productId: "com.fallingfeathers.game.supporter10" },
  { amount: 19.99, productId: "com.fallingfeathers.game.supporter20" },
];
/** Each pack's tier id → its App Store product. */
const PACK_PRODUCTS = { [PACK]: PACK_PRODUCT_ID, [CASTLE]: CASTLE_PRODUCT_ID };
export const PRODUCT_IDS = [...SUPPORT_OPTIONS.map((o) => o.productId), ...Object.values(PACK_PRODUCTS)];
/** The tier a product unlocks (every amount unlocks Supporter; a pack's product unlocks that pack). */
export const tierOf = (productId) =>
  Object.keys(PACK_PRODUCTS).find((t) => PACK_PRODUCTS[t] === productId) ?? (PRODUCT_IDS.includes(productId) ? "supporter" : null);

/** Can this device buy things here (the iPhone app, with purchases allowed)? */
export const storeAvailable = () => Capacitor.isNativePlatform();

let prices = null; // product id → the App Store's price text ("$4.99"), once loaded

/** The App Store prices (product id → "$4.99", in the player's currency), or {} if they can't be loaded. */
export async function loadPrices() {
  if (prices) return prices;
  if (!storeAvailable()) return {};
  try {
    const { products } = await NativePurchases.getProducts({ productIdentifiers: PRODUCT_IDS });
    prices = {};
    for (const p of products) if (PRODUCT_IDS.includes(p.identifier)) prices[p.identifier] = p.priceString;
    for (const [tier, id] of Object.entries(PACK_PRODUCTS)) if (prices[id]) prices[tier] = prices[id]; // (the 🛒 Shop looks packs up by tier id)
    return prices;
  } catch {
    return {};
  }
}

/** Buy one of the SUPPORT_OPTIONS. Resolves true if it went through, false if they cancelled; throws on a real error. */
export async function buySupport(productIdentifier) {
  if (!PRODUCT_IDS.includes(productIdentifier)) throw new Error("Unknown product");
  try {
    const t = await NativePurchases.purchaseProduct({ productIdentifier, quantity: 1 });
    if (!t?.transactionId) return false;
  } catch (err) {
    if (/cancel/i.test(String(err?.message ?? err))) return false;
    throw err;
  }
  await refreshPurchases();
  return true;
}

/** Buy a tier by id (the 🛒 Shop: "birdsseed"). Same answers as buySupport. */
export const buyTier = (tierId) => buySupport(PACK_PRODUCTS[tierId] ?? SUPPORT_OPTIONS[0].productId);

/** Ask the App Store which tiers this Apple ID owns, and unlock them. Returns the tier ids owned. */
export async function refreshPurchases() {
  const { purchases } = await NativePurchases.getPurchases({ onlyCurrentEntitlements: true });
  const owned = [...new Set(purchases.filter((p) => !p.revocationDate).map((p) => tierOf(p.productIdentifier)).filter(Boolean))];
  setStorePurchases(owned);
  notifyPackChange();
  return owned;
}

/** The Restore Purchases button. Returns the tier ids owned. */
export async function restorePurchases() {
  await NativePurchases.restorePurchases();
  return refreshPurchases();
}

/** At start-up in the iPhone app: quietly re-check purchases (refunds, a new phone…). */
export function checkPurchasesOnLaunch() {
  if (storeAvailable()) refreshPurchases().catch(() => {});
}

export const TIER_IDS = TIERS.map((t) => t.id);
