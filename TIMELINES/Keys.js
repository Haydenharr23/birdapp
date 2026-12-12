// Arrow keys (and space / enter) for every Timelines mini-game, on a computer.
// (iOS is touch-only: nothing here shows up or changes anything on a phone.)
//
// A game can bind keys itself (RiftGame.bindKey; swipes() and buttons() do it for it).
// Any arrow it leaves free is run by the game's keyMode:
//   "tap"   — any arrow or space/enter is a tap (held = holding a finger down) at keyTap()
//   "snap"  — arrows hop a highlight between the things to tap, space/enter taps it
//   "free"  — arrows glide a cursor, space/enter is the finger (hold it to drag)
//   "drag"  — arrows drag Heather: the finger goes down at keyDrag() and moves with the arrows;
//             space/enter calls keyAction()
//   "arrow" — arrows call keyArrow(dir), space/enter calls keyAction()
//   "none"  — the game does it all itself
// keyMode may be a function (the mode can change mid-game). With no keyMode: "snap" if there's
// something to tap, otherwise "free".

import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";

const ARROWS = { LEFT: "left", RIGHT: "right", UP: "up", DOWN: "down" };
const STEP = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
const SPEED = 340; // the free cursor, px / s

const live = (s) => s.running && !s.paused && !s.ended && !s.dialog;

/** Bind a key for this game (only once per key). onDown runs while the game is live; onUp always. */
export function bindKey(scene, code, onDown, onUp) {
  const kb = scene.input.keyboard;
  if (!kb) return false;
  scene.__keysTaken ??= new Set();
  if (scene.__keysTaken.has(code)) return false;
  scene.__keysTaken.add(code);
  kb.on(`keydown-${code}`, (e) => { if (!e?.repeat && live(scene)) onDown?.(e); });
  if (onUp) kb.on(`keyup-${code}`, (e) => onUp(e));
  return true;
}

/** The things a "snap" game can tap: its keyTargets() points, or its tappable game objects. */
function targets(scene) {
  const own = scene.keyTargets?.();
  if (own) return own.map((t) => ({ x: t.x, y: t.y, obj: t.obj ?? null, w: t.w ?? 60, h: t.h ?? 60 }));
  const list = scene.input._list ?? [];
  return list.filter((o) => o.active && o.visible !== false && o.input?.enabled && (o.depth ?? 0) < 100 && o.alpha !== 0)
    .map((o) => { const b = o.getBounds?.(); return b ? { x: b.centerX, y: b.centerY, w: b.width, h: b.height, obj: o } : null; })
    .filter((t) => t && t.y > 110 && t.w < W * 0.95);
}

/** A stand-in for a finger (what the games read off a pointer). */
function finger(x, y, isDown, from) {
  return {
    x, y, worldX: x, worldY: y, isDown, id: 99, button: 0, wasTouch: false,
    downX: from?.x ?? x, downY: from?.y ?? y, upX: x, upY: y,
    leftButtonDown: () => isDown, rightButtonDown: () => false,
    event: { stopPropagation() {}, preventDefault() {} }, camera: null,
  };
}

