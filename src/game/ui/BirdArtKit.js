// Shared canvas helpers for the bird portraits (BirdArt.js, BirdArtMore.js).
// Every portrait is drawn on a 300×300 canvas, facing right.

export const LINE = "rgba(30, 22, 18, 0.9)";

export function path(ctx, pts, close = true) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
  if (close) ctx.closePath();
}
export function fill(ctx, color, stroke = true, lw = 3) {
  ctx.fillStyle = color;
  ctx.fill();
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = LINE; ctx.stroke(); }
}
export function ellipse(ctx, x, y, rx, ry, rot, color, stroke = true) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); fill(ctx, color, stroke);
}
export function circle(ctx, x, y, r, color, stroke = true) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); fill(ctx, color, stroke);
}
export function eye(ctx, x, y, r = 5, iris = "#111") {
  circle(ctx, x, y, r, iris, false);
  circle(ctx, x + r * 0.35, y - r * 0.35, r * 0.32, "#fff", false);
}
export function perch(ctx, y = 236) {
  ctx.beginPath(); ctx.roundRect(30, y, 240, 14, 7); fill(ctx, "#8a5a32");
  ctx.strokeStyle = "rgba(60,35,15,0.5)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(50, y + 7); ctx.lineTo(120, y + 6); ctx.stroke();
}
export function feet(ctx, xs, y, color = "#c9a08a") {
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = "round";
  for (const x of xs) { ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x, y); ctx.moveTo(x - 6, y + 2); ctx.lineTo(x + 6, y + 2); ctx.stroke(); }
}


// ---------- more helpers (used by BirdArtMore.js) ----------

