// Friends: the rules shared by the game (ui/Friends.js, scenes/FriendsScene.js)
// and the Worker that stores accounts (worker/src/friends.js). Pure logic.
//
// An account needs no sign-in: the game makes one the first time you open
// 👥 Friends. You get a display name, a friend code to share (6 letters and
// digits, like K7Q2MX) and a secret backup code (20 characters) that is your
// login: type it on a new phone to bring the account over.
//
// ☁️ Cloud save: save your game to your account with a 4-digit PIN, then load it
// on any device with your friend code + PIN (5 wrong tries locks it for an hour).
//
// 💛 Supporters are VBPs (Very Birdportant Persons): any bird they own as their
// picture, a display name in any colour, a ⭐ by their name and a VBP badge
// that every friend sees.
//
// Gifts move a bird or egg from your collection to a friend's (you lose it).
// Secret birds can't be gifted (you earn those; dev mode on the website can), and the BIRDSSEED pack's
// birds and eggs only go to friends who own the pack.

import { BIRDSSEED_EGG, BIRDSSEED_SWAP_EGG, PACK_SECRETS, PACK_SKINS } from "../../../BIRDSSEED/PackData.js";
import { CASTLE_SKINS, OLD_CASTLE_EGG_IDS } from "../../../ONCEUPONASEED/PackData.js";
// Once Upon a Seed...'s skins are won in CastleCrawl: like secrets, they can't be gifted
const CASTLE_IDS = new Set(CASTLE_SKINS.map((s) => s.id));

export const NAME_MAX = 16;
export const CODE_LENGTH = 6;
export const KEY_LENGTH = 20;
// (no 0/O, 1/I/L: easy to read out and type)
export const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const GIFTS_PER_DAY = 20;
export const MAX_FRIENDS = 100;
export const MAX_EGGS_PER_GIFT = 10;
export const SAVE_MAX = 1_000_000; // characters of save data
export const PIN_TRIES = 5;
export const PIN_LOCK_MS = 60 * 60 * 1000;
export const VBP = "VBP (Very Birdportant Person)";

// Words a display name can't contain (checked with spaces, punctuation and look-alike digits removed)
const BLOCKED = [
  "fuck", "shit", "bitch", "cunt", "dick", "cock", "pussy", "penis", "vagina", "whore", "slut", "nigg", "fag",
  "retard", "rape", "porn", "nazi", "hitler", "bastard", "asshole", "twat", "wank",
];
// …except inside these (bird names first: this is a bird game)
const SAFE = ["cockatiel", "cockatoo", "peacock", "woodcock", "shuttlecock", "grape", "drape", "scrape", "dickcissel", "dickens"];
const LOOKALIKE = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", 8: "b", "@": "a", $: "s", "!": "i" };

/** A display name you can use, or { error } saying why not. */
export function cleanName(text) {
  const name = String(text ?? "")
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f<>]/g, "") // control/invisible characters, < >
    .replace(/\s+/g, " ")
    .trim();
  if (!name) return { error: "Type a name first." };
  if ([...name].length > NAME_MAX) return { error: `Names are ${NAME_MAX} characters at most.` };
  if (/https?:|www\.|\.(com|net|org|io|gg|me)\b|@\w/i.test(name)) return { error: "Names can't be links or handles." };
  let plain = [...name.toLowerCase()].map((c) => LOOKALIKE[c] ?? c).join("").replace(/[^a-z]/g, "");
  for (const w of SAFE) plain = plain.replaceAll(w, "_");
  if (BLOCKED.some((w) => plain.includes(w))) return { error: "Let's pick a friendlier name." };
  return { name };
}

