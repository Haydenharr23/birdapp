// Secret mini-games. Most secret birds are won by beating a mini-game that a
// hidden task in a main game sets off (the task is in each game's scene, the
// mini-game is its own scene or a special mode of a main game's scene).
//
//   startSecretGame(name, scene)  ← the hidden task in a main game, the codes box
//                                    ("twin", "lorikeet", "ginger"), or dev mode (any bird's name)
//   showSecretPopup({...})        ← the big HTML pop-up a mini-game opens with
//   secretWon(scene, name, line)  ← a mini-game was beaten: the secret, with its reveal
//   secretLost(scene, name, msg)  ← lost: "Try again" or "Home"
//
// Nothing here gives a secret until the mini-game is beaten. Every mini-game
// can be tried again straight away after a loss.

import { GAME_NAMES, secretById } from "../logic/Collection.js";
import { SCENE_GAMES } from "./Secrets.js";
import { PETS, fullCollection } from "./PetArt.js";
import { unlockSecret } from "./Secrets.js";
import { showDialog } from "./Common.js";
import { showHatefulHeatherEgg, hideHatefulHeatherEgg } from "./Jumpscare.js";
import { birdPicture } from "./Players.js";
import { setSecretStarter, setSecretWanted } from "./SecretHook.js";
import { watchReplay } from "./Replay.js";
import { getWallet } from "./Points.js";
import { DEBUT_IDS, PACK_SECRET_GAMES, encoreOpen } from "../../../BIRDSSEED/PackData.js";
import { ownsPack } from "../../../BIRDSSEED/Owned.js";
import { CASTLE_SECRET_GAMES } from "../../../ONCEUPONASEED/PackData.js";

const SCARY = "'Creepster','Chiller',fantasy";

/**
 * Every mini-game: the secret it gives, the scene it plays in (+ data), and
 * how it opens. `words` = what to type in the codes box in dev mode to set it
 * off (the bird's name), as if its task had just been done in its game.
 */
