// The shared wallet, saved with the other settings, plus the "+N points"
// pop-up. Games call earnPoints() once when they end (win or lose).

import { GAME_WIDTH } from "../config.js";
import { FONT } from "./Common.js";
import { getSettings, setSetting } from "./Settings.js";
import { addPoints, emptyWallet, rewardFor } from "../logic/Wallet.js";

export function getWallet() {
  const w = getSettings().wallet;
  return { ...emptyWallet(), ...(w || {}), birds: [...(w?.birds || [])] };
}

export function saveWallet(wallet) {
  setSetting("wallet", wallet);
}

/**
 * Pay out for a won game: { won: true, tier (1–4) }. Losing pays nothing.
 * Only pays once per play (a restart counts as a new play), with a
 * "+N points" pop-up. Returns the points earned.
 */
export function earnPoints(scene, outcome) {
  if (!outcome.won || scene.__pointsPaid) return 0;
  scene.__pointsPaid = true;
  scene.events.once("shutdown", () => { scene.__pointsPaid = false; });
  const amount = rewardFor(outcome);
  saveWallet(addPoints(getWallet(), amount));
  showPointsToast(scene, amount);
  return amount;
}

export function showPointsToast(scene, amount) {
  const t = scene.add.text(GAME_WIDTH / 2, 70, `+${amount} ★ points`, {
    fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#1d1a14",
    backgroundColor: "#f2d16b", padding: { x: 14, y: 7 },
  }).setOrigin(0.5).setDepth(5000).setScrollFactor(0).setAlpha(0);
  scene.tweens.add({ targets: t, alpha: 1, y: 82, duration: 260, ease: "Back.easeOut" });
  scene.tweens.add({ targets: t, alpha: 0, delay: 2600, duration: 500, onComplete: () => t.destroy() });
}
