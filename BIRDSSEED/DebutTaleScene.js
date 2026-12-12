// BIRDSSEED's storybook (like CastleCrawl's book, ONCEUPONASEED/CastleTaleScene.js):
//   • "betrayal": after you win BIRDSSEED, ENCORE! with Bird'dela on your team.
//     The villain falls, everyone celebrates… then Bird'dela cackles, zaps all
//     six BIRDSSEED members with a beam of light (the screen goes white) and
//     becomes Super Bird'dela. Then the Fantastic Flock fight (DebutScene).
//   • "freed": after the Fantastic Flock beats her. The flock pulls off her
//     gauntlet, BIRDSSEED is freed, and you're declared a super hero: Birdcole
//     (and Super Heather, if a Heather was in the flock).
// The team, villain and flock come from the last ENCORE! (Pack.js record().encore).

import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { FONT, addButton } from "../src/game/ui/Common.js";
import { miniBirdKey, secretWon, startSecretGame } from "../src/game/ui/SecretGames.js";
import { fullCollection, itemKey } from "../src/game/ui/PetArt.js";
import { buildBirdinationTextures } from "../src/game/ui/BirdArt.js";
import { boom, chime, rustle, zap } from "../src/game/ui/Sfx.js";
import SecretScene from "../src/game/scenes/secret/SecretScene.js";
import { BIRDCOLE, BIRDDELA, DEBUT_HEROES, GAUNTLET_PINK, MEMBERS, SUPER_HEATHER, debutSecretId, nextFantasticSecret } from "./PackData.js";
import { getWallet } from "../src/game/ui/Points.js";
import { fantasticFlock } from "./Encore.js";
import { GAUNTLET_URL } from "./PackArt.js";
import { record } from "./Pack.js";
import { unlockSecret } from "../src/game/ui/Secrets.js";

