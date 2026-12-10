// 🎮 Live play with friends: 👀 watch a friend play, ⚔️ race a friend, 🤝 join a friend.
//
// Every signed-in player keeps a WebSocket open to their own live room on the
// server (worker/src/live.js) while the game is open. Friends connect to it:
//   👀 watch: while anyone's watching, the player's screen goes out as a small
//      picture twice a second (any game, any screen). They see a "👀 watching" pill.
//      Settings → 👥 Me can turn watching off ("liveWatch").
//   ⚔️ race: an invite with a game, its settings and a seed. Accepted, both
//      start that game with the same seed (Math.random is seeded while the race
//      game runs, so both get the same board), see each other's screen in the
//      corner, and the first to win gets RACE_BONUS ★.
//   🤝 join: asks a friend to start a race together, in the game they're in
//      (or their Nesting, when they're not in a game).
// Only friends can connect (the server checks). Nothing is sent while no one's watching.

import { GAMES } from "../scenes/HomeScene.js";
import { FRIENDS_API, account } from "./Friends.js";
import { getSettings, setSettingsOverride } from "./Settings.js";
import { getWallet, saveWallet, setWinHook } from "./Points.js";
import { addPoints } from "../logic/Wallet.js";
import { chime } from "./Sfx.js";

/** The games you can race in (they all end in a win: ui/Points.js earnPoints). */
export const RACE_GAMES = ["nest", "birddoku", "preening", "roundup", "seedrush", "bubble", "colorflock", "flocking", "retreat", "housetour", "birditaire"];
export const RACE_BONUS = 25;
const FRAME_MS = 500; // a picture twice a second
const FRAME_W = 180, FRAME_H = 390; // (the game is 390 × 844)
const INVITE_WAIT_MS = 60000;

let game = null;
let own = null; // { ws, people } — your own room
let visit = null; // { ws, code, name, mode, ... } — a friend's room you're in (watching / racing / joining)
let race = null; // the race now on (see startRace)
let frameTimer = null;
let reconnectMs = 2000;
const trueRandom = Math.random;

const gameById = (id) => GAMES.find((g) => g.id === id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const liveUrl = (room, mode) => `${FRIENDS_API.replace(/^http/, "ws")}/live?room=${encodeURIComponent(room)}&mode=${mode}&key=${encodeURIComponent(account()?.key ?? "")}`;
const send = (ws, msg) => { try { if (ws?.readyState === 1) ws.send(JSON.stringify(msg)); } catch { /* closed */ } };
export const watchAllowed = () => getSettings().liveWatch !== false;

/** The game now on screen (a race-able game's id), or null. */
function currentGame() {
  if (!game) return null;
  const active = game.scene.getScenes(true).map((s) => s.scene.key);
  return GAMES.find((g) => g.scene && active.includes(g.scene)) ?? null;
}

// ---------- seeded randomness (both racers get the same board) ----------

/** mulberry32: a small, fast seeded random number generator. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- your own room ----------

/** Open your live room (call once at start-up). It reconnects by itself. */
export function installLive(phaserGame) {
  game = phaserGame;
  if (typeof window === "undefined" || typeof WebSocket === "undefined") return;
  setWinHook(onWin);
  const open = () => {
    if (own || !account()) return;
    let ws;
    try { ws = new WebSocket(liveUrl(account().code, "own")); } catch { return; }
    own = { ws, people: [] };
    ws.onopen = () => { reconnectMs = 2000; };
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } onOwnMessage(m); };
    ws.onclose = () => {
      if (own?.ws === ws) own = null;
      updateStreaming(); updateWatchPill();
      setTimeout(open, reconnectMs);
      reconnectMs = Math.min(30000, reconnectMs * 2);
    };
  };
  setTimeout(open, 2500);
  setInterval(() => { if (!own && account() && !document.hidden) open(); }, 15000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !own) open(); });
}

/** Friends in your room now (not you), with what they're doing. */
const guests = () => (own?.people ?? []).filter((p) => !p.owner);
const watchers = () => guests().filter((p) => p.mode === "watch");

