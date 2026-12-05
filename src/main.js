import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from "./game/config.js";
import MenuScene from "./game/scenes/MenuScene.js";
import GameScene from "./game/scenes/GameScene.js";

new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: COLORS.background,
  scale: {
    // Scale the fixed-size game to fit any screen while keeping its shape.
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [MenuScene, GameScene], // the first scene listed starts first
});
