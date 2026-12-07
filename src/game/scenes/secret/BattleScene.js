// SCP: H1128 (Analog Heather's secret): you angered Heather 5 times in a row,
// and now Hateful Heather wants a battle. Pick 3 of your birds and fight her
// turn by turn (rules in logic/Battle.js). Each bird's type comes from its
// colours; her mood (and so her type) shifts every turn, so swap to the
// bird that's strong against it. Beat her for SCP: H1128.

import Phaser from "phaser";
import { GAME_WIDTH } from "../../config.js";
import { FONT, addButton } from "../../ui/Common.js";
import { fullCollection, itemKey } from "../../ui/PetArt.js";
import { getWallet } from "../../ui/Points.js";
import { titleHeatherKey } from "../../ui/HomeBirds.js";
import { buildBirdinationTextures } from "../../ui/BirdArt.js";
import { POWER, TYPE_INFO, createBattle, effectiveness, makeFighter, playTurn, typeFromPixels, MOVES } from "../../logic/Battle.js";
import { boom, pop, zap } from "../../ui/Sfx.js";
import SecretScene from "./SecretScene.js";

const TEAM = 3;

/** A picture's type, from its colours (cached per texture). */
const typeCache = new Map();
function typeOfKey(scene, key) {
  if (typeCache.has(key)) return typeCache.get(key);
  let type = "air";
  try {
    const src = scene.textures.get(key).getSourceImage();
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(src, 0, 0, 64, 64);
    type = typeFromPixels(ctx.getImageData(0, 0, 64, 64).data);
  } catch { /* unreadable → air */ }
  typeCache.set(key, type);
  return type;
}

const fit = (img, size) => img.setScale(Math.min(size / img.width, size / img.height));

export default class BattleScene extends SecretScene {
  constructor() { super("BattleScene"); this.defaultSecret = "heather"; }

  create() {
    this.frame("SCP: H1128", { bg: 0x1a0c0c, color: "#ffd8d0", sub: "Pick 3 birds to battle Hateful Heather" });
    buildBirdinationTextures(this);
    this.pickTeam();
  }

  // ---------- picking your team ----------
  pickTeam() {
    const owned = getWallet().birds;
    let birds = fullCollection().filter((i) => owned.includes(i.id) && !i.supporterOnly && this.textures.exists(itemKey(this, i)) && itemKey(this, i) !== "secret-placeholder");
    birds.sort((a, b) => (POWER[b.tier] ?? 1) - (POWER[a.tier] ?? 1));
    birds = birds.slice(0, 15);
    if (!birds.length) birds = [{ id: "classic", name: "Heather", tier: "uncommon", key: titleHeatherKey(this) }];
    this.picked = [];
    this.pickLayer = this.add.container(0, 0);
    const cols = 3, cell = 112, left = (GAME_WIDTH - cols * cell) / 2;
    birds.forEach((item, i) => {
      const x = left + (i % cols) * cell + cell / 2, y = 170 + Math.floor(i / cols) * 118;
      const key = item.key && this.textures.exists(item.key) ? item.key : itemKey(this, item);
      const type = typeOfKey(this, key);
      const bg = this.add.rectangle(x, y + 40, cell - 8, 110, 0x2e1a1a).setStrokeStyle(3, 0x5a2a2a).setInteractive({ useHandCursor: true });
      const img = fit(this.add.image(x, y + 26, key), 64);
      const name = this.add.text(x, y + 72, item.name, { fontFamily: FONT, fontSize: "11px", color: "#ffd8d0", align: "center", wordWrap: { width: cell - 14 } }).setOrigin(0.5);
      const badge = this.add.text(x, y - 6, `${TYPE_INFO[type].emoji} ${TYPE_INFO[type].name}`, { fontFamily: FONT, fontSize: "11px", fontStyle: "bold", color: "#fff", backgroundColor: `#${TYPE_INFO[type].color.toString(16).padStart(6, "0")}`, padding: { x: 5, y: 2 } }).setOrigin(0.5);
      this.pickLayer.add([bg, img, name, badge]);
      bg.on("pointerdown", () => {
        const at = this.picked.findIndex((p) => p.item === item);
        if (at >= 0) { this.picked.splice(at, 1); bg.setStrokeStyle(3, 0x5a2a2a); }
        else if (this.picked.length < TEAM) { this.picked.push({ item, key, type }); bg.setStrokeStyle(4, 0xf2d16b); }
        pop();
        this.goBtn.setText(this.picked.length ? `Battle with ${this.picked.length} ▶` : "Pick your birds");
      });
    });
    this.pickLayer.add(this.add.text(GAME_WIDTH / 2, 118, "💧 beats 🔥 · 🔥 beats 🌿 · 🌿 beats 🌪 · 🌪 beats 💧", { fontFamily: FONT, fontSize: "13px", color: "#ffd8d0" }).setOrigin(0.5));
    this.goBtn = addButton(this, GAME_WIDTH / 2, 790, "Pick your birds", () => { if (this.picked.length) this.startBattle(); }, { primary: true, width: 280 });
    this.pickLayer.add(this.goBtn);
  }

