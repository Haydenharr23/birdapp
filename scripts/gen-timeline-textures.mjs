// A Tear Through Timelines' official textures: the rift, the pedestals, and
// every prop, obstacle, item and vehicle in the ten timelines (not the bird
// skins, the monsters and characters, or the artifacts: those get real art).
// Drawn as SVG in one style (bold dark outlines like the rest of the game,
// flat colours, a soft highlight) into TIMELINES/Assets/Textures/, which
// TIMELINES/RiftArt.js loads in place of the emoji placeholders.
//
//   node scripts/gen-timeline-textures.mjs
//
// A PNG with the same name dropped into TIMELINES/Assets/ (then `npm run skins`) still wins over these.

import { mkdirSync, writeFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const OUT = "TIMELINES/Assets/Textures";
const INK = "#1d1a14";
const S = 8; // outline width (the textures are drawn at 256 px)
const o = (w = S) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
let gid = 0;
/** a vertical gradient fill: returns [defs, fill] */
const grad = (a, b, x2 = 0, y2 = 1) => { const id = `g${gid++}`; return [`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`, `url(#${id})`]; };
const radial = (a, b) => { const id = `g${gid++}`; return [`<radialGradient id="${id}" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`, `url(#${id})`]; };
const shine = (cx, cy, rx, ry, rot = -30) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".45" transform="rotate(${rot} ${cx} ${cy})"/>`;

/** One texture: an SVG `w` × `h`. body(defs) returns the shapes; defs are gradients made while drawing. */
function svg(w, h, parts, { flat = false } = {}) {
  const defs = [];
  const fill = (g) => { defs.push(g[0]); return g[1]; };
  const body = parts(fill);
  // depth on every texture: a soft drop shadow, shading that rounds each shape off toward the
  // bottom right, and a glossy rim light from the top left
  const fx = `<filter id="fx" x="-8%" y="-8%" width="116%" height="122%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="soft"/>
    <feDiffuseLighting in="soft" surfaceScale="6" diffuseConstant="1" lighting-color="#fff" result="diff"><feDistantLight azimuth="225" elevation="52"/></feDiffuseLighting>
    <feComposite in="SourceGraphic" in2="diff" operator="arithmetic" k1="0.78" k2="0.3" k3="0" k4="0" result="lit"/>
    <feSpecularLighting in="soft" surfaceScale="5" specularConstant="0.75" specularExponent="22" lighting-color="#fff" result="spec"><feDistantLight azimuth="225" elevation="40"/></feSpecularLighting>
    <feComposite in="spec" in2="SourceAlpha" operator="in" result="gloss"/>
    <feComposite in="lit" in2="gloss" operator="arithmetic" k1="0" k2="1" k3="0.55" k4="0" result="shaded"/>
    <feComposite in="shaded" in2="SourceAlpha" operator="in" result="body"/>
    <feOffset in="SourceAlpha" dx="3" dy="7" result="off"/><feGaussianBlur in="off" stdDeviation="5" result="blurOff"/>
    <feColorMatrix in="blurOff" type="matrix" values="0 0 0 0 0.08  0 0 0 0 0.05  0 0 0 0 0.12  0 0 0 0.42 0" result="shadow"/>
    <feMerge><feMergeNode in="shadow"/><feMergeNode in="body"/></feMerge>
  </filter>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs.join("")}${fx}</defs>${flat ? body : `<g filter="url(#fx)">${body}</g>`}</svg>`;
}
const T = {};
const add = (name, parts, w = 256, h = 256, opts) => { T[name] = svg(w, h, parts, opts); };

// ---------------------------------------------------------------- the hub

add("rift", (f) => {
  // a jagged tear in reality: a white glow (tinted per timeline), a dark swirling inside, sparks
  const glow = f(radial("#ffffff", "rgba(255,255,255,0)"));
  const inside = f(radial("#4a3a66", "#0a0614"));
  const pts = [];
  for (let k = 0; k < 22; k++) {
    const t = (k / 22) * Math.PI * 2, j = k % 2 ? 0.66 : 1;
    pts.push(`${(96 + Math.cos(t) * 46 * j).toFixed(1)},${(132 + Math.sin(t) * 104 * (k % 2 ? 0.84 : 1)).toFixed(1)}`);
  }
  const swirl = [0, 1, 2].map((k) => `<path d="M96 ${92 + k * 28} q ${18 - k * 6} 18 0 36 q -${16 - k * 4} 14 0 30" fill="none" stroke="#c8b8ff" stroke-width="4" opacity="${0.55 - k * 0.12}"/>`).join("");
  const sparks = [[40, 60, 5], [156, 80, 4], [30, 190, 4], [160, 210, 6], [70, 24, 3], [128, 248, 3], [20, 120, 3], [176, 140, 4]]
    .map(([x, y, r]) => `<path d="M${x} ${y - r * 2} L${x + r * 0.6} ${y - r * 0.6} L${x + r * 2} ${y} L${x + r * 0.6} ${y + r * 0.6} L${x} ${y + r * 2} L${x - r * 0.6} ${y + r * 0.6} L${x - r * 2} ${y} L${x - r * 0.6} ${y - r * 0.6}Z" fill="#fff"/>`).join("");
  return `<ellipse cx="96" cy="132" rx="94" ry="130" fill="${glow}"/><ellipse cx="96" cy="132" rx="64" ry="116" fill="${glow}"/>
  <polygon points="${pts.join(" ")}" fill="${inside}" stroke="#ffffff" stroke-width="6" stroke-linejoin="round"/>${swirl}${sparks}`;
}, 192, 264, { flat: true }); // (a glow: no shading)

add("pedestal", (f) => {
  const stone = f(grad("#6a6280", "#3a3448", 1, 0));
  return `<ellipse cx="128" cy="236" rx="96" ry="14" fill="#000" opacity=".35"/>
  <rect x="44" y="40" width="168" height="34" rx="6" fill="#7a7290" ${o()}/>
  <rect x="70" y="74" width="116" height="122" fill="${stone}" ${o()}/>
  <path d="M96 80 V190 M128 80 V190 M160 80 V190" stroke="${INK}" stroke-width="4" opacity=".35"/>
  <rect x="50" y="196" width="156" height="32" rx="6" fill="#5a5270" ${o()}/>
  <path d="M60 56 H196" stroke="#fff" stroke-width="5" opacity=".3"/>
  <path d="M128 112 l12 16 -12 16 -12 -16z" fill="#c8a8ff" ${o(4)}/>`;
});

add("window", (f) => {
  const sky = f(grad("#1a1048", "#4a2a7a"));
  return `<path d="M48 236 V112 a80 80 0 0 1 160 0 V236z" fill="${sky}" ${o(10)}/>
  <circle cx="100" cy="120" r="4" fill="#fff"/><circle cx="160" cy="90" r="3" fill="#fff"/><circle cx="140" cy="170" r="3" fill="#fff"/><circle cx="84" cy="190" r="2.5" fill="#fff"/>
  <path d="M128 36 V236 M48 150 H208" stroke="${INK}" stroke-width="8"/>
  <path d="M60 112 a68 68 0 0 1 40 -62" stroke="#fff" stroke-width="6" fill="none" opacity=".35"/>`;
});

// ---------------------------------------------------------------- scenery props

add("palm", (f) => {
  const trunk = f(grad("#b07a40", "#7a4e24", 1, 0));
  const leaf = (d, c) => `<path d="${d}" fill="${c}" ${o(6)}/>`;
  return `<path d="M120 240 C116 190 118 150 134 100 L150 104 C138 150 138 190 144 240z" fill="${trunk}" ${o()}/>
  <path d="M124 200 h20 M126 168 h18 M130 136 h16" stroke="${INK}" stroke-width="4"/>
  ${leaf("M142 96 C110 60 60 66 30 100 C70 86 104 92 142 96z", "#4cae4c")}
  ${leaf("M142 96 C170 56 220 60 240 96 C206 84 176 88 142 96z", "#5cc05c")}
  ${leaf("M142 96 C120 40 140 20 168 18 C150 44 148 70 142 96z", "#3e9a3e")}
  ${leaf("M142 96 C100 100 66 130 58 168 C86 136 110 116 142 96z", "#46a846")}
  ${leaf("M142 96 C182 104 214 130 222 166 C192 136 170 118 142 96z", "#3e9a3e")}
  <circle cx="132" cy="104" r="10" fill="#8a5a2a" ${o(5)}/><circle cx="152" cy="106" r="10" fill="#8a5a2a" ${o(5)}/>`;
});

add("camel", (f) => {
  const fur = f(grad("#e8c080", "#c89650"));
  return `<path d="M54 150 C56 104 86 90 104 112 C116 72 150 72 160 110 C176 96 196 104 196 128 L214 92 C218 80 238 80 240 94 L242 112 L224 118 L210 150 C206 176 186 184 160 184 L80 184 C62 184 52 170 54 150z" fill="${fur}" ${o()}/>
  <path d="M74 182 V236 M98 184 V236 M152 184 V236 M178 182 V236" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>
  <path d="M74 182 V236 M98 184 V236 M152 184 V236 M178 182 V236" stroke="#d8aa66" stroke-width="7" stroke-linecap="round"/>
  <circle cx="226" cy="96" r="4" fill="${INK}"/>
  <path d="M100 116 C110 96 120 92 128 98" stroke="#fff" stroke-width="5" fill="none" opacity=".4"/>
  <path d="M54 146 C40 150 36 166 42 178" stroke="${INK}" stroke-width="6" fill="none"/>`;
});

add("dunes", (f) => {
  const a = f(grad("#f8d890", "#e0a850")), b = f(grad("#f0c070", "#c88a3a"));
  return `<path d="M8 220 C50 130 110 110 160 160 C190 130 230 140 248 170 V236 H8z" fill="${a}" ${o()}/>
  <path d="M8 236 C60 170 130 168 196 200 C220 190 240 196 248 204 V236z" fill="${b}" ${o()}/>
  <path d="M70 150 C90 136 112 136 128 146" stroke="#fff" stroke-width="5" fill="none" opacity=".45"/>`;
});

add("haunted-house", (f) => {
  const wall = f(grad("#5a4a7a", "#3a2a52"));
  return `<path d="M58 236 V124 L128 52 L198 124 V236z" fill="${wall}" ${o()}/>
  <path d="M40 130 L128 40 L216 130" fill="none" ${o(12)}/><path d="M40 130 L128 40 L216 130" fill="none" stroke="#2a1e3a" stroke-width="5"/>
  <rect x="160" y="64" width="22" height="44" fill="#4a3a62" ${o(6)}/>
  <rect x="80" y="140" width="34" height="34" fill="#ffe680" ${o(6)}/><rect x="142" y="140" width="34" height="34" fill="#ffe680" ${o(6)}/>
  <path d="M97 140 V174 M80 157 H114 M159 140 V174 M142 157 H176" stroke="${INK}" stroke-width="4"/>
  <path d="M112 236 V196 a16 16 0 0 1 32 0 V236" fill="#2a1e3a" ${o(6)}/>
  <circle cx="128" cy="104" r="12" fill="#ffe680" ${o(5)}/>
  <path d="M58 200 L80 190 M198 180 L176 188" stroke="${INK}" stroke-width="4"/>`;
});

add("bat", () => `<path d="M128 112 C110 70 70 66 22 92 C44 100 50 116 46 132 C64 120 80 124 88 140 C100 126 116 124 128 136 C140 124 156 126 168 140 C176 124 192 120 210 132 C206 116 212 100 234 92 C186 66 146 70 128 112z" fill="#4a3a6a" ${o()}/>
  <ellipse cx="128" cy="124" rx="20" ry="26" fill="#3a2a52" ${o(6)}/>
  <path d="M114 102 L110 82 L122 98 M142 102 L146 82 L134 98" fill="#3a2a52" ${o(5)}/>
  <circle cx="120" cy="116" r="4" fill="#ff6a6a"/><circle cx="136" cy="116" r="4" fill="#ff6a6a"/>
  <path d="M122 132 l3 6 3 -6 3 6 3 -6" stroke="#fff" stroke-width="3" fill="none"/>`);

add("web", () => {
  const spokes = Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; return `M128 128 L${(128 + Math.cos(a) * 116).toFixed(1)} ${(128 + Math.sin(a) * 116).toFixed(1)}`; }).join(" ");
  const ring = (r) => `<path d="${Array.from({ length: 9 }, (_, k) => { const a = (k / 8) * Math.PI * 2; const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; return `${k ? "Q" + (128 + Math.cos(a - Math.PI / 8) * r * 0.86).toFixed(1) + " " + (128 + Math.sin(a - Math.PI / 8) * r * 0.86).toFixed(1) + " " : "M"}${x.toFixed(1)} ${y.toFixed(1)}`; }).join(" ")}" fill="none" stroke="#e8e8f8" stroke-width="5"/>`;
  return `<path d="${spokes}" stroke="${INK}" stroke-width="10"/><path d="${spokes}" stroke="#e8e8f8" stroke-width="5"/>${[30, 58, 86, 112].map(ring).join("")}
  <circle cx="176" cy="96" r="10" fill="#2a2a3a" ${o(4)}/>`;
});

add("mirror", (f) => {
  const glass = f(grad("#e8f4ff", "#9ab8e8", 1, 1));
  return `<ellipse cx="128" cy="124" rx="78" ry="104" fill="#d8b050" ${o()}/>
  <ellipse cx="128" cy="124" rx="60" ry="86" fill="${glass}" ${o(5)}/>
  <path d="M98 70 L84 120 M114 64 L92 150" stroke="#fff" stroke-width="8" opacity=".7" stroke-linecap="round"/>
  <path d="M98 226 L128 246 L158 226" fill="#d8b050" ${o(6)}/>
  <circle cx="128" cy="22" r="10" fill="#e84a6a" ${o(5)}/>`;
});

add("sparkle", () => `<path d="M128 18 C136 92 164 120 238 128 C164 136 136 164 128 238 C120 164 92 136 18 128 C92 120 120 92 128 18z" fill="#ffe680" ${o()}/>
  <path d="M200 40 C203 60 210 66 228 70 C210 74 203 80 200 100 C197 80 190 74 172 70 C190 66 197 60 200 40z" fill="#fff6c8" ${o(5)}/>
  <path d="M128 60 C132 104 148 120 190 128" stroke="#fff" stroke-width="7" fill="none" opacity=".6"/>`);

add("crystal", (f) => {
  const a = f(grad("#9ad8ff", "#3a7ad8", 1, 1));
  return `<path d="M128 14 L200 80 L180 214 L128 244 L76 214 L56 80z" fill="${a}" ${o()}/>
  <path d="M128 14 L128 244 M56 80 L128 110 L200 80 M76 214 L128 110 L180 214" stroke="${INK}" stroke-width="4" fill="none" opacity=".55"/>
  <path d="M92 70 L80 150" stroke="#fff" stroke-width="9" opacity=".6" stroke-linecap="round"/>`;
});

add("temple", (f) => {
  const stone = f(grad("#fbf4e4", "#d8ccb0"));
  const col = (x) => `<rect x="${x}" y="98" width="24" height="108" fill="${stone}" ${o(6)}/><path d="M${x + 8} 104 V200 M${x + 16} 104 V200" stroke="${INK}" stroke-width="2.5" opacity=".4"/>`;
  return `<path d="M24 92 L128 28 L232 92z" fill="${stone}" ${o()}/><rect x="32" y="86" width="192" height="16" fill="#efe6d0" ${o(6)}/>
  ${[44, 92, 140, 188].map(col).join("")}<rect x="24" y="206" width="208" height="20" fill="#e8dcc0" ${o(6)}/><rect x="14" y="224" width="228" height="18" fill="#d8ccb0" ${o(6)}/>
  <circle cx="128" cy="70" r="10" fill="#d8b050" ${o(4)}/>`;
});

add("pillar", (f) => {
  const stone = f(grad("#fbf4e4", "#cfc2a4", 1, 0));
  return `<rect x="70" y="20" width="116" height="28" rx="4" fill="#efe6d0" ${o()}/><rect x="84" y="48" width="88" height="164" fill="${stone}" ${o()}/>
  <path d="M104 56 V206 M128 56 V206 M152 56 V206" stroke="${INK}" stroke-width="4" opacity=".4"/>
  <rect x="62" y="212" width="132" height="30" rx="4" fill="#e0d4b8" ${o()}/>`;
});

add("fountain", (f) => {
  const stone = f(grad("#f4ecdc", "#c8bca0")), water = f(grad("#bfe8ff", "#4ab0ff"));
  return `<path d="M128 112 C92 60 64 90 52 150 M128 112 C164 60 192 90 204 150 M128 112 V40" stroke="${water}" stroke-width="12" fill="none" stroke-linecap="round"/>
  <path d="M128 112 C92 60 64 90 52 150 M128 112 C164 60 192 90 204 150" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>
  <circle cx="128" cy="36" r="10" fill="${water}" ${o(4)}/>
  <rect x="110" y="104" width="36" height="70" fill="${stone}" ${o(6)}/>
  <path d="M28 168 H228 L212 232 H44z" fill="${stone}" ${o()}/><path d="M40 168 H216 L208 186 H48z" fill="${water}" ${o(5)}/>`;
});

add("amphora", (f) => {
  const clay = f(grad("#e8884a", "#a84e1e", 1, 0));
  return `<path d="M104 30 H152 V54 C200 76 210 150 172 212 L160 236 H96 L84 212 C46 150 56 76 104 54z" fill="${clay}" ${o()}/>
  <path d="M104 64 C70 60 64 96 84 112 M152 64 C186 60 192 96 172 112" stroke="${INK}" stroke-width="8" fill="none"/>
  <path d="M66 130 H190 M72 160 H184" stroke="${INK}" stroke-width="12"/><path d="M80 145 l12 -8 12 8 12 -8 12 8 12 -8 12 8 12 -8 12 8" stroke="${INK}" stroke-width="5" fill="none"/>
  <path d="M86 90 C80 120 84 150 92 180" stroke="#fff" stroke-width="7" fill="none" opacity=".4"/>`;
});

add("volcano", (f) => {
  const rock = f(grad("#8a5a3a", "#4a2e1e"));
  return `<path d="M36 70 C30 40 60 24 80 40 C90 14 130 16 134 44 C150 30 176 40 170 64" fill="#c8c0c8" ${o(6)}/>
  <path d="M10 240 L96 92 H160 L246 240z" fill="${rock}" ${o()}/>
  <path d="M96 92 C112 104 144 104 160 92 L150 130 C140 120 128 140 118 124 C110 140 104 120 100 116z" fill="#ff7a2a" ${o(5)}/>
  <path d="M116 120 L104 190 L122 160 L120 220" stroke="#ff9a3a" stroke-width="8" fill="none" stroke-linecap="round"/>
  <path d="M60 200 L90 150" stroke="#fff" stroke-width="5" opacity=".25"/>`;
});

add("fern", () => {
  const frond = (rot, c) => `<g transform="rotate(${rot} 128 230)"><path d="M128 230 C126 160 130 100 128 40" stroke="${INK}" stroke-width="9" fill="none"/>${Array.from({ length: 8 }, (_, k) => { const y = 200 - k * 20, l = 34 - k * 3; return `<path d="M128 ${y} C${128 - l} ${y - 4} ${128 - l * 1.3} ${y - 16} ${128 - l * 1.2} ${y - 20} C${128 - l * 0.6} ${y - 18} 130 ${y - 10} 128 ${y}z M128 ${y} C${128 + l} ${y - 4} ${128 + l * 1.3} ${y - 16} ${128 + l * 1.2} ${y - 20} C${128 + l * 0.6} ${y - 18} 126 ${y - 10} 128 ${y}z" fill="${c}" ${o(3)}/>`; }).join("")}</g>`;
  return frond(-34, "#3e9a3e") + frond(30, "#46a846") + frond(0, "#5cc05c");
});

add("mountain", (f) => {
  const rock = f(grad("#9aa8c0", "#5a6880"));
  return `<path d="M6 236 L92 60 L136 140 L170 92 L250 236z" fill="${rock}" ${o()}/>
  <path d="M92 60 L118 112 L104 104 L92 120 L80 102 L66 114z M170 92 L192 132 L178 126 L168 138 L158 124 L148 130z" fill="#ffffff" ${o(5)}/>`;
});

add("snowflake", () => {
  const arm = (a) => `<g transform="rotate(${a} 128 128)"><path d="M128 128 V22 M128 64 L104 44 M128 64 L152 44 M128 96 L110 82 M128 96 L146 82" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M128 128 V22 M128 64 L104 44 M128 64 L152 44 M128 96 L110 82 M128 96 L146 82" fill="none" stroke="#bfefff" stroke-width="8" stroke-linecap="round"/></g>`;
  return [0, 60, 120, 180, 240, 300].map(arm).join("") + `<circle cx="128" cy="128" r="16" fill="#e8f8ff" ${o(5)}/>`;
});

