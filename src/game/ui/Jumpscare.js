// Losing a game: "you've angered her..." then a full-screen hateful Heather.
//
//   1. The whole screen fades to ~50% black and the text fades in.
//   2. After just enough time to read it, the text vanishes and the video
//      slams in (no fade — it's a jumpscare) with the scream. The whole
//      video is shown, as big as fits, and everything around it is black.
//   3. Two seconds after she pops up, two buttons appear: "Try again" and
//      "Return to home" (so you don't have to sit through the whole scream).
//      Tapping anywhere else does nothing — the buttons are the only way out.
//      Pressing one stops the scream and the video straight away.
//
// It's an HTML overlay rather than part of the Phaser canvas, so it covers
// the entire screen, including any bars around the game.
// The text uses the Creepster font (src/styles/main.css).

import { SOUND_WRONG } from "./Feedback.js";
import { getSettings } from "./Settings.js";
import { scaryMusic } from "./Music.js";
import { resetTouch } from "./Tap.js";
import { recordLoss } from "./Secrets.js";
import { triggerSecretGame } from "./SecretHook.js";
import { cosmeticRandom } from "./CosmeticRandom.js"; // (looks and sounds: never the seeded randomness of a race or daily puzzle)

// Phones get the tall version made for a phone screen ("phone HH version.mp4",
// shrunk to 720×1280); everything else gets the original square one.
// Used for both the losing jumpscare and the title-screen easter egg.
const isPhone = () => typeof window !== "undefined"
  && window.matchMedia?.("(pointer: coarse)").matches
  && Math.min(window.screen.width, window.screen.height) < 600;
const VIDEO_SRC = isPhone() ? "assets/video/hateful-heather-phone.mp4" : "assets/video/hateful-heather.mp4";
export const SOUND_SCREAM = "sfx-scream";

const DIM_MS = 250; // fade to half-black
const READ_MS = 1400; // from start until she pops up — enough to read the text
const BUTTONS_AFTER_MS = 2000; // how long after she pops up the buttons appear

let els = null;

/**
 * A solid outline of `px` pixels drawn OUTSIDE the letters (so the black
 * fill stays full-size), built from text shadows placed in a ring.
 */
function outline(px, color) {
  const steps = 16;
  return Array.from({ length: steps }, (_, k) => {
    const a = (k / steps) * Math.PI * 2;
    return `${(Math.cos(a) * px).toFixed(2)}px ${(Math.sin(a) * px).toFixed(2)}px 0 ${color}`;
  }).join(", ");
}

/** Load the scream and get the video ready (call from BootScene.preload). */
export function preloadJumpscare(scene) {
  // If scream.mp3 isn't in public/assets/sounds/ yet, the hiss is used instead.
  scene.load.audio(SOUND_SCREAM, "assets/sounds/scream.mp3");
  ensureElements();
  // Load the scary font now so the text never appears in a fallback font
  document.fonts?.load('48px "Creepster"').catch(() => {});
}

