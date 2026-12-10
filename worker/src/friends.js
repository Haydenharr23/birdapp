// 👥 Friends: accounts, friend codes, gifts and the friends leaderboard,
// stored in the Worker's D1 database (binding "DB", worker/migrations/).
// The rules (names, codes, stats, gifts) are shared with the game:
// src/game/logic/Friends.js.
//
// No sign-in: POST /friends/join makes an account and returns its key, a
// 20-character secret that is the player's login and backup code. Every other
// call sends it as "Authorization: Bearer <key>". Only a SHA-256 of the key
// is stored.
//
//   POST /friends/join    { name, avatar, stats }   → { key, me }
//   POST /friends/me      { name?, avatar?, stats? } → { me }       (no body fields: just check the key / restore)
//   POST /friends/list                              → { me, friends, incoming, outgoing, gifts }
//   POST /friends/add     { code }                  → { status: "requested" | "friends" }
//   POST /friends/answer  { code, accept }          → { status }
//   POST /friends/remove  { code, block? }          → { ok }       (unfriend, decline or cancel; block stops future requests)
//   POST /friends/report  { code }                  → { ok }       (a bad name: saved for review, and they're blocked)
//   POST /friends/gift    { code, kind, item, n }   → { id }
//   POST /friends/claim   { id }                    → { gift }
//   POST /friends/ping                              → { ok }       (🟢 still here: every minute while the game is open)
//   POST /friends/birds   { code }                  → { owned, stats }  (a friend's bird ids: null until they've a version that shares them)
//   POST /friends/delete                            → { ok }       (the account and everything about it, gone)
//   POST /friends/save    { save, pin? }            → { savedAt }  ☁️ cloud save (the first one needs a 4-digit PIN)
//   POST /friends/load    { code, pin }             → { save, key, me }  (no sign-in: friend code + PIN; signs this device in)
//
// 💛 Supporters (stats.supporter) are VBPs: any bird's id as their picture, a
// name colour, and friends see vip: true (the ⭐ and the VBP badge).
//
// Who can see what: your name, picture and stats only go to your accepted
// friends (and your name and picture to someone you've sent a request to).

import {
  CODE_CHARS, CODE_LENGTH, GIFTS_PER_DAY, KEY_LENGTH, MAX_FRIENDS, PIN_LOCK_MS, PIN_TRIES, SAVE_MAX,
  cleanColor, cleanGift, cleanName, cleanStats, isAvatarId, isPackGift, isPin, parseCode,
} from "../../src/game/logic/Friends.js";
import { isDevPassword } from "../../src/game/logic/Wallet.js";

const DAY = 86400000;
const ONLINE_TOUCH_MS = 50000;

function randomCode(length) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return [...bytes].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
}
async function sha256(text) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

class Oops extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

// (never the save itself: it's big, and only loaded with the PIN)
const COLS = "id, code, key_hash, name, avatar, stats, color, created, seen, save_at, pin_hash";
const PCOLS = COLS.split(", ").map((c) => `p.${c}`).join(", ");
const stats = (row) => { try { return cleanStats(JSON.parse(row.stats || "{}")); } catch { return cleanStats({}); } };
/** What a friend sees of a player (vip: a supporter, with their name colour). */
function card(row, { full = true } = {}) {
  const { owned, ...s } = stats(row); // (the bird list only goes out one friend at a time: POST /friends/birds)
  return {
    code: row.code, name: row.name, avatar: row.avatar, vip: s.supporter, color: s.supporter ? row.color ?? null : null,
    ...(full && { stats: s, seen: row.seen }),
  };
}
/** You, as you see yourself: your card plus your cloud save's state. */
const self = (row) => ({ ...card(row), cloud: { savedAt: row.save_at ?? null, pin: !!row.pin_hash } });
const pinHash = (code, pin) => sha256(`pin:${code}:${String(pin).trim()}`);

async function me(request, env, keyText = null) {
  const key = (keyText ?? (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "")).toUpperCase();
  if (key.length !== KEY_LENGTH) throw new Oops("Not signed in.", 401);
  const hash = await sha256(key);
  const row = await env.DB.prepare(`SELECT ${COLS} FROM players WHERE key_hash = ? OR id = (SELECT player_id FROM keys WHERE key_hash = ?)`).bind(hash, hash).first();
  if (!row) throw new Oops("That account wasn't found.", 401);
  return row;
}

