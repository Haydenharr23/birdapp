// Birdination — the curtain opens on a dark stage; a narrow spotlight shows one
// feature of a bird for 5 seconds. Pick the species from 4 choices.
// The rules live in logic/Birdination.js; the birds are drawn in ui/BirdArt.js.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import {
  ART_SIZE, BIRDS, LIVES, pickPetRounds, REVEAL_TIME, TOTAL_ROUNDS, answer, pickSpot, birdIn, createGame, nextQuestion, spotlightAt,
  AXE_CHANCE, BARN_BIRDS, BARN_SPOT_TIME, BARN_TO_WIN, answerAxe, askAxe,
} from "../logic/Birdination.js";
import { buildAxeTexture, buildBarnTextures } from "../ui/BirdArtBarn.js";
import { secretLost, secretWon } from "../ui/SecretGames.js";
import { secretGameWanted, triggerSecretGame } from "../ui/SecretHook.js";
import { FONT, NAME_FONTS, addHomeButton, confirmLeave, showDialog } from "../ui/Common.js";
import { Hearts, feedbackCorrect, feedbackWrong } from "../ui/Feedback.js";
import { playJumpscare } from "../ui/Jumpscare.js";
import { addPastelBackdrop, darkTone } from "../ui/Backdrop.js";
import { getSettings, setSetting } from "../ui/Settings.js";
import { levelOf, tierOf } from "../logic/Difficulty.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { buildBirdinationTextures } from "../ui/BirdArt.js";
import { chime, chirp, tick, trill, whoosh } from "../ui/Sfx.js";
import { earnPoints, getWallet, payoutText, saveWallet } from "../ui/Points.js";
import { answerDivination, birdinationUnlocked, quizBirds } from "../logic/Wallet.js";
import { addPlayers, buildPetQuizBirds, freePetQuizBirds, petQuizItems } from "../ui/Players.js";
import { preloadPetArt } from "../ui/PetArt.js";
import { addLoadBar } from "../ui/Loading.js";
import { lazyCanvas } from "../ui/LazyArt.js";

const FRAME = 300; // on-screen size of the stage
const FX = (GAME_WIDTH - FRAME) / 2;
const FY = 140;
const ART_SCALE = FRAME / ART_SIZE;
const SPOT_HOLE = 46; // the bn-spot hole is clear to r 30 and fades out by 52; this sizes it so ~focal.r shows
const CHOICE_Y = 514;

export default class BirdinationScene extends Phaser.Scene {
  constructor() {
    super("BirdinationScene");
  }

  init(data) {
    this.quick = data?.quick ?? null;
    // Pearl's barn (the Pearl secret): barn birds, a faster, dimmer light, 10 right answers to win
    this.barn = data?.secret === "barn";
    this.secretGame = data?.secretGame ?? (this.barn ? "pearl" : null);
    // The Feather Oracle (from the Aviary): the same spotlight game, one locked
    // bird, and a right answer adopts it. { id, choices }, already paid for.
    // Used once, then removed, so the next ordinary Birdination game can never inherit it.
    this.divination = data?.divination?.id ? data.divination : null;
    if (data) delete data.divination;
  }

  /** The pet look(s) this game asks about: their pictures load now, when you press play. */
  preload() {
    this.petShow = [];
    if (this.barn) return;
    const items = petQuizItems();
    if (this.divination) this.petShow = this.divination.id.startsWith("pet-") ? [this.divination.id] : [];
    else {
      // one round of a pet bird look you've unlocked: name the exact look (pickPetRounds)
      const owned = getWallet().birds;
      this.petShow = pickPetRounds(Math.random, items.filter((i) => owned.includes(i.id)).map((i) => ({ id: `pet-${i.id}`, tier: i.tier })));
    }
    preloadPetArt(this, items.filter((i) => this.petShow.includes(`pet-${i.id}`)));
    addLoadBar(this);
    this.events.once("shutdown", () => freePetQuizBirds(this));
  }

