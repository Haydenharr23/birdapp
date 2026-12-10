// 👥 Friends: the shared rules (logic/Friends.js) and the Worker's /friends/… routes
// (worker/src/friends.js) on a real SQLite database standing in for Cloudflare D1.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { handleFriends } from "../worker/src/friends.js";
import * as F from "../src/game/logic/Friends.js";

// ---------- a tiny D1 on node:sqlite ----------
function fakeD1() {
  const db = new DatabaseSync(":memory:");
  const dir = new URL("../worker/migrations/", import.meta.url);
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) db.exec(readFileSync(new URL(f, dir), "utf8"));
  const statement = (sql, args = []) => ({
    bind: (...a) => statement(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
  });
  return {
    db,
    prepare: (sql) => statement(sql),
    batch: async (list) => { const out = []; for (const s of list) out.push(await s.run()); return out; },
  };
}

function server() {
  const env = { DB: fakeD1() };
  const call = async (route, body = {}, key = null) => {
    const req = new Request(`https://pay.example/friends/${route}`, {
      method: "POST", body: JSON.stringify(body),
      headers: { "Content-Type": "application/json", ...(key && { Authorization: `Bearer ${key}` }) },
    });
    const res = await handleFriends(req, env, {}, `/friends/${route}`);
    return { status: res.status, ...(await res.json()) };
  };
  return { env, call };
}
async function player(call, name, stats = {}) {
  const r = await call("join", { name, stats });
  assert.equal(r.status, 200, r.error);
  return { key: r.key, code: r.me.code, name };
}
async function befriend(call, a, b) {
  await call("add", { code: b.code }, a.key);
  return call("answer", { code: a.code, accept: true }, b.key);
}

// ---------- the rules ----------

test("friends: display names are cleaned, capped and kept friendly", () => {
  assert.deepEqual(F.cleanName("  Bird   Lover  "), { name: "Bird Lover" });
  assert.ok(F.cleanName("").error);
  assert.ok(F.cleanName("x".repeat(F.NAME_MAX + 1)).error);
  assert.ok(F.cleanName("www.spam.com").error);
  assert.ok(F.cleanName("sh1t head").error); // (look-alike digits)
  assert.ok(F.cleanName("F.U.C.K").error); // (punctuation between letters)
  assert.deepEqual(F.cleanName("Cockatiel Fan"), { name: "Cockatiel Fan" }); // (bird names are fine)
  assert.deepEqual(F.cleanName("Peacock"), { name: "Peacock" });
  assert.equal(F.cleanName("<b>Pearl</b>").name, "bPearl/b"); // (no < >)
});

test("friends: codes and backup keys parse forgivingly", () => {
  assert.equal(F.parseCode(" k7q2-mx "), "K7Q2MX");
  assert.equal(F.parseCode("K7Q2M"), null);
  assert.equal(F.parseCode("K7Q2M0"), null); // (no 0: it looks like O)
  const key = "ABCDEFGHJKMNPQRSTUVW";
  assert.equal(F.formatKey(key), "ABCDE-FGHJK-MNPQR-STUVW");
  assert.equal(F.parseKey("abcde fghjk-mnpqr stuvw"), key);
  assert.equal(F.parseKey("ABCDE"), null);
});

test("friends: avatars are default Heather or a secret bird", () => {
  assert.ok(F.isAvatarId("heather"));
  assert.ok(F.isAvatarId("secret:bs-birddela"));
  assert.ok(!F.isAvatarId("pet:heather:heather:rare"));
  assert.ok(F.isAvatarId("pet:heather:heather:rare", { supporter: true })); // (supporters: any bird)
  assert.equal(F.cleanColor("#A1B2C3"), "#a1b2c3");
  assert.equal(F.cleanColor("red"), null);
  assert.ok(F.isPin("0427") && !F.isPin("427") && !F.isPin("abcd"));
  assert.ok(!F.isAvatarId("javascript:alert(1)"));
});

