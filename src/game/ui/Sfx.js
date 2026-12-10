// Little synthesized sound effects (Web Audio — no files): chirps, pops, a
// zap and a boom, used by Seed Rush. They respect the Sound effects setting
// (Settings, or the in-game mute toggle).

import { getSettings } from "./Settings.js";
import { cosmeticRandom } from "./CosmeticRandom.js"; // (looks and sounds: never the seeded randomness of a race or daily puzzle)

let ctx = null;
let out = null;

/** Use the game's Web Audio context (call once, from BootScene). */
export function initSfx(soundManager) {
  if (ctx || !soundManager?.context) return;
  ctx = soundManager.context;
  out = ctx.createGain();
  out.gain.value = 0.9;
  out.connect(ctx.destination);
}

const ready = () => ctx && out && getSettings().sfx;

/** A tone that glides from one pitch to another with a quick fade. */
function tone({ type = "sine", from, to = from, start = 0, dur = 0.1, gain = 0.15, attack = 0.004 }) {
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(gain, t + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(env).connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** A burst of filtered noise (crunches, booms). */
function noise({ start = 0, dur = 0.12, gain = 0.2, freq = 1800, q = 1, type = "bandpass" }) {
  const t = ctx.currentTime + start;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (cosmeticRandom() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const env = ctx.createGain();
  env.gain.setValueAtTime(gain, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(env).connect(out);
  src.start(t);
}

/** A bird chirp — higher for later cascade rounds. */
export function chirp(round = 1) {
  if (!ready()) return;
  const base = 2000 * 2 ** (Math.min(round - 1, 6) / 6); // up an octave over 6 rounds
  tone({ type: "sine", from: base, to: base * 1.45, dur: 0.07, gain: 0.08 });
  tone({ type: "sine", from: base * 1.1, to: base * 1.7, start: 0.085, dur: 0.08, gain: 0.07 });
}

/** A crisp pop when treats clear. */
export function pop() {
  if (!ready()) return;
  tone({ type: "triangle", from: 900, to: 180, dur: 0.07, gain: 0.18 });
  noise({ dur: 0.05, gain: 0.12, freq: 3000, q: 0.8 });
}

/** A light tick when two treats swap. */
export function tick() {
  if (!ready()) return;
  tone({ type: "square", from: 1400, to: 1200, dur: 0.03, gain: 0.03 });
}

/** Line Shredder: a falling zap. */
export function zap() {
  if (!ready()) return;
  tone({ type: "sawtooth", from: 1800, to: 120, dur: 0.28, gain: 0.07 });
  noise({ dur: 0.25, gain: 0.08, freq: 4000, q: 0.5, type: "highpass" });
}

/** Seed Bomb: a soft boom. */
export function boom() {
  if (!ready()) return;
  tone({ type: "sine", from: 140, to: 40, dur: 0.4, gain: 0.35 });
  noise({ dur: 0.35, gain: 0.25, freq: 500, q: 0.7, type: "lowpass" });
}

// ---- Retreat / Flocking / Birditaire / Color Flock ----

/** A soft little footstep. */
export function step(alt = false) {
  if (!ready()) return;
  noise({ dur: 0.04, gain: 0.06, freq: alt ? 900 : 700, q: 1.2 });
}

/** A wing flap: a quick airy whoosh. */
export function flap() {
  if (!ready()) return;
  noise({ dur: 0.12, gain: 0.12, freq: 1200, q: 0.6 });
  noise({ start: 0.06, dur: 0.1, gain: 0.08, freq: 1500, q: 0.6 });
}

/** Two sharp, worried chirps (danger is close). */
export function warn() {
  if (!ready()) return;
  tone({ type: "triangle", from: 2600, to: 1800, dur: 0.08, gain: 0.09 });
  tone({ type: "triangle", from: 2600, to: 1800, start: 0.12, dur: 0.08, gain: 0.09 });
}

/** Leaves rustling (a bush being searched or shuffled). */
export function rustle() {
  if (!ready()) return;
  for (let i = 0; i < 3; i++) noise({ start: i * 0.04, dur: 0.07, gain: 0.07, freq: 2500 + i * 700, q: 0.9 });
}

/** A playing card sliding across felt. */
export function cardSlide() {
  if (!ready()) return;
  noise({ dur: 0.09, gain: 0.07, freq: 3200, q: 0.5, type: "highpass" });
}

/** A happy rising bird trill (a win). */
export function trill() {
  if (!ready()) return;
  for (let i = 0; i < 8; i++) {
    const f = 1800 + i * 160;
    tone({ type: "sine", from: f, to: f * 1.25, start: i * 0.07, dur: 0.06, gain: 0.07 });
  }
  tone({ type: "sine", from: 2400, to: 3600, start: 0.6, dur: 0.18, gain: 0.08 });
}

/** A clock tick (alt = the "tock"). */
export function tock(alt = false) {
  if (!ready()) return;
  tone({ type: "square", from: alt ? 900 : 1300, to: alt ? 800 : 1200, dur: 0.025, gain: 0.05 });
}

/** A bright two-note chime. */
export function chime() {
  if (!ready()) return;
  tone({ type: "sine", from: 1320, dur: 0.35, gain: 0.12 });
  tone({ type: "sine", from: 1760, start: 0.1, dur: 0.45, gain: 0.1 });
}

/** A falling whoosh (tiles dropping away). */
export function whoosh() {
  if (!ready()) return;
  noise({ dur: 0.55, gain: 0.16, freq: 800, q: 0.7, type: "lowpass" });
  tone({ type: "sine", from: 500, to: 90, dur: 0.5, gain: 0.08 });
}

/** A chirp from one side (pan −1 = left … 1 = right) — House Tour's hint. */
export function chirpAt(pan = 0) {
  if (!ready()) return;
  const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  const dest = out;
  if (panner) {
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    panner.connect(out);
    out = panner; // route the next tones through the panner
  }
  tone({ type: "sine", from: 2600, to: 3600, dur: 0.07, gain: 0.12 });
  tone({ type: "sine", from: 2800, to: 4000, start: 0.1, dur: 0.07, gain: 0.11 });
  tone({ type: "sine", from: 2400, to: 3400, start: 0.22, dur: 0.09, gain: 0.1 });
  out = dest;
}

/** A clear note (the light-up memory game's buttons). */
export function note(freq = 660, dur = 0.32) {
  if (!ready()) return;
  tone({ type: "triangle", from: freq, dur, gain: 0.14 });
  tone({ type: "sine", from: freq * 2, dur: dur * 0.6, gain: 0.04 });
}
