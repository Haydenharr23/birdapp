// Flocking — a visual-tracking shell game. Pure logic, no Phaser.
//
// A grid of bushes (3×3 to 6×6, by difficulty). Some birds hop into bushes, then
// the bushes shuffle: pairs swap places, several pairs at once in later rounds.
// Then find the bushes the birds are hiding in.
//
// Bushes have a logical id that never changes (and the birds stay with their
// bush); `pos[id]` is the cell the bush is in right now. Swapping only changes
// positions, so where a bird ended up is always known exactly.

export const LIVES = 3;
export const ROUNDS_TO_WIN = 10;
export const COLUMN_LABELS = "ABCDEF";

/** How big, how many birds, how many swaps and how fast, for a round. */
// Each difficulty has its own board size, like Nest Building: Canary 3×3,
// Parakeet 4×4, Cockatiel 5×5, Cockatoo 6×6 (and one life). Canary has fewer,
// slower swaps, Cockatiel and Cockatoo more and faster ones. Canary and Parakeet
// hide one bird at a time; the hardest two build up to 4.
export const FLOCK_LEVELS = {
  easy: { swaps: 0.7, ms: 1.35, maxBirds: 1, size: 3 },
  normal: { swaps: 1, ms: 1, maxBirds: 1, size: 4 },
  hard: { swaps: 1.35, ms: 0.75, maxBirds: 4, size: 5 },
  hardcore: { swaps: 1.5, ms: 0.65, maxBirds: 4, size: 6, lives: 1 },
};
export const livesFor = (level) => (FLOCK_LEVELS[level] ?? FLOCK_LEVELS.normal).lives ?? LIVES;

export function roundConfig(round, level = "normal") {
  const L = FLOCK_LEVELS[level] ?? FLOCK_LEVELS.normal;
  const size = L.size;
  const birds = Math.min(L.maxBirds, 1 + Math.floor((round - 1) / 2.5));
  const swaps = Math.max(3, Math.round((4 + Math.floor(round * 1.4)) * L.swaps)); // shuffle steps
  const pairs = round <= 3 ? 1 : round <= 7 ? 2 : 3; // pairs swapping at the same time
  const swapMs = Math.round(Math.max(260, 640 - round * 36) * L.ms); // how long one swap takes
  return { round, size, birds, swaps, pairs, swapMs };
}

export function createGame({ random = Math.random, level = "normal" } = {}) {
  const st = { random, level, round: 0, lives: livesFor(level), streak: 0, bestStreak: 0, status: "playing" };
  startRound(st, 1);
  return st;
}

/** Set up round n: fresh bushes, hide the birds, plan the shuffle. */
export function startRound(st, n) {
  const cfg = roundConfig(n, st.level);
  const cells = cfg.size * cfg.size;
  st.round = n;
  st.cfg = cfg;
  st.size = cfg.size;
  st.pos = Array.from({ length: cells }, (_, id) => id); // bush id → cell
  // Birds hide in random bushes
  const ids = shuffled(st.random, [...Array(cells).keys()]);
  st.birdBushes = new Set(ids.slice(0, cfg.birds));
  st.found = new Set();
  st.searched = new Set(); // empty bushes already picked this round
  st.missedThisRound = false;
  st.phase = "reveal"; // reveal → shuffle → guess → done
  st.plan = planShuffle(st.random, cells, cfg.swaps, cfg.pairs, [...st.birdBushes]); // (bush id = its starting cell)
  st.step = 0;
  return st;
}

