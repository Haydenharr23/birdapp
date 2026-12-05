// Right / wrong feedback shared by every game.
//   Right move → the screech sound.
//   Wrong move → the screen dims, an over-exposed, red-tinted angry Heather
//                pops up, the hiss sound plays, and the screen shakes a little.
// Also: the row of hearts used by the puzzle games.

import { GAME_WIDTH, GAME_HEIGHT } from "../config.js";
import { FONT } from "./Common.js";

export const SOUND_CORRECT = "sfx-screech";
export const SOUND_WRONG = "sfx-hiss";

/** Load the shared sounds + angry Heather (call from BootScene.preload). */
export function preloadFeedback(scene) {
  scene.load.audio(SOUND_CORRECT, "assets/sounds/screach.mp3");
  scene.load.audio(SOUND_WRONG, "assets/sounds/hiss.mp3");
  scene.load.image("angry-heather", "assets/images/pairing/heather-angry.png");
}

function play(scene, key, volume) {
  // Sound can be unavailable (muted browser tab, failed load) — never let that break the game
  try {
    if (scene.cache.audio.exists(key)) scene.sound.play(key, { volume });
  } catch {
    /* ignore */
  }
}

/** A correct move. */
export function feedbackCorrect(scene) {
  play(scene, SOUND_CORRECT, 0.5);
}

/**
 * A wrong move: dim the screen, pop up angry Heather (red + over-exposed),
 * hiss, and shake. `y` is where her centre goes (defaults to mid-screen).
 */
export function feedbackWrong(scene, { y = GAME_HEIGHT / 2 } = {}) {
  play(scene, SOUND_WRONG, 0.7);
  scene.cameras.main.shake(180, 0.006);

  // Only one angry Heather at a time
  scene.__angry?.forEach((o) => o.destroy());

  const dim = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 1)
    .setDepth(14).setAlpha(0);

  // Two copies of her: a red-tinted base, plus an additive copy on top that
  // blows out the highlights — an over-exposed look that works on any renderer.
  const base = scene.add.image(GAME_WIDTH / 2, y, "angry-heather").setDepth(15).setTint(0xff3b3b);
  const glow = scene.add.image(GAME_WIDTH / 2, y, "angry-heather").setDepth(16)
    .setTint(0xff9a9a).setBlendMode("ADD");
  const size = 280;
  base.setDisplaySize(size, size);
  glow.setDisplaySize(size, size);
  const full = base.scale;
  const parts = [dim, base, glow];
  scene.__angry = parts;

  base.setScale(full * 0.6).setAlpha(0);
  glow.setScale(full * 0.6).setAlpha(0);

  scene.tweens.add({ targets: dim, alpha: 0.6, duration: 120 });
  scene.tweens.add({ targets: base, scale: full, alpha: 1, duration: 150, ease: "Back.easeOut" });
  scene.tweens.add({ targets: glow, scale: full, alpha: 0.75, duration: 150, ease: "Back.easeOut" });

  scene.time.delayedCall(650, () => {
    scene.tweens.add({
      targets: parts,
      alpha: 0,
      duration: 300,
      onComplete: () => {
        parts.forEach((o) => o.destroy());
        if (scene.__angry === parts) scene.__angry = null;
      },
    });
  });
}

/** A row of hearts. set(n) shows n full hearts and greys out the rest. */
export class Hearts {
  constructor(scene, x, y, count) {
    this.scene = scene;
    this.full = "#e0485a";
    this.empty = "#564a38";
    this.icons = Array.from({ length: count }, (_, k) =>
      scene.add.text(x + (k - (count - 1) / 2) * 38, y, "♥", {
        fontFamily: FONT, fontSize: "32px", color: this.full,
      }).setOrigin(0.5)
    );
  }

  /** Show `remaining` hearts as full; the rest go grey with a pop. */
  set(remaining) {
    this.icons.forEach((icon, k) => {
      const full = k < remaining;
      const wasFull = icon.style.color === this.full;
      icon.setColor(full ? this.full : this.empty);
      if (wasFull && !full) this.scene.tweens.add({ targets: icon, scale: 1.5, duration: 120, yoyo: true });
    });
  }
}
