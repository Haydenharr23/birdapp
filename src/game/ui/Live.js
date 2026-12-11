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
//   🤝 play together (join their game, or invite them into yours): one of you
//      hosts, the other sees the host's screen live (~6 a second) and plays on
//      it: their touches go to the host's game as real touches, so you're both
//      on the same board, in any game. The host sees their friend's finger as a
//      dot. A win counts for both (the helper gets TOGETHER_BONUS ★).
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
export const TOGETHER_BONUS = 25;
const COOP_FRAME_MS = 110; // up to ~9 pictures a second while playing together (fewer on a slow connection: never a backlog)
const COOP_W = 240; // (a bigger picture: they're playing on it)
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
/** A message: JSON text, or a screen picture's raw bytes. */
const parse = (data) => { if (typeof data !== "string") return readFrame(data); try { return JSON.parse(data); } catch { return null; } };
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
    ws.binaryType = "arraybuffer";
    ws.onopen = () => { reconnectMs = 2000; };
    ws.onmessage = (e) => { const m = parse(e.data); if (m) onOwnMessage(m); };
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
    if (host && !own.people.some((p) => p.code === host.friend.code)) endHosting({ told: true, note: `${host.friend.name} left.` });
    updateStreaming(); updateWatchPill();
    return;
  }
  if (host && m.from === host.friend.code) {
    if (m.t === "in") return inject(m);
    if (m.t === "together-end") return endHosting({ told: true, note: `${host.friend.name} left.` });
  }
  if (m.t === "invite") return askInvite(m);
  if (m.t === "join") return askJoin(m);
  if (m.t === "together-invite") return askTogetherInvite(m);
  if (m.t === "cancel" && pending?.from === m.from) { pending.close(); pending = null; return; }
  if (race?.via === "own" && m.from === race.friend.code) raceMessage(m);
}

// ---------- 👀 sending your screen (only while someone's watching, or in a race) ----------

// Pictures are made off the game's thread where the browser can (a Worker with an OffscreenCanvas):
// the canvas is copied as a bitmap right after a frame is drawn, shrunk and turned into a JPEG there,
// and sent as raw bytes. One picture at a time, and none while the connection is still busy sending.
let encoder = null, encodeId = 0;
const encodes = new Map();
function getEncoder() {
  if (encoder !== null) return encoder;
  try {
    if (typeof OffscreenCanvas === "undefined" || typeof createImageBitmap === "undefined" || typeof Worker === "undefined") throw 0;
    const src = `self.onmessage = async (e) => { const { id, bmp, w, h, q } = e.data;
      try { const c = new OffscreenCanvas(w, h); c.getContext("2d").drawImage(bmp, 0, 0, w, h); bmp.close();
        const buf = await (await c.convertToBlob({ type: "image/jpeg", quality: q })).arrayBuffer(); self.postMessage({ id, buf }, [buf]); }
      catch (err) { self.postMessage({ id, err: String(err) }); } };`;
    encoder = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
    encoder.onmessage = (e) => { const done = encodes.get(e.data.id); encodes.delete(e.data.id); done?.(e.data.buf ?? null); };
    encoder.onerror = () => { encoder = false; };
  } catch { encoder = false; }
  return encoder;
}

/** A JPEG of the game (w wide) as an ArrayBuffer, made right after the next frame is drawn. */
function captureJpeg(done, w = FRAME_W, quality = 0.55) {
  if (!game?.canvas) return done(null);
  const h = Math.round(w * (game.canvas.height / game.canvas.width || FRAME_H / FRAME_W));
  game.events.once("postrender", () => {
    const enc = getEncoder();
    if (enc) {
      // (a bitmap copy now, while the WebGL canvas still has its picture; the rest happens in the Worker)
      createImageBitmap(game.canvas).then((bmp) => {
        const id = ++encodeId;
        encodes.set(id, done);
        enc.postMessage({ id, bmp, w, h, q: quality }, [bmp]);
      }).catch(() => done(null));
      return;
    }
    try {
      const c = (captureJpeg.c = captureJpeg.c ?? document.createElement("canvas"));
      if (c.width !== w || c.height !== h) Object.assign(c, { width: w, height: h });
      c.getContext("2d").drawImage(game.canvas, 0, 0, w, h);
      c.toBlob((b) => (b ? b.arrayBuffer().then(done) : done(null)), "image/jpeg", quality);
    } catch { done(null); }
  });
}

