// Settings → 🔑 Codes: the one box for every code (a real HTML input, so the
// phone keyboard comes up).
//
//   twin      → BirdMantha's pop-up, then her storm (ui/SecretGames.js)
//   lorikeet  → Lori the Lorikeet's pop-up, then the cat House Tour
//   ginger    → Birdrielle's pop-up, then her Cage Round Up
//   rock      → HH24's pop-up, then the mall game
//   HIATUS    → the BIRDSSEED pack (website only: BIRDSSEED/Owned.js)
//   EGG       → one of every egg into the Incubator: Speckled, Golden, Rainbow,
//               each pet bird's, and each pack's egg once that pack is owned (website only)
//   QUEEN     → the Once Upon a Seed... pack (website only: ONCEUPONASEED/PackData.js CASTLE_CODE)
//   SUPER BIRDSSEED → gives back all six Super BIRDSSEED skins (the DEBUT skins), for pack owners whose
//               save lost them (website only)
//   brooke    → Birdie Brooke's pop-up, then the microphone hoops (BIRDSSEED pack owners only)
//   the supporter code (website only) → every supporter perk (ui/Supporter.js)
//   the dev password (website only) → dev mode (ui/DevMode.js); the box then
//     also shows the dev buttons (+★, reset ★, unlock all birds)
// In dev mode: WILD → 5 BIRDSSEED Eggs (pack or not, for testing). Also "secret", "rip" and "bean" (ui/DevMode.js devCode), and a bird's name
// sets off that bird's secret mini-game as if its hidden task had just been
// done (e.g. "herbie" → Big Mama), for testing. The BIRDSSEED pack's work in dev
// mode even without the pack: "debut" / "birdphia" → BIRDSSEED, DEBUT!, "brooke" /
// "hoops" → Birdie Brooke's Hoops, "birdly" → Everything Birdly, "birdriella" /
// "station" → Hiatus Station, and "birdano" / "birdsseed" → Grand Birdano.
// On a computer keyboard, typing "twin", "lorikeet" or "ginger" anywhere works too.

import { MINIGAME_TITLES, SECRET_GAMES, secretGameFor, startSecretGame } from "./SecretGames.js";
import { getWallet, isDevMode, saveWallet } from "./Points.js";
import { BIRD_EGGS, EGGS } from "../logic/Collection.js";
import { giveEggs } from "../logic/Wallet.js";
import { BIRDSSEED_EGG, DEBUT_IDS } from "../../../BIRDSSEED/PackData.js";
import { unlockSecret } from "./Secrets.js";
import { devCode, devCommandRows, tryDevPassword } from "./DevMode.js";
import { isSupportCode, redeemSupportCode } from "./Supporter.js";
import { APP_STORE } from "../Release.js";
import { isPackCode, ownsPack, unlockPack } from "../../../BIRDSSEED/Owned.js";
import { CASTLE, CASTLE_CODE } from "../../../ONCEUPONASEED/PackData.js";
import { devCastle, resetCastleProgress } from "../../../ONCEUPONASEED/Castle.js";
import { MULTIVERSAL_EGG, TIMELINES, TIMELINES_CODE } from "../../../TIMELINES/PackData.js";
import { devRift, resetTimelines } from "../../../TIMELINES/Rift.js";

const DEV_BIRDANO = ["grand birdano", "grandbirdano", "birdano", "birdsseed"];
let game = null; // the Phaser game (for a scene to switch screens with)
let onChange = null; // the screen to refresh after ★ or birds change (from Settings)
// The easter-egg codes: for everyone, no dev mode needed (each one also answers to its bird's name)
const CODES = {
  twin: "birdmantha", birdmantha: "birdmantha",
  lorikeet: "lorikeet", lori: "lorikeet", "lori the lorikeet": "lorikeet",
  ginger: "birdrielle", birdrielle: "birdrielle",
  rock: "hh24", hh24: "hh24",
};
// The BIRDSSEED pack's codes: they only do something once the pack is owned
const PACK_CODES = { brooke: "brooke", "birdie brooke": "brooke" };

/** Call once at start-up (with the Phaser game). */
export function installCodes(phaserGame) {
  game = phaserGame;
  if (typeof window === "undefined") return;
  let typed = "";
  window.addEventListener("keydown", (e) => {
    if (e.target?.closest?.("input, textarea") || e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-12);
    for (const word of Object.keys(CODES)) if (typed.endsWith(word)) { typed = ""; runCode(word); }
  });
}

/** A running scene to switch screens from. */
const anyScene = () => game?.scene.getScenes(true).find((s) => s.scene.key !== "BootScene") ?? null;

