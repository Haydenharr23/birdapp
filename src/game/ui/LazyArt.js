// 🖼️ Pictures that only take up memory while they're on screen.
//
// Every pet bird picture (~210 of them) and every drawn Birdination bird (~140) used to be loaded or
// drawn at start-up and kept forever: ~45 megapixels, several hundred MB on a phone, and the Aviary (which
// draws nearly all of them) pushed iPhones over the edge, so Safari reloaded the page.
//
// Now each one is a "lazy" texture: it exists from the start (so `textures.exists(key)` still means "this bird
// has a picture", and its size is known for layout), but holds a 1×1 stand-in until something actually draws
// it. The first time an image using it is rendered, the real picture is loaded (or drawn) in the background
// and swapped in place: every image already using the key just starts showing it. Pictures nobody has drawn
// for a few seconds are swapped back out once more than BUDGET_PX of them are in (sweep), so memory stays
// flat however far you scroll the Aviary. A few (your title-screen birds) are pinned and never let go.
//
// Code that reads a picture's pixels (greyscale copies, the pet quiz) must have it in first: queueLazy() in
// the scene's preload(), or lazyReady() to check.

export const PET_SIZE = 320; // pet pictures are fitted into a 320×320 square (never drawn bigger than ~170 pt)
const BUDGET_PX = 48 * PET_SIZE * PET_SIZE; // ~19 MB of graphics memory (+ the same again for the canvases)
const IDLE_MS = 2500; // not drawn for this long → may be let go
const MAX_LOADING = 4;

const entries = new Map(); // key → { key, w, h, url?, draw?, state, seen, pinned, waiters }
let game = null;
let stub = null;
let loading = 0;
const queue = [];
const urls = {}; // key → picture URL (for HTML pop-ups)

const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

function stubCanvas() {
  if (!stub) { stub = document.createElement("canvas"); stub.width = stub.height = 1; }
  return stub;
}

/** Swap a lazy texture's pixels (canvas = the real picture, or the 1×1 stand-in). The frame's size never changes. */
function swap(tex, canvas) {
  const src = tex.source[0];
  const r = src.renderer;
  if (r?.gl && src.glTexture) r.deleteTexture(src.glTexture);
  src.source = src.image = canvas;
  src.width = canvas.width;
  src.height = canvas.height;
  src.isCanvas = true;
  src.isPowerOf2 = false;
  src.glTexture = r?.gl ? r.createCanvasTexture(canvas, false, src.flipY) : null;
  for (const name of Object.keys(tex.frames)) tex.frames[name].updateUVs();
}

function define(textures, key, w, h, extra) {
  if (textures.exists(key)) return;
  const tex = textures.addImage(key, stubCanvas());
  tex.get().setSize(w, h);
  const e = { key, w, h, state: "stub", seen: 0, pinned: false, waiters: [], ...extra };
  tex.__lazy = e;
  entries.set(key, e);
}

/** A pet picture (fitted into PET_SIZE², centred, standing on the bottom edge). */
export function defineLazyPicture(textures, key, url) {
  urls[key] = url;
  define(textures, key, PET_SIZE, PET_SIZE, { url });
}

/** A picture drawn in code: draw(ctx) paints a w×h canvas. */
export function defineLazyDrawing(textures, key, w, h, draw) {
  define(textures, key, w, h, { draw });
}

/** A picture's URL (for HTML pop-ups), or null. */
export const lazyUrl = (key) => urls[key] ?? null;

/** Is this texture's real picture in (or is it an ordinary texture)? */
export function lazyReady(scene, key) {
  const tex = scene.textures.exists(key) && scene.textures.get(key);
  if (!tex) return false;
  return !tex.__lazy || tex.__lazy.state === "ready";
}

/**
 * A texture's pixels, as a canvas: a lazy drawing is drawn now if it isn't in yet. null: a lazy picture that
 * hasn't loaded (or a texture that isn't a canvas). Never call it mid-frame.
 */
export function lazyCanvas(scene, key) {
  const tex = scene.textures.exists(key) && scene.textures.get(key);
  if (!tex) return null;
  const e = tex.__lazy;
  if (e && e.state !== "ready" && e.draw) paint(e);
  if (e && e.state !== "ready") return null;
  const img = tex.getSourceImage();
  return typeof HTMLCanvasElement !== "undefined" && img instanceof HTMLCanvasElement ? img : null;
}

/** Keep these pictures in for good (the title screen's birds). */
export function pinLazy(keys) {
  for (const k of keys) { const e = entries.get(k); if (e) e.pinned = true; }
}

function fitted(img, w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  const k = Math.min(w / img.width, h / img.height);
  const dw = Math.round(img.width * k), dh = Math.round(img.height * k);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, Math.round((w - dw) / 2), h - dh, dw, dh);
  return c;
}

function fill(e, canvas) {
  const tex = game?.textures.exists(e.key) && game.textures.get(e.key);
  if (!tex || tex.__lazy !== e) return;
  swap(tex, canvas);
  e.state = "ready";
  e.seen = now();
  for (const w of e.waiters.splice(0)) w();
}

function fail(e) {
  e.state = "failed";
  e.failedAt = now();
  for (const w of e.waiters.splice(0)) w();
}

