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
//
// scaryMusic(true) swaps the tune for something unsettling while hateful
// Heather is on screen: a low detuned drone on a tritone, a trembling,
// slowly-sweeping filter, a heartbeat, and the odd high clashing note.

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
  // Back from the background (timers slow right down there, but the audio clock doesn't): skip the
  // notes that were missed, never play them all at once (that pile-up could choke the sound for good)
  if (nextTime < ctx.currentTime - 0.05) nextTime = ctx.currentTime + 0.05;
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

// ---------- Scary mode (while hateful Heather is on screen) ----------

let scary = null; // { gain, oscs, timer }

/** A short, low thump (one half of a heartbeat). */
function thump(out, t, strength) {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(70, t);
  osc.frequency.exponentialRampToValueAtTime(38, t + 0.18);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(strength, t + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
  osc.connect(env).connect(out);
  osc.start(t);
  osc.stop(t + 0.3);
}

/** Two high notes a half-step apart, swelling in and out — an eerie clash. */
function sting(out, t) {
  const base = 880 + Math.random() * 260;
  for (const f of [base, base * 1.06]) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.linearRampToValueAtTime(f * 0.97, t + 1.4); // slight sag in pitch
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.03, t + 0.5);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    osc.connect(env).connect(out);
    osc.start(t);
    osc.stop(t + 1.6);
  }
}

// Several things can want the scary music at once (the jumpscare, the easter
// egg, the title screen's angry flash). It stays on while ANY of them still
// wants it, so one ending can't cut it off under another.
const scaryWanted = new Set();
let scaryOn = false;

/**
 * Ask for the scary music (on) or let it go (off). `source` names who's asking:
 * "jumpscare", "egg", "flash"…
 */
export function scaryMusic(on, source = "jumpscare") {
  if (on) scaryWanted.add(source);
  else scaryWanted.delete(source);
  const want = scaryWanted.size > 0;
  if (want === scaryOn) return;
  scaryOn = want;
  setScary(want);
}

/** Actually switch between the normal tune and the scary sound. */
function setScary(on) {
  if (!ctx) return;
  if (on) {
    if (scary) return;
    duckMusic(true); // the normal tune fades out underneath
    if (!getSettings().music) return; // Music off in Settings → just silence
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.5, now + 0.35);

    // Drone → trembling volume → slowly sweeping low-pass → out
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 700;
    filter.Q.value = 6;
    const tremolo = ctx.createGain();
    tremolo.gain.value = 0.7;
    tremolo.connect(filter).connect(gain).connect(ctx.destination);

    const oscs = [];
    const drone = (type, freq, detune, level) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = freq;
      o.detune.value = detune;
      g.gain.value = level;
      o.connect(g).connect(tremolo);
      o.start(now);
      oscs.push(o);
    };
    drone("sawtooth", 55, -12, 0.22); // A1
    drone("sawtooth", 77.78, 9, 0.18); // E♭2 — a tritone above: the "devil's interval"
    drone("sine", 27.5, 0, 0.35); // deep sub
    drone("sawtooth", 110.5, 0, 0.06); // a slightly-off octave, for beating

    // Tremolo (volume wobble) and filter sweep, driven by slow oscillators
    const lfo = (freq, depth, target) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = freq;
      g.gain.value = depth;
      o.connect(g).connect(target);
      o.start(now);
      oscs.push(o);
    };
    lfo(5.5, 0.3, tremolo.gain);
    lfo(0.18, 450, filter.frequency);

    // Heartbeat + the occasional eerie sting
    let nextBeat = now + 0.2;
    let nextSting = now + 1 + Math.random();
    const timer = setInterval(() => {
      while (nextBeat < ctx.currentTime + 0.4) {
        thump(gain, nextBeat, 0.9);
        thump(gain, nextBeat + 0.22, 0.6);
        nextBeat += 1.3;
      }
      if (nextSting < ctx.currentTime + 0.4) {
        sting(gain, nextSting);
        nextSting += 1.6 + Math.random() * 2.2;
      }
    }, 100);

    scary = { gain, oscs, timer };
  } else {
    if (scary) {
      const { gain, oscs, timer } = scary;
      scary = null;
      clearInterval(timer);
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0.0001, now + 0.5);
      for (const o of oscs) o.stop(now + 0.6);
    }
    duckMusic(false); // the normal tune comes back
  }
}

/** What the music is doing right now (for checks/debugging). */
export function musicState() {
  return { context: ctx?.state ?? "none", tunePlaying: !!timer, ducked, scary: !!scary };
}