add("ice-block", (f) => {
  const a = f(grad("#e8f8ff", "#9ad8f8", 1, 1));
  return `<path d="M48 82 L128 46 L208 82 V184 L128 222 L48 184z" fill="${a}" ${o()}/>
  <path d="M48 82 L128 118 L208 82 M128 118 V222" stroke="${INK}" stroke-width="5" fill="none"/>
  <path d="M66 104 L66 160 M84 112 L84 140" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/>
  <path d="M150 140 L170 160 L160 176" stroke="#7ab8e0" stroke-width="4" fill="none"/>`;
});

add("icicle", (f) => {
  const a = f(grad("#ffffff", "#8ad0f8"));
  return `<path d="M30 30 H226 V52 H30z" fill="#e8f6ff" ${o()}/>
  <path d="M44 52 L64 210 L84 52 M98 52 L124 244 L150 52 M164 52 L182 176 L200 52" fill="${a}" ${o(6)}/>
  <path d="M112 64 L122 170" stroke="#fff" stroke-width="5" opacity=".8"/>`;
});

add("fish", (f) => {
  const a = f(grad("#ffb04a", "#ff6a2a"));
  return `<path d="M30 128 C60 70 150 64 196 128 C150 192 60 186 30 128z" fill="${a}" ${o()}/>
  <path d="M190 128 L240 86 L232 128 L240 170z" fill="#ff8a3a" ${o()}/>
  <path d="M110 76 C120 56 150 56 160 84" fill="#ff8a3a" ${o(6)}/>
  <circle cx="72" cy="118" r="11" fill="#fff" ${o(4)}/><circle cx="70" cy="118" r="5" fill="${INK}"/>
  <path d="M104 96 V160 M136 92 V164" stroke="#fff" stroke-width="8" opacity=".7"/>`;
});

