// HH24 (a Heather secret): a black-and-white shopping trip. Shopping bags
// stand in a mall (3 at first, up to 6); different Heathers peek out of them, then duck down
// (the bags stay put). The Heather to find shows in the corner box
// for a moment; tap the bag she's in. Find her 10 times; the 10th is HH24
// herself, who's then yours. The bags never move. A wrong bag costs one of 3 hearts.
// Everything is grey: no colour at all (pictures are drawn in greyscale, and
// on WebGL the camera is greyscaled too).

import Phaser from "phaser";
import { GAME_WIDTH } from "../../config.js";
import { FONT } from "../../ui/Common.js";
import { PETS, fullCollection, preloadPetArt } from "../../ui/PetArt.js";
import { lazyReady } from "../../ui/LazyArt.js";
import { addLoadBar } from "../../ui/Loading.js";
import { chime, pop, rustle, whoosh } from "../../ui/Sfx.js";
import SecretScene from "./SecretScene.js";

export const FINDS_TO_WIN = 10;
/** Bags in round n (1-based): 3, then 4, 5 and 6 by the end. */
export const bagsFor = (n) => (n <= 3 ? 3 : n <= 6 ? 4 : n <= 8 ? 5 : 6);
/** How long the Heathers peek out of their bags in round n (ms): about 4.5 s, down to 3.5 s. */
export const peekMs = (n) => Math.max(3500, 4500 - (n - 1) * 110);
/** Bag swaps after they duck down: none (the bags stay put). */
export const swapsFor = () => 0;
/** How long the corner box shows who to find (ms). */
export const showMs = (n) => Math.max(1200, 2000 - (n - 1) * 90);

const GREY = { ink: 0x111111, dark: 0x2a2a2a, mid: 0x6a6a6a, light: 0xbdbdbd, paper: 0xf2f2f2 };
const BAG = { w: 96, h: 92 };
/** The bags say MUSIC, FEATHERS, SEEDS, in that order (repeating). */
export const BAG_SHOPS = ["MUSIC", "FEATHERS", "SEEDS"];
const SLOTS = {
  3: [[70, 610], [195, 610], [320, 610]],
  4: [[100, 520], [290, 520], [100, 700], [290, 700]],
  5: [[70, 520], [195, 520], [320, 520], [130, 700], [260, 700]],
  6: [[70, 520], [195, 520], [320, 520], [70, 700], [195, 700], [320, 700]],
};

/** A greyscale copy of a texture (made once, 256px at most). */
export function greyKey(scene, key) {
  const out = `${key}-grey`;
  if (scene.textures.exists(out)) return out;
  const src = scene.textures.get(key).getSourceImage();
  const s = Math.min(1, 256 / Math.max(src.width, src.height));
  const w = Math.max(1, Math.round(src.width * s)), h = Math.max(1, Math.round(src.height * s));
  const tex = scene.textures.createCanvas(out, w, h);
  const ctx = tex.getContext();
  ctx.drawImage(src, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const y = Math.round(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114);
    d[i] = d[i + 1] = d[i + 2] = y;
  }
  ctx.putImageData(img, 0, 0);
  tex.refresh();
  return out;
}

function buildMallArt(scene) {
  const make = (key, w, h, draw) => {
    if (scene.textures.exists(key)) return;
    const t = scene.textures.createCanvas(key, w, h);
    const c = t.getContext();
    c.lineWidth = 4; c.strokeStyle = "#111"; c.lineJoin = "round";
    draw(c); t.refresh();
  };
  // a shopping bag for each shop: paper front, folded top, two rope handles, the shop's name
  for (const shop of BAG_SHOPS) make(`mall-bag-${shop}`, BAG.w, BAG.h + 34, (c) => {
    c.beginPath(); c.lineWidth = 5; c.strokeStyle = "#222";
    c.arc(BAG.w * 0.33, 40, 16, Math.PI, 0); c.stroke();
    c.beginPath(); c.arc(BAG.w * 0.67, 40, 16, Math.PI, 0); c.stroke();
    c.lineWidth = 4; c.strokeStyle = "#111";
    c.fillStyle = "#d8d8d8"; c.beginPath(); c.moveTo(6, 34); c.lineTo(BAG.w - 6, 34); c.lineTo(BAG.w - 2, BAG.h + 30); c.lineTo(2, BAG.h + 30); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#bdbdbd"; c.fillRect(8, 36, BAG.w - 16, 12);
    c.fillStyle = "#555"; c.font = "bold 13px sans-serif"; c.textAlign = "center"; c.fillText(shop, BAG.w / 2, 82);
    c.strokeStyle = "#888"; c.lineWidth = 2; c.beginPath(); c.moveTo(BAG.w / 2 - 22, 92); c.lineTo(BAG.w / 2 + 22, 92); c.stroke();
  });
}

