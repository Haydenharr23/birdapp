// La Bruja (Wednesday's secret): a witch duel. A huge Wednesday flies around
// the sky throwing bursts of green magic at you.
//   • Drag along the bottom of the screen to move out of the way.
//   • Tap a green burst to pop it.
//   • Tap anywhere else to throw your own magic at her (its colour is your
//     bird's egg colour: Heather yellow, Espresso periwinkle…).
// A round is won with 3 bursts popped AND 3 direct hits on Wednesday. Win all
// 5 rounds (each faster than the last). A burst that hits you costs a heart;
// lose all 3 in a round and Wednesday wins. Hearts refill every round.

import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT } from "../../config.js";
import { FONT } from "../../ui/Common.js";
import { miniBirdKey } from "../../ui/SecretGames.js";
import { fullCollection } from "../../ui/PetArt.js";
import { isWitchLook } from "../../logic/Collection.js";
import { getWallet } from "../../ui/Points.js";
import { titleHeatherKey } from "../../ui/HomeBirds.js";
import { birdEggColor } from "../../ui/Eggs.js";
import { feedbackWrong } from "../../ui/Feedback.js";
import { pop, zap, whoosh } from "../../ui/Sfx.js";
import SecretScene from "./SecretScene.js";

export const DUEL_ROUNDS = 5;
export const POPS_NEEDED = 3;
export const HITS_NEEDED = 3;
const MOVE_ZONE = 690; // touches below this line move you
const PLAYER_Y = 760;
/** Round r (1-based): seconds between her bursts, burst speed, her flying speed. */
export const duelRound = (r) => ({ every: Math.max(0.6, 1.5 - (r - 1) * 0.2), speed: 190 + (r - 1) * 35, fly: 0.7 + (r - 1) * 0.18 });

const hex = (css) => parseInt(css.replace("#", ""), 16);

export default class WitchDuelScene extends SecretScene {
  constructor() { super("WitchDuelScene"); this.defaultSecret = "wednesday"; }

  create() {
    this.frame("La Bruja", { bg: 0x120e1e, sub: "Pop 3 bursts and hit her 3 times each round" });
    // a starry night
    for (let i = 0; i < 60; i++) this.add.circle(Phaser.Math.Between(0, GAME_WIDTH), Phaser.Math.Between(100, 680), Phaser.Math.FloatBetween(0.8, 2), 0xffffff, Phaser.Math.FloatBetween(0.3, 0.9));
    this.add.circle(330, 230, 34, 0xf6ecd2, 0.5);
    this.add.rectangle(GAME_WIDTH / 2, 810, GAME_WIDTH, 100, 0x231a2e);
    this.add.text(GAME_WIDTH / 2, 828, "drag here to move", { fontFamily: FONT, fontSize: "12px", color: "#8a7aa8" }).setOrigin(0.5);
    this.addHearts(3);
    this.roundText = this.add.text(GAME_WIDTH / 2, 152, "", { fontFamily: FONT, fontSize: "17px", fontStyle: "bold", color: "#d8c8ff" }).setOrigin(0.5).setDepth(50);
    // you: a witch you own (Witchspresso, Hexther…), else your default Heather
    const witch = fullCollection().find((i) => getWallet().birds.includes(i.id) && isWitchLook(i) && this.textures.exists(i.key));
    this.magic = hex(birdEggColor(witch?.bird ?? "Heather"));
    this.player = this.add.image(GAME_WIDTH / 2, PLAYER_Y, witch?.key ?? titleHeatherKey(this)).setDepth(20);
    this.player.setScale(Math.min(80 / this.player.width, 80 / this.player.height));
    this.player.setOrigin(0.5, 0.5);
    this.glow = this.add.circle(this.player.x, this.player.y, 46, this.magic, 0.25).setDepth(19);
    this.targetX = this.player.x;
    // Wednesday, huge
    this.wed = this.add.image(GAME_WIDTH / 2, 300, miniBirdKey(this, { secret: "secret:la-bruja", bird: "Wednesday", emoji: "🧙", tint: "#6ad86a" })).setDepth(10);
    this.wed.setScale(Math.min(170 / this.wed.width, 170 / this.wed.height));
    this.wedAura = this.add.circle(this.wed.x, this.wed.y, 95, 0x3cff6a, 0.15).setDepth(9);
    this.bursts = [];
    this.bolts = [];
    this.round = 0;
    this.t = 0;
    this.input.on("pointerdown", (p) => this.onDown(p));
    this.input.on("pointermove", (p) => { if (p.isDown && p.y >= MOVE_ZONE) this.targetX = Phaser.Math.Clamp(p.x, 40, GAME_WIDTH - 40); });
    this.nextRound();
  }

  nextRound() {
    this.round += 1;
    if (this.round > DUEL_ROUNDS) return this.victory();
    this.cfg = duelRound(this.round);
    this.pops = 0;
    this.hits = 0;
    this.heartsLeft = 3;
    this.hearts.set(3);
    this.clearShots();
    this.updateHud();
    this.live = false;
    this.banner(this.round === DUEL_ROUNDS ? "Final round!" : `Round ${this.round}`, { color: "#b8f27a" });
    this.time.delayedCall(1100, () => { this.live = true; this.nextShot = 0.6; });
  }

  updateHud() {
    this.roundText.setText(`Round ${Math.min(this.round, DUEL_ROUNDS)}/${DUEL_ROUNDS}  ·  Pops ${Math.min(this.pops, POPS_NEEDED)}/${POPS_NEEDED}  ·  Hits ${Math.min(this.hits, HITS_NEEDED)}/${HITS_NEEDED}`);
  }

