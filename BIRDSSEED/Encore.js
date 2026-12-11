// BIRDSSEED, ENCORE! and the Fantastic Flock (BIRDSSEED/DebutScene.js): the
// rules, as plain logic (no Phaser), so the Node tests can check them.
//
//   • Every bird fights with its type from SCP: H1128's battle (logic/Battle.js):
//     water → fire → earth → air → water, strong = 2× damage, the other way ½×.
//     Birds that battle doesn't know (commons, the pack's birds) get a type
//     that never changes (steadyRandomType).
//   • Rarer birds hit harder: POWER (common the least, secret the most).
//   • Magic is the type's colour, except Birdon's (yellow) and Bird'dela's /
//     Birdcole's (hot pink, like the gauntlet).
//   • Shuffle: five random birds from the ones you own, against an Espresso.
//   • The six Super BIRDSSEED members can't be picked: they're the ones
//     asking for help.

import { POWER, TYPES, TYPE_INFO, effectiveness, steadyRandomType, typeOfItem } from "../src/game/logic/Battle.js";
import { BIRDCOLE, BIRDDELA, DEBUT_IDS, ENCORE_TEAM, GAUNTLET_PINK, MEMBERS } from "./PackData.js";

const hex = (c) => `#${c.toString(16).padStart(6, "0")}`;
const TIER_ORDER = { secret: 0, legendary: 1, rare: 2, uncommon: 3, common: 4 };

/** A bird's type here: its battle type, else a steady random one (every bird gets one). */
export const encoreType = (item) => typeOfItem(item) ?? steadyRandomType(item?.bird ?? item?.name ?? item?.id ?? "bird");

/** A bird's magic: { color, css, magic } (the colour of its shots and button). */
export function magicOf(item, type = encoreType(item)) {
  if (item?.id === BIRDDELA || item?.id === BIRDCOLE) return GAUNTLET_PINK;
  if (item?.bird === "Birdon") return MEMBERS.Birdon;
  const c = TYPE_INFO[type]?.color ?? 0xffffff;
  return { color: c, css: hex(c), magic: (TYPE_INFO[type]?.name ?? "").toLowerCase() };
}

/** How hard one shot hits: the bird's tier power × how its type does against the villain's (null = no type: 1×). */
export const encoreDamage = (tier, type, villainType) => (POWER[tier] ?? 1) * (villainType ? effectiveness(type, villainType) : 1);

/** The birds you can pick: owned, not one of the Super BIRDSSEED members; rarest first. */
export const encorePool = (items, owned = []) => items
  .filter((i) => owned.includes(i.id) && !DEBUT_IDS.includes(i.id) && !i.supporterOnly)
  .sort((a, b) => (TIER_ORDER[a.tier] ?? 5) - (TIER_ORDER[b.tier] ?? 5));

/**
 * Shuffle: five random birds from the pool, and an Espresso to fight (one you own if you can,
 * else any non-secret Espresso, else null: the scene uses plain Espresso). Returns { team, villain }.
 */
export function shuffleCast(pool, items = pool, random = Math.random) {
  const espressos = pool.filter((i) => i.bird === "Espresso");
  const anyEspresso = items.filter((i) => i.bird === "Espresso" && i.tier !== "secret");
  const from = espressos.length ? espressos : anyEspresso;
  const villain = from.length ? from[Math.floor(random() * from.length) % from.length] : null;
  const rest = pool.filter((i) => i !== villain);
  for (let k = rest.length - 1; k > 0; k--) {
    const j = Math.floor(random() * (k + 1));
    [rest[k], rest[j]] = [rest[j], rest[k]];
  }
  return { team: rest.slice(0, ENCORE_TEAM), villain };
}

/** Does this team set off Bird'dela's turn (and the Fantastic Flock)? */
export const hasBirddela = (team) => team.some((i) => i?.id === BIRDDELA);
/** The Fantastic Flock: the team without Bird'dela (four birds). */
export const fantasticFlock = (team) => team.filter((i) => i?.id !== BIRDDELA).slice(0, 4);
/** Super Bird'dela's next type: any of the four but the one she has. */
export const nextType = (now, random = Math.random) => {
  const others = TYPES.filter((t) => t !== now);
  return others[Math.floor(random() * others.length) % others.length];
};
