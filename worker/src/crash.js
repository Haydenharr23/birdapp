// 🧯 Crash reports from the game (src/game/ui/CrashReports.js), kept in D1 for 30 days.
//
//   POST /crash            the game sends one report (JSON, 16 KB at most). No account, name or save in it:
//                          what went wrong, which screen, the last few screens, memory use, device and browser.
//   GET  /crashes?key=…    the list, to read in a browser. key = the CRASH_KEY secret
//                          (npx wrangler secret put CRASH_KEY); without one set, the page doesn't exist.

const MAX_BODY = 16 * 1024;
const KEEP_DAYS = 30;
const KINDS = ["reload", "error", "rejection"];

const clip = (v, n) => (v == null ? "" : String(v)).slice(0, n);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** A report as the game sent it → the row kept (pure, for the tests). null: not a report. */
export function cleanReport(body) {
  if (!body || typeof body !== "object") return null;
  const kind = KINDS.includes(body.kind) ? body.kind : null;
  if (!kind) return null;
  const extra = {};
  for (const k of ["stack", "trail", "uptime", "textures", "lazy", "heapMB", "screen", "memoryGB", "build", "platform", "lastBeatAgo"]) {
    if (body[k] !== undefined) extra[k] = body[k];
  }
  let data = JSON.stringify(extra);
  if (data.length > 8000) data = JSON.stringify({ ...extra, stack: clip(extra.stack, 2000), trail: Array.isArray(extra.trail) ? extra.trail.slice(-10) : [] }).slice(0, 8000);
  return { kind, message: clip(body.message, 500), scene: clip(body.scene, 60), ua: clip(body.ua, 300), data };
}

async function receive(request, env, headers) {
  const text = await request.text();
  if (text.length > MAX_BODY) return new Response(null, { status: 413, headers });
  let body;
  try { body = JSON.parse(text); } catch { return new Response(null, { status: 400, headers }); }
  const row = cleanReport(body);
  if (!row) return new Response(null, { status: 400, headers });
  const now = Date.now();
  await env.DB.prepare("INSERT INTO crash_reports (at, kind, message, scene, ua, data) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(now, row.kind, row.message, row.scene, row.ua, row.data).run();
  if (Math.random() < 0.02) await env.DB.prepare("DELETE FROM crash_reports WHERE at < ?").bind(now - KEEP_DAYS * 864e5).run(); // (tidy up now and then)
  return new Response(null, { status: 204, headers });
}

/** Constant-time string compare (the review key). */
function same(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** The review page (pure, for the tests): a summary by kind + screen + message, then every report. */
export function crashPage(rows) {
  const groups = new Map();
  for (const r of rows) {
    const g = `${r.kind}|${r.scene}|${r.message}`;
    const e = groups.get(g) ?? { kind: r.kind, scene: r.scene, message: r.message, n: 0, last: 0 };
    e.n++; e.last = Math.max(e.last, r.at);
    groups.set(g, e);
  }
  const when = (t) => new Date(t).toISOString().replace("T", " ").slice(0, 16);
  const summary = [...groups.values()].sort((a, b) => b.n - a.n).map((g) =>
    `<tr><td>${g.n}</td><td>${esc(g.kind)}</td><td>${esc(g.scene)}</td><td>${esc(g.message)}</td><td>${when(g.last)}</td></tr>`).join("");
  const list = rows.map((r) => {
    let d = {};
    try { d = JSON.parse(r.data || "{}"); } catch { /* shown raw below */ }
    const trail = Array.isArray(d.trail) ? d.trail.map((t) => esc(t)).join(" → ") : "";
    return `<details><summary><b>${esc(r.kind)}</b> · ${esc(r.scene)} · ${esc(r.message)} <span>${when(r.at)}</span></summary>
<p><b>Screens:</b> ${trail}</p><p><b>Device:</b> ${esc(r.ua)} · ${esc(d.screen)} · ${esc(d.memoryGB ?? "?")} GB · ${esc(d.platform)} · build ${esc(d.build)}</p>
<p><b>Memory:</b> pictures ${esc(d.textures?.mpx)} MPx (${esc(d.textures?.count)}) · bird pictures in ${esc(d.lazy?.ready)}/${esc(d.lazy?.defined)} · heap ${esc(d.heapMB ?? "?")} MB · up ${esc(d.uptime)} s</p>
${d.stack ? `<pre>${esc(d.stack)}</pre>` : ""}</details>`;
  }).join("\n");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Falling Feathers crash reports</title>
<style>body{font:14px system-ui,sans-serif;margin:16px;color:#222}table{border-collapse:collapse;width:100%;margin-bottom:20px}td,th{border:1px solid #ddd;padding:4px 6px;text-align:left;vertical-align:top}details{border-bottom:1px solid #eee;padding:6px 0}summary span{color:#888}pre{white-space:pre-wrap;background:#f6f6f6;padding:8px;font-size:12px}</style></head>
<body><h1>🧯 Crash reports</h1><p>${rows.length} in the last ${KEEP_DAYS} days (newest 300 shown). <b>reload</b> = the page died while open (usually the phone running out of memory); <b>error</b> / <b>rejection</b> = a code error.</p>
<h2>Most common</h2><table><tr><th>#</th><th>kind</th><th>screen</th><th>message</th><th>last</th></tr>${summary}</table>
<h2>Every report</h2>${list || "<p>None yet.</p>"}</body></html>`;
}

async function review(request, env) {
  const key = new URL(request.url).searchParams.get("key") || "";
  if (!env.CRASH_KEY || !same(key, env.CRASH_KEY)) return new Response("Not found.", { status: 404 });
  const { results } = await env.DB.prepare("SELECT at, kind, message, scene, ua, data FROM crash_reports ORDER BY at DESC LIMIT 300").all();
  return new Response(crashPage(results ?? []), { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}

/** The crash routes (null: not one of them). */
export async function handleCrash(request, env, headers, pathname) {
  if (request.method === "POST" && pathname === "/crash") return receive(request, env, headers);
  if (request.method === "GET" && pathname === "/crashes") return review(request, env);
  return null;
}
