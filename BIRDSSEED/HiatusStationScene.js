// Hiatus Station (the BIRDSSEED pack): Birdriella's run. Hop her across the
// roads (paparazzi cars) and the tracks (the BIRDSSEED tour train) to
// Hiatus Station at the far end. Tap to hop forward; swipe left, right or
// down to hop that way. Bushes block the way. Getting hit costs one of 3
// hearts and sends her back to the last strip of grass she reached.
// Set off by losing BIRDSSEED, DEBUT! 5 times in a row (BIRDSSEED/DebutScene.js, Pack.js recordDebut).

import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { FONT } from "../src/game/ui/Common.js";
import { miniBirdKey } from "../src/game/ui/SecretGames.js";
import { feedbackWrong } from "../src/game/ui/Feedback.js";
import { step, warn } from "../src/game/ui/Sfx.js";
import SecretScene from "../src/game/scenes/secret/SecretScene.js";
import { MEMBERS } from "./PackData.js";

export const COLS = 9;
export const STATION_ROW = 34; // reach this row to win
const CELL = W / COLS;
const PLAYER_Y = 640; // where the camera keeps her (screen y)
const CAR_COLORS = Object.values(MEMBERS).map((m) => m.color);

/** The rows from the start (row 0) to the station: { type: grass | road | rail | station, ... }. */
export function buildRows(random = Math.random) {
  const rows = [{ type: "grass", bushes: [] }, { type: "grass", bushes: [] }];
  while (rows.length < STATION_ROW - 1) {
    const r = rows.length;
    const hard = r / STATION_ROW; // 0 → 1 along the way
    const roll = random();
    if (roll < 0.55) {
      const lanes = 1 + Math.floor(random() * (hard > 0.5 ? 4 : 3));
      for (let k = 0; k < lanes && rows.length < STATION_ROW - 1; k++) {
        const dir = random() < 0.5 ? -1 : 1;
        const speed = (70 + random() * 70) * (1 + hard * 0.9);
        const len = random() < 0.3 ? 2 : 1;
        const gap = (len + 2 + Math.floor(random() * 3)) * CELL;
        const cars = [];
        for (let x = random() * gap; x < W + gap * 2; x += gap + len * CELL) cars.push({ x, color: CAR_COLORS[Math.floor(random() * CAR_COLORS.length)] });
        rows.push({ type: "road", dir, speed, len, gap, cars, span: cars.length * (gap + len * CELL) });
      }
    } else if (roll < 0.72 && rows.at(-1).type !== "rail") {
      rows.push({ type: "rail", dir: random() < 0.5 ? -1 : 1, next: 1 + random() * 3, train: null, warnFor: 1.1 });
    } else {
      const bushes = [];
      const n = Math.floor(random() * 3);
      for (let k = 0; k < n; k++) { const c = Math.floor(random() * COLS); if (c !== 4 && !bushes.includes(c)) bushes.push(c); }
      rows.push({ type: "grass", bushes });
    }
  }
  rows.push({ type: "grass", bushes: [] });
  rows.push({ type: "station" });
  return rows;
}

export default class HiatusStationScene extends SecretScene {
  constructor() { super("HiatusStationScene"); this.defaultSecret = "birdriella"; }