add("umbrella", () => `<path d="M128 70 V236" stroke="${INK}" stroke-width="12"/><path d="M128 70 V236" stroke="#f4f0e8" stroke-width="5"/>
  <path d="M18 120 C30 60 80 30 128 30 C176 30 226 60 238 120 C220 108 204 108 186 120 C168 108 146 108 128 120 C110 108 88 108 70 120 C52 108 36 108 18 120z" fill="#ff5a6a" ${o()}/>
  <path d="M70 120 C78 70 100 40 128 30 C156 40 178 70 186 120 C168 108 146 108 128 120 C110 108 88 108 70 120z" fill="#ffffff" ${o(5)}/>
  <path d="M128 30 C140 60 140 90 128 120" fill="#ff5a6a" ${o(5)}/>`);

add("city", (f) => {
  const b = f(grad("#3a2a6a", "#1a1040"));
  const tower = (x, w, h, c) => `<rect x="${x}" y="${236 - h}" width="${w}" height="${h}" fill="${b}" ${o(6)}/>${Array.from({ length: Math.floor((h - 20) / 22) }, (_, k) => `<rect x="${x + 8}" y="${236 - h + 12 + k * 22}" width="${w - 16}" height="7" fill="${c}"/>`).join("")}`;
  return tower(20, 56, 150, "#ff7af0") + tower(150, 60, 120, "#ffe02a") + tower(84, 64, 210, "#2ae8ff") + `<path d="M116 26 V8" stroke="${INK}" stroke-width="6"/><circle cx="116" cy="8" r="6" fill="#ff2a4a"/>`;
});

add("dish", () => `<path d="M128 150 L96 236 H160z" fill="#8a8aa8" ${o()}/>
  <path d="M40 60 C40 140 120 190 196 150z" fill="#d8d8e8" ${o()}/><path d="M118 104 L170 50" stroke="${INK}" stroke-width="8"/><circle cx="174" cy="46" r="12" fill="#ff7af0" ${o(5)}/>
  <path d="M190 30 C210 34 222 46 226 66 M196 14 C226 20 240 40 242 70" stroke="#ff7af0" stroke-width="6" fill="none" stroke-linecap="round"/>`);

add("disk", () => `<path d="M36 36 H196 L220 60 V220 H36z" fill="#4a5ad8" ${o()}/><rect x="76" y="36" width="104" height="64" fill="#d8dce8" ${o(6)}/><rect x="146" y="46" width="22" height="44" fill="#4a5ad8"/>
  <rect x="64" y="132" width="128" height="88" fill="#fff" ${o(6)}/><path d="M80 156 H176 M80 178 H160 M80 200 H170" stroke="#ff7af0" stroke-width="5"/>`);