test("friends: stats are cleaned, and boards rank them (ties share a place)", () => {
  const s = F.cleanStats({ stars: "120.7", birds: -4, pack: 1, games: { retreat: { best: 900, wins: 2 }, hacked: { best: 1e12 } }, extra: "x" });
  assert.deepEqual(s, { stars: 120, birds: 0, pack: true, supporter: false, games: { retreat: { wins: 2, best: 900 } } });
  const players = [
    { name: "B", stats: { stars: 50, games: { retreat: { best: 10 } } } },
    { name: "A", stats: { stars: 50, games: { retreat: { best: 30 } } } },
    { name: "C", stats: { stars: 80, games: {} } },
  ];
  assert.deepEqual(F.rankPlayers(players, "stars").map((p) => [p.name, p.rank]), [["C", 1], ["A", 2], ["B", 2]]);
  assert.deepEqual(F.rankPlayers(players, "retreat").map((p) => [p.name, p.value]), [["A", 30], ["B", 10], ["C", 0]]);
  assert.equal(F.boardValue(players[0], "nest"), 0);
});

test("friends: a shared bird list keeps only unique, id-shaped strings", () => {
  assert.deepEqual(F.cleanStats({ owned: ["pet:heather:batther:rare", "pet:heather:batther:rare", "secret:ca-doin-time", 5, "<script>", "x".repeat(81)] }).owned,
    ["pet:heather:batther:rare", "secret:ca-doin-time"]);
  assert.equal(F.cleanBirdList("nope"), null);
  assert.equal(F.cleanBirdList(Array.from({ length: F.MAX_SHARED_BIRDS + 50 }, (_, i) => `b${i}`)).length, F.MAX_SHARED_BIRDS);
});

test("friends server: a friend's birds go only to friends, never in the friends list", async () => {
  const { call } = server();
  const a = await player(call, "Ann", { stars: 5, owned: ["robin", "pet:heather:batther:rare"] });
  const b = await player(call, "Bo", { stars: 9 });
  const c = await player(call, "Cy");
  assert.equal((await call("birds", { code: a.code }, b.key)).status, 403); // (not friends yet)
  await befriend(call, a, b);
  const seen = await call("birds", { code: a.code }, b.key);
  assert.equal(seen.status, 200);
  assert.deepEqual(seen.owned, ["robin", "pet:heather:batther:rare"]);
  assert.equal(seen.stats.stars, 5);
  assert.equal((await call("birds", { code: b.code }, a.key)).owned, null); // (Bo's version doesn't share them)
  const list = await call("list", {}, b.key);
  assert.ok(!("owned" in list.friends[0].stats)); // (the list stays small)
  assert.equal((await call("birds", { code: a.code }, c.key)).status, 403);
});

test("friends: 🟢 online within 3 minutes, then how long ago", () => {
  const now = 1_000_000_000_000, m = 60000;
  assert.ok(F.isOnline(now - 2 * m, now) && !F.isOnline(now - 4 * m, now) && !F.isOnline(null, now));
  assert.equal(F.lastOnline(now - m, now), "Online now");
  assert.equal(F.lastOnline(now - 5 * m, now), "Online 5 minutes ago");
  assert.equal(F.lastOnline(now - 61 * m, now), "Online 1 hour ago");
  assert.equal(F.lastOnline(now - 30 * 60 * m, now), "Online yesterday");
  assert.equal(F.lastOnline(now - 4 * 24 * 60 * m, now), "Online 4 days ago");
  assert.equal(F.lastOnline(null, now), "Not online yet");
});

test("friends server: any signed-in call (or a ping) marks you seen", async () => {
  const { call, env } = server();
  const a = await player(call, "Ann"), b = await player(call, "Bo");
  await befriend(call, a, b);
  env.DB.db.prepare("UPDATE players SET seen = 5 WHERE code = ?").run(a.code);
  assert.equal((await call("ping", {}, a.key)).ok, true);
  const seen = (await call("list", {}, b.key)).friends[0].seen;
  assert.ok(Date.now() - seen < 5000);
});

test("friends: gifts are a bird or 1–10 eggs, never a secret; pack gifts are spotted", () => {
  assert.deepEqual(F.cleanGift({ kind: "egg", item: "golden", n: 3 }), { kind: "egg", item: "golden", n: 3 });
  assert.ok(F.cleanGift({ kind: "egg", item: "golden", n: 11 }).error);
  assert.ok(F.cleanGift({ kind: "bird", item: "secret:bs-birddela" }).error);
  assert.deepEqual(F.cleanGift({ kind: "bird", item: "secret:heather" }, { dev: true }), { kind: "bird", item: "secret:heather", n: 1 });
  assert.deepEqual(F.cleanGift({ kind: "bird", item: "pet:heather:heather:rare", n: 5 }).n, 1);
  assert.ok(F.cleanGift({ kind: "points", item: "x" }).error);
  assert.ok(F.isPackGift("egg", "birdsseed"));
  assert.ok(F.isPackGift("bird", "pet:birda:birda:rare"));
  assert.ok(!F.isPackGift("bird", "pet:heather:heather:rare"));
});

