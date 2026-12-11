// Cage Round Up — a tap-to-flap run home to the cage. Pure logic, no Phaser.
//
// Tap to flap (a fixed upward kick); gravity pulls Heather down, capped at a
// maximum fall speed. Perches scroll in from the right — an upright wooden
// stick with a crossbar at the end, like a perch in a bird cage — with a gap
// to fly through. (In the code they're still called "branches".) After the level's last branch, the open cage scrolls in — fly into
// it to win.
//
// Four bird levels, like Nest Building (Canary → Cockatoo), each harder than
// the last. Hitting a branch, the ground or the ceiling — or missing the cage —
// costs a heart: Heather pops back up and can't be hurt for a moment. Crashing
// with no hearts left ends the run. Cockatoo starts with none, and adds
// distractions: gusts of wind and branches whose gaps bob up and down.
//
// All the numbers that control the feel are in TUNING / LEVELS. Units: px and seconds.

export const TUNING = {
  worldWidth: 390,
  ceilingY: 0,
  groundY: 718, // top of the ground (the grass line in the background picture)

  // Heather
  birdX: 120, // she stays at this x; the world scrolls past
  birdStartY: 360,
  birdRadius: 23, // collision circle (her picture is 84px)
  gravity: 1500, // px/s² downward
  flapVelocity: -440, // px/s, set on every tap (negative = up)
  maxFallSpeed: 700, // px/s
  invulnerableTime: 1.3, // seconds she can't be hurt after losing a heart

  // Perches (an upright stick + a crossbar at the gap end)
  branchWidth: 80, // crossbar width = the perch's full width
  dowelWidth: 28, // the upright stick
  perchHeight: 16, // the crossbar
  spacing: 280, // distance between perches
  firstBranchAt: 340, // distance flown before the first perch appears
  gapMargin: 70, // a gap never comes closer than this to the ceiling or ground

  // The cage at the end
  cageWidth: 130, // target area (the cage picture is 170px)
  cageHeight: 160,
  cageY: 370, // centre of the cage

  // Cockatoo distractions
  gustAccel: 950, // px/s² push while a gust blows
  gustDuration: 0.9,
  gustEveryMin: 3.5, // seconds between gusts: min…
  gustEveryRange: 3, // …plus up to this much more
  bobAmplitude: 38, // how far a bobbing gap slides up/down
  bobSpeed: 1.6, // radians per second
};

// Bird levels — same names as Nest Building. `lives` = hearts you start with.
export const LEVELS = [
  { id: "parakeet", bird: "Canary", level: "Easy", lives: 3, speed: 145, gap: 265, branches: 10, distractions: false, color: 0x8cc66d },
  { id: "conure", bird: "Parakeet", level: "Normal", lives: 2, speed: 165, gap: 242, branches: 14, distractions: false, color: 0xf2a93b },
  { id: "cockatiel", bird: "Cockatiel", level: "Hard", lives: 1, speed: 185, gap: 222, branches: 18, distractions: false, color: 0xf2d16b },
  { id: "macaw", bird: "Cockatoo", level: "Hardcore", lives: 0, speed: 205, gap: 206, branches: 22, distractions: true, color: 0xe0735a },
];

// Birdrielle's secret run ("ginger" in the codes box): harder than Cockatoo —
// faster, tighter gaps, gusts and bobbing gaps — but 3 hearts and only 10 perches.
// Not in the level picker.
export const BIRDRIELLE_LEVEL = { id: "birdrielle", bird: "Birdrielle", level: "Secret", lives: 3, speed: 220, gap: 198, branches: 10, distractions: true, color: 0xd9741a };

export function getLevel(id) {
  if (id === BIRDRIELLE_LEVEL.id) return BIRDRIELLE_LEVEL;
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}

/** Total distance from the start until the cage reaches Heather. */
export function courseLength(run, t = TUNING) {
  const cageSpawnsAt = t.firstBranchAt + run.settings.branches * t.spacing;
  return cageSpawnsAt + (t.worldWidth + t.cageWidth / 2) - t.birdX;
}

