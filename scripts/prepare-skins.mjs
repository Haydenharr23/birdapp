// Makes game-sized copies (512×512 max) of the pictures in "Unlockable Skins/"
// into src/assets/skins/<tier>/, which the game loads (src/game/ui/PetArt.js).
// The originals stay untouched. Run after adding or changing pictures:
//   npm run skins
// Uses macOS's built-in `sips`. Copies are only remade when the original is newer.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

const SRC = "Unlockable Skins";
const OUT = "src/assets/skins";
const SIZE = 512;
const wanted = new Set();
let made = 0;
for (const tierDir of readdirSync(SRC, { withFileTypes: true }).filter((d) => d.isDirectory())) {
  const tier = tierDir.name.toLowerCase();
  const walk = (dir, rel = "") => {
    for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
      const r = join(rel, e.name);
      if (e.isDirectory()) { walk(dir, r); continue; }
      if (!/\.(png|jpe?g|webp|heic)$/i.test(e.name)) continue;
      const from = join(dir, r);
      const to = join(OUT, tier, r.replace(/\.[a-z]+$/i, ".png"));
      wanted.add(to);
      if (existsSync(to) && statSync(to).mtimeMs >= statSync(from).mtimeMs) continue;
      mkdirSync(join(to, ".."), { recursive: true });
      execFileSync("sips", ["-s", "format", "png", "-Z", String(SIZE), from, "--out", to], { stdio: "ignore" });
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
sweep(OUT);
console.log(`skins: ${wanted.size} pictures (${made} resized, ${removed} removed) → ${OUT}`);