/** Enter a code. Returns a message to show (or "" when it opened something). */
export function runCode(text) {
  const code = String(text ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!code) return "";
  const scene = anyScene();
  // (the phone keyboard can add a full stop, quotes or a capital: ignore everything but letters and spaces)
  const egg = CODES[code] ?? CODES[code.replace(/[^a-z ]/g, "").trim()];
  if (egg) return startSecretGame(egg, scene) ? "" : "Try again in a moment.";
  const packEgg = PACK_CODES[code.replace(/[^a-z ]/g, "").trim()];
  if (packEgg && ownsPack()) return startSecretGame(packEgg, scene) ? "" : "Try again in a moment.";
  // EGG (website only): one of every egg into the Incubator (each pack's egg too, once that pack is yours)
  if (code.replace(/[^a-z]/g, "") === "egg" && !APP_STORE) {
    const eggs = [...EGGS, ...BIRD_EGGS, ...(ownsPack() ? [BIRDSSEED_EGG] : []), ...(ownsPack(TIMELINES) ? [MULTIVERSAL_EGG] : [])];
    saveWallet(eggs.reduce((w, e) => giveEggs(w, e.id), getWallet()));
    onChange?.();
    return `🥚 ${eggs.length} eggs are in the Aviary's Incubator: one of every kind!${ownsPack() ? "" : " (Get the BIRDSSEED pack for its egg too.)"}`;
  }
  // SUPER BIRDSSEED (website only, BIRDSSEED owners): the six Super skins back, if a save lost them
  if (!APP_STORE && ["super birdsseed", "superbirdsseed"].includes(code.replace(/[^a-z ]/g, "").trim())) {
    if (!ownsPack()) return "🎤 That one needs the BIRDSSEED pack.";
    const back = DEBUT_IDS.filter((id) => unlockSecret(id, { banner: false }));
    onChange?.();
    return back.length ? `🎤 ${back.length} Super BIRDSSEED skin${back.length === 1 ? " is" : "s are"} back in your Aviary!` : "🎤 You already have every Super BIRDSSEED skin.";
  }
  if (isPackCode(code)) {
    if (ownsPack()) return "🎤 You already have the BIRDSSEED pack!";
    unlockPack("code"); onChange?.();
    return "🎤 The BIRDSSEED pack is unlocked! Reloading the game…";
  }
  // QUEEN (website only): the Once Upon a Seed... pack
  if (!APP_STORE && code.replace(/[^a-z]/g, "") === CASTLE_CODE) {
    if (ownsPack(CASTLE)) return "🏰 You already have the Once Upon a Seed... pack!";
    unlockPack("code", CASTLE); onChange?.();
    return "🏰 The Once Upon a Seed... pack is unlocked! Reloading the game…";
  }
  // RIFT (website only): the A Tear Through Timelines pack
  if (!APP_STORE && code.replace(/[^a-z0-9]/g, "") === TIMELINES_CODE) {
    if (ownsPack(TIMELINES)) return "🌀 You already have the A Tear Through Timelines pack!";
    unlockPack("code", TIMELINES); onChange?.();
    return "🌀 The A Tear Through Timelines pack is unlocked! Reloading the game…";
  }
  // RESET TIMELINES (anyone with the pack, website): start A Tear Through Timelines' story over. Your Heathers stay
  // (dev mode's version below also takes them away, for testing).
  if (!APP_STORE && !isDevMode() && ownsPack(TIMELINES) && ["reset timelines", "timelines reset", "reset rift"].includes(code.replace(/[^a-z ]/g, "").trim())) {
    resetTimelines({ keepSkins: true }); onChange?.();
    return "🌀 A Tear Through Timelines starts over: back to the prologue. (You keep your Timelines Heathers.)";
  }
  if (isSupportCode(code)) { redeemSupportCode(); onChange?.(); return "💛 Every supporter perk is unlocked. Thank you!"; }
  if (tryDevPassword(code)) { onChange?.(); return "🛠 Dev mode is on."; }
  if (isDevMode() && !APP_STORE) {
    if (code.replace(/[^a-z]/g, "") === "wild") { // 5 BIRDSSEED Eggs, for testing the pack
      saveWallet(giveEggs(getWallet(), BIRDSSEED_EGG.id, 5));
      onChange?.();
      return `🥚 5 BIRDSSEED Eggs are in the Aviary's Incubator!${ownsPack() ? "" : " (They hatch once you have the BIRDSSEED pack.)"}`;
    }
    if (["reset castle", "castle reset", "reset pack"].includes(code.replace(/[^a-z ]/g, "").trim())) { // CastleCrawl from scratch (testing)
      resetCastleProgress(); onChange?.();
      return "🏰 CastleCrawl is reset: back to the storybook, with no pack skins or secrets. (The pack stays unlocked.)";
    }
    if (["reset timelines", "timelines reset", "reset rift"].includes(code.replace(/[^a-z ]/g, "").trim())) { // The End of All Things from scratch (testing)
      resetTimelines(); onChange?.();
      return "🌀 The End of All Things is reset: back to the prologue, with no Timelines Heathers. (The pack stays unlocked.)";
    }
    if (devRift(scene, code)) return ""; // ("rift 3-2": timeline 3's game 2; "rift finale 1": the first boss)
    if (["timelines", "end of all things", "rift hall"].includes(code.replace(/[^a-z ]/g, "").trim())) { if (!scene?.scene) return "Try again in a moment."; scene.scene.start("RiftHallScene"); return ""; }
    if (code.replace(/[^a-z ]/g, "").trim() === "prologue") { if (!scene?.scene) return "Try again in a moment."; scene.scene.start("RiftTaleScene", { tale: "prologue", run: null }); return ""; }
    const dev = devCode(code);
    if (dev != null) return dev; // ("" = it opened something)
    const name = secretGameFor(code);
    if (name) return startSecretGame(name, scene, { dev: true }) ? "" : "Try again in a moment.";
    // the BIRDSSEED pack's Grand Birdano itself (its mini-games answer to the words above, owned or not)
    // Once Upon a Seed...'s CastleCrawl (owned or not)
    if (devCastle(scene, code)) return ""; // (a CastleCrawl room or hall, straight away: forge, pantry, song, dragon, witch fight, hall 1-5…)
    if (["castlecrawl", "castle crawl", "castle"].includes(code.replace(/[^a-z ]/g, "").trim())) { if (!scene?.scene) return "Try again in a moment."; scene.scene.start("CastleScene"); return ""; }
    if (DEV_BIRDANO.includes(code.replace(/[^a-z ]/g, "").trim())) { if (!scene?.scene) return "Try again in a moment."; scene.scene.start("GrandBirdanoScene", { dev: true, back: scene.scene.key }); return ""; }
  }
  return "Nothing happened… 🤔";
}