export const SECRET_GAMES = {
  espresso: {
    secret: "secret:sabrina-espresso", words: ["espresso", "miespresso", "sabrina"],
    scene: "HouseTourScene", data: { secret: "dark" },
    intro: { bird: "Espresso", scary: true, line: "she had ONE rule about her house. ONE." },
  },
  heather: {
    secret: "secret:heather-1", words: ["heather", "analog", "scp", "h1128"],
    scene: "BattleScene", jumpscare: true,
    intro: { scary: true, line: "You made her angry one too many times.", sub: "Hateful Heather wants a battle. Pick your birds." },
  },
  birdmantha: {
    secret: "secret:birdmantha", words: ["birdmantha", "twin"],
    scene: "ColorFlockScene", data: { secret: "birdmantha" },
    intro: { secretPic: "secret:birdmantha", scary: true, line: "Might I suggest you don't FW my sis?" },
  },
  wednesday: {
    secret: "secret:la-bruja", words: ["wednesday", "labruja", "la bruja"],
    scene: "WitchDuelScene",
    intro: { bird: "Wednesday", witch: true, line: "Five wins in that hat. I can smell the magic on you.", sub: "Come then, little witch. Let's see whose spells are stronger." },
  },
  herbie: {
    secret: "secret:herbie-2", words: ["herbie", "bigmama", "big mama"],
    scene: "SeedRushScene", data: { secret: "bigmama" },
    intro: { bird: "Herbie", grow: true, line: "Must. Go. On. Diet.", sub: "Herbie ate the whole board… now the seeds are inside Big Mama. Hit the target before time runs out!" },
  },
  treetrunks: {
    secret: "secret:treetrunks-1", words: ["treetrunks", "electtrunks"],
    scene: "ColorFlockScene", data: { secret: "electtrunks" },
    intro: { bird: "TreeTrunks", storm: true, line: "ZAP! ZAP! ZAP!", sub: "TreeTrunks is buzzing. Survive the night storm without getting struck." },
  },
  canariana: {
    secret: "secret:canariana-1", words: ["canariana", "baldnary"],
    scene: "BerryScene",
    intro: { bird: "Canariana", line: "Espresso is after my strawberries!", sub: "Tap each berry and get Heather there before Espresso does. Save 10 berries!" },
  },
  maysilee: {
    secret: "secret:maysilee-3", words: ["maysilee", "maysisourus"],
    scene: "HideSeekScene",
    intro: { bird: "Maysilee", line: "RAWR.", sub: "Maysilee has gone prehistoric and is hiding behind the furniture. Find him 10 times in a row!" },
  },
  butterfly: {
    secret: "secret:butterfly-1", words: ["butterfly", "jokerfly"],
    scene: "PinballScene",
    intro: { bird: "Butterfly", line: "You found the Jester!", sub: "Butterfly has a new game: shoot seeds into the dishes, then slide Butterfly's perch to bounce them back up. Hit dishes in a row for up to 5x points. 10,000 wins. Steer clear of the red HOT dishes!" },
  },
  puffin: {
    secret: "secret:puffin-1", words: ["puffin", "lovin"],
    scene: "SimonScene",
    intro: { bird: "Puffin", sad: true, pic: "sad-puffin", line: "The flock flew away…", sub: "Puffin is heartbroken. Repeat the lights to call his flock back, all 10 times." },
  },
  pearl: {
    secret: "secret:pearl-1", words: ["pearl"],
    scene: "BirdinationScene", data: { secret: "barn" },
    intro: { bird: "Pearl", pearl: true, line: "Pearl", sub: "Welcome to the farm. Name 10 barn birds before the light goes out." },
  },
  birdrielle: {
    secret: "secret:birdrielle", words: ["birdrielle", "ginger"],
    scene: "CageRoundUpScene", data: { level: "birdrielle" },
    intro: { secretPic: "secret:birdrielle", line: "Hate your miserable job?", sub: "Birdrielle will help you get a new one. Fly her through every perch to the cage. You've got 3 hearts." },
  },
  hh24: {
    secret: "secret:hh24", words: ["hh24", "rock"],
    scene: "MallScene",
    intro: { secretPic: "secret:hh24", line: "RRRRRRRRRRRROOOOOOOOOOOOOCCCCCCCCCCCCCCKKKKKKKKKKKKKKKKKKKKK music.", sub: "Watch which Heather hides in each shopping bag, then pick the one shown in the corner. Find her 10 times." },
  },
  lorikeet: {
    secret: "secret:lorikeet", words: ["lorikeet", "lori"],
    scene: "HouseTourScene", data: { secret: "cats" },
    intro: { secretPic: "secret:lorikeet", line: "Sounds like great quality programming", sub: "Lori's cats are loose in the house. Find all six, one at a time." },
  },
  // the BIRDSSEED pack's mini-games (BIRDSSEED/PackData.js): only while the pack is owned
  ...PACK_SECRET_GAMES,
  // Once Upon a Seed...'s (ONCEUPONASEED/PackData.js)
  ...CASTLE_SECRET_GAMES,
};

/** What the home screen's ✨ Mini-games tab calls each one. */
export const MINIGAME_TITLES = {
  espresso: "MiEspresso's House", heather: "SCP: H1128 Battle", birdmantha: "Birdmantha's Storm", wednesday: "La Bruja's Duel",
  herbie: "Big Mama", treetrunks: "ElectTrunks' Storm", canariana: "Baldnary's Berries", maysilee: "Maysisourus Hide & Seek",
  butterfly: "JokerFly Pinball", puffin: "Lovin's Lights", pearl: "Pearl's Barn", birdrielle: "Birdrielle's Flight",
  hh24: "HH24's Mall", lorikeet: "Lori's Cats", debut: "BIRDSSEED, DEBUT!", encore: "BIRDSSEED, ENCORE!", fantastic: "Fantastic Flock", brooke: "Birdie Brooke's Hoops",
  birdly: "Everything Birdly", birdriella: "Hiatus Station", jungle: "Prehistoric Jungle",
};

/**
 * The mini-games you've unlocked (won its secret bird; BIRDSSEED, DEBUT!: any
 * of its skins), in SECRET_GAMES order. The pack's only while you own it.
 */
export function unlockedMiniGames(owned = []) {
  const debut = DEBUT_IDS;
  return Object.keys(SECRET_GAMES).filter((name) => {
    const g = SECRET_GAMES[name];
    if (g.pack && !ownsPack(g.pack)) return false;
    if (name === "encore") return encoreOpen(owned);
    return name === "debut" ? debut.some((id) => owned.includes(id)) : owned.includes(g.secret);
  });
}

