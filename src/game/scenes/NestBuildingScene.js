// The main gameplay scene: wires player input → game logic → renderer.

import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT, CELL_GAP, COLORS, SHAKE_LIMIT_MS, getDifficulty } from "../config.js";
import { createRandomBoard } from "../logic/Board.js";
import { generateCombos } from "../logic/Combos.js";
import { getPiece } from "../logic/Board.js";
import { getAvailableMoves, getRuleDirections, getTargetCell } from "../logic/MovementRules.js";
import { findAllMatches, fitsOnBoard, matchesAt, shapeBounds } from "../logic/Combos.js";
import { createGameState, makeMove, missCombo, placeCombo, setWindEnabled, tickGame } from "../logic/GameState.js";
import { windProgress } from "../logic/WindSystem.js";
import BoardRenderer from "../ui/BoardRenderer.js";
import ComboTray from "../ui/ComboTray.js";
import NestMeter from "../ui/NestMeter.js";
import { feedbackCorrect, feedbackWrong } from "../ui/Feedback.js";
import { playJumpscare } from "../ui/Jumpscare.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { addPastelBackdrop } from "../ui/Backdrop.js";
import { POPUP_ARM_MS, fitText } from "../ui/Common.js";

const HINT_W = 156; // the hint's width between the two perched birds
import { earnPoints, payoutText } from "../ui/Points.js";
import { addPlayers, swoopStarBird } from "../ui/Players.js";
import { chosenMap, mapFor } from "../ui/Maps.js";
import { buildPieceTextures, preloadMapPieces, setPieceSet } from "../ui/PieceArt.js";
import { secretGameWanted, triggerSecretGame } from "../ui/SecretHook.js";

const DEFAULT_HINT = "Drag a piece to move it (or tap it, then an arrow). Drag a combo onto matching pieces.";
const LIFT = 50; // dragged combos float above the finger so you can see them
const DRAG_START = 10; // px the finger must travel before a press becomes a drag
const COMMIT_FRACTION = 0.35; // drag at least this much of a cell to make the move
const FONT = "system-ui, sans-serif";

const MOVE_NAMES = { X: "diagonally", O: "up and down", L: "left and right", T: "any way, even diagonally" };
// What each piece type looks like (matches PIECE_IMAGES in PieceArt.js)
/** Rock taps in a row on Forest Floor that start HH24's mall game. */
export const ROCK_TAPS = 10;
const PIECE_NAMES = { X: "Feathers", O: "Paper", L: "Straw", V: "Sticks", T: "Seeds" };

/** Which tiles the board uses: the Music Hall and Castle maps have their own, the rest follow the look (Meadow, Forest Floor). */
const tileMap = () => (["music", "castle"].includes(chosenMap("nest")) ? chosenMap("nest") : mapFor("nest"));

export default class NestBuildingScene extends Phaser.Scene {
  constructor() {
    super("NestBuildingScene");
  }

  /** Phaser passes the data from scene.start / scene.restart here. */
  init(data) {
    this.difficultyId = data?.difficulty ?? this.registry.get("difficulty");
    this.quick = data?.quick ?? null; // "all" / "nest" when playing a Quick game
  }

  /** The Music Hall / Castle maps' own tiles load here, only when that map is chosen. */
  preload() {
    preloadMapPieces(this, tileMap());
  }