add("cottage", (f) => {
  const wall = f(grad("#fff4dc", "#e8d4ac"));
  return `<rect x="48" y="118" width="160" height="116" fill="${wall}" ${o()}/>
  <path d="M48 118 L208 234 M208 118 L48 234 M48 176 H208" stroke="#7a4e24" stroke-width="8" opacity=".85"/>
  <path d="M30 124 C60 60 90 40 128 36 C166 40 196 60 226 124z" fill="#e8b84a" ${o()}/><path d="M60 100 C90 80 166 80 196 100 M50 116 C90 98 166 98 206 116" stroke="#b07a20" stroke-width="5" fill="none"/>
  <rect x="108" y="180" width="40" height="54" fill="#8a5a2a" ${o(6)}/><rect x="66" y="140" width="30" height="28" fill="#9ad8ff" ${o(5)}/><rect x="160" y="140" width="30" height="28" fill="#9ad8ff" ${o(5)}/>`;
});

add("chicken", () => `<path d="M60 150 C50 100 90 70 130 92 C140 50 196 50 200 92 C206 120 190 150 196 170 C180 210 100 214 70 190 C40 196 30 170 60 150z" fill="#fffaf0" ${o()}/>
  <path d="M150 58 C150 40 166 36 170 50 C176 36 192 40 186 58" fill="#ff4a4a" ${o(5)}/><path d="M200 94 L226 104 L200 112z" fill="#ffb02a" ${o(5)}/><path d="M196 116 C204 126 196 136 190 130" fill="#ff4a4a" ${o(4)}/>
  <circle cx="180" cy="88" r="6" fill="${INK}"/><path d="M90 140 C110 160 140 160 156 144" stroke="${INK}" stroke-width="5" fill="none"/>
  <path d="M110 206 V236 M140 208 V236 M100 236 H120 M130 236 H150" stroke="#ffb02a" stroke-width="7" stroke-linecap="round"/>`);

add("wheat", () => {
  const stalk = (x, rot) => `<g transform="rotate(${rot} ${x} 240)"><path d="M${x} 240 V60" stroke="${INK}" stroke-width="9"/><path d="M${x} 240 V60" stroke="#c8902a" stroke-width="4"/>${Array.from({ length: 6 }, (_, k) => `<ellipse cx="${x - 12}" cy="${76 + k * 20}" rx="14" ry="8" fill="#f4c85a" ${o(4)} transform="rotate(-35 ${x - 12} ${76 + k * 20})"/><ellipse cx="${x + 12}" cy="${76 + k * 20}" rx="14" ry="8" fill="#f4c85a" ${o(4)} transform="rotate(35 ${x + 12} ${76 + k * 20})"/>`).join("")}<ellipse cx="${x}" cy="56" rx="8" ry="14" fill="#f4c85a" ${o(4)}/></g>`;
  return stalk(92, -14) + stalk(164, 14) + stalk(128, 0);
});

