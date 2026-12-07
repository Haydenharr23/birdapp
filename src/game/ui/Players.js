// Heather (picked on the game's page, or your default Heather from the Aviary: ui/Pieces.js) sits at the bottom of the games as if she's the one playing (not in
// Birddoku, Preening and Flocking, where she's already on the board), and the
// game's star bird (logic/Collection.js GAME_BIRDS) watches, big, perched on
// the board. The watcher uses that bird's picture from "Unlockable Skins": one
// you've collected if you have any, otherwise its plain default picture. It
// stays hidden until the bird has a picture at all. In Seed Rush and Nest
// Building the star bird also hops down onto every match (swoopStarBird).
import { GAME_BIRDS, birdName } from "../logic/Collection.js";
import { defaultFirst, fullCollection } from "./PetArt.js";
import { getWallet } from "./Points.js";
import { PIECE_GAMES, pieceKey } from "./Pieces.js";
import { titleHeatherKey } from "./HomeBirds.js";

function fit(img, size) {
  img.setScale(Math.min(size / img.width, size / img.height));
  return img;
}

/** The watcher's picture: the one you picked on the game's page, else the bird's plain default (null: no picture yet). */
function watcherKey(scene, game) {
  const fallback = fullCollection()
    .filter((i) => i.bird === GAME_BIRDS[game] && i.url && i.tier !== "secret" && scene.textures.exists(i.key))
    .sort(defaultFirst)[0]?.key;
  if (!fallback) return null;
  return pieceKey(scene, `${game}-watcher`, fallback);
}

/** The picture to show for a pet bird, or null if it has none yet. */
export function birdPicture(scene, bird) {
  const owned = getWallet().birds;
  const art = fullCollection()
    .filter((i) => i.bird === bird && i.url && i.tier !== "secret" && scene.textures.exists(i.key))
    .sort(defaultFirst);
  return (art.find((i) => owned.includes(i.id)) ?? art[0])?.key ?? null;
}

/**
 * heather: [x, y, size, { flip, depth, key }] (x, y = where her feet go; key = a Heather picture to use)
 * watcher: [x, y, size, { flip, depth }] (x, y = where its feet go: perch it right on the board's edge)
 * buddy: [bird, x, y, size, { flip, depth }] a pet bird sitting at the bottom beside Heather (Pearl in
 *        Birdination, Butterfly in Birditaire): the one you've collected, or its plain default picture
 */
/** The buddy's picture: the one picked (or shuffled) on the game's page ("<game>-buddy"), else the bird's own (null: no picture yet). */
export function buddyKey(scene, game, bird) {
  const own = birdPicture(scene, bird);
  if (!own || !PIECE_GAMES[`${game}-buddy`]) return own;
  return pieceKey(scene, `${game}-buddy`, own);
}