function shuffled(random, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * A list of steps; each step is a list of disjoint [cellA, cellB] swaps.
 * birdCells: where the birds start. Birds always move: every step swaps a
 * bird's bush (taking turns), and any bird that would end up back where it
 * started gets one more swap at the end.
 */
export function planShuffle(random, cells, steps, pairs, birdCells = []) {
  const plan = [];
  const at = [...birdCells]; // where each bird's bush is now
  const apply = (step) => {
    for (const [a, b] of step) for (let i = 0; i < at.length; i++) {
      if (at[i] === a) at[i] = b; else if (at[i] === b) at[i] = a;
    }
  };
  const swapWithBird = (i) => {
    const empty = [...Array(cells).keys()].filter((c) => !at.includes(c) && c !== birdCells[i]);
    const other = shuffled(random, empty.length ? empty : [...Array(cells).keys()].filter((c) => c !== at[i]))[0];
    return [at[i], other];
  };
  for (let s = 0; s < steps; s++) {
    const step = at.length ? [swapWithBird(s % at.length)] : [];
    const used = new Set(step.flat());
    const order = shuffled(random, [...Array(cells).keys()].filter((c) => !used.has(c)));
    while (step.length < pairs && order.length >= 2) step.push([order.pop(), order.pop()]);
    apply(step);
    plan.push(step);
  }
  for (let pass = 0; pass < 5; pass++) {
    const still = at.findIndex((cell, i) => cell === birdCells[i]);
    if (still < 0) break;
    const step = [swapWithBird(still)];
    apply(step);
    plan.push(step);
  }
  return plan;
}

/** Which bush is in a cell. */
export function bushAt(st, cell) {
  return st.pos.indexOf(cell);
}

/** Do the next shuffle step. Returns the moves [{ id, from, to }] (or null when done). */
export function shuffleStep(st) {
  if (st.phase === "reveal") st.phase = "shuffle";
  if (st.step >= st.plan.length) {
    st.phase = "guess";
    return null;
  }
  const moves = [];
  for (const [a, b] of st.plan[st.step]) {
    const ia = bushAt(st, a);
    const ib = bushAt(st, b);
    st.pos[ia] = b;
    st.pos[ib] = a;
    moves.push({ id: ia, from: a, to: b }, { id: ib, from: b, to: a });
  }
  st.step += 1;
  if (st.step >= st.plan.length) st.phase = "guess";
  return moves;
}

/** Skip straight to the end of the shuffle (tests / impatient players). */
export function finishShuffle(st) {
  while (shuffleStep(st));
}

/** The cells the birds are in right now. */
export function birdCells(st) {
  return [...st.birdBushes].map((id) => st.pos[id]);
}

/**
 * Pick a cell. Returns { result: "bird" | "empty" | "ignored", id, roundDone, lost, won }.
 */
export function guess(st, cell) {
  const out = { result: "ignored", id: -1, roundDone: false, lost: false, won: false };
  if (st.phase !== "guess" || st.status !== "playing") return out;
  const id = bushAt(st, cell);
  if (id < 0 || st.found.has(id) || st.searched.has(id)) return out;
  out.id = id;
  st.tapped = true;
  if (st.birdBushes.has(id)) {
    st.found.add(id);
    out.result = "bird";
    if (st.found.size === st.birdBushes.size) {
      out.roundDone = true;
      st.phase = "done";
      st.streak = st.missedThisRound ? 0 : st.streak + 1;
      st.bestStreak = Math.max(st.bestStreak, st.streak);
      if (st.round >= ROUNDS_TO_WIN) {
        st.status = "won";
        out.won = true;
      }
    }
  } else {
    st.searched.add(id);
    out.result = "empty";
    st.missedThisRound = true;
    st.streak = 0;
    st.lives -= 1;
    if (st.lives <= 0) {
      st.status = "lost";
      st.phase = "done";
      out.lost = true;
    }
  }
  return out;
}

// Waiting too long to pick costs a heart. Refuse to pick anything all game and
// lose every heart that way, and the flock leaves Puffin behind (the Lovin secret).
export const IDLE_MS = 12000;

/** The player sat out the guess for IDLE_MS. Returns { lost, lonely } (lonely: never tapped all game). */
export function idleOut(st) {
  const out = { lost: false, lonely: false };
  if (st.phase !== "guess" || st.status !== "playing") return out;
  st.missedThisRound = true;
  st.streak = 0;
  st.lives -= 1;
  if (st.lives <= 0) {
    st.status = "lost";
    st.phase = "done";
    out.lost = true;
    out.lonely = !st.tapped;
  }
  return out;
}

/** "B3"-style name for a cell. */
export function cellName(st, cell) {
  return `${COLUMN_LABELS[cell % st.size]}${Math.floor(cell / st.size) + 1}`;
}
