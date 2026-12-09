// Central game state — the single source of truth. The renderer only draws it.

import { BERRY_TYPE, PIECE_TYPES, clearAndRefill, countType, createRandomBoard, isBoardFull } from "./Board.js";
import { applyMove } from "./MovementRules.js";
import { countTsCovered, generateBuildCombo, generateCombos, matchesAt, scoreMatch } from "./Combos.js";
import { createWind, tickWind, windOnCombo, windOnMove } from "./WindSystem.js";
import { BERRIES_PER_GAME, BERRY_DROP_BY, DEFAULT_MOVE_MODE, WIND_ENABLED, getDifficulty } from "../config.js";

/** Combos on a strawberry (in total) before Canariana comes for one (Baldnary). */
export const BERRY_USES = 3;
/** …and even then she only comes this often (each strawberry combo from then on): she used to come every time. */
export const BERRY_CALL_CHANCE = 0.4;
/** A strawberry combo she doesn't come for: she drops you some seeds instead (bonus points). */
export const SEED_BONUS = 2;
/**
 * Strawberries are the board's unmovable wildcards, used up by one combo each.
 * Every game gets 3 or 4 (BERRIES_PER_GAME): the board starts with a few, and
 * the rest fall from the top, one each after random combos within the first
 * BERRY_DROP_BY (berryDrops: the combo numbers they fall after).
 */
export function planBerryDrops(onBoard, random = Math.random) {
  const [lo, hi] = BERRIES_PER_GAME;
  const total = lo + Math.floor(random() * (hi - lo + 1));
  const slots = Array.from({ length: BERRY_DROP_BY }, (_, i) => i + 1);
  const drops = [];
  for (let k = 0; k < Math.min(total - onBoard, slots.length); k++) drops.push(slots.splice(Math.floor(random() * slots.length), 1)[0]);
  return drops.sort((a, b) => a - b);
}

export function createGameState(
  board = createRandomBoard(),
  combos = generateCombos(board),
  random = Math.random,
  difficultyId = undefined
) {
  const difficulty = getDifficulty(difficultyId);
  return {
    difficulty, // { id, bird, level, target, scoring } — see DIFFICULTIES in config.js
    board,
    combos, // the tray — every matched combo is replaced by a new one
    score: 0, // 1 per combo + 1 per T it covered
    turn: 0, // number of moves made
    selected: null, // { x, y } or null
    status: "playing", // "playing" | "won" | "lost"
    moveMode: DEFAULT_MOVE_MODE, // "swap" | "shove"
    wind: createWind(),
    windEnabled: WIND_ENABLED,
    random, // used for new pieces and new combos
    spawnCount: 0, // gives every new piece a unique id
    comboCount: combos.length, // gives every new combo a unique id
    placed: 0, // combos matched so far
    // Baldnary (always on in Nesting, even once you have her): the BERRY_USES-th
    // combo on a strawberry (in total) calls Canariana. Off: it never does.
    berryUses: 0,
    berryTrigger: true,
    berryDrops: planBerryDrops(countType(board, BERRY_TYPE), random), // combo numbers a strawberry falls in after
  };
}

/**
 * Try a move (swap or shove, depending on state.moveMode). Returns true if it
 * happened. On success the board is replaced, the turn advances, the
 * selection clears, and the wind's calm timer resets.
 */
export function makeMove(state, x, y, direction) {
  if (state.status !== "playing") return false;
  const next = applyMove(state.board, x, y, direction, state.moveMode);
  if (!next) return false;
  if (!isBoardFull(next)) {
    // Should be impossible — fail loudly rather than corrupt the game.
    throw new Error("Move left the board without exactly 25 pieces");
  }
  state.board = next;
  state.turn += 1;
  state.selected = null;
  windOnMove(state.wind);
  return true;
}