  create() {
    this.frame("Hiatus Station", { bg: 0x1a2a14, color: "#f3ffe8", sub: "Tap to hop · swipe to hop sideways" });
    this.addHearts(3, 116);
    this.paused = false;
    this.rows = buildRows();
    this.row = 0; this.col = 4; this.safeRow = 0; this.best = 0;
    this.cam = 0;
    this.invulnUntil = 0;
    this.g = this.add.graphics().setDepth(1);
    // a header band over the far rows, so the title, hearts and progress stay clear
    this.add.rectangle(W / 2, 0, W, 2 * 168, 0x1a2a14).setDepth(10);
    this.player = this.add.image(0, 0, miniBirdKey(this, { secret: "secret:bs-birdriella", emoji: "🐦", tint: "#f2d16b" })).setDepth(5);
    this.player.setScale(Math.min(44 / this.player.width, 44 / this.player.height));
    this.hop = 0; // 0 → 1 while hopping (a little lift)
    this.sign = this.add.text(W / 2, 0, "HIATUS STATION", { fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color: "#ffffff", backgroundColor: "#5a1a8a", padding: { x: 12, y: 6 } }).setOrigin(0.5).setDepth(3);
    this.progress = this.add.text(W / 2, 148, "", { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#f3ffe8" }).setOrigin(0.5).setDepth(20);
    this.input.on("pointerdown", (p) => { this.press = p.y > 130 ? { x: p.x, y: p.y } : null; });
    this.input.on("pointerup", (p) => {
      if (!this.press || this.ended || this.paused || this.dialog) return;
      const dx = p.x - this.press.x, dy = p.y - this.press.y;
      this.press = null;
      if (Math.hypot(dx, dy) < 24 || dy < -Math.abs(dx)) this.move(1, 0); // a tap, or a swipe up
      else if (Math.abs(dx) > Math.abs(dy)) this.move(0, Math.sign(dx));
      else this.move(-1, 0);
    });
  }

  rowY(r) { return PLAYER_Y - (r - this.cam) * CELL; }

  move(dr, dc) {
    const r = this.row + dr, c = this.col + dc;
    if (r < 0 || c < 0 || c >= COLS) return;
    const row = this.rows[r];
    if (row.type === "grass" && row.bushes.includes(c)) return; // a bush
    this.row = r; this.col = c;
    this.hop = 1;
    step(dc !== 0);
    if (row.type === "grass") this.safeRow = Math.max(this.safeRow, r);
    this.best = Math.max(this.best, r);
    if (row.type === "station") this.arrive();
  }

  arrive() {
    this.banner("Hiatus Station!", { color: "#e0b8ff", y: 360, ms: 1400 });
    this.won("Birdriella made it. Nobody's touching her now.");
  }

  /** Hit by a car or the train: a heart, then back to the last grass. */
  hit() {
    if (this.time.now < this.invulnUntil || this.ended) return;
    this.invulnUntil = this.time.now + 1300;
    feedbackWrong(this, { subtle: true });
    if (this.loseHeart()) return this.lost("Birdriella got flattened before Hiatus Station. Hands off!");
    this.row = this.safeRow;
    this.col = 4;
    const bushes = this.rows[this.row].bushes ?? [];
    while (bushes.includes(this.col)) this.col = (this.col + 1) % COLS;
  }

  update(time, delta) {
    if (!this.g) return;
    const dt = Math.min(delta, 50) / 1000;
    const live = !this.ended && !this.paused && !this.dialog;
    if (live) {
      for (const row of this.rows) {
        if (row.type === "road") {
          for (const car of row.cars) {
            car.x += row.dir * row.speed * dt;
            if (row.dir > 0 && car.x > W + CELL * 2) car.x -= row.span;
            if (row.dir < 0 && car.x < -CELL * 2 - row.len * CELL) car.x += row.span;
          }
        } else if (row.type === "rail") {
          if (!row.train) {
            row.next -= dt;
            if (row.next <= 0) row.train = { t: 0, x: row.dir > 0 ? -CELL * 10 : W + CELL * 2 };
          } else {
            row.train.t += dt;
            if (row.train.t > row.warnFor) row.train.x += row.dir * 720 * dt;
            if (row.train.t > row.warnFor + 2.2) { row.train = null; row.next = 2 + Math.random() * 3; }
          }
          if (row.train && Math.abs(this.rows.indexOf(row) - this.row) < 1 && row.train.t > row.warnFor - 0.4 && row.train.t < row.warnFor - 0.35) warn();
        }
      }
      // is she being hit?
      const here = this.rows[this.row];
      const px = (this.col + 0.5) * CELL;
      const reach = CELL * 0.35; // (her half-width, a little forgiving)
      if (here.type === "road" && here.cars.some((car) => px > car.x - reach && px < car.x + here.len * CELL - 6 + reach)) this.hit();
      if (here.type === "rail" && here.train && here.train.t > here.warnFor && px > here.train.x && px < here.train.x + CELL * 8) this.hit();
    }
    this.cam += (Math.max(0, this.row - 1) - this.cam) * Math.min(1, dt * 6);
    this.hop = Math.max(0, this.hop - dt * 7);
    this.draw(time);
  }

  draw(time) {
    const g = this.g;
    g.clear();
    const first = Math.floor(this.cam) - 5;
    for (let r = first; r < Math.min(this.rows.length, first + 22); r++) {
      const row = this.rows[r] ?? { type: "grass", bushes: [] }; // (behind the start: more grass)
      const y = this.rowY(r) - CELL / 2;
      if (y > H || y + CELL < 168) continue;
      if (row.type === "grass") {
        g.fillStyle(r % 2 ? 0x5aa83a : 0x64b444, 1); g.fillRect(0, y, W, CELL);
        for (const c of row.bushes) {
          g.fillStyle(0x2a6a2a, 1); g.fillCircle((c + 0.5) * CELL, y + CELL / 2, CELL * 0.42);
          g.fillStyle(0x3a8a3a, 1); g.fillCircle((c + 0.42) * CELL, y + CELL * 0.42, CELL * 0.26);
        }
      } else if (row.type === "road") {
        g.fillStyle(0x3a3a44, 1); g.fillRect(0, y, W, CELL);
        g.fillStyle(0xf2f2f2, 0.5);
        for (let x = 6; x < W; x += 44) g.fillRect(x, y + CELL - 3, 22, 2);
        for (const car of row.cars) {
          const w = row.len * CELL - 6;
          g.fillStyle(0x000000, 0.3); g.fillRoundedRect(car.x + 3, y + 8, w, CELL - 10, 8);
          g.fillStyle(car.color, 1); g.fillRoundedRect(car.x, y + 5, w, CELL - 10, 8);
          g.fillStyle(0xd8f0ff, 0.9);
          const front = row.dir > 0 ? car.x + w - 14 : car.x + 4;
          g.fillRect(front, y + 10, 10, CELL - 20);
          // a camera flash now and then (paparazzi!)
          if (Math.sin(time / 120 + car.x) > 0.97) { g.fillStyle(0xffffff, 0.9); g.fillCircle(car.x + w / 2, y + 6, 8); }
        }
      } else if (row.type === "rail") {
        g.fillStyle(0x6a5440, 1); g.fillRect(0, y, W, CELL);
        g.fillStyle(0x3a2a1c, 1); for (let x = 2; x < W; x += 18) g.fillRect(x, y + 4, 8, CELL - 8);
        g.fillStyle(0xc8c8d0, 1); g.fillRect(0, y + 10, W, 3); g.fillRect(0, y + CELL - 13, W, 3);
        const tr = row.train;
        if (tr && tr.t < row.warnFor) {
          // the warning light
          const on = Math.floor(tr.t * 8) % 2 === 0;
          g.fillStyle(on ? 0xff3a3a : 0x5a1a1a, 1); g.fillCircle(W - 14, y + CELL / 2, 8);
          g.fillStyle(0xff3a3a, on ? 0.18 : 0.06); g.fillRect(0, y, W, CELL);
        }
        if (tr && tr.t >= row.warnFor) {
          g.fillStyle(0x5a1a8a, 1); g.fillRoundedRect(tr.x, y + 3, CELL * 8, CELL - 6, 10);
          g.fillStyle(0xf2d16b, 1);
          for (let k = 0; k < 8; k++) g.fillRect(tr.x + k * CELL + 8, y + 9, CELL - 16, 10);
        }
      } else if (row.type === "station") {
        g.fillStyle(0x3a1a5a, 1); g.fillRect(0, y - CELL * 3, W, CELL * 4);
        g.fillStyle(0xa64dff, 1); g.fillRect(0, y + CELL - 8, W, 8);
        g.fillStyle(0xe0c8ff, 0.4); for (let x = 0; x < W; x += 30) g.fillRect(x, y - CELL * 3, 2, CELL * 4);
        this.sign.setY(y - CELL * 1.6);
      }
    }
    if (this.rowY(STATION_ROW) > H + 200 || this.rowY(STATION_ROW) < 0) this.sign.setY(-200);
    const blink = this.time.now < this.invulnUntil && Math.floor(time / 90) % 2;
    this.player.setPosition((this.col + 0.5) * CELL, this.rowY(this.row) - this.hop * 14).setAlpha(blink ? 0.3 : 1).setDepth(5);
    this.progress.setText(`${Math.max(0, STATION_ROW - this.best)} rows to Hiatus Station`);
  }
}
