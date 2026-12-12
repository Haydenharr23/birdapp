// The home screen (game menu). A tab for every game sits along the top in two
// rows of seven (the last tab, ✨ Mini-games, lists the secret mini-games
// you've unlocked, to play again any time); the selected game gets a page underneath with:
//   - a big logo and the game's name
//   - "Birdscription": what the game is about
//   - Modes & options: that game's settings (board size, level, bird, draw…)
//   - ▶ Play and ⚡ Quick (a Quick game that shuffles just this game)
//   - Rules: how to play, in a few short bullets
// At the bottom: ⚡ Quick game across every game. ⚙ Settings is top-right.
// The selected tab is remembered (setting "homeTab"). The page and tabs are a
// darker shade of whatever the background is showing, so they follow it as it
// rotates, with a black outline.

import Phaser from "phaser";
import { birdName } from "../logic/Collection.js";
import { COLORS, DIFFICULTIES, GAME_WIDTH } from "../config.js";
import { FONT, addButton, addHomeButton, fitText } from "../ui/Common.js";
import { BIRDDOKU_SIZES, PUZZLE_SIZES, getSettings, setSetting } from "../ui/Settings.js";
import { LEVELS as ROUNDUP_LEVELS } from "../logic/CageRoundUp.js";
import { LEVELS as SEED_RUSH_LEVELS } from "../logic/SeedRush.js";
import { LEVELS as BUBBLE_LEVELS } from "../logic/BubbleBirdPop.js";
import { WAVES_TO_WIN as WAVES_TO_WIN_CF } from "../logic/ColorFlock.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { openSettingsPanel } from "../ui/SettingsPanel.js";
import { getWallet } from "../ui/Points.js";
import { BIRDINATION_UNLOCK, birdinationUnlocked } from "../logic/Wallet.js";
import { LEVELS, LEVEL_NAMES, numberedName } from "../logic/Difficulty.js";
import { SHADES, addPastelBackdrop, currentBackdropColor, tone } from "../ui/Backdrop.js";
import { MAPS, chooseMap, chosenMap, mapLocked, mapMiniGame, visibleMaps } from "../ui/Maps.js";
import { dailyPrize, dailyTried, dailyWonToday, startDaily } from "../ui/Daily.js";
import { ownsPack } from "../../../BIRDSSEED/Owned.js";
import { CASTLE, CASTLE_LEVELS } from "../../../ONCEUPONASEED/PackData.js";
import { record as castleRecord } from "../../../ONCEUPONASEED/Castle.js";
import { drawCastle } from "../../../ONCEUPONASEED/CastleScenery.js";
import { TIMELINES, WORLDS as TL_WORLDS } from "../../../TIMELINES/PackData.js";
import { openPack as openTimelines, record as timelinesRecord } from "../../../TIMELINES/Rift.js";
import { riftKey } from "../../../TIMELINES/RiftArt.js";
import { MODES, modeById, prizeText } from "../../../BIRDSSEED/GrandBirdano.js";
import { playableBirds, record, saveRecord } from "../../../BIRDSSEED/Pack.js";
import { MINIGAME_TITLES, startSecretGame, unlockedMiniGames } from "../ui/SecretGames.js";
import { ANY_EXCLUDE, PIECE_EXTRAS, PIECE_GAMES, PIECE_PAGE, isWatcher, choosePiece, chosenPiece, fitPiece, isAnyGame, ownedPieces, pieceOptions } from "../ui/Pieces.js";

const PAGE_SHADE = SHADES.card;
const TAB_SHADE = SHADES.strip;
const CHIP_SHADE = SHADES.chip;
const ON_CARD = "#ffffff";
const ON_CARD_SOFT = "#f1ece2";
const YELLOW = 0xf2d16b;

// (two rows of tabs: seven to a row, or more, narrower, once packs add games)
let TAB_COLS = 7;
let TAB_W = 50;
const TAB_H = 70; // tall enough for a big, easy-to-see icon
const TAB_GAP = 3;
let TAB_ICON = 42;
let TABS_LEFT = (GAME_WIDTH - (TAB_COLS * TAB_W + (TAB_COLS - 1) * TAB_GAP)) / 2;
function layoutTabs(count) {
  TAB_COLS = Math.max(7, Math.ceil(count / 2));
  TAB_W = Math.min(50, Math.floor((GAME_WIDTH - 16 - (TAB_COLS - 1) * TAB_GAP) / TAB_COLS));
  TAB_ICON = Math.min(42, TAB_W - 8);
  TABS_LEFT = (GAME_WIDTH - (TAB_COLS * TAB_W + (TAB_COLS - 1) * TAB_GAP)) / 2;
}
const TABS_TOP = 62;
const PAGE = { x: 12, y: TABS_TOP + 2 * TAB_H + TAB_GAP + 10, w: GAME_WIDTH - 24 };
PAGE.h = 780 - PAGE.y;
const PAD = 18; // page padding
const INNER_W = PAGE.w - PAD * 2;
const LOGO = 120;

// Easy / Normal / Hard (logic/Difficulty.js)
const levelChips = (key) => ({ label: "Level", key, values: LEVELS, text: (l) => LEVEL_NAMES[l] });
const sizeChips = (key, values = PUZZLE_SIZES) => ({ label: "Size", key, values, text: (n) => `${n}×${n}` });