/** Send a picture as raw bytes: [1, flags, to (6), jpeg]. flags: 1 = a pop-up is covering it, 2 = playing together. */
function sendFrame(ws, buf, { to = "", popup = false, coop = false } = {}) {
  if (!buf || ws?.readyState !== 1) return;
  const out = new Uint8Array(8 + buf.byteLength);
  out[0] = 1; out[1] = (popup ? 1 : 0) | (coop ? 2 : 0);
  for (let k = 0; k < 6; k++) out[2 + k] = k < to.length ? to.charCodeAt(k) : 0;
  out.set(new Uint8Array(buf), 8);
  try { ws.send(out.buffer); } catch { /* closed */ }
}

/** A picture that came in as raw bytes → { t: "frame", from, popup, coop, img: a blob: URL }. */
function readFrame(data) {
  const b = new Uint8Array(data);
  if (b.length < 9 || b[0] !== 1) return null;
  const from = String.fromCharCode(...b.slice(2, 8)).replace(/\0/g, "");
  return { t: "frame", from, popup: !!(b[1] & 1), coop: !!(b[1] & 2), img: URL.createObjectURL(new Blob([b.slice(8)], { type: "image/jpeg" })) };
}
const isPicture = (src) => typeof src === "string" && (src.startsWith("blob:") || src.startsWith("data:image/"));
/** Show a new picture in an <img>, freeing the last one. */
function showPicture(img, src) {
  const old = img.src;
  img.src = src;
  if (old?.startsWith("blob:")) setTimeout(() => URL.revokeObjectURL(old), 1000);
}
/** Is a connection free to take another picture (nothing still waiting to go out)? */
const free = (ws) => ws?.readyState === 1 && ws.bufferedAmount < 64000;