/** The mini-game a word sets off in dev mode (a bird's name), or null. */
export const secretGameFor = (word) => {
  const w = String(word ?? "").trim().toLowerCase();
  return Object.keys(SECRET_GAMES).find((k) => SECRET_GAMES[k].words.includes(w)) ?? null;
};

/** A secret's picture URL (null: no picture yet). */
const secretUrl = (id) => fullCollection().find((i) => i.id === id)?.url ?? null;

/** A pet bird's picture as a URL for the HTML pop-ups (null: none). */
function petUrl(scene, bird) {
  const key = birdPicture(scene, bird);
  if (!key) return null;
  try { return scene.textures.get(key).getSourceImage().src ?? null; } catch { return null; }
}

/**
 * Set off a mini-game: its pop-up, then its scene. scene = any running scene
 * (used to switch screens). Returns false if there's no such mini-game.
 */
// ↩ The main game a mini-game was set off from (so its end screens can go back to it):
// { key, data, title }, or null when it started from the home screen, the Codes box…
let cameFrom = null;
const MAIN_GAMES = { ...Object.fromEntries(Object.entries(SCENE_GAMES).map(([key, id]) => [key, GAME_NAMES[id]])), GrandBirdanoScene: "Grand Birdano" };
/** Where "↩ Back to …" goes after the mini-game now running: { key, data, title } or null. */
export const secretCameFrom = () => cameFrom;
/** Back to the game the mini-game interrupted (or home). */
export function backToGame(scene) {
  const from = cameFrom;
  cameFrom = null;
  // the game was kept asleep underneath: wake it right where it was, score and board and all
  // (and let it carry on from whatever the hidden task froze: Herbie's eaten board, a zapped storm…)
  if (from?.kept && scene.scene.isSleeping(from.key)) { scene.scene.wake(from.key); scene.scene.stop(); from.carry?.(); return; }
  if (from) scene.scene.start(from.key, from.data); else scene.scene.start("HomeScene");
}

// A mini-game that plays on its own game's screen (Espresso's dark house is House Tour, Big Mama is Seed Rush,
// ElectTrunks is Color Flock, Pearl's barn is Birdination) gets a second copy of that screen, "<key>~mini",
// so the real game can sleep underneath it instead of being thrown away.
const MINI = "~mini";
function miniCopy(scene, key) {
  const copy = key + MINI;
  if (!scene.scene.get(copy)) {
    const Base = scene.scene.get(key).constructor;
    class Copy extends Base { constructor() { super(); this.sys.settings.key = copy; } }
    const added = scene.scene.add(copy, Copy, false);
    if (added) watchReplay(added); // (the ↻ in the corner, like the real screen)
  }
  return copy;
}
/** The screen a mini-game plays on right now (its copy, if the game it interrupted is asleep on the real one). */
const miniScene = (name) => (cameFrom?.mini === name && cameFrom.miniKey ? cameFrom.miniKey : SECRET_GAMES[name].scene);

/**
 * keep (the default): the main game sleeps underneath and wakes as it was afterwards ("↩ Back to …"),
 * instead of starting over. keep: false starts it fresh (Hateful Heather after a loss: you'd already chosen retry or home).
 * Set off from a main game, the pop-up has a "Skip ›" button: no mini-game, straight back to the game.
 * Either way back, the game carries on from what its hidden task froze: onSkip if given, otherwise
 * the scene's carryOnAfterSecret(name) (each game's own: put Herbie's seeds back, un-end the run…).
 */
