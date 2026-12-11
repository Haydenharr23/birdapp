// Maps: some games have extra looks to play in. The first map of each game is
// the classic one; maps marked `supporter` unlock with a donation of $3 or
// more (logic/Supporter.js). Chosen on the game's home page ("Map" chips) and
// remembered in settings.maps; a supporter map without support plays the classic one.
// Maps marked `secret` (a secret bird's id) only show up once you own that
// secret: no hint before then. Lori's House is House Tour in Lori the
// Lorikeet's house, where her six cats hide (one a round) instead of Espresso, at your level.
//
// Each game reads mapFor("<game>") when it starts and draws itself to match.
//
// 🎵 Music Hall: every base game has one, unlocked with the BIRDSSEED pack
// (and hidden until you own it). It's the game's classic look (`base`) on a
// concert stage: staff lines, piano keys and drifting notes behind the game
// (ui/MusicMap.js, added by addPastelBackdrop for the scenes in MAP_SCENES).
//
// 🏰 Castle: every base game has one too, unlocked with Once Upon a Seed...
// (hidden until you own it): the classic look inside a castle hall, with
// stone walls, banners and torches behind the game (ui/CastleMap.js).
//
// Mini-game maps (`play`: a secret mini-game's name, ui/SecretGames.js): a
// mini-game that is a base game in a new place (Birdmantha's Storm is Color
// Flock, the prehistoric jungle is Retreat…) becomes one of that game's maps
// once you've won its secret bird. ▶ Play on that map plays the mini-game.

import { getSettings, setSetting } from "./Settings.js";
import { isSupporter } from "./Supporter.js";
import { ownsPack } from "../../../BIRDSSEED/Owned.js";
import { CASTLE } from "../../../ONCEUPONASEED/PackData.js";

/** The pack's music map, on top of a game's classic look. */
const music = (base) => ({ id: "music", name: "🎵 Music Hall", pack: true, ...(base ? { base } : {}) });
/** Once Upon a Seed...'s castle map, on top of a game's classic look. */
const castle = (base) => ({ id: "castle", name: "🏰 Castle", pack: CASTLE, ...(base ? { base } : {}) });
/** A mini-game as a map: shows once its secret is yours; the game itself draws its classic look (`base`) if started some other way. */
const mini = (play, name, secret, base, pack = null) => ({ id: `mini-${play}`, name, play, secret, base, ...(pack ? { pack } : {}) });

export const MAPS = {
  retreat: [
    { id: "house", name: "The House" },
    { id: "garden", name: "Garden", supporter: true },
    { id: "midnight", name: "Midnight", supporter: true },
    music(), castle(), // (Retreat draws its own Music Hall and castle, and Cage Round Up its own castle: their scenery hides the stage and the hall)
    mini("jungle", "🦖 Jungle", "secret:ca-65-million-seeds-ago", "house", CASTLE),
  ],
  colorflock: [
    { id: "sky", name: "Sky" },
    { id: "starry", name: "Starry Night", supporter: true },
    music("sky"), castle("sky"),
    mini("birdmantha", "⚡ Birdmantha", "secret:birdmantha", "sky"),
    mini("treetrunks", "⚡ ElectTrunks", "secret:treetrunks-1", "sky"),
  ],
  housetour: [
    { id: "spring", name: "Spring" },
    { id: "winter", name: "Winter", supporter: true },
    { id: "lori", name: "Lori's House", secret: "secret:lorikeet" },
    music("spring"), castle("spring"),
    mini("espresso", "🌑 MiEspresso", "secret:sabrina-espresso", "spring"),
  ],
  nest: [
    { id: "meadow", name: "Meadow" },
    { id: "forest", name: "Forest Floor", supporter: true },
    music("meadow"), castle("meadow"),
  ],
  roundup: [
    { id: "day", name: "Daytime" },
    { id: "night", name: "Night Flight", supporter: true },
    music("day"), castle(),
    mini("birdrielle", "💼 Birdrielle", "secret:birdrielle", "day"),
  ],
  flocking: [
    { id: "garden", name: "Garden" },
    { id: "pumpkin", name: "Pumpkin Patch", supporter: true },
    music("garden"), castle("garden"),
  ],
  birditaire: [
    { id: "classic", name: "Classic deck" },
    { id: "starlight", name: "Starlight deck", supporter: true },
    music("classic"), castle("classic"),
  ],
  // (games whose only extra map is the music one)
  birddoku: [{ id: "classic", name: "Classic" }, music("classic"), castle("classic")],
  preening: [{ id: "classic", name: "Classic" }, music("classic"), castle("classic")],
  seedrush: [{ id: "classic", name: "Classic" }, music("classic"), castle("classic"), mini("herbie", "🍽 Big Mama", "secret:herbie-2", "classic")],
  bubble: [{ id: "classic", name: "Classic" }, music("classic"), castle("classic")],
  birdination: [{ id: "classic", name: "Classic" }, music("classic"), castle("classic"), mini("pearl", "🐄 Pearl's Barn", "secret:pearl-1", "classic")],
};

/** Which game each scene is (so the backdrop can add the music stage). */
export const MAP_SCENES = {
  NestBuildingScene: "nest", BirddokuScene: "birddoku", PreeningScene: "preening", CageRoundUpScene: "roundup",
  SeedRushScene: "seedrush", BubbleBirdPopScene: "bubble", RetreatScene: "retreat", FlockingScene: "flocking",
  ColorFlockScene: "colorflock", HouseTourScene: "housetour", BirdinationScene: "birdination", BirditaireScene: "birditaire",
};

/** Own this secret bird? (read straight from the saved wallet) */
const ownsSecret = (id) => (getSettings().wallet?.birds || []).includes(id);
/** Own a map's pack? (`pack: true` is BIRDSSEED; otherwise the pack's id, like CASTLE) */
const ownsMapPack = (map) => !map?.pack || ownsPack(map.pack === true ? undefined : map.pack);
export const mapLocked = (map) => (!!map?.supporter && !isSupporter()) || (!!map?.secret && !ownsSecret(map.secret)) || !ownsMapPack(map);
/** The maps to offer on a game's page: secret maps stay hidden until earned, pack maps until bought. */
export const visibleMaps = (game) => (MAPS[game] ?? []).filter((m) => (!m.secret || ownsSecret(m.secret)) && ownsMapPack(m));

/** The map chosen for a game (its id: "music" for the Music Hall). */
export function chosenMap(game) {
  const list = MAPS[game];
  if (!list) return null;
  const chosen = list.find((m) => m.id === getSettings().maps?.[game]);
  return chosen && !mapLocked(chosen) ? chosen.id : list[0].id;
}
/** The look a game draws itself in (the Music Hall plays on the classic look). */
export function mapFor(game) {
  const id = chosenMap(game);
  return MAPS[game]?.find((m) => m.id === id)?.base ?? id;
}
/** Is this game on the 🎵 Music Hall map? */
export const onMusicMap = (game) => chosenMap(game) === "music";
/** Is this game on the 🏰 Castle map? */
export const onCastleMap = (game) => chosenMap(game) === "castle";
/** The mini-game ▶ Play starts on the chosen map (its name in ui/SecretGames.js), or null for the game itself. */
export const mapMiniGame = (game) => MAPS[game]?.find((m) => m.id === chosenMap(game))?.play ?? null;

export function chooseMap(game, id) {
  setSetting("maps", { ...(getSettings().maps || {}), [game]: id });
}