add("galaxy", (f) => {
  const a = f(radial("#ffffff", "#7a3ad8"));
  return `<circle cx="128" cy="128" r="110" fill="#1a0a3a" opacity=".0"/>
  <path d="M128 128 C128 70 200 70 210 120 C220 180 150 220 100 200 C40 176 40 90 100 60 C150 34 230 60 236 128" fill="none" stroke="#c88aff" stroke-width="18" stroke-linecap="round" opacity=".55"/>
  <path d="M128 128 C128 186 56 186 46 136 C36 76 106 36 156 56 C216 80 216 166 156 196 C106 222 26 196 20 128" fill="none" stroke="#7ad8ff" stroke-width="14" stroke-linecap="round" opacity=".5"/>
  <circle cx="128" cy="128" r="28" fill="${a}"/>
  ${[[60, 50], [200, 60], [210, 200], [50, 210], [170, 30], [30, 120]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff"/>`).join("")}`;
});

add("planet", (f) => {
  const a = f(grad("#ffb07a", "#d8507a", 1, 1));
  return `<ellipse cx="128" cy="140" rx="118" ry="34" fill="none" stroke="${INK}" stroke-width="22" transform="rotate(-16 128 128)"/>
  <ellipse cx="128" cy="140" rx="118" ry="34" fill="none" stroke="#ffe0a0" stroke-width="10" transform="rotate(-16 128 128)"/>
  <circle cx="128" cy="128" r="70" fill="${a}" ${o()}/><path d="M66 112 C100 126 160 124 194 108 M70 150 C110 160 160 160 190 146" stroke="#ffe0c8" stroke-width="7" fill="none" opacity=".6"/>
  <path d="M10 160 C40 176 90 182 130 180" stroke="#ffe0a0" stroke-width="10" fill="none" transform="rotate(-16 128 128)"/>
  ${shine(102, 90, 20, 10)}`;
});

add("candle", (f) => {
  const flame = f(radial("#fff6c8", "#ff8a2a"));
  return `<ellipse cx="128" cy="64" rx="44" ry="50" fill="#ffe680" opacity=".3"/>
  <path d="M128 20 C150 50 150 80 128 92 C106 80 106 50 128 20z" fill="${flame}" ${o(6)}/>
  <rect x="96" y="100" width="64" height="136" rx="6" fill="#f4eedc" ${o()}/><path d="M128 92 V102" stroke="${INK}" stroke-width="5"/>
  <path d="M96 116 C110 124 116 140 112 160 C122 140 124 120 160 116" fill="#fffaf0" ${o(4)}/><path d="M108 130 V220" stroke="#fff" stroke-width="7" opacity=".5"/>`;
});

// ---------------------------------------------------------------- obstacles

add("obelisk", (f) => {
  const s = f(grad("#f0d48a", "#c8a050", 1, 0));
  return `<path d="M102 46 L128 14 L154 46 L170 236 H86z" fill="${s}" ${o()}/>
  <path d="M118 70 h20 M114 100 h28 M122 86 v8 M112 130 h32 M120 150 l8 10 8 -10 M110 182 h36 M116 200 h24" stroke="#7a5a20" stroke-width="5" stroke-linecap="round"/>
  <path d="M102 46 H154" stroke="${INK}" stroke-width="5"/><path d="M104 60 L96 220" stroke="#fff" stroke-width="6" opacity=".35"/>`;
});

add("rock", (f) => {
  const s = f(grad("#a8a4b0", "#66626e", 1, 1));
  return `<path d="M30 200 C20 150 50 100 96 86 C120 50 176 52 196 92 C232 110 240 170 222 204 C200 232 60 236 30 200z" fill="${s}" ${o()}/>
  <path d="M110 100 L128 140 L170 146 M128 140 L116 190" stroke="${INK}" stroke-width="4" fill="none" opacity=".5"/>
  ${shine(92, 116, 24, 10)}`;
});

add("sandstorm", () => `<path d="M40 40 C100 24 180 26 220 44 C190 60 140 62 96 58 C140 70 190 76 196 92 C170 108 120 108 92 104 C130 118 168 126 160 142 C140 156 108 154 98 152 C124 168 140 184 128 196 C116 208 104 200 104 214 C112 226 120 232 116 240" fill="none" stroke="${INK}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M40 40 C100 24 180 26 220 44 C190 60 140 62 96 58 C140 70 190 76 196 92 C170 108 120 108 92 104 C130 118 168 126 160 142 C140 156 108 154 98 152 C124 168 140 184 128 196 C116 208 104 200 104 214 C112 226 120 232 116 240" fill="none" stroke="#e8c27a" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M70 40 C120 32 170 34 200 44" stroke="#fff6dc" stroke-width="5" fill="none"/>
  ${[[30, 100], [216, 130], [60, 170], [190, 190], [40, 220]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#d8a85a" ${o(4)}/>`).join("")}`);

add("trash-can", (f) => {
  const m = f(grad("#c8ccd8", "#7a8094", 1, 0));
  return `<path d="M60 82 H196 L182 236 H74z" fill="${m}" ${o()}/><path d="M96 98 L102 222 M128 98 V222 M160 98 L154 222" stroke="${INK}" stroke-width="5" opacity=".5"/>
  <path d="M48 64 H208 V84 H48z" fill="#9aa0b4" ${o()}/><path d="M106 64 C106 40 150 40 150 64" fill="none" ${o()}/>
  <path d="M84 230 C70 236 60 228 66 222" stroke="#6ae84a" stroke-width="7" fill="none"/>`;
});

add("crate", (f) => {
  const w = f(grad("#d8a868", "#a8743a"));
  return `<rect x="34" y="50" width="188" height="176" rx="6" fill="${w}" ${o()}/>
  <rect x="34" y="50" width="188" height="176" rx="6" fill="none" stroke="#7a4e24" stroke-width="18" opacity=".6"/>
  <path d="M48 64 L208 212 M208 64 L48 212" stroke="#7a4e24" stroke-width="14"/><rect x="34" y="50" width="188" height="176" rx="6" fill="none" ${o()}/>
  <circle cx="50" cy="66" r="4" fill="${INK}"/><circle cx="206" cy="66" r="4" fill="${INK}"/><circle cx="50" cy="210" r="4" fill="${INK}"/><circle cx="206" cy="210" r="4" fill="${INK}"/>`;
});

const shard = (name, pts, c1, c2) => add(name, (f) => { const g = f(grad(c1, c2, 1, 1)); return `<polygon points="${pts}" fill="${g}" ${o()}/><path d="M${pts.split(" ")[0].replace(",", " ")} L128 140" stroke="#fff" stroke-width="6" opacity=".6"/>`; });
shard("shard-a", "128,14 196,120 160,240 84,196 70,92", "#ffffff", "#d23a4a");
shard("shard-b", "60,30 210,70 180,170 120,236 48,150", "#e8e8ff", "#8a8ab8");

add("gem", (f) => {
  const g = f(grad("#c8f4ff", "#4ab0e8", 1, 1));
  return `<path d="M60 70 H196 L236 112 L128 236 L20 112z" fill="${g}" ${o()}/>
  <path d="M20 112 H236 M60 70 L92 112 L128 236 L164 112 L196 70 M92 112 L128 70 L164 112" stroke="${INK}" stroke-width="4" fill="none" opacity=".55"/>
  <path d="M72 84 L60 104" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`;
});

add("barrel", (f) => {
  const w = f(grad("#b07a40", "#7a4e24", 1, 0));
  return `<path d="M66 40 C50 100 50 156 66 216 H190 C206 156 206 100 190 40z" fill="${w}" ${o()}/>
  <path d="M92 44 C84 100 84 156 92 212 M128 44 V212 M164 44 C172 100 172 156 164 212" stroke="${INK}" stroke-width="4" opacity=".45"/>
  <path d="M58 80 H198 M56 176 H200" stroke="#5a5a64" stroke-width="16"/><path d="M58 80 H198 M56 176 H200" stroke="${INK}" stroke-width="4" opacity=".6"/>
  <ellipse cx="128" cy="40" rx="62" ry="12" fill="#c8924a" ${o(6)}/>`;
});

add("pine", (f) => {
  const g = f(grad("#3a9a5a", "#1a5a3a"));
  return `<rect x="114" y="196" width="28" height="44" fill="#7a4e24" ${o(6)}/>
  <path d="M128 14 L188 90 H160 L210 150 H176 L226 206 H30 L80 150 H46 L96 90 H68z" fill="${g}" ${o()}/>
  <path d="M128 14 L150 42 C140 48 116 48 106 42z M96 90 C112 98 144 98 160 90 L170 102 C150 110 106 110 86 102z M80 150 C110 160 146 160 176 150 L188 164 C150 172 106 172 68 164z" fill="#ffffff" ${o(4)}/>`;
});

add("snowman", () => `<circle cx="128" cy="184" r="58" fill="#ffffff" ${o()}/><circle cx="128" cy="96" r="42" fill="#ffffff" ${o()}/>
  <path d="M90 66 H166 M104 66 V22 H152 V66" fill="#2a2a3a" ${o()}/><circle cx="114" cy="90" r="5" fill="${INK}"/><circle cx="142" cy="90" r="5" fill="${INK}"/>
  <path d="M126 102 L162 110 L126 114z" fill="#ff8a2a" ${o(4)}/><path d="M92 128 C110 140 146 140 164 128 L170 146 L150 140 L150 166 L138 164 L138 140 C120 142 104 140 92 128z" fill="#e84a4a" ${o(5)}/>
  <circle cx="128" cy="172" r="5" fill="${INK}"/><circle cx="128" cy="196" r="5" fill="${INK}"/><path d="M72 170 L30 140 M184 170 L226 140" stroke="#7a4e24" stroke-width="8" stroke-linecap="round"/>`);

add("fire", (f) => {
  const a = f(grad("#ffe680", "#ff4a1a"));
  return `<path d="M128 18 C150 70 214 92 200 168 C192 214 160 238 128 238 C96 238 60 214 56 170 C52 120 92 110 92 66 C112 82 116 100 116 116 C126 92 130 60 128 18z" fill="${a}" ${o()}/>
  <path d="M128 120 C140 150 170 160 162 196 C156 220 140 228 128 228 C112 228 96 216 96 194 C96 170 116 164 116 140 C124 150 126 156 128 120z" fill="#fff2a8" ${o(5)}/>`;
});

add("coral", () => `<path d="M128 240 V150 M128 190 C100 170 90 140 96 110 M128 170 C160 150 170 120 160 90 M96 140 C70 130 60 100 70 76 M160 120 C190 110 200 80 192 56 M128 150 C130 110 120 80 128 50" fill="none" stroke="${INK}" stroke-width="30" stroke-linecap="round"/>
  <path d="M128 240 V150 M128 190 C100 170 90 140 96 110 M128 170 C160 150 170 120 160 90 M96 140 C70 130 60 100 70 76 M160 120 C190 110 200 80 192 56 M128 150 C130 110 120 80 128 50" fill="none" stroke="#ff7a9a" stroke-width="18" stroke-linecap="round"/>
  ${[[96, 110], [160, 90], [70, 76], [192, 56], [128, 50]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#ffd0dc"/>`).join("")}`);

add("wave", (f) => {
  const w = f(grad("#7ae8ff", "#1a7ad8"));
  return `<path d="M10 230 C30 150 80 70 160 60 C220 54 246 100 230 130 C210 104 170 104 160 136 C150 170 190 190 222 176 C200 214 150 236 10 236z" fill="${w}" ${o()}/>
  <path d="M160 60 C220 54 246 100 230 130 C214 120 200 112 186 114" fill="#ffffff" ${o(5)}/>
  <path d="M60 200 C80 150 110 110 150 96" stroke="#fff" stroke-width="7" fill="none" opacity=".6"/>`;
});

add("bubble", (f) => {
  const b = f(radial("rgba(255,255,255,.9)", "rgba(120,220,255,.35)"));
  return `<circle cx="128" cy="128" r="100" fill="${b}" stroke="#2a8ad8" stroke-width="8"/>${shine(92, 84, 30, 14)}<circle cx="168" cy="172" r="10" fill="#fff" opacity=".7"/>`;
}, 256, 256, { flat: true });

add("boost", (f) => {
  const g = f(grad("#fff2a8", "#ffb02a"));
  return `<path d="M150 14 L60 140 H118 L96 242 L196 104 H138z" fill="${g}" ${o()}/><path d="M140 40 L86 124" stroke="#fff" stroke-width="7" opacity=".7"/>`;
});

// ---------------------------------------------------------------- beach

add("bucket", (f) => {
  const g = f(grad("#ff8a5a", "#e84a2a", 1, 0));
  return `<path d="M56 82 C70 30 186 30 200 82" fill="none" ${o(10)}/>
  <path d="M44 82 H212 L190 230 H66z" fill="${g}" ${o()}/><path d="M50 108 H206" stroke="#ffd04a" stroke-width="14"/>
  <path d="M40 76 C70 60 100 92 128 70 C156 92 190 60 216 76 L212 90 H44z" fill="#f4d890" ${o(6)}/><path d="M76 130 L84 210" stroke="#fff" stroke-width="7" opacity=".4"/>`;
});

add("sand-tower", (f) => {
  const s = f(grad("#f8dca0", "#d8a858"));
  return `<path d="M36 236 V120 H64 V96 H92 V120 H112 V96 H144 V120 H164 V96 H192 V120 H220 V236z" fill="${s}" ${o()}/>
  <path d="M84 120 V64 H104 V44 H120 V64 H136 V44 H152 V64 H172 V120" fill="${s}" ${o()}/>
  <path d="M112 236 V196 a16 16 0 0 1 32 0 V236" fill="#b07a3a" ${o(6)}/><rect x="120" y="80" width="16" height="22" rx="8" fill="#b07a3a" ${o(5)}/>
  <circle cx="70" cy="170" r="5" fill="#c8924a"/><circle cx="180" cy="190" r="5" fill="#c8924a"/><circle cx="160" cy="150" r="4" fill="#c8924a"/>`;
});

add("shell", (f) => {
  const g = f(grad("#fff0e0", "#e8a888", 1, 1));
  return `<path d="M128 22 C190 60 236 130 196 196 C176 230 80 240 52 200 C24 160 40 100 72 92 C80 60 100 36 128 22z" fill="${g}" ${o()}/>
  <path d="M72 92 C110 100 140 130 150 170 C120 150 92 150 70 160 M128 22 C126 70 140 110 196 196" stroke="${INK}" stroke-width="5" fill="none"/>
  <path d="M52 200 C80 214 150 218 196 196" stroke="${INK}" stroke-width="5" fill="none"/><path d="M110 60 C100 80 100 100 104 118" stroke="#fff" stroke-width="7" fill="none" opacity=".6"/>`;
});

add("starfish", (f) => {
  const g = f(grad("#ffb07a", "#ff6a4a"));
  const pts = Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 46 : 112; return `${(128 + Math.cos(a) * r).toFixed(1)},${(136 + Math.sin(a) * r).toFixed(1)}`; }).join(" ");
  return `<polygon points="${pts}" fill="${g}" ${o()} />${[[128, 60], [70, 116], [186, 116], [96, 190], [160, 190], [128, 136]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#fff0d8"/>`).join("")}`;
});

add("flag", () => `<path d="M70 236 V24" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M70 236 V24" stroke="#c8924a" stroke-width="6" stroke-linecap="round"/>
  <path d="M74 30 C120 20 150 50 220 34 L196 90 L222 140 C160 156 120 124 74 136z" fill="#ff4a5a" ${o()}/><path d="M90 52 C120 46 140 62 176 56" stroke="#fff" stroke-width="6" fill="none" opacity=".5"/>`);

add("ball", () => `<circle cx="128" cy="128" r="104" fill="#ffffff" ${o()}/>
  <path d="M128 24 C90 80 90 176 128 232 M40 80 C100 100 170 90 224 60 M36 170 C100 150 180 160 222 196" stroke="#2a8ad8" stroke-width="16" fill="none"/>
  <path d="M128 24 C90 80 90 176 128 232 M40 80 C100 100 170 90 224 60 M36 170 C100 150 180 160 222 196" stroke="${INK}" stroke-width="4" fill="none"/>
  <path d="M128 24 C166 70 176 120 168 160" stroke="#ffe02a" stroke-width="14" fill="none"/>${shine(84, 72, 24, 12)}`);

add("coconut", (f) => {
  const g = f(radial("#a87a4a", "#5a3a1e"));
  return `<circle cx="128" cy="136" r="96" fill="${g}" ${o()}/><circle cx="104" cy="96" r="12" fill="#3a2410"/><circle cx="148" cy="96" r="12" fill="#3a2410"/><circle cx="126" cy="132" r="12" fill="#3a2410"/>
  <path d="M60 160 C70 190 100 214 140 216 M80 70 l-10 -6 M190 120 l10 -4 M180 180 l10 6" stroke="#3a2410" stroke-width="5" fill="none"/>${shine(90, 80, 18, 8)}`;
});

// ---------------------------------------------------------------- food

add("bun", (f) => {
  const b = f(grad("#c88aff", "#7a3ad8"));
  return `<path d="M34 120 C34 50 222 50 222 120z" fill="${b}" ${o()}/>${[[80, 90], [120, 74], [160, 92], [100, 104], [180, 108]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="3" fill="#ffe680"/>`).join("")}
  <path d="M28 132 C50 124 64 146 90 134 C110 150 130 126 150 140 C170 126 190 146 228 132 L228 146 H28z" fill="#6ae84a" ${o(6)}/>
  <rect x="34" y="146" width="188" height="30" rx="14" fill="#5a2a1e" ${o()}/><path d="M60 176 L64 196 L80 176 M150 176 L156 200 L170 176" fill="#9cff7a" ${o(4)}/>
  <path d="M34 186 H222 C222 230 34 230 34 186z" fill="${b}" ${o()}/>`;
});

add("eyeball", () => `<circle cx="128" cy="128" r="96" fill="#ffffff" ${o()}/><path d="M50 90 C70 100 74 120 66 134 M206 100 C188 110 186 128 196 140 M90 210 C100 196 120 196 126 206" stroke="#e84a4a" stroke-width="5" fill="none"/>
  <circle cx="140" cy="118" r="44" fill="#4ad85a" ${o(6)}/><circle cx="140" cy="118" r="20" fill="${INK}"/>${shine(156, 100, 12, 7)}`);

add("slime", (f) => {
  const g = f(grad("#b8ff8a", "#3ac83a"));
  return `<path d="M30 206 C24 150 60 150 70 110 C80 60 176 50 186 104 C196 140 236 150 228 206 C226 230 200 236 180 228 C170 240 150 240 140 230 C120 242 96 240 86 228 C64 238 32 232 30 206z" fill="${g}" ${o()}/>
  <circle cx="102" cy="140" r="12" fill="#fff" ${o(4)}/><circle cx="154" cy="140" r="12" fill="#fff" ${o(4)}/><circle cx="104" cy="142" r="5" fill="${INK}"/><circle cx="156" cy="142" r="5" fill="${INK}"/>
  <path d="M110 176 C120 186 136 186 146 176" stroke="${INK}" stroke-width="5" fill="none"/>${shine(96, 98, 22, 9)}`;
});

add("worm", () => `<path d="M40 180 C60 120 110 120 120 160 C130 200 180 200 196 150 C206 118 220 96 232 90" fill="none" stroke="${INK}" stroke-width="44" stroke-linecap="round"/>
  <path d="M40 180 C60 120 110 120 120 160 C130 200 180 200 196 150 C206 118 220 96 232 90" fill="none" stroke="#ff9ab8" stroke-width="30" stroke-linecap="round"/>
  <path d="M72 140 l8 14 M104 136 l-6 16 M150 186 l4 -16 M182 178 l-8 -14" stroke="#d85a80" stroke-width="5"/><circle cx="230" cy="86" r="4" fill="${INK}"/>`);

add("cheese", (f) => {
  const g = f(grad("#fff08a", "#f4c02a"));
  return `<path d="M24 186 L180 60 L234 120 V200 L24 210z" fill="${g}" ${o()}/><path d="M24 186 L234 120" stroke="${INK}" stroke-width="5"/>
  <ellipse cx="100" cy="190" rx="16" ry="10" fill="#e0a81a" ${o(4)}/><ellipse cx="190" cy="160" rx="12" ry="18" fill="#e0a81a" ${o(4)}/><ellipse cx="150" cy="120" rx="10" ry="6" fill="#e0a81a" ${o(4)}/>`;
});

add("lettuce", (f) => {
  const g = f(grad("#c8ff8a", "#4cae4c"));
  return `<path d="M128 236 C60 230 20 180 30 120 C40 70 70 40 100 50 C110 20 150 20 160 48 C190 36 226 70 228 120 C232 180 196 230 128 236z" fill="${g}" ${o()}/>
  <path d="M128 230 V80 M128 180 L80 130 M128 150 L176 100 M128 200 L180 160 M128 120 L90 86" stroke="#2a7a2a" stroke-width="6" fill="none"/>`;
});

add("bread", (f) => {
  const g = f(grad("#f4c070", "#c8782a"));
  return `<path d="M24 160 C20 90 70 60 128 60 C186 60 236 90 232 160 C230 196 200 210 128 210 C56 210 26 196 24 160z" fill="${g}" ${o()}/>
  <path d="M70 100 C80 120 80 140 72 160 M112 90 C122 112 122 140 114 166 M154 90 C164 112 164 140 156 166 M194 100 C204 120 204 140 196 160" stroke="#8a4e1a" stroke-width="7" fill="none"/>${shine(80, 82, 30, 10, -10)}`;
});

add("pie", (f) => {
  const g = f(grad("#f8d08a", "#d8963a"));
  return `<path d="M20 140 H236 L216 210 H40z" fill="#c8823a" ${o()}/><ellipse cx="128" cy="138" rx="108" ry="40" fill="${g}" ${o()}/>
  <path d="M60 130 L196 130 M70 150 L186 150 M96 104 L84 170 M128 100 V174 M160 104 L172 170" stroke="#b06a1a" stroke-width="8"/>
  ${[[40, 140], [70, 108], [110, 98], [150, 98], [190, 110], [216, 138]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#f4c070" ${o(3)}/>`).join("")}`;
});

add("carrot", () => `<path d="M60 220 L150 80 C170 60 210 80 196 112z" fill="#ff8a2a" ${o()}/><path d="M110 150 l18 10 M90 184 l16 8 M140 110 l14 10" stroke="${INK}" stroke-width="5"/>
  <path d="M176 84 C170 50 186 30 200 26 C200 50 196 66 186 86 M186 90 C210 70 236 72 244 84 C222 92 206 96 192 100 M180 82 C160 56 150 36 160 22 C176 40 182 58 184 80" fill="#4cae4c" ${o(5)}/>`);

add("drumstick", (f) => {
  const g = f(grad("#d8904a", "#9a5a2a", 1, 1));
  return `<path d="M150 116 L206 172" stroke="${INK}" stroke-width="34" stroke-linecap="round"/><path d="M150 116 L206 172" stroke="#fff6e8" stroke-width="20" stroke-linecap="round"/>
  <circle cx="206" cy="160" r="20" fill="#fff6e8" ${o(6)}/><circle cx="218" cy="176" r="20" fill="#fff6e8" ${o(6)}/>
  <path d="M60 40 C110 20 180 60 166 120 C156 160 110 170 80 150 C40 130 20 60 60 40z" fill="${g}" ${o()}/>${shine(80, 70, 24, 12)}`;
});

add("apple", (f) => {
  const g = f(radial("#ff8a8a", "#d81a2a"));
  return `<path d="M128 70 C100 40 30 50 32 128 C34 200 90 240 128 216 C166 240 222 200 224 128 C226 50 156 40 128 70z" fill="${g}" ${o()}/>
  <path d="M128 70 C128 50 132 36 142 24" stroke="${INK}" stroke-width="9" fill="none"/><path d="M136 46 C150 22 186 22 196 36 C180 56 152 58 136 46z" fill="#4cae4c" ${o(5)}/>${shine(80, 100, 22, 12)}`;
});

add("baguette", (f) => {
  const g = f(grad("#f4c070", "#c8782a"));
  return `<path d="M40 210 C20 190 36 170 60 150 L176 50 C196 32 230 40 222 70 C218 86 200 98 190 106 L76 206 C60 220 52 222 40 210z" fill="${g}" ${o()}/>
  <path d="M84 158 L104 176 M116 130 L136 148 M148 102 L168 120 M180 74 L196 88" stroke="#8a4e1a" stroke-width="8" stroke-linecap="round"/>`;
});

// ---------------------------------------------------------------- Rome: the gladiator gear, the blueprints

add("shield", (f) => {
  const g = f(grad("#e84a4a", "#a81a2a", 1, 0));
  return `<path d="M54 30 C100 20 156 20 202 30 C212 100 212 160 202 226 C156 236 100 236 54 226 C44 160 44 100 54 30z" fill="${g}" ${o()}/>
  <path d="M68 46 H188 M68 210 H188" stroke="#ffd04a" stroke-width="8"/><circle cx="128" cy="128" r="30" fill="#ffd04a" ${o(6)}/><circle cx="128" cy="128" r="10" fill="#c8902a"/>
  <path d="M128 60 V96 M128 160 V196 M76 128 H96 M160 128 H180" stroke="#ffd04a" stroke-width="7"/>`;
});

add("helmet", (f) => {
  const g = f(grad("#f4d880", "#c89a3a", 1, 1));
  return `<path d="M128 26 C140 10 206 14 220 40 C190 34 160 40 140 50z" fill="#e84a4a" ${o(6)}/>
  <path d="M48 140 C44 70 84 40 128 40 C172 40 212 70 208 140 L208 214 H164 V160 H92 V214 H48z" fill="${g}" ${o()}/>
  <path d="M92 116 H164 V160 H92z" fill="#2a2030" ${o(6)}/><path d="M110 116 V160 M128 116 V160 M146 116 V160" stroke="#c89a3a" stroke-width="5"/>
  <path d="M70 80 C80 64 100 56 116 54" stroke="#fff" stroke-width="7" fill="none" opacity=".5"/>`;
});

add("feather", (f) => {
  const g = f(grad("#ff8ab8", "#c83a7a", 1, 1));
  return `<path d="M200 30 C250 70 200 170 110 200 C90 206 70 210 60 216 C70 180 80 150 100 120 C130 70 160 40 200 30z" fill="${g}" ${o()}/>
  <path d="M40 236 C90 170 150 100 200 30" stroke="${INK}" stroke-width="7" fill="none"/><path d="M100 160 l-26 -6 M130 120 l-24 -10 M160 84 l-20 -12 M120 170 l18 16 M150 130 l20 14" stroke="${INK}" stroke-width="4"/>`;
});

add("bolt", (f) => {
  const g = f(grad("#e8eaf0", "#8a90a4", 1, 0));
  return `<path d="M64 40 H192 L216 80 L192 120 H64 L40 80z" fill="${g}" ${o()}/><rect x="104" y="120" width="48" height="110" fill="${g}" ${o()}/>
  <path d="M104 140 L152 150 M104 166 L152 176 M104 192 L152 202" stroke="${INK}" stroke-width="5"/><path d="M76 56 H172" stroke="#fff" stroke-width="6" opacity=".6"/>`;
});

add("strap", (f) => {
  const g = f(grad("#a86a3a", "#6a3a1a"));
  return `<path d="M20 100 C80 80 176 80 236 100 V156 C176 136 80 136 20 156z" fill="${g}" ${o()}/>
  <rect x="104" y="80" width="56" height="88" rx="8" fill="none" stroke="${INK}" stroke-width="16"/><rect x="104" y="80" width="56" height="88" rx="8" fill="none" stroke="#ffd04a" stroke-width="8"/>
  <path d="M132 92 V156" stroke="#c8c8d8" stroke-width="8"/><circle cx="60" cy="122" r="6" fill="${INK}"/><circle cx="196" cy="122" r="6" fill="${INK}"/>`;
});

add("swords", () => {
  const blade = (rot) => `<g transform="rotate(${rot} 128 128)"><path d="M120 20 H136 V170 H120z" fill="#e8eaf0" ${o(6)}/><path d="M128 26 V164" stroke="#fff" stroke-width="3"/><path d="M90 170 H166" stroke="${INK}" stroke-width="18" stroke-linecap="round"/><path d="M90 170 H166" stroke="#ffd04a" stroke-width="8" stroke-linecap="round"/><rect x="118" y="178" width="20" height="44" fill="#7a4e24" ${o(5)}/><circle cx="128" cy="230" r="10" fill="#ffd04a" ${o(5)}/></g>`;
  return blade(-40) + blade(40);
});

add("scroll", (f) => {
  const p = f(grad("#fff4d8", "#e8d0a0"));
  return `<rect x="56" y="44" width="144" height="168" fill="${p}" ${o()}/><path d="M80 80 H176 M80 104 H164 M80 128 H176 M80 152 H150 M80 176 H170" stroke="#a8743a" stroke-width="6" stroke-linecap="round"/>
  <rect x="40" y="26" width="176" height="28" rx="14" fill="#d8b878" ${o()}/><rect x="40" y="202" width="176" height="28" rx="14" fill="#d8b878" ${o()}/>
  <circle cx="190" cy="196" r="16" fill="#d81a2a" ${o(5)}/>`;
});

add("clipboard", (f) => {
  const p = f(grad("#ffffff", "#e8e8f0"));
  return `<rect x="48" y="36" width="160" height="204" rx="12" fill="#b07a40" ${o()}/><rect x="66" y="58" width="124" height="166" fill="${p}" ${o(5)}/>
  <rect x="96" y="22" width="64" height="34" rx="8" fill="#c8ccd8" ${o(6)}/>
  <path d="M84 96 l8 8 16 -16 M84 136 l8 8 16 -16 M84 176 l8 8 16 -16" stroke="#2a9a3a" stroke-width="6" fill="none"/><path d="M122 98 H172 M122 138 H172 M122 178 H160" stroke="#8a8aa8" stroke-width="6" stroke-linecap="round"/>`;
});

// ---------------------------------------------------------------- the puzzles' ends: sources and goals

add("sun", (f) => {
  const g = f(radial("#fff6c8", "#ffb02a"));
  const rays = Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * Math.PI * 2; return `M${(128 + Math.cos(a) * 76).toFixed(1)} ${(128 + Math.sin(a) * 76).toFixed(1)} L${(128 + Math.cos(a) * 118).toFixed(1)} ${(128 + Math.sin(a) * 118).toFixed(1)}`; }).join(" ");
  return `<path d="${rays}" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="${rays}" stroke="#ffd04a" stroke-width="10" stroke-linecap="round"/><circle cx="128" cy="128" r="66" fill="${g}" ${o()}/>${shine(104, 102, 18, 10)}`;
});

