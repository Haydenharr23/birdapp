// Birdination — spotlight bird identification quiz. Pure logic, no Phaser.
//
// A narrow spotlight shows one signature feature of a bird for 5 seconds (it
// drifts and widens a little as time passes); pick the species from 4 choices.
// Faster answers score more, and a run of right answers adds a streak bonus.
// A wrong answer or running out of time costs one of 3 lives. Get through all
// 12 birds to win.
//
// Focal points are in the bird illustration's own coordinates (ART_SIZE square).

export const ART_SIZE = 300;
export const SPOT_TIME = 5; // s
export const LIVES = 3;

export const BIRDS = [
  { id: "cockatiel", name: "Cockatiel", focal: { x: 178, y: 82, r: 44 }, feature: "yellow crest & orange cheek patch",
    fact: "Cockatiels raise or flatten their crest to show how they feel, and males often whistle whole tunes." },
  { id: "bluejay", name: "Blue Jay", focal: { x: 132, y: 172, r: 44 }, feature: "barred blue-and-black wing",
    fact: "Blue Jays aren't really blue: the colour comes from light scattering inside their feathers." },
  { id: "toucan", name: "Toco Toucan", focal: { x: 214, y: 118, r: 48 }, feature: "huge orange beak",
    fact: "A toucan's giant beak is light and hollow, and it helps the bird shed heat on hot days." },
  { id: "flamingo", name: "Flamingo", focal: { x: 196, y: 92, r: 44 }, feature: "bent black-tipped pink bill",
    fact: "Flamingos feed upside down, and their pink colour comes from the shrimp and algae they eat." },
  { id: "snowyowl", name: "Snowy Owl", focal: { x: 150, y: 104, r: 46 }, feature: "golden eyes & speckled white face",
    fact: "Snowy Owls hunt in daylight during the Arctic summer, when the sun never sets." },
  { id: "budgie", name: "Budgerigar", focal: { x: 128, y: 150, r: 42 }, feature: "wavy black-and-yellow back bars",
    fact: "Wild budgies are green and yellow and fly in flocks of thousands across Australia." },
  { id: "cardinal", name: "Northern Cardinal", focal: { x: 176, y: 86, r: 42 }, feature: "red crest & black face mask",
    fact: "Both male and female Northern Cardinals sing, and pairs sometimes sing duets." },
  { id: "puffin", name: "Atlantic Puffin", focal: { x: 206, y: 108, r: 38 }, feature: "striped triangular beak",
    fact: "Puffins can carry a dozen or more small fish crosswise in their beak at once." },
  { id: "peacock", name: "Peacock", focal: { x: 92, y: 86, r: 40 }, feature: "iridescent tail eye-spot",
    fact: "A peacock's 'tail' is really long covert feathers; he rattles them to show off." },
  { id: "penguin", name: "Emperor Penguin", focal: { x: 170, y: 106, r: 40 }, feature: "golden-yellow neck patch",
    fact: "Emperor Penguin dads balance the egg on their feet for about two months through the winter." },
  { id: "hummingbird", name: "Ruby-throated Hummingbird", focal: { x: 172, y: 132, r: 34 }, feature: "glittering red throat",
    fact: "Hummingbirds beat their wings about 50 times a second and can fly backwards." },
  { id: "eagle", name: "Bald Eagle", focal: { x: 196, y: 92, r: 44 }, feature: "white head & hooked yellow beak",
    fact: "Bald Eagles build the biggest nests of any North American bird, adding to them year after year." },
];

export const TOTAL_ROUNDS = 10; // birds per quiz (the scene picks them from your Aviary first)