export default class MallScene extends SecretScene {
  constructor() { super("MallScene"); this.defaultSecret = "hh24"; }

  /** A dozen Heather looks (and HH24 herself): their pictures load when you press play. */
  preload() {
    const heathers = Phaser.Utils.Array.Shuffle(PETS.filter((p) => p.bird === "Heather" && p.url)).slice(0, 12);
    this.hh = fullCollection().find((i) => i.id === "secret:hh24");
    this.mallLooks = heathers;
    preloadPetArt(this, [...heathers, this.hh].filter(Boolean));
    addLoadBar(this);
  }

  create() {
    this.frame("HH24", { bg: 0x1a1a1a, color: "#f2f2f2", sub: "Remember who's in each bag" });
    if (this.renderer.type === Phaser.WEBGL) this.cameras.main.postFX.addColorMatrix().grayscale(1);
    this.addHearts(3);
    this.hearts.full = "#f2f2f2"; this.hearts.empty = "#4a4a4a";
    this.hearts.set(3);
    buildMallArt(this);
    this.drawMall();
    // the Heathers: every Heather look that's loaded, in greyscale (the 10th round is HH24 herself)
    this.looks = (this.mallLooks ?? []).filter((p) => lazyReady(this, p.key)).map((p) => greyKey(this, p.key));
    if (this.looks.length < 2) this.looks = [greyKey(this, this.textures.exists("heather") ? "heather" : "secret-placeholder")];
    const hh = this.hh;
    this.hhKey = hh?.key && lazyReady(this, hh.key) ? greyKey(this, hh.key) : this.looks[0];
    this.info = this.add.text(GAME_WIDTH / 2, 156, "", { fontFamily: FONT, fontSize: "18px", fontStyle: "bold", color: "#f2f2f2", stroke: "#000", strokeThickness: 4 }).setOrigin(0.5).setDepth(50);
    // the corner box: who to find
    this.box = this.add.container(GAME_WIDTH - 74, 262).setDepth(60);
    this.box.add(this.add.rectangle(0, 0, 112, 124, GREY.paper).setStrokeStyle(4, GREY.ink));
    this.box.add(this.add.text(0, -50, "FIND HER", { fontFamily: FONT, fontSize: "12px", fontStyle: "bold", color: "#111" }).setOrigin(0.5));
    this.boxPic = this.add.image(0, 8, this.looks[0]);
    this.boxQ = this.add.text(0, 8, "?", { fontFamily: FONT, fontSize: "56px", fontStyle: "bold", color: "#6a6a6a" }).setOrigin(0.5);
    this.box.add([this.boxPic, this.boxQ]);
    this.boxPic.setVisible(false);
    this.bags = [];
    this.found = 0;
    this.round();
  }

  drawMall() {
    const g = this.add.graphics().setDepth(0);
    // ceiling skylight, storefronts and a tiled floor
    g.fillStyle(0x3a3a3a, 1).fillRect(0, 130, GAME_WIDTH, 300);
    for (let x = 0; x < GAME_WIDTH; x += 48) g.fillStyle(0x4a4a4a, 1).fillRect(x + 4, 136, 40, 20);
    const shops = [["MUSIC", 0, 130], ["FEATHERS", 130, 130], ["SEEDS", 260, 130]];
    for (const [name, x, w] of shops) {
      g.fillStyle(0xd8d8d8, 1).fillRect(x + 6, 176, w - 12, 34);
      g.lineStyle(3, GREY.ink, 1).strokeRect(x + 6, 176, w - 12, 34);
      g.fillStyle(0xf2f2f2, 1).fillRect(x + 12, 218, w - 24, 170);
      g.lineStyle(3, GREY.ink, 1).strokeRect(x + 12, 218, w - 24, 170);
      g.lineStyle(2, 0x9a9a9a, 1).lineBetween(x + w / 2, 218, x + w / 2, 388);
      this.add.text(x + w / 2, 193, name, { fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: "#111" }).setOrigin(0.5).setDepth(1);
    }
    g.fillStyle(0x8a8a8a, 1).fillRect(0, 388, GAME_WIDTH, 456);
    for (let y = 388; y < 844; y += 40) for (let x = (y / 40) % 2 ? 0 : 40; x < GAME_WIDTH; x += 80) g.fillStyle(0x9e9e9e, 1).fillRect(x, y, 40, 40);
    g.lineStyle(4, GREY.ink, 1).lineBetween(0, 388, GAME_WIDTH, 388);
  }

