// 💾 Save backup (Settings): your birds, stars, eggs and settings as a save
// code you can copy or share (to Notes, Messages, Files…) and paste back in
// on this or another device.
//
// In the iPhone app the save is also copied into the app's own iOS storage
// (Capacitor Preferences) after every change. If iOS ever clears the web
// storage, the game puts the copy back when it starts (restoreNativeCopy).
//
// The App Store build never takes support from a pasted save: purchases come
// from Apple (↺ Restore on the Support screen).

import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import { Share } from "@capacitor/share";
import { SAVE_KEY, getSettings, onSettingsSaved, rawSave, writeRawSave } from "./Settings.js";
import { APP_STORE } from "../Release.js";

const PREFIX = "FFSAVE1:";
const native = () => Capacitor.isNativePlatform();

// ---------- the save code ----------
const toBase64 = (text) => btoa(String.fromCharCode(...new TextEncoder().encode(text)));
const fromBase64 = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));

/** This device's save as a save code ("FFSAVE1:…"). */
export function exportSave() {
  return PREFIX + toBase64(rawSave() || "{}");
}

/** Read a save code. Returns the save object, or null if it isn't one. */
export function readSaveCode(code) {
  const text = String(code ?? "").replace(/\s+/g, "");
  if (!text.startsWith(PREFIX)) return null;
  try {
    const save = JSON.parse(fromBase64(text.slice(PREFIX.length)));
    return save && typeof save === "object" && !Array.isArray(save) ? save : null;
  } catch {
    return null;
  }
}

/** Load a save (from readSaveCode) in place of this device's, then restart the game. */
export function importSave(save) {
  const next = { ...save };
  if (APP_STORE) next.support = getSettings().support ?? null; // (purchases stay this device's own)
  writeRawSave(JSON.stringify(next));
  location.reload();
}

// ---------- the iPhone app's own copy ----------
/** Call once at start-up, before the game. Resolves true if it restored a save (then it reloads). */
export async function restoreNativeCopy() {
  if (!native()) return false;
  onSettingsSaved((json) => { Preferences.set({ key: SAVE_KEY, value: json }).catch(() => {}); });
  try {
    const here = rawSave();
    const { value } = await Preferences.get({ key: SAVE_KEY });
    if (!here && value) {
      // iOS cleared the web storage: put the app's copy back. Reload only if the
      // browser's storage really kept it (otherwise it would reload forever);
      // either way the game plays on with the restored save.
      if (writeRawSave(value)) { location.reload(); return true; }
      return false;
    }
    if (here && here !== value) await Preferences.set({ key: SAVE_KEY, value: here });
  } catch { /* the web storage still works on its own */ }
  return false;
}

// ---------- the Settings pop-up ----------
/** Open the Save backup box (HTML, so you can paste into it). */
export function openSaveBackup() {
  if (document.getElementById("save-backup")) return;
  const wrap = document.createElement("div");
  wrap.id = "save-backup";
  Object.assign(wrap.style, { position: "fixed", inset: "0", zIndex: "10000", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.55)", fontFamily: "system-ui, sans-serif" });
  const box = document.createElement("div");
  Object.assign(box.style, { background: "#fbf8f2", border: "3px solid #000", borderRadius: "18px", padding: "18px", width: "300px", textAlign: "center", color: "#3d3529" });
  box.innerHTML = `<div style="font-size:21px;font-weight:bold;margin-bottom:6px">💾 Save backup</div>
    <div style="font-size:13px;line-height:1.4;margin-bottom:12px">Your birds, stars, eggs and settings as a save code. Keep it somewhere safe, like Notes, and paste it back here any time, on this phone or a new one.</div>`;
  const btn = (label, primary) => {
    const b = document.createElement("button");
    b.textContent = label;
    Object.assign(b.style, { flex: "1", fontSize: "15px", fontWeight: "bold", padding: "11px 0", borderRadius: "12px", border: "2px solid #000", background: primary ? "#f2d16b" : "#3a3226", color: primary ? "#1d1a14" : "#f3ead8" });
    return b;
  };
  const row = (...items) => { const r = document.createElement("div"); Object.assign(r.style, { display: "flex", gap: "8px", marginTop: "8px" }); r.append(...items); return r; };
  const msg = document.createElement("div");
  Object.assign(msg.style, { fontSize: "13px", minHeight: "18px", marginTop: "8px", fontWeight: "bold" });

  const copy = btn("📋 Copy code", true);
  const share = btn("📤 Share", true);
  copy.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(exportSave()); msg.textContent = "Copied! Paste it somewhere safe."; }
    catch { area.value = exportSave(); area.select(); msg.textContent = "Copy the code from the box below."; }
  });
  share.addEventListener("click", async () => {
    const text = exportSave();
    try {
      if (native()) await Share.share({ title: "Falling Feathers save", text });
      else if (navigator.share) await navigator.share({ title: "Falling Feathers save", text });
      else { await navigator.clipboard.writeText(text); msg.textContent = "Copied! Paste it somewhere safe."; }
    } catch { /* they closed the share sheet */ }
  });

  const label = document.createElement("div");
  Object.assign(label.style, { fontSize: "14px", fontWeight: "bold", margin: "16px 0 6px", textAlign: "left" });
  label.textContent = "Load a save";
  const area = document.createElement("textarea");
  Object.assign(area, { placeholder: "Paste a save code here", rows: 3, spellcheck: false });
  area.setAttribute("autocorrect", "off");
  area.setAttribute("autocapitalize", "off");
  Object.assign(area.style, { width: "100%", boxSizing: "border-box", fontSize: "13px", fontFamily: "ui-monospace, Menlo, monospace", padding: "8px", borderRadius: "10px", border: "2px solid #3d3529", resize: "none", userSelect: "text", webkitUserSelect: "text" });
  const load = btn("Load save", false);
  const done = btn("Done", true);

  let armed = null; // the save waiting for "tap again to confirm"
  area.addEventListener("input", () => { armed = null; load.textContent = "Load save"; msg.textContent = ""; });
  load.addEventListener("click", () => {
    if (armed) return importSave(armed);
    const save = readSaveCode(area.value);
    if (!save) { msg.style.color = "#c4121a"; msg.textContent = "That isn't a Falling Feathers save code."; return; }
    msg.style.color = "#3d3529";
    msg.textContent = "This replaces everything on this device. Tap again to load it.";
    load.textContent = "Tap again to load";
    armed = save;
  });

  const close = () => wrap.remove();
  done.addEventListener("click", close);
  wrap.addEventListener("pointerdown", (e) => { if (e.target === wrap) close(); });
  area.addEventListener("keydown", (e) => e.stopPropagation());
  box.append(row(copy, share), label, area, msg, row(load, done));
  wrap.append(box);
  document.body.append(wrap);
}
