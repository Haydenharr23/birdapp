// Dev mode, entered from Settings → 🔑 Codes (ui/Codes.js: one box for every
// code). The dev password adds DEV_GRANT ★ and turns on dev mode until the
// app is reloaded. Then the Codes box also shows the dev commands:
//   • +100,000 ★
//   • Reset ★ to 0
//   • Unlock all birds
// and in the Aviary: double-tap a bird to unlock it (secrets too), or
// double-tap a tier tab or tier bar to unlock that whole tier. Cheated birds
// vanish on reload; birds you really earned stay.
//
// While dev mode is on, a small "🛠 Dev mode" badge sits in the corner; it
// opens the Codes box too. Dev codes: "secret" during a pet bird's game
// unlocks one of that bird's secrets (cheated, like the rest); "rip" on the
// home or title screen puts Feather's gravestone outside the next House Tour.
//
// This is a testing convenience, not security: the check lives in the app.

import { DEV_GRANT, isDevPassword } from "../logic/Wallet.js";
import { STREAK_BIRDS, pickSecret, secretById } from "../logic/Collection.js";
import { cheatBird, getWallet, isDevMode, saveWallet, startDevMode, stopDevMode } from "./Points.js";
import { clearSupport, isSupporter } from "./Supporter.js";
import { fullCollection, secretHasArt } from "./PetArt.js";
import { SCENE_GAMES, unlockFromPool } from "./Secrets.js";
import { openCodesBox } from "./Codes.js";
import { APP_STORE } from "../Release.js";

let game = null; // the Phaser game (to see which game is being played)
let graveNext = false; // "RIP": the next House Tour shows Feather's gravestone

/** House Tour asks once per game: should the gravestone show up this time? */
export function takeGraveNext() { const on = graveNext; graveNext = false; return on; }
let coffeeNext = false; // "bean": the next House Tour round, Espresso hides behind the coffee machine (Espresso Bean)
export function takeCoffeeNext() { const on = coffeeNext; coffeeNext = false; return on; }

/** Is the home or title screen showing? */
const onHomeOrTitle = () => (game?.scene.getScenes(true) ?? []).some((s) => ["HomeScene", "TitleScene"].includes(s.scene.key));

/** Call once at start-up: the badge and the typed dev codes. */
export function installDevMode(phaserGame) {
  game = phaserGame;
  if (typeof window === "undefined" || APP_STORE) return; // (no dev mode in the App Store build)
  let typed = "";
  window.addEventListener("keydown", (e) => {
    if (!isDevMode() || e.target?.closest?.("input, textarea") || e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-6);
    if (typed === "secret") { typed = ""; devCode("secret"); }
    if (typed.endsWith("rip") && onHomeOrTitle()) { typed = ""; flash(devCode("rip")); }
  });
}

/** The game being played right now ("seedrush"…), or null. */
function playing() {
  for (const s of game?.scene.getScenes(true) ?? []) if (SCENE_GAMES[s.scene.key]) return SCENE_GAMES[s.scene.key];
  return null;
}

/** A dev code. Returns a message to show. */
export function devCode(text) {
  const code = String(text ?? "").trim().toLowerCase();
  if (code === "rip") {
    if (!onHomeOrTitle()) return "Type it on the home or title screen.";
    graveNext = true;
    return "🪦 The gravestone will be outside your next House Tour.";
  }
  if (code === "secret") {
    const g = playing();
    // a bird's game → its hardest-level duo if it has one, else its "Heather and <bird>"
    const trigger = secretById(`secret:hard-${g}`) ? `secret:hard-${g}` : STREAK_BIRDS[g] ? `secret:streak-${g}` : null;
    if (!trigger) return "Play a bird's own game first (not Birddoku, Preening or Cage Round Up), then type it.";
    const item = unlockFromPool(trigger, { cheat: true });
    if (item) return `🛠 ${item.name} unlocked (until you reload)`;
    return pickSecret(trigger, [], secretHasArt) ? "You already have all of this bird's secrets." : "This bird has no secrets yet.";
  }
  if (code === "bean" || code === "espresso bean") {
    coffeeNext = true;
    return "☕ Espresso will hide behind the coffee machine in the next House Tour round.";
  }
  return null; // (not a dev code)
}

