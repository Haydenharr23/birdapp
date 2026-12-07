// A safety net so text never sits under the top-bar buttons (‹ Home, ↻ Replay,
// 🔊, ⚙…). On every game and secret mini-game screen, after each frame, any
// plain text near the top that runs under one of those buttons is shrunk to fit
// the gap between them (it grows back when its words get shorter again). Text in
// pop-ups (containers) and text drawn above the buttons is left alone.

const TOP_BAND = 140; // only the top of the screen (the HUD rows under the buttons)
const GAP = 4; // px kept clear beside a button

/** The top-bar buttons: tappable text, at button depth, near the top. */
const buttonsOf = (scene) => scene.children.list.filter((o) => o.type === "Text" && o.visible && o.alpha > 0 && o.input?.enabled && o.depth >= 5 && o.y < 80);

/** Shrink (or restore) one text so it clears the buttons it overlaps vertically. */
function clear(text, buttons) {
  const w = text.width, h = text.height;
  if (!w || !h) return;
  const top = text.y - h * text.originY, bottom = top + h;
  const mid = text.x - w * text.originX + w / 2; // (the unscaled middle; a centred text keeps its x)
  let left = -Infinity, right = Infinity;
  for (const b of buttons) {
    const B = b.getBounds();
    if (B.bottom <= top || B.y >= bottom) continue; // (not on the same rows)
    if (B.centerX < mid) left = Math.max(left, B.right + GAP);
    else right = Math.min(right, B.x - GAP);
  }
  // the room this text has around its origin, on each side
  const room = Math.min(
    text.originX > 0 ? (text.x - left) / text.originX : Infinity,
    text.originX < 1 ? (right - text.x) / (1 - text.originX) : Infinity,
  );
  const scale = Math.max(0.5, Math.min(1, room / w));
  if (Math.abs(text.scaleX - scale) > 0.005) text.setScale(scale);
}

function guard(scene) {
  const buttons = buttonsOf(scene);
  if (!buttons.length) return;
  const maxDepth = Math.max(...buttons.map((b) => b.depth));
  for (const o of scene.children.list) {
    if (o.type !== "Text" || buttons.includes(o) || !o.visible || o.input?.enabled || !o.text?.trim()) continue;
    if (o.depth > maxDepth && o.depth < 900) continue; // (drawn over the buttons on purpose: banners, pop-up text)
    if (o.y - o.height * o.originY > TOP_BAND) continue;
    clear(o, buttons);
  }
}

/** Call from a scene's "create" (ui/Replay.js does it for every game and mini-game). */
export function keepTextClearOfButtons(scene) {
  const run = () => guard(scene);
  scene.events.on("postupdate", run);
  scene.events.once("shutdown", () => scene.events.off("postupdate", run));
}
