// The shared wallet, saved with the other settings, plus the "+N points"
// pop-up and the perfect-game celebration. Games call earnPoints() when they're won.

import { GAME_WIDTH } from "../config.js";
import { FONT } from "./Common.js";
import { getSettings, setSetting } from "./Settings.js";
import { addPoints, emptyWallet, giveEggs, rewardFor } from "../logic/Wallet.js";
import { CRACKED_EGG } from "../logic/Collection.js";
import { OLD_FRIEND_IDS } from "../../../TIMELINES/PackData.js";
import { BACKDROP_COLORS } from "./Backdrop.js";
import { chime } from "./Sfx.js";
import { recordWin } from "./Secrets.js";
import { starBoost } from "./Supporter.js";

// Said at random when a game is won without a single mistake
const PERFECT_LINES = [
  "Not a feather out of place!",
  "Flawless flight!",
  "Simply tweet-perfect!",
  "You're on a wing and a prayer, minus the prayer!",
  "Top of the pecking order!",
  "Heather is chirping your praises!",
];

// ---------- dev cheats ----------
// Dev mode lasts until the app is reloaded. Birds unlocked with it are listed
// in wallet.cheated, and taken away again the next time the app starts.
let devMode = false;
export const isDevMode = () => devMode;
export const startDevMode = () => { devMode = true; };
/** Dev mode off (from the 🔑 Codes box): its cheated birds go straight away. */
export const stopDevMode = () => { devMode = false; removeCheatedBirds(); };

/** Dev mode: unlock a bird (even a secret) for this session only. Returns true if it was locked. */
export function cheatBird(id) {
  const wallet = getWallet();
  if (wallet.birds.includes(id)) return false;
  saveWallet({ ...wallet, birds: [...wallet.birds, id], counts: { ...wallet.counts, [id]: 1 }, cheated: [...(wallet.cheated || []), id] });
  return true;
}

/** Earned for real (hatched, or a secret's trigger): a cheated bird stays after reload. */
export const keepForReal = (wallet, id) =>
  (wallet.cheated?.includes(id) ? { ...wallet, cheated: wallet.cheated.filter((c) => c !== id) } : wallet);

