// Easy / Normal / Hard for the games that don't already have levels
// (Retreat, Flocking, Color Flock, House Tour, Birdination). Pure logic.
// Each game's own file says what a level changes; harder levels pay more ★
// (a win's payout tier: Easy 1, Normal 2, Hard 3).

export const LEVELS = ["easy", "normal", "hard"];
export const LEVEL_NAMES = { easy: "Easy", normal: "Normal", hard: "Hard" };

export function levelOf(value) {
  return LEVELS.includes(value) ? value : "normal";
}

/** Pick by level: pick("hard", { easy: 1, normal: 2, hard: 3 }) → 3. */
export function byLevel(level, table) {
  return table[levelOf(level)];
}

export const tierOf = (level) => byLevel(level, { easy: 1, normal: 2, hard: 3 });