/**
 * Try to place a combo with its top-left block at (x, y).
 * If it matches:
 *  - points: 1 per square in the combo, plus 1 bonus for every T it covers
 *  - the matched pieces disappear (strawberries too: each is used up), pieces above fall, new
 *    pieces fill from the top
 *  - the combo is replaced in the tray by a brand-new combo to build
 *  - the wind calms down completely
 *  - reaching the difficulty's target score wins the game
 *
 * Returns null if it didn't match, otherwise
 * { cells, points, tBonus, seeds, removed, spawned, slot, replacement, onBerry, berryUses, berryEaten }
 * describing what changed.
 */
export function placeCombo(state, comboId, x, y) {
  if (state.status !== "playing") return null;
  const slot = state.combos.findIndex((c) => c.id === comboId);
  const combo = state.combos[slot];
  if (!combo || !matchesAt(state.board, combo, x, y)) return null;

  const points = scoreMatch(state.board, combo, x, y, state.difficulty.scoring);
  const tBonus = countTsCovered(state.board, combo, x, y);
  const cells = combo.cells.map((c) => ({ x: x + c.dx, y: y + c.dy }));

  // Strawberries: wildcards, used up (cleared like any matched piece). While
  // berryTrigger is on, the BERRY_USES-th combo on one (in total) calls Canariana (berryEaten)
  const onBerry = cells.some((c) => state.board.cells[c.y][c.x].type === BERRY_TYPE);
  if (onBerry && state.berryTrigger) state.berryUses += 1;
  const berryEaten = onBerry && state.berryTrigger && state.berryUses >= BERRY_USES && state.random() < BERRY_CALL_CHANCE;
  const seeds = onBerry && !berryEaten ? SEED_BONUS : 0; // (Canariana's seeds instead)
  state.placed += 1;

  const makePiece = () => ({ id: `n${++state.spawnCount}`, type: PIECE_TYPES[Math.floor(state.random() * PIECE_TYPES.length)] });
  const { board, removed, spawned } = clearAndRefill(state.board, cells, makePiece);
  if (!isBoardFull(board)) throw new Error("Refill left the board without exactly 25 pieces");
  // a planned strawberry falls in from the top with the new pieces
  while (state.berryDrops?.[0] <= state.placed) {
    state.berryDrops.shift();
    const plain = spawned.filter((s) => s.piece.type !== BERRY_TYPE);
    if (plain.length) plain[Math.floor(state.random() * plain.length)].piece.type = BERRY_TYPE;
  }

  state.board = board;
  state.selected = null;
  state.score += points + seeds;
  windOnCombo(state.wind);
  if (state.score >= state.difficulty.target) state.status = "won";

  const replacement = { id: `c${++state.comboCount}`, ...generateBuildCombo(board, { random: state.random }) };
  state.combos[slot] = replacement;

  return { cells, points, tBonus, seeds, removed, spawned, slot, replacement, onBerry, berryUses: state.berryUses, berryEaten };
}

/**
 * The player dropped a combo on the board where it doesn't match.
 * Costs the difficulty's missPenalty (score never goes below 0) — or, on a
 * hardcore bird (endOnMistake), ends the game right there.
 * Returns how many points were actually lost.
 */
export function missCombo(state) {
  if (state.status !== "playing") return 0;
  if (state.difficulty.endOnMistake) {
    state.status = "lost";
    return 0;
  }
  const lost = Math.min(state.difficulty.missPenalty ?? 0, state.score);
  state.score -= lost;
  return lost;
}

/**
 * Advance time by dtMs (called every frame). Returns the wind event, if any.
 * When the wind blows the nest away, the game is lost.
 */
export function tickGame(state, dtMs) {
  if (state.status !== "playing" || !state.windEnabled) return null;
  const event = tickWind(state.wind, dtMs);
  if (event === "blown") state.status = "lost";
  return event;
}

/** Turn the wind on/off (for testing). Turning it either way resets it to calm. */
export function setWindEnabled(state, enabled) {
  state.windEnabled = enabled;
  state.wind = createWind();
}