export function addPlayers(scene, game, { heather, watcher, buddy } = {}) {
  const out = {};
  const buddyPic = buddy && buddyKey(scene, game, buddy[0]);
  if (buddyPic) {
    const [, x, y, size, o = {}] = buddy;
    out.buddy = fit(scene.add.image(x, y, buddyPic).setOrigin(0.5, 1), size).setFlipX(!!o.flip).setDepth(o.depth ?? 2);
    const s = out.buddy.scaleY;
    scene.tweens.add({ targets: out.buddy, scaleY: s * 1.05, duration: 950, delay: 300, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }
  if (heather) {
    const [x, y, size, o = {}] = heather;
    // the Heather picked (or shuffled) on the game's page (ui/Pieces.js "<game>-heather"); your default Heather if there's one
    const key = o.key ?? (PIECE_GAMES[`${game}-heather`] ? pieceKey(scene, `${game}-heather`) : titleHeatherKey(scene));
    out.heather = fit(scene.add.image(x, y, key).setOrigin(0.5, 1), size).setFlipX(!!o.flip).setDepth(o.depth ?? 2);
    const s = out.heather.scaleY;
    scene.tweens.add({ targets: out.heather, scaleY: s * 1.04, duration: 1100, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); // breathing
  }
  const bird = GAME_BIRDS[game];
  const key = watcher && bird ? watcherKey(scene, game) : null;
  if (key) {
    const [x, y, size, o = {}] = watcher;
    out.watcher = fit(scene.add.image(x, y, key).setOrigin(0.5, 0.97), size).setFlipX(!!o.flip).setDepth(o.depth ?? 20);
    scene.__watcher = out.watcher;
    scene.events.once("shutdown", () => { scene.__watcher = null; scene.__swoop = null; });
    scene.tweens.add({ targets: out.watcher, angle: { from: -3, to: 3 }, duration: 1800, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }
  return out;
}

/**
 * The star bird hops down onto the board for a second, pecks where a match
 * was made (as if taking the seeds / the nest material), and flies back to
 * its perch. Seed Rush → Herbie, Nest Building → Canariana. One at a time.
 */
export function swoopStarBird(scene, game, x, y, size = 110) {
  const key = scene.__watcher?.texture.key ?? (GAME_BIRDS[game] && watcherKey(scene, game)); // the same bird that's watching
  if (!key) return;
  const perch = scene.__watcher;
  if (scene.__swoop?.active) { scene.tweens.killTweensOf(scene.__swoop); scene.__swoop.destroy(); }
  const bird = (scene.__swoop = fit(scene.add.image(x, y, key).setOrigin(0.5, 0.85), size).setDepth(40));
  const full = bird.scale;
  bird.setFlipX(perch ? perch.x > x : false).setScale(0);
  perch?.setAlpha(0.15); // (it's off its perch)
  scene.tweens.chain({
    targets: bird,
    tweens: [
      { scale: full, duration: 160, ease: "Back.easeOut" },
      { y: y + 10, angle: 14, duration: 110, yoyo: true, repeat: 2, ease: "Sine.easeInOut" }, // peck, peck, peck
      { y: y - 70, alpha: 0, scale: full * 0.7, duration: 260, ease: "Quad.easeIn" },
    ],
    onComplete: () => {
      bird.destroy();
      if (scene.__swoop === bird) scene.__swoop = null;
      if (perch?.active && !scene.__swoop) perch.setAlpha(1);
    },
  });
}

/**
 * A pet bird (not on a perch) flies in from the side of the screen, pecks
 * at x, y for a moment and flies off the other way. Puffin does this on
 * every bird you find in Flocking. One at a time.
 */
export function flyInBird(scene, bird, x, y, size = 96, game = null) {
  const key = game ? buddyKey(scene, game, bird) : birdPicture(scene, bird); // (game: the one picked on that game's page)
  if (!key) return;
  if (scene.__flyIn?.active) { scene.tweens.killTweensOf(scene.__flyIn); scene.__flyIn.destroy(); }
  const fromLeft = x > 195;
  const startX = fromLeft ? -size : 390 + size;
  const img = (scene.__flyIn = fit(scene.add.image(startX, y - 160, key).setOrigin(0.5, 0.85), size).setDepth(40));
  img.setFlipX(!fromLeft);
  const full = img.scale;
  scene.tweens.chain({
    targets: img,
    tweens: [
      { x, y, duration: 300, ease: "Quad.easeOut" },
      { y: y + 8, angle: fromLeft ? 12 : -12, duration: 100, yoyo: true, repeat: 1, ease: "Sine.easeInOut" }, // a happy little hop
      { x: fromLeft ? 390 + size : -size, y: y - 180, scale: full * 0.8, duration: 380, ease: "Quad.easeIn" },
    ],
    onComplete: () => { img.destroy(); if (scene.__flyIn === img) scene.__flyIn = null; },
  });
}

// ---------- pet birds in Birdination ----------
const PET_FACTS = {
  Heather: ["the star of the whole show", "Happy Heather is the main bird of every game. Happy… most of the time."],
  Canariana: ["the best nest builder in the house", "Canariana Grande stars in Nesting. She builds the comfiest nests around."],
  Wednesday: ["a fruit-loving snacker", "Wednesday stars in Bubble Bird Pop. She never says no to a tasty fruit snack."],
  Herbie: ["a seed-collecting champion", "Herbie stars in Seed Rush. He'll take every seed you line up."],
  Maysilee: ["Heather's best friend", "Maysilee stars in Retreat. He always flies back to Heather."],
  TreeTrunks: ["a bird who won't go back in the cage", "TreeTrunks stars in Color Flock. He would rather stay out of the cage, thanks."],
  Espresso: ["a hide-and-seek master", "Espresso stars in House Tour. Good luck finding her."],
  Pearl: ["one of Heather's real-life flock", "Pearl is part of Heather's real-life flock. He's a pearl of a bird."],
  Puffin: ["one of Heather's real-life flock", "Puffin is part of Heather's real-life flock. He's all puffed up."],
  Butterfly: ["one of Heather's real-life flock", "Butterfly is part of Heather's real-life flock. She's a social butterfly."],
};

/**
 * Every pet bird look (uncommon, rare and legendary, never secrets), as a
 * Birdination quiz bird: its picture drawn onto a 300×300 canvas texture
 * "bn-pet-<id>", so the spotlight works on it just like on the drawn birds.
 * The answer is the bird's name (Heather, Maysilee…), whichever look it is.
 */
/** A pet look's full name for the quiz: "Espresso · Double Shot", or just "Beady Herbie" / "Espresso" when the bird's already in it. */
export function petLookName(item) {
  const look = item.name ?? item.bird;
  return look.toLowerCase().includes(item.bird.toLowerCase()) ? look : `${item.bird} · ${look}`;
}

export function buildPetQuizBirds(scene) {
  const SIZE = 300;
  const owned = getWallet().birds;
  const items = fullCollection().filter((i) => i.url && i.bird && ["uncommon", "rare", "legendary"].includes(i.tier) && !i.supporterOnly && !i.needsSecret && scene.textures.exists(i.key));
  const out = [];
  for (const item of items) {
    const id = `pet-${item.id}`;
    const tex = `bn-${id}`;
    if (!scene.textures.exists(tex)) {
      const canvas = scene.textures.createCanvas(tex, SIZE, SIZE);
      const ctx = canvas.getContext();
      const img = scene.textures.get(item.key).getSourceImage();
      const k = Math.min((SIZE * 0.92) / img.width, (SIZE * 0.92) / img.height);
      const w = img.width * k, h = img.height * k;
      ctx.drawImage(img, (SIZE - w) / 2, (SIZE - h) / 2, w, h);
      canvas.refresh();
    }
    // the signature spot: the top quarter of the bird (usually the head)
    let top = SIZE, bottom = 0, left = SIZE, right = 0;
    try {
      const data = scene.textures.get(tex).getSourceImage().getContext("2d").getImageData(0, 0, SIZE, SIZE).data;
      for (let y = 0; y < SIZE; y += 3) for (let x = 0; x < SIZE; x += 3) {
        if (data[(y * SIZE + x) * 4 + 3] > 128) { top = Math.min(top, y); bottom = Math.max(bottom, y); left = Math.min(left, x); right = Math.max(right, x); }
      }
    } catch { top = 40; bottom = 260; left = 40; right = 260; }
    if (top > bottom) { top = 40; bottom = 260; left = 40; right = 260; }
    const [feature, fact] = PET_FACTS[item.bird] ?? ["one of Heather's flock", `${birdName(item.bird)} is one of Heather's flock.`];
    out.push({
      id, name: petLookName(item), bird: item.bird, pet: true, feature, fact, owned: owned.includes(item.id), tier: item.tier,
      focal: { x: (left + right) / 2, y: top + (bottom - top) * 0.25, r: 42 },
    });
  }
  return out;
}
