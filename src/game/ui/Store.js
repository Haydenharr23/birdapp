// Apple in-app purchases for the support tiers (App Store build only).
//
// The BIRDSSEED pack is sold the same way (id "birdsseed"), and so is Once Upon a Seed... (id "castle").
// Each tier is a one-time (non-consumable) purchase in App Store Connect, with
// the product ids below. Buying a tier unlocks it and every tier under it.
// Purchases come back on a new phone (or after reinstalling) with Restore.

import { Capacitor } from "@capacitor/core";
import { NativePurchases } from "@capgo/native-purchases";
import { TIERS } from "../logic/Supporter.js";
import { setStorePurchases } from "./Supporter.js";
import { PACK_PRODUCT_ID, notifyPackChange } from "../../../BIRDSSEED/Owned.js";
import { CASTLE_PRODUCT_ID } from "../../../ONCEUPONASEED/PackData.js";
import { TIMELINES_PRODUCT_ID } from "../../../TIMELINES/PackData.js";

export const PRODUCT_IDS = {
  supporter: "com.fallingfeathers.game.supporter",
  birdsseed: PACK_PRODUCT_ID, // the BIRDSSEED pack (BIRDSSEED/Owned.js): also a one-time purchase
  castle: CASTLE_PRODUCT_ID, // the Once Upon a Seed... pack (ONCEUPONASEED/PackData.js): also a one-time purchase
  timelines: TIMELINES_PRODUCT_ID, // the A Tear Through Timelines pack (TIMELINES/PackData.js): not in App Store Connect yet
};
const tierOf = (productId) => Object.keys(PRODUCT_IDS).find((t) => PRODUCT_IDS[t] === productId) ?? null;

/** Can this device buy things here (the iPhone app, with purchases allowed)? */
export const storeAvailable = () => Capacitor.isNativePlatform();

let prices = null; // tier id → the App Store's price text ("$2.99"), once loaded

/** The App Store prices of the tiers (tier id → "$2.99"), or {} if they can't be loaded. */
export async function loadPrices() {
  if (prices) return prices;
  if (!storeAvailable()) return {};
  try {
    const { products } = await NativePurchases.getProducts({ productIdentifiers: Object.values(PRODUCT_IDS) });
    prices = {};
    for (const p of products) { const t = tierOf(p.identifier); if (t) prices[t] = p.priceString; }
    return prices;
  } catch {
    return {};
  }
}

/** Buy a tier. Resolves true if it went through, false if they cancelled; throws on a real error. */
export async function buyTier(tierId) {
  const productIdentifier = PRODUCT_IDS[tierId];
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