export function createRun(levelId = "parakeet", random = Math.random, t = TUNING) {
  const settings = getLevel(levelId);
  return {
    level: settings.id,
    settings,
    hearts: settings.lives,
    bird: { y: t.birdStartY, vy: 0 },
    invulnerable: 0, // seconds left
    time: 0,
    distance: 0,
    branches: [], // { id, x, centre, gapTop, gapBottom, phase, passed }
    spawned: 0,
    passed: 0,
    nextSpawnAt: t.firstBranchAt,
    cage: null, // { x, y, w, h } once it appears
    gust: { left: 0, dir: 0, next: t.gustEveryMin + random() * t.gustEveryRange },
    status: "ready", // "ready" (waiting for the first tap) | "playing" | "crashed" | "won"
    random,
  };
}

/** A tap: starts the run if waiting, and kicks Heather upward. */
export function flap(run, t = TUNING) {
  if (run.status === "ready") run.status = "playing";
  if (run.status !== "playing") return false;
  run.bird.vy = t.flapVelocity;
  return true;
}

/** Keep a gap's centre far enough from the ceiling and ground. */
function clampCentre(run, centre, t) {
  const half = run.settings.gap / 2;
  return Math.max(t.ceilingY + t.gapMargin + half, Math.min(t.groundY - t.gapMargin - half, centre));
}

/** A branch pair at x with a random gap that stays clear of the ceiling and ground. */
export function makeBranch(run, x, t = TUNING) {
  const gap = run.settings.gap;
  const lowest = t.ceilingY + t.gapMargin + gap / 2;
  const highest = t.groundY - t.gapMargin - gap / 2;
  const centre = lowest + run.random() * (highest - lowest);
  return {
    id: run.spawned, x, centre,
    gapTop: centre - gap / 2, gapBottom: centre + gap / 2,
    phase: run.random() * Math.PI * 2, passed: false,
  };
}

/**
 * The solid parts of a perch pair: the upright sticks and the crossbars at
 * the gap (the gap is the space between the two crossbars).
 */
export function branchRects(b, t = TUNING) {
  const dx = b.x + (t.branchWidth - t.dowelWidth) / 2;
  return [
    { x: dx, y: t.ceilingY, w: t.dowelWidth, h: b.gapTop - t.ceilingY }, // top stick
    { x: b.x, y: b.gapTop - t.perchHeight, w: t.branchWidth, h: t.perchHeight }, // top crossbar
    { x: dx, y: b.gapBottom, w: t.dowelWidth, h: t.groundY - b.gapBottom }, // bottom stick
    { x: b.x, y: b.gapBottom, w: t.branchWidth, h: t.perchHeight }, // bottom crossbar
  ];
}

/** Does a circle overlap a rectangle? */
export function circleHitsRect(cx, cy, r, rx, ry, rw, rh) {
  const nx = Math.max(rx, Math.min(cx, rx + rw));
  const ny = Math.max(ry, Math.min(cy, ry + rh));
  return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
}

/**
 * Something hurt Heather. With a heart to spare: lose it, pop back up, and be
 * safe for a moment. With none left: the run is over.
 */
function hurt(run, t) {
  if (run.hearts > 0) {
    run.hearts -= 1;
    run.invulnerable = t.invulnerableTime;
    run.bird.y = Math.max(t.ceilingY + t.birdRadius + 2, Math.min(t.groundY - t.birdRadius - 2, run.bird.y));
    run.bird.vy = t.flapVelocity * 0.8;
    return "hit";
  }
  run.status = "crashed";
  return "crashed";
}

/**
 * Advance the run by dt seconds. Returns an event, or null:
 *   "passed"  — cleared a branch
 *   "gust"    — a gust of wind started (Cockatoo)
 *   "hit"     — lost a heart, still flying
 *   "crashed" — out of hearts, run over
 *   "won"     — flew into the cage
 */