  // ---------- the battle ----------
  startBattle() {
    this.pickLayer.destroy();
    this.subText.setText("Her mood shifts every turn. Swap to the bird that beats it!");
    this.team = this.picked.map((p) => ({ ...makeFighter({ name: p.item.name, type: p.type, tier: p.item.tier }), key: p.key }));
    this.st = createBattle(this.team);
    // Hateful Heather, top right
    const bossKey = this.textures.exists("pet-secret:hateful-heather") ? "pet-secret:hateful-heather" : "angry-heather";
    this.add.ellipse(280, 330, 190, 40, 0x3a1414);
    this.boss = fit(this.add.image(280, 250, bossKey).setTint(0xff6a6a), 170);
    this.tweens.add({ targets: this.boss, x: 284, duration: 60, yoyo: true, repeat: -1 }); // she never stops shaking
    this.bossBar = this.hpBar(24, 150, "Hateful Heather");
    this.moodText = this.add.text(24, 196, "", { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#fff", padding: { x: 6, y: 3 } });
    // your bird, bottom left
    this.add.ellipse(110, 560, 190, 40, 0x2e1a1a);
    this.mine = this.add.image(110, 480, this.team[0].key);
    this.myBar = this.hpBar(GAME_WIDTH - 196, 420, "");
    this.log = this.add.text(GAME_WIDTH / 2, 615, "", { fontFamily: FONT, fontSize: "16px", color: "#ffd8d0", align: "center", wordWrap: { width: GAME_WIDTH - 40 } }).setOrigin(0.5);
    this.buttons = this.add.container(0, 0);
    this.refresh();
    this.say(`Hateful Heather is ${TYPE_INFO[this.st.boss.mood].name.toUpperCase()} with rage!`);
    this.showMoves();
  }

  hpBar(x, y, label) {
    const name = this.add.text(x, y, label, { fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: "#ffd8d0" });
    this.add.rectangle(x, y + 26, 172, 14, 0x2a1010).setOrigin(0, 0.5).setStrokeStyle(2, 0x000000);
    const fill = this.add.rectangle(x + 2, y + 26, 168, 10, 0x6ad86a).setOrigin(0, 0.5);
    const num = this.add.text(x + 172, y + 38, "", { fontFamily: FONT, fontSize: "12px", color: "#ffd8d0" }).setOrigin(1, 0);
    return { name, fill, num };
  }

  setBar(bar, hp, max) {
    const f = Math.max(0, hp / max);
    this.tweens.add({ targets: bar.fill, width: 168 * f, duration: 300 });
    bar.fill.setFillStyle(f > 0.5 ? 0x6ad86a : f > 0.2 ? 0xf2c84a : 0xe84a3a);
    bar.num.setText(`${hp} / ${max}`);
  }

  refresh() {
    const me = this.team[this.st.active];
    this.mine.setTexture(me.key);
    fit(this.mine, 130);
    this.myBar.name.setText(`${me.name}  ${TYPE_INFO[me.type].emoji}`);
    this.setBar(this.myBar, me.hp, me.maxHp);
    this.setBar(this.bossBar, this.st.boss.hp, this.st.boss.maxHp);
    const mood = TYPE_INFO[this.st.boss.mood];
    this.moodText.setText(`Mood: ${mood.emoji} ${mood.name}`).setBackgroundColor(`#${mood.color.toString(16).padStart(6, "0")}`);
  }

  say(text) { this.log.setText(text); }

  showMoves() {
    this.buttons.removeAll(true);
    if (this.ended) return;
    const me = this.team[this.st.active];
    const m = effectiveness(me.type, this.st.boss.mood);
    const hint = m === 2 ? " ✦" : m === 0.5 ? " ↓" : "";
    this.buttons.add(addButton(this, GAME_WIDTH / 2, 680, `${TYPE_INFO[me.type].emoji} ${MOVES[me.type]}${hint}`, () => this.act("attack"), { primary: true, width: 300 }));
    this.buttons.add(addButton(this, GAME_WIDTH / 2 - 76, 742, "🐦 Peck", () => this.act("peck"), { width: 144, fontSize: 16 }));
    this.buttons.add(addButton(this, GAME_WIDTH / 2 + 76, 742, "🔁 Swap", () => this.showSwap(), { width: 144, fontSize: 16 }));
  }

  showSwap() {
    this.buttons.removeAll(true);
    this.team.forEach((f, i) => {
      if (i === this.st.active) return;
      const m = effectiveness(f.type, this.st.boss.mood);
      const label = `${TYPE_INFO[f.type].emoji} ${f.name} (${f.hp})${m === 2 ? " ✦" : ""}`;
      const b = addButton(this, GAME_WIDTH / 2, 680 + this.buttons.length * 54, label, () => { if (f.hp > 0) this.act(["swap", i]); }, { width: 320, fontSize: 15 });
      if (f.hp <= 0) b.setAlpha(0.4);
      this.buttons.add(b);
    });
    this.buttons.add(addButton(this, GAME_WIDTH / 2, 680 + this.buttons.length * 54, "‹ Back", () => this.showMoves(), { width: 160, fontSize: 15 }));
  }

  async act(move) {
    if (this.busy || this.ended || this.paused) return;
    this.busy = true;
    this.buttons.removeAll(true);
    for (const e of playTurn(this.st, move)) {
      if (e.kind === "hit") {
        const target = e.who === "boss" ? this.boss : this.mine;
        const note = e.mult === 2 ? " It's super effective!" : e.mult === 0.5 ? " It's not very effective…" : "";
        this.say(`${e.by} used ${e.move}! −${e.dmg}${note}`);
        e.who === "boss" ? zap() : boom();
        this.tweens.add({ targets: target, alpha: 0.2, duration: 80, yoyo: true, repeat: 2 });
        if (e.who === "you") this.cameras.main.shake(160, 0.008);
        this.refresh();
        await this.wait(1100);
      } else if (e.kind === "swap") {
        this.say(e.forced ? `Go, ${e.name}!` : `Come back! Go, ${e.name}!`);
        this.refresh();
        await this.wait(800);
      } else if (e.kind === "faint") {
        this.say(`${e.name} can't go on!`);
        this.tweens.add({ targets: this.mine, y: this.mine.y + 40, alpha: 0, duration: 400, yoyo: true });
        await this.wait(1000);
      } else if (e.kind === "mood") {
        this.say(`Her rage shifts… she's ${TYPE_INFO[e.mood].name.toUpperCase()} now!`);
        this.refresh();
        await this.wait(800);
      } else if (e.kind === "won") {
        this.tweens.killTweensOf(this.boss);
        this.tweens.add({ targets: this.boss, alpha: 0, scale: this.boss.scale * 0.3, angle: 200, duration: 900 });
        this.say("Hateful Heather fades into static…");
        return this.won("Something crawled out of the static where she was. It is not Heather. Not anymore.");
      } else if (e.kind === "lost") {
        this.say("Your birds are out of fight.");
        return this.lost("Hateful Heather is still out there. Watching.");
      }
    }
    this.busy = false;
    this.showMoves();
  }
}
