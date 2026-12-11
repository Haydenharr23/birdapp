// Keep the game filling the screen on phones' browsers.
//
// Mobile Safari still lets a page be pinch- or double-tap-zoomed (it ignores
// user-scalable=no), can leave the page scrolled after the keyboard closes
// (the Codes box, a name prompt…), and shows and hides its toolbars, which
// changes the visible height. In the iPhone app, a full-screen ad between games
// (ui/Ads.js on the app-store branch) can leave the web view zoomed or shifted
// when it closes, without telling the page. Any of these can leave the game
// bigger than the screen with buttons cut off. This blocks the zoom gestures, scrolls back to
// the top, snaps a zoom back to 1 and re-fits the game whenever the visible
// area changes.

let installed = false;

/** Call once, after `new Phaser.Game`. */
export function installViewportGuard(game) {
  if (installed || typeof window === "undefined" || typeof document === "undefined") return;
  installed = true;

  installOverlayShield(game);

  // pinch-zoom (Safari's own gesture events) and double-tap zoom
  for (const type of ["gesturestart", "gesturechange", "gestureend"]) {
    document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
  }
  document.addEventListener("dblclick", (e) => e.preventDefault(), { passive: false });
  document.addEventListener("touchmove", (e) => { if (e.touches?.length > 1) e.preventDefault(); }, { passive: false });

  const meta = document.querySelector('meta[name="viewport"]');
  const base = meta?.getAttribute("content") ?? "";
  /** Zoomed in anyway? Re-setting the viewport tag makes Safari snap back to 1. */
  const unzoom = () => {
    const vv = window.visualViewport;
    if (!meta || !vv || Math.abs(vv.scale - 1) < 0.01) return;
    meta.setAttribute("content", `${base}, minimum-scale=1`);
    setTimeout(() => meta.setAttribute("content", base), 50);
  };

  let queued = false;
  const fit = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? "");
      if (!typing) {
        if (window.scrollX || window.scrollY) window.scrollTo(0, 0); // (left scrolled after the keyboard)
        unzoom();
      }
      game.scale?.refresh?.();
    });
  };

  window.visualViewport?.addEventListener("resize", fit);
  window.visualViewport?.addEventListener("scroll", fit);
  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", () => setTimeout(fit, 300));
  window.addEventListener("pageshow", fit);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) fit(); });
  document.addEventListener("focusout", () => setTimeout(fit, 100)); // (the keyboard closing)
  // once a second: zoomed or scrolled with no event to say so (e.g. after an ad)? put it back
  setInterval(() => {
    const vv = window.visualViewport;
    const off = window.scrollX || window.scrollY || (vv && (Math.abs(vv.scale - 1) >= 0.01 || vv.offsetTop || vv.offsetLeft));
    if (off) fit();
  }, 1000);
}

/**
 * Taps on a box drawn over the game (the 🔑 Codes box, a name prompt, any popup) must never
 * reach the game underneath. Phaser listens on the whole window for a finger lifting (and for keys),
 * and treats it as a tap wherever it lands: lifting your finger on a popup's button could also press
 * the game's button under it (e.g. the name box's Next pressing "Load my save", which threw the
 * name box away, so a new account was never made). Events from anything but the game
 * itself stop at <body>, before Phaser's window listeners hear them; the popups' own buttons still work.
 */
const SHIELDED = ["pointerdown", "pointerup", "pointermove", "pointercancel", "mousedown", "mouseup", "mousemove",
  "touchstart", "touchend", "touchmove", "touchcancel", "keydown", "keyup", "wheel"];
export function installOverlayShield(game) {
  const body = document.body;
  if (!body) return;
  const stop = (e) => {
    const t = e.target;
    const canvas = game?.canvas;
    if (!t || t === body || t === document.documentElement || t === canvas || t === canvas?.parentElement) return;
    if (canvas && t.contains?.(canvas)) return; // (the game's own box)
    e.stopPropagation();
  };
  for (const type of SHIELDED) body.addEventListener(type, stop, { passive: true });
}
