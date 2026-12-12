// Egg pictures, drawn once onto canvas textures ("egg-<id>", 128×160).
// Standard eggs: speckled, golden, rainbow (and the Magic Egg). Bird eggs are coloured like their bird.

const W = 128;
const H = 160;
const RX = 56;
const RY = 72;

// spots as [x, y, r] in egg coordinates (centre 0,0)
const SPOTS = [[-26, -40, 8], [20, -50, 6], [30, -8, 10], [-34, 16, 7], [6, 34, 9], [-8, -12, 5], [26, 42, 6], [-18, 50, 5]];

const PAINT = {
  speckled: { base: "#fdf3dc", spots: ["#9cc7e6"] },
  golden: { base: "#f2c84a", spots: ["#fff2b0"] },
  magic: { base: "#5a3a7a", spots: ["#f5d23a", "#c88ae8"] }, // deep purple, gold and lilac sparkles
  rainbow: { bands: ["#f26a6a", "#f2a24a", "#f2d84a", "#6ac86a", "#5aa0e8", "#a07ae0"] },
  "bird-espresso": { base: "#8f9ff0" }, // periwinkle
  "bird-treetrunks": { base: "#a6e83c" }, // lime green
  "bird-maysilee": { base: "#2f7a3a" }, // forest green
  "bird-puffin": { base: "#1f6fb5" }, // ocean blue
  "bird-herbie": { base: "#2bb3a6", spots: ["#f5d93a"] }, // teal, yellow spots
  "bird-wednesday": { base: "#3a7ae0", top: "#ffffff" }, // white top, blue bottom
  "bird-butterfly": { base: "#ffffff", spots: ["#3a7ae0", "#1d1a14"] }, // white, blue and black spots
  "bird-pearl": { base: "#ffffff", spots: ["#d83a3a"] }, // pure white, red spots
  "bird-canariana": { base: "#f7d82a" }, // yellow
  "bird-heather": { base: "#9a9a9e", crest: "#f5d23a", dot: "#f28a2a" }, // grey, cockatiel crest, one orange spot
  birdsseed: { base: "#ff2fa8", paw: "#000000" },
  multiversal: { base: "#2a1a5a", spots: ["#9be8ff", "#ff9ad8", "#ffe680"] }, // the Multiversal Egg (A Tear Through Timelines): a night sky full of stars
  cracked: { base: "#efe2c4", spots: ["#c9b48a"], crack: true }, // the Cracked Egg (a perfect Quick shuffle): plain shell, a zig-zag crack // the BIRDSSEED Egg: bright pink with a black paw print
};

/** A pet bird's colour, from its bird egg (white eggs use their spots; Heather her crest): the witch duel's magic. */
export function birdEggColor(bird) {
  const p = PAINT[`bird-${String(bird).toLowerCase()}`];
  if (!p) return "#c88ae8";
  if (p.crest) return p.crest;
  return p.base === "#ffffff" ? p.spots?.[0] ?? "#c88ae8" : p.base;
}

const eggPath = (ctx) => { ctx.beginPath(); ctx.ellipse(0, 0, RX, RY, 0, 0, Math.PI * 2); };

/** The texture key for an egg's picture (drawn the first time it's needed). */
export function eggTexture(scene, egg) {
  const key = `egg-${egg.id}`;
  if (scene.textures.exists(key)) return key;
  const p = PAINT[egg.id] ?? PAINT[egg.paint] ?? PAINT.speckled; // (a swap egg looks like its bird's egg)
  const tex = scene.textures.createCanvas(key, W, H);
  const ctx = tex.getContext();
  ctx.save();
  ctx.translate(W / 2, H / 2 + (p.crest ? 14 : 0));
  // (a crested egg is a little smaller so the crest fits)
  if (p.crest) ctx.scale(0.78, 0.78);
  if (p.crest) {
    // a cockatiel crest: three curved yellow feathers sweeping up and back from the top (drawn first, so the egg sits in front)
    ctx.lineCap = "round";
    [[-6, 30, -14], [6, 38, -4], [18, 30, 6]].forEach(([dx, len, lean]) => {
      ctx.beginPath();
      ctx.moveTo(dx * 0.6, -RY + 4);
      ctx.quadraticCurveTo(dx + lean, -RY - len * 0.6, dx + lean - 18, -RY - len * 0.75);
      ctx.lineWidth = 14; ctx.strokeStyle = "#000000"; ctx.stroke();
      ctx.lineWidth = 8; ctx.strokeStyle = p.crest; ctx.stroke();
    });
  }
  ctx.save();
  eggPath(ctx); ctx.clip();
  if (p.bands) {
    p.bands.forEach((c, k) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, RX - k * 7, RY - k * 9, 0, 0, Math.PI * 2); ctx.fill(); });
  } else {
    ctx.fillStyle = p.base; ctx.fillRect(-RX, -RY, RX * 2, RY * 2);
    if (p.top) { ctx.fillStyle = p.top; ctx.fillRect(-RX, -RY, RX * 2, RY); }
    (p.spots ? SPOTS : []).forEach(([x, y, r], i) => { ctx.fillStyle = p.spots[i % p.spots.length]; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); });
    if (p.dot) { ctx.fillStyle = p.dot; ctx.beginPath(); ctx.arc(0, 4, 13, 0, Math.PI * 2); ctx.fill(); }
    if (p.paw) {
      // a paw print: a big pad and four toes
      ctx.fillStyle = p.paw;
      ctx.beginPath(); ctx.ellipse(0, 18, 21, 17, 0, 0, Math.PI * 2); ctx.fill();
      [[-25, -6, 8, 10, -0.35], [-9, -20, 8, 11, -0.1], [9, -20, 8, 11, 0.1], [25, -6, 8, 10, 0.35]].forEach(([x, y, rx, ry, rot]) => {
        ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill();
      });
    }
  }
  // a soft shine
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.beginPath(); ctx.ellipse(-20, -30, 12, 22, -0.4, 0, Math.PI * 2); ctx.fill();
  if (p.crack) {
    // a jagged crack across the middle, with a little branch
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    const zig = [[-RX, -4], [-34, -18], [-18, 2], [-2, -16], [14, 4], [30, -14], [RX, 0]];
    [[9, "#000000"], [4, "#5a3e1e"]].forEach(([w, c]) => {
      ctx.lineWidth = w; ctx.strokeStyle = c;
      ctx.beginPath(); ctx.moveTo(...zig[0]); zig.slice(1).forEach((pt) => ctx.lineTo(...pt)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2, -16); ctx.lineTo(4, -32); ctx.lineTo(-4, -42); ctx.stroke();
    });
  }
  ctx.restore();
  ctx.lineWidth = 5; ctx.strokeStyle = "#000000"; eggPath(ctx); ctx.stroke();
  ctx.restore();
  tex.refresh();
  return key;
}