/** A small seeded random generator, so speckles land the same way every time. */
export function rng(seed = 1) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
export function ground(ctx, color, y = 262) {
  ctx.fillStyle = color; ctx.fillRect(0, y, 300, 300 - y);
}
export function water(ctx, y = 222, color = "#7ab8d8") {
  ctx.fillStyle = color; ctx.fillRect(0, y, 300, 300 - y);
  ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 3; ctx.lineCap = "round";
  for (const [x, dy] of [[30, 22], [196, 38], [110, 58]]) { ctx.beginPath(); ctx.moveTo(x, y + dy); ctx.lineTo(x + 40, y + dy); ctx.stroke(); }
}
/** A thick outlined curve (necks, legs): start point, then [cx, cy, x, y] quadratic segments. */
export function tube(ctx, start, segs, color, w) {
  const trace = () => {
    ctx.beginPath(); ctx.moveTo(start[0], start[1]);
    for (const s of segs) s.length === 2 ? ctx.lineTo(s[0], s[1]) : ctx.quadraticCurveTo(s[0], s[1], s[2], s[3]);
  };
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  trace(); ctx.strokeStyle = LINE; ctx.lineWidth = w + 6; ctx.stroke();
  trace(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
}
/** An outlined leg from (x0, y0) down to (x1, y1), with toes. */
export function leg(ctx, x0, y0, x1, y1, color, w = 5) {
  tube(ctx, [x0, y0], [[x1, y1]], color, w);
  ctx.strokeStyle = color; ctx.lineWidth = Math.max(3, w - 2);
  ctx.beginPath(); ctx.moveTo(x1 - 9, y1 + 2); ctx.lineTo(x1 + 11, y1 + 2); ctx.stroke();
}
export function strokeLines(ctx, lines, color, w = 2) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = "round";
  for (const pts of lines) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k], pts[k + 1]); ctx.stroke(); }
}
/** Spots scattered inside an ellipse. */
export function speckle(ctx, cx, cy, rx, ry, rot, n, color, size = 3, seed = 7) {
  const r = rng(seed);
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    const x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
    ctx.beginPath(); ctx.ellipse(x, y, size * (0.6 + r() * 0.6), size * 0.7 * (0.6 + r() * 0.6), rot, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
/** Short parallel bars inside an ellipse (barred feathers). */
export function bars(ctx, cx, cy, rx, ry, rot, gap, color, w = 2, tilt = 0) {
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); ctx.clip();
  ctx.strokeStyle = color; ctx.lineWidth = w;
  for (let y = cy - ry - rx; y < cy + ry + rx; y += gap) { ctx.beginPath(); ctx.moveTo(cx - rx - 20, y - tilt * 40); ctx.lineTo(cx + rx + 20, y + tilt * 40); ctx.stroke(); }
  ctx.restore();
}
/** Beak shapes, starting at (x, y) and pointing right. */
export function beak(ctx, type, x, y, L, color) {
  ctx.beginPath();
  if (type === "cone") { ctx.moveTo(x, y - 0.45 * L); ctx.lineTo(x + L, y + 0.05 * L); ctx.lineTo(x, y + 0.5 * L); }
  else if (type === "thin") { ctx.moveTo(x, y - 0.22 * L); ctx.lineTo(x + L, y); ctx.lineTo(x, y + 0.22 * L); }
  else if (type === "dagger") { ctx.moveTo(x, y - 0.14 * L); ctx.lineTo(x + L, y + 0.02 * L); ctx.lineTo(x, y + 0.16 * L); }
  else if (type === "hook") {
    ctx.moveTo(x, y - 0.55 * L); ctx.quadraticCurveTo(x + L, y - 0.6 * L, x + 0.9 * L, y + 0.8 * L);
    ctx.quadraticCurveTo(x + 0.55 * L, y + 0.45 * L, x, y + 0.5 * L);
  } else if (type === "raptor") {
    ctx.moveTo(x, y - 0.5 * L); ctx.quadraticCurveTo(x + 1.1 * L, y - 0.55 * L, x + 0.95 * L, y + 0.6 * L);
    ctx.quadraticCurveTo(x + 0.82 * L, y + 0.3 * L, x + 0.55 * L, y + 0.28 * L); ctx.lineTo(x, y + 0.42 * L);
  }
  ctx.closePath(); fill(ctx, color);
}

/**
 * A perching bird facing right, built from options (all optional):
 * body/belly/wing/head colours; cx, cy, bw, bh, rot (body ellipse); hx, hy, hr (head);
 * tail { color, len, w, angle, shape: "fan" | "pointed" }; beak { type, color, len, dy };
 * eyeColor, eyeR, eyeRing; perch (false = none), perchY, legs, feetX;
 * hooks before / afterTail / afterBody / beforeHead / onHead / after (ctx, g).
 * Returns the geometry (g) so a bird can add its own markings.
 * Default layout: body (146,184), head (190,132) r24, beak from x≈211.
 */
export function songbird(ctx, o = {}) {
  const g = { cx: 146, cy: 184, bw: 50, bh: 36, rot: -0.4, hr: 24, ...o };
  if (g.hx === undefined) g.hx = g.cx + 44;
  if (g.hy === undefined) g.hy = g.cy - 52;
  const body = g.body ?? "#8a6a4a";
  const head = g.head ?? body;
  if (g.perch !== false) perch(ctx, g.perchY ?? 236);
  g.before?.(ctx, g);
  const t = { color: g.wing ?? body, len: 64, w: 22, angle: 2.45, shape: "fan", ...(g.tail || {}) };
  const rx = g.tx ?? g.cx - Math.cos(g.rot) * g.bw * 0.75, ry = g.ty ?? g.cy - Math.sin(g.rot) * g.bw * 0.75;
  const dx = Math.cos(t.angle), dy = Math.sin(t.angle), px = -dy, py = dx, b = 8;
  const tipx = rx + dx * t.len, tipy = ry + dy * t.len;
  path(ctx, t.shape === "pointed"
    ? [[rx + px * b, ry + py * b], [tipx, tipy], [rx - px * b, ry - py * b]]
    : [[rx + px * b, ry + py * b], [tipx + px * t.w / 2, tipy + py * t.w / 2], [tipx - px * t.w / 2, tipy - py * t.w / 2], [rx - px * b, ry - py * b]]);
  fill(ctx, t.color);
  g.tailBase = [rx, ry]; g.tailTip = [tipx, tipy]; g.tailDir = [dx, dy];
  g.afterTail?.(ctx, g);
  ellipse(ctx, g.cx, g.cy, g.bw, g.bh, g.rot, body);
  if (g.belly) ellipse(ctx, g.cx + 10, g.cy + 10, g.bw * (g.bellyW ?? 0.62), g.bh * (g.bellyH ?? 0.66), g.rot, g.belly, false);
  if (g.wing) ellipse(ctx, g.cx - 10, g.cy - 2, g.bw * 0.66, g.bh * 0.72, g.rot, g.wing);
  g.wx = g.cx - 10; g.wy = g.cy - 2;
  g.afterBody?.(ctx, g);
  g.beforeHead?.(ctx, g);
  circle(ctx, g.hx, g.hy, g.hr, head);
  g.ex = g.hx + g.hr * 0.36; g.ey = g.hy - g.hr * 0.22;
  g.onHead?.(ctx, g);
  const bk = { type: "cone", color: "#e8b040", len: 18, dy: 3, ...(g.beak || {}) };
  g.bx = g.hx + g.hr * 0.88; g.by = g.hy + bk.dy;
  beak(ctx, bk.type, g.bx, g.by, bk.len, bk.color);
  const er = g.eyeR ?? 4.2;
  if (g.eyeRing) circle(ctx, g.ex, g.ey, er + 2.6, g.eyeRing, false);
  eye(ctx, g.ex, g.ey, er, g.eyeColor ?? "#111");
  if (g.feet !== false) feet(ctx, g.feetX ?? [g.cx - 8, g.cx + 12], g.perchY ?? 236, g.legs ?? "#8a6a5a");
  g.after?.(ctx, g);
  return g;
}