function onOwnMessage(m) {
  if (m.t === "people") {
    const before = new Set((own?.people ?? []).map((p) => p.code));
    own.people = m.people || [];
    // a new watcher: tell them what you're playing (or that watching is off)
    for (const p of watchers()) if (!before.has(p.code)) send(own.ws, watchAllowed() ? { t: "status", to: p.code, game: currentGame()?.title ?? null } : { t: "nowatch", to: p.code });
    if (race?.via === "own" && !own.people.some((p) => p.code === race.friend.code)) raceFriendLeft();
    updateStreaming(); updateWatchPill();
    return;
  }
  if (m.t === "invite") return askInvite(m);
  if (m.t === "join") return askJoin(m);
  if (m.t === "cancel" && pending?.from === m.from) { pending.close(); pending = null; return; }
  if (race?.via === "own" && m.from === race.friend.code) raceMessage(m);
}

// ---------- 👀 sending your screen (only while someone's watching, or in a race) ----------

let shot = null;
function captureFrame(done) {
  if (!game?.canvas) return;
  shot = shot ?? Object.assign(document.createElement("canvas"), { width: FRAME_W, height: FRAME_H });
  // (right after a frame is drawn, so a WebGL canvas still has its picture)
  game.events.once("postrender", () => {
    try {
      shot.getContext("2d").drawImage(game.canvas, 0, 0, FRAME_W, FRAME_H);
      done(shot.toDataURL("image/jpeg", 0.55));
    } catch { /* (a tainted or lost canvas: skip this one) */ }
  });
}

function updateStreaming() {
  const toWatchers = own && watchAllowed() && watchers().length > 0;
  const toRace = race && !race.over;
  const on = toWatchers || toRace;
  if (on && !frameTimer) {
    frameTimer = setInterval(() => {
      if (document.hidden) return;
      captureFrame((img) => {
        const msg = { t: "frame", img };
        if (own && watchAllowed() && watchers().length) send(own.ws, msg); // (everyone in your room: watchers, and a racer visiting you)
        else if (race?.via === "own") send(own?.ws, { ...msg, to: race.friend.code });
        if (race?.via === "visit") send(visit?.ws, msg);
      });
    }, FRAME_MS);
  } else if (!on && frameTimer) { clearInterval(frameTimer); frameTimer = null; }
}

/** The "👀 2 watching" pill, while friends watch you. */
function updateWatchPill() {
  const n = watchAllowed() ? watchers().length : 0;
  let pill = document.getElementById("live-watching");
  if (!n) return pill?.remove();
  if (!pill) {
    pill = document.createElement("div");
    pill.id = "live-watching";
    pill.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(6px + env(safe-area-inset-bottom));z-index:99990;pointer-events:none;"
      + "background:rgba(29,26,20,.82);color:#fff;font:700 13px system-ui,sans-serif;padding:5px 12px;border-radius:999px";
    document.body.append(pill);
  }
  const names = watchers().map((p) => p.name);
  pill.textContent = `👀 ${n === 1 ? `${names[0]} is watching` : `${n} friends watching`}`;
}

// ---------- pop-ups (HTML, so they show over any screen) ----------

let pending = null; // an invite / join request waiting for your answer
function modal({ pic = null, title, text = "", buttons }) {
  const wrap = document.createElement("div");
  wrap.className = "live-modal";
  wrap.style.cssText = "position:fixed;inset:0;z-index:100002;background:rgba(13,11,8,.8);display:flex;align-items:center;justify-content:center;padding:24px;font-family:system-ui,sans-serif";
  wrap.innerHTML = `<div style="background:#fdf3dc;border:3px solid #000;border-radius:20px;max-width:340px;width:100%;padding:22px 18px;text-align:center;color:#1d1a14">
    ${pic ? `<div style="font-size:44px;margin-bottom:6px">${pic}</div>` : ""}
    <div style="font-weight:800;font-size:21px;line-height:1.2">${title}</div>
    ${text ? `<div style="font-size:15px;color:#6a5a44;margin-top:8px;line-height:1.35">${text}</div>` : ""}
    <div data-buttons style="display:flex;gap:10px;justify-content:center;margin-top:18px;flex-wrap:wrap"></div></div>`;
  const row = wrap.querySelector("[data-buttons]");
  const close = () => wrap.remove();
  for (const b of buttons) {
    const el = document.createElement("button");
    el.textContent = b.label;
    el.style.cssText = `font:700 17px system-ui,sans-serif;padding:11px 20px;border-radius:12px;border:2px solid #000;background:${b.primary ? "#f2d16b" : "#3a3226"};color:${b.primary ? "#1d1a14" : "#fff"}`;
    el.addEventListener("click", (e) => { e.stopPropagation(); close(); b.onPress?.(); });
    row.append(el);
  }
  document.body.append(wrap);
  return { close, el: wrap };
}

