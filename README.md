# Bird games

A collection of three original puzzle games for iPhone, built with Phaser 3 + Vite. It will be packaged with Capacitor later.

The app opens on a **home screen** with three games:
- **Nest:** the main game, described in detail below. Tapping it opens the bird difficulty picker.
- **Sudoku:** a classic 9×9 puzzle, newly generated every time with exactly one solution. Tap a square, then a number. Every number is checked right away: a right one locks in, and a wrong one costs one of your **3 hearts** and flashes red before clearing. Losing all 3 hearts ends the game and fills in the answer in grey. On desktop you can also use the number keys and the arrow keys.
- **Pairing:** a logic puzzle on a 7×7 grid. Put exactly one bird next to each cage: up, down, left or right. The numbers along the rows and columns say how many birds go in each line, and no two birds can touch, not even diagonally.
  - **Double-tap** a square to place a bird. **Single-tap** to X a square out, and tap it again to undo the X.
  - You get **3 hearts**. A bird in the wrong square costs a heart, brings up angry Heather, and leaves a permanent bold red X. Losing all 3 hearts ends the game and shows where the birds belonged.
  - A row or column number turns green once its line has all its birds.
  - The art is in `public/assets/images/pairing/`: the bird is `heather.png` (made from `new heather.png`), the cage is `cage.png`, and the wrong-guess flash is `heather-angry.png` (made from `angry heather.png`, at 512×512 so it stays sharp when shown large). All have transparent backgrounds and were trimmed and centered from the originals in `art/pairing/`. The bird and cage are 256×256. Every puzzle is generated so that it **can be solved with logic alone, without guessing**: the game only keeps a puzzle if its own deduction-only solver can finish it, which also guarantees there is exactly one answer.

Every screen has a **‹ Home** button. If you'd lose progress, it asks first.

**Right and wrong moves (all three games):** a right move plays the screech sound. A wrong move dims the screen, pops up an over-exposed, red-tinted angry Heather, plays the hiss sound and shakes the screen. A right move is a correct bird in Pairing, a correct number in Sudoku, or a matched combo in Nest. A wrong move is a bird or number in the wrong square, or a combo dropped on the board where it doesn't match. The shared code is in `src/game/ui/Feedback.js`.

**Losing a game (all three):** the whole screen fades to about 50% black and "you've angered her..." appears in a scary font (Creepster, in `public/assets/fonts/`), black with a 2px white outline. Then hateful Heather jumps in with the scream. The whole video is shown, as large as fits the screen, with everything around it black. The video plays once (about 6 seconds, or tap to skip after the first second), and then the game-over screen appears. In Pairing and Sudoku you lose by running out of hearts; in Nest, the wind takes the nest. The sound is `public/assets/sounds/scream.mp3`; if that file is missing, the hiss plays instead at full volume. The code is in `src/game/ui/Jumpscare.js`.

## Files

```
art/                      original artwork (not loaded by the game)
  nest/                   feathers, grass, leaves, rock, sticks
  pairing/                cage, new heather, angry heather, hateful heather (gif)
  design/                 roughsketch.jpg (the original design sketch)
public/assets/            what the game actually loads
  images/nest/            256×256 piece tiles
  images/pairing/         bird and cage (256×256), angry Heather (512×512)
  sounds/                 hiss.mp3 (wrong), screach.mp3 (right), scream.mp3 (losing)
  video/                  hateful-heather.mp4 (losing), converted from art/pairing/hateful heather.gif
```

## Run it

```bash
npm install
npm run dev     # open the URL it prints (works on your phone over the same Wi-Fi)
npm test        # movement logic tests
```

## Nest rules

**Board:** a 5×5 grid that is always full. Every cell holds one of five pieces: four regular pieces plus T.

| Piece | Looks like | Moves |
|---|---|---|
| X | feathers | diagonally, all four ways (↖ ↗ ↙ ↘) |
| O | leaves | vertically (↑ ↓) |
| L | grass | horizontally (← →) |
| V | sticks | never on its own, only when shoved |
| T | rock | **never moves at all**, see below |

Piece art is in `public/assets/images/nest/`. Each image is a 256×256 tile, cropped from the originals in `art/nest/`. Which image goes with which piece is set by `PIECE_IMAGES` in `src/game/ui/PieceArt.js`.

**A move:** drag a piece in an allowed direction, or tap it and then tap an arrow. There are two modes, and you can switch between them with the button in the top-right corner:
- **Swap (default):** the piece trades places with its neighbor. Nothing wraps, so a piece on the edge can't move off the board.
- **Shove:** the whole line (row, column or diagonal) moves one cell, and the piece pushed off the edge wraps around to the other side.