export function startSecretGame(name, scene, { dev = false, keep = true, onSkip = null } = {}) {
  const game = SECRET_GAMES[name];
  if (!game || !scene?.scene || (game.pack && !ownsPack(game.pack) && !dev)) return false; // (dev mode: the pack's games without owning it)
  const key = scene.scene.key;
  if (MAIN_GAMES[key] && !scene.sys.settings.data?.secretGame) {
    const { secretGame, ...data } = scene.sys.settings.data ?? {};
    const carry = onSkip ?? (scene.carryOnAfterSecret ? () => scene.carryOnAfterSecret(name) : null);
    cameFrom = { key, data, title: MAIN_GAMES[key], kept: keep, mini: name, miniKey: null, carry };
  } else if (!key.endsWith(MINI) && !Object.values(SECRET_GAMES).some((g) => g.scene === key)) cameFrom = null; // (a mini-game's own "play again" keeps it)
  const data = { ...(game.data ?? {}), secretGame: name };
  const go = () => {
    if (keep && cameFrom?.kept && cameFrom.key === key) {
      // the game sleeps as it is; the mini-game runs on top (on a copy of this screen if it's the same one)
      const target = game.scene === key ? miniCopy(scene, key) : game.scene;
      cameFrom.miniKey = target;
      if (scene.scene.isActive(target) || scene.scene.isSleeping(target)) scene.scene.stop(target);
      scene.scene.launch(target, data);
      scene.scene.sleep();
    } else scene.scene.start(miniScene(name), data);
  };
  // Skip ›: only when it interrupted a main game (from the Mini-games tab you chose it)
  const from = cameFrom?.key === key ? cameFrom : null;
  const skip = from && (() => {
    cameFrom = null;
    if (!from.kept) return scene.scene.start(from.key, from.data); // (Hateful Heather after a loss: a fresh game)
    from.carry?.();
  });
  const { intro } = game;
  // the pop-up shows the secret you're playing for (Big Mama, La Bruja, Baldnary…); the bird's own picture only as a fallback
  // (Lovin's pop-up shows Sad Puffin instead: the flock has just left him)
  const lookUrl = intro.pic === "sad-puffin" ? PETS.find((p) => p.bird === "Puffin" && /^sad puffin$/i.test(p.skin ?? ""))?.url : null;
  const url = lookUrl ?? secretUrl(intro.secretPic ?? game.secret) ?? (intro.bird ? petUrl(scene, intro.bird) : null);
  const popup = () => showSecretPopup({ ...intro, url, onDone: go, onSkip: skip });
  if (game.jumpscare && showHatefulHeatherEgg(scene)) {
    // her face first (the title screen's easter egg), then the challenge
    setTimeout(() => { hideHatefulHeatherEgg(); popup(); }, 2600);
  } else popup();
  return true;
}

setSecretStarter(startSecretGame); // (so ui/Secrets.js and the jumpscare can set one off)
// a main game's hidden task only interrupts it until you own that mini-game's secret (ui/SecretHook.js)
setSecretWanted((name) => {
  const game = SECRET_GAMES[name];
  if (!game?.secret || game.pack) return true; // (the BIRDSSEED pack's triggers: always, as designed)
  const w = getWallet();
  return !w.birds.includes(game.secret) || (w.cheated || []).includes(game.secret);
});

let popupOpen = false;
/**
 * The big pop-up a mini-game opens with (HTML, so it shows over any screen).
 * line = the big words; sub = a smaller line under them; url = a picture.
 * scary: the scary font. witch: Wednesday swoops in big from the corner.
 * pearl: the line is in Pearl's red script. grow: the picture swells up.
 * sad: the picture droops, blue. storm: lightning flashes behind.
 */
