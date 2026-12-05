// Little synthesized sound effects (Web Audio — no files): chirps, pops, a
// zap and a boom, used by Seed Rush. They respect the Sound effects setting
// (Settings, or the in-game mute toggle).

import { getSettings } from "./Settings.js";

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
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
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
