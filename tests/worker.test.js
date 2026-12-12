// The payments Worker (worker/src/index.js), with Stripe faked.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

// The Worker bundles public/*.html as text (wrangler.toml [[rules]]); do the same here
registerHooks({
  resolve(specifier, context, next) {
    const r = next(specifier, context);
    return r.url.endsWith(".html") ? { ...r, format: "html-text", shortCircuit: true } : r;
  },
  load(url, context, next) {
    if (!url.endsWith(".html")) return next(url, context);
    return { format: "module", shortCircuit: true, source: `export default ${JSON.stringify(readFileSync(fileURLToPath(url), "utf8"))};` };
  },
});
const { default: worker, returnUrl, toCents, cleanEmail, makeToken, openToken } = await import("../worker/src/index.js");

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

test("worker: verify says a finished checkout whose bank payment hasn't cleared is pending", async () => {
  fakeStripe(() => ({ body: { status: "complete", payment_status: "unpaid", amount_total: 600, payment_intent: { id: "pi_1", metadata: {} } } }));
  assert.deepEqual(await (await call("/verify?session_id=cs_test_bank")).json(), { paid: false, pending: true });
});

// ---------- restoring donations by email ----------
const renv = { ...env, RESEND_API_KEY: "re_x" };
const rcall = (path, body) => worker.fetch(new Request(`https://pay.example${path}`, { method: "POST", headers: { Origin: "https://game.example", "Content-Type": "application/json" }, body: JSON.stringify(body) }), renv);

test("restore: emails are checked and tidied", () => {
  assert.equal(cleanEmail("  Bird@Example.COM "), "bird@example.com");
  assert.equal(cleanEmail("nope"), null);
  assert.equal(cleanEmail("a@b"), null);
});

test("restore: a token opens only with its code, and only until it expires", async () => {
  const now = 1_000_000;
  const token = await makeToken(renv, { email: "a@b.co", cents: 1300, code: "123456", now });
  assert.equal(await openToken(renv, token, "123456", now + 1000), 1300);
  assert.equal(await openToken(renv, token, "654321", now + 1000), null);
  assert.equal(await openToken(renv, token, "123456", now + 16 * 60000), null); // expired
  const [payload, mac] = token.split(".");
  const forged = Buffer.from(JSON.stringify({ e: "a@b.co", c: 999999, x: now + 60000 })).toString("base64url");
  assert.equal(await openToken(renv, `${forged}.${mac}`, "123456", now), null); // can't change the amount
  assert.equal(await openToken({ ...renv, STRIPE_SECRET_KEY: "sk_other" }, token, "123456", now), null);
  assert.ok(payload);
});

test("restore: a donor gets an emailed code that restores their total", async () => {
  let sentCode = null;
  const calls = fakeStripe((url, init) => {
    if (url.startsWith("https://api.resend.com")) { sentCode = JSON.parse(init.body).subject.slice(0, 6); return { id: "em_1" }; }
    assert.ok(url.includes("customer_details%5Bemail%5D=fan%40example.com"));
    return { data: [{ id: "cs_1", payment_status: "paid", amount_total: 500 }, { id: "cs_2", payment_status: "paid", amount_total: 800 }, { id: "cs_3", payment_status: "unpaid", amount_total: 2000 }], has_more: false };
  });
  const start = await rcall("/restore/start", { email: "Fan@Example.com" });
  assert.equal(start.status, 200);
  const { token } = await start.json();
  assert.match(sentCode, /^\d{6}$/);
  const finish = await (await rcall("/restore/finish", { token, code: sentCode })).json();
  assert.deepEqual(finish, { amount: 13 });
  const wrong = await rcall("/restore/finish", { token, code: sentCode === "000000" ? "111111" : "000000" });
  assert.equal(wrong.status, 400);
  assert.ok(calls.length >= 2);
});

test("restore: an email that never donated gets the same answer but no email", async () => {
  const calls = fakeStripe((url) => {
    assert.ok(!url.startsWith("https://api.resend.com"), "no email is sent");
    return { data: [], has_more: false };
  });
  const res = await rcall("/restore/start", { email: "nobody@example.com" });
  assert.equal(res.status, 200);
  assert.ok((await res.json()).token);
  assert.equal(calls.length, 1);
});

test("worker: serves the support and privacy pages and app-ads.txt", async () => {
  for (const path of ["/support", "/support.html", "/privacy", "/privacy.html"]) {
    const res = await call(path);
    assert.equal(res.status, 200, path);
    assert.match(res.headers.get("Content-Type"), /text\/html/);
    assert.match(await res.text(), /Falling Feathers/);
  }
  const ads = await call("/app-ads.txt");
  assert.equal(ads.status, 200);
  assert.match(await ads.text(), /^google\.com, pub-\d+, DIRECT, f08c47fec0942fa0/);
});

// 🧯 crash reports (worker/src/crash.js)
const { cleanReport, crashPage } = await import("../worker/src/crash.js");

function fakeDb() {
  const rows = [];
  return {
    rows,
    prepare(sql) {
      return {
        bind: (...args) => ({
          run: async () => { if (/^INSERT/.test(sql)) rows.push({ at: args[0], kind: args[1], message: args[2], scene: args[3], ua: args[4], data: args[5] }); },
        }),
        all: async () => ({ results: [...rows].reverse() }),
      };
    },
  };
}

test("crash: a report is kept, trimmed, and shows on the review page only with the key", async () => {
  const db = fakeDb();
  const cenv = { ...env, DB: db, CRASH_KEY: "letmein" };
  const ccall = (path, init) => worker.fetch(new Request(`https://pay.example${path}`, { headers: { Origin: "https://game.example" }, ...init }), cenv);
  const sent = await ccall("/crash", { method: "POST", body: JSON.stringify({ kind: "reload", message: "The page died on AviaryScene", scene: "AviaryScene", trail: ["TitleScene", "HomeScene", "AviaryScene"], ua: "iPhone", textures: { count: 600, mpx: 45 }, account: "secret" }) });
  assert.equal(sent.status, 204);
  assert.equal(db.rows.length, 1);
  assert.equal(db.rows[0].scene, "AviaryScene");
  assert.ok(!db.rows[0].data.includes("secret"), "only the known fields are kept");
  assert.equal((await ccall("/crash", { method: "POST", body: JSON.stringify({ kind: "hack" }) })).status, 400);
  assert.equal((await ccall("/crash", { method: "POST", body: "x".repeat(20000) })).status, 413);
  assert.equal((await ccall("/crashes?key=wrong")).status, 404);
  const page = await ccall("/crashes?key=letmein");
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /The page died on AviaryScene/);
  assert.match(html, /TitleScene → HomeScene → AviaryScene/);
  // no key set: no page at all
  const none = await worker.fetch(new Request("https://pay.example/crashes?key="), { ...env, DB: db });
  assert.equal(none.status, 404);
});

test("crash: the review page escapes what reports say", () => {
  const row = cleanReport({ kind: "error", message: "<script>alert(1)</script>", scene: "X", ua: "u", stack: "s" });
  const html = crashPage([{ at: 0, ...row }]);
  assert.ok(!html.includes("<script>alert"));
  assert.equal(cleanReport({ kind: "nope" }), null);
  assert.equal(cleanReport(null), null);
});