export function showSecretPopup({ line, sub = "", url = null, scary = false, witch = false, pearl = false, grow = false, sad = false, storm = false, onDone, onSkip = null }) {
  if (popupOpen && document.getElementById("secret-popup")) return;
  document.getElementById("secret-popup")?.remove(); // (a pop-up that never closed properly can't block the next one)
  popupOpen = true;
  const wrap = document.createElement("div");
  wrap.id = "secret-popup";
  wrap.style.cssText = "position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.86);display:flex;flex-direction:column;"
    + "align-items:center;justify-content:center;gap:14px;opacity:0;transition:opacity .25s;font-family:system-ui,sans-serif;text-align:center;padding:24px;overflow:hidden";
  const outline = (c) => Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * Math.PI * 2; return `${(Math.cos(a) * 2).toFixed(2)}px ${(Math.sin(a) * 2).toFixed(2)}px 0 ${c}`; }).join(",");
  const lineStyle = pearl
    ? "font-family:Pacifico,cursive;font-style:italic;font-size:64px;color:#e8342a;text-shadow:3px 3px 0 #3a0a06,0 0 18px #ff8a5a88"
    : scary ? `font-family:${SCARY};font-size:38px;color:#000;letter-spacing:1px;text-shadow:${outline("#c4121a")}`
    : witch ? `font-family:Georgia,serif;font-style:italic;font-weight:700;font-size:28px;color:#b8f27a;text-shadow:0 0 14px #3cff6a88`
    : "font-weight:800;font-size:30px;color:#fff";
  const picSize = witch ? 300 : 200;
  const picStart = witch ? "translate(60vw,60vh) scale(.2) rotate(30deg)" : "scale(0)";
  const picFilter = sad ? "filter:saturate(.5) hue-rotate(10deg) brightness(.9);" : "";
  const pic = url
    ? `<div style="position:relative;width:${picSize}px;height:${picSize}px;display:flex;align-items:center;justify-content:center">
         <div style="position:absolute;inset:0;border-radius:50%;background:radial-gradient(${witch ? "#3cff6a55" : sad ? "#5a8ae855" : "#c88ae8aa"},#0000 70%)"></div>
         <img src="${url}" style="position:relative;max-width:${picSize - 20}px;max-height:${picSize - 20}px;${picFilter}transform:${picStart};transition:transform ${witch ? ".8s" : ".5s"} cubic-bezier(.2,1.4,.4,1) .15s">
       </div>`
    : "";
  wrap.innerHTML = `${pic}
    <div style="${lineStyle};line-height:1.15;max-width:360px;overflow-wrap:anywhere">${line}</div>
    ${sub ? `<div style="color:#e8e0d4;font-size:16px;max-width:330px;line-height:1.35">${sub}</div>` : ""}
    <div style="color:#a8a094;font-size:13px;margin-top:6px">tap to begin</div>
    ${onSkip ? `<button data-skip style="margin-top:10px;font:700 17px system-ui,sans-serif;padding:10px 26px;border-radius:12px;border:2px solid #000;background:#4a4136;color:#fff">Skip · back to game ›</button>` : ""}`;
  if (storm) {
    const flash = document.createElement("div");
    flash.style.cssText = "position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none";
    wrap.prepend(flash);
    const strike = () => { if (!flash.isConnected) return; flash.style.transition = "none"; flash.style.opacity = ".8"; requestAnimationFrame(() => { flash.style.transition = "opacity .5s"; flash.style.opacity = "0"; }); setTimeout(strike, 900 + Math.random() * 1400); };
    setTimeout(strike, 300);
  }
  document.body.appendChild(wrap);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    wrap.style.opacity = "1";
    const img = wrap.querySelector("img");
    if (img) img.style.transform = grow ? "scale(1.25)" : sad ? "scale(1) rotate(-8deg) translateY(10px)" : "scale(1)";
  }));
  const opened = Date.now();
  // Skip: back to the game, no mini-game (only where the game offers it)
  wrap.querySelector("[data-skip]")?.addEventListener("pointerup", (e) => {
    e.stopPropagation();
    if (Date.now() - opened < 400) return;
    wrap.style.opacity = "0";
    setTimeout(() => { wrap.remove(); popupOpen = false; onSkip?.(); }, 250);
  });
  wrap.addEventListener("pointerup", () => {
    if (Date.now() - opened < 900) return;
    wrap.style.opacity = "0";
    setTimeout(() => { wrap.remove(); popupOpen = false; onDone?.(); }, 250);
  });
}

/**
 * A mini-game was beaten: give its secret and show the reveal, with an
 * optional closing line from the bird. Then home (or `then`). secretId: a
 * different secret than the game's own (BIRDSSEED, DEBUT! gives a new one each win).
 */
