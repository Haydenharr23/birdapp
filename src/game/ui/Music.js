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
// Tracks: besides that tune ("default"), every Grand Birdano song you've won on
// Cockatoo (the BIRDSSEED pack) can be the background music: its melody on a soft
// bell, with its chords in the left hand, looping. Chosen in ⚙ Settings, or
// from the song's win screen (setting "musicTrack").
//
// scaryMusic(true) swaps the tune for something unsettling while hateful
// Heather is on screen: a low detuned drone on a tritone, a trembling,
// slowly-sweeping filter, a heartbeat, and the odd high clashing note.

import { getSettings, setSetting } from "./Settings.js";
import { chordAt, chordNotes, noteFreq, parseSong, songById } from "../../../BIRDSSEED/GrandBirdano.js";
import { ownsPack } from "../../../BIRDSSEED/Owned.js";
import { cosmeticRandom } from "./CosmeticRandom.js"; // (looks and sounds: never the seeded randomness of a race or daily puzzle)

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
  if (s % 4 === 2 && cosmeticRandom() < 0.55) {
    melodyIndex = Math.max(0, Math.min(MELODY.length - 1, melodyIndex + (cosmeticRandom() < 0.5 ? -1 : 1)));
    note(MELODY[melodyIndex], t, STEP * 4, "sine", 0.03, 0.04);
  }
}

// ---------- tracks (Grand Birdano songs won on Cockatoo) ----------

/** The songs you've won on Cockatoo (with the pack): each one a track. */
export const unlockedTracks = () => (ownsPack() ? (getSettings().birdsseed?.macaw ?? []).filter((id) => songById(id).id === id) : []);
/** The track playing: "default" or a song id. */
export const currentTrack = () => {
  const t = getSettings().musicTrack;
  return t && unlockedTracks().includes(t) ? t : "default";
};
/** Every track you can choose, with its name. */
export const trackOptions = () => [{ id: "default", name: "Falling Feathers" }, ...unlockedTracks().map((id) => ({ id, name: `${songById(id).title} by ${songById(id).by}` }))];

let playing = null; // { id, song, steps: { step → events }, length } while a song track plays

/** Change the background music (remembered); it starts over on the new track. */
export function setMusicTrack(id) {
  setSetting("musicTrack", id);
  if (!ctx || !timer) return;
  stop(true);
  start();
}

function loadTrack() {
  const id = currentTrack();
  if (id === "default") { playing = null; return; }
  if (playing?.id === id) return;
  const song = songById(id);
  const { events, length } = parseSong(song.notes);
  const steps = {};
  for (const ev of events) (steps[ev.step] ??= []).push(ev);
  playing = { id, song, steps, length };
}

