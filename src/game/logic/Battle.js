// SCP: H1128's battle: your birds against Hateful Heather, turn by turn.
// Pure logic, no Phaser.
//
//   • Every bird has a type from its colours: blue (and purple) birds are
//     WATER, yellow, orange and red birds FIRE, green birds EARTH, and white,
//     grey (and black) birds AIR (ui: typeFromPixels).
//   • Types go round in a circle, each strong against the next:
//     water → fire → earth → air → water. Strong = double damage, the other
//     way round = half.
//   • Rarer birds hit harder and take more: common < uncommon < rare <
//     legendary < secret (the strongest by far).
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

/**
 * The type of a bird from its pixels: data = RGBA bytes (canvas ImageData.data).
 * Mostly unsaturated → air; otherwise the average hue of its colourful pixels.
 */
export function typeFromPixels(data) {
  let colourful = 0, total = 0, sx = 0, sy = 0;
  for (let i = 0; i < data.length; i += 16) {
    if (data[i + 3] < 128) continue;
    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    total++;
    const sat = max === 0 ? 0 : (max - min) / max;
    if (sat < 0.3 || max < 0.2) continue;
    colourful++;
    let h;
    if (max === r) h = ((g - b) / (max - min)) % 6;
    else if (max === g) h = (b - r) / (max - min) + 2;
    else h = (r - g) / (max - min) + 4;
    const a = (h / 6) * Math.PI * 2;
    sx += Math.cos(a) * sat; sy += Math.sin(a) * sat;
  }
  if (!total || colourful / total < 0.5) return "air"; // (a grey bird with a bright face is still grey)
  let hue = (Math.atan2(sy, sx) * 180) / Math.PI;
  if (hue < 0) hue += 360;
  if (hue < 70 || hue >= 330) return "fire";
  if (hue < 170) return "earth";
  return "water"; // blues and purples
}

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
