// The payments Worker (worker/src/index.js), with Stripe faked.
import test from "node:test";
import assert from "node:assert/strict";
import worker, { returnUrl, toCents } from "../worker/src/index.js";

const env = { STRIPE_SECRET_KEY: "sk_test_x", GAME_URL: "https://game.example/birdapp/", ALLOWED_ORIGINS: "https://game.example,http://localhost:5173" };
const call = (path, init) => worker.fetch(new Request(`https://pay.example${path}`, { headers: { Origin: "https://game.example", ...(init?.headers || {}) }, ...init }), env);

function fakeStripe(handler) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method, body: init.body ? Object.fromEntries(new URLSearchParams(init.body)) : null });
    const out = handler(String(url), init);
    return new Response(JSON.stringify(out.body ?? out), { status: out.status ?? 200 });
  };
  return calls;
}

test("worker: amounts from $3 to $10,000, in cents", () => {
  assert.equal(toCents("12.5"), 1250);
  assert.equal(toCents(3), 300);
  assert.equal(toCents(2.99), null);
  assert.equal(toCents("abc"), null);
  assert.equal(toCents(10001), null);
});

test("worker: only comes back to allowed sites", () => {
  assert.equal(returnUrl("http://localhost:5173/?x=1", env), "http://localhost:5173/");
  assert.equal(returnUrl("https://evil.example/", env), null);
  assert.equal(returnUrl("nope", env), null);
});

test("worker: checkout makes a Stripe session for exactly the amount", async () => {
  const calls = fakeStripe(() => ({ url: "https://checkout.stripe.com/c/pay/cs_test_abc" }));
  const res = await call("/checkout", { method: "POST", body: JSON.stringify({ amount: 7.25, returnTo: "http://localhost:5173/" }), headers: { "Content-Type": "application/json" } });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).url, "https://checkout.stripe.com/c/pay/cs_test_abc");
  assert.equal(calls[0].body["line_items[0][price_data][unit_amount]"], "725");
  assert.equal(calls[0].body.success_url, "http://localhost:5173/?session_id={CHECKOUT_SESSION_ID}");
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), "https://game.example");
});

test("worker: checkout refuses amounts under $3 (without calling Stripe)", async () => {
  const calls = fakeStripe(() => ({}));
  const res = await call("/checkout", { method: "POST", body: JSON.stringify({ amount: 1 }) });
  assert.equal(res.status, 400);
  assert.equal(calls.length, 0);
});

test("worker: verify counts a paid payment once", async () => {
  let claimed = false;
  const calls = fakeStripe((url, init) => {
    if (init.method === "POST") { claimed = true; return { id: "pi_1" }; }
    return { payment_status: "paid", amount_total: 1200, payment_intent: { id: "pi_1", metadata: claimed ? { claimed: "yes" } : {} } };
  });
  const first = await (await call("/verify?session_id=cs_test_abc123")).json();
  assert.deepEqual(first, { paid: true, amount: 12, claimed: false });
  assert.ok(calls.some((c) => c.method === "POST" && c.url.endsWith("/payment_intents/pi_1")));
  const again = await (await call("/verify?session_id=cs_test_abc123")).json();
  assert.equal(again.claimed, true);
});

test("worker: verify says unpaid, and rejects bad ids", async () => {
  fakeStripe(() => ({ payment_status: "unpaid", amount_total: 500, payment_intent: null }));
  assert.deepEqual(await (await call("/verify?session_id=cs_test_zzz")).json(), { paid: false });
  assert.equal((await call("/verify?session_id=../../hack")).status, 400);
});