add("scarab-seal", (f) => {
  const g = f(radial("#fff0a0", "#d8a02a")), sh = f(grad("#4ad8a8", "#1a7a6a"));
  return `<circle cx="128" cy="128" r="112" fill="${g}" ${o()}/><circle cx="128" cy="128" r="92" fill="none" stroke="#a8741a" stroke-width="5"/>
  <path d="M84 110 C60 90 44 110 54 132 M172 110 C196 90 212 110 202 132 M90 160 C70 170 70 194 86 200 M166 160 C186 170 186 194 170 200" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round"/>
  <ellipse cx="128" cy="150" rx="46" ry="58" fill="${sh}" ${o()}/><path d="M128 96 V206" stroke="${INK}" stroke-width="5"/><circle cx="128" cy="78" r="22" fill="${sh}" ${o()}/>
  <path d="M100 52 C110 40 146 40 156 52" stroke="#ff7a2a" stroke-width="8" fill="none"/>`;
});

add("grate", () => {
  const bars = [-60, -30, 0, 30, 60].map((d) => `<path d="M${128 + d} ${128 - Math.sqrt(96 * 96 - d * d)} V${128 + Math.sqrt(96 * 96 - d * d)}" stroke="#5a5a64" stroke-width="12"/>`).join("");
  return `<circle cx="128" cy="128" r="104" fill="#1a1a22" ${o()}/>${bars}<circle cx="128" cy="128" r="104" fill="none" stroke="#8a8a94" stroke-width="14"/><circle cx="128" cy="128" r="104" fill="none" ${o()}/>
  <path d="M60 230 C80 222 100 232 120 224" stroke="#6ae84a" stroke-width="8" fill="none" stroke-linecap="round"/>`;
});