// ---------- the server ----------

test("friends server: join makes an account; the key signs you in and restores it", async () => {
  const { env, call } = server();
  const r = await call("join", { name: "Hayden", avatar: "secret:bs-birddela", stats: { stars: 10 } });
  assert.equal(r.status, 200);
  assert.equal(r.key.length, F.KEY_LENGTH);
  assert.ok(F.parseCode(r.me.code));
  assert.equal(r.me.avatar, "secret:bs-birddela");
  assert.equal(r.me.stats.stars, 10);
  // only a hash of the key is stored
  assert.ok(!JSON.stringify(env.DB.db.prepare("SELECT * FROM players").all()).includes(r.key));
  const back = await call("me", {}, r.key.toLowerCase()); // (a new phone, typed in lower case)
  assert.equal(back.me.code, r.me.code);
  assert.equal((await call("me", {}, "ABCDEFGHJKMNPQRSTUVW")).status, 401);
  assert.equal((await call("list")).status, 401);
  assert.ok((await call("join", { name: "" })).error);
});

test("friends server: requests, accepting, and what each side sees", async () => {
  const { call } = server();
  const a = await player(call, "Ana", { stars: 5 });
  const b = await player(call, "Ben", { stars: 9 });
  assert.equal((await call("add", { code: a.code }, a.key)).status, 400); // (yourself)
  assert.equal((await call("add", { code: "ZZZZZZ" }, a.key)).status, 404);
  assert.equal((await call("add", { code: b.code }, a.key)).status, "requested");
  let la = await call("list", {}, a.key), lb = await call("list", {}, b.key);
  assert.deepEqual(la.outgoing.map((p) => p.name), ["Ben"]);
  assert.deepEqual(lb.incoming.map((p) => p.name), ["Ana"]);
  assert.equal(lb.incoming[0].stats, undefined); // (no stats until you're friends)
  assert.equal((await call("answer", { code: a.code, accept: true }, b.key)).status, "friends");
  la = await call("list", {}, a.key); lb = await call("list", {}, b.key);
  assert.deepEqual(la.friends.map((p) => [p.name, p.stats.stars]), [["Ben", 9]]);
  assert.deepEqual(lb.friends.map((p) => p.name), ["Ana"]);
  assert.equal(la.outgoing.length + lb.incoming.length, 0);
});

test("friends server: adding someone who already asked you makes you friends", async () => {
  const { call } = server();
  const a = await player(call, "Ana"), b = await player(call, "Ben");
  await call("add", { code: b.code }, a.key);
  assert.equal((await call("add", { code: a.code }, b.key)).status, "friends");
});

test("friends server: remove, decline, block and report", async () => {
  const { env, call } = server();
  const a = await player(call, "Ana"), b = await player(call, "Ben");
  await befriend(call, a, b);
  await call("remove", { code: b.code }, a.key);
  assert.equal((await call("list", {}, b.key)).friends.length, 0);
  // declining
  await call("add", { code: b.code }, a.key);
  assert.equal((await call("answer", { code: a.code, accept: false }, b.key)).status, "declined");
  assert.equal((await call("list", {}, a.key)).outgoing.length, 0);
  // blocked: Ana's requests look sent but never reach Ben
  await call("remove", { code: a.code, block: true }, b.key);
  assert.equal((await call("add", { code: b.code }, a.key)).status, "requested");
  assert.equal((await call("list", {}, b.key)).incoming.length, 0);
  // a report is kept for review and blocks them
  const c = await player(call, "Cal");
  await call("add", { code: b.code }, c.key);
  await call("report", { code: c.code }, b.key);
  assert.deepEqual(env.DB.db.prepare("SELECT name FROM reports").all().map((r) => r.name), ["Cal"]);
  assert.equal((await call("list", {}, b.key)).incoming.length, 0);
});