const BOOK = { x: 22, y: 128, w: W - 44, h: 620 };
const ART = { x: BOOK.x + 26, y: BOOK.y + 30, w: BOOK.w - 52, h: 300 };
const SERIF = "Georgia, 'Times New Roman', serif";
const SUPERS = [...DEBUT_HEROES, "Birdphia"];
const fit = (img, size) => img.setScale(Math.min(size / img.width, size / img.height));
/** Any Heather counts for Super Heather: her looks and secrets, Cartoon Heather, a duo with her in it. */
export const isHeather = (item) => item?.bird === "Heather" || item?.id === "cockatiel-heather" || /\bheather\b/i.test(item?.name ?? "");
const names = (list) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`);

/** The tales: each page is { art, text } (text can use {team}, {villain}, {flock}). */
const TALES = {
  betrayal: [
    { art: "fall", text: "With one last blast of magic, {villain} tumbled out of the sky. The threat was over!" },
    { art: "party", text: "{team} and all six members of BIRDSSEED cheered, danced and sang. The aviary was safe!" },
    { art: "cackle", text: "But then, from the middle of the party, came a cackle. Bird'dela was laughing… and it was not a happy laugh." },
    { art: "beam", text: "She raised her wing, and a blinding beam of light shot out, striking all six members of BIRDSSEED at once!", flash: true },
    { art: "super", text: "When the light faded, Bird'dela was gone. In her place stood Super Bird'dela." },
    { art: "warning", text: "Bird'dela has absorbed the powers of all 6 members of BIRDSSEED, and you must now stop her!" },
  ],
  freed: [
    { art: "down", text: "Super Bird'dela spun out of the sky, her stolen magic fizzling into sparks." },
    { art: "gauntlet", text: "{flock}, the Fantastic Flock, swooped in and pulled the glowing gauntlet right off her wing." },
    { art: "free", text: "The gauntlet cracked, and out poured six streams of light: the powers of BIRDSSEED, back where they belonged!" },
    { art: "hero", text: "BIRDSSEED gathered around you. \"You didn't just save us,\" said Birdphia. \"You're a super hero!\"" },
  ],
};

export default class DebutTaleScene extends SecretScene {
  constructor() { super("DebutTaleScene"); this.defaultSecret = "encore"; }

  init(data) {
    super.init(data);
    this.taleId = TALES[data?.tale] ? data.tale : "betrayal";
    this.turning = false; this.closing = false; this.whiting = false; // (a scene object lives on between runs)
  }

  preload() {
    if (GAUNTLET_URL && !this.textures.exists("bs-gauntlet")) this.load.image("bs-gauntlet", GAUNTLET_URL);
  }

  create() {
    this.frame(this.taleId === "freed" ? "Fantastic Flock" : "BIRDSSEED, ENCORE!", { bg: 0x120a24, color: "#f0e0ff" });
    buildBirdinationTextures(this);
    const all = fullCollection();
    const saved = record().encore ?? {};
    const find = (id) => all.find((i) => i.id === id) ?? null;
    this.team = (saved.team ?? []).map(find).filter(Boolean);
    this.villain = saved.villain ? find(saved.villain) : null;
    this.flock = fantasticFlock(this.team);
    this.birddela = find(BIRDDELA);
    this.birdcole = find(BIRDCOLE);
    this.pages = TALES[this.taleId];
    this.input.on("pointerup", (p) => {
      if (p.y < 120 || p.y > 770 || this.dialog || this.turning) return;
      this.turn?.();
    });
    this.openBook();
  }

  keyFor(item, bird = "Espresso") {
    const k = item ? itemKey(this, item) : "secret-placeholder";
    return k !== "secret-placeholder" ? k : miniBirdKey(this, { bird: item?.bird ?? bird, emoji: "🐦", tint: "#c8b8e8" });
  }
  superKey(m) { return miniBirdKey(this, { secret: debutSecretId(m), emoji: "🎤", tint: MEMBERS[m].css }); }

  fill(text) {
    return text.replace("{team}", names(this.team.map((i) => i.name)) || "Your team")
      .replace("{villain}", this.villain?.name ?? "Espresso")
      .replace("{flock}", names(this.flock.map((i) => i.name)) || "Your birds");
  }

  // ---------- the book ----------

  openBook() {
    const g = this.add.graphics().setDepth(1);
    // a purple leather binding, gold trim, and a cream page
    g.fillStyle(0x3a1458, 1).fillRoundedRect(BOOK.x - 10, BOOK.y - 10, BOOK.w + 20, BOOK.h + 20, 18);
    g.lineStyle(4, 0x1a0628, 1).strokeRoundedRect(BOOK.x - 10, BOOK.y - 10, BOOK.w + 20, BOOK.h + 20, 18);
    g.fillStyle(0xf6ecdc, 1).fillRoundedRect(BOOK.x, BOOK.y, BOOK.w, BOOK.h, 10);
    g.lineStyle(2, 0xd8b06a, 1).strokeRoundedRect(BOOK.x + 10, BOOK.y + 10, BOOK.w - 20, BOOK.h - 20, 8);
    for (let k = 1; k <= 3; k++) g.lineStyle(1, 0xd8c8a8, 1).lineBetween(BOOK.x + BOOK.w + k * 2, BOOK.y + 6, BOOK.x + BOOK.w + k * 2, BOOK.y + BOOK.h - 6);
    this.pageText = this.add.text(W / 2, ART.y + ART.h + 30, "", {
      fontFamily: SERIF, fontSize: "19px", color: "#2a1438", align: "center", lineSpacing: 5, wordWrap: { width: BOOK.w - 60 },
    }).setOrigin(0.5, 0).setDepth(5);
    this.pageNum = this.add.text(W / 2, BOOK.y + BOOK.h - 22, "", { fontFamily: SERIF, fontSize: "13px", fontStyle: "italic", color: "#8a6a9a" }).setOrigin(0.5).setDepth(5);
    this.artParts = [];
    this.page = -1;
    this.turn = () => {
      if (this.turning || this.closing) return;
      this.page += 1;
      if (this.page >= this.pages.length) return this.end();
      this.showPage(this.pages[this.page], this.page > 0);
    };
    this.turnButton = addButton(this, W / 2, 800, "Turn the page ›", () => this.turn(), { primary: true, fontSize: 18, width: 220 }).setDepth(20);
    this.turn();
  }

  showPage(page, turned) {
    const draw = () => {
      this.artParts.forEach((o) => o.destroy());
      this.artParts = [];
      this.drawArt(page.art);
      this.pageText.setText(this.fill(page.text));
      this.pageNum.setText(`~ ${this.page + 1} ~`);
      if (this.page === this.pages.length - 1) this.turnButton.setVisible(false).destroy();
      if (this.page === this.pages.length - 1) this.turnButton = addButton(this, W / 2, 800, this.taleId === "betrayal" ? "⚡ Stop her! ›" : "📖 The End", () => this.turn(), { primary: true, fontSize: 18, width: 220, armDelay: 600 }).setDepth(20);
      if (page.flash) this.whiteOut();
    };
    if (!turned) return draw();
    // a page turn: a sheet sweeps across from the right
    this.turning = true;
    rustle();
    const sheet = this.add.rectangle(BOOK.x + BOOK.w, BOOK.y, BOOK.w, BOOK.h, 0xfaf2e4).setOrigin(1, 0).setDepth(150).setStrokeStyle(2, 0xd8b06a);
    sheet.setScale(0.02, 1);
    this.tweens.add({
      targets: sheet, scaleX: 1, duration: 260, ease: "Sine.easeIn",
      onComplete: () => {
        draw();
        sheet.setOrigin(0, 0).setX(BOOK.x);
        this.tweens.add({ targets: sheet, scaleX: 0.02, duration: 260, ease: "Sine.easeOut", onComplete: () => { sheet.destroy(); if (!this.whiting) this.turning = false; } });
      },
    });
  }

  /** The beam: the whole screen goes white, then the next page shows through it. */
  whiteOut() {
    this.whiting = true;
    this.turning = true;
    const white = this.add.rectangle(W / 2, H / 2, W, H, 0xffffff).setDepth(1000).setAlpha(0);
    this.time.delayedCall(1400, () => {
      zap(); boom();
      this.tweens.add({
        targets: white, alpha: 1, duration: 900, ease: "Cubic.easeIn",
        onComplete: () => this.time.delayedCall(500, () => {
          this.turning = false; this.whiting = false;
          this.page += 1;
          this.showPage(this.pages[this.page], false);
          this.tweens.add({ targets: white, alpha: 0, duration: 1100, onComplete: () => white.destroy() });
        }),
      });
    });
  }

  /** The last page: the book's done. */
  end() {
    this.closing = true;
    if (this.taleId === "betrayal") {
      chime();
      startSecretGame("fantastic", this);
      return;
    }
    // the ending: Birdcole, then Super Heather (if a Heather flew with the Fantastic Flock)
    const heather = this.flock.some(isHeather);
    // (already had Birdcole + Super Heather before this win → the next Fantastic Flock member)
    const member = nextFantasticSecret(getWallet().birds);
    // (Super Heather is unlocked right away, so it's yours even if you tap ↻ Play again on Birdcole's pop-up)
    const heatherNew = heather && !!unlockSecret(SUPER_HEATHER, { banner: false });
    const goHome = () => this.scene.start("HomeScene");
    const home = member ? () => secretWon(this, "fantastic", "A new member joins the Fantastic Flock!", goHome, member) : goHome;
    const line = "BIRDSSEED is free, and you're a super hero!";
    secretWon(this, "fantastic", line, heather ? () => secretWon(this, "fantastic", "Heather flew with the Fantastic Flock!", home, SUPER_HEATHER, { wasNew: heatherNew }) : home, BIRDCOLE);
  }

  // ---------- the pictures ----------

  drawArt(art) {
    const { x, y, w, h } = ART;
    const add = (o) => { this.artParts.push(o); o.setDepth?.(4); return o; };
    const maskShape = this.make.graphics({ add: false });
    maskShape.fillStyle(0xffffff, 1).fillRect(x, y, w, h);
    const mask = maskShape.createGeometryMask();
    this.artParts.push({ destroy: () => maskShape.destroy() });
    const m = (o) => { o.setMask(mask); return add(o); };
    const cx = x + w / 2, cy = y + h / 2;
    // the backdrop: a stage at night, with lights
    const g = m(this.add.graphics());
    const night = ["cackle", "beam", "super", "warning", "down"].includes(art);
    g.fillGradientStyle(night ? 0x1a0628 : 0x2a1a5a, night ? 0x1a0628 : 0x2a1a5a, night ? 0x4a0a3a : 0x6a3a9a, night ? 0x4a0a3a : 0x6a3a9a, 1).fillRect(x, y, w, h);
    g.fillStyle(0x000000, 0.35).fillRect(x, y + h - 46, w, 46);
    for (let k = 0; k < 5; k++) { g.fillStyle(night ? GAUNTLET_PINK.color : 0xfff0a0, 0.12).fillTriangle(x + 30 + k * 70, y, x + k * 70, y + h, x + 70 + k * 70, y + h); }
    const bird = (key, px, py, size) => m(fit(this.add.image(px, py, key), size));
    const supers = (py, size, opts = {}) => SUPERS.map((s, k) => {
      const img = bird(this.superKey(s), x + 26 + k * ((w - 52) / 5), py + (k % 2) * 10, size);
      if (opts.grey) img.setTint(0x6a6a7a).setAlpha(0.55);
      if (opts.bob) this.tweens.add({ targets: img, y: img.y - 10, duration: 420 + k * 40, yoyo: true, repeat: -1 });
      return img;
    });
    const teamRow = (list, py, size) => list.map((i, k) => bird(this.keyFor(i), x + w / 2 + (k - (list.length - 1) / 2) * Math.min(64, (w - 40) / Math.max(1, list.length)), py, size));
    const sparks = (px, py, colors) => {
      for (let k = 0; k < 14; k++) {
        const s = m(this.add.circle(px, py, 4, colors[k % colors.length]));
        const a = (k / 14) * Math.PI * 2;
        this.tweens.add({ targets: s, x: px + Math.cos(a) * 110, y: py + Math.sin(a) * 80, alpha: 0, duration: 900, delay: (k % 3) * 120, repeat: -1 });
      }
    };
    const birddelaKey = this.keyFor(this.birddela, "Bird'dela");
    const birdcoleKey = this.keyFor(this.birdcole, "Bird'dela");
    if (art === "fall" || art === "down") {
      const key = art === "fall" ? this.keyFor(this.villain) : birdcoleKey;
      const v = bird(key, cx, y + 90, 130);
      this.tweens.add({ targets: v, y: y + h - 70, angle: 200, duration: 1600, ease: "Quad.easeIn", repeat: -1, repeatDelay: 500 });
      sparks(cx, y + 90, art === "down" ? SUPERS.map((s) => MEMBERS[s].color) : [0xffe14a, 0xffffff]);
      if (art === "down") boom();
    } else if (art === "party") {
      supers(y + 70, 54, { bob: true });
      teamRow(this.team, y + h - 80, 66).forEach((img, k) => this.tweens.add({ targets: img, angle: { from: -10, to: 10 }, duration: 300 + k * 30, yoyo: true, repeat: -1 }));
      for (let k = 0; k < 8; k++) {
        const c = m(this.add.text(x + 20 + k * 40, y + 10, ["🎉", "✨", "🎶", "⭐"][k % 4], { fontSize: "22px" }));
        this.tweens.add({ targets: c, y: y + h - 30, angle: 360, duration: 1800 + k * 150, delay: k * 200, repeat: -1 });
      }
    } else if (art === "cackle") {
      supers(y + 60, 44, {}).forEach((i) => i.setAlpha(0.7));
      const b = bird(birddelaKey, cx, cy + 40, 150);
      this.tweens.add({ targets: b, angle: { from: -6, to: 6 }, duration: 120, yoyo: true, repeat: -1 });
      ["HA", "HA", "HA!"].forEach((t, k) => {
        const ha = m(this.add.text(cx - 90 + k * 90, y + 120 + (k % 2) * 30, t, { fontFamily: FONT, fontSize: "30px", fontStyle: "bold", color: GAUNTLET_PINK.css, stroke: "#000", strokeThickness: 5 }).setOrigin(0.5).setScale(0));
        this.tweens.add({ targets: ha, scale: 1, duration: 260, delay: 300 + k * 350, ease: "Back.easeOut" });
      });
    } else if (art === "beam") {
      const ring = supers(y + 70, 50, {});
      const b = bird(birddelaKey, cx, y + h - 80, 120);
      const beams = m(this.add.graphics());
      this.time.delayedCall(500, () => {
        zap();
        this.tweens.addCounter({
          from: 0, to: 1, duration: 800,
          onUpdate: (tw) => {
            const p = tw.getValue();
            beams.clear();
            for (const s of ring) {
              const ex = b.x + (s.x - b.x) * p, ey = b.y - 40 + (s.y - b.y + 40) * p;
              beams.lineStyle(14, GAUNTLET_PINK.color, 0.45).lineBetween(b.x, b.y - 40, ex, ey);
              beams.lineStyle(5, 0xffffff, 1).lineBetween(b.x, b.y - 40, ex, ey);
            }
          },
          onComplete: () => ring.forEach((s) => s.setTint(0xffffff)),
        });
      });
    } else if (art === "super" || art === "warning") {
      if (art === "warning") supers(y + h - 64, 40, { grey: true });
      const aura = m(this.add.circle(cx, cy - (art === "warning" ? 20 : 0), 96, GAUNTLET_PINK.color, 0.3));
      this.tweens.add({ targets: aura, scale: 1.2, alpha: 0.12, duration: 700, yoyo: true, repeat: -1 });
      bird(birdcoleKey, cx, cy - (art === "warning" ? 20 : 0), art === "warning" ? 170 : 200);
      if (art === "super") sparks(cx, cy, [GAUNTLET_PINK.color, 0xffffff]);
    } else if (art === "gauntlet") {
      teamRow(this.flock, y + h - 70, 70);
      const gl = this.textures.exists("bs-gauntlet") ? bird("bs-gauntlet", cx, y + 100, 120) : m(this.add.text(cx, y + 100, "🧤", { fontSize: "80px" }).setOrigin(0.5));
      const glow = m(this.add.circle(cx, y + 100, 70, GAUNTLET_PINK.color, 0.25));
      this.tweens.add({ targets: [gl, glow], y: y + 70, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      this.tweens.add({ targets: gl, angle: { from: -15, to: 15 }, duration: 300, yoyo: true, repeat: -1 });
    } else if (art === "free") {
      const rays = m(this.add.graphics());
      const ring = supers(y + 80, 54, { bob: true });
      ring.forEach((s, k) => { rays.lineStyle(10, MEMBERS[SUPERS[k]].color, 0.6).lineBetween(cx, y + h - 70, s.x, s.y); });
      if (this.textures.exists("bs-gauntlet")) bird("bs-gauntlet", cx, y + h - 70, 70).setTint(0x8a7a8a).setAngle(-30);
      chime();
    } else if (art === "hero") {
      supers(y + 60, 50, { bob: true });
      teamRow(this.flock, y + h - 80, 64);
      const star = m(this.add.text(cx, cy - 6, "⭐ SUPER HERO ⭐", { fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color: "#ffe14a", stroke: "#2a1438", strokeThickness: 6 }).setOrigin(0.5).setScale(0));
      this.tweens.add({ targets: star, scale: 1, duration: 500, ease: "Back.easeOut", delay: 300 });
    }
  }
}
