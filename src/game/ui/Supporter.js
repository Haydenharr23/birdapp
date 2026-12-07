// The player's support (logic/Supporter.js), remembered on this device.

import { SUPPORTER_STAR_BOOST, TIERS, addDonation, anyBirdTotal, isSupporterTotal } from "../logic/Supporter.js";
import { getSettings, setSetting } from "./Settings.js";
import { APP_STORE } from "../Release.js";

/**
 * How much support counts. In the App Store build only Apple purchases count
 * (the highest tier bought): never the supporter code, and never a save
 * pasted in from somewhere else.
 */
export const supportTotal = () => {
  const s = getSettings().support || {};
  if (!APP_STORE) return s.total || 0;
  return Math.max(0, ...TIERS.filter((t) => (s.store || []).includes(t.id)).map((t) => t.min));
};
export const isSupporter = () => isSupporterTotal(supportTotal());
export const canPlayAnyBird = () => anyBirdTotal(supportTotal());
/** The ★ multiplier for wins (supporters get more). */
export const starBoost = () => (isSupporter() ? SUPPORTER_STAR_BOOST : 1);

const listeners = new Set();
/** Run fn whenever a donation is recorded (returns an unsubscribe). */
export function onSupportChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// The website's supporter code: unlocks every tier. Switched off in the App
// Store build (Apple only allows unlocks bought with in-app purchase).
const SUPPORT_CODE = "lowbudgetcloaca";
export const isSupportCode = (text) => !APP_STORE && String(text ?? "").trim().toLowerCase() === SUPPORT_CODE;
/** The right code: every tier and perk, as if the top tier was donated. */
export function redeemSupportCode() {
  const s = getSettings().support || {};
  setSetting("support", { ...s, total: Math.max(s.total || 0, TIERS.at(-1).min), code: true });
  for (const fn of listeners) fn();
}

/** The tiers this Apple ID has bought (ui/Store.js), replacing the list. */
export function setStorePurchases(tierIds) {
  const s = getSettings().support || {};
  setSetting("support", { ...s, store: [...tierIds] });
  for (const fn of listeners) fn();
}

/** A donation went through: add it up and unlock what it reaches. */
/** Restored on this device (website): the total becomes at least what that email has given. */
export function restoreDonationTotal(amount) {
  const s = getSettings().support || { total: 0, count: 0 };
  if ((s.total || 0) >= amount) return false;
  setSetting("support", { ...s, total: Math.round(amount * 100) / 100, restored: true });
  for (const fn of listeners) fn();
  return true;
}

export function recordDonation(amount) {
  setSetting("support", addDonation(getSettings().support, amount));
  for (const fn of listeners) fn();
}
