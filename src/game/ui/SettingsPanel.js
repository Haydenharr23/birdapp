// The Settings pop-up, shared by the title screen and the game menu:
// sound effects on/off, music on/off, the any-bird boards' shuffle (common
// birds in it; only your picks), and the background colour
// (↻ rotate + 20 pastels — the background changes live behind it).

import Phaser from "phaser";
import { COLORS, GAME_WIDTH, GAME_HEIGHT } from "../config.js";
import { FONT, addButton, fitText, showDialog } from "./Common.js";
import { MAX_BOARD_PICKS, boardPicks } from "./Pieces.js";
import { getWallet, saveWallet } from "./Points.js";
import { emptyWallet } from "../logic/Wallet.js";
import { getSettings, setSetting } from "./Settings.js";
import { isMusicOn, setMusicOn, currentTrack, setMusicTrack, trackOptions } from "./Music.js";
import { BACKDROP_COLORS, SUPPORTER_COLORS, currentBackdropColor, getBackdropChoice, isCustomColor, isSupporterColor, previewBackdrop, setBackdropChoice } from "./Backdrop.js";
import { openColorPicker } from "./ColorPicker.js";
import { isSupporter } from "./Supporter.js";
import { openCodesBox } from "./Codes.js";
import { openSaveBackup } from "./SaveBackup.js";
import { APP_STORE } from "../Release.js";

/**
 * Settings pop-up: sound effects on/off, music on/off, and the background
 * colour (↻ rotate + 20 pastels — the background changes live behind it).
 */