async function playerByCode(env, text) {
  const code = parseCode(text);
  if (!code) throw new Oops("Friend codes are 6 letters and numbers.");
  const row = await env.DB.prepare(`SELECT ${COLS} FROM players WHERE code = ?`).bind(code).first();
  if (!row) throw new Oops("No one has that friend code.", 404);
  return row;
}

/** The friendship row between two players, either direction (null: none). */
const link = (env, x, y) => env.DB.prepare("SELECT * FROM friends WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)").bind(x, y, y, x).first();
const blocked = async (env, who, other) => !!(await env.DB.prepare("SELECT 1 AS x FROM blocks WHERE who = ? AND blocked = ?").bind(who, other).first());
const friendCount = async (env, id) => (await env.DB.prepare("SELECT COUNT(*) AS n FROM friends WHERE (a = ? OR b = ?) AND accepted = 1").bind(id, id).first())?.n ?? 0;

/** Apply the optional name / avatar / color / stats in a request body to the player row. */
function profileFields(body, row = null) {
  const out = {};
  const supporter = body.stats !== undefined ? cleanStats(body.stats).supporter : row ? stats(row).supporter : false;
  if (body.name !== undefined) {
    const { name, error } = cleanName(body.name);
    if (error) throw new Oops(error);
    out.name = name;
  }
  if (body.avatar !== undefined) out.avatar = isAvatarId(body.avatar, { supporter }) ? body.avatar : "heather";
  if (body.color !== undefined) out.color = supporter ? cleanColor(body.color) : null;
  if (body.stats !== undefined) out.stats = JSON.stringify(cleanStats(body.stats));
  return out;
}