/** A short note at the top of the screen. */
export function liveToast(text) {
  const t = document.createElement("div");
  t.style.cssText = "position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top));transform:translateX(-50%);z-index:100003;background:#f2d16b;color:#1d1a14;"
    + "font:700 15px system-ui,sans-serif;padding:9px 16px;border-radius:12px;border:2px solid #000;max-width:340px;text-align:center;pointer-events:none";
  t.textContent = text;
  document.body.append(t);
  setTimeout(() => t.remove(), 3200);
}

// ---------- 👀 watching a friend ----------

function leaveVisit() {
  if (!visit) return;
  const v = visit;
  visit = null;
  clearTimeout(v.timer);
  v.overlay?.remove();
  v.waiting?.close();
  try { v.ws.close(); } catch { /* already */ }
}

/** Visit a friend's room: mode "watch" | "race" | "join". */
function openVisit(friend, mode, onMessage, onOpen) {
  leaveVisit();
  let ws;
  try { ws = new WebSocket(liveUrl(friend.code, mode)); } catch { liveToast("Couldn't connect. Try again."); return null; }
  const v = (visit = { ws, code: friend.code, name: friend.name, mode });
  ws.onopen = () => onOpen?.(v);
  ws.onmessage = (e) => {
    let m;
    try { m = JSON.parse(e.data); } catch { return; }
    if (visit !== v) return;
    if (race?.via === "visit" && !race.over) {
      // racing in their room: their screen, their finish, them leaving
      if (m.t === "people") { if (!(m.people || []).some((p) => p.owner)) raceFriendLeft(); } else if (m.from === race.friend.code) raceMessage(m);
      return;
    }
    onMessage(m, v);
  };
  ws.onclose = () => {
    if (visit !== v) return;
    if (race?.via === "visit") raceFriendLeft();
    if (v.mode === "watch") v.setNote?.(`${friend.name} left.`);
    else { leaveVisit(); }
  };
  ws.onerror = () => { if (visit === v && !v.opened) { leaveVisit(); liveToast(`Couldn't reach ${friend.name}'s game.`); } };
  return v;
}

/** 👀 Watch a friend play: their screen, live, until you tap Leave. */
export function watchFriend(friend) {
  if (!account()) return;
  const v = openVisit(friend, "watch", (m) => {
    if (m.t === "people") {
      const here = (m.people || []).some((p) => p.owner);
      if (!here) v.setNote(`${friend.name} isn't in the game right now. You'll see them as soon as they open it.`);
      else if (!v.gotFrame) v.setNote(`Waiting for ${friend.name}'s screen…`);
    } else if (m.t === "frame" && m.from === friend.code && typeof m.img === "string" && m.img.startsWith("data:image/")) {
      v.gotFrame = true; v.img.src = m.img; v.img.style.opacity = "1"; v.setNote("");
    } else if (m.t === "status" && m.from === friend.code) {
      v.title.textContent = `👀 ${friend.name}${m.game ? ` · ${m.game}` : ""}`;
    } else if (m.t === "nowatch") {
      v.setNote(`${friend.name} has watching turned off.`);
    }
  }, (vv) => { vv.opened = true; });
  if (!v) return;
  const overlay = document.createElement("div");
  overlay.style.cssText = "position:fixed;inset:0;z-index:100001;background:#0d0b08;display:flex;flex-direction:column;align-items:center;font-family:system-ui,sans-serif;color:#fff;"
    + "padding:calc(10px + env(safe-area-inset-top)) 10px calc(10px + env(safe-area-inset-bottom))";
  overlay.innerHTML = `<div style="display:flex;width:100%;max-width:420px;align-items:center;gap:10px">
      <div data-title style="flex:1;font-weight:800;font-size:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">👀 ${esc(friend.name)}</div>
      <button data-leave style="font:700 16px system-ui,sans-serif;padding:9px 16px;border-radius:12px;border:2px solid #000;background:#f2d16b;color:#1d1a14">Leave</button></div>
    <div style="position:relative;flex:1;width:100%;display:flex;align-items:center;justify-content:center;margin-top:10px;min-height:0">
      <img data-img style="height:100%;max-width:100%;object-fit:contain;aspect-ratio:390/844;border-radius:14px;opacity:.15;transition:opacity .3s;background:#2a241c" alt="">
      <div data-note style="position:absolute;left:20px;right:20px;text-align:center;font-weight:700;font-size:16px;line-height:1.4">Connecting…</div></div>`;
  document.body.append(overlay);
  v.overlay = overlay;
  v.img = overlay.querySelector("[data-img]");
  v.title = overlay.querySelector("[data-title]");
  const note = overlay.querySelector("[data-note]");
  v.setNote = (t) => { note.textContent = t; };
  overlay.querySelector("[data-leave]").addEventListener("click", (e) => { e.stopPropagation(); leaveVisit(); });
}

