// Losing a game: "you've angered her..." then a full-screen hateful Heather.
//
//   1. The whole screen fades to ~50% black and the text fades in.
//   2. After just enough time to read it, the text vanishes and the video
//      slams in (no fade — it's a jumpscare) with the scream. The whole
//      video is shown, as big as fits, and everything around it is black.
//   3. When the video ends (or the player taps to skip), it fades out and
//      onDone() runs — that's where the game-over dialog appears.
//
// It's an HTML overlay rather than part of the Phaser canvas, so it covers
// the entire screen, including any bars around the game.
// The text uses the Creepster font (src/styles/main.css).

import { SOUND_WRONG } from "./Feedback.js";

const VIDEO_SRC = "assets/video/hateful-heather.mp4";
export const SOUND_SCREAM = "sfx-scream";

const DIM_MS = 250; // fade to half-black
const READ_MS = 1400; // from start until she pops up — enough to read the text
const SKIP_AFTER_MS = 900; // the player can tap to skip once she's been up this long
const SAFETY_MS = 8000; // close even if the video never reports that it ended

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

  root.append(text, video);
  document.body.appendChild(root);
  video.load();

  els = { root, text, video };
  return els;
}

function playSound(scene, key, volume) {
  try {
    if (scene.cache.audio.exists(key)) {
      scene.sound.play(key, { volume });
      return true;
    }
  } catch {
    /* ignore */
  }
  return false;
}

/** Run the whole sequence, then call onDone. */
export function playJumpscare(scene, onDone) {
  const { root, text, video } = ensureElements();
  let finished = false;
  let canSkip = false;
  const timers = [];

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

  const finish = () => {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    root.onpointerdown = null;
    video.onended = null;
    root.style.transition = "opacity 350ms ease-in";
    root.style.opacity = "0";
    setTimeout(() => {
      video.pause();
      root.style.display = "none";
      video.style.opacity = "0";
      onDone?.();
    }, 360);
  };

  // 2. Jumpscare
  timers.push(setTimeout(() => {
    text.style.transition = "none";
    text.style.opacity = "0";
    root.style.transition = "none";
    root.style.backgroundColor = "#000"; // everything that isn't Heather is black
    video.currentTime = 0;
    video.style.opacity = "1";
    video.play().catch(() => { /* still shows the first frame */ });
    if (!playSound(scene, SOUND_SCREAM, 1)) playSound(scene, SOUND_WRONG, 1);
    video.onended = finish;
    timers.push(setTimeout(() => (canSkip = true), SKIP_AFTER_MS));
    timers.push(setTimeout(finish, SAFETY_MS));
  }, READ_MS));

  // 3. Tap to skip (once she's been up for a moment)
  root.onpointerdown = () => {
    if (canSkip) finish();
  };
}