  create() {
    if (this.barn) this.drawBarn();
    else {
      addPlayers(this, "birdination", { heather: [64, 846, 130], buddy: ["Pearl", GAME_WIDTH - 58, 846, 92, { flip: true }] }); // Heather teaching Pearl, the youngest, from opposite corners so wide looks never crowd (ui/Players.js)
      addPastelBackdrop(this);
    }
    buildBirdinationTextures(this);
    buildBarnTextures(this);
    buildAxeTexture(this);
    this.axeAfter = 0; // the axe comes on after this round (0 = not this game)
    // Locked until you've collected enough Aviary birds
    if (!this.barn && !this.divination && !birdinationUnlocked(getWallet())) return this.showLocked();
    if (this.barn) {
      // every barn bird once, plus one more, in random order (10 right answers win; 3 wrong lose)
      const ids = Phaser.Utils.Array.Shuffle(BARN_BIRDS.map((b) => b.id));
      this.state = createGame({ order: [...ids, ids[0]], pool: BARN_BIRDS, spotTime: BARN_SPOT_TIME, rounds: BARN_TO_WIN + 2, toWin: BARN_TO_WIN });
    } else if (this.divination) {
      // (a pet look — uncommon or rare — needs the pet pictures in the quiz pool)
      const pets = this.divination.id.startsWith("pet-") ? buildPetQuizBirds(this, this.petShow) : [];
      this.state = createGame({ order: [this.divination.id], extra: pets });
      const known = this.divination.choices.filter((id) => birdIn(this.state, id));
      this.state.question.choices = known.length === this.divination.choices.length ? [...this.divination.choices] : this.state.question.choices;
    } else {
      // Ask about your own Aviary birds; top up with ones you haven't collected yet
      this.level = levelOf(getSettings().birdinationLevel);
      // …plus one round of a pet bird look you've unlocked (picked in preload(), so its picture could load)
      const pets = buildPetQuizBirds(this, this.petShow);
      const owned = getWallet().birds;
      const petOrder = this.petShow.filter((id) => pets.some((p) => p.id === id && p.owned)); // (only looks you have unlocked)
      const order = Phaser.Utils.Array.Shuffle([...quizBirds(owned, BIRDS.map((b) => b.id), TOTAL_ROUNDS - petOrder.length), ...petOrder]);
      this.state = createGame({ order, level: this.level, extra: pets });
      // Now and then an axe turns up between two birds (the Pearl secret)
      if (secretGameWanted("pearl") && Math.random() < AXE_CHANCE) this.axeAfter = Phaser.Math.Between(2, TOTAL_ROUNDS - 2);
    }
    this.startLives = this.state.lives;
    this.ended = false;
    this.dialog = null;
    this.phase = "curtain"; // curtain → spot → reveal

    // HUD
    addHomeButton(this, () => this.askHome(), this.divination ? "‹ Aviary" : "‹ Home");
    this.muteButton = this.add.text(GAME_WIDTH - 14, 14, "", {
      fontFamily: FONT, fontSize: "22px", color: COLORS.text, // big, easy-to-hit 🔊 / 🔇
      backgroundColor: "#3a3226", padding: { x: 0, y: 7 }, fixedWidth: 50, align: "center",
    }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true })
      .onTap(() => { setSetting("sfx", !getSettings().sfx); this.updateMute(); });
    this.updateMute();
    if (this.barn) this.add.text(GAME_WIDTH / 2, 50, "Pearl's Barn", { ...NAME_FONTS.pearl, fontSize: "27px" }).setOrigin(0.5).setX(GAME_WIDTH / 2 - 14);
    else this.add.text(GAME_WIDTH / 2, 50, this.divination ? "🔮 Feather Oracle" : "Birdination", {
      fontFamily: FONT, fontSize: this.divination ? "23px" : "28px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5);
    const hud = { fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: this.barn ? "#f2e6c8" : COLORS.ink };
    this.roundText = this.add.text(16, 96, "", hud).setOrigin(0, 0.5);
    this.scoreText = this.add.text(GAME_WIDTH - 16, 96, "", hud).setOrigin(1, 0.5);
    this.hearts = new Hearts(this, GAME_WIDTH / 2, 96, this.state.lives);
    this.hearts.icons.forEach((h) => h.setFontSize(24));

    // Stage: dark frame, the bird, the spotlight overlay, curtains
    const g = this.add.graphics();
    g.fillStyle(this.barn ? 0x2a160a : 0x3a1a12, 1);
    g.fillRoundedRect(FX - 12, FY - 12, FRAME + 24, FRAME + 24, 12);
    g.fillStyle(this.barn ? 0x8a5a2a : 0xd9a84a, 1);
    g.fillRoundedRect(FX - 6, FY - 6, FRAME + 12, FRAME + 12, 8);
    g.fillStyle(0x000000, 1);
    g.fillRect(FX, FY, FRAME, FRAME);
    this.stage = this.add.container(0, 0);
    const mask = this.make.graphics({ add: false });
    mask.fillStyle(0xffffff); mask.fillRect(FX, FY, FRAME, FRAME);
    this.stage.setMask(mask.createGeometryMask());
    this.birdImg = this.add.image(FX, FY, "bn-cockatiel").setOrigin(0).setScale(ART_SCALE);
    if (this.barn) this.birdImg.setTint(0x8a7a66); // a dim old lantern: harder to see
    this.spot = this.add.image(0, 0, "bn-spot");
    this.stage.add([this.birdImg, this.spot]);
    this.curtains = this.makeCurtains(mask);
    this.timerBar = this.add.graphics();

    // Answer buttons (2 × 2)
    this.choiceButtons = [0, 1, 2, 3].map((k) => {
      const w = 172, h = 54;
      const x = GAME_WIDTH / 2 + (k % 2 ? 1 : -1) * (w / 2 + 5);
      const y = CHOICE_Y + Math.floor(k / 2) * (h + 10);
      const bg = this.add.graphics();
      const label = this.add.text(x, y, "", {
        fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: COLORS.text, align: "center", wordWrap: { width: w - 16 },
      }).setOrigin(0.5);
      const zone = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
      const btn = { k, x, y, w, h, bg, label, zone, id: null };
      zone.onTap(() => this.choose(btn));
      return btn;
    });

    // Reveal area
    this.revealName = this.add.text(GAME_WIDTH / 2, 654, "", {
      fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: COLORS.ink, align: "center",
      ...(this.barn ? { stroke: "#f2e6c8", strokeThickness: 4 } : {}),
    }).setOrigin(0.5);
    this.revealFact = this.add.text(GAME_WIDTH / 2, 680, "", {
      fontFamily: FONT, fontSize: "14px", color: this.barn ? "#f2e6c8" : COLORS.inkSoft, align: "center", wordWrap: { width: GAME_WIDTH - 40 }, lineSpacing: 3,
    }).setOrigin(0.5, 0);
    // The next bird comes on by itself after the reveal; this counts it down
    this.nextButton = this.add.text(GAME_WIDTH / 2, 790, "", {
      fontFamily: FONT, fontSize: "16px", fontStyle: "bold", color: this.barn ? "#f2e6c8" : COLORS.inkSoft,
    }).setOrigin(0.5).setVisible(false);

    // A divination is one bird: no hearts or score to play for
    if (this.divination) { this.hearts.icons.forEach((h) => h.setVisible(false)); this.scoreText.setVisible(false); }

    this.startRound();
  }

  /** Pearl's barn: red plank walls, a hayloft door and straw on the floor. */
  drawBarn() {
    const g = this.add.graphics().setDepth(-1);
    g.fillStyle(0x7a1e14, 1); g.fillRect(0, 0, GAME_WIDTH, 900);
    for (let x = 0; x < GAME_WIDTH; x += 30) { g.fillStyle(0x5a140c, 1); g.fillRect(x, 0, 3, 900); }
    g.lineStyle(10, 0xf2e6c8, 0.9);
    g.strokeRect(FX - 30, FY - 30, FRAME + 60, FRAME + 60); // hayloft door trim
    g.lineBetween(FX - 30, FY - 30, FX + FRAME + 30, FY + FRAME + 30);
    g.lineBetween(FX + FRAME + 30, FY - 30, FX - 30, FY + FRAME + 30);
    g.fillStyle(0xc89a3a, 1); g.fillRect(0, 760, GAME_WIDTH, 100);
    g.lineStyle(2, 0x8a6420, 0.8);
    for (let k = 0; k < 40; k++) { const x = (k * 97) % GAME_WIDTH, y = 768 + ((k * 37) % 70); g.lineBetween(x, y, x + 20, y + ((k % 3) - 1) * 4); }
  }

  makeCurtains() {
    const make = (side) => {
      const c = this.add.graphics().setDepth(5);
      const w = FRAME / 2 + 14;
      c.fillStyle(0x9a1a2a, 1);
      c.fillRect(0, 0, w, FRAME + 24);
      for (let x = 6; x < w; x += 16) {
        c.fillStyle(0x7a1020, 1); c.fillRect(x, 0, 5, FRAME + 24);
        c.fillStyle(0xb8303e, 1); c.fillRect(x + 7, 0, 3, FRAME + 24);
      }
      c.fillStyle(0xd9a84a, 1); c.fillRect(0, FRAME + 16, w, 8); // gold fringe
      c.y = FY - 12;
      c.closedX = side < 0 ? FX - 12 : FX + FRAME / 2 - 2;
      c.openX = side < 0 ? FX - 12 - w + 16 : FX + FRAME + 12 - 16;
      c.x = c.closedX;
      const m = this.make.graphics({ add: false });
      m.fillStyle(0xffffff); m.fillRect(FX - 12, FY - 12, FRAME + 24, FRAME + 24);
      c.setMask(m.createGeometryMask());
      return c;
    };
    return [make(-1), make(1)];
  }

  // ---------- rounds ----------

  startRound() {
    const st = this.state;
    const q = st.question;
    const bird = birdIn(this.state, q.id);
    this.phase = "curtain";
    this.birdImg.setTexture(`bn-${bird.id}`);
    // A random part of the bird each round (a Feather Oracle reading keeps the signature feature)
    this.spotFocal = this.divination || q.axe ? { ...bird.focal } : pickSpot(bird, this.opaqueTest(bird.id));
    this.spot.setAlpha(1);
    this.elapsed = 0;
    this.placeSpot(bird, 0);
    this.revealName.setText("");
    this.revealFact.setText("Watch the spotlight…");
    this.nextButton.setVisible(false);
    q.choices.forEach((id, k) => {
      const b = this.choiceButtons[k];
      b.id = id;
      b.label.setText(birdIn(this.state, id).name);
      this.paintChoice(b, "idle");
    });
    this.updateHud();
    // Curtains part
    whoosh();
    this.curtains.forEach((c) => this.tweens.add({ targets: c, x: c.openX, duration: 650, ease: "Cubic.easeInOut" }));
    this.time.delayedCall(650, () => { if (!this.ended) { this.phase = "spot"; chime(); } });
  }

  /** isOpaque(x, y) for a bird's picture (pixel data read once per bird). */
  opaqueTest(id) {
    this.alphaCache ??= {};
    if (!this.alphaCache[id]) {
      try {
        this.alphaCache[id] = lazyCanvas(this, `bn-${id}`).getContext("2d").getImageData(0, 0, ART_SIZE, ART_SIZE).data; // (drawn now if it isn't yet: ui/LazyArt.js)
      } catch { return null; } // no pixel access: fall back to the signature spot
    }
    const data = this.alphaCache[id];
    return (x, y) => x >= 0 && y >= 0 && x < ART_SIZE && y < ART_SIZE && data[(y * ART_SIZE + x) * 4 + 3] > 128;
  }

  placeSpot(bird, elapsed) {
    const s = spotlightAt({ focal: this.spotFocal ?? bird.focal }, elapsed, this.state.round, this.state.spotTime);
    this.spot.setPosition(FX + s.x * ART_SCALE, FY + s.y * ART_SCALE);
    this.spot.setScale((s.r * ART_SCALE * (this.barn ? 0.72 : 1)) / SPOT_HOLE);
  }

  paintChoice(b, mode) {
    const colors = { idle: darkTone(), right: 0x3fae4a, wrong: 0xd0443a, dim: 0x6a6258 };
    b.bg.clear();
    b.bg.fillStyle(colors[mode], 1);
    b.bg.fillRoundedRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 12);
    b.bg.lineStyle(2, 0x000000, 1);
    b.bg.strokeRoundedRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 12);
    b.label.setAlpha(mode === "dim" ? 0.6 : 1);
  }

  update(_t, delta) {
    if (this.phase !== "spot" || this.ended || this.dialog) return;
    this.elapsed += delta / 1000;
    const bird = birdIn(this.state, this.state.question.id);
    this.placeSpot(bird, this.elapsed);
    const left = Math.max(0, this.state.spotTime - this.elapsed);
    const before = Math.ceil(left + delta / 1000);
    if (Math.ceil(left) !== before && left > 0 && left <= 3) tick();
    this.drawTimer(left);
    if (left <= 0) this.resolve(null);
  }

  drawTimer(left) {
    const g = this.timerBar;
    g.clear();
    const p = left / this.state.spotTime;
    const y = FY + FRAME + 22;
    g.fillStyle(0x000000, 0.2); g.fillRoundedRect(FX, y, FRAME, 8, 4);
    g.fillStyle(p > 0.5 ? 0xf2d16b : p > 0.25 ? 0xf2a03a : 0xe5484d, 1);
    if (p > 0) g.fillRoundedRect(FX, y, Math.max(8, FRAME * p), 8, 4);
  }

  choose(b) {
    if (this.phase !== "spot" || this.ended || this.dialog) return;
    this.resolve(b.id, b);
  }

  /** Answer (choice null = time ran out), then reveal the whole bird. */
  resolve(choice, button) {
    const st = this.state;
    const left = Math.max(0, this.state.spotTime - this.elapsed);
    if (st.question?.axe) return this.resolveAxe(choice, button);
    const res = answer(st, choice, left);
    if (this.divination) return this.resolveDivination(res, choice, button);
    this.phase = "reveal";
    const bird = birdIn(this.state, res.answer);
    // light up the whole stage
    this.tweens.add({ targets: this.spot, alpha: 0, duration: 450 });
    for (const b of this.choiceButtons) this.paintChoice(b, b.id === res.answer ? "right" : b === button ? "wrong" : "dim");
    this.revealName.setText(res.correct ? `✔ ${bird.name}!` : choice ? `✘ It was ${bird.pet ? "" : "a "}${bird.name}` : `⏰ Time! It was ${bird.pet ? "" : "a "}${bird.name}`);
    this.revealName.setColor(res.correct ? "#2a7a34" : "#b0332a");
    this.revealFact.setText(`${this.spotFocal?.signature === false ? "Its signature look" : "Spotlight"}: ${bird.feature}.\n${bird.fact}`);
    if (res.correct) {
      chirp(2 + Math.min(st.streak, 4));
      this.floatText(`+${res.points}${st.streak > 1 ? `  🔥${st.streak}` : ""}`);
    } else {
      feedbackWrong(this, { subtle: true });
    }
    this.drawTimer(0);
    this.updateHud();
    if (this.barn && (res.lost || res.won)) {
      this.ended = true;
      this.time.delayedCall(1600, () => res.won
        ? secretWon(this, "pearl", "Pearl claps his little wings. \"You're a star! The whole aviary's gonna know your name too!\"")
        : secretLost(this, "pearl", "The lantern went out on the farm…"));
      return;
    }
    if (res.lost) {
      this.ended = true;
      this.saveBest();
      this.time.delayedCall(2200, () => playJumpscare(this, { onRetry: () => this.scene.restart({ quick: this.quick }) }));
      return;
    }
    if (res.won) {
      this.ended = true;
      this.time.delayedCall(1800, () => this.win());
      return;
    }
    // On to the next bird by itself after REVEAL_TIME seconds
    let secs = REVEAL_TIME;
    const label = () => this.nextButton.setText(`Next bird in ${secs}…`);
    label();
    this.nextButton.setVisible(true);
    this.autoNext = this.time.addEvent({
      delay: 1000, repeat: REVEAL_TIME - 1,
      callback: () => {
        if (this.dialog) { this.autoNext.repeatCount += 1; return; } // paused while "Leave?" is open
        secs -= 1;
        if (secs > 0) label(); else this.next();
      },
    });
  }

  /** Skipped Pearl's barn, or back from it: on to the next bird. */
  carryOnAfterSecret(name) {
    if (name !== "pearl") return; // (only its own hidden task froze anything)
    this.ended = false;
    for (const b of this.choiceButtons) this.paintChoice(b, "dim");
    this.revealName.setText("");
    this.revealFact.setText("");
    this.time.delayedCall(400, () => this.next());
  }

  /**
   * The axe: "Pearl" opens Pearl's barn. Anything else (or running out of
   * time) quietly moves on — no heart lost, and the answer is never shown.
   */
  resolveAxe(choice, button) {
    this.phase = "reveal";
    const right = answerAxe(this.state, choice);
    this.drawTimer(0);
    if (!right) {
      for (const b of this.choiceButtons) this.paintChoice(b, "dim");
      this.revealName.setText("");
      this.revealFact.setText("");
      this.time.delayedCall(500, () => this.next());
      return;
    }
    this.ended = true;
    for (const b of this.choiceButtons) this.paintChoice(b, b === button ? "right" : "dim");
    this.tweens.add({ targets: this.spot, alpha: 0, duration: 900 });
    this.revealName.setText("Pearl…").setStyle({ ...NAME_FONTS.pearl, fontSize: "30px" });
    this.revealFact.setText("");
    this.cameras.main.shake(300, 0.006);
    this.time.delayedCall(1800, () => triggerSecretGame("pearl", this));
  }

  /** Feather Oracle: same reveal, then a right answer adopts the bird. */
  resolveDivination(res, choice, button) {
    this.phase = "reveal";
    this.ended = true;
    const bird = birdIn(this.state, res.answer);
    const out = answerDivination(getWallet(), bird.id, choice, this.divination.unlock ?? bird.id);
    saveWallet(out.wallet);
    this.tweens.add({ targets: this.spot, alpha: 0, duration: 450 });
    for (const b of this.choiceButtons) this.paintChoice(b, b.id === res.answer ? "right" : b === button ? "wrong" : "dim");
    this.revealName.setText(out.correct ? `✔ ${bird.name}!` : choice ? `✘ It was ${bird.pet ? "" : "a "}${bird.name}` : `⏰ Time! It was ${bird.pet ? "" : "a "}${bird.name}`);
    this.revealName.setColor(out.correct ? "#2a7a34" : "#b0332a");
    this.revealFact.setText(`Spotlight: ${bird.feature}.\n${bird.fact}`);
    this.drawTimer(0);
    if (out.correct) { feedbackCorrect(this); chirp(4); this.time.delayedCall(250, () => trill()); }
    else feedbackWrong(this, { subtle: true });
    this.time.delayedCall(1800, () => showDialog(this, {
      title: out.correct ? "Adopted!" : "The vision fades…",
      message: out.correct ? `The Oracle smiles on you!\n${bird.pet ? bird.look : `The ${bird.name}`} joined your aviary.` : `It was ${bird.pet ? "" : "a "}${bird.name}.\nAsk the Feather Oracle again in the Aviary.`,
      primary: { label: "Back to the Aviary", onPress: () => this.scene.start("AviaryScene") },
      secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
      depth: 30,
    }));
  }

  /** Opened while still locked (normally the home page won't let you). */
  showLocked() {
    this.ended = true;
    showDialog(this, {
      title: "Birdination is locked",
      message: "Collect 10 birds in the Aviary to play.",
      primary: { label: "Go to the Aviary", onPress: () => this.scene.start("AviaryScene") },
      secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
    });
  }

  next() {
    if (this.phase !== "reveal" || this.ended) return;
    this.autoNext?.remove();
    this.autoNext = null;
    this.nextButton.setVisible(false);
    // curtains close, swap the bird, open again
    whoosh();
    this.curtains.forEach((c) => this.tweens.add({ targets: c, x: c.closedX, duration: 450, ease: "Cubic.easeInOut" }));
    this.phase = "curtain";
    this.time.delayedCall(500, () => {
      if (this.axeAfter && this.state.round === this.axeAfter && !this.state.question.axe) askAxe(this.state);
      else nextQuestion(this.state);
      this.startRound();
    });
  }

  floatText(text) {
    const t = this.add.text(GAME_WIDTH / 2, FY + FRAME / 2, text, {
      fontFamily: FONT, fontSize: "30px", fontStyle: "bold", color: "#ffffff", stroke: "#3d3529", strokeThickness: 6,
    }).setOrigin(0.5).setDepth(8);
    this.tweens.add({ targets: t, y: t.y - 50, alpha: 0, delay: 500, duration: 700, onComplete: () => t.destroy() });
  }

  updateHud() {
    const st = this.state;
    this.roundText.setText(this.divination ? "Name it to adopt it" : this.barn ? `Named ${st.correct}/${BARN_TO_WIN}` : st.question?.axe ? "…" : `${this.quick ? "⚡ " : ""}Bird ${st.round}/${TOTAL_ROUNDS}`);
    this.scoreText.setText(`Score ${st.score.toLocaleString()}`);
    this.hearts.set(st.lives);
  }

  updateMute() {
    this.muteButton.setText(getSettings().sfx ? "🔊" : "🔇");
  }

  saveBest() {
    if (this.state.score > getSettings().birdinationBest) setSetting("birdinationBest", this.state.score);
  }

  win() {
    earnPoints(this, { won: true, tier: tierOf(this.level ?? "normal"), mistakes: (this.startLives ?? LIVES) - this.state.lives });
    this.saveBest();
    feedbackCorrect(this);
    this.time.delayedCall(250, () => trill());
    const st = this.state;
    this.time.delayedCall(700, () => showDialog(this, {
      payout: payoutText(this),
      title: "Bird Expert!",
      message: `${st.correct} of ${TOTAL_ROUNDS} birds named · best streak ${st.bestStreak}\n${st.score.toLocaleString()} points`,
      primary: this.quick
        ? { label: "Next game ⚡", onPress: () => startQuickGame(this, this.quick) }
        : { label: "Play Again", onPress: () => this.scene.restart() },
      secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
      depth: 30,
    }));
  }

  askHome() {
    if (this.divination) {
      if (this.ended) return this.scene.start("AviaryScene");
      if (this.dialog) return;
      this.dialog = confirmLeave(this, "Leaving ends this reading, and its ★ stay spent.",
        () => { this.dialog = null; }, () => this.scene.start("AviaryScene"));
      return;
    }
    if (this.ended || (this.state.round === 1 && !this.state.question.answered)) return this.scene.start("HomeScene");
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Your progress in this game will be lost.",
      () => { this.dialog = null; },
      () => this.scene.start("HomeScene"));
  }
}
