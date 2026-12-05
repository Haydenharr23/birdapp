// Reliable taps on touch screens.
//
// 1. obj.onTap(handler, { armDelay }) — use instead of obj.on("pointerup", …).
//    A tap only counts if the finger went DOWN and came UP on the same object. Phaser's plain "pointerup" fires for a finger
//    lifted over a button even if the touch started somewhere else — so a fast
//    tap (flapping in Cage Round Up) or the end of a swipe (marking squares)
//    could hit a button that had just appeared, like "Next level ⚡".
//    armDelay (ms): ignore touches for this long after the object appears —
//    for buttons on pop-ups, so a tap already in progress can't press them.
//    A press that moved more than TAP_SLOP px (a scroll/drag) isn't a tap.
//
// 2. resetTouch() — forget any touch Phaser thinks is still held down. Called
//    after our HTML overlays (feather transition, jumpscare) cover the game,
//    since a finger lifted while an overlay was on top never reaches Phaser,
//    which could leave taps ignored afterwards.

import Phaser from "phaser";

let game = null;
const TAP_SLOP = 14; // px a finger may wander and still count as a tap

export function installTapHandling(theGame) {
  game = theGame;
  const proto = Phaser.GameObjects.GameObject.prototype;
  if (proto.onTap) return;
  proto.onTap = function onTap(handler, { armDelay = 0 } = {}) {
    const readyAt = performance.now() + armDelay;
    // Phaser stamps every press with the time it went down. A tap counts only
    // when the finger lifts here AND it's the same press that went down here.
    // (Not using "pointerout": on touch screens Phaser sends it just before
    // "pointerup" when a finger lifts, which would cancel every tap.)
    let pressedAt = null;
    this.on("pointerdown", (pointer) => {
      pressedAt = performance.now() >= readyAt ? pointer.downTime : null;
    });
    this.on("pointerup", (pointer, ...rest) => {
      if (pressedAt === null || pointer.downTime !== pressedAt) return;
      pressedAt = null;
      // A finger that slid more than a little was a drag/scroll, not a tap
      if (Math.hypot(pointer.x - pointer.downX, pointer.y - pointer.downY) > TAP_SLOP) return;
      handler(pointer, ...rest);
    });
    return this;
  };
}

export function resetTouch() {
  try {
    game?.input?.pointers?.forEach((p) => p.reset());
  } catch {
    /* nothing to reset */
  }
}
