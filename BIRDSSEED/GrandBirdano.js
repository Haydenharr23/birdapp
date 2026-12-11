// Grand Birdano: a piano-tiles rhythm game (the BIRDSSEED pack). Pure logic:
// the songs, the four modes, building a song's tiles, judging taps, scoring.
// The screen is BIRDSSEED/GrandBirdanoScene.js.
//
// A song is written as steps (eighth notes). Every note is one black tile;
// tapping it plays that note, so tapping the tiles in time plays the song.
//   "E5"     one step: a tap tile
//   "E5:3"   three steps: a long tile (press and hold) from Parakeet up
//   "C5+E5"  two notes at once: two tiles side by side (Cockatiel and Cockatoo)
//   "-"      a rest step (no tile)
//   "|"      a bar line (just for reading)
// Each song is played LAPS times, faster every lap; a ★ for each lap
// finished, and finishing the last one wins.

export const LAPS = 3;
export const LANES = 4;

/**
 * The four modes. speed: how much faster than the song's own tempo the tiles
 * fall; lapBoost: how much faster each lap gets; lives: misses allowed;
 * holds / doubles: long tiles and two-at-once tiles; prize: what a win gives
 * (eggChance: the chance of eggs BIRDSSEED Eggs; magicChance: the chance of a
 * Magic Egg, i.e. a random pet bird's egg. 0 on every mode now: Grand Birdano gives BIRDSSEED Eggs only).
 */
export const MODES = [
  { id: "parakeet", name: "Canary", color: 0x8cc66d, speed: 0.7, lapBoost: 0.1, lives: 3, holds: false, doubles: false, prize: { eggs: 1, eggChance: 0.5, magicChance: 0 } },
  { id: "conure", name: "Parakeet", color: 0xf2a93b, speed: 0.85, lapBoost: 0.12, lives: 3, holds: true, doubles: false, prize: { eggs: 1, eggChance: 1, magicChance: 0 } },
  { id: "cockatiel", name: "Cockatiel", color: 0xf2d16b, speed: 1.0, lapBoost: 0.13, lives: 2, holds: true, doubles: true, prize: { eggs: 1, eggChance: 1, magicChance: 0 } },
  { id: "macaw", name: "Cockatoo", color: 0xe0735a, speed: 1.15, lapBoost: 0.15, lives: 1, holds: true, doubles: true, extraDoubles: true, prize: { eggs: 1, eggChance: 1, magicChance: 0 } },
];
export const modeById = (id) => MODES.find((m) => m.id === id) ?? MODES[1];

/** A win's prize on a mode, rolled: { eggs (BIRDSSEED Eggs), magic (a Magic Egg?) }. */
export function rollPrize(mode, random = Math.random) {
  const p = mode.prize ?? { eggs: 0, eggChance: 0, magicChance: 0 };
  return { eggs: random() < p.eggChance ? p.eggs : 0, magic: random() < p.magicChance };
}

/** What a mode's win gives, in words ("1 BIRDSSEED Egg + 50% chance of a Magic Egg"). */
export function prizeText(mode, { short = false } = {}) {
  const p = mode.prize;
  const pct = (x) => `${Math.round(x * 100)}%`;
  const egg = short ? "🥚" : "BIRDSSEED Egg";
  const magic = short ? "🔮" : "Magic Egg";
  const eggs = p.eggChance >= 1 ? `${p.eggs} ${egg}` : `${pct(p.eggChance)} ${short ? egg : `chance of a ${egg}`}`;
  if (!p.magicChance) return eggs;
  return `${eggs} + ${p.magicChance >= 1 ? (short ? magic : `a ${magic}`) : `${pct(p.magicChance)} ${short ? magic : `chance of a ${magic}`}`}`;
}
/** Birdly's green song: Cockatoo, sped up, but 3 lives and 2 laps so it can be won. */
export const BIRDLY_MODE = { ...MODES[3], id: "birdly", name: "Birdly", color: 0x3cdc5a, speed: 1.3, lapBoost: 0.1, lives: 3, laps: 2, extraDoubles: false };
/** How often a run has Birdly's green tile in it. */
export const GREEN_TILE_CHANCE = 1 / 8;

