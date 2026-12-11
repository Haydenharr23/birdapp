// Makes game-sized copies (512×512 max) of the pictures in "Unlockable Skins/"
// into src/assets/skins/<tier>/, which the game loads (src/game/ui/PetArt.js),
// and of the BIRDSSEED pack's pictures ("BIRDSSEED/<Tier>/") into
// BIRDSSEED/skins/<tier>/ (BIRDSSEED/PackArt.js).
// The originals stay untouched. Run after adding or changing pictures:
//   npm run skins
// Uses macOS's built-in `sips`. Each copy gets its original's timestamp, and is
// remade whenever the two differ (so swapping two file names still updates).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, utimesSync } from "node:fs";
import { join } from "node:path";

const SIZE = 512;
// [originals, copies, which tier folders] (null: every folder)
const SETS = [
  ["Unlockable Skins", "src/assets/skins", null],
  ["BIRDSSEED", "BIRDSSEED/skins", ["Rare", "Legendary", "Secret", "Assets"]], // (Assets: pictures that aren't skins, e.g. the gauntlet)
  // Once Upon a Seed...: ONCEUPONASEED/Skins and ONCEUPONASEED/Secret → ONCEUPONASEED/art/skins and art/secret (ONCEUPONASEED/CastleArt.js)
  ["ONCEUPONASEED", "ONCEUPONASEED/art", ["Skins", "Secret"]],
  // A Tear Through Timelines: TIMELINES/Secret (the Heathers) and TIMELINES/Assets (the witch, the Entity, the rift) → TIMELINES/art (TIMELINES/RiftArt.js)
  ["TIMELINES", "TIMELINES/art", ["Secret", "Assets"]],
];
const wanted = new Set();
let made = 0;
for (const [SRC, OUT, only] of SETS) for (const tierDir of readdirSync(SRC, { withFileTypes: true }).filter((d) => d.isDirectory() && (!only || only.includes(d.name)))) {
  const tier = tierDir.name.toLowerCase();
  const walk = (dir, rel = "") => {
    for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
      const r = join(rel, e.name);
      if (e.isDirectory()) { walk(dir, r); continue; }
      if (!/\.(png|jpe?g|webp|heic)$/i.test(e.name)) continue;
      const from = join(dir, r);
      // (Once Upon a Seed...'s copies get web-safe names: no quotes or apostrophes, e.g. "Doin' Time" → "Doin Time", which some
      // browsers failed to load. ONCEUPONASEED/CastleArt.js matches pictures by letters and numbers only, so nothing else changes.)
      const name = SRC === "ONCEUPONASEED" ? r.replace(/['"‘’“”`]/g, "") : r;
      const to = join(OUT, tier, name.replace(/\.[a-z]+$/i, ".png"));
      wanted.add(to);
      const src = statSync(from);
      if (existsSync(to) && Math.abs(statSync(to).mtimeMs - src.mtimeMs) < 1000) continue;
      mkdirSync(join(to, ".."), { recursive: true });
      execFileSync("sips", ["-s", "format", "png", "-Z", String(SIZE), from, "--out", to], { stdio: "ignore" });
      utimesSync(to, src.atime, src.mtime);
      made++;
    }
  };
  walk(join(SRC, tierDir.name));
}
// drop copies whose original is gone
let removed = 0;
const sweep = (dir) => {
  if (!existsSync(dir)) return;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) sweep(p);
    else if (!wanted.has(p)) { rmSync(p); removed++; }
  }
};
for (const [, OUT] of SETS) sweep(OUT);
console.log(`skins: ${wanted.size} pictures (${made} resized, ${removed} removed) → ${SETS.map((s) => s[1]).join(", ")}`);
