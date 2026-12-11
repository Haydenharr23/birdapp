// Shared constants. Logic files only use BOARD_SIZE; the rest is for drawing.

export const BOARD_SIZE = 5;

// "swap" or "shove" — see MovementRules.js. The in-game toggle overrides this.
export const DEFAULT_MOVE_MODE = "swap";

// Logical game size (portrait phone). Phaser scales this to the real screen.
export const GAME_WIDTH = 390;
export const GAME_HEIGHT = 844;

export const CELL_SIZE = 68;
export const CELL_GAP = 4;

export const MOVE_DURATION = 220; // ms for one shove animation

// Difficulty levels (bird themed). Reach `target` points to win.
//   scoring "perSquare" — 1 point per square in the combo (+1 per T)
//   scoring "perCombo"  — 1 point per combo, no matter its size (+1 per T)
//   hints — highlight where a grabbed combo already matches on the board
//   windToggle — show the "Wind: On/Off" test button (if false, wind is always on)
//   missPenalty — points lost for dropping a combo on the board where it doesn't match
//   endOnMistake — hardcore: the first wrong drop on the board ends the game
//   boardSize — the board is boardSize × boardSize
export const DIFFICULTIES = [
  { id: "parakeet", bird: "Canary", level: "Easy", target: 25, boardSize: 5, scoring: "perSquare", hints: true, windToggle: true, missPenalty: 0, color: 0x8cc66d },
  { id: "conure", bird: "Parakeet", level: "Normal", target: 50, boardSize: 6, scoring: "perSquare", hints: true, windToggle: true, missPenalty: 0, color: 0xf2a93b },
  { id: "cockatiel", bird: "Cockatiel", level: "Hard", target: 65, boardSize: 7, scoring: "perSquare", hints: true, windToggle: true, missPenalty: 0, color: 0xf2d16b },
  { id: "macaw", bird: "Cockatoo", level: "Hardcore", target: 100, boardSize: 8, scoring: "perCombo", hints: false, windToggle: false, missPenalty: 0, endOnMistake: true, color: 0xe0735a },
];
export const DEFAULT_DIFFICULTY = "conure";

export function getDifficulty(id) {
  return DIFFICULTIES.find((d) => d.id === id) ?? DIFFICULTIES.find((d) => d.id === DEFAULT_DIFFICULTY);
}

// Wind: no move for CALM_LIMIT → the game shakes; no combo placed within
// SHAKE_LIMIT after that → the nest is blown away and the game ends.
export const WIND_ENABLED = true; // the in-game "Wind" button overrides this
export const CALM_LIMIT_MS = 15000;
export const SHAKE_LIMIT_MS = 10000;

// Strawberries: never move, count as any piece in a combo, +1 point each, used up by one combo.
export const BERRIES_PER_GAME = [3, 4]; // every game gets 3 or 4 in all, whatever the board size
export const START_BERRIES = 1; // on the board at the start; the rest fall from the top
export const BERRY_DROP_BY = 5; // the rest have all fallen in by this many combos

// Placeholder palette — swap freely when the real art direction is decided.
export const COLORS = {
  background: "#1d1a14",
  boardBg: 0x3a3226,
  cell: 0x564a38,
  lineHighlight: 0x6e5f47,
  selected: 0xf2d16b,
  arrow: 0xf2d16b,
  matchGood: 0x7fd67f,
  matchBad: 0xe06a5a,
  text: "#efe6d2", // light text — for dark cards, buttons and dialogs
  muted: "#a99c82",
  ink: "#3d3529", // dark text — for text sitting on the pastel backdrop
  inkSoft: "#5e5444",
  pieces: {
    X: 0xe0735a, // red-orange
    O: 0x6fb3d9, // blue
    L: 0x8cc66d, // green
    V: 0xc9a2e0, // purple
    T: 0x4fd1c5, // teal
  },
  windCalm: 0x8cc66d,
  windDanger: 0xe06a5a,
  windOff: 0x564a38,
};
