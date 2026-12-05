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
    // Bird + cage art (256×256, transparent background) — used by Preening, Birddoku and the home screen
    this.load.image("pairing-bird", "assets/images/pairing/heather.png");
    this.load.image("pairing-cage", "assets/images/pairing/cage.png");
    // Home screen game icons (256×256, rounded corners)
    this.load.image("icon-nest", "assets/images/icons/nest.png");
    this.load.image("icon-birddoku", "assets/images/icons/birddoku.png");
    this.load.image("icon-preening", "assets/images/icons/preening.png");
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
