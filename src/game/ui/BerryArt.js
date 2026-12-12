// The strawberry picture — Baldnary's berries and Nesting's wild strawberry tile.

/** A 96×110 "berry" texture (drawn once). */
export function buildBerryTexture(scene) {
  if (scene.textures.exists("berry")) return;
  const tex = scene.textures.createCanvas("berry", 96, 110);
  const ctx = tex.getContext();
  ctx.beginPath();
  ctx.moveTo(48, 104); ctx.bezierCurveTo(6, 70, 4, 30, 30, 26); ctx.bezierCurveTo(40, 24, 56, 24, 66, 26); ctx.bezierCurveTo(92, 30, 90, 70, 48, 104);
  const g = ctx.createRadialGradient(36, 44, 4, 48, 60, 56);
  g.addColorStop(0, "#ff6a6a"); g.addColorStop(1, "#c4121a");
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = "rgba(40,10,10,.9)"; ctx.stroke();
  ctx.fillStyle = "#ffe68a";
  for (let i = 0; i < 16; i++) { const x = 22 + (i % 4) * 16 + (Math.floor(i / 4) % 2) * 8, y = 40 + Math.floor(i / 4) * 14; if (Math.abs(x - 48) < 40 - (y - 40) * 0.5) { ctx.beginPath(); ctx.ellipse(x, y, 2, 3.5, 0, 0, Math.PI * 2); ctx.fill(); } }
  ctx.fillStyle = "#4ab85a"; ctx.strokeStyle = "#1e4a22"; ctx.lineWidth = 3;
  for (const a of [-0.9, -0.3, 0.3, 0.9]) { ctx.beginPath(); ctx.ellipse(48 + Math.sin(a) * 18, 24 - Math.cos(a) * 4, 14, 6, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = "#3a7a2a"; ctx.fillRect(45, 4, 6, 18);
  tex.refresh();
}

/**
 * A square Nesting tile with the strawberry on it (key "piece-berry").
 * dir: a map with its own strawberry ("music", "castle": nest-building/<dir>/strawberry.png) → "piece-berry-<dir>".
 */
export function buildBerryTile(scene, dir = "") {
  const picture = dir && dir !== "forest" && scene.textures.exists(`${dir}/strawberry`) ? `${dir}/strawberry` : "strawberry-tile";
  const key = picture === "strawberry-tile" ? "piece-berry" : `piece-berry-${dir}`;
  if (scene.textures.exists(key)) return key;
  buildBerryTexture(scene);
  const size = 128;
  const tex = scene.textures.createCanvas(key, size, size);
  const ctx = tex.getContext();
  const r = 18, b = 5;
  ctx.beginPath();
  ctx.moveTo(r + b, b); ctx.arcTo(size - b, b, size - b, size - b, r); ctx.arcTo(size - b, size - b, b, size - b, r);
  ctx.arcTo(b, size - b, b, b, r); ctx.arcTo(b, b, size - b, b, r); ctx.closePath();
  if (scene.textures.exists(picture)) {
    // the strawberry picture (public/assets/images/nest-building/strawberry.png), clipped to the tile
    ctx.save(); ctx.clip();
    ctx.drawImage(scene.textures.get(picture).getSourceImage(), 0, 0, size, size);
    ctx.restore();
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, "#ffe3ec"); g.addColorStop(1, "#ffb3c8");
    ctx.fillStyle = g; ctx.fill();
    ctx.drawImage(scene.textures.get("berry").getSourceImage(), 22, 12, 84, 96);
  }
  ctx.lineWidth = b; ctx.strokeStyle = "rgba(20, 16, 10, 0.85)"; ctx.stroke();
  tex.refresh();
  return key;
}
