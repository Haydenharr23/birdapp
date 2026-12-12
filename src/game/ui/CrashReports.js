// 🧯 Crash reports: sent to the Worker (worker/src/crash.js), read at <Worker>/crashes?key=….
//
// Two kinds of trouble:
//   - error / rejection: a code error the page caught (window "error", "unhandledrejection").
//   - reload: the page died while it was open and on screen. A phone that runs out of memory doesn't give
//     the page a last word: Safari just reloads it. So the game keeps a little note in storage as it runs
//     (which screen, the last few screens, how much picture memory) and marks it "closed properly" when the
//     page is hidden or left. Starting up and finding a note that was never closed means the last visit
//     crashed, and the note is what gets sent.
//
// Nothing about the player goes in: no account, name or save. Reports that can't be sent (offline, Worker
// not reached) wait in storage (MAX_QUEUED at most) and go next time.

import { PAYMENTS_API } from "./WebPayments.js";
import { lazyStats } from "./LazyArt.js";

const NOTE_KEY = "birdgames-crash-note";
const QUEUE_KEY = "birdgames-crash-queue";
const MAX_QUEUED = 10;
const MAX_ERRORS = 5; // per visit
const BEAT_MS = 4000;
const TRAIL = 8;

let game = null;
let note = null;
let sentErrors = 0;
const started = Date.now();

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked: no report */ } },
};

function platform() {
  if (typeof location === "undefined") return "test";
  if (location.protocol === "capacitor:") return "ios-app";
  if (location.hostname === "localhost" && location.protocol === "https:") return "android-app";
  return location.hostname === "localhost" ? "dev" : "web";
}

function build() {
  const s = typeof document !== "undefined" && [...document.scripts].find((x) => /\/assets\/index-[^/]+\.js/.test(x.src));
  return s ? s.src.split("/").pop().replace(/\.js$/, "") : "dev";
}

/** Picture memory right now: every texture's pixels (megapixels) and how many. */
function textureStats() {
  if (!game?.textures) return null;
  let px = 0, count = 0;
  for (const t of Object.values(game.textures.list)) {
    const s = t.source?.[0];
    if (!s) continue;
    count++;
    px += (s.width || 0) * (s.height || 0);
  }
  return { count, mpx: Math.round(px / 1e5) / 10 };
}

/** What's on screen now (the top running scene, not the always-on ones). */
function currentScene() {
  const live = game?.scene?.getScenes(true) ?? [];
  return live.map((s) => s.scene.key).filter((k) => k !== "BootScene").at(-1) ?? "starting";
}

function snapshot() {
  let lazy = null;
  try { lazy = lazyStats(); } catch { /* not yet */ }
  return {
    scene: currentScene(),
    trail: note?.trail ?? [],
    uptime: Math.round((Date.now() - started) / 1000),
    textures: textureStats(),
    lazy,
    heapMB: typeof performance !== "undefined" && performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null,
    screen: typeof screen !== "undefined" ? `${screen.width}x${screen.height}@${typeof devicePixelRatio !== "undefined" ? devicePixelRatio : 1}` : "",
    memoryGB: typeof navigator !== "undefined" ? navigator.deviceMemory ?? null : null,
    ua: typeof navigator !== "undefined" ? navigator.userAgent : "",
    build: build(),
    platform: platform(),
  };
}

function send(report) {
  const body = JSON.stringify(report);
  if (!/^https:\/\//.test(PAYMENTS_API) || platform() === "dev") return Promise.resolve(false); // (not from the dev server)
  return fetch(`${PAYMENTS_API}/crash`, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: body.length < 60000 })
    .then((r) => r.ok || r.status === 400 || r.status === 413) // (a report the Worker refuses is dropped, not retried)
    .catch(() => false);
}

function queue(report) {
  const q = store.get(QUEUE_KEY) ?? [];
  q.push(report);
  store.set(QUEUE_KEY, q.slice(-MAX_QUEUED));
}

async function flush() {
  const q = store.get(QUEUE_KEY) ?? [];
  if (!q.length) return;
  store.set(QUEUE_KEY, []);
  for (const r of q) if (!(await send(r))) queue(r);
}

/** Send a report now (or keep it for later). */
export function reportCrash(kind, message, extra = {}) {
  const report = { kind, message: String(message ?? "").slice(0, 500), at: Date.now(), ...snapshot(), ...extra };
  send(report).then((ok) => { if (!ok) queue(report); });
}

/** The note says the last visit was on screen and never closed properly (pure: the tests call it). */
export function crashedLastTime(prev) {
  return !!(prev && prev.open && prev.visible && !prev.closed);
}

function writeNote(patch = {}) {
  if (!note) return;
  Object.assign(note, patch, { beat: Date.now() });
  const snap = snapshot();
  store.set(NOTE_KEY, { ...note, scene: snap.scene, textures: snap.textures, lazy: snap.lazy, heapMB: snap.heapMB, uptime: snap.uptime });
}

/** Call once, as the game starts (main.js). */
export function installCrashReports(g) {
  game = g;
  if (typeof window === "undefined") return;
  const prev = store.get(NOTE_KEY);
  if (crashedLastTime(prev)) {
    const report = {
      kind: "reload",
      message: `The page died on ${prev.scene ?? "?"} (after ${prev.uptime ?? "?"} s)`,
      at: prev.beat,
      ...snapshot(), // (this device and build)
      scene: prev.scene, trail: prev.trail ?? [], uptime: prev.uptime, textures: prev.textures, lazy: prev.lazy, heapMB: prev.heapMB,
      lastBeatAgo: prev.beat ? Math.round((Date.now() - prev.beat) / 1000) : null,
    };
    send(report).then((ok) => { if (!ok) queue(report); });
  }
  note = { open: true, closed: false, visible: document.visibilityState !== "hidden", trail: [] };
  writeNote();
  flush();

  // the screens you went through (scene starts), newest last
  g.events.once("ready", () => {
    for (const scene of g.scene.scenes) {
      scene.sys.events.on("start", () => {
        const key = scene.scene.key;
        if (key === "BootScene" || !note) return;
        note.trail = [...note.trail, key].slice(-TRAIL);
        writeNote();
      });
    }
  });
  setInterval(() => writeNote(), BEAT_MS);
  document.addEventListener("visibilitychange", () => writeNote({ visible: document.visibilityState !== "hidden" }));
  // left or closed properly (pagehide also fires going into the back/forward cache; pageshow undoes it)
  window.addEventListener("pagehide", () => writeNote({ closed: true }));
  window.addEventListener("pageshow", () => writeNote({ closed: false }));

  window.addEventListener("error", (ev) => {
    if (sentErrors >= MAX_ERRORS) return;
    if (!ev.error && !ev.message) return; // (a picture or script that failed to load, not a code error)
    sentErrors++;
    reportCrash("error", ev.message || String(ev.error), { stack: String(ev.error?.stack ?? `${ev.filename}:${ev.lineno}:${ev.colno}`).slice(0, 3000) });
  });
  window.addEventListener("unhandledrejection", (ev) => {
    if (sentErrors >= MAX_ERRORS) return;
    const r = ev.reason;
    if (/Failed to fetch|Load failed|NetworkError|network connection/i.test(String(r?.message ?? r))) return; // (just offline)
    sentErrors++;
    reportCrash("rejection", r?.message ?? String(r), { stack: String(r?.stack ?? "").slice(0, 3000) });
  });
}
