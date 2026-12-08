// Loads the artwork, prepares the piece textures, then opens the title screen.

import { lockUnearnedPackSecrets } from "../../../BIRDSSEED/Pack.js";
import Phaser from "phaser";
import { buildPieceTextures, preloadPieceImages } from "../ui/PieceArt.js";
import { preloadFeedback } from "../ui/Feedback.js";
import { preloadJumpscare } from "../ui/Jumpscare.js";
import { initMusic } from "../ui/Music.js";
import { initSfx } from "../ui/Sfx.js";
import { buildSeedTextures } from "../ui/SeedArt.js";
import { buildFruitTextures } from "../ui/FruitArt.js";
import { prepareRetreatArt } from "./RetreatScene.js";
import { buildFlockingTextures } from "./FlockingScene.js";
import { buildColorFlockTextures } from "./ColorFlockScene.js";
import { buildCardTextures } from "../ui/CardArt.js";
import { buildBirdinationTextures } from "../ui/BirdArt.js";
import { buildSecretPlaceholder, preloadPetArt } from "../ui/PetArt.js";
import { migrateSkinIds, removeCheatedBirds } from "../ui/Points.js";

export default class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload() {
    migrateSkinIds(); // renamed skin pictures keep belonging to you
    removeCheatedBirds(); // dev-mode birds only last one session
    lockUnearnedPackSecrets(); // WILD BIRD TOUR only with all 5 Birdy Froot skins
    preloadPetArt(this); // pet bird + secret pictures ("Unlockable Skins", via src/assets/skins)
    preloadPieceImages(this);
    // Bird + cage art (256×256, transparent background) — used by Preening, Birddoku and the home screen
    this.load.image("heather", "assets/images/preening/heather.png");
    this.load.image("strawberry-tile", "assets/images/nest-building/strawberry.png"); // Nesting's strawberry tile (ui/BerryArt.js)
    this.load.image("cage", "assets/images/preening/cage.png");
    // Home screen game icons (256×256, rounded corners)
    this.load.image("icon-nest-building", "assets/images/icons/nest-building.png");
    this.load.image("icon-birddoku", "assets/images/icons/birddoku.png");
    this.load.image("icon-preening", "assets/images/icons/preening.png");
    this.load.image("icon-cage-round-up", "assets/images/icons/cage-round-up.png");
    for (const name of ["seed-rush", "bubble-bird-pop", "retreat", "flocking", "color-flock", "house-tour", "birdination", "birditaire", "grand-birdano", "mini-games"]) {
      this.load.image(`icon-${name}`, `assets/images/icons/${name}.png`);
    }
    // Birditaire's photo cards: one folder per colour (suit), one file per rank
    for (const suit of ["dark", "light", "orange", "yellow"]) {
      ["ace", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "jack", "queen", "king"].forEach((rank, i) => {
        this.load.image(`card-src-${suit}-${i + 1}`, `assets/images/birditaire/${suit}/${rank}.png`);
      });
    }
    // Cage Round Up background (1500×844 — pans sideways as Heather flies)
    this.load.image("cage-round-up-bg", "assets/images/cage-round-up/background.png");
    // Right/wrong sounds + angry Heather, used by every game
    preloadFeedback(this);
    // Losing a game: "you've angered her..." + hateful Heather video + scream
    preloadJumpscare(this);
  }

  create() {
    buildPieceTextures(this);
    initMusic(this.sound); // original background music (respects the Music setting)
    initSfx(this.sound); // Seed Rush's synthesized chirps and pops
    buildSeedTextures(this); // Seed Rush's six treats + special markings, drawn in code
    buildFruitTextures(this); // Bubble Bird Pop's six fruit orbs, drawn in code
    prepareRetreatArt(this); // Retreat's room, obstacles, hand and bookshelf
    buildFlockingTextures(this); // Flocking's bush and empty nest
    buildColorFlockTextures(this); // Color Flock's six patterned tiles
    buildCardTextures(this); // Birditaire's 52 cards + back
    buildBirdinationTextures(this); // every Birdination bird + spotlight
    buildSecretPlaceholder(this);
    // The title screen draws text in Pacifico and Creepster: wait until both
    // are loaded (or 2.5 s at most), so it never shows a plain fallback font
    const fonts = document.fonts
      ? Promise.all([document.fonts.load('40px "Pacifico"'), document.fonts.load('40px "Creepster"'), document.fonts.load('40px "UnifrakturMaguntia"')])
      : Promise.resolve();
    const timeout = new Promise((resolve) => setTimeout(resolve, 2500));
    Promise.race([fonts, timeout]).catch(() => {}).finally(() => this.scene.start("TitleScene"));
  }
}
