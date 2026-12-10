// Keep the sound on. Every sound and the music share the game's one Web Audio context
// (Phaser's: ui/Sfx.js, ui/Music.js). Browsers pause it: in the background, when the phone
// locks, after a call or another app's audio ("interrupted" on iPhones), and sometimes after
// sitting idle. Nothing ever turned it back on, so the game went quiet for good. This wakes it
// whenever it can: coming back to the app, any tap or key (iPhones only allow it then), and a
// light check every couple of seconds while the game is showing.

let installed = false;

/** Call once, after `new Phaser.Game`. */
export function installAudioKeeper(game) {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const context = () => game?.sound?.context ?? null;

  const wake = (fromTap = false) => {
    const ctx = context();
    if (!ctx || ctx.state === "running" || ctx.state === "closed") return;
    if (typeof document !== "undefined" && document.hidden) return; // (in the background it should stay quiet)
    ctx.resume?.().catch(() => {});
    if (fromTap) {
      // iPhones: after an interruption, the context can say "running" but stay silent until something plays in a tap
      try {
        const src = ctx.createBufferSource();
        src.buffer = ctx.createBuffer(1, 1, 22050);
        src.connect(ctx.destination);
        src.start(0);
      } catch { /* not ready yet */ }
    }
  };

  // back to the app
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { wake(); setTimeout(wake, 300); } });
  window.addEventListener("focus", () => wake());
  window.addEventListener("pageshow", () => wake());
  // any tap or key (capture: before anything else can stop it)
  for (const type of ["pointerdown", "touchend", "mousedown", "keydown"]) window.addEventListener(type, () => wake(true), { capture: true, passive: true });
  // the context paused itself while the game is showing (an interruption, idle): try straight away
  let watched = null;
  const watch = () => {
    const ctx = context();
    if (!ctx || ctx === watched) return;
    watched = ctx;
    ctx.addEventListener?.("statechange", () => { if (ctx.state !== "running") setTimeout(wake, 200); });
  };
  // and a light check every couple of seconds
  setInterval(() => { watch(); wake(); }, 2000);
}
