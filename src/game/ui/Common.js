// Small UI pieces shared by every scene: the Home button, buttons, dialogs.

import { COLORS, GAME_WIDTH, GAME_HEIGHT } from "../config.js";

export const FONT = "system-ui, sans-serif";

/** "‹ Home" button in the top-left corner (label can be changed). */
export function addHomeButton(scene, onPress, label = "‹ Home") {
  return scene.add.text(14, 14, label, {
    fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: COLORS.text,
    backgroundColor: "#3a3226", padding: { x: 10, y: 6 },
  }).setOrigin(0, 0).setDepth(10).setInteractive({ useHandCursor: true })
    .on("pointerup", onPress);
}

/** A text button. `primary` = yellow, otherwise dark. */
export function addButton(scene, x, y, label, onPress, { primary = false, fontSize = 18 } = {}) {
  return scene.add.text(x, y, label, {
    fontFamily: FONT, fontSize: `${fontSize}px`, fontStyle: primary ? "bold" : "normal",
    color: primary ? "#1d1a14" : COLORS.text,
    backgroundColor: primary ? "#f2d16b" : "#3a3226",
    padding: { x: 20, y: 11 },
  }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on("pointerup", onPress);
}

/**
 * Full-screen dialog with a title, a message and up to two buttons.
 * Returns the container (destroy it to close).
 */
export function showDialog(scene, { title, message, primary, secondary, depth = 30 }) {
  const cx = GAME_WIDTH / 2;
  const cy = GAME_HEIGHT / 2;
  const box = scene.add.container(0, 0).setDepth(depth);
  box.add(scene.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x0d0b08, 0.82).setInteractive());
  box.add(scene.add.text(cx, cy - 60, title, {
    fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: COLORS.text,
    align: "center", wordWrap: { width: GAME_WIDTH - 40 },
  }).setOrigin(0.5));
  box.add(scene.add.text(cx, cy - 16, message, {
    fontFamily: FONT, fontSize: "16px", color: COLORS.muted,
    align: "center", wordWrap: { width: GAME_WIDTH - 40 },
  }).setOrigin(0.5));
  if (primary) box.add(addButton(scene, cx, cy + 44, primary.label, primary.onPress, { primary: true }));
  if (secondary) box.add(addButton(scene, cx, cy + 108, secondary.label, secondary.onPress, { fontSize: 17 }));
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