export function stepRun(run, dt, t = TUNING) {
  if (run.status !== "playing") return null;
  let event = null;
  run.time += dt;
  run.invulnerable = Math.max(0, run.invulnerable - dt);
  const bird = run.bird;

  // Cockatoo: gusts of wind shove her up or down
  if (run.settings.distractions) {
    const g = run.gust;
    if (g.left > 0) {
      bird.vy += g.dir * t.gustAccel * dt;
      g.left -= dt;
    } else if (run.time >= g.next) {
      g.dir = run.random() < 0.5 ? -1 : 1;
      g.left = t.gustDuration;
      g.next = run.time + t.gustDuration + t.gustEveryMin + run.random() * t.gustEveryRange;
      event = "gust";
    }
  }

  // Gravity, capped fall speed
  bird.vy = Math.min(bird.vy + t.gravity * dt, t.maxFallSpeed);
  bird.y += bird.vy * dt;

  // Scroll the world
  const dx = run.settings.speed * dt;
  run.distance += dx;
  for (const b of run.branches) b.x -= dx;
  if (run.cage) run.cage.x -= dx;

  // Cockatoo: gaps bob up and down
  if (run.settings.distractions) {
    for (const b of run.branches) {
      const c = clampCentre(run, b.centre + Math.sin(run.time * t.bobSpeed + b.phase) * t.bobAmplitude, t);
      b.gapTop = c - run.settings.gap / 2;
      b.gapBottom = c + run.settings.gap / 2;
    }
  }

  // New branches, then the cage after the last one
  while (run.spawned < run.settings.branches && run.distance >= run.nextSpawnAt) {
    run.branches.push(makeBranch(run, t.worldWidth + (run.distance - run.nextSpawnAt), t));
    run.spawned += 1;
    run.nextSpawnAt += t.spacing;
  }
  if (!run.cage && run.spawned === run.settings.branches && run.distance >= run.nextSpawnAt) {
    run.cage = { x: t.worldWidth + t.cageWidth / 2, y: t.cageY, w: t.cageWidth, h: t.cageHeight };
  }
  run.branches = run.branches.filter((b) => b.x > -t.branchWidth);

  // Cleared branches
  for (const b of run.branches) {
    if (!b.passed && b.x + t.branchWidth < t.birdX - t.birdRadius) {
      b.passed = true;
      run.passed += 1;
      if (!event) event = "passed";
    }
  }

  const r = t.birdRadius;
  const safe = run.invulnerable > 0;

  // Ceiling / ground
  const outOfBounds = bird.y - r < t.ceilingY || bird.y + r > t.groundY;
  if (outOfBounds) {
    if (safe) {
      // Can't be hurt right now — bounce off instead
      if (bird.y + r > t.groundY) { bird.y = t.groundY - r; bird.vy = t.flapVelocity * 0.6; }
      else { bird.y = t.ceilingY + r; bird.vy = 0; }
    } else {
      return hurt(run, t);
    }
  }

  // Perches (the one she hit is cleared away so she isn't stuck inside it)
  if (!safe) {
    const hitBranch = run.branches.find((b) =>
      branchRects(b, t).some((q) => circleHitsRect(t.birdX, bird.y, r, q.x, q.y, q.w, q.h)));
    if (hitBranch) {
      const result = hurt(run, t);
      if (result === "hit") {
        hitBranch.passed = true;
        run.passed += 1;
        run.branches = run.branches.filter((b) => b !== hitBranch);
      }
      return result;
    }
  }

  // Home! Flying into the cage wins
  const c = run.cage;
  if (c && circleHitsRect(t.birdX, bird.y, r, c.x - c.w / 2, c.y - c.h / 2, c.w, c.h)) {
    run.status = "won";
    return "won";
  }
  // Flew past the cage without going in → a miss (the cage comes around again if she has a heart)
  if (c && c.x + c.w / 2 < t.birdX - r) {
    const result = hurt(run, t);
    if (result === "hit") c.x = t.worldWidth + c.w / 2;
    return result;
  }
  return event;
}

/** 0 → 1: how far along the course Heather is. */
export function progress(run, t = TUNING) {
  return Math.min(1, run.distance / courseLength(run, t));
}
