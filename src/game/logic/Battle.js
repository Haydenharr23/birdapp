// SCP: H1128's battle: your birds against Hateful Heather, turn by turn.
// Pure logic, no Phaser.
//
//   • Every bird's type comes from which bird it is (BIRD_TYPES): Maysilee and
//     TreeTrunks are EARTH; Pearl, Wednesday and Butterfly AIR; Heather,
//     Espresso and Canariana FIRE; Herbie and Puffin WATER. Secrets that
//     aren't a pet bird have their own (SECRET_TYPES), and any new one gets a
//     random type that never changes (steadyRandomType).
//   • Types go round in a circle, each strong against the next:
//     water → fire → earth → air → water. Strong = double damage, the other
//     way round = half.
//   • Rarer birds hit harder and take more: uncommon < rare < legendary <
//     secret (the strongest by far). Any uncommon, rare, legendary or secret
//     look of a pet bird can join your team (battlePool).
//   • Hateful Heather is her own type, HATEFUL. Her mood shifts every turn
//     into one of the four types (you see which): pick the bird that's strong
//     against her mood, or swap to one (swapping uses your turn).

export const TYPES = ["water", "fire", "earth", "air"];
export const TYPE_INFO = {
  water: { name: "Water", emoji: "💧", color: 0x3a8ae8 },
  fire: { name: "Fire", emoji: "🔥", color: 0xe8642a },
  earth: { name: "Earth", emoji: "🌿", color: 0x4ab85a },
  air: { name: "Air", emoji: "🌪", color: 0xb8c4d0 },
  hateful: { name: "Hateful", emoji: "😡", color: 0xc4121a },
};
const BEATS = { water: "fire", fire: "earth", earth: "air", air: "water" };
export const POWER = { common: 1.12, uncommon: 1.3, rare: 1.55, legendary: 1.9, secret: 2.6 };
export const BOSS_HP = 380;
export const MOVES = {
  water: "Tidal Splash", fire: "Ember Peck", earth: "Seed Storm", air: "Gale Flap",
};

/** Damage multiplier for an attack of type `a` on type `d`. */
export function effectiveness(a, d) {
  if (BEATS[a] === d) return 2;
  if (BEATS[d] === a) return 0.5;
  return 1;
}

/** Each pet bird's type (a look, a secret or a duo takes its first bird's: "Heather and Puffin" is fire). */
export const BIRD_TYPES = {
  Maysilee: "earth", TreeTrunks: "earth",
  Pearl: "air", Wednesday: "air", Butterfly: "air",
  Heather: "fire", Espresso: "fire", Canariana: "fire",
  Herbie: "water", Puffin: "water",
};
export const typeOfBird = (bird) => BIRD_TYPES[bird] ?? null;
/** Secrets that aren't one of the pet birds (their `bird` is their own name). */
export const SECRET_TYPES = { Birdrielle: "fire", Lorikeet: "air", Birdmantha: "earth", Feather: "fire", Egg: "water" };

/** A random type that's always the same for the same name (for future secrets that aren't a pet bird). */
export function steadyRandomType(name) {
  let h = 2166136261;
  for (const ch of String(name)) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
  return TYPES[h % TYPES.length];
}

/** A collection item's type: its pet bird's, else its own (SECRET_TYPES), else a steady random one for a secret; null = can't battle. */
export function typeOfItem(item) {
  return typeOfBird(item.bird) ?? SECRET_TYPES[item.bird]
    ?? (item.tier === "secret" ? steadyRandomType(item.bird ?? item.id) : null);
}
/** The tiers you can battle with: no common birds (they have no type). */
export const BATTLE_TIERS = ["uncommon", "rare", "legendary", "secret"];
/** The birds you can pick for your team (pure): owned, a battle tier, with a type (every secret has one); strongest first. */
export const battlePool = (items, owned) => items
  .filter((i) => owned.includes(i.id) && BATTLE_TIERS.includes(i.tier) && typeOfItem(i) && !i.supporterOnly)
  .sort((a, b) => (POWER[b.tier] ?? 1) - (POWER[a.tier] ?? 1));

/** A battler from a collection item: { name, type, tier, maxHp, hp, power }. */
export function makeFighter({ name, type, tier }) {
  const power = POWER[tier] ?? 1;
  const maxHp = Math.round(55 + 45 * power);
  return { name, type, tier, power, maxHp, hp: maxHp };
}

export function createBattle(team, random = Math.random) {
  return { random, team, active: 0, boss: { hp: BOSS_HP, maxHp: BOSS_HP, mood: TYPES[Math.floor(random() * 4)] }, turn: 1, status: "playing", guarding: false };
}

/**
 * Your move: "attack" (your type's move), "peck" (plain, always 1×, a little
 * weaker) or ["swap", index]. Then Hateful Heather strikes back and her mood
 * shifts. Returns a list of events for the screen to play out.
 */
export function playTurn(st, move) {
  const ev = [];
  if (st.status !== "playing") return ev;
  const me = st.team[st.active];
  if (Array.isArray(move) && move[0] === "swap") {
    const to = move[1];
    if (to === st.active || !st.team[to] || st.team[to].hp <= 0) return ev;
    st.active = to;
    ev.push({ kind: "swap", to, name: st.team[to].name });
  } else {
    const special = move === "attack";
    const mult = special ? effectiveness(me.type, st.boss.mood) : 1;
    const base = special ? 18 : 13;
    const dmg = Math.max(1, Math.round(base * me.power * mult * (0.85 + st.random() * 0.3)));
    st.boss.hp = Math.max(0, st.boss.hp - dmg);
    ev.push({ kind: "hit", who: "boss", dmg, mult, move: special ? MOVES[me.type] : "Peck", by: me.name });
    if (st.boss.hp <= 0) { st.status = "won"; ev.push({ kind: "won" }); return ev; }
  }
  // her turn: a hateful glare in her current mood
  const target = st.team[st.active];
  const mult = effectiveness(st.boss.mood, target.type);
  const dmg = Math.max(1, Math.round((17 + st.turn * 0.9) * mult * (0.85 + st.random() * 0.3)));
  target.hp = Math.max(0, target.hp - dmg);
  ev.push({ kind: "hit", who: "you", dmg, mult, move: `Hateful ${TYPE_INFO[st.boss.mood].name} Glare`, by: "Hateful Heather" });
  if (target.hp <= 0) {
    ev.push({ kind: "faint", name: target.name });
    const next = st.team.findIndex((f) => f.hp > 0);
    if (next < 0) { st.status = "lost"; ev.push({ kind: "lost" }); return ev; }
    st.active = next;
    ev.push({ kind: "swap", to: next, name: st.team[next].name, forced: true });
  }
  // her mood shifts
  let mood;
  do mood = TYPES[Math.floor(st.random() * 4)]; while (mood === st.boss.mood);
  st.boss.mood = mood;
  st.turn += 1;
  ev.push({ kind: "mood", mood });
  return ev;
}
