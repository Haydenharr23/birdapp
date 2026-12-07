// The custom background colour picker (a supporter perk, opened from Settings).
// A real HTML pop-up over the game: a colour wheel (hue around the edge,
// paler towards the middle), a brightness slider and a hex code box. Every
// change calls onChange(hex) so the background can preview it live.

const hex2 = (n) => Math.round(n).toString(16).padStart(2, "0");
export const rgbToHex = ({ r, g, b }) => `#${hex2(r)}${hex2(g)}${hex2(b)}`;

/** "#a1b2c3", "a1b2c3" or "#abc" → "#a1b2c3", or null if it isn't a colour. */
export function normalizeHex(text) {
  let s = String(text ?? "").trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(s)) s = s.split("").map((c) => c + c).join("");
  return /^[0-9a-f]{6}$/.test(s) ? `#${s}` : null;
}

function hsvToRgb(h, s, v) {
  const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return { r: f(5) * 255, g: f(3) * 255, b: f(1) * 255 };
}

function hexToHsv(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: max ? d / max : 0, v: max };
}

/**
 * Open the picker. `start` is a hex colour. onChange(hex) fires on every
 * change; onDone(hex) when they tap Use this colour; onCancel() otherwise.
 */
export function openColorPicker({ start = "#f6ecd2", onChange, onDone, onCancel }) {
  if (document.getElementById("color-picker")) return;
  let { h, s, v } = hexToHsv(normalizeHex(start) ?? "#f6ecd2");

  const wrap = document.createElement("div");
  wrap.id = "color-picker";
  Object.assign(wrap.style, { position: "fixed", inset: "0", zIndex: "10000", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.35)", fontFamily: "system-ui, sans-serif" });
  const box = document.createElement("div");
  Object.assign(box.style, { background: "#fbf8f2", border: "3px solid #000", borderRadius: "18px", padding: "18px", width: "290px", textAlign: "center", color: "#3d3529" });
  box.innerHTML = `<div style="font-size:21px;font-weight:bold;margin-bottom:10px">🎨 Your own color</div>`;

  // the wheel
  const SIZE = 220, R = SIZE / 2;
  const holder = document.createElement("div");
  Object.assign(holder.style, { position: "relative", width: `${SIZE}px`, height: `${SIZE}px`, margin: "0 auto", touchAction: "none" });
  const wheel = document.createElement("canvas");
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  wheel.width = wheel.height = SIZE * dpr;
  Object.assign(wheel.style, { width: `${SIZE}px`, height: `${SIZE}px`, borderRadius: "50%", border: "2px solid #3d3529", boxSizing: "border-box" });
  const dot = document.createElement("div");
  Object.assign(dot.style, { position: "absolute", width: "18px", height: "18px", marginLeft: "-9px", marginTop: "-9px", borderRadius: "50%", border: "3px solid #fff", boxShadow: "0 0 0 2px #000", pointerEvents: "none" });
  holder.append(wheel, dot);

  const drawWheel = () => {
    const ctx = wheel.getContext("2d");
    const img = ctx.createImageData(wheel.width, wheel.height);
    const rr = wheel.width / 2;
    for (let y = 0; y < wheel.height; y++) {
      for (let x = 0; x < wheel.width; x++) {
        const dx = x - rr, dy = y - rr, d = Math.hypot(dx, dy) / rr;
        if (d > 1) continue;
        const c = hsvToRgb((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, d, v);
        const i = (y * wheel.width + x) * 4;
        img.data[i] = c.r; img.data[i + 1] = c.g; img.data[i + 2] = c.b; img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  };

  // brightness
  const slider = document.createElement("input");
  Object.assign(slider, { type: "range", min: "0", max: "100", value: String(Math.round(v * 100)) });
  Object.assign(slider.style, { width: "100%", margin: "14px 0 4px", accentColor: "#3a3226" });
  const sliderLabel = document.createElement("div");
  Object.assign(sliderLabel.style, { fontSize: "12px", marginBottom: "10px" });
  sliderLabel.textContent = "Brightness";

  // hex code + a preview swatch
  const field = document.createElement("div");
  Object.assign(field.style, { display: "flex", alignItems: "center", gap: "10px" });
  const swatch = document.createElement("div");
  Object.assign(swatch.style, { width: "44px", height: "44px", borderRadius: "10px", border: "2px solid #3d3529", flex: "none" });
  const input = document.createElement("input");
  Object.assign(input, { type: "text", autocomplete: "off", autocapitalize: "characters", spellcheck: false, maxLength: 7, placeholder: "#F6ECD2" });
  Object.assign(input.style, { flex: "1", minWidth: "0", fontSize: "20px", fontFamily: "ui-monospace, Menlo, monospace", padding: "9px 10px", border: "2px solid #3d3529", borderRadius: "10px", background: "#fff", outline: "none", userSelect: "text", webkitUserSelect: "text" });
  field.append(swatch, input);
  const msg = document.createElement("div");
  Object.assign(msg.style, { fontSize: "12px", minHeight: "16px", marginTop: "6px", fontWeight: "bold" });

  const btn = (label, primary) => {
    const b = document.createElement("button");
    b.textContent = label;
    Object.assign(b.style, { flex: "1", fontSize: "16px", fontWeight: "bold", padding: "12px 0", borderRadius: "12px", border: "2px solid #000", background: primary ? "#f2d16b" : "#3a3226", color: primary ? "#1d1a14" : "#f3ead8" });
    return b;
  };
  const cancel = btn("Cancel", false);
  const done = btn("Use this color", true);
  const row = document.createElement("div");
  Object.assign(row.style, { display: "flex", gap: "10px", marginTop: "8px" });
  row.append(cancel, done);

  box.append(holder, slider, sliderLabel, field, msg, row);
  wrap.append(box);
  document.body.append(wrap);

  const current = () => rgbToHex(hsvToRgb(h, s, v));
  /** Move the dot, the swatch and (unless they're typing in it) the hex box to the current colour. */
  const show = (fromTyping = false) => {
    const a = (h * Math.PI) / 180;
    dot.style.left = `${R + Math.cos(a) * s * R}px`;
    dot.style.top = `${R + Math.sin(a) * s * R}px`;
    const hex = current();
    dot.style.background = hex;
    swatch.style.background = hex;
    if (!fromTyping) input.value = hex.toUpperCase();
    msg.textContent = "";
    onChange?.(hex);
  };

  const pick = (e) => {
    const rect = wheel.getBoundingClientRect();
    const dx = e.clientX - rect.left - R, dy = e.clientY - rect.top - R;
    h = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
    s = Math.min(1, Math.hypot(dx, dy) / R);
    show();
  };
  holder.addEventListener("pointerdown", (e) => { holder.setPointerCapture(e.pointerId); pick(e); });
  holder.addEventListener("pointermove", (e) => { if (holder.hasPointerCapture(e.pointerId)) pick(e); });
  slider.addEventListener("input", () => { v = Number(slider.value) / 100; drawWheel(); show(); });
  input.addEventListener("input", () => {
    const hex = normalizeHex(input.value);
    if (!hex) { msg.textContent = input.value.replace("#", "").length >= 6 ? "That isn't a hex color (try #A1B2C3)" : ""; return; }
    ({ h, s, v } = hexToHsv(hex));
    slider.value = String(Math.round(v * 100));
    drawWheel(); show(true);
  });

  const close = () => wrap.remove();
  cancel.addEventListener("click", () => { close(); onCancel?.(); });
  done.addEventListener("click", () => { close(); onDone?.(current()); });

  drawWheel();
  show();
}
