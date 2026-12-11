// The four difficulties, named after Nest Building's birds: Canary,
// Parakeet, Cockatiel and Cockatoo (hardcore: one life, no mistakes). Used by the
// games that don't have their own level list (Retreat, Flocking, Color Flock,
// House Tour, Birdination). Pure logic. Each game's own file says what a
// level changes; harder levels pay more ★ (a win's payout tier 1–4).
// (Internal ids stay easy / normal / hard / hardcore so saved settings keep working.)

export const LEVELS = ["easy", "normal", "hard", "hardcore"];
export const LEVEL_NAMES = { easy: "Canary", normal: "Parakeet", hard: "Cockatiel", hardcore: "Cockatoo" };
export const LEVEL_COLORS = { easy: 0x8cc66d, normal: 0xf2a93b, hard: 0xf2d16b, hardcore: 0xe0735a };

export function levelOf(value) {
  return LEVELS.includes(value) ? value : "normal";
}

/** Pick by level: byLevel("hard", { easy: 1, normal: 2, hard: 3 }) → 3. A table without `hardcore` uses `hard`. */
export function byLevel(level, table) {
  const l = levelOf(level);
  return table[l] ?? (l === "hardcore" ? table.hard : undefined);
}

export const tierOf = (level) => byLevel(level, { easy: 1, normal: 2, hard: 3, hardcore: 4 });
export const isHardcore = (level) => level === "hardcore";

/** Seed Rush and Bubble Bird Pop number their levels 1–4: the same four birds. */
export const NUMBERED = { 1: "easy", 2: "normal", 3: "hard", 4: "hardcore" };
export const numberedName = (n) => LEVEL_NAMES[NUMBERED[n]] ?? `Level ${n}`;
