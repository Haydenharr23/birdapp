// Birditaire — standard Klondike rules with four bird-themed suits. Pure logic.
//
// Scoring (Windows-style): waste → tableau +5, anything → foundation +10,
// turning a tableau card face up +5, foundation → tableau −15, and in Draw-1
// recycling the waste costs 100. The score never goes below 0.
// The stock and tableau
// arrays are ordered bottom-to-top, so the final element is always the top card.

export const SUITS = [
  { id: "cardinals", name: "Cardinals", color: "warm", hex: 0xb3122b, symbol: "C" },
  { id: "orioles", name: "Orioles", color: "warm", hex: 0xd98216, symbol: "O" },
  { id: "ravens", name: "Ravens", color: "cool", hex: 0x34343b, symbol: "R" },
  { id: "blue-jays", name: "Blue Jays", color: "cool", hex: 0x183a68, symbol: "B" },
];

export const RANK_NAMES = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
export const DRAW_OPTIONS = [1, 3];

const cloneCard = (card) => ({ ...card });
const clonePiles = (piles) => piles.map((pile) => pile.map(cloneCard));

export function createDeck() {
  return SUITS.flatMap((suit) => Array.from({ length: 13 }, (_, i) => ({
    id: `${suit.id}-${i + 1}`,
    suit: suit.id,
    rank: i + 1,
    faceUp: false,
  })));
}

export function createGame({ random = Math.random, drawCount = 1 } = {}) {
  if (!DRAW_OPTIONS.includes(drawCount)) throw new RangeError("drawCount must be 1 or 3");
  const deck = createDeck();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const tableau = Array.from({ length: 7 }, (_, column) => {
    const pile = deck.splice(0, column + 1);
    pile[pile.length - 1].faceUp = true;
    return pile;
  });
  return {
    tableau,
    foundations: SUITS.map(() => []),
    stock: deck,
    waste: [],
    drawCount,
    moves: 0,
    score: 0,
    status: "playing",
    history: [],
  };
}

export function cloneGame(state) {
  return {
    tableau: clonePiles(state.tableau),
    foundations: clonePiles(state.foundations),
    stock: state.stock.map(cloneCard),
    waste: state.waste.map(cloneCard),
    drawCount: state.drawCount,
    moves: state.moves,
    score: state.score,
    status: state.status,
  };
}

function save(state) {
  state.history.push(cloneGame(state));
}

export function undoMove(state) {
  const previous = state.history.pop();
  if (!previous) return false;
  Object.assign(state, previous);
  return true;
}

export function cardColor(card) {
  return SUITS.find((suit) => suit.id === card.suit).color;
}

export function canPlaceOnTableau(card, pile) {
  if (!pile.length) return card.rank === 13;
  const top = pile[pile.length - 1];
  return top.faceUp && card.rank === top.rank - 1 && cardColor(card) !== cardColor(top);
}

export function canPlaceOnFoundation(card, pile) {
  if (!pile.length) return card.rank === 1;
  const top = pile[pile.length - 1];
  return card.suit === top.suit && card.rank === top.rank + 1;
}

function foundationIndex(card) {
  return SUITS.findIndex((suit) => suit.id === card.suit);
}

function finishMove(state) {
  state.moves++;
  state.score = Math.max(0, state.score);
  if (state.foundations.every((pile) => pile.length === 13)) state.status = "won";
}

export function drawFromStock(state) {
  if (state.status !== "playing") return false;
  save(state);
  if (state.stock.length) {
    for (let i = 0; i < state.drawCount && state.stock.length; i++) {
      const card = state.stock.pop();
      card.faceUp = true;
      state.waste.push(card);
    }
  } else if (state.waste.length) {
    state.stock = state.waste.reverse().map((card) => ({ ...card, faceUp: false }));
    state.waste = [];
    if (state.drawCount === 1) state.score -= 100;
    state.recycles = (state.recycles ?? 0) + 1;
  } else {
    state.history.pop();
    return false;
  }
  finishMove(state);
  return true;
}

