// Loads the artwork, prepares the piece textures, then opens the home screen.

import Phaser from "phaser";
import { buildPieceTextures, preloadPieceImages } from "../ui/PieceArt.js";

export default class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload() {
    preloadPieceImages(this);
    // Pairing art (256×256, transparent background)
    this.load.image("pairing-bird", "assets/pairing/heather.png");
    this.load.image("pairing-cage", "assets/pairing/cage.png");
    this.load.image("pairing-angry", "assets/pairing/heather-angry.png"); // 512×512, flashed on a wrong guess
  }

  create() {
    buildPieceTextures(this);
    this.scene.start("HomeScene");
  }
}
