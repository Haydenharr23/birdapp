// ↻ Replay: a button on every game and secret mini-game screen that starts
// the same game over, on the same level (Phaser's restart keeps the scene's
// data: the difficulty, a quick game, which secret mini-game…). Mid-game it
// asks first, so a stray tap never throws away a good run.
//
// Not shown on a 📅 daily puzzle (one try a day) or a 🔮 Feather Oracle
// reading (already paid for).

import { keepTextClearOfButtons } from "./ClearButtons.js";
import { GAME_WIDTH } from "../config.js";
import { FONT, setReplayProvider, showDialog } from "./Common.js";
import { isDailyActive } from "./Daily.js";
import { SCENE_GAMES } from "./Secrets.js";
import { tick } from "./Sfx.js";

// A mini-game played on a second copy of its game's screen (ui/SecretGames.js: "HouseTourScene~mini",
// while the real game sleeps underneath) counts as that screen, but as a mini-game: no daily puzzle.
const MINI = "~mini";
const baseKey = (key) => (key?.endsWith(MINI) ? key.slice(0, -MINI.length) : key);
const SECRET_SCENES = ["BattleScene", "WitchDuelScene", "BerryScene", "HideSeekScene", "PinballScene", "SimonScene", "MallScene"];
// Where it goes on each screen (it has to miss the titles and the HUD):
//   right: its right edge, y: its top; cx: centred there instead
const WITH_MUTE = { right: GAME_WIDTH - 70, y: 14 }; // just left of the 🔊 button
const SPOTS = {
  BirdinationScene: WITH_MUTE, BirditaireScene: WITH_MUTE, ColorFlockScene: WITH_MUTE, FlockingScene: WITH_MUTE,
  HouseTourScene: WITH_MUTE, RetreatScene: WITH_MUTE, SeedRushScene: WITH_MUTE,
  BubbleBirdPopScene: { right: GAME_WIDTH - 14, y: 56 }, // under the 🔊 (the title is wide)
  NestBuildingScene: { cx: 231, y: 14 }, // between the Wind and Mode toggles
};
const DEFAULT_SPOT = { right: GAME_WIDTH - 14, y: 14 }; // the top-right corner

/**
 * Play this game again (same level, quick game or secret mini-game), or null
 * where that isn't allowed: not a game screen, a 📅 daily puzzle, a 🔮 reading.
 */
export function replayAction(scene) {
  const key = baseKey(scene?.scene?.key);
  if (!key || !(key in SCENE_GAMES || SECRET_SCENES.includes(key))) return null;
  if (scene.divination || (scene.scene.key === key && isDailyActive(SCENE_GAMES[key]))) return null;
  return () => scene.scene.restart();
}
// every end-of-game dialog (ui/Common.js showDialog) offers "↻ Play again"
setReplayProvider(replayAction);

/** Call once at start-up: every game scene gets a ↻ each time it's created. */
export function installReplay(game) {
  const hook = () => {
    for (const key of [...Object.keys(SCENE_GAMES), ...SECRET_SCENES]) {
      const scene = game.scene.getScene(key);
      scene?.events.on("create", () => { addReplayButton(scene); keepTextClearOfButtons(scene); });
    }
  };
  if (game.scene.isBooted) hook();
  else game.events.once("ready", () => setTimeout(hook, 0)); // (the scenes exist once the scene manager has booted)
}

/** A screen added after start-up (a mini-game's copy of a game screen): give it the ↻ too. */
export function watchReplay(scene) {
  scene.events.on("create", () => { addReplayButton(scene); keepTextClearOfButtons(scene); });
}

function addReplayButton(scene) {
  const key = baseKey(scene.scene.key);
  if (scene.divination || (scene.scene.key === key && isDailyActive(SCENE_GAMES[key]))) return;
  const spot = SPOTS[key] ?? DEFAULT_SPOT;
  const btn = scene.add.text(0, spot.y, "↻", {
    fontFamily: FONT, fontSize: "22px", fontStyle: "bold", color: "#f3ead8",
    backgroundColor: "#3a3226", padding: { x: 0, y: 6 }, fixedWidth: 46, align: "center",
  }).setDepth(10).setInteractive({ useHandCursor: true });
  if (spot.cx !== undefined) btn.setOrigin(0.5, 0).setX(spot.cx);
  else btn.setOrigin(1, 0).setX(spot.right);
  btn.onTap(() => askReplay(scene));
}

/** Start over now (the game's over) or after a "Start over?" (mid-game). */
function askReplay(scene) {
  if (scene.__replayBox) return;
  tick();
  const restart = () => scene.scene.restart();
  if (scene.ended || scene.state?.status === "won" || scene.state?.status === "lost") return restart();
  if (scene.dialog || scene.confirmBox) return; // (another dialog is open)
  const close = () => { box.destroy(); scene.__replayBox = null; scene.dialog = null; if ("confirmBox" in scene) scene.confirmBox = null; };
  const box = showDialog(scene, {
    title: "Start over?",
    message: "Replay this level from the beginning.\nThis game's progress will be lost.",
    primary: { label: "↻ Start over", onPress: () => { close(); restart(); } },
    secondary: { label: "Keep playing", onPress: close },
    depth: 9500,
  });
  scene.__replayBox = box;
  scene.dialog = box; // (games pause while a dialog is open)
  if ("confirmBox" in scene) scene.confirmBox = box; // (Nesting's wind pauses for this one)
  scene.events.once("shutdown", () => { scene.__replayBox = null; });
}