// Skin pictures that were renamed (so their ids changed): old id → new id.
// Applied once per device (settings.skinIds), all at the same time, so
// owned birds keep their picture. Add a new step when renaming again.
const SKIN_RENAMES = [
  // (version 4, at the end: the pheasant moved from the common birds to Pearl's barn)
  { version: 1, ids: {
    "pet:heather:sunny-heather:uncommon": "pet:heather:heather:uncommon",
    "pet:maysilee:meadowsilee:uncommon": "pet:maysilee:maysilee:uncommon",
    "pet:herbie:perchie-herbie:uncommon": "pet:herbie:herbie:uncommon",
    "pet:espresso:single-shot:uncommon": "pet:espresso:espresso:uncommon",
    "pet:espresso:grumpspresso:uncommon": "pet:espresso:single-shot:uncommon",
    "pet:espresso:fluffspresso:uncommon": "pet:espresso:double-shot:uncommon",
  } },
  // the very first pictures were numbered ("Espresso 6"): straight to today's names
  { version: 2, ids: {
    "pet:espresso:6:legendary": "pet:espresso:devilspresso:legendary",
    "pet:espresso:8:legendary": "pet:espresso:empresso:legendary",
    "pet:heather:10:legendary": "pet:heather:queen-heather:legendary",
    "pet:heather:9:legendary": "pet:heather:her-royal-heatherness:legendary",
    "pet:herbie:9:legendary": "pet:herbie:witcherbie:legendary",
    "pet:maysilee:8:legendary": "pet:maysilee:flysilee:legendary",
    "pet:maysilee:9:legendary": "pet:maysilee:queen-maysilee:legendary",
    "pet:espresso:10:rare": "pet:espresso:moonspresso:rare",
    "pet:espresso:7:rare": "pet:espresso:witchspresso:rare",
    "pet:espresso:9:rare": "pet:espresso:blossomspresso:rare",
    "pet:heather:11:rare": "pet:heather:hexther:rare",
    "pet:heather:12:rare": "pet:heather:batther:rare",
    "pet:heather:8:rare": "pet:heather:red-hot-heather:rare",
    "pet:herbie:10:rare": "pet:herbie:herbie:rare",
    "pet:herbie:7:rare": "pet:herbie:treetop-herbie:rare",
    "pet:maysilee:10:rare": "pet:maysilee:witchsilee:rare",
    "pet:maysilee:4:rare": "pet:maysilee:blossomsilee:rare",
    "pet:maysilee:6:rare": "pet:maysilee:maysilee:rare",
    "pet:maysilee:7:rare": "pet:maysilee:jailbird-maysilee:rare",
    "pet:butterfly:1:uncommon": "pet:butterfly:butterfly:uncommon",
    "pet:canariana:1:uncommon": "pet:canariana:canariana:uncommon",
    "pet:espresso:1:uncommon": "pet:espresso:espresso:uncommon",
    "pet:espresso:11:uncommon": "pet:espresso:double-shot:uncommon",
    "pet:espresso:2:uncommon": "pet:espresso:perchspresso:uncommon",
    "pet:espresso:3:uncommon": "pet:espresso:loafspresso:uncommon",
    "pet:espresso:4:uncommon": "pet:espresso:lavender-latte:uncommon",
    "pet:espresso:5:uncommon": "pet:espresso:single-shot:uncommon",
    "pet:heather:1:uncommon": "pet:heather:squawkther:uncommon",
    "pet:heather:2:uncommon": "pet:heather:classic-heather:uncommon",
    "pet:heather:3:uncommon": "pet:heather:peekaboo-heather:uncommon",
    "pet:heather:4:uncommon": "pet:heather:shadow-heather:uncommon",
    "pet:heather:5:uncommon": "pet:heather:lounge-heather:uncommon",
    "pet:heather:6:uncommon": "pet:heather:side-eye-heather:uncommon",
    "pet:heather:7:uncommon": "pet:heather:heather:uncommon",
    "pet:herbie:1:uncommon": "pet:herbie:herbie:uncommon",
    "pet:herbie:2:uncommon": "pet:herbie:fuzzbie:uncommon",
    "pet:herbie:3:uncommon": "pet:herbie:beady-herbie:uncommon",
    "pet:herbie:4:uncommon": "pet:herbie:pastel-herbie:uncommon",
    "pet:herbie:5:uncommon": "pet:herbie:howdy-herbie:uncommon",
    "pet:herbie:6:uncommon": "pet:herbie:rainbowbie:uncommon",
    "pet:herbie:8:uncommon": "pet:herbie:puffbie:uncommon",
    "pet:maysilee:1:uncommon": "pet:maysilee:maysilee:uncommon",
    "pet:maysilee:2:uncommon": "pet:maysilee:sunsetsilee:uncommon",
    "pet:maysilee:3:uncommon": "pet:maysilee:zoomsilee:uncommon",
    "pet:maysilee:5:uncommon": "pet:maysilee:sunny-maysilee:uncommon",
    "pet:pearl:1:uncommon": "pet:pearl:pearl:uncommon",
    "pet:puffin:1:uncommon": "pet:puffin:puffin:uncommon",
    "pet:treetrunks:1:uncommon": "pet:treetrunks:treetrunks:uncommon",
    "pet:wednesday:1:uncommon": "pet:wednesday:wednesday:uncommon",
  } },
  // numbered pictures get their names; the witch looks move up to legendary; Maysilee and Herbie is now Maysilee's duo
  { version: 3, ids: {
    "pet:butterfly:10:legendary": "pet:butterfly:dreamfly:legendary",
    "pet:butterfly:8:legendary": "pet:butterfly:witchfly:legendary",
    "pet:canariana:10:legendary": "pet:canariana:witchariana:legendary",
    "pet:canariana:11:legendary": "pet:canariana:snackariana:legendary",
    "pet:pearl:6:legendary": "pet:pearl:witchy-pearl:legendary",
    "pet:puffin:6:legendary": "pet:puffin:merpuffin:legendary",
    "pet:puffin:7:legendary": "pet:puffin:witchin-puffin:legendary",
    "pet:treetrunks:10:legendary": "pet:treetrunks:brewtrunks:legendary",
    "pet:treetrunks:7:legendary": "pet:treetrunks:witchtrunks:legendary",
    "pet:wednesday:9:legendary": "pet:wednesday:wizardnesday:legendary",
    "pet:butterfly:9:rare": "pet:butterfly:red-admiral:rare",
    "pet:canariana:2:rare": "pet:canariana:scruffariana:rare",
    "pet:heather:13:rare": "pet:heather:strutther:rare",
    "pet:pearl:3:rare": "pet:pearl:wet-pearl:rare",
    "pet:puffin:10:rare": "pet:puffin:sad-puffin:rare",
    "pet:puffin:5:rare": "pet:puffin:rockin-puffin:rare",
    "pet:puffin:8:rare": "pet:puffin:huffin-puffin:rare",
    "pet:treetrunks:8:rare": "pet:treetrunks:lilac-trunks:rare",
    "pet:wednesday:10:rare": "pet:wednesday:rosenesday:rare",
    "pet:wednesday:6:rare": "pet:wednesday:twignesday:rare",
    "pet:butterfly:2:uncommon": "pet:butterfly:mothfly:uncommon",
    "pet:butterfly:3:uncommon": "pet:butterfly:skyfly:uncommon",
    "pet:butterfly:4:uncommon": "pet:butterfly:curious-butterfly:uncommon",
    "pet:butterfly:5:uncommon": "pet:butterfly:snugglefly:uncommon",
    "pet:butterfly:6:uncommon": "pet:butterfly:rooftop-butterfly:uncommon",
    "pet:butterfly:7:uncommon": "pet:butterfly:cottonfly:uncommon",
    "pet:canariana:3:uncommon": "pet:canariana:banded-canariana:uncommon",
    "pet:canariana:4:uncommon": "pet:canariana:puffariana:uncommon",
    "pet:canariana:5:uncommon": "pet:canariana:tangeriana:uncommon",
    "pet:canariana:6:uncommon": "pet:canariana:peachariana:uncommon",
    "pet:canariana:7:uncommon": "pet:canariana:goldariana:uncommon",
    "pet:canariana:8:uncommon": "pet:canariana:chirpariana:uncommon",
    "pet:canariana:9:uncommon": "pet:canariana:pinkariana:uncommon",
    "pet:pearl:2:uncommon": "pet:pearl:ruby-pearl:uncommon",
    "pet:pearl:4:uncommon": "pet:pearl:beaded-pearl:uncommon",
    "pet:pearl:5:uncommon": "pet:pearl:snow-pearl:uncommon",
    "pet:puffin:2:uncommon": "pet:puffin:blueberry-puffin:uncommon",
    "pet:puffin:3:uncommon": "pet:puffin:puffin-stuff:uncommon",
    "pet:puffin:4:uncommon": "pet:puffin:peekin-puffin:uncommon",
    "pet:puffin:9:uncommon": "pet:puffin:seaside-puffin:uncommon",
    "pet:treetrunks:2:uncommon": "pet:treetrunks:leafy-trunks:uncommon",
    "pet:treetrunks:3:uncommon": "pet:treetrunks:swim-trunks:uncommon",
    "pet:treetrunks:4:uncommon": "pet:treetrunks:lime-trunks:uncommon",
    "pet:treetrunks:5:uncommon": "pet:treetrunks:grape-trunks:uncommon",
    "pet:treetrunks:6:uncommon": "pet:treetrunks:violet-trunks:uncommon",
    "pet:treetrunks:9:uncommon": "pet:treetrunks:hanging-trunks:uncommon",
    "pet:wednesday:2:uncommon": "pet:wednesday:frostnesday:uncommon",
    "pet:wednesday:3:uncommon": "pet:wednesday:swingnesday:uncommon",
    "pet:wednesday:4:uncommon": "pet:wednesday:cloudnesday:uncommon",
    "pet:wednesday:5:uncommon": "pet:wednesday:peeknesday:uncommon",
    "pet:wednesday:7:uncommon": "pet:wednesday:lilacnesday:uncommon",
    "pet:wednesday:8:uncommon": "pet:wednesday:plumnesday:uncommon",
    "pet:espresso:witchspresso:rare": "pet:espresso:witchspresso:legendary",
    "pet:heather:hexther:rare": "pet:heather:hexther:legendary",
    "pet:maysilee:witchsilee:rare": "pet:maysilee:witchsilee:legendary",
    "pet:maysilee:queen-maysilee:legendary": "pet:maysilee:king-maysilee:legendary", // (he's a boy)
    "secret:maysilee-2": "secret:hard-retreat",
  } },
  // the Ring-necked Pheasant moved from the common birds to Pearl's barn birds
  { version: 4, ids: { pheasant: "barn:pheasant" } },
  // (version 5: A Tear Through Timelines' ten friends stopped being secrets: they're legendary skins now)
  { version: 5, ids: OLD_FRIEND_IDS },
];

