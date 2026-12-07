// Daily puzzles: every game has one a day. Pure logic, no Phaser.
//
//   • The puzzle is the game at a hard setting (DAILY_SETTINGS) with the
//     random numbers seeded from the date, so the day's board is the same
//     each time it's dealt and changes at midnight.
//   • One try a day. Finish it without running out of hearts — mistakes
//     along the way are fine — and you get that game's bird egg
//     (DAILY_EGGS) for the Incubator; "random" = any bird's egg.

import { BIRD_EGGS } from "./Collection.js";

export const DAILY_EGGS = {
  birditaire: "bird-butterfly",
  flocking: "bird-puffin",
  roundup: "bird-heather",
  birdination: "bird-pearl",
  nest: "bird-canariana",
  bubble: "bird-wednesday",
  seedrush: "bird-herbie",
  retreat: "bird-maysilee",
  colorflock: "bird-treetrunks",
  housetour: "bird-espresso",
  birddoku: "random",
  preening: "random",
};

/** The settings each daily puzzle plays with (they win over your own while it's on). */
export const DAILY_SETTINGS = {
  nest: { nestLevel: "cockatiel" },
  birddoku: { birddokuSize: 9 },
  preening: { preeningSize: 9 },
  roundup: { roundupLevel: "cockatiel" },
  seedrush: { seedRushLevel: 3 },
  bubble: { bubbleLevel: 3 },
  retreat: { retreatMode: "story", retreatLevel: "hard" },
  flocking: { flockingLevel: "hard" },
  colorflock: { colorFlockLevel: "hard" },
  housetour: { houseTourLevel: "hard" },
  birdination: { birdinationLevel: "hard" },
  birditaire: { birditaireDraw: 3 },
};

/** Today's date as "YYYY-MM-DD" (local time). */
export function dayKey(date = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

/** A number from a string (FNV-1a). */
export function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** A seeded Math.random stand-in (mulberry32). */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The random numbers for one game's puzzle on one day. */
export const dailyRandom = (game, day = dayKey()) => seededRandom(hash(`${day}:${game}`));

/** Today's record, starting fresh on a new day. record = { day, tried: [games], won: [games] } */
export function dailyRecord(saved, day = dayKey()) {
  return saved?.day === day ? { day, tried: [...(saved.tried || [])], won: [...(saved.won || [])] } : { day, tried: [], won: [] };
}

/** Which egg a daily win gives (a random bird's egg for "random" games). */
export function dailyEgg(game, random = Math.random) {
  const id = DAILY_EGGS[game];
  if (id !== "random") return id;
  return BIRD_EGGS[Math.floor(random() * BIRD_EGGS.length) % BIRD_EGGS.length].id;
}