async function join(env, body) {
  const fields = profileFields({ avatar: "heather", stats: {}, ...body, name: body.name ?? "" });
  const key = randomCode(KEY_LENGTH);
  const keyHash = await sha256(key);
  const now = Date.now();
  for (let tries = 0; tries < 6; tries++) {
    const code = randomCode(CODE_LENGTH);
    try {
      await env.DB.prepare("INSERT INTO players (code, key_hash, name, avatar, stats, created, seen) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(code, keyHash, fields.name, fields.avatar, fields.stats, now, now).run();
      const row = await env.DB.prepare(`SELECT ${COLS} FROM players WHERE code = ?`).bind(code).first();
      return { key, me: self(row) };
    } catch (err) {
      if (!/UNIQUE/i.test(String(err?.message))) throw err; // (a friend code already taken: roll another)
    }
  }
  throw new Oops("Couldn't make an account just now. Try again.", 503);
}

async function updateMe(env, row, body) {
  const fields = profileFields(body, row);
  const now = Date.now();
  const sets = Object.keys(fields).map((k) => `${k} = ?`);
  await env.DB.prepare(`UPDATE players SET ${[...sets, "seen = ?"].join(", ")} WHERE id = ?`).bind(...Object.values(fields), now, row.id).run();
  return { me: self({ ...row, ...fields, seen: now }) };
}

async function list(env, row) {
  const links = (await env.DB.prepare(
    `SELECT f.a, f.b, f.accepted, ${PCOLS} FROM friends f JOIN players p ON p.id = (CASE WHEN f.a = ? THEN f.b ELSE f.a END)
     WHERE f.a = ? OR f.b = ? ORDER BY p.name`).bind(row.id, row.id, row.id).all()).results ?? [];
  const gifts = (await env.DB.prepare(
    `SELECT g.id, g.kind, g.item, g.n, g.created, p.code, p.name, p.avatar, p.stats, p.color FROM gifts g JOIN players p ON p.id = g.from_id
     WHERE g.to_id = ? AND g.claimed IS NULL ORDER BY g.created`).bind(row.id).all()).results ?? [];
  return {
    me: self(row),
    friends: links.filter((l) => l.accepted).map((l) => card(l)),
    incoming: links.filter((l) => !l.accepted && l.b === row.id).map((l) => card(l, { full: false })),
    outgoing: links.filter((l) => !l.accepted && l.a === row.id).map((l) => card(l, { full: false })),
    gifts: gifts.map((g) => ({ id: g.id, kind: g.kind, item: g.item, n: g.n, at: g.created, from: card(g, { full: false }) })),
  };
}

async function add(env, row, body) {
  const other = await playerByCode(env, body.code);
  if (other.id === row.id) throw new Oops("That's your own friend code!");
  const existing = await link(env, row.id, other.id);
  if (existing?.accepted) return { status: "friends" };
  if (existing && existing.a === other.id) return answer(env, row, { code: other.code, accept: true }); // (they asked you first)
  if (existing) return { status: "requested" };
  if ((await friendCount(env, row.id)) >= MAX_FRIENDS) throw new Oops(`You can have up to ${MAX_FRIENDS} friends.`);
  await env.DB.prepare("DELETE FROM blocks WHERE who = ? AND blocked = ?").bind(row.id, other.id).run(); // (adding someone unblocks them)
  // (if they've blocked you, it looks sent but never reaches them)
  if (!(await blocked(env, other.id, row.id))) {
    await env.DB.prepare("INSERT INTO friends (a, b, accepted, created) VALUES (?, ?, 0, ?)").bind(row.id, other.id, Date.now()).run();
  }
  return { status: "requested" };
}

async function answer(env, row, body) {
  const other = await playerByCode(env, body.code);
  const asked = await env.DB.prepare("SELECT * FROM friends WHERE a = ? AND b = ?").bind(other.id, row.id).first();
  if (!asked) throw new Oops("That friend request is gone.", 404);
  if (!body.accept) {
    await env.DB.prepare("DELETE FROM friends WHERE a = ? AND b = ?").bind(other.id, row.id).run();
    return { status: "declined" };
  }
  if ((await friendCount(env, row.id)) >= MAX_FRIENDS) throw new Oops(`You can have up to ${MAX_FRIENDS} friends.`);
  await env.DB.prepare("UPDATE friends SET accepted = 1 WHERE a = ? AND b = ?").bind(other.id, row.id).run();
  return { status: "friends" };
}

async function remove(env, row, body) {
  const other = await playerByCode(env, body.code);
  await env.DB.prepare("DELETE FROM friends WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)").bind(row.id, other.id, other.id, row.id).run();
  if (body.block) await env.DB.prepare("INSERT OR IGNORE INTO blocks (who, blocked) VALUES (?, ?)").bind(row.id, other.id).run();
  return { ok: true };
}

async function report(env, row, body) {
  const other = await playerByCode(env, body.code);
  await env.DB.prepare("INSERT INTO reports (who, reported, name, created) VALUES (?, ?, ?, ?)").bind(row.id, other.id, other.name, Date.now()).run();
  return remove(env, row, { code: other.code, block: true });
}

async function gift(env, row, body) {
  const other = await playerByCode(env, body.code);
  const friendship = await link(env, row.id, other.id);
  if (!friendship?.accepted) throw new Oops("You can only send gifts to friends.");
  const g = cleanGift(body, { dev: isDevPassword(body.devKey) }); // (dev mode on the website can gift secret birds)
  if (g.error) throw new Oops(g.error);
  if (isPackGift(g.kind, g.item) && !stats(other).pack) throw new Oops(`${other.name} doesn't have the BIRDSSEED pack, so BIRDSSEED birds and eggs can't go to them.`);
  const sent = await env.DB.prepare("SELECT COUNT(*) AS n FROM gifts WHERE from_id = ? AND created > ?").bind(row.id, Date.now() - DAY).first();
  if ((sent?.n ?? 0) >= GIFTS_PER_DAY) throw new Oops(`That's ${GIFTS_PER_DAY} gifts today. Send more tomorrow!`, 429);
  const res = await env.DB.prepare("INSERT INTO gifts (from_id, to_id, kind, item, n, created) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(row.id, other.id, g.kind, g.item, g.n, Date.now()).run();
  return { id: res.meta?.last_row_id ?? null };
}

async function claim(env, row, body) {
  const id = Math.floor(Number(body.id));
  // (one UPDATE: a gift can only be opened once, even from two phones at the same moment)
  const res = await env.DB.prepare("UPDATE gifts SET claimed = ? WHERE id = ? AND to_id = ? AND claimed IS NULL").bind(Date.now(), id, row.id).run();
  if (!res.meta?.changes) throw new Oops("That gift was already opened.", 409);
  const g = await env.DB.prepare("SELECT kind, item, n FROM gifts WHERE id = ?").bind(id).first();
  return { gift: g };
}

async function deleteAccount(env, row) {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM friends WHERE a = ? OR b = ?").bind(row.id, row.id),
    env.DB.prepare("DELETE FROM blocks WHERE who = ? OR blocked = ?").bind(row.id, row.id),
    env.DB.prepare("DELETE FROM gifts WHERE from_id = ? OR to_id = ?").bind(row.id, row.id),
    env.DB.prepare("DELETE FROM keys WHERE player_id = ?").bind(row.id),
    env.DB.prepare("DELETE FROM players WHERE id = ?").bind(row.id),
  ]);
  return { ok: true };
}