/** Is this an avatar you can show: default Heather or a secret bird's id (supporters: any bird's id)? */
export const isAvatarId = (id, { supporter = false } = {}) => id === "heather"
  || /^secret:[a-z0-9:'_-]{1,60}$/i.test(String(id ?? ""))
  || (supporter && /^[a-z0-9:'_.-]{1,80}$/i.test(String(id ?? "")));

/** "#A1b2C3" → "#a1b2c3" (a name colour), or null. */
export const cleanColor = (text) => (/^#[0-9a-f]{6}$/i.test(String(text ?? "").trim()) ? String(text).trim().toLowerCase() : null);

/** Is this a 4-digit cloud save PIN? */
export const isPin = (text) => /^\d{4}$/.test(String(text ?? "").trim());

/** "k7q2-mx " → "K7Q2MX", or null if it can't be a friend code. */
export function parseCode(text) {
  const code = String(text ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  return code.length === CODE_LENGTH && [...code].every((c) => CODE_CHARS.includes(c)) ? code : null;
}

/** A typed backup code → the key (20 characters), or null. */
export function parseKey(text) {
  const key = String(text ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  return key.length === KEY_LENGTH && [...key].every((c) => CODE_CHARS.includes(c)) ? key : null;
}

/** The backup code as you'd read it: ABCDE-FGHJK-MNPQR-STUVW */
export const formatKey = (key) => String(key ?? "").match(/.{1,5}/g)?.join("-") ?? "";

// ---------- the leaderboard ----------

// The per-game boards: the games with a best score show it; the rest count wins.
export const GAME_BOARDS = [
  { id: "nest", title: "Nesting", stat: "wins" },
  { id: "birddoku", title: "Birddoku", stat: "wins" },
  { id: "preening", title: "Preening", stat: "wins" },
  { id: "roundup", title: "Cage Round Up", stat: "wins" },
  { id: "seedrush", title: "Seed Rush", stat: "wins" },
  { id: "bubble", title: "Bubble Bird Pop", stat: "wins" },
  { id: "retreat", title: "Retreat", stat: "best", unit: "m" },
  { id: "flocking", title: "Flocking", stat: "best", unit: " streak" },
  { id: "colorflock", title: "Color Flock", stat: "best", unit: " waves" },
  { id: "housetour", title: "House Tour", stat: "best", unit: " pts" },
  { id: "birdination", title: "Birdination", stat: "best", unit: " pts" },
  { id: "birditaire", title: "Birditaire", stat: "wins" },
  { id: "birdano", title: "Grand Birdano", stat: "best", unit: " pts", pack: true },
];
const BOARD_IDS = new Set(GAME_BOARDS.map((b) => b.id));
const count = (n) => Math.max(0, Math.min(1e9, Math.floor(Number(n) || 0)));

/** The most bird ids a player shares (their whole Aviary, for a friend's 🐦 Birds). */
export const MAX_SHARED_BIRDS = 5000;
const BIRD_ID = /^[\w:.'\-]{1,80}$/;
/** A shared bird list, cleaned: unique ids that look like ids (null: none was sent). */
export function cleanBirdList(list) {
  if (!Array.isArray(list)) return null;
  return [...new Set(list.filter((id) => typeof id === "string" && BIRD_ID.test(id)))].slice(0, MAX_SHARED_BIRDS);
}

/** The stats a player shares with friends, cleaned (anything unknown is dropped). owned: their bird ids, if sent. */
export function cleanStats(stats) {
  const s = stats && typeof stats === "object" ? stats : {};
  const games = {};
  for (const [id, g] of Object.entries(s.games && typeof s.games === "object" ? s.games : {})) {
    if (BOARD_IDS.has(id) && g && typeof g === "object") games[id] = { wins: count(g.wins), best: count(g.best) };
  }
  const owned = cleanBirdList(s.owned);
  return { stars: count(s.stars), birds: count(s.birds), pack: !!s.pack, supporter: !!s.supporter, games, ...(owned && { owned }) };
}

/** One player's number on a board ("stars", "birds" or a game's id). */
export function boardValue(player, board) {
  const s = player?.stats ?? {};
  if (board === "stars" || board === "birds") return s[board] ?? 0;
  const game = GAME_BOARDS.find((b) => b.id === board);
  return game ? s.games?.[board]?.[game.stat] ?? 0 : 0;
}

/** Players sorted for a board, best first (ties by name), each with its rank (ties share one). */
export function rankPlayers(players, board) {
  const sorted = [...players].sort((a, b) => boardValue(b, board) - boardValue(a, board) || String(a.name).localeCompare(String(b.name)));
  let rank = 0, last = null;
  return sorted.map((p, i) => {
    const v = boardValue(p, board);
    if (v !== last) { rank = i + 1; last = v; }
    return { ...p, rank, value: v };
  });
}

// ---------- gifts ----------

const PACK_BIRDS = new Set([...PACK_SKINS, ...PACK_SECRETS].map((s) => s.id));
/** Is this gift BIRDSSEED pack content (only for friends who own the pack)? */
export const isPackGift = (kind, item) => (kind === "egg" ? item === BIRDSSEED_EGG.id || item === BIRDSSEED_SWAP_EGG.id : PACK_BIRDS.has(item));

/** A gift the server will take: { kind, item, n }, or { error }. dev: dev mode (secret birds allowed). */
export function cleanGift({ kind, item, n = 1 } = {}, { dev = false } = {}) {
  const id = String(item ?? "");
  if (kind === "egg") {
    const k = Math.floor(Number(n));
    if (!/^[a-z0-9:_-]{1,60}$/i.test(id)) return { error: "That isn't an egg." };
    if (!(k >= 1 && k <= MAX_EGGS_PER_GIFT)) return { error: `Send 1 to ${MAX_EGGS_PER_GIFT} eggs at a time.` };
    if (OLD_CASTLE_EGG_IDS.includes(id)) return { error: "That isn't an egg." }; // (the castle pack's old eggs, gone now)
    return { kind, item: id, n: k };
  }
  if (kind === "bird") {
    if (!/^[a-z0-9:'_.-]{1,80}$/i.test(id)) return { error: "That isn't a bird." };
    if (id.startsWith("secret:") && !dev) return { error: "Secret birds can't be gifted: they're earned." };
    if (CASTLE_IDS.has(id) && !dev) return { error: "CastleCrawl skins can't be gifted: they're won in the castle." };
    return { kind, item: id, n: 1 };
  }
  return { error: "Gifts are birds or eggs." };
}

// ---------- 🟢 online ----------

/** Seen this recently = online now (the game checks in every minute while it's open). */
export const ONLINE_MS = 3 * 60 * 1000;
export const isOnline = (seen, now = Date.now()) => !!seen && now - seen < ONLINE_MS;
/** "Online now", "Online 5 minutes ago", "Online 3 hours ago", "Online yesterday", "Online 4 days ago"… */
export function lastOnline(seen, now = Date.now()) {
  if (!seen) return "Not online yet";
  if (isOnline(seen, now)) return "Online now";
  const min = Math.floor((now - seen) / 60000), hr = Math.floor(min / 60), day = Math.floor(hr / 24);
  const ago = (n, unit) => `Online ${n} ${unit}${n === 1 ? "" : "s"} ago`;
  if (min < 60) return ago(min, "minute");
  if (hr < 24) return ago(hr, "hour");
  if (day === 1) return "Online yesterday";
  if (day < 30) return ago(day, "day");
  return day < 365 ? ago(Math.floor(day / 30), "month") : "Online over a year ago";
}
