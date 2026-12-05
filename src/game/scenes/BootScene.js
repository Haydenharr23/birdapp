// Loads the artwork, prepares the piece textures, then opens the home screen.

import Phaser from "phaser";
import { buildPieceTextures, preloadPieceImages } from "../ui/PieceArt.js";
import { preloadFeedback } from "../ui/Feedback.js";
import { preloadJumpscare } from "../ui/Jumpscare.js";

export default class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload() {
    preloadPieceImages(this);
    // Pairing art (256×256, transparent background)
    this.load.image("pairing-bird", "assets/images/pairing/heather.png");
    this.load.image("pairing-cage", "assets/images/pairing/cage.png");
    // Right/wrong sounds + angry Heather, used by every game
    preloadFeedback(this);
    // Losing a game: "you've angered her..." + hateful Heather video + scream
    preloadJumpscare(this);
  }

  create() {
    buildPieceTextures(this);
    this.scene.start("HomeScene");
  }
}
