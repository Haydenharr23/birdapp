// Website donations: any amount from $3 through Stripe Checkout, via the
// payments Worker in worker/ (the App Store build uses Apple in-app purchases
// instead: ui/Store.js).
//
//   1. Continue in the Donate box asks the Worker for a Checkout page for
//      exactly that amount, and goes there.
//   2. Stripe sends the player back with ?session_id=cs_….
//   3. The game asks the Worker to verify it. Only a paid payment that hasn't
//      been claimed before counts, and its real amount is added to the total.
//
// Set PAYMENTS_API to the Worker's address after deploying it (worker/README.md).
// Empty: website donations are off and the Donate box says so.

import { APP_STORE } from "../Release.js";
import { getSettings, setSetting } from "./Settings.js";
import { recordDonation } from "./Supporter.js";
import { PACK_WEB_PRICE, unlockPack } from "../../../BIRDSSEED/Owned.js";

export const PAYMENTS_API = "https://birdapp.haydenharr.workers.dev"; // the Cloudflare Worker (worker/)

/** Can the website take a donation right now? */
export const webPaymentsReady = () => !APP_STORE && /^https:\/\/\S+$/.test(PAYMENTS_API);

/** Continue in the Donate box: open Stripe Checkout for this amount. Throws with a message if it can't. */
export async function payOnWeb(amount) {
  const res = await fetch(`${PAYMENTS_API}/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amount, returnTo: location.origin + location.pathname }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.url) throw new Error(data.error || "Couldn't reach the payment page.");
  location.href = data.url;
}

/**
 * Buy the BIRDSSEED pack on the website: the same Stripe Checkout, for
 * PACK_WEB_PRICE. A note is left so the payment unlocks the pack on the way
 * back instead of counting as a donation.
 */
export async function buyPackOnWeb() {
  setSetting("pendingPack", { at: Date.now() });
  try { await payOnWeb(PACK_WEB_PRICE); } catch (err) { setSetting("pendingPack", null); throw err; }
}

/** Restore, step 1: email a code to whoever paid with this email. Returns the token for step 2. */
export async function restoreStart(email) {
  const res = await fetch(`${PAYMENTS_API}/restore/start`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.token) throw new Error(data.error || "Couldn't reach the server. Please try again.");
  return data.token;
}

/** Restore, step 2: the code from the email → the total that email has donated (0: none). */
export async function restoreFinish(token, code) {
  const res = await fetch(`${PAYMENTS_API}/restore/finish`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, code }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || typeof data.amount !== "number") throw new Error(data.error || "Couldn't reach the server. Please try again.");
  return data.amount;
}

/** Call once at start-up: if Stripe just sent the player back, verify the payment and add it. */
export async function handleDonationReturn() {
  if (!webPaymentsReady()) return;
  const url = new URL(location.href);
  const id = url.searchParams.get("session_id");
  if (!id) { if (getSettings().pendingPack) setSetting("pendingPack", null); return; } // (a cancelled pack checkout comes back without one)
  url.searchParams.delete("session_id");
  history.replaceState(null, "", url.pathname + url.search + url.hash);
  const claimed = getSettings().support?.sessions || [];
  if (claimed.includes(id)) return; // (already added on this device)
  try {
    const res = await fetch(`${PAYMENTS_API}/verify?session_id=${encodeURIComponent(id)}`);
    const data = await res.json();
    if (!data.paid) return notice("💛 Support us", "That payment didn't go through, so nothing was charged.");
    if (data.claimed) return notice("💛 Support us", "That payment has already been used to unlock perks.");
    const s = getSettings().support || {};
    setSetting("support", { ...s, sessions: [...(s.sessions || []), id].slice(-50) });
    // the BIRDSSEED pack (BIRDSSEED/ShopScene.js), bought in the last day
    const pack = getSettings().pendingPack;
    if (pack && Date.now() - pack.at < 86400000 && data.amount >= PACK_WEB_PRICE) {
      setSetting("pendingPack", null);
      unlockPack("web");
      return notice("🎤 BIRDSSEED", "The BIRDSSEED pack is yours! Play Grand Birdano from the Shop on the title screen.", "Let's go!");
    }
    recordDonation(data.amount);
    notice("💛 Thank you!", "Your supporter perks are unlocked. Heather says thanks (loudly).", "Yay!");
  } catch {
    notice("💛 Support us", "We couldn't check your payment just now. Reload the page to try again, and it'll unlock as soon as it can be checked.");
  }
}

function notice(title, text, button = "OK") {
  const wrap = document.createElement("div");
  Object.assign(wrap.style, { position: "fixed", inset: "0", zIndex: "10000", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.55)", fontFamily: "system-ui, sans-serif" });
  const box = document.createElement("div");
  Object.assign(box.style, { background: "#fbf8f2", border: "3px solid #000", borderRadius: "18px", padding: "20px", width: "290px", textAlign: "center", color: "#3d3529" });
  const head = document.createElement("div");
  Object.assign(head.style, { fontSize: "22px", fontWeight: "bold", marginBottom: "8px" });
  head.textContent = title;
  const body = document.createElement("div");
  Object.assign(body.style, { fontSize: "15px", lineHeight: "1.4" });
  body.textContent = text;
  const ok = document.createElement("button");
  ok.textContent = button;
  Object.assign(ok.style, { marginTop: "16px", width: "100%", fontSize: "16px", fontWeight: "bold", padding: "12px 0", borderRadius: "12px", border: "2px solid #000", background: "#f2d16b", color: "#1d1a14" });
  ok.addEventListener("click", () => wrap.remove());
  box.append(head, body, ok);
  wrap.append(box);
  document.body.append(wrap);
}
