// Quick game: jump straight into a random level, then keep shuffling.
//   pool "all"      — any of the games (never the same game twice in a
//                     row); Birddoku / Preening use the sizes chosen on the home screen
//   pool "nest"     — Nest Building only, a random bird each level
//   pool "birddoku" — Birddoku only, a random board size (6×6 … 10×10) each level
//   pool "preening" — Preening only, a random board size each level
//   pool "roundup"  — Cage Round Up only, a random bird level each level
//   pool "seedrush" — Seed Rush only, a random level (1–3) each level
//   pool "bubble"   — Bubble Bird Pop only, a random level (1–3) each level
//   pool "retreat"  — Retreat's Story Run, again and again
//   pool "flocking" — Flocking, from round 1
//   pool "colorflock" — Color Flock, from wave 1
//   pool "housetour"  — House Tour, from round 1
//   pool "birdination" — Birdination, a fresh quiz
//   pool "birditaire" — Birditaire only

import { DIFFICULTIES } from "../config.js";
import { BIRDDOKU_SIZES, PUZZLE_SIZES, getSettings } from "./Settings.js";
import { LEVELS as ROUNDUP_LEVELS } from "../logic/CageRoundUp.js";
import { LEVELS as SEED_RUSH_LEVELS } from "../logic/SeedRush.js";
import { LEVELS as BUBBLE_LEVELS } from "../logic/BubbleBirdPop.js";
import { birdinationUnlocked } from "../logic/Wallet.js";
import { getWallet } from "./Points.js";

export const GAMES = ["nest", "birddoku", "preening", "roundup", "seedrush", "bubble", "retreat", "flocking", "colorflock", "housetour", "birdination", "birditaire"];

// Games with numbered levels: the scene, its settings key, and its levels
const LEVEL_GAMES = {
  seedrush: { scene: "SeedRushScene", setting: "seedRushLevel", levels: SEED_RUSH_LEVELS.map((l) => l.level) },
  bubble: { scene: "BubbleBirdPopScene", setting: "bubbleLevel", levels: BUBBLE_LEVELS.map((l) => l.level) },
};
const SCENES = { birddoku: "BirddokuScene", preening: "PreeningScene" };

function pickDifferent(list, last) {
  const options = list.length > 1 ? list.filter((x) => x !== last) : list;
  return options[Math.floor(Math.random() * options.length)];
}

export function startQuickGame(scene, pool = "all") {
  const registry = scene.registry;
  // Birdination stays out of the shuffle until it's unlocked in the Aviary
  const open = birdinationUnlocked(getWallet()) ? GAMES : GAMES.filter((g) => g !== "birdination");
  if (pool === "birdination" && !open.includes("birdination")) return scene.scene.start("HomeScene");
  const game = pool === "all" ? pickDifferent(open, registry.get("quickLastGame")) : pool;
  registry.set("quickLastGame", game);

  if (game === "nest") {
    const bird = pickDifferent(DIFFICULTIES.map((d) => d.id), registry.get("quickLastBird"));
    registry.set("quickLastBird", bird);
    scene.scene.start("NestBuildingScene", { difficulty: bird, quick: pool });
    return;
  }

  if (game === "birdination") {
    scene.scene.start("BirdinationScene", { quick: pool });
    return;
  }

  if (game === "housetour") {
    scene.scene.start("HouseTourScene", { quick: pool });
    return;
  }

  if (game === "colorflock") {
    scene.scene.start("ColorFlockScene", { quick: pool });
    return;
  }

  if (game === "flocking") {
    scene.scene.start("FlockingScene", { quick: pool });
    return;
  }

  if (game === "retreat") {
    scene.scene.start("RetreatScene", { mode: "story", quick: pool });
    return;
  }

  const lg = LEVEL_GAMES[game];
  if (lg) {
    let level = getSettings()[lg.setting];
    if (pool !== "all") {
      level = pickDifferent(lg.levels, registry.get(`quickLastLevel-${game}`));
      registry.set(`quickLastLevel-${game}`, level);
    }
    scene.scene.start(lg.scene, { level, quick: pool });
    return;
  }

  if (game === "roundup") {
    let level = getSettings().roundupLevel;
    if (pool !== "all") {
      level = pickDifferent(ROUNDUP_LEVELS.map((l) => l.id), registry.get("quickLastRoundup"));
      registry.set("quickLastRoundup", level);
    }
    scene.scene.start("CageRoundUpScene", { level, quick: pool });
    return;
  }

  if (game === "birditaire") {
    scene.scene.start("BirditaireScene", { quick: pool });
    return;
  }

  // Birddoku / Preening: the home-screen size in "all", a random size when shuffling one game
  let size = getSettings()[`${game}Size`];
  if (pool !== "all") {
    size = pickDifferent(game === "birddoku" ? BIRDDOKU_SIZES : PUZZLE_SIZES, registry.get(`quickLastSize-${game}`));
    registry.set(`quickLastSize-${game}`, size);
  }
  scene.scene.start(SCENES[game], { size, quick: pool });
}
