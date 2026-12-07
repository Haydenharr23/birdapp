// Settings → Dev mode: a password box (a real HTML input, so the phone
// keyboard comes up). The right password adds DEV_GRANT ★ and turns on dev
// mode until the app is reloaded. Then the box shows the dev commands:
//   • +100,000 ★
//   • Reset ★ to 0
//   • Unlock all birds
// and in the Aviary: double-tap a bird to unlock it (secrets too), or
// double-tap a tier tab or tier bar to unlock that whole tier. Cheated birds
// vanish on reload; birds you really earned stay.
//
// While dev mode is on, a small "🛠 Dev mode" badge sits in the corner. Tap it
// for a code box (or type on a keyboard): "secret" during a pet bird's game
// unlocks one of that bird's secrets (cheated, like the rest); "rip" on the
// home or title screen puts Feather's gravestone outside the next House Tour.
// "twin" typed in the password box opens the Twin easter egg (phones have no keyboard to type it on).
//
// This is a testing convenience, not security: the check lives in the app.

import { DEV_GRANT, isDevPassword } from "../logic/Wallet.js";
import { STREAK_BIRDS, pickSecret, secretById } from "../logic/Collection.js";
import { cheatBird, getWallet, isDevMode, saveWallet, startDevMode } from "./Points.js";
import { fullCollection, secretHasArt } from "./PetArt.js";
import { SCENE_GAMES, unlockFromPool } from "./Secrets.js";
import { showTwinEgg } from "./TwinEgg.js";
import { APP_STORE } from "../Release.js";

let game = null; // the Phaser game (to see which game is being played)
let graveNext = false; // "RIP": the next House Tour shows Feather's gravestone

/** House Tour asks once per game: should the gravestone show up this time? */
export function takeGraveNext() { const on = graveNext; graveNext = false; return on; }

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
  if (code === "twin") { showTwinEgg(); return "👯"; }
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
  return "Unknown code.";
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

/** The little badge that shows dev mode is on; tap it for the code box. */
function showBadge() {
  if (document.getElementById("dev-badge")) return;
  const b = document.createElement("div");
  b.id = "dev-badge";
  b.textContent = "🛠 Dev mode";
  Object.assign(b.style, {
    position: "fixed", right: "6px", bottom: "max(6px, env(safe-area-inset-bottom))", zIndex: "9999",
    font: "bold 11px system-ui, sans-serif", color: "#fff", background: "rgba(196,18,26,0.78)",
    padding: "3px 7px", borderRadius: "8px", cursor: "pointer", userSelect: "none",
  });
  b.addEventListener("click", openCodeBox);
  document.body.append(b);
}