/** On startup: move owned birds and choices over to renamed skins' new ids. */
export function migrateSkinIds() {
  const settings = getSettings();
  let done = settings.skinIds || 0;
  for (const step of SKIN_RENAMES) {
    if (step.version <= done) continue;
    const to = (id) => step.ids[id] ?? id;
    const w = getSettings().wallet;
    if (w) {
      const counts = {};
      for (const [id, n] of Object.entries(w.counts || {})) counts[to(id)] = n;
      saveWallet({ ...w, birds: [...new Set((w.birds || []).map(to))], counts, cheated: [...new Set((w.cheated || []).map(to))] });
    }
    for (const key of ["pieces", "homeBirds"]) {
      const map = getSettings()[key] || {};
      setSetting(key, Object.fromEntries(Object.entries(map).map(([k, v]) => [k, to(v)])));
    }
    done = step.version;
  }
  if (done !== (settings.skinIds || 0)) setSetting("skinIds", done);
}

/** On startup: take back last session's cheated birds. */
export function removeCheatedBirds() {
  const w = getSettings().wallet;
  if (!w?.cheated?.length) return;
  const gone = new Set(w.cheated);
  const counts = { ...(w.counts || {}) };
  for (const id of gone) delete counts[id];
  saveWallet({ ...w, birds: (w.birds || []).filter((id) => !gone.has(id)), counts, cheated: [] });
}

