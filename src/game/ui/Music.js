// Background music — an original, gentle tune generated live in code (no
// audio file, so there are no licensing questions; it's yours).
//
// Soft triangle-wave chords, a quiet sine bass on the beat, and a sparse
// bell-like melody that wanders over a C – Am – F – G loop at 80 BPM. The
// melody is a little different every time round. Everything goes through a
// soft low-pass filter at low volume.
//
// Uses the game's own Web Audio context, so it starts as soon as the browser
// allows sound (after the first tap) and respects the Music setting.

import { getSettings, setSetting } from "./Settings.js";

const BPM = 80;
const STEP = 60 / BPM / 2; // one eighth note, seconds
const STEPS_PER_CHORD = 16; // two bars
const VOLUME = 0.32;

// MIDI note numbers: C major, A minor, F major, G major
const CHORDS = [
  [60, 64, 67],
  [57, 60, 64],
  [53, 57, 60],
  [55, 59, 62],
];
// Melody notes (C major pentatonic, above the chords)
const MELODY = [72, 74, 76, 79, 81, 84];
// Which eighth notes of the two bars get an arpeggio note (0 = rest)
const ARPEGGIO = [1, 0, 2, 0, 3, 0, 2, 0, 1, 0, 2, 3, 0, 2, 0, 0];

let ctx = null;
let master = null;
let timer = null;
let nextTime = 0;
let step = 0;
let melodyIndex = 2;
let ducked = false;

const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** One note with a soft attack and a gentle fade. */
function note(midi, start, duration, type, gain, attack = 0.02) {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq(midi), start);
  env.gain.setValueAtTime(0.0001, start);
  env.gain.linearRampToValueAtTime(gain, start + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(env).connect(master);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

function scheduleStep(i, t) {
  const chord = CHORDS[Math.floor(i / STEPS_PER_CHORD) % CHORDS.length];
  const s = i % STEPS_PER_CHORD;

  // Pad: the chord, an octave down, held for two bars
  if (s === 0) {
    for (const n of chord) note(n - 12, t, STEP * STEPS_PER_CHORD * 1.05, "triangle", 0.045, 0.8);
  }
  // Bass: the root on every beat-and-a-half
  if (s % 4 === 0) note(chord[0] - 24, t, STEP * 3.5, "sine", 0.11, 0.03);
  // Arpeggio: chord tones, bell-like
  if (ARPEGGIO[s]) note(chord[ARPEGGIO[s] - 1] + 12, t, STEP * 3, "sine", 0.035);
  // Melody: an occasional note that wanders up or down the scale
  if (s % 4 === 2 && Math.random() < 0.55) {
    melodyIndex = Math.max(0, Math.min(MELODY.length - 1, melodyIndex + (Math.random() < 0.5 ? -1 : 1)));
    note(MELODY[melodyIndex], t, STEP * 4, "sine", 0.03, 0.04);
  }
}

function tick() {
  if (!ctx) return;
  // Schedule a little ahead so timing stays smooth
  while (nextTime < ctx.currentTime + 0.4) {
    scheduleStep(step, nextTime);
    nextTime += STEP;
    step += 1;
  }
}

function start() {
  if (!ctx || timer) return;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setValueAtTime(0.0001, ctx.currentTime);
  master.gain.linearRampToValueAtTime(ducked ? 0.0001 : VOLUME, ctx.currentTime + 1.5);
  nextTime = ctx.currentTime + 0.1;
  timer = setInterval(tick, 100);
  tick();
}

function stop() {
  if (!ctx || !timer) return;
  clearInterval(timer);
  timer = null;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
  master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
}

/** Set up the music on the game's Web Audio context (call once, from BootScene). */
export function initMusic(soundManager) {
  if (ctx || !soundManager?.context) return; // no Web Audio → no music
  ctx = soundManager.context;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 2400;
  master = ctx.createGain();
  master.gain.value = 0.0001;
  master.connect(filter).connect(ctx.destination);
  if (getSettings().music) start();
}

export function isMusicOn() {
  return getSettings().music;
}

/** Turn the music on/off (remembered). */
export function setMusicOn(on) {
  setSetting("music", on);
  if (on) start();
  else stop();
}

/** Fade the music out (e.g. during the jumpscare) and back in. */
export function duckMusic(on) {
  ducked = on;
  if (!ctx || !timer) return;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
  master.gain.linearRampToValueAtTime(on ? 0.0001 : VOLUME, ctx.currentTime + (on ? 0.3 : 1.2));
}