/**
 * Dev mode's list of codes, in groups; each one a chip that runs it.
 * [word, label] — label is what it does (left out when the word says it).
 */
function devCodeGroups() {
  const mini = (filter) => Object.entries(SECRET_GAMES).filter(([, g]) => filter(g)).map(([name, g]) => [g.words[0], MINIGAME_TITLES[name] ?? name]);
  return [
    ["🥚 Eggs & testing", [
      ["egg", "one of every egg"], ["wild", "5 BIRDSSEED Eggs"],
      ["secret", "in a bird's game: its secret"], ["rip", "on home: the gravestone"], ["bean", "Espresso behind the coffee"],
    ]],
    ["✨ Secret mini-games", mini((g) => !g.pack)],
    ["🎤 BIRDSSEED", [["birdano", "Grand Birdano"], ...mini((g) => g.pack === "birdsseed")]],
    ["🏰 CastleCrawl", [
      ["castle", "level picker"], ["reset castle", "start the pack over"], ...mini((g) => g.pack === CASTLE),
      ["forge", "L1 room"], ["pantry", "L2 room"], ["garden", "L3 room"], ["climb", "L4 climb"], ["climb 2", "L4 climb, part 2"], ["song", "L4 song"],
      ["dragon", "L5 Dragonspresso"], ["final battle", "after Dragonspresso"],
      ["hall 1"], ["hall 2"], ["hall 3"], ["hall 4"], ["hall 5"],
    ]],
    ["🌀 Timelines", [
      ["timelines", "the castle hall"], ["prologue", "the opening story"], ["reset timelines", "start the pack over"],
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`rift ${n}-1`, `timeline ${n}, game 1`]),
      ["rift finale 1", "boss 1"], ["rift finale 2", "boss 2"], ["rift finale 3", "boss 3"],
    ]],
    ["🔑 Everyone's codes", [["twin", "Birdmantha"], ["lorikeet", "Lori's cats"], ["ginger", "Birdrielle"], ["rock", "HH24"], ["brooke", "Birdie Brooke (BIRDSSEED)"], ["hiatus", "BIRDSSEED pack"], ["queen", "castle pack"], ["rift", "timelines pack"]]],
  ];
}
function devCodeList(run) {
  const list = document.createElement("div");
  Object.assign(list.style, { textAlign: "left", marginTop: "12px", borderTop: "2px solid #e4dccb", paddingTop: "8px" });
  for (const [title, codes] of devCodeGroups()) {
    const h = document.createElement("div");
    h.textContent = title;
    Object.assign(h.style, { fontSize: "13px", fontWeight: "bold", margin: "8px 0 5px", color: "#3d3529" });
    const grid = document.createElement("div");
    Object.assign(grid.style, { display: "flex", flexWrap: "wrap", gap: "5px" });
    for (const [word, label] of codes) {
      const chip = document.createElement("button");
      chip.innerHTML = `<b>${word}</b>${label ? `<span style="display:block;font-size:10px;font-weight:normal;color:#6a5f50">${label}</span>` : ""}`;
      Object.assign(chip.style, { fontSize: "12px", padding: "5px 8px", borderRadius: "9px", border: "1.5px solid #3d3529", background: "#f6ecd2", color: "#1d1a14", textAlign: "left", lineHeight: "1.2" });
      chip.addEventListener("click", () => run(word));
      grid.append(chip);
    }
    list.append(h, grid);
  }
  const tip = document.createElement("div");
  tip.textContent = "🐦 In the Aviary, double-tap a bird (or a tier) to unlock it until you reload. Then long-press it to keep it for good.";
  Object.assign(tip.style, { fontSize: "11px", color: "#6a5f50", marginTop: "10px" });
  list.append(tip);
  return list;
}