function ensureElements() {
  if (els) return els;

  const root = document.createElement("div");
  Object.assign(root.style, {
    position: "fixed", inset: "0", zIndex: "1000", display: "none",
    backgroundColor: "rgba(0,0,0,0)", pointerEvents: "auto", overflow: "hidden",
  });

  const text = document.createElement("div");
  text.textContent = "you've angered her...";
  Object.assign(text.style, {
    position: "absolute", inset: "0", display: "flex", alignItems: "center", justifyContent: "center",
    color: "#000000", fontFamily: '"Creepster", "Chiller", fantasy',
    fontSize: "48px", letterSpacing: "2px", lineHeight: "1.1",
    textShadow: outline(2, "#ffffff"), // 2px white outline so the black text shows on the dark background
    opacity: "0", padding: "0 24px", textAlign: "center",
  });

  const video = document.createElement("video");
  video.src = VIDEO_SRC;
  video.muted = true; // the scream comes from the game's audio; muted video can always autoplay
  video.playsInline = true;
  video.preload = "auto";
  video.setAttribute("playsinline", "");
  Object.assign(video.style, {
    position: "absolute", inset: "0", width: "100%", height: "100%",
    objectFit: "contain", // show ALL of her — never cropped
    opacity: "0", backgroundColor: "#000",
  });

  // "Try again" + "Return to home" — appear when the video is over; the only way out
  const buttons = document.createElement("div");
  Object.assign(buttons.style, {
    position: "absolute", left: "0", right: "0", bottom: "max(48px, env(safe-area-inset-bottom))",
    display: "none", justifyContent: "center", gap: "14px", padding: "0 16px", zIndex: "1",
  });
  const makeButton = (label, primary) => {
    const b = document.createElement("button");
    b.textContent = label;
    Object.assign(b.style, {
      padding: "14px 22px", fontSize: "18px", fontWeight: "bold", fontFamily: "system-ui, sans-serif",
      color: primary ? "#1d1a14" : "#ffffff", background: primary ? "#f2d16b" : "#3a3226",
      border: "3px solid #000", borderRadius: "999px", cursor: "pointer", whiteSpace: "nowrap",
    });
    return b;
  };
  const retry = makeButton("Try again", true);
  const home = makeButton("Return to home", false);
  buttons.append(retry, home);

  // Red filter for the easter egg (hidden normally)
  const redTint = document.createElement("div");
  Object.assign(redTint.style, {
    position: "absolute", inset: "0", background: "rgba(220, 0, 0, 0.45)",
    mixBlendMode: "multiply", pointerEvents: "none", display: "none",
  });

  root.append(text, video, redTint, buttons);
  document.body.appendChild(root);
  video.load();

  els = { root, text, video, redTint, buttons, retry, home };
  return els;
}

/** Start a sound and return it (so it can be stopped), or null if it can't play. */
function startSound(scene, key, volume) {
  if (!getSettings().sfx) return null; // sound effects switched off in Settings
  try {
    if (scene.cache.audio.exists(key)) {
      const sound = scene.sound.add(key, { volume });
      sound.play();
      return sound;
    }
  } catch {
    /* ignore */
  }
  return null;
}

/**
 * Run the whole sequence. When it's over, "Try again" and "Return to home"
 * appear; pressing one hides everything and calls onRetry / onHome.
 *   onHome  — default: go to the home screen
 *   onRetry — default: restart the current scene
 */
export function playJumpscare(scene, {
  onHome = () => scene.scene.start("HomeScene"),
  onRetry = () => scene.scene.restart(),
} = {}) {
  const { root, text, video, redTint, buttons, retry, home } = ensureElements();
  // loss streaks and first tries (ui/Secrets.js). The 5th loss in a row: either
  // button hands over to Hateful Heather's battle instead (SCP: H1128).
  if (recordLoss(scene)) { onRetry = onHome = () => triggerSecretGame("heather", scene, { keep: false }); } // (you chose retry or home: no game to go back to)
  hideHatefulHeatherEgg(); // just in case
  video.loop = false;
  video.style.filter = "";
  redTint.style.display = "none";
  scaryMusic(true, "jumpscare"); // the music turns scary for the scare…
  const timers = [];
  let scream = null;

  // 1. Dim + text
  root.style.display = "block";
  root.style.opacity = "1";
  root.style.transition = `background-color ${DIM_MS}ms ease-out`;
  root.style.backgroundColor = "rgba(0,0,0,0)";
  text.style.transition = "opacity 200ms ease-out";
  text.style.opacity = "0";
  video.style.opacity = "0";
  void root.offsetWidth; // apply the starting styles before transitioning
  root.style.backgroundColor = "rgba(0,0,0,0.5)";
  setTimeout(() => (text.style.opacity = "1"), 80);

  // Either button: silence everything, fade the overlay out, then go where it says.
  // Presses in the first moment after the buttons appear are ignored, so a tap
  // already in progress can't press one by accident.
  let buttonsShownAt = Infinity;
  const leave = (then) => () => {
    if (performance.now() - buttonsShownAt < 500) return;
    timers.forEach(clearTimeout);
    buttons.style.display = "none";
    retry.onclick = null;
    home.onclick = null;
    video.onended = null;
    video.pause();
    try { scream?.stop(); scream?.destroy(); } catch { /* already gone */ }
    scream = null;
    root.style.transition = "opacity 300ms ease-in";
    root.style.opacity = "0";
    scaryMusic(false, "jumpscare"); // …and goes back to normal afterwards
    setTimeout(() => {
      root.style.display = "none";
      video.style.opacity = "0";
      resetTouch(); // touches made over the overlay never reached the game
      then();
    }, 310);
  };
  retry.onclick = leave(onRetry);
  home.onclick = leave(onHome);
  buttons.style.display = "none";

  // 2. Jumpscare
  timers.push(setTimeout(() => {
    text.style.transition = "none";
    text.style.opacity = "0";
    root.style.transition = "none";
    root.style.backgroundColor = "#000"; // everything that isn't Heather is black
    video.currentTime = 0;
    video.style.opacity = "1";
    video.play().catch(() => { /* still shows the first frame */ });
    scream = startSound(scene, SOUND_SCREAM, 1) ?? startSound(scene, SOUND_WRONG, 1);
    // When the video ends, hold on her last frame
    video.onended = () => video.pause();
    // The way out appears a couple of seconds in
    timers.push(setTimeout(() => {
      buttons.style.display = "flex";
      buttonsShownAt = performance.now();
    }, BUTTONS_AFTER_MS));
  }, READ_MS));
}

