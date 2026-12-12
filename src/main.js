import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT } from "./game/config.js";
import BootScene from "./game/scenes/BootScene.js";
import TitleScene from "./game/scenes/TitleScene.js";
import { featherTransition } from "./game/ui/FeatherTransition.js";
import { installTapHandling } from "./game/ui/Tap.js";
import { RES, installHiDpi, installHiDpiInput } from "./game/ui/HiDpi.js";
import { installLazyArt } from "./game/ui/LazyArt.js";
import { installCrashReports } from "./game/ui/CrashReports.js";
import { musicState } from "./game/ui/Music.js";
import { installCodes } from "./game/ui/Codes.js";
import { installDevMode } from "./game/ui/DevMode.js";
import { installDarkTone } from "./game/ui/Backdrop.js";
import HomeScene from "./game/scenes/HomeScene.js";
import AviaryScene from "./game/scenes/AviaryScene.js";
import NestBuildingMenuScene from "./game/scenes/NestBuildingMenuScene.js";
import NestBuildingScene from "./game/scenes/NestBuildingScene.js";
import BirddokuScene from "./game/scenes/BirddokuScene.js";
import PreeningScene from "./game/scenes/PreeningScene.js";
import CageRoundUpScene from "./game/scenes/CageRoundUpScene.js";
import SeedRushScene from "./game/scenes/SeedRushScene.js";
import BubbleBirdPopScene from "./game/scenes/BubbleBirdPopScene.js";
import RetreatScene from "./game/scenes/RetreatScene.js";
import FlockingScene from "./game/scenes/FlockingScene.js";
import ColorFlockScene from "./game/scenes/ColorFlockScene.js";
import HouseTourScene from "./game/scenes/HouseTourScene.js";
import BirdinationScene from "./game/scenes/BirdinationScene.js";
import BirditaireScene from "./game/scenes/BirditaireScene.js";
import DonateScene from "./game/scenes/DonateScene.js";
// secret mini-games with their own screen (ui/SecretGames.js)
import BattleScene from "./game/scenes/secret/BattleScene.js";
import WitchDuelScene from "./game/scenes/secret/WitchDuelScene.js";
import BerryScene from "./game/scenes/secret/BerryScene.js";
import HideSeekScene from "./game/scenes/secret/HideSeekScene.js";
import PinballScene from "./game/scenes/secret/PinballScene.js";
import MallScene from "./game/scenes/secret/MallScene.js";
import SimonScene from "./game/scenes/secret/SimonScene.js";
// the BIRDSSEED pack (everything in BIRDSSEED/): the Shop, Grand Birdano and its secret mini-games
import ShopScene from "../BIRDSSEED/ShopScene.js";
import GrandBirdanoScene from "../BIRDSSEED/GrandBirdanoScene.js";
import BirdlyBlocksScene from "../BIRDSSEED/BirdlyBlocksScene.js";
import FriendsScene from "./game/scenes/FriendsScene.js";
import DebutScene from "../BIRDSSEED/DebutScene.js";
import DebutTaleScene from "../BIRDSSEED/DebutTaleScene.js";
import BrookeHoopsScene from "../BIRDSSEED/BrookeHoopsScene.js";
import HiatusStationScene from "../BIRDSSEED/HiatusStationScene.js";
// the Once Upon a Seed... pack (everything in ONCEUPONASEED/): CastleCrawl, its rooms and its secret mini-game
import CastleScene from "../ONCEUPONASEED/CastleScene.js";
import CastleShopScene from "../ONCEUPONASEED/CastleShopScene.js";
import CastleTaleScene from "../ONCEUPONASEED/CastleTaleScene.js";
import CastleHallScene from "../ONCEUPONASEED/CastleHallScene.js";
import CastleForgeScene from "../ONCEUPONASEED/CastleForgeScene.js";
import CastlePantryScene from "../ONCEUPONASEED/CastlePantryScene.js";
import CastleGreenhouseScene from "../ONCEUPONASEED/CastleGreenhouseScene.js";
import CastleClimbScene from "../ONCEUPONASEED/CastleClimbScene.js";
import CastleSongScene from "../ONCEUPONASEED/CastleSongScene.js";
import CastleDragonScene from "../ONCEUPONASEED/CastleDragonScene.js";
import CastleWitchScene from "../ONCEUPONASEED/CastleWitchScene.js";
import CastleJungleScene from "../ONCEUPONASEED/CastleJungleScene.js";
// the A Tear Through Timelines pack (everything in TIMELINES/): the castle hall, the story, and the mini-games
import RiftHallScene from "../TIMELINES/RiftHallScene.js";
import RiftTaleScene from "../TIMELINES/RiftTaleScene.js";
import RiftShopScene from "../TIMELINES/RiftShopScene.js";
import { RiftRunScene, RiftLanesScene, RiftSneakScene, RiftArenaScene, RiftAimScene, RiftHopScene } from "../TIMELINES/games/Action.js";
import { RiftPromptsScene, RiftMemoryScene, RiftPipesScene, RiftMazeScene, RiftOrderScene, RiftSpotScene, RiftJigsawScene, RiftChipScene, RiftRingsScene } from "../TIMELINES/games/Puzzle.js";
import { RiftLaunchScene, RiftClashScene, RiftWhackScene } from "../TIMELINES/games/Skill.js";
import { RiftBossScene, RiftSealScene, RiftCollideScene } from "../TIMELINES/games/Boss.js";
import { RiftSuitScene, RiftWiringScene, RiftCoordsScene } from "../TIMELINES/games/Start.js";
import { RiftFlockScene } from "../TIMELINES/games/Flock.js";
import { RiftTumblerScene, RiftPairsScene, RiftRhythmScene, RiftBeamScene, RiftSlideScene, RiftAssembleScene, RiftStackScene } from "../TIMELINES/games/More.js";
import { RiftSteerScene, RiftSprintScene, RiftDashScene, RiftWireScene, RiftLaserGridScene, RiftIceSlideScene, RiftThrowScene, RiftSearchScene, RiftDeflectScene, RiftSurfScene } from "../TIMELINES/games/Motion.js";
import { restoreNativeCopy } from "./game/ui/SaveBackup.js";
import { checkPurchasesOnLaunch } from "./game/ui/Store.js";
import { handleDonationReturn } from "./game/ui/WebPayments.js";
import { installViewportGuard } from "./game/ui/Viewport.js";
import { installAudioKeeper } from "./game/ui/AudioKeeper.js";
import { installCloudSync } from "./game/ui/CloudSync.js";
import { startPresence } from "./game/ui/Friends.js";
import { installLive } from "./game/ui/Live.js";
import { currentBackdropColor } from "./game/ui/Backdrop.js";
import { installReplay } from "./game/ui/Replay.js";