/** The 🔑 Codes box. refresh() (optional) runs after ★ or birds change. */
export function openCodesBox(message = "", refresh = undefined) {
  if (refresh !== undefined) onChange = refresh;
  if (document.getElementById("codes-box")) return;
  const dev = isDevMode() && !APP_STORE;
  const wrap = document.createElement("div");
  wrap.id = "codes-box";
  Object.assign(wrap.style, { position: "fixed", inset: "0", zIndex: "10000", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.55)", fontFamily: "system-ui, sans-serif" });
  const box = document.createElement("div");
  Object.assign(box.style, { background: "#fbf8f2", border: "3px solid #000", borderRadius: "18px", padding: "20px 18px 16px", width: "300px", textAlign: "center", color: "#3d3529" });
  box.innerHTML = `<div style="font-size:22px;font-weight:bold;margin-bottom:4px">🔑 Codes</div>
    <div style="font-size:14px;margin-bottom:12px">Know a secret word? Type it here.</div>`
    + (dev ? `<div style="font-size:12px;margin:-6px 0 8px;color:#8a3ab8;font-weight:bold">🛠 Dev mode · tap a code to use it</div>` : "");
  if (dev) Object.assign(box.style, { maxHeight: "92vh", overflowY: "auto", width: "320px" });
  const input = document.createElement("input");
  Object.assign(input, { type: "text", placeholder: "Secret word", autocomplete: "off", autocapitalize: "off", spellcheck: false });
  input.setAttribute("autocorrect", "off");
  Object.assign(input.style, { width: "100%", boxSizing: "border-box", fontSize: "18px", padding: "11px", borderRadius: "10px", border: "2px solid #3d3529", userSelect: "text", webkitUserSelect: "text" });
  const msg = document.createElement("div");
  Object.assign(msg.style, { fontSize: "14px", minHeight: "20px", margin: "8px 0 0", fontWeight: "bold", color: "#8a3ab8" });
  msg.textContent = message;
  const close = () => wrap.remove();
  const btn = (label, primary) => {
    const b = document.createElement("button");
    b.textContent = label;
    Object.assign(b.style, { flex: "1", fontSize: "17px", fontWeight: "bold", padding: "13px 0", borderRadius: "12px", border: "2px solid #000", background: primary ? "#f2d16b" : "#3a3226", color: primary ? "#1d1a14" : "#f3ead8" });
    return b;
  };
  const ok = btn("Enter", true);
  const cancel = btn("Close", false);
  const go = () => {
    const word = input.value;
    input.blur();
    close(); // (the pop-up it opens needs the screen)
    const m = runCode(word);
    if (m) openCodesBox(m);
  };
  ok.addEventListener("click", go);
  cancel.addEventListener("click", close);
  input.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") go(); if (e.key === "Escape") close(); });
  wrap.addEventListener("pointerdown", (e) => { if (e.target === wrap) close(); });
  const row = document.createElement("div");
  Object.assign(row.style, { display: "flex", gap: "10px", marginTop: "10px" });
  row.append(cancel, ok);
  box.append(input, msg, row);
  if (dev) {
    box.append(...devCommandRows((t) => { msg.textContent = t; }, () => onChange?.(), close));
    box.append(devCodeList((word) => { input.value = word; go(); }));
  }
  wrap.append(box);
  document.body.append(wrap);
  setTimeout(() => input.focus(), 50);
}
