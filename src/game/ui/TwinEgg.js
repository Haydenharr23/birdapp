// Easter egg: type "twin" (any case) on a keyboard at any point and a pop-up
// warns "might i suggest you dont FW my sis" in the scary font, and hands over
// the secret Birdmantha (once; later it just shows the warning).
// It's an HTML overlay, so it works over any screen.

import { unlockSecret } from "./Secrets.js";
import { fullCollection } from "./PetArt.js";

const WORD = "twin";
let typed = "";
let open = false;

export function installTwinEgg() {
  if (typeof window === "undefined") return;
  window.addEventListener("keydown", (e) => {
    if (e.target?.closest?.("input, textarea") || e.metaKey || e.ctrlKey || e.altKey) return; // (not while typing a password)
    if (e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-WORD.length);
    if (typed === WORD) { typed = ""; showTwinEgg(); }
  });
}

export function showTwinEgg() {
  if (open) return;
  open = true;
  const secret = unlockSecret("secret:birdmantha", { banner: false });
  const item = secret ?? fullCollection().find((i) => i.id === "secret:birdmantha");
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.82);display:flex;flex-direction:column;"
    + "align-items:center;justify-content:center;gap:14px;opacity:0;transition:opacity .25s;font-family:system-ui,sans-serif;text-align:center;padding:24px";
  const pic = secret && item?.url
    ? `<div style="position:relative;width:210px;height:210px;display:flex;align-items:center;justify-content:center">
         <div style="position:absolute;inset:0;border-radius:50%;background:radial-gradient(#c88ae8aa,#c88ae800 70%)"></div>
         <img src="${item.url}" style="position:relative;max-width:190px;max-height:190px;transform:scale(0);transition:transform .5s cubic-bezier(.2,1.6,.4,1) .2s">
       </div>
       <div style="color:#e8c8ff;font-weight:700;font-size:17px">✨ Secret bird unlocked! ✨</div>
       <div style="color:#fff;font-weight:700;font-size:28px;margin-top:-6px">${item.name}</div>`
    : "";
  wrap.innerHTML = `${pic}
    <div style="font-family:'Creepster','Chiller',fantasy;font-size:38px;line-height:1.15;color:#000;letter-spacing:1px;max-width:360px;
      text-shadow:${Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * Math.PI * 2; return `${(Math.cos(a) * 2).toFixed(2)}px ${(Math.sin(a) * 2).toFixed(2)}px 0 #c4121a`; }).join(",")}">
      might i suggest you dont FW my sis</div>
    <div style="color:#d8d0c4;font-size:14px;margin-top:6px">${secret ? "find her in the Aviary · " : ""}tap to keep going</div>`;
  document.body.appendChild(wrap);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    wrap.style.opacity = "1";
    const img = wrap.querySelector("img");
    if (img) img.style.transform = "scale(1)";
  }));
  const opened = Date.now();
  wrap.addEventListener("pointerup", () => {
    if (Date.now() - opened < 700) return;
    wrap.style.opacity = "0";
    setTimeout(() => { wrap.remove(); open = false; }, 250);
  });
}
