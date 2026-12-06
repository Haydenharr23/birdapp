// The player's support (logic/Supporter.js), remembered on this device.

import { SUPPORTER_STAR_BOOST, TIERS, addDonation, anyBirdTotal, isSupporterTotal } from "../logic/Supporter.js";
import { getSettings, setSetting } from "./Settings.js";

export const supportTotal = () => getSettings().support?.total || 0;
export const isSupporter = () => isSupporterTotal(supportTotal());
export const canPlayAnyBird = () => anyBirdTotal(supportTotal());
/** The ★ multiplier for wins (supporters get more). */
export const starBoost = () => (isSupporter() ? SUPPORTER_STAR_BOOST : 1);

const listeners = new Set();
/** Run fn whenever a donation is recorded (returns an unsubscribe). */
export function onSupportChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// Until payments are set up (iOS App Store), this code unlocks every tier
const SUPPORT_CODE = "lowbudgetcloaca";
export const isSupportCode = (text) => String(text ?? "").trim().toLowerCase() === SUPPORT_CODE;
/** The right code: every tier and perk, as if the top tier was donated. */
export function redeemSupportCode() {
  const s = getSettings().support || {};
  setSetting("support", { ...s, total: Math.max(s.total || 0, TIERS.at(-1).min), code: true });
  for (const fn of listeners) fn();
}

/** A donation went through: add it up and unlock what it reaches. */
export function recordDonation(amount) {
  setSetting("support", addDonation(getSettings().support, amount));
  for (const fn of listeners) fn();
}