async function cloudSave(env, row, body) {
  const save = typeof body.save === "string" ? body.save : null;
  if (!save) throw new Oops("There's no save to send.");
  if (save.length > SAVE_MAX) throw new Oops("That save is too big for the cloud.", 413);
  let pin = row.pin_hash;
  if (body.pin !== undefined) {
    if (!isPin(body.pin)) throw new Oops("Your PIN is 4 numbers.");
    pin = await pinHash(row.code, body.pin);
  }
  if (!pin) throw new Oops("Pick a 4-digit PIN first.");
  // syncing (ui/CloudSync.js): base = the cloud copy this device last had. If another device
  // has saved since, nothing is written: it gets the newer copy back to merge, then tries again.
  if (body.base !== undefined && row.save_at && Number(body.base) !== row.save_at) {
    const cur = await env.DB.prepare("SELECT save, save_at FROM players WHERE id = ?").bind(row.id).first();
    return { conflict: true, save: cur.save, savedAt: cur.save_at };
  }
  const now = Math.max(Date.now(), (row.save_at || 0) + 1);
  // (with a base, only if nobody saved in between: two phones syncing at the same moment can't both win)
  const guard = body.base !== undefined && row.save_at ? " AND save_at = ?" : "";
  const res = await env.DB.prepare(`UPDATE players SET save = ?, save_at = ?, pin_hash = ?, pin_fails = 0, pin_locked = 0, seen = ? WHERE id = ?${guard}`)
    .bind(save, now, pin, now, row.id, ...(guard ? [row.save_at] : [])).run();
  if (guard && !res.meta?.changes) {
    const cur = await env.DB.prepare("SELECT save, save_at FROM players WHERE id = ?").bind(row.id).first();
    return { conflict: true, save: cur.save, savedAt: cur.save_at };
  }
  return { savedAt: now };
}

async function cloudLoad(env, body) {
  const code = parseCode(body.code);
  if (!code) throw new Oops("Friend codes are 6 letters and numbers.");
  if (!isPin(body.pin)) throw new Oops("Your PIN is 4 numbers.");
  const row = await env.DB.prepare(`SELECT ${COLS}, save, pin_fails, pin_locked FROM players WHERE code = ?`).bind(code).first();
  if (!row) throw new Oops("No one has that friend code.", 404);
  if (!row.save || !row.pin_hash) throw new Oops("That account hasn't turned on cloud save yet. On that device: 👥 Friends → Me → ☁️ Turn on cloud save.", 404);
  const now = Date.now();
  if (row.pin_locked > now) throw new Oops(`Too many wrong PINs. Try again in ${Math.ceil((row.pin_locked - now) / 60000)} minutes.`, 429);
  if ((await pinHash(code, body.pin)) !== row.pin_hash) {
    const fails = (row.pin_fails || 0) + 1;
    const locked = fails >= PIN_TRIES;
    await env.DB.prepare("UPDATE players SET pin_fails = ?, pin_locked = ? WHERE id = ?").bind(locked ? 0 : fails, locked ? now + PIN_LOCK_MS : 0, row.id).run();
    throw new Oops(locked ? "Too many wrong PINs. Try again in an hour." : `Wrong PIN. ${PIN_TRIES - fails} ${PIN_TRIES - fails === 1 ? "try" : "tries"} left.`, 403);
  }
  // right: this device gets its own key to the account
  const key = randomCode(KEY_LENGTH);
  await env.DB.batch([
    env.DB.prepare("UPDATE players SET pin_fails = 0, pin_locked = 0 WHERE id = ?").bind(row.id),
    env.DB.prepare("INSERT INTO keys (key_hash, player_id, created) VALUES (?, ?, ?)").bind(await sha256(key), row.id, now),
  ]);
  return { save: row.save, key, me: self(row) };
}

