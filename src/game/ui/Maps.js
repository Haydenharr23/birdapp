// Maps: some games have extra looks to play in. The first map of each game is
// the classic one; maps marked `supporter` unlock with a donation of $3 or
// more (logic/Supporter.js). Chosen on the game's home page ("Map" chips) and
// remembered in settings.maps; a supporter map without support plays the classic one.
//
// Each game reads mapFor("<game>") when it starts and draws itself to match.

import { getSettings, setSetting } from "./Settings.js";
import { isSupporter } from "./Supporter.js";

export const MAPS = {
  retreat: [
    { id: "house", name: "The House" },
    { id: "garden", name: "Garden", supporter: true },
    { id: "midnight", name: "Midnight", supporter: true },
  ],
  colorflock: [
    { id: "sky", name: "Sky" },
    { id: "starry", name: "Starry Night", supporter: true },
  ],
  housetour: [
    { id: "spring", name: "Spring" },
    { id: "winter", name: "Winter", supporter: true },
  ],
  nest: [
    { id: "meadow", name: "Meadow" },
    { id: "forest", name: "Forest Floor", supporter: true },
  ],
  roundup: [
    { id: "day", name: "Daytime" },
    { id: "night", name: "Night Flight", supporter: true },
  ],
  flocking: [
    { id: "garden", name: "Garden" },
    { id: "pumpkin", name: "Pumpkin Patch", supporter: true },
  ],
  birditaire: [
    { id: "classic", name: "Classic deck" },
    { id: "starlight", name: "Starlight deck", supporter: true },
  ],
};

export const mapLocked = (map) => !!map?.supporter && !isSupporter();

/** The map a game plays on right now (its id). */
export function mapFor(game) {
  const list = MAPS[game];
  if (!list) return null;
  const chosen = list.find((m) => m.id === getSettings().maps?.[game]);
  return chosen && !mapLocked(chosen) ? chosen.id : list[0].id;
}

export function chooseMap(game, id) {
  setSetting("maps", { ...(getSettings().maps || {}), [game]: id });
}
