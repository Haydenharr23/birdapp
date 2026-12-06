// Heather sits at the bottom of every game as if she's the one playing, and
// the game's star bird (logic/Collection.js GAME_BIRDS) watches from a top
// corner. The watcher uses that bird's picture from "Unlockable Skins": one you've
// collected if you have any, otherwise its first picture. It stays hidden
// until the bird has a picture at all.

import { GAME_BIRDS, TIERS } from "../logic/Collection.js";
import { fullCollection } from "./PetArt.js";
import { getWallet } from "./Points.js";

function fit(img, size) {
  img.setScale(Math.min(size / img.width, size / img.height));
  return img;
}

/** The picture to show for a pet bird, or null if it has none yet. */
export function birdPicture(scene, bird) {
  const owned = getWallet().birds;
  const art = fullCollection()
    .filter((i) => i.bird === bird && i.url && i.tier !== "secret" && scene.textures.exists(i.key))
    .sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier));
  return (art.find((i) => owned.includes(i.id)) ?? art[0])?.key ?? null;
}

/**
 * heather: [x, y, size, { flip, depth }] (x, y = where her feet go)
 * watcher: [x, y, size, { flip, depth }] (x, y = where its feet go: perch it right on the board's edge)
 */
export function addPlayers(scene, game, { heather, watcher } = {}) {
  const out = {};
  if (heather) {
    const [x, y, size, o = {}] = heather;
    out.heather = fit(scene.add.image(x, y, "heather").setOrigin(0.5, 1), size).setFlipX(!!o.flip).setDepth(o.depth ?? 2);
    const s = out.heather.scaleY;
    scene.tweens.add({ targets: out.heather, scaleY: s * 1.04, duration: 1100, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); // breathing
  }
  const bird = GAME_BIRDS[game];
  const key = watcher && bird ? birdPicture(scene, bird) : null;
  if (key) {
    const [x, y, size, o = {}] = watcher;
    out.watcher = fit(scene.add.image(x, y, key).setOrigin(0.5, 0.97), size).setFlipX(!!o.flip).setDepth(o.depth ?? 20);
    scene.tweens.add({ targets: out.watcher, angle: { from: -3, to: 3 }, duration: 1800, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }
  return out;
}