*Still undecided:* which mode to keep. The other one gets removed once you choose. The default is set by `DEFAULT_MOVE_MODE` in `src/game/config.js`.

**Combos:** the tray holds a set of combos. Each one is a random shape made of blocks, and each block has a piece type. Drag a combo onto the grid. If every block lands on a piece of the same type, it's a match: you get 1 point per square in the combo, plus 1 bonus point for every T it covers. The matched pieces disappear, the pieces above them fall down, and new random pieces drop in from the top, so the board is full again. A new combo to build then takes the used combo's place in the tray. When you pick up a combo, every place it already matches on the board is highlighted.

**T pieces:** a T never moves. It can't be swapped with, it doesn't fall, and in shove mode a line containing a T can't be shoved. When you place a combo, a T counts as any piece, and each T under the combo adds 1 bonus point. A T used in a combo is cleared along with the other matched pieces. T's appear only on the board, never in the tray. A new board starts with 2 T's, and refills sometimes drop in a new one (5% chance per piece, never more than 3 on the board).

**Goal:** pick a bird when the game opens, then reach its target score to win.

| Bird | Difficulty | Target | Scoring |
|---|---|---|---|
| Parakeet | Easy | 25 | 1 point per square |
| Conure | Normal | 50 | 1 point per square |
| Cockatiel | Hard | 75 | 1 point per square |
| Macaw | Hardcore | 100 | 1 point per combo, no board highlights, no wind toggle (the wind is always on), and −2 points for dropping a combo in the wrong spot on the board |

Every bird also gets +1 bonus point for each T a combo covers. The **score bar** at the top is the same size for every bird. It fills toward your target, and its color moves through the whole spectrum as you get closer: red, orange, yellow, green, blue, then violet. The **‹ Home** button in the top-left corner always takes you back to the picker. During a game it asks you to confirm first, and the wind pauses while it asks. When a game ends, **Play again** keeps the same bird, and **Home** goes back to the picker. The difficulties are listed in `DIFFICULTIES` in `src/game/config.js`.

**Head start:** when a game begins, 2–5 of the tray's combos are already formed on the board, without overlapping, so you can match them right away. You build the rest.

**Wind:** after 15 seconds without a move, the game starts shaking. Once it's shaking, moving doesn't help; only placing a combo calms the wind. If you don't place one within 10 seconds, the wind takes the nest and the game is over. A move before the shaking resets the 15 seconds, and placing a combo resets everything. The **Wind: On/Off** button next to Home turns the timer off for testing (on every bird except Macaw).

## Status

- **Milestone:** Phase 5 (wind and losing) is done, so the full game loop works. Phase 6 (menus and settings) is next.
- **Done:** project setup, a full 5×5 board, movement in swap and shove modes (drag or tap), the combo tray with drag-and-drop matching and board highlights, clearing and refilling the board after a match, a tray that refills itself, the starting head start, scoring with the T bonus, winning at 100 points, the wind with shaking and game over, T pieces, and 34 logic tests.
- **Next:** play-test, choose swap or shove, and then build a main menu.

### Assumptions to confirm
- Diagonals wrap around the board, so they're always 5 cells long.
- The starting board is random.
- The tray has **6 combos** of **3–5 blocks** each, in two rows of 3. I raised it from 4 so that 5 already-formed combos can fit. Change the defaults of `generateCombos` in `src/game/logic/Combos.js`.
- Combos can't be rotated, and they must sit fully on the board (no wrapping).
- Dropping a combo where it doesn't match sends it back to the tray with no penalty.
- A new combo that joins the tray never already matches on the board. You always have to build it.
- Nothing guarantees that every combo can actually be built.
- Matching a combo doesn't count as a turn. Only moves do.

### Open questions
- Swap or shove: which one stays?
- T defaults to confirm: is a T cleared when it's used? Should it start at 2 on the board, with a 5% spawn chance and a cap of 3? All of these are set in `src/game/config.js`.

## Layout

```
src/
  main.js                 Phaser game setup
  game/config.js          sizes, colours, timings
  game/logic/             pure game rules (no Phaser, testable in Node)
    Board.js              board model + full-board check
    MovementRules.js      piece movement + shove/wrap
    GameState.js          single source of truth
  game/ui/
    BoardRenderer.js      draws board, selection, move animation
    PieceArt.js           placeholder piece shapes (swap for real art)
  game/scenes/GameScene.js  input → logic → renderer
tests/movement.test.js
```