// ---------- ⚔️ racing ----------

/** The settings that shape a game (its chips: level, size, draw…), to send with an invite. */
function gameSettings(g) {
  const s = getSettings(), out = {};
  for (const c of [g.chips].flat().filter(Boolean)) if (c.key) out[c.key] = s[c.key];
  return out;
}

/** ⚔️ Invite a friend to race in a game. */
export function raceFriend(friend, gameId) {
  if (!account()) return;
  const g = gameById(gameId);
  if (!g) return;
  const invite = { t: "invite", game: gameId, settings: gameSettings(g), seed: Math.floor(trueRandom() * 2 ** 31) };
  const v = openVisit(friend, "race", (m) => {
    if (m.from !== friend.code) return;
    if (m.t === "accept") { v.waiting?.close(); v.waiting = null; clearTimeout(v.timer); startRace({ via: "visit", friend, game: invite.game, settings: invite.settings, seed: invite.seed }); }
    else if (m.t === "decline") { leaveVisit(); liveToast(`${friend.name} can't race right now.`); }
  }, (vv) => {
    vv.opened = true;
    send(vv.ws, invite);
  });
  if (!v) return;
  v.waiting = modal({ pic: "⚔️", title: `Waiting for ${esc(friend.name)}…`, text: `Racing in ${esc(g.title)}. They need the game open to see your invite.`, buttons: [{ label: "Cancel", onPress: () => { send(v.ws, { t: "cancel" }); leaveVisit(); } }] });
  v.timer = setTimeout(() => { if (visit === v && !race) { leaveVisit(); liveToast(`${friend.name} didn't answer.`); } }, INVITE_WAIT_MS);
}

/** 🤝 Ask a friend to start a race together, in the game they're playing. */
export function joinFriend(friend) {
  if (!account()) return;
  const v = openVisit(friend, "join", (m) => {
    if (m.from !== friend.code) return;
    if (m.t === "accept" && gameById(m.game)) { v.waiting?.close(); v.waiting = null; clearTimeout(v.timer); startRace({ via: "visit", friend, game: m.game, settings: m.settings || {}, seed: m.seed >>> 0 }); }
    else if (m.t === "decline") { leaveVisit(); liveToast(`${friend.name} can't play together right now.`); }
  }, (vv) => { vv.opened = true; send(vv.ws, { t: "join" }); });
  if (!v) return;
  v.waiting = modal({ pic: "🤝", title: `Asking ${esc(friend.name)}…`, text: "If they say yes, you'll both start the same game, on the same board.", buttons: [{ label: "Cancel", onPress: () => { send(v.ws, { t: "cancel" }); leaveVisit(); } }] });
  v.timer = setTimeout(() => { if (visit === v && !race) { leaveVisit(); liveToast(`${friend.name} didn't answer.`); } }, INVITE_WAIT_MS);
}

