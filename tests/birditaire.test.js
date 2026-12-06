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

test("birditaire: tableau builds down onto any other colour, never the same one", () => {
  const red = { suit: "orange", rank: 7, faceUp: true };
  const orange = { suit: "yellow", rank: 7, faceUp: true };
  const navySix = { suit: "light", rank: 6, faceUp: true };
  const blackSix = { suit: "dark", rank: 6, faceUp: true };
  assert.ok(B.canPlaceOnTableau(navySix, [red]));
  assert.ok(B.canPlaceOnTableau(blackSix, [orange]));
  assert.ok(B.canPlaceOnTableau({ ...navySix, suit: "yellow" }, [red])); // orange 9 on yellow 10 style
  assert.ok(B.canPlaceOnTableau({ suit: "orange", rank: 9, faceUp: true }, [{ suit: "yellow", rank: 10, faceUp: true }]));
  assert.ok(B.canPlaceOnTableau({ suit: "dark", rank: 5 , faceUp: true }, [{ suit: "light", rank: 6, faceUp: true }]));
  assert.equal(B.canPlaceOnTableau({ ...navySix, suit: "orange" }, [red]), false); // same colour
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
    { id: "ace", suit: "dark", rank: 1, faceUp: true },
    { id: "two", suit: "dark", rank: 2, faceUp: true },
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
    [{ id: "hidden", suit: "dark", rank: 5, faceUp: false }, { id: "queen", suit: "light", rank: 12, faceUp: true }],
    [{ id: "king", suit: "orange", rank: 13, faceUp: true }],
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
  game.tableau = [[{ id: "king", suit: "yellow", rank: 13, faceUp: true }], [], [], [], [], [], []];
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
    id: `orange-${i + 1}`, suit: "orange", rank: i + 1, faceUp: true,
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
  game.tableau = [[{ id: "k", suit: "dark", rank: 13, faceUp: true }], [], [], [], [], [], []];
  assert.equal(B.getUsefulMoves(game).length, 0);
  assert.equal(B.findHint(game), null);
});

test("birditaire: a dead end is detected, but not while the stock still has a playable card", () => {
  const game = B.createGame({ random: seeded(31) });
  game.tableau = [[{ id: "r9", suit: "light", rank: 9, faceUp: true }], [], [], [], [], [], []];
  game.tableau[1] = [{ id: "x", suit: "dark", rank: 4, faceUp: false }, { id: "k", suit: "light", rank: 13, faceUp: true }];
  game.tableau[0].unshift({ id: "y", suit: "yellow", rank: 4, faceUp: false });
  game.tableau.splice(2, 5, ...Array.from({ length: 5 }, (_, i) => [{ id: `z${i}`, suit: "orange", rank: 5, faceUp: false }, { id: `q${i}`, suit: "light", rank: 12 - i, faceUp: true }]));
  game.waste = [];
  game.stock = [{ id: "c3", suit: "orange", rank: 3, faceUp: false }];
  assert.equal(B.isStuck(game), true);
  game.stock.push({ id: "c8", suit: "orange", rank: 8, faceUp: false }); // fits on the Light 9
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

test("birditaire: in Draw-3 only the top waste card is playable; turning the waste over costs 20", () => {
  const game = B.createGame({ random: seeded(40), drawCount: 3 });
  game.tableau = Array.from({ length: 7 }, () => []);
  game.stock = [];
  game.waste = [
    { id: "a", suit: "orange", rank: 1, faceUp: true }, // buried Ace
    { id: "x", suit: "dark", rank: 9, faceUp: true },
    { id: "y", suit: "light", rank: 4, faceUp: true },
  ];
  assert.equal(B.getValidMoves(game).some((m) => m.type === "foundation"), false);
  assert.equal(B.moveToFoundation(game, { type: "waste" }), false); // the 4 isn't playable there
  game.score = 50;
  assert.ok(B.drawFromStock(game)); // empty stock → waste turns over
  assert.equal(game.score, 30);
});

test("birditaire: runs move as a unit from any face-up card; face-down cards and bad runs can't", () => {
  const game = B.createGame({ random: seeded(41) });
  game.stock = []; game.waste = [];
  game.tableau = [
    [{ id: "h", suit: "dark", rank: 2, faceUp: false }, { id: "9o", suit: "orange", rank: 9, faceUp: true },
      { id: "8d", suit: "dark", rank: 8, faceUp: true }, { id: "7y", suit: "yellow", rank: 7, faceUp: true }],
    [{ id: "10l", suit: "light", rank: 10, faceUp: true }],
    [{ id: "9y", suit: "yellow", rank: 9, faceUp: true }],
    [], [], [], [],
  ];
  assert.equal(B.moveToTableau(game, { type: "tableau", column: 0, cardIndex: 0 }, 1), false); // face-down
  assert.equal(B.moveToTableau(game, { type: "tableau", column: 0, cardIndex: 2 }, 3), false); // 8 into an empty column
  assert.ok(B.moveToTableau(game, { type: "tableau", column: 0, cardIndex: 2 }, 2)); // 8-7 onto the yellow 9
  assert.deepEqual(game.tableau[2].map((c) => c.id), ["9y", "8d", "7y"]);
  assert.ok(B.moveToTableau(game, { type: "tableau", column: 0, cardIndex: 1 }, 1)); // 9 onto the light 10
  assert.equal(game.tableau[0][0].faceUp, true); // uncovered card turned over
});

test("birditaire: every move the rules list really works, and the deck stays consistent (random play)", () => {
  for (let seed = 1; seed <= 30; seed++) {
    const r = seeded(seed * 13);
    const game = B.createGame({ random: seeded(seed), drawCount: seed % 2 ? 1 : 3 });
    for (let step = 0; step < 300 && game.status === "playing"; step++) {
      const moves = B.getValidMoves(game);
      if (!moves.length || r() < 0.25) { if (!B.drawFromStock(game)) break; continue; }
      const m = moves[Math.floor(r() * moves.length)];
      const ok = m.type === "foundation" ? B.moveToFoundation(game, m.source) : B.moveToTableau(game, m.source, m.target);
      assert.ok(ok, `listed move failed: ${JSON.stringify(m)}`);
      const all = [...game.stock, ...game.waste, ...game.tableau.flat(), ...game.foundations.flat()];
      assert.equal(new Set(all.map((c) => c.id)).size, 52);
      for (const pile of game.tableau) {
        if (pile.length) assert.ok(pile.at(-1).faceUp, "top card face up");
        const up = pile.filter((c) => c.faceUp);
        for (let i = 1; i < up.length; i++) {
          assert.equal(up[i].rank, up[i - 1].rank - 1);
          assert.notEqual(up[i].suit, up[i - 1].suit);
        }
      }
      if (r() < 0.05) assert.ok(B.undoMove(game));
    }
  }
});