add("coliseum", (f) => {
  const s = f(grad("#f4e4c4", "#c8b088"));
  const arches = (y, n, h) => Array.from({ length: n }, (_, k) => { const x = 40 + k * (176 / (n - 1)); return `<path d="M${x - 9} ${y + h} V${y + 9} a9 9 0 0 1 18 0 V${y + h}z" fill="#5a4630"/>`; }).join("");
  return `<path d="M20 236 V70 C60 40 196 40 236 70 V236z" fill="${s}" ${o()}/><path d="M20 110 H236 M20 160 H236 M20 206 H236" stroke="${INK}" stroke-width="5"/>
  ${arches(116, 9, 38)}${arches(166, 9, 34)}${arches(72, 9, 32)}<path d="M236 70 V236" stroke="${INK}" stroke-width="8"/>`;
});

add("waterdrop", (f) => {
  const g = f(grad("#bfe8ff", "#2a8ad8"));
  return `<path d="M128 18 C160 80 210 120 210 164 C210 212 172 240 128 240 C84 240 46 212 46 164 C46 120 96 80 128 18z" fill="${g}" ${o()}/>${shine(96, 150, 16, 30, 20)}`;
});

add("battery", (f) => {
  const g = f(grad("#9cff7a", "#2ac85a"));
  return `<rect x="100" y="16" width="56" height="26" rx="6" fill="#c8ccd8" ${o()}/><rect x="56" y="40" width="144" height="200" rx="18" fill="#3a3a4a" ${o()}/>
  <rect x="74" y="60" width="108" height="162" rx="8" fill="${g}"/><path d="M140 80 L104 146 H132 L116 204 L160 126 H130z" fill="#fff6a8" ${o(5)}/>`;
});