/** Someone invited you to race (in your room). */
function askInvite(m) {
  const g = gameById(m.game);
  if (!g || !RACE_GAMES.includes(m.game)) return send(own?.ws, { t: "decline", to: m.from });
  if (race && !race.over) return send(own?.ws, { t: "decline", to: m.from });
  pending?.close();
  chime();
  pending = modal({
    pic: "⚔️", title: `${esc(m.fromName)} wants to race!`, text: `First to win ${esc(g.title)} gets ${RACE_BONUS} ★. You'll both get the same board.`,
    buttons: [
      { label: "Not now", onPress: () => { pending = null; send(own?.ws, { t: "decline", to: m.from }); } },
      { label: "⚔️ Race!", primary: true, onPress: () => {
        pending = null;
        send(own?.ws, { t: "accept", to: m.from });
        startRace({ via: "own", friend: { code: m.from, name: m.fromName }, game: m.game, settings: m.settings || {}, seed: m.seed >>> 0 });
      } },
    ],
  });
  pending.from = m.from;
}

/** A friend asked to join you: a race in the game you're in (or Nesting). */
function askJoin(m) {
  if (race && !race.over) return send(own?.ws, { t: "decline", to: m.from });
  const cur = currentGame();
  const g = cur && RACE_GAMES.includes(cur.id) ? cur : gameById(RACE_GAMES.includes(getSettings().homeTab) ? getSettings().homeTab : "nest");
  pending?.close();
  chime();
  pending = modal({
    pic: "🤝", title: `${esc(m.fromName)} wants to join you!`, text: `Start a new game of ${esc(g.title)} together? You'll race on the same board${cur ? " (this game starts over)" : ""}.`,
    buttons: [
      { label: "Not now", onPress: () => { pending = null; send(own?.ws, { t: "decline", to: m.from }); } },
      { label: "🤝 Play!", primary: true, onPress: () => {
        pending = null;
        const r = { game: g.id, settings: gameSettings(g), seed: Math.floor(trueRandom() * 2 ** 31) };
        send(own?.ws, { t: "accept", to: m.from, ...r });
        startRace({ via: "own", friend: { code: m.from, name: m.fromName }, ...r });
      } },
    ],
  });
  pending.from = m.from;
}

/**
 * Start a race: { via: "own" | "visit", friend: { code, name }, game, settings, seed }.
 * The inviter's game settings sit on top of yours until the race ends; Math.random is
 * seeded every time the game's scene starts (a retry gets the same board too).
 */
function startRace(r) {
  if (!game) return;
  endRace();
  const g = gameById(r.game);
  const scene = game.scene.getScene(g.scene);
  if (!scene) return;
  // the inviter's level/size/draw sit on top of yours while the race is on (like a daily puzzle's)
  setSettingsOverride(Object.fromEntries(Object.entries(r.settings || {}).filter(([, v]) => v !== undefined)));
  race = { ...r, g, started: Date.now(), myMs: null, theirMs: null, over: false };
  const reseed = () => { if (race && !race.over) Math.random = seeded(race.seed); };
  const shutdown = () => setTimeout(() => {
    // left the game (not a retry, not a mini-game it's sleeping under): the race is over
    if (race && !game.scene.isActive(g.scene) && !game.scene.isSleeping(g.scene)) endRace({ left: true });
  }, 50);
  scene.sys.events.on("start", reseed);
  scene.sys.events.on("shutdown", shutdown);
  race.unhook = () => { scene.sys.events.off("start", reseed); scene.sys.events.off("shutdown", shutdown); };
  showRaceHud();
  updateStreaming();
  // start it from whatever's on screen
  const from = game.scene.getScenes(true)[0];
  game.scene.getScenes(true).forEach((s) => { if (s !== from) s.scene.stop(); });
  (from ?? scene).scene.start(g.scene, g.playData?.() ?? {});
  liveToast(`⚔️ Race on! You vs ${r.friend.name} · ${g.title}`);
}

function raceMessage(m) {
  if (!race) return;
  if (m.t === "frame" && typeof m.img === "string" && m.img.startsWith("data:image/")) { race.hud?.setFrame(m.img); return; }
  if (m.t === "done" && race.theirMs === null) {
    race.theirMs = Math.max(0, Number(m.ms) || 0);
    if (race.myMs === null) { race.hud?.setStatus(`🏁 Finished in ${fmt(race.theirMs)}!`); liveToast(`${race.friend.name} finished first (${fmt(race.theirMs)}). Keep going!`); }
    else race.hud?.setStatus(`🏁 ${fmt(race.theirMs)}`);
    return;
  }
  if (m.t === "left") raceFriendLeft();
}

