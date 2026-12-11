// Small UI pieces shared by every scene: the Home button, buttons, dialogs.

import { COLORS, GAME_WIDTH, GAME_HEIGHT } from "../config.js";

export const FONT = "system-ui, sans-serif";

/** Titles in their own font (logic/Collection.js SECRETS `nameFont`): "pearl" = a big red old-Hollywood script, like a 1910s farm-picture title card. */
export const NAME_FONTS = {
  pearl: { fontFamily: "Pacifico, cursive", fontStyle: "italic", fontSize: "38px", color: "#e8342a", stroke: "#3a0a06", strokeThickness: 4, padding: { x: 10, y: 6 } },
};

/** How long a pop-up's buttons ignore touches after it appears (ms). */
export const POPUP_ARM_MS = 700;

/** "‹ Home" button in the top-left corner (label can be changed). */
export function addHomeButton(scene, onPress, label = "‹ Home", { big = true } = {}) {
  return scene.add.text(14, 14, label, {
    fontFamily: FONT, fontSize: big ? "17px" : "13px", fontStyle: "bold", color: COLORS.text,
    backgroundColor: "#3a3226", padding: big ? { x: 14, y: 10 } : { x: 10, y: 6 },
  }).setOrigin(0, 0).setDepth(10).setInteractive({ useHandCursor: true })
    .onTap(onPress);
}

/** A text button. `primary` = yellow, otherwise dark. `armDelay` (ms): ignore touches right after it appears. */
export function addButton(scene, x, y, label, onPress, { primary = false, fontSize = 18, armDelay = 0, padY = 11, width = 0, bold = primary } = {}) {
  const t = scene.add.text(x, y, label, {
    fontFamily: FONT, fontSize: `${fontSize}px`, fontStyle: bold ? "bold" : "normal",
    color: primary ? "#1d1a14" : COLORS.text,
    backgroundColor: primary ? "#f2d16b" : "#3a3226",
    padding: { x: 20, y: padY },
  }).setOrigin(0.5);
  if (width) {
    // width: a fixed, easy-to-hit width (text centred), instead of hugging the label.
    // A label too long for it gets less side padding, then a smaller font, so it's never cut off.
    let padX = 20, size = fontSize;
    while (t.width > width && padX > 6) { padX -= 2; t.setPadding(padX, padY); }
    while (t.width > width && size > 9) { size -= 0.5; t.setFontSize(size); }
    t.setFixedSize(width, 0).setAlign("center");
  }
  return t.setInteractive({ useHandCursor: true }).onTap(onPress, { armDelay });
}

/**
 * Full-screen dialog with a title, a message and up to two buttons.
 * Returns the container (destroy it to close).
 */
/**
 * Shrink a text's font until it fits maxW × maxH (wrapped text keeps
 * wrapping at maxW). Never below `min` px. Returns the text.
 */
export function fitText(text, maxW, maxH = Infinity, min = 9) {
  // (remember the box: a later setText fits the new words again, from the original size)
  if (!text.__fit) {
    text.__fit = { start: parseFloat(text.style.fontSize) || 16, wrapped: !!text.style.wordWrapWidth };
    const setText = text.setText;
    text.setText = function (value) {
      const changed = String(value ?? "") !== this.text;
      setText.call(this, value);
      if (changed && this.__fit?.box && this.scene) {
        if (!this.__fit.wrapped) this.setWordWrapWidth(null);
        this.setFontSize(this.__fit.start);
        fitText(this, ...this.__fit.box);
      }
      return this;
    };
  }
  text.__fit.box = [maxW, maxH, min];
  const start = text.__fit.start;
  const wrapped = text.__fit.wrapped;
  if (wrapped) text.setWordWrapWidth(maxW);
  const shrink = () => {
    let size = parseFloat(text.style.fontSize) || 16;
    while (size > min && (text.width > maxW + 0.5 || text.height > maxH + 0.5)) {
      size = Math.max(min, size - 0.5);
      text.setFontSize(size);
    }
    return size;
  };
  const size = shrink();
  // A one-line label that had to shrink a lot: try it on two lines instead, if there's the height
  // (so "Hatch BIRDSSEED Eggs to play as the members" stays readable instead of tiny)
  if (!wrapped && size < Math.min(start * 0.85, 12.5) && /\s/.test(text.text.trim()) && !text.text.includes("\n")) {
    const one = text.text;
    const over = () => text.width > maxW + 0.5 || text.height > maxH + 0.5;
    const singleOver = over(); // (even the smallest one-line size doesn't fit)
    // (an emoji or symbol stays on the line with the word after it: "💛 Pumpkin" / "Patch")
    const glued = one.replace(/(^|\s)([^\p{L}\p{N}\s]+) (?=\S)/gu, "$1$2\u00A0");
    const setRaw = (v) => Object.getPrototypeOf(text).setText.call(text, v);
    setRaw(glued);
    text.setFontSize(start).setWordWrapWidth(maxW, false); // (plain wrap: only at spaces, never mid-word)
    if (text.style.align === "left" && text.originX === 0.5) text.setAlign("center");
    const two = shrink();
    const lines = text.getWrappedText(glued);
    // (never a line that's only an emoji or a symbol, like "🎤" over "BIRDSSEED")
    if ((two > size + 0.5 || (singleOver && !over())) && lines.length <= 3 && lines.every((l) => /[\p{L}\p{N}]/u.test(l))) return text;
    setRaw(one);
    text.setWordWrapWidth(null).setFontSize(size); // (no better: back to one small line)
  }
  return text;
}

