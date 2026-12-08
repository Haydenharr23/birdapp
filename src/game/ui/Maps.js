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

import { getSettings, setSetting } from "./Settings.js";
import { isSupporter } from "./Supporter.js";
import { ownsPack } from "../../../BIRDSSEED/Owned.js";

/** The pack's music map, on top of a game's classic look. */
const music = (base) => ({ id: "music", name: "🎵 Music Hall", pack: true, base });

export const MAPS = {
  retreat: [
    { id: "house", name: "The House" },
    { id: "garden", name: "Garden", supporter: true },
    { id: "midnight", name: "Midnight", supporter: true },
    music("house"),
  ],
  colorflock: [
    { id: "sky", name: "Sky" },
    { id: "starry", name: "Starry Night", supporter: true },
    music("sky"),
  ],
  housetour: [
    { id: "spring", name: "Spring" },
    { id: "winter", name: "Winter", supporter: true },
    { id: "lori", name: "Lori's House", secret: "secret:lorikeet" },
    music("spring"),
  ],
  nest: [
    { id: "meadow", name: "Meadow" },
    { id: "forest", name: "Forest Floor", supporter: true },
    music("meadow"),
  ],
  roundup: [
    { id: "day", name: "Daytime" },
    { id: "night", name: "Night Flight", supporter: true },
    music("day"),
  ],
  flocking: [
    { id: "garden", name: "Garden" },
    { id: "pumpkin", name: "Pumpkin Patch", supporter: true },
    music("garden"),
  ],
  birditaire: [
    { id: "classic", name: "Classic deck" },
    { id: "starlight", name: "Starlight deck", supporter: true },
    music("classic"),
  ],
  // (games whose only extra map is the music one)
  birddoku: [{ id: "classic", name: "Classic" }, music("classic")],
  preening: [{ id: "classic", name: "Classic" }, music("classic")],
  seedrush: [{ id: "classic", name: "Classic" }, music("classic")],
  bubble: [{ id: "classic", name: "Classic" }, music("classic")],
  birdination: [{ id: "classic", name: "Classic" }, music("classic")],
};

/** Which game each scene is (so the backdrop can add the music stage). */
export const MAP_SCENES = {
  NestBuildingScene: "nest", BirddokuScene: "birddoku", PreeningScene: "preening", CageRoundUpScene: "roundup",
  SeedRushScene: "seedrush", BubbleBirdPopScene: "bubble", RetreatScene: "retreat", FlockingScene: "flocking",
  ColorFlockScene: "colorflock", HouseTourScene: "housetour", BirdinationScene: "birdination", BirditaireScene: "birditaire",
};

/** Own this secret bird? (read straight from the saved wallet) */
const ownsSecret = (id) => (getSettings().wallet?.birds || []).includes(id);
export const mapLocked = (map) => (!!map?.supporter && !isSupporter()) || (!!map?.secret && !ownsSecret(map.secret)) || (!!map?.pack && !ownsPack());
/** The maps to offer on a game's page: secret maps stay hidden until earned, pack maps until bought. */
export const visibleMaps = (game) => (MAPS[game] ?? []).filter((m) => (!m.secret || ownsSecret(m.secret)) && (!m.pack || ownsPack()));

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

export function chooseMap(game, id) {
  setSetting("maps", { ...(getSettings().maps || {}), [game]: id });
}