add("firewall", () => {
  const bricks = [];
  for (let r = 0; r < 5; r++) for (let c = -1; c < 4; c++) { const x = 16 + c * 64 + (r % 2 ? 32 : 0); if (x > 236 || x + 60 < 16) continue; bricks.push(`<rect x="${Math.max(16, x)}" y="${70 + r * 34}" width="${Math.min(x + 60, 240) - Math.max(16, x)}" height="30" fill="#2a1048" stroke="#ff2ad8" stroke-width="3"/>`); }
  return `<rect x="12" y="66" width="232" height="176" fill="#14082a" ${o()}/>${bricks.join("")}
  <path d="M40 66 C30 40 50 30 56 14 C66 34 80 40 74 66 M110 66 C100 30 128 24 128 4 C144 30 152 44 144 66 M186 66 C176 44 196 32 200 18 C212 40 220 50 212 66" fill="#ff7a2a" ${o(5)}/>`;
});

// ---------------------------------------------------------------- the rest

add("bone", () => `<path d="M60 196 L196 60" stroke="${INK}" stroke-width="44" stroke-linecap="round"/>
  ${[[52, 174], [82, 204], [174, 52], [204, 82]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="30" fill="#fff6e4" ${o()}/>`).join("")}
  <path d="M60 196 L196 60" stroke="#fff6e4" stroke-width="30" stroke-linecap="round"/><path d="M90 150 L150 90" stroke="#e8d8b8" stroke-width="6" stroke-linecap="round"/>`);

add("arrow", () => `<path d="M40 216 L204 52" stroke="${INK}" stroke-width="18" stroke-linecap="round"/><path d="M40 216 L204 52" stroke="#c8924a" stroke-width="8" stroke-linecap="round"/>
  <path d="M232 24 L222 92 L196 66 L164 60z" fill="#c8ccd8" ${o(6)}/>
  <path d="M60 196 L24 200 L30 184z M76 180 L40 184 L46 168z M60 196 L56 232 L72 226z M76 180 L72 216 L88 210z" fill="#ff5a6a" ${o(5)}/>`);

add("cloak", (f) => {
  const g = f(grad("#6a4a9a", "#2a1a48"));
  return `<path d="M128 22 C84 22 70 60 74 96 C50 140 36 196 28 236 H228 C220 196 206 140 182 96 C186 60 172 22 128 22z" fill="${g}" ${o()}/>
  <path d="M96 100 C100 70 156 70 160 100 C150 120 106 120 96 100z" fill="#120a1e" ${o(5)}/>
  <path d="M100 140 C96 180 90 210 86 236 M156 140 C160 180 166 210 170 236" stroke="#1a1030" stroke-width="6" fill="none"/>
  <circle cx="128" cy="130" r="9" fill="#9be8ff" ${o(4)}/>`;
});

add("castle", (f) => {
  const s = f(grad("#e8e0d0", "#b8ac98"));
  const tower = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="${236 - y}" fill="${s}" ${o()}/><path d="M${x - 6} ${y} L${x + w / 2} ${y - 46} L${x + w + 6} ${y}z" fill="#e84a4a" ${o()}/>`;
  return `<rect x="58" y="120" width="140" height="116" fill="${s}" ${o()}/><path d="M58 120 v-16 h20 v16 h20 v-16 h20 v16 h20 v-16 h20 v16 h20 v-16 h20 v16" fill="${s}" ${o(6)}/>
  ${tower(20, 96, 44)}${tower(192, 96, 44)}${tower(104, 60, 48)}<path d="M108 236 V188 a20 20 0 0 1 40 0 V236z" fill="#7a4e24" ${o(6)}/>
  <rect x="120" y="96" width="16" height="24" rx="8" fill="#ffe680" ${o(4)}/><path d="M128 14 V2 L148 8 L128 14" fill="#ffd04a" ${o(4)}/>`;
});

add("hammer", (f) => {
  const m = f(grad("#c8ccd8", "#6a7080", 1, 1));
  return `<path d="M120 100 L60 236" stroke="${INK}" stroke-width="30" stroke-linecap="round"/><path d="M120 100 L60 236" stroke="#a8743a" stroke-width="18" stroke-linecap="round"/>
  <path d="M60 60 L172 26 L196 100 L84 134z" fill="${m}" ${o()}/><path d="M74 66 L166 38" stroke="#fff" stroke-width="6" opacity=".5"/>`;
});

// hover-cars: three colours
for (const [name, body, glow] of [["hover-car-red", "#ff4a5a", "#ff9ab0"], ["hover-car-blue", "#3a8aff", "#9ae8ff"], ["hover-car-yellow", "#ffd02a", "#fff2a8"]]) {
  add(name, (f) => {
    const g = f(grad(body, "#2a1a3a"));
    return `<ellipse cx="128" cy="196" rx="96" ry="18" fill="${glow}" opacity=".55"/><ellipse cx="128" cy="196" rx="60" ry="10" fill="#fff" opacity=".6"/>
    <path d="M18 160 C20 128 56 120 80 116 C96 84 120 70 156 72 C194 74 214 96 222 120 C238 124 244 140 240 160 C238 176 220 180 200 180 H52 C30 180 16 176 18 160z" fill="${g}" ${o()}/>
    <path d="M90 116 C102 92 122 84 150 86 C170 88 188 98 196 116z" fill="#9ae8ff" ${o(5)}/><path d="M144 86 V116" stroke="${INK}" stroke-width="5"/>
    <circle cx="226" cy="146" r="8" fill="#fff6a8" ${o(4)}/><path d="M30 150 H60" stroke="#fff" stroke-width="5" opacity=".5"/>`;
  });
}

// ---------------------------------------------------------------- write them

mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(OUT)) if (f.endsWith(".svg") && !T[f.replace(/\.svg$/, "")]) rmSync(join(OUT, f));
for (const [name, text] of Object.entries(T)) writeFileSync(join(OUT, `${name}.svg`), text);
console.log(`timeline textures: ${Object.keys(T).length} → ${OUT}`);