export function getWallet() {
  const w = getSettings().wallet;
  return { ...emptyWallet(), ...(w || {}), birds: [...(w?.birds || [])], counts: { ...(w?.counts || {}) }, eggs: { ...(w?.eggs || {}) } };
}

export function saveWallet(wallet) {
  setSetting("wallet", wallet);
}

/**
 * Pay out for a won game: { won: true, tier (1–4), mistakes }. Losing pays
 * nothing; a perfect game (0 mistakes) pays the most.
 * Only pays once per play (a restart counts as a new play). The win dialog
 * shows the amount (pass `payout: payoutText(scene)`); `toast: true` adds a
 * pop-up instead, for an ending with no dialog. Returns the points earned.
 */
/** Told about every win (ui/Live.js: a race's finish). */
let winHook = null;
export const setWinHook = (fn) => { winHook = fn; };

export function earnPoints(scene, outcome, { toast = false } = {}) {
  if (outcome.won && !scene.__pointsPaid) { try { winHook?.(scene); } catch { /* (live play never breaks a win) */ } }
  if (!outcome.won || scene.__pointsPaid) return 0;
  scene.__pointsPaid = true;
  scene.events.once("shutdown", () => { scene.__pointsPaid = false; scene.__payout = null; });
  const amount = Math.round(rewardFor(outcome) * starBoost()); // (supporters earn +25%)
  const perfect = !outcome.mistakes;
  // a perfect game in a Quick shuffle also wins a Cracked Egg for the Incubator
  const cracked = perfect && !!scene.quick;
  let wallet = addPoints(getWallet(), amount);
  if (perfect) wallet.perfects = (wallet.perfects || 0) + 1;
  if (cracked) wallet = giveEggs(wallet, CRACKED_EGG.id);
  saveWallet(wallet);
  scene.__payout = { amount, mistakes: Math.max(0, Math.floor(outcome.mistakes || 0)) };
  if (toast) showPointsToast(scene, amount, perfect);
  if (perfect) celebratePerfect(scene, { cracked });
  recordWin(scene, outcome.tier ?? 1); // streaks and first-try secrets
  return amount;
}

/** "Perfect! +113 ★" or "+90 ★ (1 mistake)": what this play paid, for the win dialog. */
export function payoutLabel(amount, mistakes) {
  if (!mistakes) return `Perfect! +${amount} ★`;
  return `+${amount} ★ (${mistakes} mistake${mistakes === 1 ? "" : "s"})`;
}

export function payoutText(scene) {
  const p = scene.__payout;
  return p ? payoutLabel(p.amount, p.mistakes) : undefined;
}