  create() {
    buildPieceTextures(this); // (the map's own tiles, just loaded)
    setPieceSet(tileMap()); // Meadow, Forest Floor, Music Hall or Castle (ui/Maps.js)
    // Heather and Canariana perch on the board's top corners, either side of the HUD
    // (the combo tray fills the bottom of the screen, so Heather doesn't sit down there)
    addPlayers(this, "nest", { heather: [48, 214, 104, { depth: 20 }], watcher: [338, 211, 132, { flip: true }] }); // (ui/Players.js)
    this.mistakes = 0; // wrong moves this game: fewer = more ★ points for a win
    // Each bird has its own board size (Canary 5×5 … Cockatoo 8×8)
    const boardSize = getDifficulty(this.difficultyId).boardSize;
    const board = createRandomBoard(boardSize);
    this.state = createGameState(board, generateCombos(board), Math.random, this.difficultyId);
    this.state.berryTrigger = secretGameWanted("canariana"); // (Baldnary: only until you've won her)
    // Test toggles survive "Play again"
    this.state.moveMode = this.registry.get("moveMode") ?? this.state.moveMode;
    // Birds without the wind toggle (Cockatoo) always play with wind on
    const windOn = this.state.difficulty.windToggle ? this.registry.get("windEnabled") ?? this.state.windEnabled : true;
    setWindEnabled(this.state, windOn);
    this.locked = false; // true while a move animates
    this.drag = null; // combo being dragged: { item, grabbed, anchor, valid }
    this.press = null; // finger down on the board: { x, y, cell, moved, dir, amount }
    this.confirmBox = null; // "Leave this game?" dialog while it's open
    addPastelBackdrop(this);

    // Squares shrink on bigger boards so the board is always the same width
    const BOARD_WIDTH = 356;
    this.cell = Math.floor((BOARD_WIDTH + CELL_GAP) / boardSize) - CELL_GAP;
    const span = boardSize * (this.cell + CELL_GAP) - CELL_GAP;
    const boardTop = 216;
    const originX = (GAME_WIDTH - span) / 2 + this.cell / 2;
    const originY = boardTop + this.cell / 2;

    // HUD: score bar (fills toward the target), then status + hint
    this.meter = new NestMeter(this, 16, 60, GAME_WIDTH - 32, this.state.difficulty.target);
    // (status + hint sit between Heather and Canariana, shrinking to fit)
    this.statusText = this.add.text(GAME_WIDTH / 2 - 30, 100, "", {
      fontFamily: FONT, fontSize: "17px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);
    this.hintText = this.add.text(GAME_WIDTH / 2 - 12, 120, "", {
      fontFamily: FONT, fontSize: "15px", color: COLORS.inkSoft,
      align: "center", wordWrap: { width: HINT_W },
    }).setOrigin(0.5, 0);

    // Play-test toggle between swap and shove movement
    this.modeButton = this.add.text(GAME_WIDTH - 14, 14, "", {
      fontFamily: FONT, fontSize: "13px", color: COLORS.text,
      backgroundColor: "#3a3226", padding: { x: 10, y: 6 },
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true })
      .onTap(() => this.toggleMode());
    this.updateModeButton();

    // Home button — always available, top-left
    this.homeButton = this.add.text(14, 14, "‹ Home", {
      fontFamily: FONT, fontSize: "17px", fontStyle: "bold", color: COLORS.text,
      backgroundColor: "#3a3226", padding: { x: 14, y: 10 },
    }).setOrigin(0, 0).setDepth(10).setInteractive({ useHandCursor: true })
      .onTap(() => this.askHome());

    // Play-test toggle for the wind timer (not offered on every bird)
    this.windButton = null;
    if (this.state.difficulty.windToggle) {
      this.windButton = this.add.text(this.homeButton.x + this.homeButton.width + 8, 14, "", {
        fontFamily: FONT, fontSize: "13px", color: COLORS.text,
        backgroundColor: "#3a3226", padding: { x: 10, y: 6 },
      }).setOrigin(0, 0).setInteractive({ useHandCursor: true })
        .onTap(() => this.toggleWind());
      this.updateWindButton();
    }

    // Wind bar: fills up as the wind gets closer to the next stage
    this.windBarBox = { x: 138, y: 194, w: 122, h: 8 };
    this.add.text(this.windBarBox.x - 8, this.windBarBox.y + 4, "WIND", {
      fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: COLORS.inkSoft,
    }).setOrigin(1, 0.5);
    this.windBar = this.add.graphics();

    this.renderer = new BoardRenderer(this, boardSize, originX, originY, this.cell);
    this.renderer.build(this.state.board);

    this.add.text(GAME_WIDTH / 2, boardTop + span + 26, "COMBOS", {
      fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: COLORS.inkSoft,
    }).setOrigin(0.5);
    this.tray = new ComboTray(this, this.state.combos, boardTop + span + 44, 180, this.cell);

    this.input.on("pointerdown", (p) => this.onPointerDown(p));
    this.input.on("pointermove", (p) => this.onPointerMove(p));
    this.input.on("pointerup", () => this.onPointerUp());
    this.input.on("pointerupoutside", () => this.onPointerUp());

    this.updateHud(DEFAULT_HINT);
  }

  // ---------- input routing ----------

  onPointerDown(p) {
    if (this.locked || this.confirmBox || this.state.status !== "playing") return;
    this.renderer.resetDrag(false); // safety: never leave a half-dragged piece out of place
    if ([this.homeButton, this.modeButton, this.windButton].some((b) => b?.getBounds().contains(p.x, p.y))) return;
    const item = this.tray.hitTest(p.x, p.y);
    if (item) return this.startComboDrag(item, p);
    this.press = { x: p.x, y: p.y, cell: this.renderer.toCell(p.x, p.y), moved: false, dir: null, amount: 0 };
  }

  onPointerMove(p) {
    if (this.drag) return this.moveComboDrag(p);
    if (this.press) this.movePieceDrag(p);
  }

  onPointerUp() {
    if (this.drag) return this.endComboDrag();
    if (this.press) this.endPieceDrag();
  }

  // ---------- dragging grid pieces ----------

  movePieceDrag(p) {
    const press = this.press;
    const ox = p.x - press.x;
    const oy = p.y - press.y;
    if (!press.moved && Math.hypot(ox, oy) < DRAG_START) return;
    if (!press.moved) {
      press.moved = true;
      this.select(null);
    }
    if (!press.cell) return;

    const { board, moveMode } = this.state;
    const dirs = getAvailableMoves(board, press.cell.x, press.cell.y, moveMode);
    if (dirs.length === 0) return;

    // Pick the allowed direction the finger is pulling toward most
    let best = null;
    let bestAmount = 0;
    for (const dir of dirs) {
      const { ux, uy, dist } = this.renderer.unit(dir);
      const amount = Math.min(ox * ux + oy * uy, dist);
      if (amount > bestAmount) {
        bestAmount = amount;
        best = dir;
      }
    }

    press.dir = best;
    press.amount = bestAmount;
    if (best) this.renderer.previewDrag(board, press.cell, best, bestAmount, moveMode);
    else this.renderer.resetDrag(false);
  }

  endPieceDrag() {
    const press = this.press;
    this.press = null;

    if (!press.moved) return this.handleTap(press.x, press.y);

    if (press.dir && press.amount >= this.renderer.unit(press.dir).dist * COMMIT_FRACTION) {
      if (this.tryMove(press.cell.x, press.cell.y, press.dir)) return;
    }

    this.renderer.resetDrag(true);
    if (press.cell) this.explainPiece(press.cell);
  }

  // ---------- tapping grid pieces ----------

  handleTap(px, py) {
    const { board, selected, moveMode } = this.state;
    if (this.countRockTap(px, py)) return;

    // With a piece selected: tapping an arrow, or the square it points to, moves it
    if (selected) {
      const dirs = getAvailableMoves(board, selected.x, selected.y, moveMode);
      const cell = this.renderer.toCell(px, py);
      const dir = this.renderer.arrowAt(selected, dirs, px, py) ?? (cell && this.directionTo(selected, cell, dirs));
      if (dir) return this.tryMove(selected.x, selected.y, dir);
    }

    const cell = this.renderer.toCell(px, py);
    if (!cell || (selected && cell.x === selected.x && cell.y === selected.y)) return this.select(null);

    if (getAvailableMoves(board, cell.x, cell.y, moveMode).length === 0) {
      this.select(null);
      return this.explainPiece(cell);
    }
    this.select(cell);
  }

  /** If `cell` is where `from` would move in one of `dirs`, return that direction. */
  directionTo(from, cell, dirs) {
    for (const dir of dirs) {
      const t = getTargetCell(this.state.board, from.x, from.y, dir, this.state.moveMode);
      if (t && t.x === cell.x && t.y === cell.y) return dir;
    }
    return null;
  }

  /** Tell the player why a piece didn't move. */
  explainPiece(cell) {
    const { board, moveMode } = this.state;
    const type = getPiece(board, cell.x, cell.y).type;
    if (type === "berry") return this.updateHud("A strawberry! It never moves, but it fits any combo (+1 point). One combo uses it up.");
    if (type === "V") return this.updateHud("Sticks can't move on their own — another piece has to move into them.");
    if (getRuleDirections(type).length && getAvailableMoves(board, cell.x, cell.y, moveMode).length === 0) {
      return this.updateHud(`${PIECE_NAMES[type]} is blocked — it can't move off the board or past strawberries.`);
    }
    this.updateHud(`${PIECE_NAMES[type]} only moves ${MOVE_NAMES[type]}.`);
  }

  select(cell) {
    this.state.selected = cell;
    if (!cell) {
      this.renderer.clearSelection();
      return this.updateHud(DEFAULT_HINT);
    }
    const { board, moveMode } = this.state;
    const dirs = getAvailableMoves(board, cell.x, cell.y, moveMode);
    this.renderer.showSelection(board, cell, dirs, moveMode);
    const type = getPiece(board, cell.x, cell.y).type;
    this.updateHud(`${PIECE_NAMES[type]} selected — tap an arrow, or drag it.`);
  }

  /** Make a move and animate it. Returns true if the move happened. */
  /** Skipped HH24's mall, or back from it: the nest game carries on (Canariana's has its own carry-on). */
  carryOnAfterSecret(name) {
    if (name !== "hh24" || !this.__beforeMall) return;
    const { status, wind } = this.__beforeMall;
    this.__beforeMall = null;
    this.state.status = status;
    setWindEnabled(this.state, wind);
    this.updateHud("Back to your nest!");
  }

  /**
   * HH24: on the Forest Floor map, tapping a rock (seeds) 10 times in a row (no
   * other piece tapped, no move made in between) starts her mall game.
   * Returns true when it did.
   */
  countRockTap(px, py) {
    const cell = this.renderer.toCell(px, py);
    const rock = mapFor("nest") === "forest" && cell && getPiece(this.state.board, cell.x, cell.y).type === "T";
    this.rockTaps = rock ? (this.rockTaps || 0) + 1 : 0;
    if (this.rockTaps < ROCK_TAPS) return false;
    this.rockTaps = 0;
    this.__beforeMall = { status: this.state.status, wind: this.state.windEnabled };
    this.cancelInteractions();
    this.stopShaking();
    setWindEnabled(this.state, false);
    this.state.status = "lost"; // stop the game underneath
    this.updateHud("RRRROOOOCK…");
    this.time.delayedCall(500, () => triggerSecretGame("hh24", this));
    return true;
  }

  tryMove(x, y, dir) {
    const oldBoard = this.state.board;
    if (!makeMove(this.state, x, y, dir)) return false;
    this.rockTaps = 0;

    this.renderer.commitDrag(); // a drag in progress flows straight into the animation
    this.locked = true;
    this.renderer.clearSelection();
    this.updateHud(DEFAULT_HINT);
    this.renderer.animateMove(oldBoard, this.state.board, dir, () => {
      this.locked = false;
    });
    return true;
  }

  toggleWind() {
    if (this.state.status !== "playing" || !this.state.difficulty.windToggle) return;
    setWindEnabled(this.state, !this.state.windEnabled);
    this.registry.set("windEnabled", this.state.windEnabled);
    this.stopShaking();
    this.updateWindButton();
    this.updateHud(this.state.windEnabled ? "Wind on — keep moving!" : "Wind off — take your time.");
  }

  updateWindButton() {
    this.windButton.setText(this.state.windEnabled ? "Wind: On" : "Wind: Off");
  }

  toggleMode() {
    if (this.locked || this.drag || this.press) return;
    this.state.moveMode = this.state.moveMode === "swap" ? "shove" : "swap";
    this.registry.set("moveMode", this.state.moveMode);
    this.select(null);
    this.updateModeButton();
  }

  updateModeButton() {
    this.modeButton.setText(this.state.moveMode === "swap" ? "Mode: Swap" : "Mode: Shove");
  }

  // ---------- combos (drag & drop) ----------

  startComboDrag(item, p) {
    this.select(null);
    const grabbed = this.tray.nearestCell(item, p.x, p.y);
    item.container.setScale(1).setDepth(7);
    this.drag = { item, grabbed, anchor: null, valid: false };

    if (this.state.difficulty.hints) {
      // Highlight every place this combo already matches on the board
      const spots = findAllMatches(this.state.board, item.combo);
      this.renderer.showMatchHints(spots.map((s) => item.combo.cells.map((c) => ({ x: s.x + c.dx, y: s.y + c.dy }))));
      this.updateHud(spots.length
        ? "It's highlighted on the board — drop it there."
        : "Not on the board yet — move pieces to build it.");
    } else {
      this.updateHud("No hints for Cockatoos — find where it fits yourself.");
    }

    this.moveComboDrag(p);
  }

  moveComboDrag(p) {
    const { item, grabbed } = this.drag;
    const combo = item.combo;

    // Where the grabbed block is (floating above the finger)
    const tx = p.x;
    const ty = p.y - LIFT;
    const cell = this.renderer.toCell(tx, ty);

    let anchor = null; // board position of the combo's top-left block
    if (cell) {
      const a = { x: cell.x - grabbed.dx, y: cell.y - grabbed.dy };
      if (fitsOnBoard(this.state.board, combo, a.x, a.y)) anchor = a;
    }
    this.drag.anchor = anchor;

    if (anchor) {
      // Snap onto the grid and show whether it matches
      const { w, h } = shapeBounds(combo);
      const centre = this.renderer.toScreen(anchor.x + (w - 1) / 2, anchor.y + (h - 1) / 2);
      item.container.setPosition(centre.sx, centre.sy).setAlpha(0.65);
      this.drag.valid = matchesAt(this.state.board, combo, anchor.x, anchor.y);
      this.renderer.showPreview(combo.cells.map((c) => ({ x: anchor.x + c.dx, y: anchor.y + c.dy })), this.drag.valid);
    } else {
      const local = this.tray.cellLocal(item, grabbed);
      item.container.setPosition(tx - local.x, ty - local.y).setAlpha(1);
      this.drag.valid = false;
      this.renderer.clearPreview();
    }
  }

  endComboDrag() {
    const { item, anchor, valid } = this.drag;
    this.drag = null;
    this.renderer.clearPreview();
    this.renderer.clearMatchHints();
    item.container.setAlpha(1);

    const result = anchor && valid ? placeCombo(this.state, item.combo.id, anchor.x, anchor.y) : null;

    if (result) {
      // Flash, clear the matched pieces, drop pieces down + new ones in from the top,
      // and swap a new combo into the tray slot
      this.locked = true;
      this.renderer.flashCells(result.cells);
      // Canariana hops down and takes the material for her nest
      const mid = result.cells.reduce((m, c) => { const p = this.renderer.toScreen(c.x, c.y); return { x: m.x + p.sx / result.cells.length, y: m.y + p.sy / result.cells.length }; }, { x: 0, y: 0 });
      swoopStarBird(this, "nest", mid.x, mid.y + 20, 120);
      feedbackCorrect(this);
      this.meter.setValue(this.state.score);
      this.tray.replace(item, result.replacement, result.slot);
      this.renderer.removePieces(result.removed);
      const bonus = result.tBonus ? ` (${result.tBonus} strawberry bonus)` : "";
      const seeds = result.seeds ? ` 🌱 Canariana left you ${result.seeds} seeds: +${result.seeds}!` : "";
      this.updateHud(this.state.status === "won"
        ? `You reached ${this.state.difficulty.target} points!`
        : `Match! +${result.points} point${result.points > 1 ? "s" : ""}${bonus}.${seeds || " The wind calms down."}`);
      this.stopShaking();
      if (result.berryEaten) {
        // A combo used the strawberry: Canariana swoops in for it (Baldnary). The game sleeps underneath and picks
        // up right where it was afterwards (same board, same score), or carries straight on with "Skip"
        this.cancelInteractions();
        this.state.berryTrigger = false; // (once a game)
        const status = this.state.status;
        this.state.status = "paused"; // no moves, no wind while she's here
        this.updateHud("Canariana Grande wants that strawberry…");
        let back = false;
        const carryOn = () => {
          if (back) return;
          back = true;
          this.events.off("wake", carryOn);
          this.state.status = status;
          this.updateHud(status === "won" ? `You reached ${this.state.difficulty.target} points!` : "Back to your nest! The wind calms down.");
          this.finishCombo(result);
        };
        this.events.once("wake", carryOn);
        this.time.delayedCall(900, () => { if (!triggerSecretGame("canariana", this, { keep: true, onSkip: carryOn })) carryOn(); });
        return;
      }
      this.finishCombo(result);
    } else {
      this.tray.returnHome(item);
      if (!anchor) return this.updateHud(DEFAULT_HINT);

      // Dropped on the board in the wrong spot: angry Heather for everyone —
      // and on hardcore (Cockatoo) that first mistake ends the game
      this.renderer.flashCells(item.combo.cells.map((c) => ({ x: anchor.x + c.dx, y: anchor.y + c.dy })), COLORS.matchBad);
      feedbackWrong(this, { y: this.renderer.originY + ((this.state.board.size - 1) / 2) * (this.cell + CELL_GAP) });
      this.mistakes += 1;
      const lost = missCombo(this.state);
      if (this.state.status === "lost") {
        this.updateHud("Wrong spot — and on Cockatoo, one mistake is all it takes.");
        this.stopShaking();
        this.cancelInteractions();
        // Let angry Heather finish, then hateful Heather
        this.time.delayedCall(1100, () => playJumpscare(this, {
          onHome: () => this.goHome(),
          onRetry: () => this.scene.restart({ difficulty: this.state.difficulty.id, quick: this.quick }),
        }));
      } else if (lost > 0) {
        this.meter.setValue(this.state.score);
        this.updateHud(`Wrong spot! −${lost} points.`);
      } else {
        this.updateHud("Those pieces don't match that combo — move some pieces and try again.");
      }
    }
  }

  /** After a combo: the new pieces fall in, and a win ends the game. */
  finishCombo(result) {
    this.time.delayedCall(200, () => {
      this.renderer.spawnPieces(result.spawned);
      this.renderer.settle(this.state.board, () => {
        this.locked = false;
        if (this.state.status === "won") {
          earnPoints(this, { won: true, tier: ["parakeet", "conure", "cockatiel", "macaw"].indexOf(this.state.difficulty.id) + 1, mistakes: this.mistakes });
          this.time.delayedCall(400, () => this.showEnd("Nest complete!", `You reached ${this.state.score} points in ${this.state.turn} moves.`));
        }
      });
    });
  }

  // ---------- HUD / end ----------

  updateHud(hint) {
    const { turn, score } = this.state;
    const { bird, target } = this.state.difficulty;
    fitText(this.statusText.setFontSize(17).setText(`${this.quick ? "⚡ " : ""}${bird}  ·  Score ${score}/${target}  ·  Turn ${turn}`), 250, 24, 11);
    if (hint !== undefined) this.setHint(hint);
  }

  setHint(text) {
    fitText(this.hintText.setFontSize(15).setText(text), HINT_W, 64, 10);
  }

  // ---------- wind ----------

  /** Phaser calls this every frame. */
  update(_time, delta) {
    // The wind pauses while the "Leave this game?" dialog is open
    const event = this.confirmBox ? null : tickGame(this.state, delta);
    const { wind, windEnabled, status } = this.state;

    if (event === "startShaking") {
      this.updateHud("The wind is picking up! Place a combo to calm it.");
    }
    if (event === "blown") {
      this.stopShaking();
      this.cancelInteractions();
      // Hateful Heather, then "Try again" (same bird) or "Return to home"
      playJumpscare(this, {
        onHome: () => this.goHome(),
        onRetry: () => {
          this.stopShaking();
          this.scene.restart({ difficulty: this.state.difficulty.id, quick: this.quick });
        },
      });
    }

    if (status === "playing" && windEnabled && wind.phase === "shaking" && !this.confirmBox) {
      // A gentle wobble that grows a little as time runs out
      const p = windProgress(wind);
      const cam = this.cameras.main;
      if (!cam.shakeEffect.isRunning) cam.shake(140, 0.001 + 0.004 * p);
      const left = Math.ceil((SHAKE_LIMIT_MS - wind.shakeMs) / 1000);
      this.setHint(`The wind is picking up! Place a combo in ${left}s or the nest is lost.`);
    }

    this.drawWindBar();
  }

  drawWindBar() {
    const { x, y, w, h } = this.windBarBox;
    const { wind, windEnabled } = this.state;
    this.windBar.clear();
    this.windBar.fillStyle(COLORS.cell, 1);
    this.windBar.fillRoundedRect(x, y, w, h, h / 2);
    if (!windEnabled) return;
    const p = windProgress(wind);
    const color = wind.phase === "calm" ? COLORS.windCalm : COLORS.windDanger;
    if (p > 0) {
      this.windBar.fillStyle(color, 1);
      this.windBar.fillRoundedRect(x, y, Math.max(w * p, h), h, h / 2);
    }
  }

  stopShaking() {
    this.cameras.main.resetFX();
  }

  /** Put back anything the player was holding when the game ended. */
  cancelInteractions() {
    if (this.drag) {
      this.renderer.clearPreview();
      this.renderer.clearMatchHints();
      this.drag.item.container.setAlpha(1);
      this.tray.returnHome(this.drag.item);
      this.drag = null;
    }
    if (this.press) {
      this.renderer.resetDrag(true);
      this.press = null;
    }
    this.select(null);
  }

  // ---------- home ----------

  /** Home button: go straight home if the game is over, otherwise ask first. */
  askHome() {
    if (this.state.status !== "playing") return this.goHome();
    if (this.confirmBox) return;

    this.cancelInteractions();
    this.stopShaking();

    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const box = this.add.container(0, 0).setDepth(30);
    box.add(this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x0d0b08, 0.82).setInteractive());
    box.add(this.add.text(cx, cy - 60, "Leave this game?", {
      fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color: COLORS.text,
    }).setOrigin(0.5));
    box.add(this.add.text(cx, cy - 22, `Your ${this.state.score} points will be lost.`, {
      fontFamily: FONT, fontSize: "16px", color: COLORS.muted,
    }).setOrigin(0.5));
    box.add(this.add.text(cx, cy + 36, "Keep playing", {
      fontFamily: FONT, fontSize: "19px", fontStyle: "bold", color: "#1d1a14",
      backgroundColor: "#f2d16b", padding: { x: 22, y: 12 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => this.closeConfirm(), { armDelay: POPUP_ARM_MS }));
    box.add(this.add.text(cx, cy + 98, "Leave", {
      fontFamily: FONT, fontSize: "17px", color: COLORS.text,
      backgroundColor: "#3a3226", padding: { x: 18, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => this.goHome(), { armDelay: POPUP_ARM_MS }));
    this.confirmBox = box;
  }

  closeConfirm() {
    this.confirmBox?.destroy();
    this.confirmBox = null;
  }

  goHome() {
    this.stopShaking();
    this.scene.start("HomeScene");
  }

  showEnd(title, subtitle) {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x0d0b08, 0.82).setDepth(20).setInteractive();
    const payout = payoutText(this); // only set after a win
    if (payout) {
      this.add.text(cx, cy - 116, payout, {
        fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#1d1a14",
        backgroundColor: "#f2d16b", padding: { x: 14, y: 7 },
      }).setOrigin(0.5).setDepth(21);
    }
    this.add.text(cx, cy - 60, title, {
      fontFamily: FONT, fontSize: "30px", fontStyle: "bold", color: COLORS.text,
      align: "center", wordWrap: { width: GAME_WIDTH - 40 },
    }).setOrigin(0.5).setDepth(21);
    this.add.text(cx, cy - 10, subtitle, {
      fontFamily: FONT, fontSize: "16px", color: COLORS.muted,
    }).setOrigin(0.5).setDepth(21);
    // Quick game: on to the next random level; otherwise replay this bird
    this.add.text(cx, cy + 50, this.quick ? "Next level ⚡" : "Play again", {
      fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: "#1d1a14",
      backgroundColor: "#f2d16b", padding: { x: 22, y: 12 },
    }).setOrigin(0.5).setDepth(21)
      .setInteractive({ useHandCursor: true })
      .onTap(() => (this.quick
        ? startQuickGame(this, this.quick)
        : this.scene.restart({ difficulty: this.state.difficulty.id })), { armDelay: POPUP_ARM_MS });
    this.add.text(cx, cy + 112, "Home", {
      fontFamily: FONT, fontSize: "17px", color: COLORS.text,
      backgroundColor: "#3a3226", padding: { x: 18, y: 10 },
    }).setOrigin(0.5).setDepth(21)
      .setInteractive({ useHandCursor: true })
      .onTap(() => this.goHome(), { armDelay: POPUP_ARM_MS });
  }
}