// The songs (all written for this game). Each is in one key, with a chord for
// every bar (chords: "Am", "F", "Bb"…, or "F-G" for two chords split across the
// bar); the left hand plays those chords on the beat by itself
// (GrandBirdanoScene.js), and the melody is built from phrases that repeat and
// answer each other: bars 1–2 a tune, 3–4 its answer (ending away from home),
// 5–6 the tune again, 7–8 the answer that lands home on the key's note.
// Every song is by BIRDSSEED. (The ids are the songs' old names, kept so saved
// scores and unlocked music tracks still find them.)
export const SONGS = [
  {
    id: "morning-chirp", title: "Birdly", by: "BIRDSSEED", color: 0x3cdc5a, key: "C major", bpm: 84, bar: 8, level: 1,
    notes: `E5 - E5 F5 G5:2 E5 C5 | D5:2 D5 E5 F5 E5 D5:2 | C5 E5 A5:2 G5 E5 C5 E5 | D5:2 E5 F5 D5:4 |
            E5 - E5 F5 G5:2 E5 C5 | D5:2 D5 E5 F5 E5 D5:2 | A5 G5 F5 A5 G5 F5 E5 D5 | C5+E5:4 - - - -`,
    chords: "C G Am G C G F-G C",
  },
  {
    id: "seed-waltz", title: "TweeterNet Seed", by: "BIRDSSEED", color: 0x4aa8ff, key: "G major", bpm: 96, bar: 6, level: 1,
    notes: `B5:2 D6 B5 A5 G5 | A5:4 F#5 A5 | G5:2 B5 G5 F#5 E5 | E5:4 - - |
            B5:2 D6 B5 A5 G5 | C6:2 E6 C6 B5 A5 | A5:2 C6 A5 F#5 A5 | G5+B5:4 - -`,
    chords: "G D Em C G C D G",
  },
  {
    id: "feather-fall", title: "Birdriella", by: "BIRDSSEED", color: 0xff7ac8, key: "A minor", bpm: 100, bar: 8, level: 2,
    notes: `A5:2 C6 B5 A5:2 E5:2 | F5:2 A5 G5 F5:2 C5:2 | E5:2 G5 F5 E5 D5 C5 E5 | D5:4 G5:2 B5:2 |
            A5:2 C6 B5 A5:2 E6:2 | F6:2 E6 D6 C6:2 A5:2 | B5 C6 B5 A5 G#5:2 B5:2 | A5+C6:4 E5 C5 A4:2`,
    chords: "Am F C G Am F E Am",
  },
  {
    id: "hiatus-lullaby", title: "Feathers Up", by: "BIRDSSEED", color: 0xf2a93b, key: "D minor", bpm: 76, bar: 8, level: 2,
    notes: `F5:3 E5 D5:2 A5:2 | Bb5:3 A5 G5:2 F5:2 | A5:3 G5 F5:2 C6:2 | C#6:2 E6:2 A5:4 |
            F5:3 E5 D5:2 A5:2 | Bb5:3 A5 G5:2 D6:2 | C#6 D6 E6 C#6 A5:4 | D5+F5:6 - -`,
    chords: "Dm Bb F A Dm Gm A Dm",
  },
  {
    id: "perch-party", title: "B.I.A", by: "BIRDSSEED", color: 0x8a5cff, key: "F major", bpm: 112, bar: 8, level: 3,
    notes: `F5 - A5 - C6:2 A5 C6 | E5 - G5 - C6:2 G5 E5 | F5 - A5 - D6:2 C6 A5 | Bb5:2 A5 G5 F5:2 - - |
            F5 - A5 - C6:2 A5 C6 | E5 - G5 - C6:2 D6 E6 | D6 C6 Bb5 D6 C6 Bb5 A5 G5 | F5+A5:2 - C6 F6:4`,
    chords: "F C Dm Bb F C Bb-C F",
  },
  {
    id: "birdy-froot", title: "Birdy Froot", by: "BIRDSSEED", color: 0xff5a7a, key: "E minor", bpm: 120, bar: 8, level: 3,
    notes: `E5 G5 B5 G5 E5 G5 B5:2 | C6 B5 A5 G5 E5:2 G5:2 | D5 G5 B5 D6 B5 G5 D5:2 | F#5:2 A5 F#5 D5:4 |
            E5 G5 B5 G5 E5 G5 B5:2 | C6 B5 A5 G5 E6:2 C6:2 | A5 C6 B5 A5 F#5 A5 D#5 F#5 | E5+G5:4 B5 G5 E5:2`,
    chords: "Em C G D Em C Am-B Em",
  },
  {
    id: "macaw-mambo", title: "Mean Birds", by: "BIRDSSEED", color: 0xe0442f, key: "C minor", bpm: 132, bar: 8, level: 4,
    notes: `C5 - Eb5 G5 - C6 - G5 | F5 - Ab5 C6 - F6 - C6 | B5 - D6 G5 - B5 D6 G5 | C6:2 G5 Eb5 C5:4 |
            Ab5 - C6 Eb6 - C6 Ab5 C6 | F5 Ab5 C6 F6 Eb6 C6 Ab5 F5 | G5 B5 D6 F6 D6 B5 G5 B5 | C6+Eb6:2 - G5 C5:4`,
    chords: "Cm Fm G Cm Ab Fm G Cm",
  },
];
export const songById = (id) => SONGS.find((s) => s.id === id) ?? SONGS[0];

