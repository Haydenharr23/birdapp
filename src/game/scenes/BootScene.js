// Loads the artwork, prepares the piece textures, then opens the title screen.

import { lockUnearnedPackSecrets } from "../../../BIRDSSEED/Pack.js";
import { ownsPack, rememberOwnedPacks } from "../../../BIRDSSEED/Owned.js";
import { CASTLE } from "../../../ONCEUPONASEED/PackData.js";
import { TIMELINES } from "../../../TIMELINES/PackData.js";
import { checkTimelinesOwed } from "../../../TIMELINES/Rift.js";
import { defineTimelineArt } from "../../../TIMELINES/RiftArt.js";
import Phaser from "phaser";
import { buildPieceTextures, preloadPieceImages } from "../ui/PieceArt.js";
import { preloadFeedback } from "../ui/Feedback.js";
import { preloadJumpscare } from "../ui/Jumpscare.js";
import { initMusic } from "../ui/Music.js";
import { initSfx } from "../ui/Sfx.js";
import { buildSeedTextures } from "../ui/SeedArt.js";
import { buildFruitTextures } from "../ui/FruitArt.js";
import { buildBirdinationTextures } from "../ui/BirdArt.js";
import { buildSecretPlaceholder, defineLazyPets, preloadPetArt } from "../ui/PetArt.js";
import { pinLazy } from "../ui/LazyArt.js";
import { migrateSkinIds, removeCheatedBirds } from "../ui/Points.js";
import { hideSplash, setSplash, startBackgroundLoad } from "../ui/Loading.js";
import { homeBirds } from "../ui/HomeBirds.js";
import { checkCastleComplete, dropOldCastleEggs } from "../../../ONCEUPONASEED/Castle.js";

export default class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload() {
    // (each tidy-up of the save on its own: one going wrong must never stop the game from starting)
    for (const fix of [
      migrateSkinIds, // renamed skin pictures keep belonging to you
      removeCheatedBirds, // dev-mode birds only last one session
      lockUnearnedPackSecrets, // WILD BIRD TOUR only with all 5 Birdy Froot skins
      dropOldCastleEggs, // Once Upon a Seed... no longer has eggs
      () => ownsPack(CASTLE) && checkCastleComplete(), // CastleCrawl skins already earned (rules changed since) are given
      () => ownsPack(TIMELINES) && checkTimelinesOwed(), // Timelines Heathers earned on another device
      rememberOwnedPacks, // a pack unlocked from here on reloads the game (BIRDSSEED/Owned.js)
    ]) { try { fix(); } catch (e) { console.error(e); } }
    // Only what the title screen needs loads here (the page's bar fills as it goes); the rest
    // (every other bird picture, Birditaire's cards...) loads behind the title screen: create() below
    this.load.on("progress", setSplash);
    // Every bird picture is a lazy texture (ui/LazyArt.js): it loads when something first draws it, and is let
    // go again once nobody has for a while. Only your title-screen birds load now, and stay in.
    defineLazyPets(this);
    defineTimelineArt(this.textures); // (A Tear Through Timelines' monsters, bosses, artifacts and characters)
    let titleBirds = [];
    try { titleBirds = homeBirds().map((h) => h.item); } catch (e) { console.error(e); }
    preloadPetArt(this, titleBirds); // (Heather in the middle, and the birds flying past)
    pinLazy(titleBirds.map((i) => i.key));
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
    for (const name of ["seed-rush", "bubble-bird-pop", "retreat", "flocking", "color-flock", "house-tour", "birdination", "birditaire", "grand-birdano", "mini-games", "castle-crawl", "timelines"]) {
      this.load.image(`icon-${name}`, `assets/images/icons/${name}.png`);
    }
    // Right/wrong sounds + angry Heather, used by every game
    preloadFeedback(this);
    // Losing a game: "you've angered her..." + hateful Heather video + scream
    preloadJumpscare(this);
  }

  create() {
    buildPieceTextures(this);
    initMusic(this.sound); // original background music (respects the Music setting)
    initSfx(this.sound); // Seed Rush's synthesized chirps and pops
    buildSeedTextures(this); // Seed Rush's six treats + special markings, drawn in code (Grand Birdano uses them too)
    buildFruitTextures(this); // Bubble Bird Pop's six fruit orbs, drawn in code
    buildBirdinationTextures(this); // every drawn bird, as lazy textures (drawn the first time one's shown)
    // (each game's own art (Retreat's room, Flocking's bushes, Color Flock's tiles, Birditaire's cards, Cage
    // Round Up's sky) is made or loaded when you press play, in that game's scene)
    buildSecretPlaceholder(this);
    // The title screen draws text in Pacifico and Creepster: wait until both
    // are loaded (or 2.5 s at most), so it never shows a plain fallback font
    const fonts = document.fonts
      ? Promise.all([document.fonts.load('40px "Pacifico"'), document.fonts.load('40px "Creepster"'), document.fonts.load('40px "UnifrakturMaguntia"'), document.fonts.load('bold 40px "Cinzel"')])
      : Promise.resolve();
    const timeout = new Promise((resolve) => setTimeout(resolve, 2500));
    Promise.race([fonts, timeout]).catch(() => {}).finally(() => {
      // (launch, not start: this scene keeps running to load the rest in the background)
      this.scene.launch("TitleScene");
      hideSplash();
      this.load.off("progress", setSplash);
      startBackgroundLoad(this, () => {}, (s) => s.scene.stop()); // (nothing left to load up front: this scene's job is done)
    });
  }
}