function pump() {
  while (loading < MAX_LOADING && queue.length) {
    const e = queue.pop(); // (newest request first: what's on screen right now)
    if (e.state !== "queued") continue;
    e.state = "loading";
    loading++;
    const img = new Image();
    img.decoding = "async";
    const done = (ok) => {
      img.onload = img.onerror = null; // (once only: clearing src below would fire onerror again)
      loading--;
      try { if (ok) fill(e, fitted(img, e.w, e.h)); else fail(e); } catch (err) { console.error(err); fail(e); }
      img.removeAttribute("src");
      pump();
    };
    img.onload = () => done(true);
    img.onerror = () => done(false);
    img.src = e.url;
  }
}

const toDraw = new Set(); // (drawings asked for while a frame was being drawn: made before the next one)

function paint(e) {
  if (e.state !== "stub" && e.state !== "queued") return;
  toDraw.delete(e);
  const c = document.createElement("canvas");
  c.width = e.w; c.height = e.h;
  const ctx = c.getContext("2d");
  ctx.lineJoin = "round";
  try { e.draw(ctx); fill(e, c); } catch (err) { console.error(err); fail(e); }
}

/** Bring a lazy picture in (cb runs once it's in, or has failed). immediately: paint a drawing now (never mid-frame). */
function request(e, cb, immediately = false) {
  if (cb) { if (e.state === "ready") return cb(); e.waiters.push(cb); }
  if (e.state === "failed" && now() - e.failedAt > 30000) e.state = "stub"; // (try again later)
  if (e.draw) {
    if (immediately) return paint(e);
    if (e.state === "stub") { e.state = "queued"; toDraw.add(e); }
    return;
  }
  if (e.state !== "stub") return;
  e.state = "queued";
  queue.push(e);
  pump();
}

/** Run cb once all these pictures are in (ordinary textures count as in). */
export function whenLazyReady(keys, cb) {
  const list = keys.map((k) => entries.get(k)).filter((e) => e && e.state !== "ready");
  if (!list.length) return cb();
  let left = list.length;
  for (const e of list) request(e, () => { if (--left === 0) cb(); }, true);
}

/**
 * In a scene's preload(): bring these pictures in before create() runs (through the scene's own loader, so
 * its loading bar counts them). For code that reads their pixels.
 */
export function queueLazy(scene, keys) {
  for (const key of new Set(keys)) {
    const e = entries.get(key);
    if (!e || e.state === "ready") continue;
    if (e.draw) { request(e, null, true); continue; }
    const raw = `lazyraw:${key}`;
    if (scene.textures.exists(raw)) continue;
    scene.load.once(`filecomplete-image-${raw}`, () => {
      try { fill(e, fitted(scene.textures.get(raw).getSourceImage(), e.w, e.h)); } catch (err) { console.error(err); }
      scene.textures.remove(raw);
    });
    scene.load.image(raw, e.url);
  }
}

/** Let go of pictures nobody has drawn lately, once more than the budget are in. */
function sweep(force = false) {
  const t = now();
  const ready = [...entries.values()].filter((e) => e.state === "ready" && !e.pinned);
  let px = ready.reduce((n, e) => n + e.w * e.h, 0);
  if (!force && px <= BUDGET_PX) return;
  ready.sort((a, b) => a.seen - b.seen);
  for (const e of ready) {
    if (px <= BUDGET_PX) break;
    if (t - e.seen < IDLE_MS) break; // (everything after this was drawn even more recently)
    const tex = game.textures.exists(e.key) && game.textures.get(e.key);
    if (!tex) continue;
    swap(tex, stubCanvas());
    e.state = "stub";
    px -= e.w * e.h;
  }
}

/** How much is in right now (for crash reports). */
export function lazyStats() {
  let ready = 0, px = 0;
  for (const e of entries.values()) if (e.state === "ready") { ready++; px += e.w * e.h; }
  return { defined: entries.size, ready, mpx: Math.round(px / 1e5) / 10 };
}

/** Call once, as the game starts (main.js; Phaser passed in so the Node tests can import this file): draws a lazy picture's real pixels the first time it's rendered. */
export function installLazyArt(g, Phaser) {
  game = g;
  const gate = (src) => {
    const e = src.texture?.__lazy;
    if (!e) return false;
    e.seen = now();
    if (e.state === "ready") return false;
    request(e);
    return true; // (nothing to draw yet)
  };
  for (const Cls of [Phaser.GameObjects.Image, Phaser.GameObjects.Sprite]) {
    const proto = Cls.prototype;
    const webgl = proto.renderWebGL, canvas = proto.renderCanvas;
    proto.renderWebGL = function (renderer, src, ...rest) { if (gate(src)) return; return webgl.call(this, renderer, src, ...rest); };
    proto.renderCanvas = function (renderer, src, ...rest) { if (gate(src)) return; return canvas.call(this, renderer, src, ...rest); };
  }
  g.events.on("prestep", () => { if (toDraw.size) { const list = [...toDraw]; toDraw.clear(); for (const e of list) paint(e); } });
  let last = 0;
  g.events.on("poststep", () => { const t = now(); if (t - last > 1000) { last = t; sweep(); } });
}