// ---------- notes ----------

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "A4" → 440, "C#5", "Bb3"… → its frequency in Hz (null if it isn't a note). */
export function noteFreq(name) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(String(name).trim());
  if (!m) return null;
  const semis = SEMI[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * 2 ** ((semis - 69) / 12);
}

/** A chord's notes ("Am", "Bb", "F#m"…) as names in an octave: [root, third, fifth]. */
export function chordNotes(name, octave = 4) {
  const m = /^([A-G][#b]?)(m?)$/.exec(String(name).trim());
  if (!m) return [];
  const NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
  const root = (SEMI[m[1][0]] + (m[1][1] === "#" ? 1 : m[1][1] === "b" ? -1 : 0) + 12) % 12;
  return [0, m[2] ? 3 : 4, 7].map((k) => { const n = root + k; return `${NAMES[n % 12]}${octave + Math.floor(n / 12)}`; });
}

/** The chord under a step of the song (a bar's "F-G": F for its first half, G for the second). */
export function chordAt(song, step) {
  const bars = String(song.chords ?? "").split(/\s+/).filter(Boolean);
  if (!bars.length) return null;
  const inLap = ((step % (bars.length * song.bar)) + bars.length * song.bar) % (bars.length * song.bar);
  const parts = bars[Math.floor(inLap / song.bar)].split("-");
  return parts[Math.min(parts.length - 1, Math.floor(((inLap % song.bar) / song.bar) * parts.length))];
}

/** A song's notes as [{ step, len, notes: ["C5", "E5"] }] (rests skipped). */
export function parseSong(text) {
  const out = [];
  let step = 0;
  for (const tok of String(text).split(/\s+/)) {
    if (!tok || tok === "|") continue;
    if (tok === "-") { step += 1; continue; }
    const [names, lenText] = tok.split(":");
    const len = Math.max(1, Number(lenText) || 1);
    out.push({ step, len, notes: names.split("+") });
    step += len;
  }
  return { events: out, length: step };
}

/** A little seeded random (the same song always lays out the same way). */
export function seeded(seed) {
  let a = 0;
  for (const ch of String(seed)) a = (Math.imul(a ^ ch.charCodeAt(0), 2654435761) >>> 0);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Every tile of a whole run: the song LAPS times (mode.laps for Birdly).
 * A tile: { id, row (step it reaches the line at), len (steps), lanes, notes, hold, lap, bass }.
 * Canary turns long notes into taps; only Cockatiel and Cockatoo keep
 * two-at-once tiles (others play the top note); Cockatoo adds more of them from lap 2.
 */
export function buildChart(song, mode, { laps = mode.laps ?? LAPS } = {}) {
  const { events, length } = parseSong(song.notes);
  const random = seeded(`${song.id}:${mode.id}`);
  const tiles = [];
  let last = -1;
  for (let lap = 0; lap < laps; lap++) {
    for (const ev of events) {
      let notes = [...ev.notes];
      const barStart = ev.step % song.bar === 0;
      if (!mode.doubles) notes = [notes.at(-1)];
      else if (mode.extraDoubles && lap > 0 && barStart && notes.length === 1) {
        // Cockatoo, laps 2 and 3: every bar starts with two tiles (the note and the one an octave below)
        const m = /^(.*?)(\d)$/.exec(notes[0]);
        if (m && Number(m[2]) > 3) notes = [`${m[1]}${Number(m[2]) - 1}`, notes[0]];
      }
      const len = mode.holds ? ev.len : 1;
      // lanes: never the same lane twice in a row (and two different lanes for a pair)
      const lanes = [];
      while (lanes.length < notes.length) {
        const l = Math.floor(random() * LANES) % LANES;
        if (l === last && notes.length === 1) continue;
        if (!lanes.includes(l)) lanes.push(l);
      }
      last = lanes.at(-1);
      tiles.push({
        id: tiles.length, row: lap * length + ev.step, len, lanes, notes, hold: len > 1, lap,
      });
    }
  }
  return { tiles, lapLength: length, laps, totalRows: laps * length };
}

/**
 * Where Birdly's green tile goes (or null): in lap 2, beside a single tile, in
 * a lane that's off the song's path: no tile in that lane from two rows before
 * to two rows after (long tiles included). So it's never a tile you'd press
 * by playing the song; only a deliberate "wrong" tap finds it.
 */
export const GREEN_CLEAR_ROWS = 2;
export function placeGreenTile(chart, random = Math.random) {
  const busy = (lane, row) => chart.tiles.some((t) => t.lanes.includes(lane)
    && t.row - GREEN_CLEAR_ROWS < row + 1 && t.row + t.len + GREEN_CLEAR_ROWS > row);
  const spots = [];
  for (const t of chart.tiles) {
    if (t.lap !== Math.min(1, chart.laps - 1) || t.lanes.length !== 1 || t.hold) continue;
    for (let lane = 0; lane < LANES; lane++) if (!busy(lane, t.row)) spots.push({ row: t.row, lane });
  }
  if (!spots.length) return null;
  return spots[Math.floor(random() * spots.length) % spots.length];
}

/** How fast the tiles fall, in steps a second, on a lap (0-based). */
export const stepsPerSecond = (song, mode, lap = 0) => (song.bpm * 2 / 60) * mode.speed * (1 + mode.lapBoost * lap);

// ---------- judging and scoring ----------

/**
 * How well a tap was timed. off = how far (in steps) the tile's bottom is past
 * the line when it's tapped (negative: still above it). Early taps are fine,
 * just worth less.
 */
export function judge(off) {
  const d = Math.abs(off);
  if (d <= 0.3) return "perfect";
  if (d <= 0.7) return "great";
  return "good";
}
export const JUDGE_POINTS = { perfect: 3, great: 2, good: 1 };
/** The combo multiplier: +10% every 10 in a row, up to 3×. */
export const comboMultiplier = (combo) => Math.min(3, 1 + Math.floor(combo / 10) * 0.1);
/** Points for one tap. */
export const tapScore = (grade, combo) => Math.round(JUDGE_POINTS[grade] * comboMultiplier(combo));
/** Bonus for holding a long tile: per step held. */
export const HOLD_POINTS_PER_STEP = 2;

/** ★ earned: one per lap finished (all of them = a win). */
export const starsFor = (lapsDone, laps = LAPS) => Math.max(0, Math.min(laps, lapsDone));

/** The ★ a Grand Birdano win pays (ui/Points.js earnPoints): its tier is the mode (1–4). */
export const modeTier = (mode) => Math.max(1, MODES.findIndex((m) => m.id === mode.id) + 1 || 4);