test("friends server: only dev mode can gift a secret bird", async () => {
  const { call } = server();
  const a = await player(call, "Ana", { pack: true }), b = await player(call, "Ben", { pack: false });
  await befriend(call, a, b);
  assert.match((await call("gift", { code: b.code, kind: "bird", item: "secret:heather", devKey: "nope" }, a.key)).error, /Secret/);
  assert.equal((await call("gift", { code: b.code, kind: "bird", item: "secret:heather", devKey: "canegress" }, a.key)).status, 200);
  assert.deepEqual((await call("list", {}, b.key)).gifts.map((g) => g.item), ["secret:heather"]);
});

test("friends server: gifts go to friends, open once, and respect the pack and the daily limit", async () => {
  const { call } = server();
  const a = await player(call, "Ana", { pack: true }), b = await player(call, "Ben", { pack: false });
  assert.equal((await call("gift", { code: b.code, kind: "egg", item: "golden" }, a.key)).status, 400); // (not friends yet)
  await befriend(call, a, b);
  const sent = await call("gift", { code: b.code, kind: "egg", item: "golden", n: 2 }, a.key);
  assert.equal(sent.status, 200);
  assert.match((await call("gift", { code: b.code, kind: "egg", item: "birdsseed" }, a.key)).error, /BIRDSSEED/);
  assert.match((await call("gift", { code: b.code, kind: "bird", item: "secret:bs-birddela" }, a.key)).error, /Secret/);
  const inbox = (await call("list", {}, b.key)).gifts;
  assert.deepEqual(inbox.map((g) => [g.kind, g.item, g.n, g.from.name]), [["egg", "golden", 2, "Ana"]]);
  assert.equal((await call("claim", { id: inbox[0].id }, a.key)).status, 409); // (not Ana's to open)
  assert.deepEqual((await call("claim", { id: inbox[0].id }, b.key)).gift, { kind: "egg", item: "golden", n: 2 });
  assert.equal((await call("claim", { id: inbox[0].id }, b.key)).status, 409); // (only once)
  assert.equal((await call("list", {}, b.key)).gifts.length, 0);
  // once Ben has the pack, BIRDSSEED gifts can go to him
  await call("me", { stats: { pack: true } }, b.key);
  assert.equal((await call("gift", { code: b.code, kind: "egg", item: "birdsseed" }, a.key)).status, 200);
  for (let i = 2; i < F.GIFTS_PER_DAY; i++) await call("gift", { code: b.code, kind: "egg", item: "speckled" }, a.key);
  assert.equal((await call("gift", { code: b.code, kind: "egg", item: "speckled" }, a.key)).status, 429);
});

test("friends server: profile updates, and deleting an account removes everything", async () => {
  const { env, call } = server();
  const a = await player(call, "Ana"), b = await player(call, "Ben");
  await befriend(call, a, b);
  assert.ok((await call("me", { name: "f u c k" }, a.key)).error);
  const r = await call("me", { name: "Ana B", avatar: "nope", stats: { stars: 77 } }, a.key);
  assert.deepEqual([r.me.name, r.me.avatar, r.me.stats.stars], ["Ana B", "heather", 77]);
  await call("gift", { code: b.code, kind: "egg", item: "golden" }, a.key);
  assert.equal((await call("delete", {}, a.key)).ok, true);
  assert.equal((await call("me", {}, a.key)).status, 401);
  assert.equal((await call("list", {}, b.key)).friends.length, 0);
  assert.equal((await call("list", {}, b.key)).gifts.length, 0);
  assert.equal(env.DB.db.prepare("SELECT COUNT(*) AS n FROM players").get().n, 1);
});

test("friends server: without a database it says so instead of failing", async () => {
  const res = await handleFriends(new Request("https://x/friends/list", { method: "POST" }), {}, {}, "/friends/list");
  assert.equal(res.status, 503);
  assert.equal(await handleFriends(new Request("https://x/friends/nope", { method: "POST" }), {}, {}, "/friends/nope"), null);
});