// The iPhone app keeps its own copy of the save: put it back first if iOS
// cleared the web storage (ui/SaveBackup.js). Reloads if it restored one.
if (await restoreNativeCopy()) await new Promise(() => {});

// Draw at the screen's real pixel density so text and lines are sharp on retina
// screens. Scenes still lay things out on the 390×844 logical screen (see ui/HiDpi.js).
installHiDpi();
installDarkTone(Phaser); // dark buttons take the backdrop's colour (ui/Backdrop.js)
// Your birds, stars and settings live in this browser's storage: ask the
// browser to keep it for good (not clear it when space runs low)
navigator.storage?.persist?.().catch(() => {});

// The page itself takes your background colour straight away, too
document.body.style.background = `#${currentBackdropColor().toString(16).padStart(6, "0")}`;

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  width: GAME_WIDTH * RES,
  height: GAME_HEIGHT * RES,
  // the loading screen shows your background colour (not a dark flash before the title screen)
  backgroundColor: `#${currentBackdropColor().toString(16).padStart(6, "0")}`,
  scale: {
    // Scale the fixed-size game to fit any screen while keeping its shape.
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  // The first scene listed starts first. TitleScene is the start-up screen; HomeScene is the game menu.
  scene: [BootScene, TitleScene, HomeScene, AviaryScene, NestBuildingMenuScene, NestBuildingScene, BirddokuScene, PreeningScene, CageRoundUpScene, SeedRushScene, BubbleBirdPopScene, RetreatScene, FlockingScene, ColorFlockScene, HouseTourScene, BirdinationScene, BirditaireScene, DonateScene, BattleScene, WitchDuelScene, BerryScene, HideSeekScene, PinballScene, SimonScene, MallScene, ShopScene, GrandBirdanoScene, DebutScene, DebutTaleScene, BrookeHoopsScene, HiatusStationScene, BirdlyBlocksScene, FriendsScene,
    CastleScene, CastleShopScene, CastleTaleScene, CastleHallScene, CastleForgeScene, CastlePantryScene, CastleGreenhouseScene, CastleClimbScene, CastleSongScene, CastleDragonScene, CastleWitchScene, CastleJungleScene,
    RiftHallScene, RiftTaleScene, RiftShopScene, RiftRunScene, RiftLanesScene, RiftSneakScene, RiftArenaScene, RiftAimScene, RiftHopScene,
    RiftPromptsScene, RiftMemoryScene, RiftPipesScene, RiftMazeScene, RiftOrderScene, RiftSpotScene, RiftJigsawScene, RiftChipScene, RiftRingsScene,
    RiftLaunchScene, RiftClashScene, RiftWhackScene,
    RiftBossScene, RiftSealScene, RiftCollideScene, RiftSuitScene, RiftWiringScene, RiftCoordsScene, RiftFlockScene,
    RiftTumblerScene, RiftPairsScene, RiftRhythmScene, RiftBeamScene, RiftSlideScene, RiftAssembleScene, RiftStackScene,
    RiftSteerScene, RiftSprintScene, RiftDashScene, RiftWireScene, RiftLaserGridScene, RiftIceSlideScene, RiftThrowScene, RiftSearchScene, RiftDeflectScene, RiftSurfScene],
});