function getSourcePile(state, source) {
  if (source.type === "waste") return state.waste;
  if (source.type === "tableau" && Number.isInteger(source.column)) return state.tableau[source.column];
  if (source.type === "foundation" && Number.isInteger(source.index)) return state.foundations[source.index];
  return null;
}

export function moveToTableau(state, source, targetColumn) {
  if (state.status !== "playing" || !Number.isInteger(targetColumn) ||
      targetColumn < 0 || targetColumn >= state.tableau.length) return false;
  const sourcePile = getSourcePile(state, source);
  const targetPile = state.tableau[targetColumn];
  const index = source?.type === "tableau" ? source.cardIndex : sourcePile?.length - 1;
  if (!sourcePile || !Number.isInteger(index) || index < 0 || index >= sourcePile.length ||
      (source.type === "waste" && index !== sourcePile.length - 1) ||
      (source.type === "tableau" && source.column === targetColumn)) return false;
  const moving = sourcePile.slice(index);
  if (!moving.length || moving.some((card) => !card.faceUp) || !canPlaceOnTableau(moving[0], targetPile)) return false;
  save(state);
  sourcePile.splice(index);
  targetPile.push(...moving);
  if (source.type === "tableau" && sourcePile.length && !sourcePile[sourcePile.length - 1].faceUp) {
    sourcePile[sourcePile.length - 1].faceUp = true;
    state.score += 5;
  }
  if (source.type === "foundation") state.score -= 15;
  if (source.type === "waste") state.score += 5;
  finishMove(state);
  return true;
}

export function moveToFoundation(state, source, targetIndex = undefined) {
  if (state.status !== "playing" || source?.type === "foundation") return false;
  const sourcePile = getSourcePile(state, source);
  if (!sourcePile?.length) return false;
  const index = source?.type === "tableau" ? source.cardIndex : sourcePile.length - 1;
  if (index !== sourcePile.length - 1) return false;
  const card = sourcePile[index];
  const suitIndex = foundationIndex(card);
  if (targetIndex !== undefined && targetIndex !== suitIndex) return false;
  const targetPile = state.foundations[suitIndex];
  if (!canPlaceOnFoundation(card, targetPile)) return false;
  save(state);
  sourcePile.pop();
  targetPile.push(card);
  if (source.type === "tableau" && sourcePile.length && !sourcePile[sourcePile.length - 1].faceUp) {
    sourcePile[sourcePile.length - 1].faceUp = true;
    state.score += 5;
  }
  state.score += 10;
  finishMove(state);
  return true;
}

export function getValidMoves(state) {
  if (state.status !== "playing") return [];
  const moves = [];
  const wasteTop = state.waste[state.waste.length - 1];
  if (wasteTop) {
    state.tableau.forEach((pile, column) => {
      if (canPlaceOnTableau(wasteTop, pile)) moves.push({ type: "tableau", source: { type: "waste" }, target: column });
    });
    if (canPlaceOnFoundation(wasteTop, state.foundations[foundationIndex(wasteTop)])) {
      moves.push({ type: "foundation", source: { type: "waste" } });
    }
  }
  state.tableau.forEach((pile, column) => {
    pile.forEach((card, cardIndex) => {
      if (!card.faceUp) return;
      const source = { type: "tableau", column, cardIndex };
      if (cardIndex === pile.length - 1 &&
          canPlaceOnFoundation(card, state.foundations[foundationIndex(card)])) {
        moves.push({ type: "foundation", source });
      }
      state.tableau.forEach((target, targetColumn) => {
        if (column !== targetColumn && canPlaceOnTableau(card, target)) {
          moves.push({ type: "tableau", source, target: targetColumn });
        }
      });
    });
  });
  state.foundations.forEach((pile, index) => {
    const card = pile.at(-1);
    if (!card) return;
    state.tableau.forEach((target, targetColumn) => {
      if (canPlaceOnTableau(card, target)) {
        moves.push({ type: "tableau", source: { type: "foundation", index }, target: targetColumn });
      }
    });
  });
  return moves;
}