// ---------- Easter egg: hold Space on the game menu for 5 seconds ----------
// Hateful Heather appears straight away (no warning text), looping, with a red
// filter over her and the scream — and vanishes the moment Space is let go.
// The screen shakes the whole time, harder the longer she's there.

const RED_FILTER = "grayscale(1) sepia(1) saturate(7) hue-rotate(-38deg) brightness(0.85) contrast(1.2)";
const SHAKE_START = 3; // px of shake when she appears…
const SHAKE_GROWTH = 7; // …plus this much more every second she stays…
const SHAKE_MAX = 45; // …up to this
let eggActive = false;
let eggSound = null;
let eggShake = null; // requestAnimationFrame id

/** Shake her (and the red filter) harder and harder until stopped. */
function startEggShake(video, redTint) {
  const t0 = performance.now();
  const frame = (now) => {
    const seconds = (now - t0) / 1000;
    const amp = Math.min(SHAKE_MAX, SHAKE_START + SHAKE_GROWTH * seconds);
    const x = (cosmeticRandom() * 2 - 1) * amp;
    const y = (cosmeticRandom() * 2 - 1) * amp;
    const turn = (cosmeticRandom() * 2 - 1) * amp * 0.08; // a little rotation too, degrees
    const transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${turn.toFixed(2)}deg) scale(${1 + amp / 400})`;
    video.style.transform = transform;
    redTint.style.transform = transform;
    eggShake = requestAnimationFrame(frame);
  };
  eggShake = requestAnimationFrame(frame);
}

function stopEggShake(video, redTint) {
  if (eggShake !== null) cancelAnimationFrame(eggShake);
  eggShake = null;
  video.style.transform = "";
  redTint.style.transform = "";
}

export function showHatefulHeatherEgg(scene) {
  const { root, text, video, redTint, buttons } = ensureElements();
  if (eggActive || root.style.display === "block") return false; // a real jumpscare is already showing
  eggActive = true;
  root.style.transition = "none";
  root.style.opacity = "1";
  root.style.backgroundColor = "#000";
  root.style.display = "block";
  text.style.opacity = "0";
  buttons.style.display = "none";
  video.style.filter = RED_FILTER;
  video.loop = true;
  video.currentTime = 0;
  video.style.opacity = "1";
  video.play().catch(() => { /* still shows a frame */ });
  redTint.style.display = "block";
  startEggShake(video, redTint);
  eggSound = startSound(scene, SOUND_SCREAM, 1) ?? startSound(scene, SOUND_WRONG, 1);
  scaryMusic(true, "egg");
  return true;
}

export function hideHatefulHeatherEgg() {
  if (!eggActive) return;
  eggActive = false;
  const { root, video, redTint } = ensureElements();
  try { eggSound?.stop(); eggSound?.destroy(); } catch { /* already gone */ }
  eggSound = null;
  stopEggShake(video, redTint);
  video.pause();
  video.loop = false;
  video.style.filter = "";
  video.style.opacity = "0";
  redTint.style.display = "none";
  root.style.display = "none";
  resetTouch();
  scaryMusic(false, "egg");
}