export const GAMES = [
  {
    id: "nest", tab: "Nest", icon: "icon-nest-building", scene: "NestBuildingScene", title: "Nesting",
    story: "Help Canariana Grande build a nest.",
    blurb: "Shuffle feathers, paper, straw, sticks and seeds into matching combos and build your nest before the wind blows it away.",
    chips: { label: "Level", key: "nestLevel", values: DIFFICULTIES.map((d) => d.id), text: (id) => DIFFICULTIES.find((d) => d.id === id).bird },
    playData: () => ({ difficulty: getSettings().nestLevel }),
    rules: [
      "Feathers move diagonally, paper up and down, straw side to side, and seeds any way. Sticks only move when shoved, and strawberries never move.",
      "Drag a combo from the tray onto pieces that all match it to score a point per square. Strawberries count as any piece and add a bonus, then they're used up.",
      "Reach your bird's target score to win.",
      "Wait 15 seconds without moving and the wind starts. Place a combo within 10 seconds or it takes the nest.",
    ],
  },
  {
    id: "birddoku", tab: "Birddoku", icon: "icon-birddoku", scene: "BirddokuScene", title: "Birddoku",
    story: "Help Heather seat the whole flock.",
    blurb: "A logic puzzle for bird brains (the good kind). Seat one bird in every row, column and color region.",
    chips: sizeChips("birddokuSize", BIRDDOKU_SIZES),
    rules: [
      "Place exactly one bird in every row, every column and every color region.",
      "No two birds can touch, not even diagonally.",
      "Double-tap to place a bird. Tap or swipe to X squares out.",
      "A wrong bird costs one of 3 hearts. Lose all 3 and the game is over.",
    ],
  },
  {
    id: "preening", tab: "Preening", icon: "icon-preening", scene: "PreeningScene", title: "Preening",
    story: "Help Heather settle everyone beside their cages.",
    blurb: "Tuck one bird beside every cage without anyone bumping wings. The numbers on the edges keep everyone in line.",
    chips: sizeChips("preeningSize"),
    rules: [
      "Every cage gets exactly one bird right next to it: up, down, left or right.",
      "The numbers along the edge say how many birds go in that row or column.",
      "No two birds can touch, not even diagonally.",
      "Double-tap to place a bird, tap or swipe to X squares. A wrong bird costs one of 3 hearts.",
    ],
  },
  {
    id: "roundup", tab: "Round Up", icon: "icon-cage-round-up", scene: "CageRoundUpScene", title: "Cage Round Up",
    story: "Help Heather fly home to her cage.",
    blurb: "Flap Heather through the perches and home to her cage. It's a flight of fancy, so don't wing it.",
    chips: { label: "Level", key: "roundupLevel", values: ROUNDUP_LEVELS.map((l) => l.id), text: (id) => ROUNDUP_LEVELS.find((l) => l.id === id).bird },
    rules: [
      "Tap to flap. Gravity pulls Heather back down.",
      "Fly through the gaps between the perches and into the open cage at the end.",
      "Hitting a perch, the ground or the ceiling, or missing the cage, costs a heart.",
      "Each bird is faster, with narrower gaps. Cockatoo adds gusts of wind.",
    ],
  },
  {
    id: "seedrush", tab: "Seed Rush", icon: "icon-seed-rush", scene: "SeedRushScene", title: "Seed Rush",
    story: "Help Herbie collect seeds.",
    blurb: "Swap treats on the feeding board to line up 3 or more. Set off shredders and seed bombs for a seriously seedy score.",
    chips: { label: "Level", key: "seedRushLevel", values: SEED_RUSH_LEVELS.map((l) => l.level), text: (n) => numberedName(n) },
    rules: [
      "Swap two neighboring treats to line up 3 or more of the same kind.",
      "4 in a line makes a Line Shredder. 5 in a line, or an L or T shape, makes a Seed Bomb.",
      "Cascades score more each round.",
      "Reach the target score within 25 moves to win.",
    ],
  },
  {
    id: "bubble", tab: "Bubble", icon: "icon-bubble-bird-pop", scene: "BubbleBirdPopScene", title: "Bubble Bird Pop",
    story: "Help Wednesday make a tasty snack.",
    blurb: "Aim, bounce off the walls and pop clusters of matching fruit off the branch. A very fruitful afternoon.",
    chips: { label: "Level", key: "bubbleLevel", values: BUBBLE_LEVELS.map((l) => l.level), text: (n) => numberedName(n) },
    rules: [
      "Aim with the dotted line and release to shoot. Tap the next fruit to swap it.",
      "3 or more touching fruits of the same kind pop. Anything left hanging falls for double points.",
      "Every 6 shots without a pop, the branch drops a row.",
      "Clear every fruit to win. Run out of shots, or let fruit cross the danger perch, and you lose.",
    ],
  },
  {
    id: "retreat", tab: "Retreat", icon: "icon-retreat", scene: "RetreatScene", title: "Retreat",
    story: "Help Maysilee fly back to Heather.",
    blurb: "A giant hand is chasing Maysilee through the house! Jump, duck and fly the coop all the way to Heather on the bookshelf.",
    chips: [
      { label: "Mode", key: "retreatMode", values: ["story", "endless"], text: (m) => (m === "story" ? "Story Run" : "Endless"), wide: true },
      levelChips("retreatLevel"),
    ],
    rules: [
      "Tap or swipe up to jump. Hold it longer to jump higher.",
      "Swipe down (and hold) or hold the Duck button to slip under lamps and curtains.",
      "Hitting anything costs a feather (4 on Easy, 3 on Normal, 2 on Hard), and the hand gets closer.",
      "Story Run ends safe with Heather on the bookshelf at 1,500 m. Endless keeps your best distance.",
    ],
  },
  {
    id: "flocking", tab: "Flocking", icon: "icon-flocking", scene: "FlockingScene", title: "Flocking",
    story: "Help Heather and Puffin keep track of the flock.",
    blurb: "Puffin is the most social bird in the house, and he can't stand losing track of a single friend. Birds hop into bushes, the bushes shuffle, and you point out where the flock went. Keep a bird's-eye view.",
    chips: levelChips("flockingLevel"),
    info: () => `3×3 → 5×5 · 10 rounds · Best streak ${getSettings().flockingBest}`,
    rules: [
      "Watch which bushes the birds hop into (up to 2 birds, or 4 on Hard).",
      "The bushes swap places, more of them and faster each round.",
      "Tap the bushes the birds are in. An empty bush costs one of 3 hearts.",
      "Find the whole flock in all 10 rounds to win.",
    ],
  },
  {
    id: "colorflock", tab: "Color Flock", icon: "icon-color-flock", scene: "ColorFlockScene", title: "Color Flock",
    story: "Help TreeTrunks avoid going back in the cage.",
    blurb: "A color is called and the clock is ticking. Birds of a feather stand together, on the right tiles.",
    chips: levelChips("colorFlockLevel"),
    info: () => `${WAVES_TO_WIN_CF} waves to survive · Best wave ${getSettings().colorFlockBest}`,
    rules: [
      "Tap a tile to hop there. You have to move every wave: your tile is never safe twice.",
      "When the countdown hits zero, every tile that isn't the called color falls away.",
      "Be standing on the right color, or your bird falls too.",
      "Later waves bring less time, fewer safe tiles and gusts of wind. Survive all 12 to win.",
      "Cockatiel and Cockatoo: storm clouds gather over the floor. Get out from under them or lose a heart.",
    ],
  },
  {
    id: "housetour", tab: "House Tour", icon: "icon-house-tour", scene: "HouseTourScene", title: "House Tour",
    story: "Find Espresso.",
    blurb: "Espresso is hiding somewhere in the dollhouse. Zoom into the rooms and find Espresso. A real game of hide and tweet.",
    chips: levelChips("houseTourLevel"),
    info: () => `8 rounds · 3 hearts · Best ${getSettings().houseTourBest.toLocaleString()}`,
    rules: [
      "Tap a room to zoom in for a few seconds. Press and hold on Espresso to scoop Espresso up.",
      "Picking furniture that isn't hiding Espresso costs one of 3 hearts. Quick taps are always safe.",
      "Each round is timed (60 s Easy, 45 s Normal, 30 s Hard), so look fast.",
      "Find Espresso in all 8 rounds to win.",
      "Never enter through the back door.",
    ],
  },
  {
    id: "birdination", tab: "Birdination", icon: "icon-birdination", scene: "BirdinationScene", title: "Birdination",
    story: "Help Heather show Pearl every bird in the world.",
    blurb: "Pearl is the youngest bird in the flock, and Heather is teaching him every bird out there. A spotlight shows just one feature of a bird. Name that bird before the light gives it away.",
    // Opens once you've collected enough birds in the Aviary
    locked: () => !birdinationUnlocked(getWallet()),
    chips: levelChips("birdinationLevel"),
    info: () => (birdinationUnlocked(getWallet())
      ? `10 birds · 3 hearts · Best ${getSettings().birdinationBest.toLocaleString()}`
      : `🔒 Collect ${BIRDINATION_UNLOCK} Aviary birds to play (${getWallet().birds.length}/${BIRDINATION_UNLOCK})`),
    rules: [
      `Unlocks once you've collected ${BIRDINATION_UNLOCK} birds in the Aviary.`,
      "The quiz uses the birds in your Aviary.",
      "The spotlight shows one feature, and slowly widens the longer you wait.",
      "Each new bird gets a smaller spotlight than the last.",
      "Pick the bird from 4 choices. Faster answers and streaks score more.",
      "A wrong pick or running out of time costs one of 3 hearts.",
      "Name all 10 birds to win.",
    ],
  },
  {
    id: "birditaire", tab: "Birditaire", icon: "icon-birditaire", scene: "BirditaireScene", title: "Birditaire",
    story: "Teach Butterfly how to play cards.",
    blurb: "Heather is the smartest bird in the flock, and she's passing her card skills down to Butterfly. Classic Klondike solitaire with cockatiel photo cards. Send every bird home to roost.",
    chips: { label: "Draw", key: "birditaireDraw", values: [1, 3], text: (n) => `Draw ${n}`, wide: true },
    rules: [
      "Build the columns down: each card goes on one rank higher in a different color.",
      "Only a King (or a run led by one) can fill an empty column.",
      "Build each color up from Ace to King on the four piles at the top.",
      "Tap the stock to draw. Tap a card to auto-move it, or drag it.",
    ],
  },
  {
    // 🎹 the BIRDSSEED pack's game (BIRDSSEED/GrandBirdanoScene.js): its tile only shows once the pack is yours
    id: "birdano", tab: "Birdano", icon: "icon-grand-birdano", scene: "GrandBirdanoScene", title: "Grand Birdano", pack: true, noQuick: true,
    story: "Play the piano with BIRDSSEED.",
    blurb: "Seven songs by BIRDSSEED. Tap the black tiles in time, hold the long ones, and win BIRDSSEED Eggs to hatch the members.",
    chips: {
      label: "Mode", values: MODES.map((m) => m.id), text: (id) => modeById(id).name,
      get: () => modeById(record().mode).id, set: (id) => saveRecord({ mode: id }),
    },
    playData: () => ({ back: "HomeScene", screen: "songs" }),
    info: () => {
      const m = modeById(record().mode), r = record();
      return `${"♥".repeat(m.lives)} · ${m.holds ? "long tiles" : "taps only"}${m.doubles ? " · doubles" : ""} · win ${prizeText(m, { short: true })} · ${r.wins ?? 0}W ${r.losses ?? 0}L`;
    },
    rules: [
      "Pick a mode, then a song. Tiles fall down four lanes: tap each black tile as it reaches the line.",
      "Hold the long tiles until they end, and tap both tiles of a double together (Cockatiel and Cockatoo).",
      "Tapping an empty lane or missing a tile costs a life. Get through all 3 laps of the song to win.",
      "A Canary win has a 50% chance of a BIRDSSEED Egg; Parakeet gives 1; Cockatiel and Cockatoo give 1 too. Hatch them in the Aviary's Incubator.",
      "Play as any BIRDSSEED member you've hatched: pick them on the Bird row.",
    ],
  },
  {
    // 🏰 the Once Upon a Seed... pack's game (ONCEUPONASEED/CastleScene.js): its tile only shows once that pack is yours
    id: "castle", tab: "Castle", icon: "icon-castle-crawl", scene: "CastleScene", title: "CastleCrawl", pack: CASTLE, noQuick: true,
    story: "Save Princess Canariana from Dragonspresso.",
    blurb: "Once upon a seed… Heather starts as a prisoner in the castle dungeon. Fight up five floors of monsters, free the friends trapped in each room, and climb the tower to face Dragonspresso.",
    chips: { label: "Level", key: "castleLevel", values: CASTLE_LEVELS.map((l) => l.id), text: (id) => CASTLE_LEVELS.find((l) => l.id === id).bird },
    info: () => {
      const r = castleRecord();
      return r.cleared.includes(5) ? "👑 The kingdom is saved! Replay rooms for more skins" : `Floors beaten: ${r.cleared.length} / 5`;
    },
    rules: [
      "Each floor has a hall and a room. In the hall, drag to move Heather: her sword swings by itself at monsters that come near.",
      "Beat every wave, then the floor's boss, to reach the room. Each room is a mini-game that frees a friend.",
      "Friends join your party and fight beside you (not very hard, but it helps). Each floor is harder than the last.",
      "Win skins as you go: each floor's friend and a monster. Replay a beaten floor's room to win the rest.",
      "Some secrets are hidden in the castle… and not every choice is a good one.",
      "Canary is the gentlest level. Each bird after it is a little harder: tougher, faster monsters, harder hits, less time in the rooms and a fiercer Dragonspresso.",
      "Cockatoo: just 3 hearts for the whole tower, carried from room to room with no refills. Lose them all and the floor starts again. Friends who get hit freeze for 3 seconds.",
    ],
  },
  {
    // 🌀 the A Tear Through Timelines pack's game (TIMELINES/RiftHallScene.js): its tile only shows once that pack is yours
    id: "timelines", tab: "Timelines", icon: "icon-timelines", scene: "RiftHallScene", title: "The End of All Things", pack: TIMELINES, noQuick: true,
    play: (scene) => openTimelines(scene), // (the prologue the first time)
    story: "Save every timeline before they all go dark.",
    blurb: "The kingdom is saved… so why is Heather back in her cage? A rift tears her out of Featherhold to a castle at the edge of existence, where Ye Locked Away Witch is waiting and the Entity is coming to erase every world. Get the Rift Engine running, brave ten timelines, beat ten bosses and make a new friend in each one. Bring all ten artifacts home, then face the Entity at the End of All Things, with every friend you've made flying beside you.",
    info: () => {
      const r = timelinesRecord();
      return r.finale ? "✨ The multiverse is saved! Replay any timeline from its pedestal" : `Artifacts brought home: ${r.done.length} / 10`;
    },
    rules: [
      "It starts with the Rift Engine: get it running to open the first rift (and win Space-Suit Heather).",
      "Tap the open pedestal in the castle hall to step through its rift. Each timeline has five mini-games and a boss battle, with the story in between.",
      "How to play is explained before every mini-game starts. Each one is played with taps, holds, swipes or drags.",
      "Bring the artifact home and it appears on its pedestal, the next rift opens, and a secret Heather skin is yours.",
      "Replay any level you've beaten (one game, or a whole timeline) to win a 🥚 Multiversal Egg. It hatches the pack's monsters, dinosaurs, bosses and Ye Locked Away Witch.",
      "Replay BIRDS, FLOCKSEMBLE to bring the friends you met home to your Aviary, one each time.",
      "Leave in the middle of a timeline and it picks up where you left off.",
      "With all ten artifacts home, the End of All Things opens in the middle of the hall: five showdowns with the Entity, ending in BIRDS, FLOCKSEMBLE, where your friends, the Super BIRDSSEED members and the Fantastic Flock fly in to help.",
      "Replay any finished timeline's story, or just one of its mini-games, from its pedestal.",
    ],
  },
  {
    id: "minigames", tab: "Mini-games", icon: "icon-mini-games", title: "Mini-games", minigames: true,
    story: "Play your secret mini-games again.",
    blurb: "Every secret mini-game you've beaten lives here, ready for a rematch. Find more secrets to fill it up.",
    rules: [
      "A mini-game shows up here once you've won its secret bird.",
      "Beat one again any time, just for fun: its secret bird is already yours.",
      "Locked ones stay hidden. You'll have to find them yourself!",
    ],
  },
];