test("friends server: ☁️ cloud save needs a PIN, then loads anywhere with friend code + PIN", async () => {
  const { call } = server();
  const a = await player(call, "Ana");
  const save = JSON.stringify({ wallet: { birds: ["cardinal"] }, retreatBest: 500 });
  assert.match((await call("save", { save }, a.key)).error, /PIN/); // (the first save needs one)
  assert.ok((await call("save", { save, pin: "12" }, a.key)).error);
  assert.ok((await call("save", { save, pin: "0427" }, a.key)).savedAt);
  assert.equal((await call("me", {}, a.key)).me.cloud.pin, true);
  assert.ok((await call("save", { save: save + " " }, a.key)).savedAt); // (later saves keep the PIN)
  // loading on a new phone
  assert.equal((await call("load", { code: "ZZZZZZ", pin: "0427" })).status, 404);
  const wrong = await call("load", { code: a.code, pin: "1111" });
  assert.equal(wrong.status, 403);
  assert.match(wrong.error, /4 tries left/);
  const ok = await call("load", { code: a.code, pin: "0427" });
  assert.equal(ok.save, save + " ");
  assert.equal(ok.me.name, "Ana");
  // the new phone has its own key; the old one still works
  assert.equal((await call("me", {}, ok.key)).me.code, a.code);
  assert.equal((await call("me", {}, a.key)).me.code, a.code);
  // the save never comes back in friend lists
  const b = await player(call, "Ben");
  await befriend(call, a, b);
  assert.ok(!JSON.stringify(await call("list", {}, b.key)).includes("retreatBest"));
});

test("friends server: ☁️ syncing pulls newer copies and refuses a save built on an old one", async () => {
  const { call } = server();
  const a = await player(call, "Ana");
  const first = await call("save", { save: '{"n":1}', pin: "0427" }, a.key);
  const phone2 = (await call("load", { code: a.code, pin: "0427" })).key;
  // nothing newer than what you have
  const none = await call("pull", { since: first.savedAt }, phone2);
  assert.equal(none.save, undefined);
  assert.equal(none.savedAt, first.savedAt);
  // phone 2 saves on top of the latest copy
  const second = await call("save", { save: '{"n":2}', base: first.savedAt }, phone2);
  assert.ok(second.savedAt > first.savedAt && !second.conflict);
  // phone 1 still had the first copy: refused, and handed the newer one to merge
  const stale = await call("save", { save: '{"n":3}', base: first.savedAt }, a.key);
  assert.equal(stale.conflict, true);
  assert.equal(stale.save, '{"n":2}');
  assert.equal(stale.savedAt, second.savedAt);
  // and a pull from the old time brings it too
  assert.equal((await call("pull", { since: first.savedAt }, a.key)).save, '{"n":2}');
});

test("friends server: 5 wrong PINs lock loading for an hour", async () => {
  const { env, call } = server();
  const a = await player(call, "Ana");
  await call("save", { save: "{}", pin: "0427" }, a.key);
  for (let i = 0; i < F.PIN_TRIES - 1; i++) assert.equal((await call("load", { code: a.code, pin: "9999" })).status, 403);
  assert.match((await call("load", { code: a.code, pin: "9999" })).error, /an hour/);
  assert.equal((await call("load", { code: a.code, pin: "0427" })).status, 429); // (even the right PIN, for now)
  env.DB.db.prepare("UPDATE players SET pin_locked = 0").run();
  assert.equal((await call("load", { code: a.code, pin: "0427" })).status, 200);
});

test("friends server: 💛 supporters get any bird as their picture, a name colour and the VBP flag", async () => {
  const { call } = server();
  const a = await player(call, "Ana", { supporter: true }), b = await player(call, "Ben", { supporter: false });
  await befriend(call, a, b);
  const r = await call("me", { avatar: "cardinal", color: "#FF00AA" }, a.key);
  assert.deepEqual([r.me.avatar, r.me.color, r.me.vip], ["cardinal", "#ff00aa", true]);
  const seen = (await call("list", {}, b.key)).friends[0];
  assert.deepEqual([seen.avatar, seen.color, seen.vip], ["cardinal", "#ff00aa", true]);
  // not a supporter: Heather or a secret bird, and no colour
  const n = await call("me", { avatar: "cardinal", color: "#ff00aa" }, b.key);
  assert.deepEqual([n.me.avatar, n.me.color, n.me.vip], ["heather", null, false]);
  assert.equal((await call("me", { avatar: "secret:bs-birddela" }, b.key)).me.avatar, "secret:bs-birddela");
  // gifts and requests show the sender's VBP too
  await call("gift", { code: b.code, kind: "egg", item: "golden" }, a.key);
  assert.equal((await call("list", {}, b.key)).gifts[0].from.vip, true);
});
