// The wind. Pure logic, no Phaser — the scene feeds it elapsed time.
//
//   calm     — counts how long since the player last moved. A move resets it.
//              After CALM_LIMIT_MS with no move → shaking.
//   shaking  — the nest is in danger. Moving no longer helps: only placing a
//              combo calms the wind. After SHAKE_LIMIT_MS → blown (game over).
//   blown    — the nest is gone.
//
// Placing a combo resets everything back to calm.

import { CALM_LIMIT_MS, SHAKE_LIMIT_MS } from "../config.js";

export function createWind() {
  return { phase: "calm", idleMs: 0, shakeMs: 0 };
}

/**
 * Advance the wind by `dtMs`. Returns "startShaking" or "blown" on the tick
 * where that happens, otherwise null.
 */
export function tickWind(wind, dtMs, calmLimit = CALM_LIMIT_MS, shakeLimit = SHAKE_LIMIT_MS) {
  if (wind.phase === "calm") {
    wind.idleMs += dtMs;
    if (wind.idleMs >= calmLimit) {
      wind.phase = "shaking";
      wind.shakeMs = 0;
      return "startShaking";
    }
  } else if (wind.phase === "shaking") {
    wind.shakeMs += dtMs;
    if (wind.shakeMs >= shakeLimit) {
      wind.phase = "blown";
      return "blown";
    }
  }
  return null;
}

/** A move resets the calm timer — but doesn't stop shaking once it's started. */
export function windOnMove(wind) {
  if (wind.phase === "calm") wind.idleMs = 0;
}

/** Placing a combo calms the wind completely. */
export function windOnCombo(wind) {
  wind.phase = "calm";
  wind.idleMs = 0;
  wind.shakeMs = 0;
}

/** 0 → 1: how close the current phase is to running out (for the wind bar). */
export function windProgress(wind, calmLimit = CALM_LIMIT_MS, shakeLimit = SHAKE_LIMIT_MS) {
  if (wind.phase === "calm") return Math.min(wind.idleMs / calmLimit, 1);
  if (wind.phase === "shaking") return Math.min(wind.shakeMs / shakeLimit, 1);
  return 1;
}