export function showPointsToast(scene, amount, perfect = false) {
  const t = scene.add.text(GAME_WIDTH / 2, 70, `${perfect ? "Perfect! " : ""}+${amount} ★ points`, {
    fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#1d1a14",
    backgroundColor: "#f2d16b", padding: { x: 14, y: 7 },
  }).setOrigin(0.5).setDepth(5000).setScrollFactor(0).setAlpha(0);
  scene.tweens.add({ targets: t, alpha: 1, y: 82, duration: 260, ease: "Back.easeOut" });
  scene.tweens.add({ targets: t, alpha: 0, delay: 2600, duration: 500, onComplete: () => t.destroy() });
}

/**
 * A perfect game: a big "Perfect game!" banner with a line of praise, a burst
 * of pastel feathers and a chime. It sits above the win dialog's text (the
 * dialog's buttons stay clear) and nothing in it takes taps.
 */
export function celebratePerfect(scene, { cracked = false } = {}) {
  const cx = GAME_WIDTH / 2;
  const y = 196;
  chime();
  scene.time.delayedCall(180, () => chime());
  const box = scene.add.container(cx, y).setDepth(5001).setScrollFactor(0);
  const bg = scene.add.graphics();
  bg.fillStyle(0xfff6d8, 1); bg.fillRoundedRect(-165, -46, 330, 92, 22);
  bg.lineStyle(4, 0xf2b705, 1); bg.strokeRoundedRect(-165, -46, 330, 92, 22);
  bg.lineStyle(2, 0x000000, 1); bg.strokeRoundedRect(-169, -50, 338, 100, 25);
  box.add(bg);
  box.add(scene.add.text(0, -14, "★ Perfect game! ★", {
    fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: "#b8860b", stroke: "#ffffff", strokeThickness: 4,
  }).setOrigin(0.5));
  box.add(scene.add.text(0, 22, PERFECT_LINES[Math.floor(Math.random() * PERFECT_LINES.length)], {
    fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: "#3d2a3a", align: "center", wordWrap: { width: 310 },
  }).setOrigin(0.5));
  if (cracked) {
    // (above the banner, clear of the win dialog below it)
    box.add(scene.add.text(0, -76, "+ 🥚 Cracked Egg → Incubator", {
      fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#efe2c4", padding: { x: 12, y: 6 },
    }).setOrigin(0.5));
  }
  box.setScale(0.3).setAlpha(0);
  scene.tweens.add({ targets: box, scale: 1, alpha: 1, duration: 420, ease: "Back.easeOut" });
  scene.tweens.add({ targets: box, angle: { from: -2, to: 2 }, duration: 260, yoyo: true, repeat: 3, delay: 420 });
  scene.tweens.add({ targets: box, alpha: 0, y: y - 30, delay: 3200, duration: 500, onComplete: () => box.destroy() });

  // a burst of feathers from the banner
  const g = scene.add.graphics().setDepth(5000).setScrollFactor(0);
  const bits = Array.from({ length: 34 }, () => ({
    x: cx + (Math.random() * 2 - 1) * 120, y: y + (Math.random() * 2 - 1) * 20,
    vx: (Math.random() * 2 - 1) * 260, vy: -160 - Math.random() * 260,
    spin: Math.random() * Math.PI * 2, rate: (Math.random() * 2 - 1) * 8,
    color: BACKDROP_COLORS[Math.floor(Math.random() * BACKDROP_COLORS.length)].color,
  }));
  let life = 0;
  const tick = (_t, dtMs) => {
    const dt = dtMs / 1000;
    life += dt;
    g.clear();
    for (const b of bits) {
      b.vy += 420 * dt; b.vx *= 0.99;
      b.x += b.vx * dt; b.y += b.vy * dt; b.spin += b.rate * dt;
      const a = Math.max(0, 1 - life / 2.6);
      const cos = Math.cos(b.spin), sin = Math.sin(b.spin);
      const pt = (px, py) => ({ x: b.x + px * cos - py * sin, y: b.y + px * sin + py * cos });
      const p1 = pt(-9, 0), p2 = pt(0, -3.5), p3 = pt(9, 0), p4 = pt(0, 3.5);
      g.fillStyle(b.color, a); g.fillTriangle(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y); g.fillTriangle(p1.x, p1.y, p3.x, p3.y, p4.x, p4.y);
      g.lineStyle(1, 0x000000, a * 0.5); g.lineBetween(p1.x, p1.y, p3.x, p3.y);
    }
    if (life > 2.6) { scene.events.off("update", tick); g.destroy(); }
  };
  scene.events.on("update", tick);
  scene.events.once("shutdown", () => { scene.events.off("update", tick); });
}