export function openSettingsPanel(scene) {
  if (scene.__settingsBox?.scene) return; // already open (a destroyed panel from an old screen doesn't count)
  const cx = GAME_WIDTH / 2;
  const box = scene.add.container(0, 0).setDepth(30);
  // Light dimming only, so you can see the background change behind the panel
  box.add(scene.add.rectangle(cx, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.25).setInteractive());
  const panelTop = 36;
  const panelH = 772;
  const panel = scene.add.graphics();
  panel.fillStyle(0xfbf8f2, 1);
  panel.fillRoundedRect(16, panelTop, GAME_WIDTH - 32, panelH, 20);
  panel.lineStyle(3, 0x000000, 1);
  panel.strokeRoundedRect(16, panelTop, GAME_WIDTH - 32, panelH, 20);
  box.add(panel);
  box.add(scene.add.text(cx, panelTop + 34, "Settings", {
    fontFamily: FONT, fontSize: "24px", fontStyle: "bold", color: COLORS.ink,
  }).setOrigin(0.5));

  // Sound switches
  addSwitch(scene, box, "Sound effects", panelTop + 92, () => getSettings().sfx, (on) => setSetting("sfx", on));
  addSwitch(scene, box, "Music", panelTop + 140, isMusicOn, setMusicOn);
  // 🎵 which track (once a Grand Birdano song has been won on Cockatoo): tap to go to the next one
  if (trackOptions().length > 1) {
    const chip = scene.add.text(170, panelTop + 140, "", {
      fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b", padding: { x: 8, y: 7 }, align: "center",
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const show = () => { chip.setFontSize(13).setText(`🎵 ${trackOptions().find((o) => o.id === currentTrack())?.name ?? "Falling Feathers"} ›`); fitText(chip, 124, 30, 8); };
    chip.onTap(() => {
      const opts = trackOptions();
      const i = opts.findIndex((o) => o.id === currentTrack());
      setMusicTrack(opts[(i + 1) % opts.length].id);
      show();
    });
    show();
    box.add(chip);
  }
  // The any-bird boards' shuffle (Birddoku, Preening, Flocking)
  addSwitch(scene, box, "Common birds in shuffles", panelTop + 188, () => !!getSettings().shuffleCommons, (on) => setSetting("shuffleCommons", on));
  addSwitch(scene, box, `Shuffle only my picks (${boardPicks().length}/${MAX_BOARD_PICKS})`, panelTop + 236, () => !!getSettings().shufflePicksOnly, (on) => setSetting("shufflePicksOnly", on));
  box.add(scene.add.text(cx, panelTop + 266, "Pick birds in the Aviary: tap one, then 📌", {
    fontFamily: FONT, fontSize: "12px", color: COLORS.inkSoft,
  }).setOrigin(0.5));

  // Background colour
  box.add(scene.add.text(cx, panelTop + 304, "Background color", {
    fontFamily: FONT, fontSize: "17px", fontStyle: "bold", color: COLORS.ink,
  }).setOrigin(0.5));
  // (the last 10 are supporter colours, and the last swatch is the custom colour wheel: 💛 until you've donated)
  const options = ["rotate", ...BACKDROP_COLORS.map((_, k) => k), ...SUPPORTER_COLORS.map((_, k) => BACKDROP_COLORS.length + k), "custom"];
  const cols = 9; // (33 swatches: four rows)
  const r = 16;
  const gap = 6;
  const allColors = [...BACKDROP_COLORS, ...SUPPORTER_COLORS];
  const startX = cx - ((cols - 1) * (2 * r + gap)) / 2;
  const startY = panelTop + 348;
  const pos = (k) => ({ x: startX + (k % cols) * (2 * r + gap), y: startY + Math.floor(k / cols) * (2 * r + gap + 4) });

  options.forEach((opt, k) => {
    const { x, y } = pos(k);
    const g = scene.add.graphics();
    if (opt === "rotate") {
      // A little pie of every colour = "rotate through them all"
      const n = BACKDROP_COLORS.length;
      BACKDROP_COLORS.forEach((c, j) => {
        g.fillStyle(c.color, 1);
        g.beginPath();
        g.slice(x, y, r, (j / n) * Math.PI * 2 - Math.PI / 2, ((j + 1) / n) * Math.PI * 2 - Math.PI / 2, false);
        g.fillPath();
      });
    } else if (opt === "custom") {
      // a rainbow wheel, with the custom colour you picked last in the middle
      const n = 24;
      for (let j = 0; j < n; j++) {
        g.fillStyle(Phaser.Display.Color.HSVToRGB(j / n, 0.75, 1).color, 1);
        g.beginPath();
        g.slice(x, y, r, (j / n) * Math.PI * 2, ((j + 1) / n) * Math.PI * 2, false);
        g.fillPath();
      }
      const saved = getSettings().customBackdrop;
      g.fillStyle(isCustomColor(saved) ? parseInt(saved.slice(1), 16) : 0xffffff, 1);
      g.fillCircle(x, y, r * 0.5);
      g.lineStyle(1.5, 0x3d3529, 0.4);
      g.strokeCircle(x, y, r * 0.5);
    } else {
      g.fillStyle(allColors[opt].color, 1);
      g.fillCircle(x, y, r);
    }
    const locked = (opt === "custom" || isSupporterColor(opt)) && !isSupporter();
    g.lineStyle(1.5, 0x3d3529, 0.4);
    g.strokeCircle(x, y, r);
    box.add(g);
    if (opt === "rotate") {
      box.add(scene.add.text(x, y, "↻", { fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: COLORS.ink }).setOrigin(0.5));
    }
    if (locked) box.add(scene.add.text(x, y, "💛", { fontSize: "13px" }).setOrigin(0.5).setAlpha(0.9));
    box.add(scene.add.zone(x, y, 2 * r + gap, 2 * r + gap).setInteractive({ useHandCursor: true })
      .onTap(() => {
        if (opt === "custom") {
          if (!isSupporter()) return label.setText("💛 Pick any color you like as a supporter");
          const before = getBackdropChoice();
          const saved = getSettings().customBackdrop;
          return openColorPicker({
            start: isCustomColor(before) ? before : isCustomColor(saved) ? saved : "#" + currentBackdropColor().toString(16).padStart(6, "0"),
            onChange: previewBackdrop,
            onCancel: () => previewBackdrop(null),
            onDone: (hex) => { previewBackdrop(null); setSetting("customBackdrop", hex); setBackdropChoice(hex); box.destroy(); scene.__settingsBox = null; openSettingsPanel(scene); },
          });
        }
        if (isSupporterColor(opt) && !isSupporter()) return label.setText(`💛 ${allColors[opt].name} is a supporter color`);
        setBackdropChoice(opt); paint();
      }));
  });

  const ring = scene.add.graphics();
  const label = scene.add.text(cx, panelTop + 538, "", {
    fontFamily: FONT, fontSize: "14px", color: COLORS.inkSoft,
  }).setOrigin(0.5);
  box.add([ring, label]);
  const paint = () => {
    const current = getBackdropChoice();
    const { x, y } = pos(Math.max(0, options.indexOf(isCustomColor(current) ? "custom" : current)));
    ring.clear();
    ring.lineStyle(3, 0x3d3529, 1);
    ring.strokeCircle(x, y, r + 5);
    label.setText(current === "rotate" ? "Rotating through all colors" : isCustomColor(current) ? `Your own color: ${current.toUpperCase()}` : allColors[current]?.name ?? "");
  };
  paint();

  // 🔑 Codes: the one box for every code (ui/Codes.js), the dev password included
  // 💾 Save backup, ↺ Reset (back to 0 ★ and no birds; asks first)
  const codes = () => { box.destroy(); scene.__settingsBox = null; openCodesBox("", () => scene.refreshWallet?.()); };
  box.add(addButton(scene, cx - 110, panelTop + 588, "🔑 Codes", codes, { fontSize: 15, padY: 10, width: 100 }));
  box.add(addButton(scene, cx, panelTop + 588, "💾 Backup", () => openSaveBackup(), { fontSize: 15, padY: 10, width: 100 }));
  box.add(addButton(scene, cx + 110, panelTop + 588, "↺ Reset", () => confirmReset(scene), { fontSize: 15, padY: 10, width: 100 }));

  // 💛 Support the game (the Donate screen)
  box.add(addButton(scene, cx, panelTop + 648, isSupporter() ? "💛 Thank you, supporter!" : "💛 Support Falling Feathers", () => { box.destroy(); scene.__settingsBox = null; scene.scene.start("DonateScene", { back: scene.scene.key }); }, { fontSize: 17, padY: 11, width: 320, primary: !isSupporter() }));
  box.add(addButton(scene, cx, panelTop + panelH - 52, "Done", () => { box.destroy(); scene.__settingsBox = null; }, { primary: true, fontSize: 22, padY: 14, width: 200 }));
  scene.__settingsBox = box;
}

/** A labelled on/off switch row inside the settings panel. */
function addSwitch(scene, box, labelText, y, getOn, setOn) {
  box.add(fitText(scene.add.text(44, y, labelText, {
    fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: COLORS.ink,
  }).setOrigin(0, 0.5), 184, 40, 12));
  const w = 72;
  const h = 40;
  const x = GAME_WIDTH - 44 - w;
  const g = scene.add.graphics();
  const state = scene.add.text(x - 10, y, "", {
    fontFamily: FONT, fontSize: "14px", color: COLORS.inkSoft,
  }).setOrigin(1, 0.5);
  box.add([g, state]);
  const paint = () => {
    const on = getOn();
    g.clear();
    g.fillStyle(on ? 0x6aa84f : 0xc9c2b4, 1);
    g.fillRoundedRect(x, y - h / 2, w, h, h / 2);
    g.lineStyle(2, 0x000000, 0.8);
    g.strokeRoundedRect(x, y - h / 2, w, h, h / 2);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(on ? x + w - h / 2 : x + h / 2, y, h / 2 - 4);
    g.lineStyle(1.5, 0x000000, 0.5);
    g.strokeCircle(on ? x + w - h / 2 : x + h / 2, y, h / 2 - 4);
    state.setText(on ? "On" : "Off");
  };
  box.add(scene.add.zone(x + w / 2 - 30, y, w + 110, h + 6).setInteractive({ useHandCursor: true })
    .onTap(() => { setOn(!getOn()); paint(); }));
  paint();
}

/** "Reset the Aviary?" Wipes ★ points, birds and perfect-game count. */
function confirmReset(scene) {
  if (scene.__resetBox?.scene) return;
  const w = getWallet();
  const close = () => { scene.__resetBox?.destroy(); scene.__resetBox = null; };
  scene.__resetBox = showDialog(scene, {
    title: "Reset the Aviary?",
    message: `This removes all ${w.points.toLocaleString()} ★ and all ${w.birds.length} bird${w.birds.length === 1 ? "" : "s"}.\nIt can't be undone.`,
    primary: { label: "Keep everything", onPress: close },
    secondary: { label: "Reset", onPress: () => { saveWallet(emptyWallet()); close(); scene.refreshWallet?.(); } },
    depth: 40,
  });
}