/** A quick note above the dev badge. */
function flash(text) {
  const n = document.createElement("div");
  n.textContent = text;
  Object.assign(n.style, { position: "fixed", right: "6px", bottom: "calc(max(6px, env(safe-area-inset-bottom)) + 26px)", zIndex: "9999",
    font: "bold 12px system-ui, sans-serif", color: "#fff", background: "rgba(0,0,0,0.75)", padding: "5px 8px", borderRadius: "8px", maxWidth: "70vw" });
  document.body.append(n);
  setTimeout(() => n.remove(), 2600);
}

/** The little badge that shows dev mode is on; tap it for the 🔑 Codes box. */
export function showBadge() {
  if (document.getElementById("dev-badge")) return;
  const b = document.createElement("div");
  b.id = "dev-badge";
  b.textContent = "🛠 Dev mode";
  Object.assign(b.style, {
    position: "fixed", right: "6px", bottom: "max(6px, env(safe-area-inset-bottom))", zIndex: "9999",
    font: "bold 11px system-ui, sans-serif", color: "#fff", background: "rgba(196,18,26,0.78)",
    padding: "3px 7px", borderRadius: "8px", cursor: "pointer", userSelect: "none",
  });
  b.addEventListener("click", () => openCodesBox());
  document.body.append(b);
}

const button = (label, primary) => {
  const b = document.createElement("button");
  b.textContent = label;
  Object.assign(b.style, {
    flex: "1", fontSize: "15px", fontWeight: "bold", padding: "11px 0", borderRadius: "12px", border: "2px solid #000",
    background: primary ? "#f2d16b" : "#3a3226", color: primary ? "#1d1a14" : "#f3ead8",
  });
  return b;
};
const row = (...items) => {
  const r = document.createElement("div");
  Object.assign(r.style, { display: "flex", gap: "10px", marginTop: "10px" });
  r.append(...items);
  return r;
};

/** The dev password (website only): turns dev mode on and adds DEV_GRANT ★. Returns true if it was the password. */
export function tryDevPassword(text) {
  if (APP_STORE || isDevMode() || !isDevPassword(text)) return false;
  startDevMode();
  showBadge();
  const w = getWallet();
  saveWallet({ ...w, points: w.points + DEV_GRANT });
  return true;
}

/** The dev command rows for the 🔑 Codes box (dev mode only). say(text) shows a message; onChange() runs after ★ or birds change; close() shuts the box. */
export function devCommandRows(say, onChange, close) {
  const add = button(`+${DEV_GRANT.toLocaleString()} ★`, true);
  const reset = button("Reset ★ to 0", false);
  const all = button("🔓 Unlock all birds", false);
  all.addEventListener("click", () => {
    const n = fullCollection().filter((i) => cheatBird(i.id)).length;
    say(n ? `🛠 Unlocked ${n} birds (until you reload)` : "You already have every bird.");
    onChange?.();
  });
  add.addEventListener("click", () => {
    const w = getWallet();
    saveWallet({ ...w, points: w.points + DEV_GRANT }); // a gift, so not counted as "earned"
    say(`+${DEV_GRANT.toLocaleString()} ★ added! (${(w.points + DEV_GRANT).toLocaleString()} ★)`);
    onChange?.();
  });
  reset.addEventListener("click", () => {
    saveWallet({ ...getWallet(), points: 0 });
    say("Stars reset to 0 ★.");
    onChange?.();
  });
  // testing the free game: take the supporter perks away (maps, colours, ★ boost, supporter birds)
  const unsupport = button("💔 Remove supporter perks", false);
  unsupport.addEventListener("click", () => {
    if (!isSupporter()) return say("You're not a supporter right now.");
    const n = clearSupport(getWallet(), saveWallet, fullCollection().filter((i) => i.supporterOnly).map((i) => i.id));
    say(`Supporter perks removed${n ? ` (and ${n} supporter bird${n === 1 ? "" : "s"})` : ""}.`);
    onChange?.();
  });
  const off = button("Turn off dev mode", false);
  off.addEventListener("click", () => {
    stopDevMode();
    document.getElementById("dev-badge")?.remove();
    onChange?.();
    close?.();
  });
  return [row(add, reset), row(all), row(unsupport), row(off)];
}