/** A note by frequency (the song tracks), soft and bell-like. */
function bell(hz, start, duration, gain, type = "sine") {
  if (!hz) return;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(hz, start);
  env.gain.setValueAtTime(0.0001, start);
  env.gain.linearRampToValueAtTime(gain, start + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(env).connect(master);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

/** One step of a song track: its melody, and its chords as the left hand (as in Grand Birdano). */
function scheduleSongStep(i, t) {
  const { song, steps, length } = playing;
  const pos = i % length;
  const stepSecs = 60 / song.bpm / 2;
  for (const ev of steps[pos] ?? []) for (const n of ev.notes) {
    const hz = noteFreq(n);
    bell(hz, t, stepSecs * ev.len + 0.5, 0.07, "triangle");
    bell(hz * 2, t, stepSecs * ev.len * 0.6 + 0.2, 0.015); // (a little shimmer)
  }
  const inBar = pos % song.bar;
  if (inBar % 2) return;
  const name = chordAt(song, pos);
  if (!name) return;
  const low = chordNotes(name, 2), mid = chordNotes(name, 4);
  if (song.bar === 6) {
    if (inBar === 0) bell(noteFreq(low[0]), t, stepSecs * 5.5, 0.12);
    else for (const n of mid) bell(noteFreq(n), t, stepSecs * 1.8, 0.025, "triangle");
  } else if (inBar === 0 || inBar === 4) {
    bell(noteFreq(inBar === 0 ? low[0] : low[2]), t, stepSecs * 3.8, 0.12);
    if (inBar === 0) for (const n of mid) bell(noteFreq(n), t, stepSecs * 3.5, 0.02, "triangle");
  } else for (const n of mid) bell(noteFreq(n), t, stepSecs * 1.6, 0.025, "triangle");
}

function tick() {
  if (!ctx) return;
  // Back from the background (timers slow right down there, but the audio clock doesn't): skip the
  // notes that were missed, never play them all at once (that pile-up could choke the sound for good)
  if (nextTime < ctx.currentTime - 0.05) nextTime = ctx.currentTime + 0.05;
  // Schedule a little ahead so timing stays smooth
  while (nextTime < ctx.currentTime + 0.4) {
    if (playing) {
      scheduleSongStep(step, nextTime);
      nextTime += 60 / playing.song.bpm / 2;
    } else {
      scheduleStep(step, nextTime);
      nextTime += STEP;
    }
    step += 1;
  }
}

function start() {
  if (!ctx || timer) return;
  loadTrack();
  step = 0;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setValueAtTime(0.0001, ctx.currentTime);
  master.gain.linearRampToValueAtTime(ducked ? 0.0001 : VOLUME, ctx.currentTime + 1.5);
  nextTime = ctx.currentTime + 0.1;
  timer = setInterval(tick, 100);
  tick();
}

function stop(quick = false) {
  if (!ctx || !timer) return;
  clearInterval(timer);
  timer = null;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
  master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + (quick ? 0.05 : 0.4));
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
  const base = 880 + cosmeticRandom() * 260;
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
    let nextSting = now + 1 + cosmeticRandom();
    const timer = setInterval(() => {
      while (nextBeat < ctx.currentTime + 0.4) {
        thump(gain, nextBeat, 0.9);
        thump(gain, nextBeat + 0.22, 0.6);
        nextBeat += 1.3;
      }
      if (nextSting < ctx.currentTime + 0.4) {
        sting(gain, nextSting);
        nextSting += 1.6 + cosmeticRandom() * 2.2;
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

// ---------- Action mode (A Tear Through Timelines: "BIRDS, FLOCKSEMBLE!") ----------
// A dramatic action-movie cue: a driving low string ostinato in D minor at 140 BPM,
// brassy sawtooth stabs on Dm – B♭ – C – A, and big war drums on the downbeats.

let action = null; // { gain, timer }
const ACTION_STEP = 60 / 140 / 2; // eighth notes
const ACTION_CHORDS = [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]]; // Dm, B♭, C, A (MIDI)
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

function actionNote(out, t, freq, len, level, type = "sawtooth", cutoff = 1800) {
  const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), env = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  f.type = "lowpass"; f.frequency.value = cutoff;
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(level, t + 0.01);
  env.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(f).connect(env).connect(out);
  o.start(t); o.stop(t + len + 0.05);
}

function warDrum(out, t, strength) {
  const o = ctx.createOscillator(), env = ctx.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(110, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.25);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(strength, t + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
  o.connect(env).connect(out);
  o.start(t); o.stop(t + 0.5);
  // the skin's slap: a burst of noise
  const len = 0.12, buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (cosmeticRandom() * 2 - 1) * (1 - i / d.length) ** 2;
  const n = ctx.createBufferSource(), ng = ctx.createGain(), nf = ctx.createBiquadFilter();
  n.buffer = buf; nf.type = "lowpass"; nf.frequency.value = 1400; ng.gain.value = strength * 0.5;
  n.connect(nf).connect(ng).connect(out);
  n.start(t);
}

/** The action-movie music on (the normal tune fades out underneath) or off. */
export function actionMusic(on) {
  if (!ctx) return;
  if (on) {
    if (action) return;
    duckMusic(true);
    if (!getSettings().music) return; // Music off in Settings → just silence
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.55, now + 0.6);
    gain.connect(ctx.destination);
    let step = 0, next = now + 0.1;
    const timer = setInterval(() => {
      while (next < ctx.currentTime + 0.3) {
        const bar = Math.floor(step / 8) % ACTION_CHORDS.length, beat = step % 8, chord = ACTION_CHORDS[bar];
        // the ostinato: root, root, fifth, root… in low octaves, never stopping
        const pattern = [0, 0, 2, 0, 0, 1, 2, 0];
        actionNote(gain, next, midi(chord[pattern[beat]] - 12), ACTION_STEP * 0.9, 0.12, "sawtooth", 900);
        actionNote(gain, next, midi(chord[0] - 24), ACTION_STEP * 0.9, 0.1, "triangle", 400);
        // the brass: a stab on the downbeat and the "and" of 3, the whole chord
        if (beat === 0 || beat === 5) for (const n of chord) actionNote(gain, next, midi(n + 12), beat === 0 ? 0.55 : 0.3, 0.05, "sawtooth", 2600);
        // war drums: 1, 3, and a roll at the end of every other bar
        if (beat === 0 || beat === 4) warDrum(gain, next, beat === 0 ? 0.9 : 0.6);
        if (bar % 2 === 1 && beat >= 6) { warDrum(gain, next, 0.45); warDrum(gain, next + ACTION_STEP / 2, 0.5); }
        next += ACTION_STEP; step += 1;
      }
    }, 60);
    action = { gain, timer };
  } else {
    if (action) {
      const { gain, timer } = action;
      action = null;
      clearInterval(timer);
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0.0001, now + 0.8);
      setTimeout(() => gain.disconnect(), 1000);
    }
    duckMusic(false);
  }
}