function raceFriendLeft() {
  if (!race || race.friendGone) return;
  race.friendGone = true;
  race.hud?.setStatus(race.theirMs !== null ? `🏁 ${fmt(race.theirMs)} · left` : "left the race");
  if (race.myMs === null && race.theirMs === null) liveToast(`${race.friend.name} left the race.`);
}

const fmt = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

/** A game was won (ui/Points.js earnPoints): in a race, that's your finish. */
function onWin(scene) {
  if (!race || race.over || race.myMs !== null || scene?.scene?.key !== race.g.scene) return;
  race.myMs = Date.now() - race.started;
  const msg = { t: "done", won: true, ms: race.myMs };
  if (race.via === "own") send(own?.ws, { ...msg, to: race.friend.code }); else send(visit?.ws, msg);
  if (race.theirMs === null) {
    saveWallet(addPoints(getWallet(), RACE_BONUS));
    race.hud?.setStatus("racing… you're ahead!");
    setTimeout(() => modal({ pic: "🏆", title: `You beat ${esc(race?.friend.name ?? "them")}!`, text: `Finished in ${fmt(race?.myMs ?? 0)}. +${RACE_BONUS} ★ race bonus!`, buttons: [{ label: "Yay!", primary: true }] }), 1200);
  } else {
    setTimeout(() => modal({ pic: "🥈", title: `${esc(race?.friend.name ?? "They")} won this one`, text: `They finished in ${fmt(race?.theirMs ?? 0)}, you in ${fmt(race?.myMs ?? 0)}. Rematch?`, buttons: [{ label: "OK", primary: true }] }), 1200);
  }
}

/** The race is over (you left the game, or a new race started). Settings and randomness go back to normal. */
export function endRace({ left = false } = {}) {
  if (!race) return;
  const r = race;
  r.over = true;
  r.unhook?.();
  Math.random = trueRandom;
  setSettingsOverride(null);
  if (left && !r.friendGone) {
    if (r.via === "own") send(own?.ws, { t: "left", to: r.friend.code }); else send(visit?.ws, { t: "left" });
  }
  r.hud?.remove();
  race = null;
  if (r.via === "visit") leaveVisit();
  updateStreaming();
}

/** The friend's screen in the corner during a race (tap to make it bigger). */
function showRaceHud() {
  document.getElementById("live-race")?.remove();
  const box = document.createElement("div");
  box.id = "live-race";
  let big = false;
  const size = () => { const w = big ? 180 : 92; box.style.width = `${w}px`; img.style.height = `${Math.round(w * 844 / 390)}px`; };
  box.style.cssText = "position:fixed;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));z-index:99991;background:rgba(29,26,20,.9);border:2px solid #f2d16b;"
    + "border-radius:12px;padding:4px;font-family:system-ui,sans-serif;color:#fff;text-align:center;cursor:pointer";
  box.innerHTML = `<div style="font:800 11px system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">⚔️ ${esc(race.friend.name)}</div>
    <img data-img style="display:block;width:100%;border-radius:8px;background:#2a241c;margin:3px 0" alt="">
    <div data-status style="font:700 10px system-ui,sans-serif;color:#f2d16b">racing…</div>`;
  const img = box.querySelector("[data-img]"), status = box.querySelector("[data-status]");
  size();
  box.addEventListener("click", (e) => { e.stopPropagation(); big = !big; size(); });
  document.body.append(box);
  race.hud = { setFrame: (src) => { img.src = src; }, setStatus: (t) => { status.textContent = t; }, remove: () => box.remove() };
}

/** Testing hooks (scripts and tests). */
export const liveState = () => ({ own: !!own, people: own?.people ?? [], visit: visit && { code: visit.code, mode: visit.mode }, race: race && { game: race.game, seed: race.seed, via: race.via, myMs: race.myMs, theirMs: race.theirMs } });
