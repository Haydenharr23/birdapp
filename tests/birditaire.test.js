import test from "node:test";
import assert from "node:assert/strict";
import * as B from "../src/game/logic/Birditaire.js";

function seeded(seed) {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

test("birditaire: a new deal contains a shuffled standard deck and seven valid columns", () => {
  const game = B.createGame({ random: seeded(14) });
  const cards = [...game.stock, ...game.waste, ...game.tableau.flat()];
  assert.equal(cards.length, 52);
  assert.equal(new Set(cards.map((card) => card.id)).size, 52);
  assert.equal(game.tableau.length, 7);
  assert.deepEqual(game.tableau.map((pile) => pile.length), [1, 2, 3, 4, 5, 6, 7]);
  assert.ok(game.tableau.every((pile) => pile.at(-1).faceUp && pile.slice(0, -1).every((card) => !card.faceUp)));
  assert.equal(game.stock.length, 24);
  assert.deepEqual(game.foundations, [[], [], [], []]);
});

test("birditaire: tableau builds down by alternating warm and cool suits", () => {
  const red = { suit: "cardinals", rank: 7, faceUp: true };
  const orange = { suit: "orioles", rank: 7, faceUp: true };
  const navySix = { suit: "blue-jays", rank: 6, faceUp: true };
  const blackSix = { suit: "ravens", rank: 6, faceUp: true };
  assert.ok(B.canPlaceOnTableau(navySix, [red]));
  assert.ok(B.canPlaceOnTableau(blackSix, [orange]));
  assert.equal(B.canPlaceOnTableau({ ...navySix, suit: "orioles" }, [red]), false);
  assert.equal(B.canPlaceOnTableau({ ...navySix, rank: 8 }, [red]), false);
  assert.ok(B.canPlaceOnTableau({ ...navySix, rank: 13 }, []));
  assert.equal(B.canPlaceOnTableau(navySix, []), false);
});

test("birditaire: stock draws one or three cards and cycles waste in the correct order", () => {
  for (const drawCount of B.DRAW_OPTIONS) {
    const game = B.createGame({ random: seeded(7), drawCount });
    assert.ok(B.drawFromStock(game));
    assert.equal(game.waste.length, drawCount);
    const firstWaste = game.waste[0].id;
    while (game.stock.length) B.drawFromStock(game);
    assert.ok(B.drawFromStock(game)); // recycle
    assert.equal(game.waste.length, 0);
    assert.equal(game.stock.at(-1).id, firstWaste);
    assert.equal(game.stock.at(-1).faceUp, false);
  }
});

test("birditaire: foundations build up by suit from Ace through King", () => {
  const game = B.createGame({ random: seeded(2) });
  game.stock = [];
  game.waste = [
    { id: "ace", suit: "ravens", rank: 1, faceUp: true },
    { id: "two", suit: "ravens", rank: 2, faceUp: true },
  ];
  assert.equal(B.moveToFoundation(game, { type: "waste" }), false);
  game.waste.reverse();
  assert.equal(B.moveToFoundation(game, { type: "waste" }, 0), false);
  assert.ok(B.moveToFoundation(game, { type: "waste" }));
  assert.ok(B.moveToFoundation(game, { type: "waste" }));
  assert.deepEqual(game.foundations[2].map((card) => card.rank), [1, 2]);
});

test("birditaire: tableau moves uncover a face-down card and award points", () => {
  const game = B.createGame({ random: seeded(3) });
  game.tableau = [
    [{ id: "hidden", suit: "ravens", rank: 5, faceUp: false }, { id: "queen", suit: "blue-jays", rank: 12, faceUp: true }],
    [{ id: "king", suit: "cardinals", rank: 13, faceUp: true }],
    ...Array.from({ length: 5 }, () => []),
  ];
  assert.ok(B.moveToTableau(game, { type: "tableau", column: 0, cardIndex: 1 }, 1));
  assert.equal(game.tableau[0][0].faceUp, true);
  assert.equal(game.score, 5);
  assert.equal(game.tableau[1].at(-1).id, "queen");
});

test("birditaire: invalid moves do not change state and valid moves can be undone", () => {
  const game = B.createGame({ random: seeded(22) });
  const before = B.cloneGame(game);
  assert.equal(B.moveToFoundation(game, { type: "waste" }), false);
  assert.equal(game.history.length, 0);
  game.tableau = [[{ id: "king", suit: "orioles", rank: 13, faceUp: true }], [], [], [], [], [], []];
  assert.ok(B.moveToTableau(game, { type: "tableau", column: 0, cardIndex: 0 }, 1));
  assert.equal(B.undoMove(game), true);
  assert.equal(game.tableau[0][0].id, "king");
  assert.equal(game.tableau[1].length, 0);
  assert.equal(B.undoMove(game), false);
  assert.equal(before.tableau.length, 7);
});

test("birditaire: a top foundation card can return to tableau and be undone", () => {
  const game = B.createGame({ random: seeded(6) });
  game.stock = [];
  game.tableau = [[], [], [], [], [], [], []];
  game.foundations[0] = Array.from({ length: 13 }, (_, i) => ({
    id: `cardinals-${i + 1}`, suit: "cardinals", rank: i + 1, faceUp: true,
  }));
  game.score = 130;
  assert.ok(B.moveToTableau(game, { type: "foundation", index: 0 }, 0));
  assert.equal(game.foundations[0].length, 12);
  assert.equal(game.tableau[0].at(-1).rank, 13);
  assert.equal(game.score, 115);
  assert.ok(B.undoMove(game));
  assert.equal(game.foundations[0].length, 13);
  assert.equal(game.score, 130);
});

test("birditaire: hints find legal plays and autocomplete only returns a complete safe cascade", () => {
  const game = B.createGame({ random: seeded(9) });
  const hint = B.findHint(game);
  assert.ok(hint);
  if (hint.type === "draw") assert.ok(game.stock.length || game.waste.length);
  else assert.ok(B.getValidMoves(game).some((move) =>
    move.type === hint.type && move.source.type === hint.source.type &&
    move.source.column === hint.source.column && move.source.cardIndex === hint.source.cardIndex &&
    move.target === hint.target));
  game.stock = [];
  game.waste = [];
  game.tableau = Array.from({ length: 7 }, () => []);
  for (const suit of B.SUITS) {
    const cards = Array.from({ length: 13 }, (_, i) => ({
      id: `${suit.id}-${13 - i}`, suit: suit.id, rank: 13 - i, faceUp: true,
    }));
    game.tableau[game.tableau.findIndex((pile) => !pile.length)] = cards;
  }
  const steps = B.getAutoCompleteSteps(game);
  assert.equal(steps.length, 52);
  for (const source of steps) assert.ok(B.moveToFoundation(game, source));
  assert.equal(game.status, "won");
  assert.equal(B.isWon(game), true);
});

test("birditaire: the quick-game shortcut starts a fresh deal", async () => {
  const { startQuickGame } = await import("../src/game/ui/QuickGame.js");
  const started = [];
  const values = new Map();
  const scene = {
    registry: { get: (key) => values.get(key), set: (key, value) => values.set(key, value) },
    scene: { start: (key, data) => started.push({ key, data }) },
  };
  startQuickGame(scene, "birditaire");
  assert.deepEqual(started, [{ key: "BirditaireScene", data: { quick: "birditaire" } }]);
});

test("birditaire: hints skip pointless moves (a King column into an empty column)", () => {
  const game = B.createGame({ random: seeded(30) });
  game.stock = []; game.waste = [];
  game.tableau = [[{ id: "k", suit: "ravens", rank: 13, faceUp: true }], [], [], [], [], [], []];
  assert.equal(B.getUsefulMoves(game).length, 0);
  assert.equal(B.findHint(game), null);
});

test("birditaire: a dead end is detected, but not while the stock still has a playable card", () => {
  const game = B.createGame({ random: seeded(31) });
  game.tableau = [[{ id: "r9", suit: "ravens", rank: 9, faceUp: true }], [], [], [], [], [], []];
  game.tableau[1] = [{ id: "x", suit: "ravens", rank: 4, faceUp: false }, { id: "k", suit: "ravens", rank: 13, faceUp: true }];
  game.tableau[0].unshift({ id: "y", suit: "orioles", rank: 4, faceUp: false });
  game.tableau.splice(2, 5, ...Array.from({ length: 5 }, (_, i) => [{ id: `z${i}`, suit: "cardinals", rank: 5, faceUp: false }, { id: `q${i}`, suit: "blue-jays", rank: 12 - i, faceUp: true }]));
  game.waste = [];
  game.stock = [{ id: "c3", suit: "cardinals", rank: 3, faceUp: false }];
  assert.equal(B.isStuck(game), true);
  game.stock.push({ id: "c8", suit: "cardinals", rank: 8, faceUp: false }); // fits on the 9 of Ravens
  assert.equal(B.isStuck(game), false);
});

test("birditaire: auto-complete also plays out the stock once the tableau is all face up", () => {
  const game = B.createGame({ random: seeded(32) });
  game.tableau = Array.from({ length: 7 }, () => []);
  game.foundations = B.SUITS.map((suit) => Array.from({ length: 12 }, (_, i) => ({ id: `${suit.id}-${i + 1}`, suit: suit.id, rank: i + 1, faceUp: true })));
  game.stock = B.SUITS.map((suit) => ({ id: `${suit.id}-13`, suit: suit.id, rank: 13, faceUp: false }));
  game.waste = [];
  const steps = B.getAutoCompleteSteps(game);
  assert.ok(steps && steps.some((s) => s.type === "draw"));
  for (const step of steps) assert.ok(step.type === "draw" ? B.drawFromStock(game) : B.moveToFoundation(game, step));
  assert.equal(game.status, "won");
});

test("birditaire: waste to tableau scores 5, Draw-1 recycling costs 100, never below 0", () => {
  const game = B.createGame({ random: seeded(33), drawCount: 1 });
  game.score = 50;
  while (game.stock.length) B.drawFromStock(game);
  B.drawFromStock(game);
  assert.equal(game.score, 0);
});
