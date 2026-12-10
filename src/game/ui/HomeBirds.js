// Your pet birds on the home (title) screen: one per kind of pet bird you've
// collected (one Maysilee, one Espresso…). They take turns flying across the
// screen, a couple at a time, so it never gets crowded. Which picture flies
// for each kind is picked in the Aviary (tap a bird you own → "Float on home
// screen"); until then it's the rarest one you own (secret > legendary > rare > uncommon).
// Heather doesn't float: she's already the big bird in the middle. Picking a
// Heather in the Aviary swaps that middle picture instead (classic Heather
// until you do).

import { TIERS } from "../logic/Collection.js";
import { fullCollection } from "./PetArt.js";
import { getSettings, setSetting } from "./Settings.js";
import { getWallet } from "./Points.js";
import { cosmeticRandom } from "./CosmeticRandom.js"; // (looks and sounds: never the seeded randomness of a race or daily puzzle)

const RARITY = [...TIERS, "secret"]; // rarest last

/** The pictures of one kind of pet bird that you own (secrets with a picture included). */
export function homeBirdOptions(bird) {
  const owned = getWallet().birds;
  return fullCollection().filter((i) => i.bird === bird && i.url && i.tier !== "common" && owned.includes(i.id));
}

/** The bird floating on the home screen for each kind you own: [{ bird, item }]. */
export function homeBirds() {
  const owned = getWallet().birds;
  const picks = getSettings().homeBirds || {};
  const kinds = new Map();
  for (const i of fullCollection()) {
    if (!i.bird || !i.url || i.tier === "common" || !owned.includes(i.id)) continue;
    if (!kinds.has(i.bird)) kinds.set(i.bird, []);
    kinds.get(i.bird).push(i);
  }
  return [...kinds].map(([bird, items]) => ({
    bird,
    item: items.find((i) => i.id === picks[bird])
      ?? (bird === "Heather" ? null : items.sort((a, b) => RARITY.indexOf(b.tier) - RARITY.indexOf(a.tier))[0]), // the rarest one
  })).filter((h) => h.item);
}

export const isHomeBird = (item) => homeBirds().some((h) => h.item.id === item.id);

export function chooseHomeBird(item) {
  setSetting("homeBirds", { ...(getSettings().homeBirds || {}), [item.bird]: item.id });
}

/** Back to the classic picture (only used for Heather). */
export function clearHomeBird(bird) {
  const picks = { ...(getSettings().homeBirds || {}) };
  delete picks[bird];
  setSetting("homeBirds", picks);
}

/** Your default Heather (picked in the Aviary), or null: classic Heather on the title screen, and the games let you pick or shuffle. */
export const defaultHeather = () => homeBirds().find((h) => h.bird === "Heather")?.item ?? null;

/** The picture for the big Heather in the middle of the title screen. */
export function titleHeatherKey(scene) {
  const key = homeBirds().find((h) => h.bird === "Heather")?.item.key;
  return key && scene.textures.exists(key) ? key : "heather";
}

const shuffled = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(cosmeticRandom() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// The title screen's flight lanes ([y, bird size]): above the title and below
// the last button, so the birds never cross Heather, the title or the buttons
export const TITLE_LANES = [[44, 58], [812, 54]];

/**
 * Let them loose: one at a time (at most `max` on screen), a bird flies in
 * from one side along a lane, bobbing, and off the other side. Birds come
 * from `items` in a shuffle (all of them before any repeats).
 *   items: pictures to fly (default: your home birds, not Heather)
 *   lanes: [[y, size], …] or { top, bottom, size } for anywhere in a band
 *   below: a game object the birds stay behind (with everything drawn after it)
 *   left/width: the stretch they fly across; mask: clip them (e.g. to a cage)
 * Returns { stop() } to clear them away.
 */
export function addHomeBirds(scene, { width, left = 0, items = null, lanes = TITLE_LANES, below = null, depth = 0, max = 2, gap = [2500, 5000], mask = null } = {}) {
  let alive = true;
  const live = new Set();
  const handle = { stop: () => { alive = false; for (const img of live) { scene.tweens.killTweensOf(img); img.destroy(); } live.clear(); } };
  const flock = (items ?? homeBirds().filter(({ bird }) => bird !== "Heather").map((h) => h.item)) // (Heather is the one in the middle)
    .filter((item) => scene.textures.exists(item.key));
  if (!flock.length) return handle;
  let order = [], flying = 0;
  const next = () => {
    if (!order.length) order = shuffled(flock);
    return order.pop();
  };
  const pickLane = () => {
    if (Array.isArray(lanes)) return lanes[Math.floor(cosmeticRandom() * lanes.length)];
    return [lanes.top + cosmeticRandom() * (lanes.bottom - lanes.top), lanes.size * (0.85 + cosmeticRandom() * 0.3)];
  };
  const launch = () => {
    if (!alive || !scene.sys.isActive() || flying >= Math.min(max, flock.length)) return;
    const item = next();
    flying++;
    const [y, size] = pickLane();
    const fromLeft = cosmeticRandom() < 0.5;
    const drift = Array.isArray(lanes) ? 8 : 40; // (lanes are narrow: barely any up and down)
    const img = scene.add.image(left + (fromLeft ? -60 : width + 60), y, item.key).setDepth(depth).setFlipX(!fromLeft);
    live.add(img);
    if (mask) img.setMask(mask);
    if (below?.scene) scene.children.moveBelow(img, below);
    img.setScale(Math.min(size / img.width, size / img.height));
    const base = img.scale;
    const mid = { x: left + width * (0.3 + cosmeticRandom() * 0.4), y: y + (cosmeticRandom() - 0.5) * drift };
    const end = { x: left + (fromLeft ? width + 70 : -70), y: y + (cosmeticRandom() - 0.5) * drift };
    const bob = scene.tweens.add({ targets: img, angle: { from: -7, to: 7 }, duration: 380, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); // flapping wobble
    scene.tweens.chain({
      targets: img,
      tweens: [
        { x: mid.x, y: mid.y, duration: 2600 + cosmeticRandom() * 900, ease: "Sine.easeOut" },
        { y: mid.y - 6, scale: base * 1.05, duration: 700, yoyo: true, ease: "Sine.easeInOut" }, // a little hover
        { x: end.x, y: end.y, duration: 2600 + cosmeticRandom() * 900, ease: "Sine.easeIn" },
      ],
      onComplete: () => {
        bob.remove(); live.delete(img); img.destroy(); flying--;
        scene.time.delayedCall(gap[0] * 0.6 + cosmeticRandom() * gap[1] * 0.6, launch);
      },
    });
    // the next one follows a little later
    scene.time.delayedCall(gap[0] + cosmeticRandom() * (gap[1] - gap[0]), launch);
  };
  scene.time.delayedCall(600, launch);
  return handle;
}