function openCodeBox() {
  if (document.getElementById("dev-code")) return;
  const wrap = document.createElement("div");
  wrap.id = "dev-code";
  Object.assign(wrap.style, { position: "fixed", inset: "0", zIndex: "10000", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.45)", fontFamily: "system-ui, sans-serif" });
  const box = document.createElement("div");
  Object.assign(box.style, { background: "#fbf8f2", border: "3px solid #000", borderRadius: "18px", padding: "18px", width: "280px", textAlign: "center", color: "#3d3529" });
  box.innerHTML = `<div style="font-size:18px;font-weight:bold;margin-bottom:10px">🛠 Dev code</div>`;
  const input = document.createElement("input");
  Object.assign(input, { type: "text", placeholder: "Code", autocomplete: "off", autocapitalize: "off", spellcheck: false });
  input.setAttribute("autocorrect", "off");
  Object.assign(input.style, { width: "100%", boxSizing: "border-box", fontSize: "18px", padding: "10px", borderRadius: "10px", border: "2px solid #3d3529", userSelect: "text", webkitUserSelect: "text" });
  const msg = document.createElement("div");
  Object.assign(msg.style, { fontSize: "13px", minHeight: "18px", margin: "8px 0 0", fontWeight: "bold", color: "#3f8a3a" });
  const close = () => wrap.remove();
  const ok = button("Go", true);
  const cancel = button("Close", false);
  const go = () => { const m = devCode(input.value); if (m === "👯") return close(); msg.textContent = m; input.select(); };
  ok.addEventListener("click", go);
  cancel.addEventListener("click", close);
  input.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") go(); if (e.key === "Escape") close(); });
  wrap.addEventListener("pointerdown", (e) => { if (e.target === wrap) close(); });
  box.append(input, msg, row(cancel, ok));
  wrap.append(box);
  document.body.append(wrap);
  setTimeout(() => input.focus(), 50);
}

const button = (label, primary) => {
  const b = document.createElement("button");
  b.textContent = label;
  Object.assign(b.style, {
    flex: "1", fontSize: "17px", fontWeight: "bold", padding: "13px 0", borderRadius: "12px", border: "2px solid #000",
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

/** Open the dev box (password first, unless dev mode is already on). onChange() runs after ★ change. */
export function openDevMode(onChange) {
  if (APP_STORE || document.getElementById("dev-mode")) return;
  const wrap = document.createElement("div");
  wrap.id = "dev-mode";
  Object.assign(wrap.style, {
    position: "fixed", inset: "0", zIndex: "10000", display: "flex", alignItems: "center", justifyContent: "center",
    background: "rgba(0,0,0,0.55)", fontFamily: "system-ui, sans-serif",
  });
  const box = document.createElement("div");
  Object.assign(box.style, {
    background: "#fbf8f2", border: "3px solid #000", borderRadius: "18px", padding: "22px 20px 18px",
    width: "300px", textAlign: "center", color: "#3d3529",
  });
  wrap.append(box);
  document.body.append(wrap);
  const close = () => wrap.remove();
  wrap.addEventListener("pointerdown", (e) => { if (e.target === wrap) close(); });

  const msg = document.createElement("div");
  Object.assign(msg.style, { fontSize: "14px", minHeight: "20px", margin: "10px 0 0", fontWeight: "bold", color: "#3f8a3a" });

  // ---------- the commands ----------
  const showCommands = () => {
    box.innerHTML = `
      <div style="font-size:22px;font-weight:bold;margin-bottom:6px">🛠 Dev mode</div>
      <div style="font-size:13px;line-height:1.4">In the Aviary, double-tap a bird to unlock it, or a tier tab or bar to unlock that whole tier.
      Tap the 🛠 badge during a pet bird's game and enter <b>secret</b> for one of its secrets,
      or on the home/title screen enter <b>RIP</b> for the gravestone in the next House Tour.
      In Settings → 🔑 Codes, a bird's name starts its secret mini-game.<br>
      <span style="opacity:.7">Unlocked birds go away when the app reloads. Birds you earned stay.</span></div>`;
    const add = button(`+${DEV_GRANT.toLocaleString()} ★`, true);
    const reset = button("Reset ★ to 0", false);
    const all = button("🔓 Unlock all birds", false);
    const done = button("Done", false);
    all.addEventListener("click", () => {
      const n = fullCollection().filter((i) => cheatBird(i.id)).length;
      msg.textContent = n ? `🛠 Unlocked ${n} birds (until you reload)` : "You already have every bird.";
      onChange?.();
    });
    add.addEventListener("click", () => {
      const w = getWallet();
      saveWallet({ ...w, points: w.points + DEV_GRANT }); // a gift, so not counted as "earned"
      msg.textContent = `+${DEV_GRANT.toLocaleString()} ★ added! (${(w.points + DEV_GRANT).toLocaleString()} ★)`;
      onChange?.();
    });
    reset.addEventListener("click", () => {
      saveWallet({ ...getWallet(), points: 0 });
      msg.textContent = "Stars reset to 0 ★.";
      onChange?.();
    });
    done.addEventListener("click", close);
    box.append(row(add, reset), row(all), row(done), msg);
  };
  if (isDevMode()) return showCommands();

  // ---------- the password ----------
  box.innerHTML = `
    <div style="font-size:22px;font-weight:bold;margin-bottom:6px">🛠 Dev mode</div>
    <div style="font-size:14px;margin-bottom:14px">Enter the password.</div>`;
  const input = document.createElement("input");
  Object.assign(input, { type: "password", placeholder: "Password", autocomplete: "off", autocapitalize: "off", spellcheck: false });
  input.setAttribute("autocorrect", "off");
  Object.assign(input.style, {
    width: "100%", boxSizing: "border-box", fontSize: "18px", padding: "12px", borderRadius: "10px",
    border: "2px solid #3d3529",
    // the page turns text selection off for the game; inputs need it back to type on iOS
    userSelect: "text", webkitUserSelect: "text",
  });
  const cancel = button("Cancel", false);
  const ok = button("Unlock", true);
  box.append(input, msg, row(cancel, ok));
  setTimeout(() => input.focus(), 50);
  const submit = () => {
    if (input.value.trim().toLowerCase() === "twin") { close(); return showTwinEgg(); } // (the Twin easter egg, for phones)
    if (!isDevPassword(input.value)) {
      msg.style.color = "#c4121a";
      msg.textContent = "Wrong password.";
      input.select();
      return;
    }
    input.blur();
    startDevMode();
    showBadge();
    const w = getWallet();
    saveWallet({ ...w, points: w.points + DEV_GRANT });
    onChange?.();
    showCommands();
    msg.style.color = "#3f8a3a";
    msg.textContent = `+${DEV_GRANT.toLocaleString()} ★ added!`;
  };
  ok.addEventListener("click", submit);
  cancel.addEventListener("click", close);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); if (e.key === "Escape") close(); });
}
