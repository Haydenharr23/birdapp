// 👥 Friends, on this device: your account (settings.account), talking to the
// Worker (worker/src/friends.js), the stats you share, and gifts going in and
// out of your wallet. The rules are logic/Friends.js; the screen is
// scenes/FriendsScene.js.
//
// settings.account = { key, code, name, avatar, color, vip, cloud, savedAt, waiting }
//   (waiting: requests + gifts seen last time, for the 👥 badge; cloud: ☁️ cloud save is on)

import { getSettings, rawSave, setSetting } from "./Settings.js";
import { isSupporter } from "./Supporter.js";
import { importSave } from "./SaveBackup.js";
import { getWallet, isDevMode, saveWallet } from "./Points.js";
import { PAYMENTS_API } from "./WebPayments.js";
import { fullCollection, itemKey } from "./PetArt.js";
import { ownsPack } from "../../../BIRDSSEED/Owned.js";
import { lockUnearnedPackSecrets } from "../../../BIRDSSEED/Pack.js";
import { ALL_EGGS, MAGIC_EGG, grant } from "../logic/Collection.js";
import { DEV_PASSWORD, eggCount, giveEggs } from "../logic/Wallet.js";
import { APP_STORE } from "../Release.js";
import { GAME_BOARDS, isPackGift, parseKey } from "../logic/Friends.js";

// (the same Worker as payments; a dev server can point somewhere else: localStorage "friends-api")
const devApi = () => { try { return import.meta.env?.DEV ? localStorage.getItem("friends-api") : null; } catch { return null; } };
export const FRIENDS_API = devApi() || PAYMENTS_API;

export const account = () => getSettings().account ?? null;
const saveAccount = (patch) => setSetting("account", patch ? { ...(account() || {}), ...patch } : null);

