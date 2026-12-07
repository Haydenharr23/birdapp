// Falling Feathers payments: a tiny Cloudflare Worker between the website and
// Stripe. The Stripe secret key lives only here (a Worker secret), never in
// the game.
//
//   POST /checkout  { amount, returnTo } → { url }  a Stripe Checkout page for exactly that amount
//   GET  /verify?session_id=cs_…    → { paid, amount, claimed }
//
// /verify only says paid once Stripe says the payment went through, and each
// payment can be claimed once (marked on the Stripe payment itself, so no
// database is needed). The game then adds the amount to the player's total.
//
// Settings (wrangler.toml [vars]): GAME_URL, ALLOWED_ORIGINS (comma separated).
// Secret (wrangler secret put STRIPE_SECRET_KEY): sk_test_… or sk_live_…

export const MIN_AMOUNT = 3;
export const MAX_AMOUNT = 10000;
const STRIPE = "https://api.stripe.com/v1";

function cors(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  return {
    "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0] || "",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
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
    try {
      if (request.method === "POST" && pathname === "/checkout") return await checkout(request, env, headers);
      if (request.method === "GET" && pathname === "/verify") return await verify(request, env, headers);
      return json({ error: "Not found." }, 404, headers);
    } catch (err) {
      return json({ error: String(err?.message || err) }, 502, headers);
    }
  },
};
