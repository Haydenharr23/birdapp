// Your pet birds floating around the home (title) screen: one per kind of
// pet bird you've collected (one Heather, one Maysilee, one Espresso…).
// Which picture floats for each kind is picked in the Aviary (tap a bird you
// own → "Float on the home screen"); until then it's the first one you got.

import Phaser from "phaser";
import { TIERS } from "../logic/Collection.js";
import { fullCollection } from "./PetArt.js";
import { getSettings, setSetting } from "./Settings.js";
import { getWallet } from "./Points.js";

const ORDER = [...TIERS, "secret"];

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
      ?? items.sort((a, b) => owned.indexOf(a.id) - owned.indexOf(b.id))[0], // the first one you got
  }));
}

export const isHomeBird = (item) => homeBirds().some((h) => h.item.id === item.id);

export function chooseHomeBird(item) {
  setSetting("homeBirds", { ...(getSettings().homeBirds || {}), [item.bird]: item.id });
}

/** Let them loose: each one drifts from spot to spot, bobbing and facing where it flies. */
export function addHomeBirds(scene, { width, height, depth = 0 } = {}) {
  const out = [];
  for (const { item } of homeBirds()) {
    if (!scene.textures.exists(item.key)) continue;
    const size = 64 + Math.random() * 16;
    const img = scene.add.image(30 + Math.random() * (width - 60), 80 + Math.random() * (height - 160), item.key).setDepth(depth).setAlpha(0.95);
    img.setScale(Math.min(size / img.width, size / img.height));
    const base = img.scale;
    scene.tweens.add({ targets: img, angle: { from: -6, to: 6 }, duration: 900 + Math.random() * 500, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    const wander = () => {
      if (!img.active) return;
      const x = 30 + Math.random() * (width - 60), y = 70 + Math.random() * (height - 140);
      img.setFlipX(x < img.x);
      const d = Phaser.Math.Distance.Between(img.x, img.y, x, y);
      scene.tweens.add({
        targets: img, x, y, duration: 2200 + d * 9, ease: "Sine.easeInOut",
        onUpdate: (tw) => img.setScale(base * (1 + 0.06 * Math.sin(tw.progress * Math.PI))),
        onComplete: () => scene.time.delayedCall(400 + Math.random() * 1600, wander),
      });
    };
    scene.time.delayedCall(Math.random() * 800, wander);
    out.push(img);
  }
  return out;
}