/** Set up the keyboard for a game scene (after build()). */
export function setupKeys(scene) {
  const kb = scene.input.keyboard;
  if (!kb) return;
  const held = new Set();
  const own = new Set(); // (the arrows this layer binds itself)
  const cur = { x: W / 2, y: H / 2, down: false, from: null, drag: null, pick: null, shown: false };
  const ring = scene.add.graphics().setDepth(4900).setVisible(false);
  scene.__keyCur = cur; // (for tests)
  scene.events.once("shutdown", () => { held.clear(); scene.events.off("update", frame); });
  const mode = () => {
    const m = typeof scene.keyMode === "function" ? scene.keyMode() : scene.keyMode;
    if (m) return m;
    if (["LEFT", "RIGHT", "UP", "DOWN"].every((c) => scene.__keysTaken?.has(c) && !own.has(c))) return "tap"; // (the game's own arrows; space just taps)
    return targets(scene).length ? "snap" : "free";
  };

  const hitsAt = (x, y) => (scene.input._list ?? [])
    .filter((o) => o.active && o.visible !== false && o.input?.enabled && (o.depth ?? 0) < 100 && o.getBounds?.().contains(x, y))
    .sort((a, b) => (b.depth ?? 0) - (a.depth ?? 0));

  const down = (x, y, only = null) => {
    cur.down = true; cur.from = { x, y };
    const p = finger(x, y, true);
    const hits = only ? [only] : hitsAt(x, y);
    const top = hits[0];
    if (top) {
      top.emit("pointerdown", p, x - top.x, y - top.y, p.event);
      if (top.input?.draggable) { cur.drag = { obj: top, ox: top.x, oy: top.y, sx: x, sy: y }; scene.input.emit("dragstart", p, top); top.emit("dragstart", p, x, y); }
    }
    scene.input.emit("pointerdown", p, hits);
  };
  const move = (x, y) => {
    cur.x = x; cur.y = y;
    const p = finger(x, y, cur.down, cur.from);
    if (cur.drag?.obj.active) {
      const d = cur.drag, nx = d.ox + x - d.sx, ny = d.oy + y - d.sy;
      scene.input.emit("drag", p, d.obj, nx, ny); d.obj.emit("drag", p, nx, ny);
    }
    scene.input.emit("pointermove", p, []);
  };
  const up = () => {
    if (!cur.down) return;
    cur.down = false;
    const p = finger(cur.x, cur.y, false, cur.from);
    if (cur.drag) { const o = cur.drag.obj; cur.drag = null; if (o.active) { scene.input.emit("dragend", p, o, false); o.emit("dragend", p, cur.x, cur.y, false); } }
    for (const o of hitsAt(cur.x, cur.y)) o.emit("pointerup", p, cur.x - o.x, cur.y - o.y, p.event);
    scene.input.emit("pointerup", p, []);
    cur.from = null;
  };

  // ---- snap: hop between targets
  const snapTo = (dir) => {
    const list = targets(scene);
    if (!list.length) return;
    const was = snapPoint();
    const at = (cur.pick && list.find((t) => t.obj ? t.obj === cur.pick.obj : Math.hypot(t.x - cur.pick.x, t.y - cur.pick.y) < 4)) ?? (was && { x: was.x, y: was.y });
    if (!at) { cur.pick = list.reduce((a, b) => (Math.hypot(b.x - W / 2, b.y - H / 2) < Math.hypot(a.x - W / 2, a.y - H / 2) ? b : a)); return; }
    const [sx, sy] = STEP[dir];
    let best = null, score = Infinity;
    for (const t of list) {
      if (t === at) continue;
      const dx = t.x - at.x, dy = t.y - at.y, along = dx * sx + dy * sy;
      if (along < 6) continue;
      const s = along + Math.abs(dx * sy + dy * sx) * 2.2;
      if (s < score) { score = s; best = t; }
    }
    if (best) cur.pick = best;
  };
  const snapPoint = () => {
    if (!cur.pick) return null;
    const o = cur.pick.obj;
    if (o) { if (!o.active) return null; const b = o.getBounds(); return { x: b.centerX, y: b.centerY, w: b.width, h: b.height, obj: o }; }
    return cur.pick;
  };

  // ---- the arrows
  for (const [code, dir] of Object.entries(ARROWS)) {
    if (scene.__keysTaken?.has(code)) continue;
    own.add(code);
    bindKey(scene, code, () => {
      held.add(dir);
      const m = mode();
      if (m === "tap") { if (!cur.down) { const t = scene.keyTap?.() ?? { x: W / 2, y: H / 2 + 80 }; cur.x = t.x; cur.y = t.y; down(t.x, t.y); } }
      else if (m === "snap") { snapTo(dir); cur.shown = true; }
      else if (m === "free") cur.shown = true;
      else if (m === "drag") { if (!cur.down) { const a = scene.keyDrag?.() ?? { x: W / 2, y: H / 2 }; cur.x = a.x; cur.y = a.y; down(a.x, a.y); } }
      else if (m === "arrow") scene.keyArrow?.(dir, true);
    }, () => {
      held.delete(dir);
      const m = mode();
      if ((m === "tap" && !held.size && !spaceDown) || (m === "drag" && !held.size)) up();
      if (m === "arrow") scene.keyArrow?.(dir, false);
    });
  }

  // ---- space / enter: the finger (or the game's action)
  let spaceDown = false;
  const press = () => {
    if (spaceDown) return;
    spaceDown = true;
    const m = mode();
    if (m === "none") return;
    if (m === "drag" || m === "arrow") return scene.keyAction?.();
    if (m === "tap") { if (!cur.down) { const t = scene.keyTap?.() ?? { x: W / 2, y: H / 2 + 80 }; cur.x = t.x; cur.y = t.y; down(t.x, t.y); } return; }
    if (m === "snap") {
      const t = snapPoint() ?? (snapTo("down"), snapPoint());
      cur.shown = true;
      if (!t) return;
      cur.x = t.x; cur.y = t.y; down(t.x, t.y, t.obj); return;
    }
    cur.shown = true; down(cur.x, cur.y); // free
  };
  const release = () => {
    if (!spaceDown) return;
    spaceDown = false;
    const m = mode();
    if (m === "tap" && held.size) return;
    if (m !== "drag" && m !== "arrow" && m !== "none") up();
  };
  for (const code of ["SPACE", "ENTER"]) bindKey(scene, code, press, release);

  // ---- every frame: glide the free cursor / Heather, draw the highlight
  function frame(time, delta) {
    const m = live(scene) ? mode() : "none";
    if (!live(scene) && cur.down) up();
    ring.clear();
    if ((m === "free" || m === "drag") && held.size) {
      let dx = 0, dy = 0;
      for (const d of held) { dx += STEP[d][0]; dy += STEP[d][1]; }
      const v = (scene.keySpeed ?? SPEED) * Math.min(delta, 50) / 1000;
      const n = Math.hypot(dx, dy) || 1;
      move(Math.max(4, Math.min(W - 4, cur.x + (dx / n) * v)), Math.max(124, Math.min(H - 4, cur.y + (dy / n) * v)));
    }
    if (!cur.shown || m === "none" || m === "tap" || m === "drag" || m === "arrow") { ring.setVisible(false); return; }
    ring.setVisible(true);
    if (m === "snap") {
      const t = snapPoint();
      if (!t) return;
      const w = Math.max(40, Math.min(t.w, 220)) + 10, h = Math.max(40, Math.min(t.h, 220)) + 10;
      ring.lineStyle(5, 0x000000, 0.6).strokeRoundedRect(t.x - w / 2, t.y - h / 2, w, h, 12);
      ring.lineStyle(3, 0xffe680, 1).strokeRoundedRect(t.x - w / 2, t.y - h / 2, w, h, 12);
    } else {
      ring.lineStyle(5, 0x000000, 0.6).strokeCircle(cur.x, cur.y, 16);
      ring.lineStyle(3, cur.down ? 0xff7af0 : 0xffe680, 1).strokeCircle(cur.x, cur.y, 16);
      ring.fillStyle(0xffffff, 1).fillCircle(cur.x, cur.y, 3);
    }
  }
  scene.events.on("update", frame);
}

/** Which arrows are held right now: { x: -1…1, y: -1…1 } (for games that steer in tick()). */
export function arrowsHeld(scene) {
  const kb = scene.input.keyboard;
  if (!kb) return { x: 0, y: 0 };
  scene.__arrowKeys ??= kb.addKeys("LEFT,RIGHT,UP,DOWN", false);
  const k = scene.__arrowKeys;
  return { x: (k.RIGHT.isDown ? 1 : 0) - (k.LEFT.isDown ? 1 : 0), y: (k.DOWN.isDown ? 1 : 0) - (k.UP.isDown ? 1 : 0) };
}