let framing = false; // (one picture at a time)
function updateStreaming() {
  const toWatchers = own && watchAllowed() && watchers().length > 0;
  const toRace = race && !race.over;
  const on = toWatchers || toRace;
  if (on && !frameTimer) {
    frameTimer = setInterval(() => {
      if (document.hidden || framing) return;
      const targets = [];
      if (own && watchAllowed() && watchers().length) targets.push([own.ws, {}]); // (everyone in your room: watchers, and a racer visiting you)
      else if (race?.via === "own") targets.push([own?.ws, { to: race.friend.code }]);
      if (race?.via === "visit") targets.push([visit?.ws, {}]);
      if (!targets.some(([ws]) => free(ws))) return;
      framing = true;
      captureJpeg((buf) => { framing = false; for (const [ws, o] of targets) if (free(ws)) sendFrame(ws, buf, o); });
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

/** While a friend's screen fills yours (👀 / 🤝), your own game rests underneath (it's hidden anyway). */
function restGame(on) {
  try { if (on) game?.loop?.sleep(); else game?.loop?.wake(); } catch { /* */ }
}

function leaveVisit() {
  if (!visit) return;
  const v = visit;
  visit = null;
  if (v.overlay) restGame(false);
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
  ws.binaryType = "arraybuffer";
  ws.onopen = () => onOpen?.(v);
  ws.onmessage = (e) => {
    const m = parse(e.data);
    if (!m) return;
    if (visit !== v) { if (m.img?.startsWith?.("blob:")) URL.revokeObjectURL(m.img); return; }
    if (v.coop && (m.from === v.code || m.t === "people")) return v.coop(m); // 🤝 playing together in their game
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
    } else if (m.t === "frame" && m.from === friend.code && isPicture(m.img)) {
      v.gotFrame = true; showPicture(v.img, m.img); v.img.style.opacity = "1"; v.setNote("");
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
  restGame(true);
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

/** 🤝 Join a friend's game: play on it together (they host, you see it and play on it). */
export function joinFriend(friend, { invited = false } = {}) {
  if (!account()) return;
  const v = openVisit(friend, "join", (m) => {
    if (m.from !== friend.code) return;
    if (m.t === "together-ok") { v.waiting?.close(); v.waiting = null; clearTimeout(v.timer); startGuest(v, friend); }
    else if (m.t === "decline") { leaveVisit(); liveToast(`${friend.name} can't play together right now.`); }
  }, (vv) => { vv.opened = true; send(vv.ws, { t: "join", invited }); });
  if (!v) return;
  if (!invited) v.waiting = modal({ pic: "🤝", title: `Asking ${esc(friend.name)}…`, text: "If they say yes, you'll be in their game with them, playing on the same board.", buttons: [{ label: "Cancel", onPress: () => { send(v.ws, { t: "cancel" }); leaveVisit(); } }] });
  v.timer = setTimeout(() => { if (visit === v && !v.playing) { leaveVisit(); liveToast(`${friend.name} didn't answer.`); } }, INVITE_WAIT_MS);
}

/** 🎮 Invite a friend into your game (you host): a note to their room; if they say yes, they join you. */
export function inviteFriend(friend) {
  if (!account()) return;
  invited.add(friend.code);
  let ws;
  try { ws = new WebSocket(liveUrl(friend.code, "join")); } catch { return liveToast("Couldn't connect. Try again."); }
  ws.onopen = () => send(ws, { t: "together-invite", game: currentGame()?.title ?? null });
  ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.from === friend.code && m.t === "decline") { waiting.close(); liveToast(`${friend.name} can't play right now.`); try { ws.close(); } catch { /* */ } } };
  const waiting = modal({ pic: "🎮", title: `Invited ${esc(friend.name)}!`, text: "When they say yes, they'll pop into your game and play on it with you. Go pick a game!", buttons: [{ label: "OK", primary: true }] });
  setTimeout(() => { try { ws.close(); } catch { /* */ } }, INVITE_WAIT_MS); // (their answer comes as a join, to your room)
  setTimeout(() => invited.delete(friend.code), INVITE_WAIT_MS * 3);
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

const invited = new Set(); // friends you invited into your game (their join is a yes already)

/** A friend asked to join your game (or said yes to your invite): play together, you host. */
function askJoin(m) {
  const yes = () => { pending = null; startHosting({ code: m.from, name: m.fromName, avatar: m.fromAvatar }); };
  if (host && host.friend.code !== m.from) return send(own?.ws, { t: "decline", to: m.from });
  if (m.invited && invited.has(m.from)) { invited.delete(m.from); return yes(); }
  pending?.close();
  chime();
  pending = modal({
    pic: "🤝", title: `${esc(m.fromName)} wants to play with you!`, text: "They'll see your game and play on it with you: same board, both of you at once.",
    buttons: [
      { label: "Not now", onPress: () => { pending = null; send(own?.ws, { t: "decline", to: m.from }); } },
      { label: "🤝 Play together", primary: true, onPress: yes },
    ],
  });
  pending.from = m.from;
}

/** A friend invited you into their game. */
function askTogetherInvite(m) {
  pending?.close();
  chime();
  pending = modal({
    pic: "🎮", title: `${esc(m.fromName)} invited you to play!`, text: `Join their game${m.game ? ` (${esc(m.game)})` : ""} and play on it together.`,
    buttons: [
      { label: "Not now", onPress: () => { pending = null; send(own?.ws, { t: "decline", to: m.from }); } },
      { label: "🎮 Join", primary: true, onPress: () => { pending = null; joinFriend({ code: m.from, name: m.fromName }, { invited: true }); } },
    ],
  });
  pending.from = m.from;
}

// ---------- 🤝 playing together: taking turns ----------

/**
 * The games where you take turns when playing together: how to tell a move was made
 * (this changes after every real move). Anything else is played at the same time.
 */
const TURN_GAMES = {
  NestBuildingScene: (s) => s.state && `${s.state.turn}:${s.state.placed}`, // (a move or a combo)
  BirddokuScene: (s) => s.game_?.marks && s.game_.marks.filter((m) => m === 1 || m === 3).length, // (a bird tried: right or wrong; X notes are free)
  PreeningScene: (s) => s.game_?.marks && s.game_.marks.filter((m) => m === 1 || m === 3).length,
  BirditaireScene: (s) => s.state && s.state.moves,
  BubbleBirdPopScene: (s) => s.state && `${s.state.shotsLeft}:${s.state.nextId}:${s.state.misses}`, // (a shot)
};
export const isTurnGame = (key) => key in TURN_GAMES;

/** The turn game on screen now, or null. */
function turnScene() {
  if (!game) return null;
  return game.scene.getScenes(true).find((sc) => TURN_GAMES[sc.scene.key]) ?? null;
}

/** Every quarter second while hosting: has whoever's turn it is made their move? Then it's the other's turn. */
function checkTurn() {
  if (!host) return;
  const sc = turnScene();
  const t = host.turns;
  if (!sc) { if (t.key) { t.key = null; setTurn(null); } return; }
  const ref = sc.state ?? sc.game_;
  const fp = TURN_GAMES[sc.scene.key](sc);
  if (t.key !== sc.scene.key || t.ref !== ref) { // (a new game: the host starts)
    Object.assign(t, { key: sc.scene.key, ref, fp });
    return setTurn("host");
  }
  if (fp !== t.fp && fp != null) {
    t.fp = fp;
    if (!host.down && !anyHostTouch()) setTurn(host.turn === "host" ? "guest" : "host");
    else t.pendingSwap = true;
  } else if (t.pendingSwap && !host.down && !anyHostTouch()) { t.pendingSwap = false; setTurn(host.turn === "host" ? "guest" : "host"); }
}
const anyHostTouch = () => !!game?.input?.manager?.pointers?.some((p) => p.isDown && !(p.id === 0 && guestMouse));

/** "host" | "guest" | null (no turns: play at the same time). */
function setTurn(turn) {
  if (!host || host.turn === turn) return;
  host.turn = turn;
  send(own?.ws, { t: "turn", to: host.friend.code, turn: turn === null ? null : turn === "guest" ? "you" : "them" });
  if (!host.turnPill) {
    host.turnPill = document.createElement("div");
    host.turnPill.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(46px + env(safe-area-inset-bottom));z-index:99993;pointer-events:none;"
      + "font:800 15px system-ui,sans-serif;padding:6px 14px;border-radius:999px;border:2px solid #000;transition:background .2s";
    document.body.append(host.turnPill);
  }
  const p = host.turnPill;
  p.style.display = turn ? "block" : "none";
  if (turn === "host") { p.textContent = "🎯 Your turn"; p.style.background = "#f2d16b"; p.style.color = "#1d1a14"; chime(); }
  else if (turn === "guest") { p.textContent = `⏳ ${host.friend.name}'s turn`; p.style.background = "#3a3226"; p.style.color = "#fff"; }
}

/** Your own taps on the game don't count while it's your friend's turn (pop-ups and buttons outside the game still work). */
function blockHostInput(e) {
  if (!host || host.turn !== "guest" || !e.isTrusted || e.target !== game?.canvas) return;
  e.stopImmediatePropagation(); e.preventDefault();
}
let guestMouse = false; // the game's mouse is your friend's (their touches come in as the mouse)
function realMouse(e) { if (e.isTrusted) guestMouse = false; }
if (typeof window !== "undefined") {
  for (const type of ["mousedown", "touchstart", "pointerdown"]) window.addEventListener(type, blockHostInput, { capture: true, passive: false });
  for (const type of ["mousedown", "mousemove"]) window.addEventListener(type, realMouse, { capture: true });
}

/** 🤝 The friend playing in your game right now ({ code, name, avatar }), or null (CastleCrawl gives them a Heather of their own). */
export const coopFriend = () => (host ? host.friend : null);
/** Is this Phaser pointer your friend's finger (not yours)? */
export const isGuestPointer = (p) => !!host && p?.id === 0 && guestMouse;

// ---------- 🤝 playing together: the host ----------

let host = null; // { friend, timer, marker, pill, turns, turn }

function startHosting(friend) {
  endHosting();
  host = { friend, turns: {}, turn: undefined };
  host.turnTimer = setInterval(checkTurn, 250);
  send(own?.ws, { t: "together-ok", to: friend.code, game: currentGame()?.title ?? null });
  // their screen of your game, ~6 times a second, with whether a pop-up is covering it
  host.timer = setInterval(() => {
    if (document.hidden || !host || host.framing || !free(own?.ws)) return; // (one at a time, and only once the last has gone)
    host.framing = true;
    const popup = popupOpen();
    captureJpeg((buf) => { if (host) { host.framing = false; sendFrame(own?.ws, buf, { to: friend.code, popup, coop: true }); } }, COOP_W, 0.5);
  }, COOP_FRAME_MS);
  // their finger, as a dot with their name
  const marker = document.createElement("div");
  marker.style.cssText = "position:fixed;z-index:99992;pointer-events:none;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:rgba(80,190,90,.55);"
    + "border:3px solid #fff;box-shadow:0 0 0 2px #2f8a3a;display:none;transition:opacity .4s";
  marker.innerHTML = `<div style="position:absolute;top:24px;left:50%;transform:translateX(-50%);white-space:nowrap;font:800 11px system-ui,sans-serif;color:#fff;background:#2f8a3a;border-radius:6px;padding:1px 5px">${esc(friend.name)}</div>`;
  document.body.append(marker);
  const pill = document.createElement("div");
  pill.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(6px + env(safe-area-inset-bottom));z-index:99993;pointer-events:none;display:flex;gap:8px;align-items:center;"
    + "background:rgba(29,26,20,.86);color:#fff;font:700 13px system-ui,sans-serif;padding:4px 4px 4px 12px;border-radius:999px";
  pill.innerHTML = `<span>🤝 Playing with ${esc(friend.name)}</span><button style="pointer-events:auto;font:700 12px system-ui,sans-serif;border:0;border-radius:999px;padding:5px 10px;background:#f2d16b;color:#1d1a14">End</button>`;
  pill.querySelector("button").addEventListener("click", (e) => { e.stopPropagation(); endHosting(); });
  document.body.append(pill);
  Object.assign(host, { marker, pill });
  liveToast(`🤝 ${friend.name} joined your game!`);
}

function endHosting({ told = false, note = null } = {}) {
  if (!host) return;
  const h = host;
  host = null;
  clearInterval(h.timer); clearInterval(h.turnTimer);
  h.marker?.remove(); h.pill?.remove(); h.turnPill?.remove();
  guestMouse = false;
  if (h.down) fire("up", h.last ?? { x: 0, y: 0 }); // (never leave a finger "down")
  if (!told) send(own?.ws, { t: "together-end", to: h.friend.code });
  if (note) liveToast(note);
}

/** Is an HTML pop-up covering the game (they can't see those, so their touches wait)? */
function popupOpen() {
  const c = game?.canvas;
  if (!c) return false;
  const r = c.getBoundingClientRect();
  return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) !== c;
}

/** A touch from your friend: { k: "down" | "move" | "up", x, y } (0–1 across the game). */
function inject(m) {
  const k = ["down", "move", "up"].includes(m.k) ? m.k : null;
  if (!k || !host) return;
  const pt = { x: Math.min(1, Math.max(0, Number(m.x) || 0)), y: Math.min(1, Math.max(0, Number(m.y) || 0)) };
  if (k === "down" && popupOpen()) return; // (a pop-up of yours is up: it's yours to tap)
  if (k === "down" && host.turn === "host") return send(own?.ws, { t: "turn", to: host.friend.code, turn: "them", nudge: true }); // (not their turn)
  if (k !== "down" && !host.down) return;
  fire(k, pt);
  host.down = k !== "up";
  host.last = pt;
  const c = game.canvas.getBoundingClientRect();
  Object.assign(host.marker.style, { display: "block", opacity: k === "up" ? "0" : "1", left: `${c.left + pt.x * c.width}px`, top: `${c.top + pt.y * c.height}px` });
}

/** Play a touch into the game as the mouse (your own fingers are touches: they never get mixed up). */
function fire(k, pt) {
  const c = game?.canvas;
  if (!c) return;
  const r = c.getBoundingClientRect();
  const opts = { clientX: r.left + pt.x * r.width, clientY: r.top + pt.y * r.height, bubbles: true, cancelable: true, button: 0, buttons: k === "up" ? 0 : 1, view: window };
  guestMouse = true;
  c.dispatchEvent(new MouseEvent(k === "down" ? "mousedown" : k === "move" ? "mousemove" : "mouseup", opts));
}

// ---------- 🤝 playing together: the guest ----------

function startGuest(v, friend) {
  v.playing = true;
  const overlay = document.createElement("div");
  overlay.style.cssText = "position:fixed;inset:0;z-index:100001;background:#0d0b08;display:flex;flex-direction:column;align-items:center;font-family:system-ui,sans-serif;color:#fff;"
    + "padding:calc(8px + env(safe-area-inset-top)) 6px calc(8px + env(safe-area-inset-bottom));touch-action:none";
  overlay.innerHTML = `<div style="display:flex;width:100%;max-width:440px;align-items:center;gap:10px">
      <div data-title style="flex:1;font-weight:800;font-size:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">🤝 In ${esc(friend.name)}'s game</div>
      <button data-leave style="font:700 15px system-ui,sans-serif;padding:8px 14px;border-radius:12px;border:2px solid #000;background:#f2d16b;color:#1d1a14">Leave</button></div>
    <div data-stage style="position:relative;flex:1;width:100%;margin-top:6px;min-height:0">
      <img data-img draggable="false" style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;touch-action:none;user-select:none;-webkit-user-select:none;opacity:.2" alt="">
      <div data-note style="position:absolute;left:16px;right:16px;top:45%;text-align:center;font-weight:700;font-size:16px;line-height:1.4;pointer-events:none">Connecting…</div></div>`;
  document.body.append(overlay);
  v.overlay?.remove();
  v.overlay = overlay;
  restGame(true);
  const img = overlay.querySelector("[data-img]"), note = overlay.querySelector("[data-note]");
  const setNote = (t) => { note.textContent = t; note.style.background = t ? "rgba(13,11,8,.75)" : "none"; note.style.padding = t ? "10px" : "0"; note.style.borderRadius = "12px"; };
  overlay.querySelector("[data-leave]").addEventListener("click", (e) => { e.stopPropagation(); send(v.ws, { t: "together-end" }); leaveVisit(); });
  // where a touch is on their game (the picture is letterboxed inside the img box)
  const toGame = (e) => {
    const r = img.getBoundingClientRect(), a = (img.naturalWidth / img.naturalHeight) || (390 / 844);
    const w = Math.min(r.width, r.height * a), h = w / a;
    return { x: (e.clientX - r.left - (r.width - w) / 2) / w, y: (e.clientY - r.top - (r.height - h) / 2) / h };
  };
  let down = false, lastMove = 0;
  img.addEventListener("pointerdown", (e) => {
    const p = toGame(e);
    if (p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) return;
    e.preventDefault();
    if (!myTurn) { turnPill.animate?.([{ transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "none" }], { duration: 250 }); return; }
    img.setPointerCapture?.(e.pointerId); down = true;
    send(v.ws, { t: "in", k: "down", ...p });
  });
  img.addEventListener("pointermove", (e) => {
    if (!down) return;
    const now = Date.now();
    if (now - lastMove < 45) return; // (~20 a second)
    lastMove = now;
    send(v.ws, { t: "in", k: "move", ...toGame(e) });
  });
  const up = (e) => { if (!down) return; down = false; send(v.ws, { t: "in", k: "up", ...toGame(e) }); };
  img.addEventListener("pointerup", up);
  img.addEventListener("pointercancel", up);
  const turnPill = document.createElement("div");
  turnPill.style.cssText = "display:none;margin-top:6px;font:800 15px system-ui,sans-serif;padding:5px 14px;border-radius:999px;border:2px solid #000";
  overlay.insertBefore(turnPill, overlay.querySelector("[data-stage]"));
  let myTurn = true;
  v.coop = (m) => {
    if (m.t === "turn") {
      myTurn = m.turn !== "them";
      turnPill.style.display = m.turn ? "block" : "none";
      turnPill.textContent = m.turn === "you" ? "🎯 Your turn" : `⏳ ${friend.name}'s turn`;
      Object.assign(turnPill.style, m.turn === "you" ? { background: "#f2d16b", color: "#1d1a14" } : { background: "#3a3226", color: "#fff" });
      if (m.turn === "you" && !m.nudge) chime();
      if (m.nudge) { turnPill.animate?.([{ transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "none" }], { duration: 250 }); }
      return;
    }
    if (m.t === "frame" && isPicture(m.img)) {
      showPicture(img, m.img); img.style.opacity = "1";
      setNote(m.popup ? `${friend.name} has a pop-up open… one moment.` : "");
    } else if (m.t === "together-end") { leaveVisit(); liveToast(`${friend.name} ended the game together.`); }
    else if (m.t === "together-won") {
      saveWallet(addPoints(getWallet(), TOGETHER_BONUS));
      modal({ pic: "🏆", title: "You won together!", text: `You helped ${esc(friend.name)} win${m.game ? ` ${esc(m.game)}` : ""}. +${TOGETHER_BONUS} ★!`, buttons: [{ label: "Yay!", primary: true }] });
    } else if (m.t === "people" && !(m.people || []).some((p) => p.owner)) { leaveVisit(); liveToast(`${friend.name} left the game.`); }
  };
  setNote(`Waiting for ${friend.name}'s game…`);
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
  if (m.t === "frame" && isPicture(m.img)) { race.hud?.setFrame(m.img); return; }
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
  if (host) send(own?.ws, { t: "together-won", to: host.friend.code, game: currentGame()?.title ?? null }); // 🤝 a win together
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
  race.hud = { setFrame: (src) => showPicture(img, src), setStatus: (t) => { status.textContent = t; }, remove: () => box.remove() };
}

/** Testing hooks (scripts and tests). */
export const liveState = () => ({ turn: host?.turn ?? null, hosting: host?.friend.code ?? null, guest: !!visit?.playing, own: !!own, people: own?.people ?? [], visit: visit && { code: visit.code, mode: visit.mode }, race: race && { game: race.game, seed: race.seed, via: race.via, myMs: race.myMs, theirMs: race.theirMs } });
