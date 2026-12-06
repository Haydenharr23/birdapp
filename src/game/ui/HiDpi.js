// Sharp drawing on retina screens.
//
// The game is laid out on a fixed 390×844 "logical" screen. Instead of drawing
// at that size and letting the browser blow it up (soft text on an iPhone), the
// canvas is RES times bigger (the screen's real pixel density, capped at 3) and
// every camera zooms in by RES. Scenes keep using logical coordinates
// everywhere; only the drawing gets crisper.
//
// Pieces:
//  - every camera: origin top-left + zoom RES, so logical (x, y) lands on
//    canvas pixel (x·RES, y·RES) and nothing else about the scene changes;
//  - pointer.x / pointer.y stay logical (0–390, 0–844) like before, and the
//    camera turns them back into world points for hit-testing and dragging;
//  - text renders its glyphs at RES too (also after a later setStyle());
//  - camera shakes are scaled down so they're as strong as on a 1× screen.
//
// Generated canvas textures keep their old size, so they look like they did.

import Phaser from "phaser";

export const RES = Math.max(1, Math.min(3, Math.round((typeof window !== "undefined" && window.devicePixelRatio) || 1)));

let installed = false;

/** Call once, before `new Phaser.Game`. */
export function installHiDpi() {
  if (installed || RES === 1) return;
  installed = true;

  // Cameras: zoom from the top-left corner
  const CameraManager = Phaser.Cameras.Scene2D.CameraManager.prototype;
  const addCamera = CameraManager.add;
  CameraManager.add = function (...args) {
    const cam = addCamera.apply(this, args);
    cam.setOrigin(0, 0).setZoom(RES);
    return cam;
  };

  // Phaser sizes a shake by camera width × zoom and then applies it inside
  // the zoomed view, so on this RES× camera it would be RES² too strong.
  // Scale it back so it feels the same as on a 1× screen.
  const Camera2D = Phaser.Cameras.Scene2D.Camera.prototype;
  const shake = Camera2D.shake;
  Camera2D.shake = function (duration, intensity = 0.05, ...rest) {
    const k = 1 / (RES * RES);
    const scaled = typeof intensity === "number" ? intensity * k : { x: intensity.x * k, y: intensity.y * k };
    return shake.call(this, duration, scaled, ...rest);
  };

  // Pointers arrive in logical coordinates, so map them to canvas pixels before
  // the camera inverts its (zoomed) matrix
  const Camera = Phaser.Cameras.Scene2D.BaseCamera.prototype;
  const getWorldPoint = Camera.getWorldPoint;
  Camera.getWorldPoint = function (x, y, output) {
    return getWorldPoint.call(this, x * RES, y * RES, output);
  };

  // Text: draw glyphs at the screen's density unless a style says otherwise
  const TextStyle = Phaser.GameObjects.TextStyle.prototype;
  const setStyle = TextStyle.setStyle;
  TextStyle.setStyle = function (style, updateText, setDefaults) {
    if (!style || style.resolution === undefined) style = { ...(style || {}), resolution: RES };
    return setStyle.call(this, style, updateText, setDefaults);
  };
}

/** After the game exists: report pointer positions in logical coordinates. */
export function installHiDpiInput(game) {
  if (RES === 1) return;
  const scale = game.scale;
  const tx = scale.transformX.bind(scale);
  const ty = scale.transformY.bind(scale);
  scale.transformX = (pageX) => tx(pageX) / RES;
  scale.transformY = (pageY) => ty(pageY) / RES;
}
