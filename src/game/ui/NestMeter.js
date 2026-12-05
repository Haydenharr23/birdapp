// Score bar at the top of the screen. Same size on every difficulty: it fills
// by the fraction of the target reached, and its colour sweeps the whole
// spectrum — red at the start, through orange, yellow, green, blue, to violet
// at the finish.

import Phaser from "phaser";
import { COLORS } from "../config.js";

const HEIGHT = 18;
const HUE_END = 0.8; // 0 = red … 0.8 = violet (stops before wrapping back to red)

/** Bar colour for progress 0 → 1. */
export function spectrumColor(progress) {
  const p = Phaser.Math.Clamp(progress, 0, 1);
  return Phaser.Display.Color.HSVToRGB(p * HUE_END, 0.75, 0.95).color;
}

export default class NestMeter {
  constructor(scene, x, y, width, target) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.width = width;
    this.target = target;
    this.height = HEIGHT;
    this.shown = 0; // progress currently drawn (animates toward the real value)
    this.tween = null;

    this.bg = scene.add.graphics();
    this.bg.fillStyle(COLORS.cell, 1);
    this.bg.fillRoundedRect(x, y, width, HEIGHT, HEIGHT / 2);

    this.fill = scene.add.graphics();
    this.outline = scene.add.graphics();
    this.draw();
  }

  draw() {
    this.fill.clear();
    if (this.shown <= 0) return;
    const w = Math.max(this.width * this.shown, HEIGHT); // never thinner than its rounded ends
    this.fill.fillStyle(spectrumColor(this.shown), 1);
    this.fill.fillRoundedRect(this.x, this.y, w, HEIGHT, HEIGHT / 2);
  }

  /** Animate the bar to `points` out of the target. Losing points flashes the outline red. */
  setValue(points) {
    const progress = Phaser.Math.Clamp(points / this.target, 0, 1);
    if (progress < this.shown) this.flash(COLORS.matchBad);

    this.tween?.remove();
    this.tween = this.scene.tweens.addCounter({
      from: this.shown,
      to: progress,
      duration: 450,
      ease: "Cubic.easeOut",
      onUpdate: (t) => {
        this.shown = t.getValue();
        this.draw();
      },
    });
  }

  flash(color) {
    this.outline.clear();
    this.outline.lineStyle(3, color, 1);
    this.outline.strokeRoundedRect(this.x - 2, this.y - 2, this.width + 4, HEIGHT + 4, HEIGHT / 2 + 2);
    this.outline.setAlpha(1);
    this.scene.tweens.add({ targets: this.outline, alpha: 0, duration: 500, delay: 150 });
  }
}
