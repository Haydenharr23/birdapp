// Start-up loading, in two parts, so the game never sits on a blank screen:
//   1. index.html shows a loading bar (#splash) the moment the page opens,
//      while the game's code downloads; BootScene fills the bar while it loads
//      only what the title screen needs, then the splash goes away.
//   2. Everything else (every bird picture, Birditaire's photo cards, ...) loads
//      in the background on the title screen (startBackgroundLoad). Leaving the
//      title screen (whenArtReady) waits for it, with a "Loading birds…" bar.

import { FONT } from "./Common.js";
import { GAME_WIDTH, GAME_HEIGHT } from "../config.js";

let ready = false;
let progress = 0;
const waiting = [];

/** Fill the page's loading bar (0..1). */
export function setSplash(p) {
  const bar = typeof document !== "undefined" && document.getElementById("splash-bar");
  if (bar) bar.style.width = `${Math.round(Math.max(0, Math.min(1, p)) * 100)}%`;
}

/** Fade the page's loading bar out (the title screen is up). */
export function hideSplash() {
  const el = typeof document !== "undefined" && document.getElementById("splash");
  if (!el) return;
  el.style.opacity = "0";
  setTimeout(() => el.remove(), 400);
}

/**
 * Load the rest in the background, on a scene that stays running (BootScene).
 * queue(scene) adds the files to its loader; done(scene) runs once they're in.
 */
export function startBackgroundLoad(scene, queue, done) {
  queue(scene);
  const finish = () => {
    done?.(scene);
    ready = true;
    progress = 1;
    for (const go of waiting.splice(0)) go();
  };
  if (!scene.load.list.size) return finish();
  scene.load.on("progress", (p) => { progress = p; });
  scene.load.once("complete", finish);
  scene.load.start();
}

/** Has the background load finished? */
export const artReady = () => ready;

/**
 * Run go() once every picture is loaded: straight away if it is, otherwise
 * after a "Loading birds…" bar on this scene (tapping again does nothing).
 */
export function whenArtReady(scene, go) {
  if (ready) return go();
  if (scene.loadingBox?.active) return;
  const cx = GAME_WIDTH / 2, cy = GAME_HEIGHT / 2;
  const box = scene.add.container(0, 0).setDepth(1000);
  scene.loadingBox = box;
  box.add(scene.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x0d0b08, 0.6).setInteractive());
  box.add(scene.add.text(cx, cy - 28, "Loading birds…", { fontFamily: FONT, fontSize: "24px", fontStyle: "bold", color: "#ffffff" }).setOrigin(0.5));
  box.add(scene.add.rectangle(cx, cy + 16, 240, 16, 0xffffff, 0.25));
  const bar = scene.add.rectangle(cx - 120, cy + 16, 1, 16, 0xf2d16b).setOrigin(0, 0.5);
  box.add(bar);
  const tick = scene.time.addEvent({ delay: 100, loop: true, callback: () => { bar.width = Math.max(1, 240 * progress); } });
  waiting.push(() => {
    tick.remove();
    if (!box.active) return; // (the scene was left some other way)
    box.destroy();
    scene.loadingBox = null;
    go();
  });
}

/**
 * In a scene's preload(), after queueing its files: a "Loading…" bar while they come in (a game's own pictures
 * load when you press play). Nothing shows if everything's already in.
 */
export function addLoadBar(scene, label = "Loading…") {
  if (!scene.load.list.size) return;
  const cx = GAME_WIDTH / 2, cy = GAME_HEIGHT / 2;
  const parts = [
    scene.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x0d0b08, 0.35),
    scene.add.text(cx, cy - 28, label, { fontFamily: FONT, fontSize: "22px", fontStyle: "bold", color: "#ffffff" }).setOrigin(0.5),
    scene.add.rectangle(cx, cy + 14, 240, 14, 0xffffff, 0.25),
  ];
  const bar = scene.add.rectangle(cx - 120, cy + 14, 1, 14, 0xf2d16b).setOrigin(0, 0.5);
  parts.push(bar);
  scene.load.on("progress", (p) => { bar.width = Math.max(1, 240 * p); });
  scene.load.once("complete", () => { for (const o of parts) o.destroy(); });
}