/** A black outline that hugs an icon's rounded corners (icons are cut with a
 *  40/256 corner radius). */
function iconBorder(g, x, y, size, width) {
  g.lineStyle(width, 0x000000, 1);
  g.strokeRoundedRect(x - size / 2, y - size / 2, size, size, (size * 40) / 256);
  return g;
}

export default class HomeScene extends Phaser.Scene {
  constructor() {
    super("HomeScene");
  }

  create() {
    const cx = GAME_WIDTH / 2;
    addPastelBackdrop(this);
    addHomeButton(this, () => this.scene.start("TitleScene"), "‹ Title", { big: true });
    this.add.text(GAME_WIDTH - 14, 14, "⚙", {
      fontFamily: FONT, fontSize: "24px", fontStyle: "bold", color: COLORS.text,
      backgroundColor: "#3a3226", padding: { x: 0, top: 6, bottom: 0 }, fixedWidth: 46, fixedHeight: 39, align: "center", // (same height as ‹ Title and 💛; fixed sizes include padding)
    }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true }).onTap(() => openSettingsPanel(this));
    // (💛 Supporter lives in the 🛒 Shop now: title screen → Shop → 💛 Supporter)
    // 👥 Friends (scenes/FriendsScene.js), with a red dot when requests or gifts were waiting last time
    this.add.text(GAME_WIDTH - 68, 14, "👥", {
      fontFamily: FONT, fontSize: "21px", color: COLORS.text,
      backgroundColor: "#3a3226", padding: { x: 0, top: 7, bottom: 0 }, fixedWidth: 46, fixedHeight: 39, align: "center",
    }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true }).onTap(() => this.scene.start("FriendsScene", { back: "HomeScene" }));
    if (getSettings().account?.waiting > 0) this.add.circle(GAME_WIDTH - 72, 16, 7, 0xe0442f).setStrokeStyle(2, 0xffffff).setDepth(11);
    const titleX = cx;
    fitText(this.add.text(titleX, 26, "Falling Feathers", {
      fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5), 150, 26, 14);
    // your ★, under the title (the Aviary button just says Aviary)
    this.starsText = this.add.text(titleX, 47, "", {
      fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);

    this.repaints = []; // painters that depend on the background colour (tabs)
    this.pageRepaints = []; // the same, for the current page (rebuilt on tab change)
    this.lastBackdrop = null;
    this.buildLogos();

    const saved = getSettings().homeTab;
    // (🎹 Grand Birdano only once the BIRDSSEED pack is yours; 🏰 CastleCrawl once Once Upon a Seed... is)
    this.games = GAMES.filter((g) => !g.pack || ownsPack(g.pack === true ? undefined : g.pack));
    layoutTabs(this.games.length);
    this.selected = this.games.some((g) => g.id === saved) ? saved : this.games[0].id;
    this.lockBadges = []; // updaters for locked tabs (fresh each visit)
    this.tabs = this.games.map((g, i) => this.addTab(g, i));

    // Bottom: Quick shuffle across everything, the 🛒 Shop and the Aviary (together 348 wide, like the cards)
    const qy = 812;
    const row = { left: cx - 174, gap: 8, quick: 156, shop: 88 };
    const aviaryW = 348 - row.quick - row.shop - row.gap * 2;
    const style = { fontFamily: FONT, fontSize: "17px", fontStyle: "bold", padding: { x: 4, y: 13 }, align: "center" };
    this.add.text(row.left + row.quick / 2, qy, "⚡ Quick shuffle", { ...style, color: "#1d1a14", backgroundColor: "#f2d16b", fixedWidth: row.quick })
      .setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => startQuickGame(this, "all"));
    this.add.text(row.left + row.quick + row.gap + row.shop / 2, qy, "🛒 Shop", { ...style, color: ON_CARD, backgroundColor: "#3a3226", fixedWidth: row.shop })
      .setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => this.scene.start("ShopScene", { back: "HomeScene" }));
    this.aviaryButton = this.add.text(cx + 174 - aviaryW / 2, qy, "🐦 Aviary", { ...style, color: ON_CARD, backgroundColor: "#3a3226", fixedWidth: aviaryW })
      .setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => this.scene.start("AviaryScene"));

    this.showStars();
    this.showPage(this.selected);

    // ‹ › arrows beside the logo: show the cards can be swiped (and flip on a tap)
    const arrowY = PAGE.y + 14 + LOGO / 2;
    [[-1, PAGE.x + 42, "‹"], [1, PAGE.x + PAGE.w - 42, "›"]].forEach(([step, ax, glyph]) => {
      const arrow = this.add.container(ax, arrowY).setDepth(5);
      const disc = this.add.graphics();
      disc.fillStyle(YELLOW, 1); disc.fillCircle(0, 0, 22);
      disc.lineStyle(2.5, 0x000000, 1); disc.strokeCircle(0, 0, 22);
      const t = this.add.text(step * 1.5, -3, glyph, { fontFamily: FONT, fontSize: "34px", fontStyle: "bold", color: "#1d1a14" }).setOrigin(0.5);
      arrow.add([disc, t]);
      // a little nudge in its direction, now and then
      this.tweens.add({ targets: arrow, x: ax + step * 5, duration: 380, yoyo: true, repeat: -1, repeatDelay: 1600, ease: "Sine.easeInOut" });
      this.add.zone(ax, arrowY, 56, 56).setDepth(6).setInteractive({ useHandCursor: true }).onTap(() => this.flip(step));
    });

    // Drag up / down on the page to scroll it (when it doesn't fit)
    this.input.on("pointerdown", (p) => {
      const ps = this.pageScroll;
      this.pageDrag = ps?.max && p.y > ps.top && p.y < ps.bottom ? { y: p.y, from: ps.value } : null;
    });
    this.input.on("pointermove", (p) => {
      if (!this.pageDrag || !p.isDown || this.__settingsBox?.scene || this.__resetBox?.scene || this.__pieceBox?.scene) return;
      if (Math.abs(p.y - p.downY) < 8 || Math.abs(p.y - p.downY) < Math.abs(p.x - p.downX)) return;
      this.setPageScroll(this.pageDrag.from - (p.y - this.pageDrag.y));
    });
    this.input.on("wheel", (p, _o, _dx, dy) => { if (p.y > PAGE.y) this.setPageScroll((this.pageScroll?.value ?? 0) + dy); });

    // Swipe left / right on the game card to flip through the games
    this.input.on("pointerup", (p) => {
      if (this.__settingsBox?.scene || this.__resetBox?.scene || this.__pieceBox?.scene) return;
      if (p.downY < PAGE.y || p.downY > PAGE.y + PAGE.h) return;
      const dx = p.x - p.downX;
      const dy = p.y - p.downY;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      this.flip(dx < 0 ? 1 : -1);
    });
  }

  /** Next (+1) or previous (−1) game, wrapping around. */
  flip(step) {
    const games = this.games;
    const i = games.findIndex((g) => g.id === this.selected);
    const next = games[(i + step + games.length) % games.length];
    this.selected = next.id;
    setSetting("homeTab", next.id);
    this.tabs.forEach((p) => p());
    this.showPage(next.id, step);
  }

  /** Your ★, under the title. */
  showStars() {
    this.starsText?.setText(`★ ${getWallet().points.toLocaleString()}`);
  }

  /** After a code (dev mode) changes ★ or birds. */
  refreshWallet() {
    this.showStars();
    this.lockBadges?.forEach((update) => update());
    this.showPage(this.selected); // e.g. Birdination's locked / unlocked page
  }

  // ---------- logos ----------

  /** Big logos need crisp art: icons are loaded at 256 px. If Birditaire's
   *  icon ever fails to load, one is composed from the photo Aces instead. */
  buildLogos() {
    // CastleCrawl's icon is its logo (assets/images/icons/castle-crawl.png); if that ever fails to load, a storybook castle drawn in code
    if (!this.textures.exists("icon-castle-crawl")) {
      const g = this.add.graphics();
      g.fillGradientStyle(0x141a3a, 0x141a3a, 0x5a2a6a, 0x5a2a6a, 1).fillRoundedRect(0, 0, 256, 256, 40);
      g.fillStyle(0xfff6d0, 1).fillCircle(200, 52, 18);
      const castle = drawCastle(this, 128, 236, 0.62, { night: true });
      const rt = this.make.renderTexture({ x: 0, y: 0, width: 256, height: 256 }, false);
      rt.draw(g).draw(castle);
      rt.saveTexture("icon-castle-crawl");
      g.destroy(); castle.destroy();
    }
    // The End of All Things' icon: a rift in the dark (until it has a logo of its own)
    if (!this.textures.exists("icon-timelines")) {
      const tex = this.textures.createCanvas("icon-timelines", 256, 256);
      const ctx = tex.getContext();
      const bg = ctx.createLinearGradient(0, 0, 0, 256);
      bg.addColorStop(0, "#0a0614"); bg.addColorStop(1, "#3a1a5a");
      ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(0, 0, 256, 256, 40); ctx.fill();
      TL_WORLDS.forEach((w, k) => { // (ten small rifts round the edge)
        const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
        ctx.fillStyle = `#${(w.rift === 0x14101e ? 0x8a7ac8 : w.rift).toString(16).padStart(6, "0")}`;
        ctx.beginPath(); ctx.ellipse(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92, 9, 15, a, 0, Math.PI * 2); ctx.fill();
      });
      const rift = this.textures.get(riftKey(this)).getSourceImage();
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(rift, 128 - 62, 128 - 85, 124, 170);
      ctx.fillStyle = "rgba(200,154,255,.35)"; ctx.globalCompositeOperation = "source-atop"; ctx.fillRect(0, 0, 256, 256);
      tex.refresh();
    }
    const key = "home-logo-birditaire";
    if (this.textures.exists("icon-birditaire") || this.textures.exists(key)) return;
    const tex = this.textures.createCanvas(key, 256, 256);
    const ctx = tex.getContext();
    const round = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
    ctx.fillStyle = "#6e4524"; round(0, 0, 256, 256, 44); ctx.fill();
    ctx.fillStyle = "#e9cf9a"; round(14, 14, 228, 228, 32); ctx.fill();
    ["dark", "orange", "light", "yellow"].forEach((suit, k) => {
      const src = this.textures.exists(`card-${suit}-1`) ? this.textures.get(`card-${suit}-1`).getSourceImage() : null;
      if (!src) return;
      ctx.save();
      ctx.translate(128 + (k - 1.5) * 34, 150);
      ctx.rotate(((-24 + k * 16) * Math.PI) / 180);
      ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 8;
      ctx.drawImage(src, -45, -120, 90, 160);
      ctx.restore();
    });
    tex.refresh();
  }

  logoKey(game) {
    if (this.textures.exists(game.icon)) return game.icon;
    if (this.textures.exists(`home-logo-${game.id}`)) return `home-logo-${game.id}`;
    return "heather";
  }

  // ---------- tabs ----------

  addTab(game, i) {
    const x = TABS_LEFT + (i % TAB_COLS) * (TAB_W + TAB_GAP);
    const y = TABS_TOP + Math.floor(i / TAB_COLS) * (TAB_H + TAB_GAP);
    const g = this.add.graphics();
    this.add.image(x + TAB_W / 2, y + 27, this.logoKey(game)).setDisplaySize(TAB_ICON, TAB_ICON);
    iconBorder(this.add.graphics(), x + TAB_W / 2, y + 27, TAB_ICON, 1.5);
    const label = fitText(this.add.text(x + TAB_W / 2, y + 60, game.tab, {
      fontFamily: FONT, fontSize: "10px", fontStyle: "bold", color: ON_CARD,
    }).setOrigin(0.5), TAB_W - 12, 14, 7); // (inside the tile's border, even the thicker one when it's picked: "CastleCrawl" ran over it)
    if (game.locked) {
      const badge = this.add.text(x + TAB_W - 4, y + 4, "🔒", { fontFamily: FONT, fontSize: "13px" }).setOrigin(1, 0);
      this.lockBadges.push(() => badge.setVisible(game.locked()));
      badge.setVisible(game.locked());
    }
    const paint = (bg = currentBackdropColor()) => {
      const on = this.selected === game.id;
      g.clear();
      g.fillStyle(on ? YELLOW : tone(bg, TAB_SHADE), 1);
      g.fillRoundedRect(x, y, TAB_W, TAB_H, 10);
      g.lineStyle(on ? 2.5 : 1.5, 0x000000, on ? 1 : 0.5);
      g.strokeRoundedRect(x, y, TAB_W, TAB_H, 10);
      label.setColor(on ? "#1d1a14" : ON_CARD);
    };
    this.repaints.push(paint);
    this.add.zone(x + TAB_W / 2, y + TAB_H / 2, TAB_W, TAB_H).setInteractive({ useHandCursor: true })
      .onTap(() => {
        if (this.selected === game.id) return;
        this.selected = game.id;
        setSetting("homeTab", game.id);
        this.tabs.forEach((p) => p());
        this.showPage(game.id);
      });
    return paint;
  }

  // ---------- the game's page ----------

  /** dir: 0 = swap straight away; ±1 = slide in from the right / left (a swipe). */
  showPage(id, dir = 0) {
    const game = GAMES.find((g) => g.id === id);
    const old = this.page;
    if (dir && old) {
      this.tweens.add({ targets: old, x: -dir * GAME_WIDTH, alpha: 0, duration: 260, ease: "Cubic.easeIn", onComplete: () => old.destroy(true) });
    } else {
      old?.destroy(true);
    }
    this.pageRepaints = [];
    const page = (this.page = this.add.container(dir ? dir * GAME_WIDTH : 0, 0));
    if (dir) this.tweens.add({ targets: page, x: 0, duration: 300, ease: "Cubic.easeOut" });
    let add = (o) => { page.add(o); return o; };
    const cx = GAME_WIDTH / 2;
    const left = PAGE.x + PAD;

    // panel
    const panel = add(this.add.graphics());
    this.pageRepaints.push((bg) => {
      panel.clear();
      panel.fillStyle(tone(bg, PAGE_SHADE), 1);
      panel.fillRoundedRect(PAGE.x, PAGE.y, PAGE.w, PAGE.h, 20);
      panel.lineStyle(3, 0x000000, 1);
      panel.strokeRoundedRect(PAGE.x, PAGE.y, PAGE.w, PAGE.h, 20);
    });

    // logo + name
    let y = PAGE.y + 14;
    add(this.add.image(cx, y + LOGO / 2, this.logoKey(game)).setDisplaySize(LOGO, LOGO));
    iconBorder(add(this.add.graphics()), cx, y + LOGO / 2, LOGO, 3);
    y += LOGO + 8;
    add(this.add.text(cx, y, game.title, {
      fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color: ON_CARD, stroke: "#00000055", strokeThickness: 2,
    }).setOrigin(0.5, 0));
    y += 40;

    // Everything below the name scrolls inside the panel when it doesn't fit
    const body = add(this.add.container(0, 0));
    const viewTop = y - 4, viewBottom = PAGE.y + PAGE.h - 8;
    const maskShape = this.make.graphics({ add: false });
    maskShape.fillStyle(0xffffff, 1).fillRect(0, viewTop, GAME_WIDTH, viewBottom - viewTop);
    body.setMask(maskShape.createGeometryMask());
    page.once("destroy", () => maskShape.destroy());
    add = (o) => { body.add(o); return o; };

    const heading = (text) => {
      add(this.add.text(left, y, text.toUpperCase(), {
        fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: "#fff3c4", letterSpacing: 1.5,
      }));
      y += 17;
    };

    // Birdscription
    heading("Birdscription");
    if (game.story) { // the story line, e.g. "Help Canariana build a nest."
      const story = add(this.add.text(left, y, game.story, {
        fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: "#ffffff", wordWrap: { width: INNER_W },
      }));
      y += story.height + 4;
    }
    const blurb = add(this.add.text(left, y, game.blurb, {
      fontFamily: FONT, fontSize: "14px", color: ON_CARD, lineSpacing: 2, wordWrap: { width: INNER_W },
    }));
    y += blurb.height + 14;

    // ✨ Mini-games: a button for each one you've unlocked (instead of options and ▶ Play)
    if (game.minigames) {
      const list = unlockedMiniGames(getWallet().birds);
      heading(`Unlocked · ${list.length}`);
      if (!list.length) {
        const none = add(this.add.text(left, y, "None yet. Secret birds are hiding in every game…", { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: ON_CARD_SOFT, wordWrap: { width: INNER_W } }));
        y += none.height + 16;
      }
      const half = (INNER_W - 10) / 2;
      list.forEach((name, k) => {
        this.pageButton(add, left + (k % 2) * (half + 10), y, half, 44, MINIGAME_TITLES[name] ?? name, k % 2 ? 0x3a3226 : YELLOW, k % 2 ? ON_CARD : "#1d1a14",
          () => startSecretGame(name, this), { fontSize: 13 });
        if (k % 2 || k === list.length - 1) y += 52;
      });
      y += 10;
    } else {
    // Modes & options
    // Modes & options: one or more rows of chips (mode, difficulty…) and/or a details line
    heading(game.chips || game.birds ? "Modes & options" : "Details");
    if (game.birds) { this.addBirdChips(game, y + 15, add); y += 40; }
    for (const row of [].concat(game.chips ?? [])) { this.addChoiceChips(row, y + 15, add); y += 40; }
    // 🗺 maps (ui/Maps.js): the classic one, plus supporter maps and earned secret maps
    if (MAPS[game.id] && visibleMaps(game.id).length > 1) { // (just the classic one: nothing to choose)
      const maps = visibleMaps(game.id); // (a secret map, like Lori's House, only once you've earned it)
      // (more than 4: rows of 3, so the names stay readable; a tap repaints every row)
      const perRow = maps.length > 4 ? 3 : 4; // (a long name wraps onto two lines in its chip: ui/Common.js fitText)
      for (let k = 0; k < maps.length; k += perRow) {
        const row = maps.slice(k, k + perRow);
        this.addChoiceChips({
          label: k ? "" : game.id === "birditaire" ? "Deck" : "Map", values: row.map((m) => m.id), wide: true,
          text: (id) => maps.find((m) => m.id === id).name.replace(" deck", ""),
          get: () => chosenMap(game.id), locked: (id) => mapLocked(maps.find((m) => m.id === id)),
          set: (id) => { chooseMap(game.id, id); for (const paint of this.pageRepaints) paint(currentBackdropColor()); },
        }, y + 15, add);
        y += 40;
      }
    }
    // which bird you play as, and who watches
    for (const id of Object.keys(PIECE_GAMES).filter((p) => p === game.id || PIECE_PAGE[p] === game.id)) {
      this.addPieceRow(game, y + 15, add, id); y += 40;
    }
    if (game.id === "birdano") { this.addBirdanoBirdRow(y + 15, add); y += 40; }
    if (game.info) {
      add(fitText(this.add.text(left, y + 10, game.info(), { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: ON_CARD_SOFT }).setOrigin(0, 0.5), INNER_W, 30));
      y += 22;
    }
    y += 6;

    // Play + Quick
    const btnH = 48;
    const playW = INNER_W - 110;
    if (game.locked?.()) {
      this.pageButton(add, left, y, INNER_W, btnH, "🔒 Collect birds in the Aviary", 0x3a3226, ON_CARD, () => this.scene.start("AviaryScene"));
    } else if (game.noQuick) {
      // (Grand Birdano: no Quick game or daily puzzle, just ▶ Play)
      this.pageButton(add, left, y, INNER_W, btnH, "▶ Play", YELLOW, "#1d1a14", () => this.playGame(game));
    } else {
      this.pageButton(add, left, y, playW, btnH, "▶ Play", YELLOW, "#1d1a14", () => this.playGame(game));
      this.pageButton(add, left + playW + 10, y, 100, btnH, "⚡ Quick", 0x3a3226, ON_CARD, () => startQuickGame(this, game.id));
      // 📅 today's daily puzzle (ui/Daily.js): one try a day; finish it (mistakes are fine) for a bird egg
      y += btnH + 8;
      const tried = dailyTried(game.id);
      const label = !tried ? `📅 Daily puzzle · finish it for ${dailyPrize(game.id)}`
        : dailyWonToday(game.id) ? "🥚 Daily puzzle solved! New one tomorrow" : "📅 Today's try is used. New puzzle tomorrow";
      this.pageButton(add, left, y, INNER_W, 40, label, tried ? 0x3a3226 : 0xf6ecd2, tried ? ON_CARD_SOFT : "#1d1a14",
        () => { if (!tried) startDaily(this, game.id, game.scene, game.playData?.() ?? {}); }, { fontSize: 15, alpha: tried ? 0.75 : 1 });
      y += 40 - btnH;
    }
    y += btnH + 16;
    } // (end of a regular game's options and ▶ Play)

    // Rules
    heading("Rules");
    const bottom = PAGE.y + PAGE.h - 12;
    let size = 14;
    let rules;
    do {
      rules?.destroy();
      rules = add(this.add.text(left, y, game.rules.map((r) => `•  ${r}`).join("\n"), {
        fontFamily: FONT, fontSize: `${size}px`, color: ON_CARD_SOFT, lineSpacing: 3, wordWrap: { width: INNER_W },
      }));
      size -= 0.5;
    } while (y + rules.height > bottom && size >= 12.5);
    const bar = this.add.graphics();
    page.add(bar);
    this.pageScroll = { body, bar, top: viewTop, bottom: viewBottom, max: Math.max(0, y + rules.height + 10 - viewBottom), value: 0 };
    this.setPageScroll(0);

    this.pageRepaints.forEach((p) => p(currentBackdropColor()));
  }

  /** Scroll the page's lower part; buttons scrolled out of view stop taking taps. */
  setPageScroll(value) {
    const ps = this.pageScroll;
    if (!ps?.body.scene) return;
    ps.value = Phaser.Math.Clamp(value, 0, ps.max);
    ps.body.y = -ps.value;
    for (const o of ps.body.list) {
      if (!o.input) continue;
      const y = o.y - ps.value;
      o.input.enabled = y > ps.top && y < ps.bottom;
    }
    ps.bar.clear();
    if (ps.max) {
      const h = ps.bottom - ps.top, len = Math.max(30, (h * h) / (h + ps.max));
      ps.bar.fillStyle(0xffffff, 0.45).fillRoundedRect(PAGE.x + PAGE.w - 8, ps.top + (ps.value / ps.max) * (h - len), 4, len, 2);
    }
  }

  pageButton(add, x, y, w, h, label, fill, color, onPress, { fontSize = 19, alpha = 1 } = {}) {
    const g = add(this.add.graphics()).setAlpha(alpha);
    // (dark buttons take the backdrop's colour, darkened, like the chips)
    const paint = (bg) => {
      g.clear().fillStyle(fill === 0x3a3226 ? tone(bg, CHIP_SHADE) : fill, 1).fillRoundedRect(x, y, w, h, 12);
      g.lineStyle(2, 0x000000, 0.9).strokeRoundedRect(x, y, w, h, 12);
    };
    paint(currentBackdropColor());
    this.pageRepaints?.push(paint);
    add(fitText(this.add.text(x + w / 2, y + h / 2, label, { fontFamily: FONT, fontSize: `${fontSize}px`, fontStyle: "bold", color }).setOrigin(0.5), w - 14, h - 6, 10)).setAlpha(alpha);
    add(this.add.zone(x + w / 2, y + h / 2, w, h).setInteractive({ useHandCursor: true }).onTap(onPress));
  }

  /** ▶ Play: the game, or on a mini-game map (ui/Maps.js) that mini-game. */
  playGame(game) {
    if (game.play) return game.play(this);
    const mini = mapMiniGame(game.id);
    if (mini && startSecretGame(mini, this)) return;
    this.scene.start(game.scene, game.playData?.() ?? {});
  }

  /** A labelled row of chips (board sizes, levels…); tapping one saves it. */
  addChoiceChips({ label, key, values, text, wide = false, get = () => getSettings()[key], set = (v) => setSetting(key, v), locked = () => false }, y, add) {
    const left = PAGE.x + PAD;
    add(fitText(this.add.text(left, y, label, { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: ON_CARD_SOFT }).setOrigin(0, 0.5), 44, 30));
    const startX = left + 48;
    const room = PAGE.x + PAGE.w - PAD - startX;
    const gap = 5;
    const chipW = Math.min(wide ? 110 : 76, (room - gap * (values.length - 1)) / values.length);
    const chips = values.map((v, k) => {
      const x = startX + k * (chipW + gap) + chipW / 2;
      const g = add(this.add.graphics());
      const t = add(fitText(this.add.text(x, y, `${locked(v) ? "💛 " : ""}${text(v)}`, { fontFamily: FONT, fontSize: "12px", fontStyle: "bold", color: ON_CARD }).setOrigin(0.5), chipW - 8, 30));
      const zone = add(this.add.zone(x, y, chipW + 4, 42).setInteractive({ useHandCursor: true }));
      return { v, x, g, t, zone };
    });
    let bg = currentBackdropColor();
    const paint = (newBg = bg) => {
      bg = newBg;
      const current = get();
      for (const c of chips) {
        const on = c.v === current;
        c.g.clear();
        c.g.fillStyle(on ? YELLOW : tone(bg, CHIP_SHADE), 1);
        c.g.fillRoundedRect(c.x - chipW / 2, y - 17, chipW, 34, 10);
        c.g.lineStyle(1.5, 0x000000, on ? 0.9 : 0.4);
        c.g.strokeRoundedRect(c.x - chipW / 2, y - 17, chipW, 34, 10);
        c.t.setColor(on ? "#1d1a14" : ON_CARD);
      }
    };
    chips.forEach((c) => c.zone.onTap(() => {
      if (locked(c.v)) return this.scene.start("DonateScene", { back: "HomeScene" }); // a supporter map: see how to unlock it
      set(c.v); paint();
    }));
    this.pageRepaints.push(paint);
  }

  /**
   * Grand Birdano's "Bird: [picture] Birda ›" row: which BIRDSSEED member you
   * play as (tap to go to the next one you've hatched). Before you've hatched
   * any, it says how to get them.
   */
  addBirdanoBirdRow(y, add) {
    // (looks and works like every other game's "Bird" row: tap it for a grid of your BIRDSSEED birds)
    const left = PAGE.x + PAD;
    add(this.add.text(left, y, "Bird", { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: ON_CARD_SOFT }).setOrigin(0, 0.5));
    const birds = playableBirds();
    const x0 = left + 48, w = PAGE.x + PAGE.w - PAD - x0;
    const g = add(this.add.graphics());
    this.pageRepaints.push((bg) => {
      g.clear().fillStyle(tone(bg, CHIP_SHADE), 1).fillRoundedRect(x0, y - 17, w, 34, 10);
      g.lineStyle(1.5, 0x000000, 0.5).strokeRoundedRect(x0, y - 17, w, 34, 10);
    });
    const text = (x, label) => add(fitText(this.add.text(x, y, label, { fontFamily: FONT, fontSize: "12px", fontStyle: "bold", color: ON_CARD }).setOrigin(0, 0.5), x0 + w - x - 8, 30));
    if (!birds.length) { text(x0 + 12, "Hatch BIRDSSEED Eggs to play as the members"); return; }
    const as = birds.find((b) => b.id === record().as) ?? birds[0];
    add(this.pieceThumb(as, x0 + 20, y, 30));
    const more = birds.length - 1;
    text(x0 + 40, `${as.name}${more ? `  ·  ${more} more ›` : "  ·  hatch more from BIRDSSEED Eggs"}`);
    add(this.add.zone(x0 + w / 2, y, w, 42).setInteractive({ useHandCursor: true })).onTap(() => this.openBirdGrid({
      title: "Play Grand Birdano as…", subtitle: "Any BIRDSSEED bird you've hatched",
      options: birds, current: as.id,
      pick: (o) => { saveRecord({ as: o.id }); this.showPage("birdano"); },
    }));
  }

  /** A small picture of a piece (🔀 for Shuffle, Heather's picture when it has none). */
  pieceThumb(o, x, y, size) {
    if (o.shuffle) return this.add.text(x, y, "🔀", { fontFamily: FONT, fontSize: `${Math.round(size * 0.8)}px` }).setOrigin(0.5);
    return fitPiece(this.add.image(x, y, o.key && this.textures.exists(o.key) ? o.key : "heather"), size, size);
  }

  /**
   * "Bird: [picture] Heather ›": which bird you play as here (ui/Pieces.js).
   * Birddoku / Preening / Flocking have nothing to choose: they always shuffle
   * every pet bird you own onto the board, so the row just says so.
   */
  addPieceRow(game, y, add, pieceId = game.id) {
    const left = PAGE.x + PAD;
    const rule = PIECE_GAMES[pieceId];
    const label = isAnyGame(pieceId) ? "Birds" : isWatcher(pieceId) ? "Watcher" : PIECE_PAGE[pieceId] ? birdName(rule[0]) : "Bird";
    add(fitText(this.add.text(left, y, label, { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: ON_CARD_SOFT }).setOrigin(0, 0.5), 44, 30));
    const x0 = left + 48, w = PAGE.x + PAGE.w - PAD - x0;
    const g = add(this.add.graphics());
    this.pageRepaints.push((bg) => {
      g.clear().fillStyle(tone(bg, CHIP_SHADE), 1).fillRoundedRect(x0, y - 17, w, 34, 10);
      g.lineStyle(1.5, 0x000000, 0.5).strokeRoundedRect(x0, y - 17, w, 34, 10);
    });
    const text = (x, label) => add(fitText(this.add.text(x, y, label, { fontFamily: FONT, fontSize: "12px", fontStyle: "bold", color: ON_CARD }).setOrigin(0, 0.5), x0 + w - x - 8, 30));
    if (isAnyGame(pieceId)) {
      const owned = ownedPieces(pieceId);
      const show = owned.length ? owned.slice(0, 3) : [{ key: null }];
      show.forEach((o, k) => add(this.pieceThumb(o, x0 + 20 + k * 22, y, 28)));
      text(x0 + 30 + show.length * 22 - 10, owned.length > 1 ? `Shuffles your ${owned.length} pet birds` : owned.length ? "Your pet bird, more as you collect" : ANY_EXCLUDE[pieceId] ? "Drawn birds, until you hatch more pet birds" : "Heather, until you hatch pet birds");
      return;
    }
    const piece = chosenPiece(pieceId);
    const count = pieceOptions(pieceId).length - 1;
    add(this.pieceThumb(piece, x0 + 20, y, 30));
    text(x0 + 40, piece.isDefault && !count ? `${piece.name}  ·  your default Heather`
      : `${piece.name}${count ? `  ·  ${count} more ›` : "  ·  unlock more in the Aviary"}`);
    add(this.add.zone(x0 + w / 2, y, w, 42).setInteractive({ useHandCursor: true })).onTap(() => this.openPiecePicker(game, pieceId));
  }

  /** A grid of the birds you could play as in this game. */
  openPiecePicker(game, pieceId = game.id) {
    const options = pieceOptions(pieceId);
    const rule = PIECE_GAMES[pieceId];
    this.openBirdGrid({
      title: isWatcher(pieceId) ? `${birdName(PIECE_GAMES[pieceId][0])} watching` : PIECE_PAGE[pieceId] ? `Your ${birdName(PIECE_GAMES[pieceId][0])} in ${game.title}` : `Play ${game.title} as…`,
      subtitle: options[0]?.isDefault ? `Your default Heather from the Aviary${options.length > 1 ? ", or a witch look" : ""}` : options.length === 1 && (isWatcher(pieceId) || options[0].name !== "Heather") ? `Collect more ${birdName(rule[0])} looks in the Aviary` : options.length === 1 && rule[0] !== "Heather" ? `Heather until you unlock a ${birdName(rule[0])}` : `${birdName(rule[0])}${PIECE_EXTRAS[pieceId] ? " or any witch look" : options.some((o) => o.pack) ? " or a pack bird" : " only"}${options.some((o) => o.shuffle) ? " · 🔀 picks a new one each game" : ""}`,
      options, current: chosenPiece(pieceId).id,
      pick: (o) => { choosePiece(pieceId, o.id); this.showPage(game.id); },
    });
  }

  /** The bird picker box (a grid of birds; tap one to choose it), shared by every game's "Bird" row. */
  openBirdGrid({ title, subtitle, options, current, pick, page = null }) {
    if (this.__pieceBox?.scene) return;
    const box = (this.__pieceBox = this.add.container(0, 0).setDepth(50));
    box.add(this.add.rectangle(GAME_WIDTH / 2, 422, GAME_WIDTH, 844, 0x0d0b08, 0.85).setInteractive());
    const W = GAME_WIDTH - 40, cols = 4, cell = (W - 20) / cols, perPage = cols * 5;
    // more than 20 choices (DLC pack birds): pages, opening on the page with the current choice
    const pages = Math.max(1, Math.ceil(options.length / perPage));
    if (page === null) page = Math.max(0, Math.floor(options.findIndex((o) => o.id === current) / perPage));
    page = Math.min(Math.max(0, page), pages - 1);
    const shown = options.slice(page * perPage, page * perPage + perPage);
    const rows = Math.ceil(shown.length / cols);
    const H = Math.min(760, 150 + rows * (cell + 20) + (pages > 1 ? 60 : 0)); // (room for Done under the last row)
    const top = 422 - H / 2;
    const g = this.add.graphics();
    g.fillStyle(0xfdf3dc, 1).fillRoundedRect(20, top, W, H, 18).lineStyle(3, 0x000000, 1).strokeRoundedRect(20, top, W, H, 18);
    box.add(g);
    box.add(this.add.text(GAME_WIDTH / 2, top + 28, title, { fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: "#1d1a14" }).setOrigin(0.5));
    fitText(box.last, W - 24, 28);
    box.add(this.add.text(GAME_WIDTH / 2, top + 52, subtitle, { fontFamily: FONT, fontSize: "13px", color: "#6a5a44" }).setOrigin(0.5));
    fitText(box.last, W - 24, 20);
    shown.forEach((o, i) => {
      const x = 30 + (i % cols) * cell + cell / 2, y = top + 80 + Math.floor(i / cols) * (cell + 20) + cell / 2;
      const on = o.id === current;
      const c = this.add.graphics();
      c.fillStyle(on ? YELLOW : 0xefe2c4, 1).fillRoundedRect(x - cell / 2 + 4, y - cell / 2, cell - 8, cell + 14, 12);
      c.lineStyle(on ? 3 : 1.5, 0x000000, on ? 1 : 0.4).strokeRoundedRect(x - cell / 2 + 4, y - cell / 2, cell - 8, cell + 14, 12);
      box.add(c);
      box.add(this.pieceThumb(o, x, y - 6, cell - 30));
      box.add(fitText(this.add.text(x, y + cell / 2 - 4, o.name, { fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: "#1d1a14", align: "center", wordWrap: { width: cell - 14 } }).setOrigin(0.5, 0.5), cell - 14, 24, 8));
      box.add(this.add.zone(x, y + 7, cell - 8, cell + 14).setInteractive({ useHandCursor: true }).onTap(() => { box.destroy(); pick(o); }));
    });
    if (pages > 1) {
      const py = top + 80 + rows * (cell + 20) + 22;
      const go = (d) => { box.destroy(); this.openBirdGrid({ title, subtitle, options, current, pick, page: (page + d + pages) % pages }); };
      box.add(this.add.text(GAME_WIDTH / 2, py, `${page + 1} / ${pages}`, { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#6a5a44" }).setOrigin(0.5));
      [[-1, "‹"], [1, "›"]].forEach(([d, label]) => box.add(addButton(this, GAME_WIDTH / 2 + d * 80, py, label, () => go(d), { fontSize: 20, padY: 4, width: 56, armDelay: 150 })));
    }
    box.add(addButton(this, GAME_WIDTH / 2, top + H - 32, "Done", () => box.destroy(), { armDelay: 250 }));
  }

  /** The four bird levels (Nest Building / Cage Round Up); tapping one starts it straight away. */
  addBirdChips(game, y, add) {
    const birds = game.birds;
    const gap = 6;
    const chipW = (INNER_W - gap * (birds.length - 1)) / birds.length;
    birds.forEach((d, k) => {
      const x = PAGE.x + PAD + k * (chipW + gap) + chipW / 2;
      const g = add(this.add.graphics());
      this.pageRepaints.push((bg) => {
        g.clear();
        g.fillStyle(tone(bg, CHIP_SHADE), 1);
        g.fillRoundedRect(x - chipW / 2, y - 17, chipW, 34, 10);
        g.lineStyle(2, d.color, 1);
        g.strokeRoundedRect(x - chipW / 2, y - 17, chipW, 34, 10);
      });
      add(fitText(this.add.text(x, y, d.bird, { fontFamily: FONT, fontSize: "12px", fontStyle: "bold", color: ON_CARD }).setOrigin(0.5), chipW - 8, 30));
      add(this.add.zone(x, y, chipW + 4, 42).setInteractive({ useHandCursor: true }).onTap(() => {
        if (game.id === "roundup" && mapMiniGame("roundup") && startSecretGame(mapMiniGame("roundup"), this)) return; // (a mini-game map)
        if (game.id === "nest") {
          this.registry.set("difficulty", d.id);
          this.scene.start("NestBuildingScene", { difficulty: d.id });
        } else {
          setSetting("roundupLevel", d.id);
          this.scene.start("CageRoundUpScene", { level: d.id });
        }
      }));
    });
  }

  /** Repaint whenever the background colour changes. */
  update() {
    const bg = currentBackdropColor();
    if (bg === this.lastBackdrop) return;
    this.lastBackdrop = bg;
    this.repaints.forEach((paint) => paint(bg));
    this.pageRepaints.forEach((paint) => paint(bg));
  }
}

