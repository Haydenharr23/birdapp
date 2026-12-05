import test from "node:test";
import assert from "node:assert/strict";
import { createBoard } from "../src/game/logic/Board.js";
import { createGameState, makeMove, placeCombo, setWindEnabled, tickGame } from "../src/game/logic/GameState.js";
import { CALM_LIMIT_MS, SHAKE_LIMIT_MS } from "../src/game/config.js";

const board = () =>
  createBoard(["LXVVV", "VVVVV", "VVVVV", "VVVVV", "VVVVV"].map((r) => r.split("")));
const oneCellCombo = (type) => ({ id: "c", cells: [{ dx: 0, dy: 0, type }] });

test("15s without a move starts the shaking", () => {
  const state = createGameState(board(), [oneCellCombo("O")]);
  assert.equal(tickGame(state, CALM_LIMIT_MS - 1), null);
  assert.equal(state.wind.phase, "calm");
  assert.equal(tickGame(state, 1), "startShaking");
  assert.equal(state.wind.phase, "shaking");
});

test("a move before the shaking resets the 15s", () => {
  const state = createGameState(board(), [oneCellCombo("O")]);
  tickGame(state, CALM_LIMIT_MS - 100);
  assert.ok(makeMove(state, 0, 0, "right"));
  tickGame(state, CALM_LIMIT_MS - 100);
  assert.equal(state.wind.phase, "calm");
});

test("10s of shaking without placing a combo ends the game", () => {
  const state = createGameState(board(), [oneCellCombo("O")]);
  tickGame(state, CALM_LIMIT_MS);
  assert.ok(makeMove(state, 0, 0, "right")); // moving doesn't stop the shaking
  assert.equal(state.wind.phase, "shaking");
  tickGame(state, SHAKE_LIMIT_MS - 1);
  assert.equal(state.status, "playing");
  assert.equal(tickGame(state, 1), "blown");
  assert.equal(state.status, "lost");
  assert.equal(makeMove(state, 1, 0, "right"), false); // game over, no more moves
});

test("placing a combo calms the wind and resets the timer", () => {
  const state = createGameState(board(), [oneCellCombo("L")]);
  tickGame(state, CALM_LIMIT_MS + SHAKE_LIMIT_MS - 1); // shaking, 1ms from losing
  assert.ok(placeCombo(state, "c", 0, 0));
  assert.equal(state.wind.phase, "calm");
  assert.equal(state.wind.idleMs, 0);
  tickGame(state, CALM_LIMIT_MS - 1);
  assert.equal(state.status, "playing");
});

test("with the wind turned off, nothing happens no matter how long you wait", () => {
  const state = createGameState(board(), [oneCellCombo("O")]);
  setWindEnabled(state, false);
  tickGame(state, 10 * 60 * 1000);
  assert.equal(state.wind.phase, "calm");
  assert.equal(state.status, "playing");
});
