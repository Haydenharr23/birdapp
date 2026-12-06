// Your pet birds on the home (title) screen: one per kind of pet bird you've
// collected (one Maysilee, one Espresso…). They take turns flying across the
// screen, a couple at a time, so it never gets crowded. Which picture flies
// for each kind is picked in the Aviary (tap a bird you own → "Float on home
// screen"); until then it's the rarest one you own (secret > legendary > rare > uncommon).
// Heather doesn't float: she's already the big bird in the middle. Picking a
// Heather in the Aviary swaps that middle picture instead (classic Heather
// until you do).

import Phaser from "phaser";
import { TIERS } from "../logic/Collection.js";
import { fullCollection } from "./PetArt.js";
import { getSettings, setSetting } from "./Settings.js";
import { getWallet } from "./Points.js";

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

/** The picture for the big Heather in the middle of the title screen. */
export function titleHeatherKey(scene) {
  const key = homeBirds().find((h) => h.bird === "Heather")?.item.key;
  return key && scene.textures.exists(key) ? key : "heather";
}

/**
 * Let them loose: one at a time (at most `max` on screen), a bird flies in
 * from one side, drifts across with a bob, and flies off the other side.
 */
export function addHomeBirds(scene, { width, height, depth = 0, max = 2 } = {}) {
  const flock = homeBirds().filter(({ bird, item }) => bird !== "Heather" && scene.textures.exists(item.key)); // (Heather is the one in the middle)
  if (!flock.length) return;
  let order = [], flying = 0;
  const next = () => {
    if (!order.length) order = Phaser.Utils.Array.Shuffle([...flock]);
    return order.pop();
  };
  const launch = () => {
    if (!scene.sys.isActive() || flying >= Math.min(max, flock.length)) return;
    const { item } = next();
    flying++;
    const size = 70 + Math.random() * 20;
    const fromLeft = Math.random() < 0.5;
    const y0 = 90 + Math.random() * (height - 200);
    const img = scene.add.image(fromLeft ? -60 : width + 60, y0, item.key).setDepth(depth).setFlipX(!fromLeft);
    img.setScale(Math.min(size / img.width, size / img.height));
    const base = img.scale;
    const mid = { x: width * (0.3 + Math.random() * 0.4), y: Phaser.Math.Clamp(y0 + (Math.random() - 0.5) * 220, 80, height - 100) };
    const end = { x: fromLeft ? width + 70 : -70, y: Phaser.Math.Clamp(mid.y + (Math.random() - 0.5) * 220, 60, height - 80) };
    const bob = scene.tweens.add({ targets: img, angle: { from: -7, to: 7 }, duration: 380, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); // flapping wobble
    scene.tweens.chain({
      targets: img,
      tweens: [
        { x: mid.x, y: mid.y, duration: 2600 + Math.random() * 900, ease: "Sine.easeOut" },
        { y: mid.y - 14, scale: base * 1.05, duration: 700, yoyo: true, ease: "Sine.easeInOut" }, // a little hover
        { x: end.x, y: end.y, duration: 2600 + Math.random() * 900, ease: "Sine.easeIn" },
      ],
      onComplete: () => {
        bob.remove(); img.destroy(); flying--;
        scene.time.delayedCall(1500 + Math.random() * 3000, launch);
      },
    });
    // the next one follows a little later
    scene.time.delayedCall(2500 + Math.random() * 2500, launch);
  };
  scene.time.delayedCall(600, launch);
}
