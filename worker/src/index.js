// Falling Feathers payments: a tiny Cloudflare Worker between the website and
// Stripe. The Stripe secret key lives only here (a Worker secret), never in
// the game.
//
//   POST /checkout  { amount, returnTo } → { url }  a Stripe Checkout page for exactly that amount
//   GET  /verify?session_id=cs_…    → { paid, amount, claimed }
//   POST /restore/start  { email }        → { token }  emails a 6-digit code if that email has donated
//   POST /restore/finish { token, code }  → { amount } the total that email has donated (0: none)
//
// /verify only says paid once Stripe says the payment went through, and each
// payment can be claimed once (marked on the Stripe payment itself, so no
// database is needed). The game then adds the amount to the player's total.
//
// Restoring on a new device: Stripe Checkout already records the payer's email.
// /restore/start adds up that email's paid donations and emails a code (via
// Resend); the answer is the same whether or not the email has donated, so it
// can't be used to look people up. The code is never stored: the token signs
// the email, total and expiry together with the code, so /restore/finish only
// needs the token back plus the right code, within 15 minutes.
//
// 👥 Friends (accounts, friend codes, gifts, the friends leaderboard): POST /friends/…,
// in friends.js, stored in the D1 database bound as DB.
//
// Settings (wrangler.toml [vars]): GAME_URL, ALLOWED_ORIGINS (comma separated), RESTORE_FROM.
// Secrets (wrangler secret put …): STRIPE_SECRET_KEY (sk_test_… or sk_live_…), RESEND_API_KEY.

// The App Store's support and privacy pages (public/), served from here too so they
// stay up whatever happens to the GitHub Pages site.
import SUPPORT_PAGE from "../../public/support.html";
import PRIVACY_PAGE from "../../public/privacy.html";
import { handleFriends, handleLive } from "./friends.js";
import { handleCrash } from "./crash.js";
const PAGES = { "/support": SUPPORT_PAGE, "/support.html": SUPPORT_PAGE, "/privacy": PRIVACY_PAGE, "/privacy.html": PRIVACY_PAGE };
// AdMob's app-ads.txt (the App Store "Marketing URL" is this Worker's address, so this is its root)
const APP_ADS_TXT = "google.com, pub-2772785582546830, DIRECT, f08c47fec0942fa0\n";

export const MIN_AMOUNT = 3;
export const MAX_AMOUNT = 10000;
const STRIPE = "https://api.stripe.com/v1";

function cors(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  return {
    "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0] || "",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    Vary: "Origin",
  };
}

const json = (body, status, headers) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });

async function stripe(env, method, path, form) {
  const res = await fetch(`${STRIPE}${path}`, {
    method,
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, ...(form && { "Content-Type": "application/x-www-form-urlencoded" }) },
    body: form ? new URLSearchParams(form).toString() : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `Stripe error ${res.status}`);
  return data;
}

/** "12.5" → 1250 cents, or null if it isn't an amount we take. */
export function toCents(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n) || n < MIN_AMOUNT || n > MAX_AMOUNT) return null;
  return Math.round(n * 100);
}

/** The page to come back to: only on an allowed origin, else null. */
export function returnUrl(text, env) {
  try {
    const url = new URL(String(text ?? ""));
    const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim());
    return allowed.includes(url.origin) ? url.origin + url.pathname : null;
  } catch {
    return null;
  }
}

// ---------- restoring donations by email ----------

export const CODE_MINUTES = 15;
const enc = new TextEncoder();
const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (text) => atob(text.replace(/-/g, "+").replace(/_/g, "/"));
/** A plausible email address, lower-cased and trimmed (null if not). */
export function cleanEmail(text) {
  const e = String(text ?? "").trim().toLowerCase();
  return /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 200 ? e : null;
}
async function sign(env, text) {
  const key = await crypto.subtle.importKey("raw", enc.encode(`restore:${env.STRIPE_SECRET_KEY}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
}
/** A token for this email's total, only openable with this code before it expires. */
export async function makeToken(env, { email, cents, code, now = Date.now() }) {
  const payload = b64url(enc.encode(JSON.stringify({ e: email, c: cents, x: now + CODE_MINUTES * 60000 })));
  return `${payload}.${await sign(env, `${payload}|${code}`)}`;
}
/** The donated cents in a token if the code is right and it hasn't expired, else null. */
export async function openToken(env, token, code, now = Date.now()) {
  const [payload, mac] = String(token ?? "").split(".");
  if (!payload || !mac || !/^\d{6}$/.test(String(code ?? "").trim())) return null;
  if ((await sign(env, `${payload}|${String(code).trim()}`)) !== mac) return null;
  try {
    const data = JSON.parse(fromB64url(payload));
    return data.x > now ? data.c : null;
  } catch { return null; }
}
const sixDigits = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");

/** Every paid donation from this email, in cents. */
async function donatedCents(env, email) {
  let cents = 0, after = null;
  for (let page = 0; page < 10; page++) {
    const q = new URLSearchParams({ "customer_details[email]": email, status: "complete", limit: "100", ...(after && { starting_after: after }) });
    const list = await stripe(env, "GET", `/checkout/sessions?${q}`);
    for (const s of list.data || []) if (s.payment_status === "paid") cents += s.amount_total || 0;
    if (!list.has_more || !list.data?.length) break;
    after = list.data.at(-1).id;
  }
  return cents;
}

async function sendCode(env, email, code) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.RESTORE_FROM || "Falling Feathers <onboarding@resend.dev>",
      to: [email],
      subject: `${code} is your Falling Feathers code`,
      text: `Your code to restore your Falling Feathers supporter perks is ${code}.\n\nIt works for ${CODE_MINUTES} minutes. If you didn't ask for it, you can ignore this email.\n\nThank you for supporting the game! 💛`,
    }),
  });
  if (!res.ok) throw new Error("Couldn't send the email just now.");
}

