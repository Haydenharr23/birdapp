// Central game state — the single source of truth. The renderer only draws it.

import { BERRY_TYPE, FIXED_TYPE, PIECE_TYPES, clearAndRefill, countType, createRandomBoard, isBoardFull } from "./Board.js";
import { applyMove } from "./MovementRules.js";
import { countTsCovered, generateBuildCombo, generateCombos, matchesAt, scoreMatch } from "./Combos.js";
import { createWind, tickWind, windOnCombo, windOnMove } from "./WindSystem.js";
import { DEFAULT_MOVE_MODE, T_SPAWN_CHANCE, WIND_ENABLED, getDifficulty, tLimits } from "../config.js";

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
    // The strawberry: after `berryAt` matches one strawberry drops in (once a
    // game; null = never). `berryStreak` counts matches in a row that used it.
    berryAt: null,
    berrySpawned: false,
    berryStreak: 0,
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
 *  - the matched pieces (T's included) disappear, pieces above fall, new
 *    pieces fill from the top
 *  - the combo is replaced in the tray by a brand-new combo to build
 *  - the wind calms down completely
 *  - reaching the difficulty's target score wins the game
 *
 * Returns null if it didn't match, otherwise
 * { cells, points, tBonus, removed, spawned, slot, replacement, onBerry, berryStreak, berryTrio }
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

  // The strawberry stays on the board when a combo uses it — until the third
  // match in a row on it, which eats it (and calls Canariana: berryTrio)
  const onBerry = cells.find((c) => state.board.cells[c.y][c.x].type === BERRY_TYPE);
  const berryOnBoard = countType(state.board, BERRY_TYPE) > 0;
  if (berryOnBoard) state.berryStreak = onBerry ? state.berryStreak + 1 : 0;
  const berryTrio = !!onBerry && state.berryStreak >= 3;
  if (berryTrio) state.berryStreak = 0;
  const toClear = onBerry && !berryTrio ? cells.filter((c) => c !== onBerry) : cells;
  state.placed += 1;
  let berryDue = state.berryAt != null && !state.berrySpawned && state.placed >= state.berryAt;

  // New pieces: occasionally a T, but never more than the board's T limit at once
  const maxT = tLimits(state.board.size).max;
  let tOnBoard = countType(state.board, FIXED_TYPE) - tBonus; // T's left after clearing
  const makePiece = () => {
    if (berryDue) {
      berryDue = false;
      state.berrySpawned = true;
      return { id: `n${++state.spawnCount}`, type: BERRY_TYPE };
    }
    let type = PIECE_TYPES[Math.floor(state.random() * PIECE_TYPES.length)];
    if (tOnBoard < maxT && state.random() < T_SPAWN_CHANCE) {
      type = FIXED_TYPE;
      tOnBoard += 1;
    }
    return { id: `n${++state.spawnCount}`, type };
  };
  const { board, removed, spawned } = clearAndRefill(state.board, toClear, makePiece);
  if (!isBoardFull(board)) throw new Error("Refill left the board without exactly 25 pieces");

  state.board = board;
  state.selected = null;
  state.score += points;
  windOnCombo(state.wind);
  if (state.score >= state.difficulty.target) state.status = "won";

  const replacement = { id: `c${++state.comboCount}`, ...generateBuildCombo(board, { random: state.random }) };
  state.combos[slot] = replacement;

  return { cells, points, tBonus, removed, spawned, slot, replacement, onBerry: !!onBerry, berryStreak: state.berryStreak, berryTrio };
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