  clearShots() {
    [...this.bursts, ...this.bolts].forEach((o) => o.destroy());
    this.bursts = [];
    this.bolts = [];
  }

  onDown(p) {
    if (!this.live || this.ended || this.paused) return;
    if (p.y >= MOVE_ZONE) { this.targetX = Phaser.Math.Clamp(p.x, 40, GAME_WIDTH - 40); return; }
    // a burst under the finger? pop it
    const hit = this.bursts.find((b) => Phaser.Math.Distance.Between(b.x, b.y, p.x, p.y) < 38);
    if (hit) {
      pop();
      this.sparkle(hit.x, hit.y, 0x3cff6a);
      this.bursts = this.bursts.filter((b) => b !== hit);
      hit.destroy();
      this.pops += 1;
      this.updateHud();
      return this.checkRound();
    }
    // otherwise, throw magic toward the tap
    if (this.time.now - (this.lastBolt ?? 0) < 280) return;
    this.lastBolt = this.time.now;
    zap();
    const b = this.add.circle(this.player.x, this.player.y - 40, 11, this.magic).setStrokeStyle(3, 0xffffff, 0.8).setDepth(15);
    const a = Math.atan2(p.y - b.y, p.x - b.x);
    b.vx = Math.cos(a) * 620;
    b.vy = Math.sin(a) * 620;
    this.bolts.push(b);
  }

  sparkle(x, y, color) {
    for (let i = 0; i < 10; i++) {
      const s = this.add.circle(x, y, 4, color).setDepth(30);
      const a = (i / 10) * Math.PI * 2;
      this.tweens.add({ targets: s, x: x + Math.cos(a) * 40, y: y + Math.sin(a) * 40, alpha: 0, duration: 380, onComplete: () => s.destroy() });
    }
  }

  checkRound() {
    if (this.pops >= POPS_NEEDED && this.hits >= HITS_NEEDED && this.live) {
      this.live = false;
      this.clearShots();
      this.time.delayedCall(500, () => this.nextRound());
    }
  }

  update(_, dtMs) {
    if (this.paused || this.bowing) return;
    const dt = dtMs / 1000;
    this.t += dt * (this.cfg?.fly ?? 1);
    // Wednesday swoops in a figure-of-eight across the sky
    this.wed.x = GAME_WIDTH / 2 + Math.sin(this.t * 1.1) * 120;
    this.wed.y = 330 + Math.sin(this.t * 2.2) * 90;
    this.wed.setFlipX(Math.cos(this.t * 1.1) < 0);
    this.wedAura.setPosition(this.wed.x, this.wed.y);
    // you glide toward your finger
    this.player.x += (this.targetX - this.player.x) * Math.min(1, dt * 12);
    this.glow.setPosition(this.player.x, this.player.y);
    if (!this.live) return;
    // her bursts
    this.nextShot -= dt;
    if (this.nextShot <= 0) {
      this.nextShot = this.cfg.every * Phaser.Math.FloatBetween(0.8, 1.2);
      whoosh();
      const b = this.add.circle(this.wed.x, this.wed.y + 40, 18, 0x3cff6a).setStrokeStyle(4, 0x0a3a14).setDepth(16);
      const aim = this.player.x + Phaser.Math.Between(-30, 30);
      const a = Math.atan2(PLAYER_Y - b.y, aim - b.x);
      b.vx = Math.cos(a) * this.cfg.speed;
      b.vy = Math.sin(a) * this.cfg.speed;
      this.tweens.add({ targets: b, scale: 1.15, duration: 200, yoyo: true, repeat: -1 });
      this.bursts.push(b);
    }
    for (const b of [...this.bursts]) {
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (Phaser.Math.Distance.Between(b.x, b.y, this.player.x, this.player.y) < 40) {
        this.bursts = this.bursts.filter((x) => x !== b);
        b.destroy();
        feedbackWrong(this, { subtle: true });
        if (this.loseHeart()) {
          this.live = false;
          this.clearShots();
          this.banner("Wednesday cackles…", { color: "#b8f27a", size: 28 });
          return this.lost("\"Ha! Come back when your spells have some bite, little witch.\"");
        }
      } else if (b.y > GAME_HEIGHT + 30 || b.x < -30 || b.x > GAME_WIDTH + 30) {
        this.bursts = this.bursts.filter((x) => x !== b);
        b.destroy();
      }
    }
    for (const b of [...this.bolts]) {
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (Phaser.Math.Distance.Between(b.x, b.y, this.wed.x, this.wed.y) < 70) {
        this.bolts = this.bolts.filter((x) => x !== b);
        b.destroy();
        this.sparkle(this.wed.x, this.wed.y, this.magic);
        this.wed.setTintFill(0xffffff);
        this.time.delayedCall(90, () => this.wed.clearTint());
        this.hits += 1;
        this.updateHud();
        this.checkRound();
      } else if (b.y < 90 || b.x < -20 || b.x > GAME_WIDTH + 20) {
        this.bolts = this.bolts.filter((x) => x !== b);
        b.destroy();
      }
    }
  }

  victory() {
    this.live = false;
    this.bowing = true;
    this.roundText.setText("You are the stronger witch!");
    // Wednesday floats down and bows
    this.tweens.add({ targets: [this.wed, this.wedAura], y: 520, angle: 0, duration: 900, ease: "Sine.easeOut" });
    this.tweens.add({ targets: this.wedAura, alpha: 0, duration: 900 });
    this.won("Wednesday lowers her wand. \"Fine. You're the stronger witch.\" She tips her hat… \"And thank you for the treats.\"");
  }
}