async function restoreStart(request, env, headers) {
  let body = {};
  try { body = await request.json(); } catch { /* bad JSON */ }
  const email = cleanEmail(body.email);
  if (!email) return json({ error: "That doesn't look like an email address." }, 400, headers);
  const cents = await donatedCents(env, email);
  const code = sixDigits();
  if (cents > 0) await sendCode(env, email, code); // (no donations: no email, but the same answer)
  return json({ token: await makeToken(env, { email, cents, code }) }, 200, headers);
}

async function restoreFinish(request, env, headers) {
  let body = {};
  try { body = await request.json(); } catch { /* bad JSON */ }
  const cents = await openToken(env, body.token, body.code);
  if (cents === null) return json({ error: "That code isn't right, or it's expired." }, 400, headers);
  return json({ amount: cents / 100 }, 200, headers);
}

async function checkout(request, env, headers) {
  let body = {};
  try { body = await request.json(); } catch { /* bad JSON: treated as no amount */ }
  const cents = toCents(body.amount);
  if (cents === null) return json({ error: `Amounts from $${MIN_AMOUNT} to $${MAX_AMOUNT}.` }, 400, headers);
  // come back to the copy of the game that asked (the live site or a dev server), if it's allowed
  const game = returnUrl(body.returnTo, env) ?? env.GAME_URL;
  const session = await stripe(env, "POST", "/checkout/sessions", {
    mode: "payment",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][unit_amount]": String(cents),
    "line_items[0][price_data][product_data][name]": "Support Falling Feathers",
    "line_items[0][price_data][product_data][description]": "Thank you for supporting the game! 💛",
    success_url: `${game}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: game,
    "payment_intent_data[metadata][game]": "falling-feathers",
  });
  return json({ url: session.url }, 200, headers);
}

async function verify(request, env, headers) {
  const id = new URL(request.url).searchParams.get("session_id") || "";
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return json({ error: "Bad session." }, 400, headers);
  const session = await stripe(env, "GET", `/checkout/sessions/${id}?expand[]=payment_intent`);
  // a bank payment (or Klarna) can still be going through after Checkout: the game keeps checking
  if (session.status === "complete" && session.payment_status === "unpaid") return json({ paid: false, pending: true }, 200, headers);
  if (session.payment_status !== "paid" || !session.payment_intent) return json({ paid: false }, 200, headers);
  const amount = session.amount_total / 100;
  const pi = session.payment_intent;
  if (pi.metadata?.claimed) return json({ paid: true, amount, claimed: true }, 200, headers);
  await stripe(env, "POST", `/payment_intents/${pi.id}`, { "metadata[claimed]": new Date().toISOString() });
  return json({ paid: true, amount, claimed: false }, 200, headers);
}

export default {
  async fetch(request, env) {
    const headers = cors(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    const { pathname } = new URL(request.url);
    if (request.method === "GET" && pathname === "/app-ads.txt") {
      return new Response(APP_ADS_TXT, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
    }
    if (request.method === "GET" && pathname === "/") return Response.redirect("https://birdapp.haydenharr.workers.dev/support", 302);
    if (request.method === "GET" && PAGES[pathname]) {
      return new Response(PAGES[pathname], { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" } });
    }
    try {
      if (request.method === "POST" && pathname === "/checkout") return await checkout(request, env, headers);
      if (request.method === "GET" && pathname === "/verify") return await verify(request, env, headers);
      if (request.method === "POST" && pathname === "/restore/start") return await restoreStart(request, env, headers);
      if (request.method === "POST" && pathname === "/restore/finish") return await restoreFinish(request, env, headers);
      if (pathname === "/live") return await handleLive(request, env, headers); // 🎮 watch / race / join a friend (WebSocket)
      if (pathname.startsWith("/friends/")) { const res = await handleFriends(request, env, headers, pathname); if (res) return res; }
      if (pathname === "/crash" || pathname === "/crashes") { const res = await handleCrash(request, env, headers, pathname); if (res) return res; } // 🧯 crash reports (crash.js)
      return json({ error: "Not found." }, 404, headers);
    } catch (err) {
      return json({ error: String(err?.message || err) }, 502, headers);
    }
  },
};
