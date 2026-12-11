// ☁️ Cloud sync: every device signed in to the same Friends account (with cloud
// save on) shares one game. A new bird, egg, star or best on one device shows
// up on the others.
//
//   - A change is sent up a few seconds after it happens (and right away when
//     the app goes to the background).
//   - Each device also asks for the other devices' changes when it starts, when
//     it comes back to the front, and every 45 seconds while it's open.
//   - If two devices both changed things, the two copies are merged
//     (logic/CloudMerge.js) so nothing either one earned is lost. The server only
//     takes a save built on its latest copy (worker/src/friends.js `base`), so
//     two phones can't overwrite each other.
//
// The copy both sides last agreed on (the merge's base) is kept in its own
// storage slot, outside the save. Some settings stay on each device: the login
// itself, payments in progress, the ad counter (and, in the iPhone app, Apple
// purchases).

import { APP_STORE } from "../Release.js";
import { getSettings, onSettingsSaved, rawSave, setSetting, writeRawSave } from "./Settings.js";
import { importSave } from "./SaveBackup.js";
import { merge3, same } from "../logic/CloudMerge.js";
import { account, friendsApi } from "./Friends.js";

/** Settings that belong to this device and never sync. */
export const LOCAL_KEYS = ["account", "pendingPayments", "pendingPack", "ads", ...(APP_STORE ? ["support"] : [])];
const BASE_KEY = "birdgames-cloud-base";
const PUSH_DELAY = 5000;
const PULL_EVERY = 45000;

// ---------- the copy both sides last agreed on ----------
let base = null; // { at, save }
function loadBase() {
  if (base) return base;
  try { base = JSON.parse(localStorage.getItem(BASE_KEY) || "null"); } catch { base = null; }
  if (!base || typeof base !== "object" || base.code !== account()?.code) base = { at: 0, save: null, code: account()?.code ?? null };
  return base;
}
function saveBase(at, save) {
  base = { at, save, code: account()?.code ?? null };
  try { localStorage.setItem(BASE_KEY, JSON.stringify(base)); } catch { /* memory still has it */ }
}

/** The part of a save that syncs (everything but LOCAL_KEYS). */
export function syncable(save) {
  const out = { ...(save || {}) };
  for (const k of LOCAL_KEYS) delete out[k];
  return out;
}
const current = () => { try { return syncable(JSON.parse(rawSave() || "{}")); } catch { return {}; } };

const enabled = () => { const a = account(); return !!(a?.key && a.cloud); };

// ---------- applying the other devices' changes ----------
let applying = false;
let game = null;
const REFRESH = ["HomeScene", "AviaryScene"]; // (not the title screen: nothing there shows your save, and redrawing it looked like the game restarting)
function apply(merged) {
  let here = {};
  try { here = JSON.parse(rawSave() || "{}"); } catch { /* keep going */ }
  const full = { ...merged };
  for (const k of LOCAL_KEYS) { if (here[k] !== undefined) full[k] = here[k]; else delete full[k]; }
  applying = true;
  try { writeRawSave(JSON.stringify(full)); } finally { applying = false; }
  // screens that show your birds and stars: draw them again
  for (const scene of game?.scene?.getScenes(true) ?? []) {
    if (REFRESH.includes(scene.scene.key) && !scene.dialog) scene.scene.restart(scene.sys.settings.data);
  }
  toast("☁️ Synced with your other device");
}

function toast(text) {
  if (typeof document === "undefined") return;
  const t = document.createElement("div");
  t.textContent = text;
  Object.assign(t.style, { position: "fixed", left: "50%", top: "calc(env(safe-area-inset-top, 0px) + 10px)", transform: "translateX(-50%)", zIndex: "9500", background: "#3a3226", color: "#f3ead8", padding: "8px 14px", borderRadius: "12px", font: "bold 14px system-ui, sans-serif", pointerEvents: "none", opacity: "0.95" });
  document.body.append(t);
  setTimeout(() => t.remove(), 2600);
}

// ---------- sending and fetching ----------
let busy = null;
let dirtyTimer = null;

/** Bring in the cloud's copy (if newer) and send this device's changes. Safe to call any time. */
export function syncNow() {
  if (!enabled()) return Promise.resolve(false);
  if (busy) return busy;
  busy = (async () => {
    try {
      const b = loadBase();
      let remote = await friendsApi("pull", { since: b.at || 0 });
      for (let tries = 0; tries < 4; tries++) {
        if (remote.save != null) {
          // another device saved since we last agreed: merge it into this one
          let theirs = {};
          try { theirs = syncable(JSON.parse(remote.save)); } catch { /* a damaged copy: ours wins */ }
          const mine = current();
          const merged = merge3(b.save ?? undefined, mine, theirs);
          if (!same(merged, mine)) apply(merged);
          saveBase(remote.savedAt, theirs);
        } else if (remote.savedAt && !b.at) {
          saveBase(remote.savedAt, null);
        }
        const mine = current();
        if (loadBase().at && same(mine, loadBase().save)) return true; // (nothing new to send)
        const sent = await friendsApi("save", { save: JSON.stringify(mine), ...(loadBase().at ? { base: loadBase().at } : {}) });
        if (!sent.conflict) { saveBase(sent.savedAt, mine); setSetting("account", { ...(account() || {}), savedAt: sent.savedAt }); return true; }
        remote = sent; // (someone saved in between: merge that, then try again)
      }
      return false;
    } catch {
      return false; // (offline, or the account is gone: try again later)
    } finally {
      busy = null;
    }
  })();
  return busy;
}

/** Turn on cloud save (pin: the 4-digit PIN), or save again now. */
export async function cloudSave(pin = undefined) {
  if (pin !== undefined) {
    if (enabled()) await syncNow(); // (a new PIN: first take in anything newer from another device)
    const mine = current();
    const sent = await friendsApi("save", { save: JSON.stringify(mine), pin: String(pin).trim() });
    saveBase(sent.savedAt, mine);
    setSetting("account", { ...(account() || {}), cloud: true, savedAt: sent.savedAt });
    return sent.savedAt;
  }
  await syncNow();
  return account()?.savedAt ?? null;
}

/** Load a cloud save with a friend code + PIN, in place of this device's game (the game restarts and stays synced). */
export async function loadCloudSave(code, pin) {
  const data = await friendsApi("load", { code, pin: String(pin).trim() }, null);
  let save;
  try { save = JSON.parse(data.save); } catch { throw new Error("That cloud save is damaged."); }
  const me = data.me;
  const savedAt = me.cloud?.savedAt ?? Date.now();
  save.account = { key: data.key, code: me.code, name: me.name, avatar: me.avatar, color: me.color ?? null, vip: !!me.vip, cloud: true, savedAt };
  base = null;
  try { localStorage.setItem(BASE_KEY, JSON.stringify({ at: savedAt, save: syncable(save), code: me.code })); } catch { /* it'll merge next time */ }
  importSave(save); // (reloads the game)
}

/** Call once at start-up, after the game exists. */
export function installCloudSync(phaserGame) {
  game = phaserGame;
  if (typeof window === "undefined") return;
  onSettingsSaved(() => {
    if (applying || !enabled()) return;
    clearTimeout(dirtyTimer);
    dirtyTimer = setTimeout(syncNow, PUSH_DELAY);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { clearTimeout(dirtyTimer); syncNow(); } else syncNow();
  });
  setInterval(() => { if (!document.hidden) syncNow(); }, PULL_EVERY);
  setTimeout(syncNow, 1500);
}