// End-of-game replay (ui/Replay.js sets it): given a scene, a function that
// plays that game again, or null where replaying isn't allowed.
let replayFor = () => null;
export const setReplayProvider = (fn) => { replayFor = fn; };
const REPLAY_LABEL = /again|replay|start over/i;

/**
 * Is this dialog the end of a game (a win, or the end screen after one)?
 * Then it gets a "↻ Play again" button, unless it already has one.
 */
function endReplay(scene, opts) {
  if (opts.replay === false || /start over|leave/i.test(opts.title ?? "")) return null;
  if ([opts.primary, opts.secondary].some((b) => REPLAY_LABEL.test(b?.label ?? ""))) return null;
  const ended = opts.replay || "payout" in opts || scene.ended || scene.state?.status === "won" || scene.state?.status === "lost";
  return ended ? replayFor(scene) : null;
}

export function showDialog(scene, opts) {
  const { title, message, primary, secondary, payout, depth = 30, titleStyle } = opts;
  const cx = GAME_WIDTH / 2;
  const cy = GAME_HEIGHT / 2;
  const box = scene.add.container(0, 0).setDepth(depth);
  box.add(scene.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x0d0b08, 0.82).setInteractive());
  // What this win paid into the Aviary wallet, e.g. "Perfect! +113 ★" or "+90 ★ (1 mistake)"
  if (payout) {
    box.add(scene.add.text(cx, cy - 116, payout, {
      fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#1d1a14",
      backgroundColor: "#f2d16b", padding: { x: 14, y: 7 },
    }).setOrigin(0.5));
  }
  // (long titles and messages shrink to fit between the title line and the buttons)
  box.add(fitText(scene.add.text(cx, cy - 60, title, {
    fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: COLORS.text, align: "center", ...titleStyle,
  }).setOrigin(0.5), GAME_WIDTH - 40, titleStyle ? 56 : 40, 16));
  box.add(fitText(scene.add.text(cx, cy - 13, message, {
    fontFamily: FONT, fontSize: "16px", color: COLORS.muted,
    align: "center", wordWrap: { width: GAME_WIDTH - 40 },
  }).setOrigin(0.5), GAME_WIDTH - 40, 54, 11));
  // Pop-up buttons ignore touches for a moment, so a tap already in progress can't press them
  if (primary) box.add(addButton(scene, cx, cy + 44, primary.label, primary.onPress, { primary: true, armDelay: POPUP_ARM_MS }));
  if (secondary) box.add(addButton(scene, cx, cy + 108, secondary.label, secondary.onPress, { fontSize: 17, armDelay: POPUP_ARM_MS }));
  const again = endReplay(scene, opts);
  if (again) box.add(addButton(scene, cx, cy + (secondary ? 172 : primary ? 108 : 44), "↻ Play again", () => { box.destroy(); again(); }, { fontSize: 16, armDelay: POPUP_ARM_MS }));
  return box;
}

/** "Leave this game?" confirm. Calls onStay or onLeave; the dialog closes itself. */
export function confirmLeave(scene, message, onStay, onLeave) {
  const box = showDialog(scene, {
    title: "Leave this game?",
    message,
    primary: { label: "Keep playing", onPress: () => { box.destroy(); onStay?.(); } },
    secondary: { label: "Leave", onPress: () => { box.destroy(); onLeave(); } },
  });
  return box;
}

export function formatTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
