// Supporters get every supporter bird: the "[supporter]" pictures (birds on
// top of our cats) and the secret Avayna. Given when a donation goes through,
// and again at start-up so pictures added later reach existing supporters.

import { fullCollection } from "./PetArt.js";
import { getWallet, saveWallet } from "./Points.js";
import { isSupporter } from "./Supporter.js";

export function grantSupporterBirds() {
  if (!isSupporter()) return 0;
  const w = getWallet();
  const add = fullCollection().filter((i) => i.supporterOnly && !w.birds.includes(i.id)).map((i) => i.id);
  if (!add.length) return 0;
  const counts = { ...w.counts };
  for (const id of add) counts[id] = 1;
  saveWallet({ ...w, birds: [...w.birds, ...add], counts, cheated: (w.cheated || []).filter((id) => !add.includes(id)) });
  return add.length;
}