/** Syncing: the cloud copy if it's newer than `since` (else just its time). */
async function cloudPull(env, row, body) {
  const since = Number(body.since) || 0;
  if (!row.save_at || row.save_at <= since) return { savedAt: row.save_at ?? null };
  const cur = await env.DB.prepare("SELECT save, save_at FROM players WHERE id = ?").bind(row.id).first();
  return { save: cur.save, savedAt: cur.save_at };
}

/** One friend's whole Aviary (their bird ids) and stats, for their profile: accepted friends only. */
async function birds(env, row, body) {
  const other = await playerByCode(env, body.code);
  const l = await link(env, row.id, other.id);
  if (!l?.accepted) throw new Oops("You can only see a friend's birds.", 403);
  const { owned = null, ...s } = stats(other);
  return { owned, stats: s };
}

/** 🟢 Still here: the game calls this every minute while it's open (any signed-in call counts too). */
const ping = async () => ({ ok: true });

const ROUTES = { birds, ping, pull: cloudPull, me: updateMe, list, add, answer, remove, report, gift, claim, delete: deleteAccount, save: cloudSave };

/** Handle a /friends/… request (null: not one of ours). */
export async function handleFriends(request, env, headers, pathname) {
  const route = pathname.replace(/^\/friends\//, "");
  if (request.method !== "POST" || (route !== "join" && route !== "load" && !ROUTES[route])) return null;
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
  if (!env.DB) return json({ error: "Friends aren't set up on the server yet." }, 503);
  let body = {};
  try { body = (await request.json()) || {}; } catch { /* no body */ }
  try {
    if (route === "join") return json(await join(env, body));
    if (route === "load") return json(await cloudLoad(env, body));
    const row = await me(request, env);
    // 🟢 online: any signed-in call marks you seen (at most one write a minute)
    const now = Date.now();
    if (!row.seen || now - row.seen > ONLINE_TOUCH_MS) await env.DB.prepare("UPDATE players SET seen = ? WHERE id = ?").bind(now, row.id).run();
    return json(await ROUTES[route](env, { ...row, seen: now }, body));
  } catch (err) {
    if (err instanceof Oops) return json({ error: err.message }, err.status);
    throw err;
  }
}

/**
 * 🎮 Live play (watch / race / join a friend): GET /live?room=<friend code>&key=<your key>&mode=own|watch|race|join,
 * a WebSocket into that player's live room (a Durable Object, live.js). Your own room any time;
 * someone else's only if you're friends (and neither has blocked the other).
 */
export async function handleLive(request, env, headers) {
  const url = new URL(request.url);
  const json = (body, status) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
  if (request.headers.get("Upgrade") !== "websocket") return json({ error: "Live play needs a WebSocket." }, 426);
  if (!env.DB || !env.LIVE) return json({ error: "Live play isn't set up on the server yet." }, 503);
  try {
    const row = await me(request, env, url.searchParams.get("key") || "");
    const room = parseCode(url.searchParams.get("room") || "");
    if (!room) throw new Oops("Which room?");
    const owner = room === row.code;
    if (!owner) {
      const other = await playerByCode(env, room);
      const l = await link(env, row.id, other.id);
      if (!l?.accepted || (await blocked(env, other.id, row.id)) || (await blocked(env, row.id, other.id))) throw new Oops("You can only join a friend.", 403);
    }
    const mode = ["watch", "race", "join"].includes(url.searchParams.get("mode")) && !owner ? url.searchParams.get("mode") : owner ? "own" : "watch";
    const fwd = new Request(`https://live/${room}`, { headers: { Upgrade: "websocket", "X-Who": JSON.stringify({ code: row.code, name: row.name, avatar: row.avatar, owner, mode }) } });
    return env.LIVE.get(env.LIVE.idFromName(room)).fetch(fwd);
  } catch (err) {
    if (err instanceof Oops) return json({ error: err.message }, err.status);
    throw err;
  }
}