  /** Place n bags, each with a Heather (the one to find in a random bag). */
  setBags(n, target) {
    this.bags.forEach((b) => { b.bag.destroy(); b.bird.destroy(); });
    const others = Phaser.Utils.Array.Shuffle(this.looks.filter((k) => k !== target));
    const fill = Array.from({ length: n - 1 }, (_, k) => others.length ? others[k % others.length] : target);
    const at = Phaser.Math.Between(0, n - 1);
    fill.splice(at, 0, target);
    this.bags = SLOTS[n].map(([x, y], i) => {
      const bird = this.add.image(x, y + 10, fill[i]).setDepth(5);
      bird.setScale(Math.min(78 / bird.width, 78 / bird.height));
      const bag = this.add.image(x, y, `mall-bag-${BAG_SHOPS[i % BAG_SHOPS.length]}`).setDepth(10).setInteractive({ useHandCursor: true });
      bag.on("pointerdown", () => this.pick(i));
      return { bag, bird, key: fill[i], x, y, right: i === at };
    });
  }

  async round() {
    if (this.ended) return;
    this.live = false;
    const n = this.found + 1;
    const last = n === FINDS_TO_WIN;
    const target = last ? this.hhKey : Phaser.Utils.Array.GetRandom(this.looks.filter((k) => k !== this.hhKey).length ? this.looks.filter((k) => k !== this.hhKey) : this.looks);
    this.info.setText(last ? "Last bag. Find HH24!" : `Find ${n} of ${FINDS_TO_WIN}`);
    this.boxPic.setVisible(false); this.boxQ.setVisible(true);
    this.setBags(bagsFor(n), target);
    // they all peek out, then duck down
    rustle();
    this.bags.forEach((b) => this.tweens.add({ targets: b.bird, y: b.y - 52, duration: 220, ease: "Back.easeOut" }));
    await this.wait(peekMs(n));
    if (this.ended) return;
    this.bags.forEach((b) => this.tweens.add({ targets: b.bird, y: b.y + 10, duration: 180 }));
    await this.wait(320);
    // later rounds: the bags shuffle around
    for (let s = 0; s < swapsFor(n) && !this.ended; s++) {
      const [a, c] = Phaser.Utils.Array.Shuffle([...this.bags.keys()]).slice(0, 2);
      await this.swap(this.bags[a], this.bags[c], Math.max(220, 420 - n * 20));
    }
    if (this.ended) return;
    // who to find, for a moment
    this.boxQ.setVisible(false);
    this.boxPic.setTexture(target).setVisible(true);
    this.boxPic.setScale(Math.min(90 / this.boxPic.width, 90 / this.boxPic.height));
    this.tweens.add({ targets: this.box, scale: { from: 1.15, to: 1 }, duration: 200 });
    chime();
    await this.wait(showMs(n));
    if (this.ended) return;
    this.boxPic.setVisible(false); this.boxQ.setVisible(true);
    this.info.setText("Which bag is she in?");
    this.live = true;
  }

  /** Two bags trade places (their Heathers go with them). */
  swap(a, b, ms) {
    whoosh();
    const [ax, ay, bx, by] = [a.x, a.y, b.x, b.y];
    [a.x, a.y, b.x, b.y] = [bx, by, ax, ay];
    return new Promise((done) => {
      this.tweens.add({ targets: [a.bag], x: bx, y: by, duration: ms, ease: "Sine.easeInOut" });
      this.tweens.add({ targets: [a.bird], x: bx, y: by + 10, duration: ms, ease: "Sine.easeInOut" });
      this.tweens.add({ targets: [b.bag], x: ax, y: ay, duration: ms, ease: "Sine.easeInOut" });
      this.tweens.add({ targets: [b.bird], x: ax, y: ay + 10, duration: ms, ease: "Sine.easeInOut", onComplete: () => this.time.delayedCall(60, done) });
    });
  }

  async pick(i) {
    if (!this.live || this.ended || this.paused) return;
    this.live = false;
    const b = this.bags[i];
    this.tweens.add({ targets: b.bird, y: b.y - 52, duration: 220, ease: "Back.easeOut" });
    if (b.right) {
      pop();
      this.found += 1;
      this.banner(this.found >= FINDS_TO_WIN ? "HH24!" : "Found her!", { color: "#f2f2f2", size: 30, ms: 600 });
      if (this.found >= FINDS_TO_WIN) return this.won("HH24 swings her seed bag. \"Let's go chirping. I'll buy a seed bag.\"");
      await this.wait(900);
      return this.round();
    }
    // wrong bag: a heart, and the right one pops up too
    this.banner("Wrong bag!", { color: "#bdbdbd", size: 28, ms: 600 });
    const right = this.bags.find((x) => x.right);
    this.tweens.add({ targets: right.bird, y: right.y - 52, duration: 220, delay: 250, ease: "Back.easeOut" });
    if (this.loseHeart()) return this.lost("She shopped till you dropped.");
    await this.wait(1300);
    this.round();
  }
}