/** Ask the Worker. Throws an Error with a message fit to show. */
async function api(route, body = {}, key = account()?.key) {
  let res;
  try {
    res = await fetch(`${FRIENDS_API}/friends/${route}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(key && { Authorization: `Bearer ${key}` }) },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Couldn't reach the server. Check your internet connection.");
  }
  let data = {};
  try { data = await res.json(); } catch { /* not JSON */ }
  if (!res.ok) {
    if (res.status === 401 && key && key === account()?.key) saveAccount(null); // (the account is gone: start fresh)
    const err = new Error(data.error || "Something went wrong. Try again in a moment.");
    err.status = res.status;
    throw err;
  }
  return data;
}

// ---------- what you share ----------

/** Your stats for the friends leaderboard. */
export function myStats() {
  const s = getSettings(), w = getWallet(), bs = s.birdsseed || {};
  const best = {
    retreat: s.retreatBest, flocking: s.flockingBest, colorflock: s.colorFlockBest,
    housetour: s.houseTourBest, birdination: s.birdinationBest,
    birdano: Math.max(0, ...Object.values(bs.best || {}).map((b) => b?.score || 0)),
  };
  const wins = { ...(s.gameWins || {}), birdano: bs.wins || 0 };
  const games = {};
  for (const b of GAME_BOARDS) games[b.id] = { wins: wins[b.id] || 0, best: best[b.id] || 0 };
  return { stars: w.earned || 0, birds: w.birds.length, pack: ownsPack(), supporter: isSupporter(), games };
}

function remember(me, key) {
  saveAccount({
    ...(key && { key }), code: me.code, name: me.name, avatar: me.avatar, color: me.color ?? null, vip: !!me.vip,
    ...(me.cloud && { cloud: !!me.cloud.pin, savedAt: me.cloud.savedAt }),
  });
  return me;
}

/** Make your account. */
export async function joinFriends(name) {
  const data = await api("join", { name, avatar: "heather", stats: myStats() }, null);
  return remember(data.me, data.key);
}

/** Bring an account to this device with its backup code. */
export async function restoreAccount(text) {
  const key = parseKey(text);
  if (!key) throw new Error("Backup codes are 20 letters and numbers.");
  const data = await api("me", { stats: myStats() }, key);
  return remember(data.me, key);
}

/** Change your name and/or picture (and send fresh stats). */
export async function updateProfile(fields) {
  const data = await api("me", { ...fields, stats: myStats() });
  return remember(data.me);
}

/** Everything for the 👥 screen: { me, friends, incoming, outgoing, gifts } (sends fresh stats first). */
export async function loadFriends() {
  await api("me", { stats: myStats() });
  const a = account();
  if (a?.cloud && Date.now() - (a.savedAt || 0) > CLOUD_EVERY) await cloudSave().catch(() => {}); // (☁️ keep the cloud copy fresh)
  let data = await api("list");
  if (!avatarOptions().some((o) => o.id === data.me.avatar)) { // (a picture you no longer have, or no longer may use)
    await api("me", { avatar: "heather", stats: myStats() });
    data = await api("list");
  }
  remember(data.me);
  saveAccount({ waiting: data.incoming.length + data.gifts.length });
  return data;
}

export const addFriend = (code) => api("add", { code });
export const answerFriend = (code, accept) => api("answer", { code, accept });
export const removeFriend = (code, block = false) => api("remove", { code, block });
export const reportFriend = (code) => api("report", { code });
export async function deleteAccount() {
  await api("delete");
  saveAccount(null);
}

// ---------- pictures ----------

/** The pictures you can use: default Heather and every secret bird you own (💛 supporters: every bird you own). */
export function avatarOptions() {
  const w = getWallet();
  const owned = new Set(w.birds), cheated = new Set(w.cheated || []);
  const mine = fullCollection().filter((i) => owned.has(i.id) && !cheated.has(i.id));
  const secrets = mine.filter((i) => i.tier === "secret");
  return [{ id: "heather", name: "Heather", key: "heather" }, ...secrets, ...(isSupporter() ? mine.filter((i) => i.tier !== "secret") : [])];
}

// ---------- ☁️ cloud save ----------

const CLOUD_EVERY = 10 * 60 * 1000; // (opening 👥 Friends saves again after this long)

/** Save this device's game to your account (pin: a 4-digit PIN, needed the first time). */
export async function cloudSave(pin = undefined) {
  let save = {};
  try { save = JSON.parse(rawSave() || "{}"); } catch { /* a damaged save: send what's there */ }
  delete save.account; // (the login stays on this device; a loaded save gets its own)
  const { savedAt } = await api("save", { save: JSON.stringify(save), ...(pin !== undefined && { pin: String(pin).trim() }) });
  saveAccount({ cloud: true, savedAt });
  return savedAt;
}

/** Load a cloud save with a friend code + PIN, in place of this device's game (the game restarts). */
export async function loadCloudSave(code, pin) {
  const data = await api("load", { code, pin: String(pin).trim() }, null);
  let save;
  try { save = JSON.parse(data.save); } catch { throw new Error("That cloud save is damaged."); }
  const me = data.me;
  save.account = { key: data.key, code: me.code, name: me.name, avatar: me.avatar, color: me.color ?? null, vip: !!me.vip, cloud: true, savedAt: me.cloud?.savedAt ?? Date.now() };
  importSave(save); // (reloads the game)
}

/** The texture for a player's picture (default Heather if it can't be shown here). */
export function avatarKey(scene, id) {
  if (!id || id === "heather") return "heather";
  const item = fullCollection({ all: true }).find((i) => i.id === id);
  const key = item ? itemKey(scene, item) : null;
  return key && key !== "secret-placeholder" ? key : "heather";
}

// ---------- gifts ----------

const EGG_LIST = [...ALL_EGGS, MAGIC_EGG];
export const eggInfo = (id) => EGG_LIST.find((e) => e.id === id) ?? { id, name: "Egg", emoji: "🥚" };
export const birdInfo = (id) => fullCollection({ all: true }).find((i) => i.id === id) ?? null;

/** Your eggs you could send this friend: [{ egg, count, locked }] (locked: pack eggs to a friend without the pack). */
export function giftableEggs(friend) {
  const w = getWallet();
  return Object.keys(w.eggs || {}).filter((id) => eggCount(w, id) > 0)
    .map((id) => ({ egg: eggInfo(id), count: eggCount(w, id), locked: isPackGift("egg", id) && !friend.stats?.pack }));
}

/** In dev mode (website only), gifts can be secret birds too. */
export const devGifts = () => isDevMode() && !APP_STORE;

/** Your birds you could send: everything you own except secret birds (earned; dev mode: them too), supporter-only birds and dev-mode cheats. */
export function giftableBirds(friend) {
  const w = getWallet();
  const owned = new Set(w.birds), cheated = new Set(w.cheated || []);
  const dev = devGifts();
  return fullCollection().filter((i) => owned.has(i.id) && (dev || (!cheated.has(i.id) && i.tier !== "secret")) && !i.supporterOnly)
    .map((item) => ({ item, count: Math.max(1, w.counts?.[item.id] || 1), locked: isPackGift("bird", item.id) && !friend.stats?.pack }));
}

/** Take a gift out of the wallet (false if you don't have it). */
function takeOut(w, { kind, item, n }) {
  if (kind === "egg") return eggCount(w, item) >= n ? giveEggs(w, item, -n) : null;
  if (!w.birds.includes(item)) return null;
  const count = Math.max(1, w.counts?.[item] || 1);
  if (count > 1) return { ...w, counts: { ...w.counts, [item]: count - 1 } }; // (a repeat: you keep the bird)
  const counts = { ...(w.counts || {}) };
  delete counts[item];
  return { ...w, birds: w.birds.filter((id) => id !== item), counts };
}
/** Put a gift into the wallet. */
function putIn(w, { kind, item, n }) {
  if (kind === "egg") return giveEggs(w, item, n);
  if (!w.birds.includes(item)) return grant(w, item).wallet;
  return { ...w, counts: { ...w.counts, [item]: Math.max(1, w.counts?.[item] || 1) + 1 } };
}

/** Send a gift: it leaves your collection now, and comes back if the server says no. */
export async function sendGift(friend, gift) {
  const out = takeOut(getWallet(), gift);
  if (!out) throw new Error("You don't have that any more.");
  saveWallet(out);
  try {
    const sent = await api("gift", { code: friend.code, ...gift, ...(devGifts() && { devKey: DEV_PASSWORD }) });
    lockUnearnedPackSecrets(); // (a Birdy Froot skin sent away: WILD BIRD TOUR locks again)
    return sent;
  } catch (err) {
    saveWallet(putIn(getWallet(), gift));
    throw err;
  }
}

/** Open a gift a friend sent: it goes into your collection. Returns it. */
export async function claimGift(gift) {
  const { gift: g } = await api("claim", { id: gift.id });
  saveWallet(putIn(getWallet(), g));
  const a = account();
  if (a?.waiting) saveAccount({ waiting: a.waiting - 1 });
  return g;
}