function shuffled(random, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** order: the birds to ask about (ids); default a random TOTAL_ROUNDS of them. */
export function createGame({ random = Math.random, order = null } = {}) {
  const st = {
    random, round: 0, score: 0, lives: LIVES, streak: 0, bestStreak: 0, correct: 0,
    order: (order ?? shuffled(random, BIRDS.map((b) => b.id))).slice(0, TOTAL_ROUNDS), status: "playing", question: null,
  };
  nextQuestion(st);
  return st;
}

/** Set up the next bird: 4 choices (the answer + 3 others), in random order. */
export function nextQuestion(st) {
  if (st.round >= TOTAL_ROUNDS) return null;
  const id = st.order[st.round];
  st.round += 1;
  const others = shuffled(st.random, BIRDS.filter((b) => b.id !== id)).slice(0, 3).map((b) => b.id);
  st.question = { id, choices: shuffled(st.random, [id, ...others]), answered: false, timeLeft: SPOT_TIME };
  return st.question;
}

export const birdById = (id) => BIRDS.find((b) => b.id === id);

/** The spotlight starts this much bigger on bird 1 and shrinks steadily to SPOT_LAST on the last bird. */
export const SPOT_FIRST = 1.3;
export const SPOT_LAST = 0.65;
export function spotlightScale(round = 1) {
  const k = TOTAL_ROUNDS > 1 ? (Math.max(1, Math.min(TOTAL_ROUNDS, round)) - 1) / (TOTAL_ROUNDS - 1) : 0;
  return SPOT_FIRST + (SPOT_LAST - SPOT_FIRST) * k;
}

/**
 * Spotlight radius and drift after `elapsed` seconds on bird number `round`:
 * each bird's light is smaller than the last; within a round it widens ~40% and wanders a little.
 */
export function spotlightAt(bird, elapsed, round = 1) {
  const t = Math.min(1, elapsed / SPOT_TIME);
  return {
    x: bird.focal.x + Math.sin(elapsed * 1.3) * 6 * t,
    y: bird.focal.y + Math.cos(elapsed * 1.1) * 5 * t,
    r: bird.focal.r * spotlightScale(round) * (1 + 0.4 * t),
  };
}

/**
 * Where the spotlight points this round: a random part of the bird, so it's
 * not the same feature every time. isOpaque(x, y) says whether the bird's
 * picture has paint at that pixel; a spot counts only if the light would
 * fall mostly on the bird (not on empty background or a thin perch).
 * About 1 in 5 rounds use the bird's signature feature. Returns { x, y, r, signature }.
 */
export function pickSpot(bird, isOpaque, random = Math.random) {
  const { r } = bird.focal;
  const signature = { x: bird.focal.x, y: bird.focal.y, r, signature: true };
  if (!isOpaque || random() < 1 / 5) return signature;
  const coverage = (cx, cy) => {
    let hit = 0, n = 0;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const x = cx + (i * r * 0.8) / 2, y = cy + (j * r * 0.8) / 2;
      if (Math.hypot(x - cx, y - cy) > r * 0.8) continue;
      n++;
      if (isOpaque(Math.round(x), Math.round(y))) hit++;
    }
    return hit / n;
  };
  for (let k = 0; k < 300; k++) {
    const x = r + random() * (ART_SIZE - 2 * r);
    const y = r + random() * (ART_SIZE - 2 * r);
    if (coverage(x, y) >= 0.75) return { x, y, r, signature: false };
  }
  return signature;
}

/** Seconds the reveal stays up before the next bird comes on by itself. */
export const REVEAL_TIME = 8;

/** Points for a right answer with `timeLeft` seconds left, at the current streak. */
export function pointsFor(timeLeft, streak) {
  return 100 + Math.round((timeLeft / SPOT_TIME) * 150) + Math.min(streak, 5) * 20;
}

/**
 * Answer with a bird id (or null when the time ran out).
 * Returns { correct, points, answer, lost, won }.
 */
export function answer(st, choice, timeLeft) {
  const q = st.question;
  const out = { correct: false, points: 0, answer: q?.id, lost: false, won: false };
  if (!q || q.answered || st.status !== "playing") return out;
  q.answered = true;
  if (choice === q.id) {
    out.correct = true;
    out.points = pointsFor(Math.max(0, timeLeft), st.streak);
    st.score += out.points;
    st.streak += 1;
    st.correct += 1;
    st.bestStreak = Math.max(st.bestStreak, st.streak);
  } else {
    st.streak = 0;
    st.lives -= 1;
    if (st.lives <= 0) { st.status = "lost"; out.lost = true; }
  }
  if (st.status === "playing" && st.round >= TOTAL_ROUNDS) { st.status = "won"; out.won = true; }
  return out;
}