installHiDpiInput(game);
installLazyArt(game, Phaser); // bird pictures only take memory while they're on screen (ui/LazyArt.js)
installCrashReports(game); // 🧯 crashes and code errors go to the Worker, for review (ui/CrashReports.js)
installAudioKeeper(game); // the sound comes back after the background, a phone call or sitting idle (ui/AudioKeeper.js)
installViewportGuard(game); // phones' browsers: no stray zoom or scroll, and re-fit when the visible area changes (ui/Viewport.js)
installLive(game); // 🎮 friends can watch you, race you and join you (ui/Live.js)
startPresence(); // 🟢 friends see you online while the game is open (ui/Friends.js)
installCloudSync(game); // ☁️ signed-in devices share one game: changes go up and come down by themselves (ui/CloudSync.js)
checkPurchasesOnLaunch(); // the iPhone app: re-check App Store purchases (ui/Store.js)
handleDonationReturn(); // the website: back from Stripe Checkout with ?session_id= (ui/WebPayments.js)

// The page around the game (behind the notch and the home bar on iPhones)
// takes the background colour too, so the game blends into the edges.
let edge = null;
game.events.on("poststep", () => {
  // the page around the game: the backdrop's colour, unless the scene on screen paints its own (edgeCss, e.g. Grand Birdano's sky)
  const own = game.scene.getScenes(true).find((sc) => sc.edgeCss)?.edgeCss;
  const c = own ?? `#${currentBackdropColor().toString(16).padStart(6, "0")}`;
  if (c !== edge) { edge = c; document.body.style.background = c; }
});
installDevMode(game); // dev codes + the dev mode badge (ui/DevMode.js)
installReplay(game); // ↻ on every game and mini-game screen (ui/Replay.js)
installCodes(game); // the 🔑 codes & easter eggs box, and "twin"/"lorikeet" typed on a keyboard (ui/Codes.js)

// Reliable taps: buttons need the finger to go down AND up on them (see ui/Tap.js)
installTapHandling(game);

// Every screen change (start or restart, from anywhere in the app) plays the
// falling-feathers transition, and the screen switches behind the feathers.
// The very first switch, from the loading screen, happens straight away.
const ScenePlugin = Phaser.Scenes.ScenePlugin.prototype;
const startScene = ScenePlugin.start;
const restartScene = ScenePlugin.restart;
// A start with no data is a fresh start: Phaser would otherwise hand the
// scene whatever data it was last started with (e.g. a finished Bird
// Divination or quick game leaking into a normal game). restart() still reuses it.
ScenePlugin.start = function (key, data = {}) {
  if (this.key === "BootScene") return startScene.call(this, key, data);
  featherTransition(() => startScene.call(this, key, data));
  return this;
};
ScenePlugin.restart = function (data) {
  featherTransition(() => restartScene.call(this, data));
  return this;
};

globalThis.__ffGame = game; // (BIRDSSEED/Owned.js: a pack reload waits until you're off a game)

// Development only: lets automated tests look at the running game (stripped from real builds)
if (import.meta.env.DEV) {
  window.__fallingFeathers = game;
  window.__musicState = musicState;
}
