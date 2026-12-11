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
import { PACK } from "../../../BIRDSSEED/PackData.js";
import { CASTLE, CASTLE_WEB_PRICE } from "../../../ONCEUPONASEED/PackData.js";
import { TIMELINES, TIMELINES_WEB_PRICE } from "../../../TIMELINES/PackData.js";

// The packs sold here: what each costs and what to say once it's yours
const PACKS = {
  [PACK]: { price: PACK_WEB_PRICE, icon: "🎤", name: "BIRDSSEED", done: "The BIRDSSEED pack is yours! Play Grand Birdano from the Shop on the title screen." },
  [CASTLE]: { price: CASTLE_WEB_PRICE, icon: "🏰", name: "Once Upon a Seed...", done: "The Once Upon a Seed... pack is yours! Play CastleCrawl from the home screen." },
  [TIMELINES]: { price: TIMELINES_WEB_PRICE, icon: "🌀", name: "A Tear Through Timelines", done: "The A Tear Through Timelines pack is yours! Play The End of All Things from the home screen." },
};
// (older saves noted a pack purchase as just `true`: that was BIRDSSEED)
const packOf = (p) => (p === true ? PACK : PACKS[p] ? p : null);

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
 * Buy a pack on the website (BIRDSSEED, or Once Upon a Seed...): the same
 * Stripe Checkout, for that pack's price. A note is left so the payment
 * unlocks the pack on the way back instead of counting as a donation.
 */
export async function buyPackOnWeb(pack = PACK) {
  setSetting("pendingPack", { at: Date.now(), pack });
  try { await payOnWeb(PACKS[pack].price); } catch (err) { setSetting("pendingPack", null); throw err; }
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

// A bank payment (or Klarna) can still be going through when Stripe sends the
// player back: it's kept in settings.pendingPayments [{ id, pack, at }] and
// checked again at every start-up until it's paid (then unlocked) or failed.
const PENDING_DAYS = 14;
const pendingPayments = () => getSettings().pendingPayments || [];
const setPending = (list) => setSetting("pendingPayments", list);

/** Ask the Worker about one payment and unlock what it paid for. Returns "paid" | "pending" | "failed" | "claimed". */
async function settle(id, pack) {
  const res = await fetch(`${PAYMENTS_API}/verify?session_id=${encodeURIComponent(id)}`);
  const data = await res.json();
  if (data.pending) return "pending";
  if (!data.paid) return "failed";
  if (data.claimed) return "claimed";
  const s = getSettings().support || {};
  setSetting("support", { ...s, sessions: [...(s.sessions || []), id].slice(-50) });
  const p = packOf(pack);
  if (p && data.amount >= PACKS[p].price) {
    unlockPack("web", p);
    notice(`${PACKS[p].icon} ${PACKS[p].name}`, PACKS[p].done, "Let's go!");
  } else {
    recordDonation(data.amount);
    notice("💛 Thank you!", "Your supporter perks are unlocked. Heather says thanks (loudly).", "Yay!");
  }
  return "paid";
}

/** Call once at start-up: if Stripe just sent the player back, verify the payment and add it (and re-check any still going through). */
export async function handleDonationReturn() {
  if (!webPaymentsReady()) return;
  // payments still going through from before
  const waiting = pendingPayments().filter((p) => Date.now() - p.at < PENDING_DAYS * 86400000);
  if (waiting.length !== pendingPayments().length) setPending(waiting);
  for (const p of waiting) {
    try {
      const r = await settle(p.id, p.pack);
      if (r !== "pending") setPending(pendingPayments().filter((q) => q.id !== p.id));
    } catch { /* offline: try again next time */ }
  }
  const url = new URL(location.href);
  const id = url.searchParams.get("session_id");
  const pack = getSettings().pendingPack;
  if (pack) setSetting("pendingPack", null);
  if (!id) return; // (a cancelled checkout comes back without one)
  url.searchParams.delete("session_id");
  history.replaceState(null, "", url.pathname + url.search + url.hash);
  const claimed = getSettings().support?.sessions || [];
  if (claimed.includes(id) || pendingPayments().some((p) => p.id === id)) return; // (already handled on this device)
  const isPack = !!pack && Date.now() - pack.at < 86400000 ? (pack.pack ?? PACK) : false; // (a pack bought in the last day: its id)
  try {
    const r = await settle(id, isPack);
    if (r === "pending") {
      setPending([...pendingPayments(), { id, pack: isPack, at: Date.now() }]);
      notice(isPack ? `${PACKS[isPack].icon} ${PACKS[isPack].name}` : "💛 Support us", `Thank you! Your payment is still going through (bank payments can take a few days). ${isPack ? "The pack will unlock by itself" : "Your perks will unlock by themselves"} the next time you open the game after it clears.`);
    } else if (r === "failed") notice("💛 Support us", "That payment didn't go through, so nothing was charged.");
    else if (r === "claimed") notice("💛 Support us", "That payment has already been used to unlock perks.");
  } catch {
    setPending([...pendingPayments(), { id, pack: isPack, at: Date.now() }]); // (check it again next time)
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