/**
 * Moves that actually get somewhere: not shuffling a King between empty
 * columns, not moving a run onto an identical spot, not pulling cards back off
 * the foundations.
 */
export function getUsefulMoves(state) {
  return getValidMoves(state).filter((move) => {
    if (move.source.type === "foundation") return false;
    if (move.type !== "tableau" || move.source.type !== "tableau") return true;
    const pile = state.tableau[move.source.column];
    const i = move.source.cardIndex;
    // Moving a whole column that starts with a King into an empty column changes nothing
    if (i === 0 && !state.tableau[move.target].length) return false;
    // Moving a run only helps if it uncovers a face-down card or empties a column
    // (or frees a card that can then go to its foundation)
    if (i === 0 || !pile[i - 1].faceUp) return true;
    const below = pile[i - 1];
    return canPlaceOnFoundation(below, state.foundations[foundationIndex(below)]);
  });
}

/** The best move to suggest: uncover a card, then foundation plays, then the rest; else draw. */
export function findHint(state) {
  const moves = getUsefulMoves(state);
  const uncovers = (m) => m.source.type === "tableau" && m.source.cardIndex > 0 &&
    !state.tableau[m.source.column][m.source.cardIndex - 1].faceUp;
  return moves.find((m) => m.type === "foundation" && uncovers(m)) ??
    moves.find((m) => m.type === "tableau" && uncovers(m)) ??
    moves.find((m) => m.type === "foundation") ??
    moves.find((m) => m.type === "tableau" && m.source.type === "waste") ??
    moves.find((m) => m.type === "tableau") ??
    (state.stock.length || state.waste.length ? { type: "draw" } : null);
}

/**
 * True when nothing useful is left: no useful tableau/waste move now, and no
 * card that the stock will ever turn up can be played anywhere either.
 */
export function isStuck(state) {
  if (state.status !== "playing") return false;
  if (getUsefulMoves(state).some((m) => m.source.type !== "waste")) return false;
  // Run the stock through one full cycle (twice, to wrap around) on a copy
  const sim = cloneGame(state);
  sim.history = [];
  const total = sim.stock.length + sim.waste.length;
  if (!total) return true;
  const draws = Math.ceil(total / sim.drawCount) * 2 + 2;
  for (let k = 0; k <= draws; k++) {
    const top = sim.waste.at(-1);
    if (top) {
      if (canPlaceOnFoundation(top, sim.foundations[foundationIndex(top)])) return false;
      if (sim.tableau.some((pile) => canPlaceOnTableau(top, pile))) return false;
    }
    if (!drawFromStock(sim)) break;
  }
  return true;
}

/**
 * Once every tableau card is face up, the rest can be played out automatically.
 * Returns the steps (sources for moveToFoundation, or { type: "draw" }) that
 * finish the game, or null if it isn't time yet (or it wouldn't finish).
 */
export function getAutoCompleteSteps(state) {
  if (state.status !== "playing" || state.tableau.some((pile) => pile.some((card) => !card.faceUp))) return null;
  const sim = cloneGame(state);
  sim.history = [];
  const steps = [];
  let idle = 0; // draws in a row without a foundation play
  const limit = (sim.stock.length + sim.waste.length + 2) * 3;
  while (!isWon(sim)) {
    const candidates = [
      ...sim.tableau.flatMap((pile, column) => pile.length
        ? [{ type: "tableau", column, cardIndex: pile.length - 1 }] : []),
      ...(sim.waste.length ? [{ type: "waste" }] : []),
    ];
    const play = candidates.find((source) => moveToFoundation(sim, source));
    if (play) { steps.push(play); idle = 0; continue; }
    if (idle++ > limit || !drawFromStock(sim)) return null;
    steps.push({ type: "draw" });
  }
  return steps;
}

export function isWon(state) {
  return state.foundations.every((pile) => pile.length === 13);
}