export function secretWon(scene, name, closing = "", then = null, secretId = null, { wasNew = false } = {}) {
  const game = SECRET_GAMES[name];
  const id = secretId ?? game?.secret;
  const secret = secretById(id);
  const isNew = !!unlockSecret(id, { banner: false }) || wasNew; // (wasNew: already unlocked just now, e.g. the second of two prizes)
  const url = secretUrl(id);
  const style = secret?.nameFont === "pearl" ? "font-family:Pacifico,cursive;font-style:italic;font-size:44px;color:#e8342a;text-shadow:2px 2px 0 #3a0a06" : "font-weight:700;font-size:28px;color:#fff";
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.84);display:flex;flex-direction:column;"
    + "align-items:center;justify-content:center;gap:12px;opacity:0;transition:opacity .25s;font-family:system-ui,sans-serif;text-align:center;padding:24px";
  wrap.innerHTML = `
    ${closing ? `<div style="color:#f2e6c8;font-size:18px;font-style:italic;max-width:330px;line-height:1.35">${closing}</div>` : ""}
    <div style="position:relative;width:210px;height:210px;display:flex;align-items:center;justify-content:center">
      <div style="position:absolute;inset:0;border-radius:50%;background:radial-gradient(#c88ae8aa,#c88ae800 70%)"></div>
      ${url ? `<img src="${url}" style="position:relative;max-width:190px;max-height:190px;transform:scale(0);transition:transform .5s cubic-bezier(.2,1.6,.4,1) .2s">`
        : `<div style="position:relative;font-size:110px;transform:scale(0);transition:transform .5s cubic-bezier(.2,1.6,.4,1) .2s">✨</div>`}
    </div>
    <div style="color:#e8c8ff;font-weight:700;font-size:17px">${isNew ? "✨ Secret bird unlocked! ✨" : "✨ You beat it again! ✨"}</div>
    <div style="${style};margin-top:-4px">${secret?.name ?? ""}</div>
    ${isNew ? `<div style="color:#d8d0c4;font-size:14px">find ${secret?.descriptionOnly ? "it" : "them"} in the Aviary</div>` : ""}
    <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:8px">
      <button data-again style="font:700 16px system-ui,sans-serif;padding:11px 22px;border-radius:12px;border:2px solid #000;background:#3a3226;color:#f3ead8">↻ Play again</button>
      ${cameFrom ? `<button data-back style="font:700 16px system-ui,sans-serif;padding:11px 22px;border-radius:12px;border:2px solid #000;background:#f2d16b;color:#1d1a14">↩ Back to ${cameFrom.title}</button>` : ""}
    </div>
    <div style="color:#a8a094;font-size:13px;margin-top:6px">tap anywhere else to keep going</div>`;
  document.body.appendChild(wrap);
  // ↻ Play again: the same mini-game from the start
  wrap.querySelector("[data-again]").addEventListener("pointerup", (e) => {
    e.stopPropagation();
    if (Date.now() - opened < 900) return;
    wrap.style.opacity = "0";
    setTimeout(() => { wrap.remove(); scene.scene.start(miniScene(name), { ...(game.data ?? {}), secretGame: name }); }, 250);
  });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    wrap.style.opacity = "1";
    const pic = wrap.querySelector("img") ?? wrap.querySelector("div div:last-child");
    if (pic) pic.style.transform = "scale(1)";
  }));
  const opened = Date.now();
  // ↩ Back to the game it interrupted
  wrap.querySelector("[data-back]")?.addEventListener("pointerup", (e) => {
    e.stopPropagation();
    if (Date.now() - opened < 900) return;
    wrap.style.opacity = "0";
    setTimeout(() => { wrap.remove(); backToGame(scene); }, 250);
  });
  wrap.addEventListener("pointerup", () => {
    if (Date.now() - opened < 900) return;
    wrap.style.opacity = "0";
    setTimeout(() => { wrap.remove(); if (then) then(); else scene.scene.start("HomeScene"); }, 250);
  });
  return isNew;
}

/** A mini-game was lost: try it again, or go home. */
export function secretLost(scene, name, message = "") {
  const game = SECRET_GAMES[name];
  return showDialog(scene, {
    title: "So close!",
    message: message || "The secret slipped away… this time.",
    primary: { label: "Try again", onPress: () => scene.scene.start(miniScene(name), { ...(game.data ?? {}), secretGame: name }) },
    secondary: cameFrom ? { label: `↩ Back to ${cameFrom.title}`, onPress: () => backToGame(scene) } : { label: "Home", onPress: () => scene.scene.start("HomeScene") },
    depth: 9000,
  });
}

/**
 * A picture for a bird in the mini-games: the pet bird's picture you've got,
 * a secret's picture, or a soft placeholder circle with an emoji (for birds
 * and secrets that don't have a picture yet). Returns a texture key.
 */
export function miniBirdKey(scene, { bird = null, secret = null, emoji = "🐦", tint = "#c8b8e8" } = {}) {
  if (secret) { const item = fullCollection().find((i) => i.id === secret); if (item?.key && scene.textures.exists(item.key)) return item.key; }
  if (bird) { const k = birdPicture(scene, bird); if (k) return k; }
  const key = `mini-ph-${emoji}-${tint}`;
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, 200, 200);
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(100, 90, 10, 100, 100, 92);
    g.addColorStop(0, "#ffffff"); g.addColorStop(1, tint);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(100, 100, 88, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = "rgba(30,22,18,.9)"; ctx.stroke();
    ctx.font = "100px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(emoji, 100, 108);
    tex.refresh();
  }
  return key;
}
