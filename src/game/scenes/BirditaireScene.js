// Birditaire — Klondike solitaire with four bird suits, on a pine-shaving and
// perch-wood table. Drag cards (or whole face-up runs) to move them, or tap a
// card to send it to the best spot (its foundation if it can go there). Tap the
// stock to draw. The rules live in logic/Birditaire.js, the cards in ui/CardArt.js.

import Phaser from "phaser";
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from "../config.js";
import {
  SUITS, canPlaceOnTableau, createGame, drawFromStock, findHint, getAutoCompleteSteps,
  isStuck, moveToFoundation, moveToTableau, undoMove, JOKER_CHANCE,
} from "../logic/Birditaire.js";
import { FONT, confirmLeave, fitText, formatTime, showDialog } from "../ui/Common.js";
import { feedbackCorrect, feedbackWrong } from "../ui/Feedback.js";
import { playJumpscare } from "../ui/Jumpscare.js";
import { getSettings, setSetting } from "../ui/Settings.js";
import { startQuickGame } from "../ui/QuickGame.js";
import { buildCardTextures, freeCardTextures, preloadCardImages } from "../ui/CardArt.js";
import { addLoadBar } from "../ui/Loading.js";
import { cardSlide, tick, trill } from "../ui/Sfx.js";
import { SHADES, addPastelBackdrop, followBackdrop, tone } from "../ui/Backdrop.js";
import { earnPoints, payoutText } from "../ui/Points.js";
import { addPlayers } from "../ui/Players.js";
import { mapFor } from "../ui/Maps.js";
import { boardSkin } from "../ui/BoardSkins.js";
import { secretGameWanted, triggerSecretGame } from "../ui/SecretHook.js";

const CW = 50;
const CH = Math.round((CW * 16) / 9); // the photo cards are 9:16
const GAP = 4;
const LEFT = (GAME_WIDTH - 7 * CW - 6 * GAP) / 2;
const TOP = 82; // stock / waste / foundations
const TY = TOP + CH + 12; // tableau
const DOWN_GAP = 8; // face-down cards in a column
const UP_GAP = 28; // face-up cards: enough to show the rank word + badge (squeezed if a column gets long)
const TABLE_BOTTOM = 752;
const BAR_Y = 800;
const FAN = 13; // Draw-3: how far the waste fans out
const SLIDE_MS = 150;

const colX = (i) => LEFT + i * (CW + GAP);
const SUIT_INDEX = new Map(SUITS.map((s, i) => [s.id, i]));
// the deck (ui/Maps.js): classic, or the Starlight supporter deck ("sl")
let deck = "";
let back = "card-back"; // (🎵/🏰 the DLC maps: their own card backs, ui/CardArt.js)
let skin = null; // "music" | "castle" | null: the table's look
const texFor = (card) => (card.faceUp ? `card-${deck}${card.suit}-${card.rank}` : back);

export default class BirditaireScene extends Phaser.Scene {
  constructor() {
    super("BirditaireScene");
  }

  init(data) {
    this.quick = data?.quick ?? null;
  }

  preload() {
    preloadCardImages(this); // (the cards load when you press play, and go again when you leave)
    addLoadBar(this, "Shuffling the cards…");
    this.events.once("shutdown", () => freeCardTextures(this));
  }

  create() {
    addPlayers(this, "birditaire", { heather: [56, 784, 130, { depth: 1.5 }], buddy: ["Butterfly", GAME_WIDTH - 52, 784, 96, { flip: true, depth: 1.5 }] }); // Heather teaching Butterfly cards, from opposite corners (ui/Players.js)
    this.mistakes = 0; // wrong moves this game (they no longer cost ★: a win always pays in full)
    buildCardTextures(this);
    deck = mapFor("birditaire") === "starlight" ? "sl-" : "";
    skin = boardSkin("birditaire");
    back = skin ? `card-back-${skin}` : deck ? "card-back-sl" : "card-back";
    this.drawCount = getSettings().birditaireDraw === 3 ? 3 : 1;
    // Now and then a joker hides in the deck (JokerFly): placing it opens Butterfly's pinball
    const jokerRoll = Math.random(); // (always rolled, so a ⚔️ race's or daily's seeded deck is the same for everyone)
    this.state = createGame({ drawCount: this.drawCount, joker: secretGameWanted("butterfly") && jokerRoll < JOKER_CHANCE }); // (no joker once JokerFly is yours)
    this.sprites = new Map(); // card id → image
    this.drag = null;
    this.busy = false; // auto-complete running
    this.ended = false;
    this.dialog = null;
    this.startedAt = null;
    this.elapsed = 0;
    this.stuckShownAt = -1;

    this.drawTable();
    this.drawHeader();
    this.drawSlots();
    this.hintLayer = this.add.graphics().setDepth(900);
    this.drawToolbar();

    this.input.on("pointerdown", (p) => this.onDown(p));
    this.input.on("pointermove", (p) => this.onMove(p));
    this.input.on("pointerup", (p) => this.onUp(p));
    this.input.on("pointerupoutside", (p) => this.onUp(p));

    this.render(false);
    // deal animation: cards fly out from the stock
    for (const s of this.sprites.values()) {
      const tx = s.x, ty = s.y;
      s.setPosition(colX(0), TOP);
      this.tweens.add({ targets: s, x: tx, y: ty, duration: 260, delay: Math.random() * 300, ease: "Quad.easeOut" });
    }
    this.time.delayedCall(250, () => cardSlide());
    this.updateHud();
  }

  // ---------- table ----------

  /** 🎵 a purple velvet table with gold notes / 🏰 an oak banquet table with a gold trim. */
  drawThemedTable(g) {
    const x = 4, y = 74, w = GAME_WIDTH - 8, h = BAR_Y - 34 - 74;
    const rnd = new Phaser.Math.RandomDataGenerator(["table"]);
    if (skin === "music") {
      g.fillStyle(0x3a2458, 1); g.fillRoundedRect(x, y, w, h, 14);
      g.fillStyle(0x4a2e6e, 1);
      for (let k = 0; k < 9; k++) g.fillRect(x + 6 + k * (w / 9), y + 4, w / 18, h - 8); // velvet folds
      for (let k = 0; k < 26; k++) { // faint gold notes
        const nx = rnd.between(16, GAME_WIDTH - 20), ny = rnd.between(84, BAR_Y - 50);
        g.fillStyle(0xf2d16b, 0.22); g.fillEllipse(nx, ny, 9, 7); g.fillRect(nx + 3, ny - 14, 2, 14);
      }
      g.lineStyle(3, 0xf2d16b, 1); g.strokeRoundedRect(x + 5, y + 5, w - 10, h - 10, 10);
    } else {
      g.fillStyle(0x7a4e2a, 1); g.fillRoundedRect(x, y, w, h, 14);
      g.lineStyle(1.5, 0x5a361a, 0.7);
      for (let py = y + 26; py < y + h; py += 26) g.lineBetween(x + 4, py, x + w - 4, py); // planks
      for (let k = 0; k < 160; k++) { // wood grain
        const gx = rnd.between(10, GAME_WIDTH - 10), gy = rnd.between(80, BAR_Y - 42);
        g.lineStyle(1, 0x5a361a, 0.35); g.lineBetween(gx, gy, gx + rnd.between(8, 22), gy);
      }
      g.lineStyle(3, 0xf2d16b, 1); g.strokeRoundedRect(x + 5, y + 5, w - 10, h - 10, 10);
    }
    g.lineStyle(3, 0x000000, 1);
    g.strokeRoundedRect(x, y, w, h, 14);
  }

  /** Same colour rules as the other games: the chosen pastel background, and
   *  the card table in a darker shade of it (with shavings in nearby shades). */
  drawTable() {
    addPastelBackdrop(this);
    const g = this.add.graphics().setDepth(0);
    followBackdrop(this, (bg) => {
      g.clear();
      if (skin) return this.drawThemedTable(g);
      g.fillStyle(tone(bg, SHADES.card), 1);
      g.fillRoundedRect(4, 74, GAME_WIDTH - 8, BAR_Y - 34 - 74, 14);
      const rnd = new Phaser.Math.RandomDataGenerator(["shavings"]); // same pattern every time
      const shades = [tone(bg, 0.44), tone(bg, 0.56), tone(bg, 0.62), tone(bg, 0.4)];
      for (let k = 0; k < 420; k++) {
        const x = rnd.between(10, GAME_WIDTH - 10);
        const y = rnd.between(80, BAR_Y - 42);
        g.lineStyle(rnd.between(1, 2), rnd.pick(shades), 0.8);
        g.beginPath();
        g.arc(x, y, rnd.between(3, 8), rnd.realInRange(0, 6), rnd.realInRange(0, 6) + 1.6);
        g.strokePath();
      }
      g.lineStyle(3, 0x000000, 1);
      g.strokeRoundedRect(4, 74, GAME_WIDTH - 8, BAR_Y - 34 - 74, 14);
    });
  }

  drawHeader() {
    const btn = (x, label, onPress, origin, style) => this.add.text(x, 14, label, {
      fontFamily: FONT, color: COLORS.text, backgroundColor: "#3a2614", ...style,
    }).setOrigin(origin, 0).setDepth(950).setInteractive({ useHandCursor: true }).onTap(onPress);
    // Big, easy-to-hit Home and 🔊 buttons (same size as every game's)
    btn(10, "‹ Home", () => this.askHome(), 0, { fontSize: "17px", fontStyle: "bold", padding: { x: 14, y: 10 } });
    this.muteButton = btn(GAME_WIDTH - 10, "", () => { setSetting("sfx", !getSettings().sfx); this.updateMute(); }, 1,
      { fontSize: "22px", padding: { x: 0, y: 7 }, fixedWidth: 50, align: "center" });
    this.updateMute();
    this.add.text(GAME_WIDTH / 2, 28, "Birditaire", {
      fontFamily: "Georgia, serif", fontSize: "24px", fontStyle: "bold", color: COLORS.ink,
    }).setOrigin(0.5).setDepth(950);
    this.stats = this.add.text(GAME_WIDTH / 2, 56, "", {
      fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: COLORS.inkSoft,
    }).setOrigin(0.5).setDepth(950);
  }

  /** Empty-pile outlines: stock (↻), 4 foundations (suit birds), 7 columns (K). */
  drawSlots() {
    const g = this.add.graphics().setDepth(1);
    const slot = (x, y) => {
      g.fillStyle(0x000000, 0.1);
      g.fillRoundedRect(x, y, CW, CH, 6);
      g.lineStyle(2, 0xffffff, 0.45);
      g.strokeRoundedRect(x, y, CW, CH, 6);
    };
    slot(colX(0), TOP);
    this.recycleIcon = this.add.text(colX(0) + CW / 2, TOP + CH / 2, "↻", {
      fontFamily: FONT, fontSize: "26px", color: "#ffffff",
    }).setOrigin(0.5).setDepth(1);
    SUITS.forEach((suit, i) => {
      slot(colX(3 + i), TOP);
      this.add.image(colX(3 + i) + CW / 2, TOP + CH / 2, `suit-${suit.id}`).setDisplaySize(30, 30).setAlpha(0.6).setDepth(1);
    });
    for (let c = 0; c < 7; c++) {
      slot(colX(c), TY);
      this.add.text(colX(c) + CW / 2, TY + CH / 2, "K", { fontFamily: "Georgia, serif", fontSize: "20px", color: "#ffffff" })
        .setOrigin(0.5).setAlpha(0.45).setDepth(1);
    }
  }

  drawToolbar() {
    const labels = [
      ["↶ Undo", () => this.undo()],
      ["💡 Hint", () => this.hint()],
      ["", () => this.toggleDraw()],
      ["New Deal", () => this.askNewDeal()],
    ];
    const w = (GAME_WIDTH - 20 - 3 * 6) / 4;
    this.toolbar = labels.map(([label, onPress], k) => {
      const x = 10 + k * (w + 6) + w / 2;
      const g = this.add.graphics().setDepth(950);
      g.fillStyle(k === 1 ? 0xf2d16b : 0x3a2614, 1);
      g.fillRoundedRect(x - w / 2, BAR_Y - 22, w, 44, 12);
      g.lineStyle(2, 0x000000, 1);
      g.strokeRoundedRect(x - w / 2, BAR_Y - 22, w, 44, 12);
      const t = this.add.text(x, BAR_Y, label, {
        fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: k === 1 ? "#1d1a14" : COLORS.text,
      }).setOrigin(0.5).setDepth(951);
      this.add.zone(x, BAR_Y, w, 44).setInteractive({ useHandCursor: true }).setDepth(952)
        .onTap(() => { if (!this.dialog && !this.ended) onPress(); });
      return t;
    });
    this.drawLabel = this.toolbar[2];
    this.autoButton = this.add.text(GAME_WIDTH / 2, BAR_Y - 52, "✨ Auto-Complete", {
      fontFamily: FONT, fontSize: "15px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b",
      padding: { x: 14, y: 7 },
    }).setOrigin(0.5).setDepth(953).setVisible(false).setInteractive({ useHandCursor: true })
      .onTap(() => this.autoComplete());
  }

  // ---------- layout ----------

  /** Where every card goes right now: [{ card, x, y, depth, source }]. */
  layout() {
    const st = this.state;
    const out = [];
    st.stock.forEach((card, i) => out.push({ card, x: colX(0) - Math.min(i, 6) * 0.4, y: TOP - Math.min(i, 6) * 0.4, depth: 10 + i, source: { type: "stock" } }));
    const showFrom = Math.max(0, st.waste.length - (st.drawCount === 3 ? 3 : 1));
    st.waste.forEach((card, i) => {
      const fan = Math.max(0, i - showFrom);
      out.push({ card, x: colX(1) + (st.drawCount === 3 ? fan * FAN : 0), y: TOP, depth: 10 + i, source: { type: "waste" } });
    });
    st.foundations.forEach((pile, f) => pile.forEach((card, i) =>
      out.push({ card, x: colX(3 + f), y: TOP, depth: 10 + i, source: { type: "foundation", index: f } })));
    st.tableau.forEach((pile, c) => {
      const downs = pile.filter((cd) => !cd.faceUp).length;
      const ups = pile.length - downs;
      const room = TABLE_BOTTOM - CH - TY - downs * DOWN_GAP;
      const upGap = ups > 1 ? Math.min(UP_GAP, room / (ups - 1)) : UP_GAP;
      let y = TY;
      pile.forEach((card, i) => {
        out.push({ card, x: colX(c), y, depth: 10 + i, source: { type: "tableau", column: c, cardIndex: i } });
        y += card.faceUp ? upGap : DOWN_GAP;
      });
    });
    return out;
  }

  /** Move every card sprite to where the logic says it is (sliding if animate). */
  render(animate = true) {
    this.layoutCache = this.layout();
    for (const { card, x, y, depth } of this.layoutCache) {
      let s = this.sprites.get(card.id);
      const tex = texFor(card);
      if (!s) {
        s = this.add.image(x, y, tex).setOrigin(0).setDisplaySize(CW, CH);
        s.baseScale = s.scaleX;
        this.sprites.set(card.id, s);
      }
      this.tweens.killTweensOf(s);
      s.flipPop = false;
      if (s.texture.key !== tex) {
        if (animate && card.faceUp) this.flip(s, tex);
        else s.setTexture(tex).setDisplaySize(CW, CH);
      }
      const moving = animate && (Math.abs(s.x - x) > 1 || Math.abs(s.y - y) > 1);
      if (moving) {
        s.setDepth(500 + depth);
        this.tweens.add({ targets: s, x, y, duration: SLIDE_MS, ease: "Quad.easeOut", onComplete: () => s.setDepth(depth) });
      } else {
        s.setPosition(x, y).setDepth(depth);
      }
      s.setScale(s.baseScale, s.baseScale);
      if (s.flipPop) {
        s.scaleX = s.baseScale * 0.1;
        this.tweens.add({ targets: s, scaleX: s.baseScale, duration: 140, ease: "Back.easeOut" });
      }
    }
    this.recycleIcon.setAlpha(this.state.stock.length ? 0 : this.state.waste.length ? 0.8 : 0.25);
  }

  /** Turn a card face up. The texture changes at once (so an interrupted
   *  animation can never leave a face-up card showing its back); the little
   *  squash-and-stretch is purely cosmetic. */
  flip(s, tex) {
    s.setTexture(tex).setDisplaySize(CW, CH);
    s.flipPop = true;
  }

  // ---------- hit testing ----------

  /** What's under the pointer: { type: "stock" } or a movable source, or null. */
  hitTest(p) {
    const st = this.state;
    const inRect = (x, y, w = CW, h = CH) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
    if (inRect(colX(0), TOP)) return { type: "stock" };
    if (st.waste.length) {
      const top = this.layoutCache.find((l) => l.card === st.waste.at(-1));
      if (top && inRect(top.x, top.y)) return { type: "waste" };
    }
    for (let f = 0; f < 4; f++) if (st.foundations[f].length && inRect(colX(3 + f), TOP)) return { type: "foundation", index: f };
    for (let c = 0; c < 7; c++) {
      if (p.x < colX(c) || p.x > colX(c) + CW) continue;
      const items = this.layoutCache.filter((l) => l.source.type === "tableau" && l.source.column === c);
      for (let i = items.length - 1; i >= 0; i--) {
        if (inRect(items[i].x, items[i].y)) return items[i].card.faceUp ? items[i].source : null;
      }
    }
    return null;
  }

  /** The cards a source would pick up (a tableau source takes the whole run on top). */
  cardsOf(source) {
    const st = this.state;
    if (source.type === "waste") return [st.waste.at(-1)];
    if (source.type === "foundation") return [st.foundations[source.index].at(-1)];
    return st.tableau[source.column].slice(source.cardIndex);
  }

  // ---------- input ----------

  onDown(p) {
    if (this.busy || this.ended || this.dialog || p.y > BAR_Y - 34 || p.y < 70) return;
    const hit = this.hitTest(p);
    if (!hit) return;
    this.clearHint();
    if (hit.type === "stock") {
      if (drawFromStock(this.state)) { this.startClock(); cardSlide(); this.afterMove(); }
      return;
    }
    const cards = this.cardsOf(hit);
    this.drag = {
      source: hit, pointerId: p.id, startX: p.x, startY: p.y, moved: false,
      items: cards.map((card, k) => {
        const s = this.sprites.get(card.id);
        this.tweens.killTweensOf(s);
        // Snap to its resting spot first: a card grabbed mid-slide (e.g. just
        // drawn) would otherwise carry that offset and drop in the wrong place.
        const l = this.layoutCache.find((x) => x.card === card);
        if (l) s.setPosition(l.x, l.y);
        s.setScale(s.baseScale, s.baseScale);
        return { s, dx: s.x - p.x, dy: s.y - p.y, k };
      }),
    };
  }

  onMove(p) {
    const d = this.drag;
    if (!d || !p.isDown) return;
    if (!d.moved && Math.hypot(p.x - d.startX, p.y - d.startY) < 7) return;
    d.moved = true;
    for (const it of d.items) it.s.setPosition(p.x + it.dx, p.y + it.dy).setDepth(2000 + it.k);
  }

  onUp(p) {
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    if (!d.moved) return this.autoMove(d.source);
    // Drop: where is the top card of the dragged run?
    const lead = d.items[0].s;
    const cx = lead.x + CW / 2;
    const cy = lead.y + CH / 2;
    let ok = false;
    let aimed = false; // released over a pile other than the one it came from
    if (cy < TY - 6) {
      const f = Math.round((cx - LEFT - CW / 2) / (CW + GAP)) - 3;
      if (d.items.length === 1 && cx > colX(3) - GAP - CW / 2) {
        // Aimed slot first, then the card's own suit pile anywhere in the row
        ok = (f >= 0 && f < 4 && moveToFoundation(this.state, d.source, f)) || moveToFoundation(this.state, d.source);
        aimed = f >= 0 && f < 4 && d.source.type !== "foundation";
      }
    } else {
      // nearest column the run can legally go to (within reach)
      const order = [...Array(7).keys()].sort((a, b) => Math.abs(colX(a) + CW / 2 - cx) - Math.abs(colX(b) + CW / 2 - cx));
      // Aimed at another pile = the nearest column isn't the one it came from and the card is mostly over it
      const near = order[0];
      aimed = !(d.source.type === "tableau" && d.source.column === near) && Math.abs(colX(near) + CW / 2 - cx) < CW * 0.6;
      for (const c of order.slice(0, 2)) {
        if (Math.abs(colX(c) + CW / 2 - cx) > CW * 1.1) break;
        if (moveToTableau(this.state, d.source, c)) { ok = true; break; }
      }
    }
    if (ok) { this.startClock(); cardSlide(); this.afterMove(); }
    else {
      // Only an illegal drop onto another pile is a mistake; a fumble that just slides back is free
      if (aimed) this.mistakes += 1;
      this.render(true);
    }
  }

  /** Tap / double-tap: foundation if possible, else the best tableau spot. */
  autoMove(source) {
    const st = this.state;
    const cards = this.cardsOf(source);
    if (cards.length === 1 && source.type !== "foundation" && moveToFoundation(st, source)) {
      this.startClock(); cardSlide(); this.afterMove(); return;
    }
    // Prefer a column with cards, then an empty one (Kings)
    const targets = [...Array(7).keys()]
      .filter((c) => !(source.type === "tableau" && source.column === c) && canPlaceOnTableau(cards[0], st.tableau[c]))
      .sort((a, b) => (st.tableau[a].length ? 0 : 1) - (st.tableau[b].length ? 0 : 1));
    // Don't shuffle a King that's already at the top of a column into another empty one
    const pointless = source.type === "tableau" && source.cardIndex === 0;
    for (const c of targets) {
      if (pointless && !st.tableau[c].length) continue;
      if (moveToTableau(st, source, c)) { this.startClock(); cardSlide(); this.afterMove(); return; }
    }
    // Nowhere to go: put everything back where it belongs, then a little shake (not a mistake)
    tick();
    this.render(false);
    for (const card of cards) {
      const s = this.sprites.get(card.id);
      this.tweens.add({ targets: s, x: s.x + 4, duration: 40, yoyo: true, repeat: 2 });
    }
  }

  afterMove() {
    this.render(true);
    this.updateHud();
    const st = this.state;
    if (st.status === "won") return this.win();
    if (st.status === "joker") return this.jokerPlaced();
    if (getAutoCompleteSteps(st)) {
      this.autoButton.setVisible(true);
      // It runs by itself — the button is there in case you want it right away
      this.time.delayedCall(450, () => { if (this.autoButton.visible && !this.busy) this.autoComplete(); });
      return;
    }
    this.autoButton.setVisible(false);
    if (isStuck(st) && this.stuckShownAt !== st.moves) {
      this.stuckShownAt = st.moves;
      this.time.delayedCall(400, () => this.showStuck());
    }
  }

  // ---------- toolbar ----------

  undo() {
    if (this.busy) return;
    this.clearHint();
    if (undoMove(this.state)) {
      cardSlide();
      this.render(true);
      this.updateHud();
      this.autoButton.setVisible(!!getAutoCompleteSteps(this.state));
    } else tick();
  }

  hint() {
    if (this.busy) return;
    this.clearHint();
    const h = findHint(this.state);
    const g = this.hintLayer;
    const ring = (x, y, w = CW, hgt = CH) => { g.lineStyle(4, 0xffe14a, 1); g.strokeRoundedRect(x - 3, y - 3, w + 6, hgt + 6, 8); };
    if (!h) {
      this.toast("No moves left — try Undo or a New Deal");
      return;
    }
    if (h.type === "draw") {
      ring(colX(0), TOP);
      this.toast(this.state.stock.length ? "Draw from the stock" : "Turn the waste back over");
    } else {
      const cards = this.cardsOf(h.source);
      const first = this.layoutCache.find((l) => l.card === cards[0]);
      const last = this.layoutCache.find((l) => l.card === cards.at(-1));
      ring(first.x, first.y, CW, last.y - first.y + CH);
      g.lineStyle(4, 0x7fd67f, 1);
      if (h.type === "foundation") {
        const f = SUIT_INDEX.get(cards[0].suit) ?? 0;
        g.strokeRoundedRect(colX(3 + f) - 3, TOP - 3, CW + 6, CH + 6, 8);
      } else {
        const pile = this.state.tableau[h.target];
        const top = pile.length ? this.layoutCache.find((l) => l.card === pile.at(-1)) : { x: colX(h.target), y: TY };
        g.strokeRoundedRect(top.x - 3, top.y - 3, CW + 6, CH + 6, 8);
      }
    }
    g.setAlpha(1);
    this.hintTween = this.tweens.add({ targets: g, alpha: 0.25, duration: 380, yoyo: true, repeat: 3, onComplete: () => this.clearHint() });
  }

  clearHint() {
    this.hintTween?.stop();
    this.hintLayer.clear();
  }

  toast(text) {
    const t = this.add.text(GAME_WIDTH / 2, BAR_Y - 52, text, {
      fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: "#fbe9c6", backgroundColor: "#3a2614", padding: { x: 12, y: 6 },
    }).setOrigin(0.5).setDepth(960);
    this.tweens.add({ targets: t, alpha: 0, delay: 1500, duration: 400, onComplete: () => t.destroy() });
  }

  toggleDraw() {
    if (this.busy) return;
    const next = this.drawCount === 1 ? 3 : 1;
    const go = () => { setSetting("birditaireDraw", next); this.scene.restart({ quick: this.quick }); };
    if (this.state.moves === 0) return go();
    this.dialog = showDialog(this, {
      title: `Switch to Draw ${next}?`,
      message: "That starts a new deal.",
      primary: { label: `Deal Draw ${next}`, onPress: go },
      secondary: { label: "Keep playing", onPress: () => { this.dialog.destroy(); this.dialog = null; } },
      depth: 1000,
    });
  }

  askNewDeal() {
    if (this.busy) return;
    if (this.state.moves === 0) return this.scene.restart({ quick: this.quick });
    this.dialog = showDialog(this, {
      title: "New deal?",
      message: "This game will be lost.",
      primary: { label: "Deal again", onPress: () => this.scene.restart({ quick: this.quick }) },
      secondary: { label: "Keep playing", onPress: () => { this.dialog.destroy(); this.dialog = null; } },
      depth: 1000,
    });
  }

  // ---------- HUD ----------

  startClock() {
    if (this.startedAt === null) this.startedAt = this.time.now;
  }

  updateHud() {
    const st = this.state;
    fitText(this.stats.setFontSize(13).setText(`${this.quick ? "⚡ " : ""}Moves ${st.moves}  ·  ${formatTime(this.elapsed)}  ·  Score ${st.score}`), 150, 20, 9); // (between ‹ Home and ↻)
    this.drawLabel.setText(`Draw ${this.drawCount}`);
  }

  updateMute() {
    this.muteButton.setText(getSettings().sfx ? "🔊" : "🔇");
  }

  update() {
    if (this.startedAt !== null && !this.ended) {
      const e = this.time.now - this.startedAt;
      if (Math.floor(e / 1000) !== Math.floor(this.elapsed / 1000)) { this.elapsed = e; this.updateHud(); }
      else this.elapsed = e;
    }
  }

  // ---------- endings ----------

  /** Skipped JokerFly's pinball, or back from it: the joker leaves the foundation and the game carries on. */
  carryOnAfterSecret(name) {
    if (name !== "butterfly") return; // (only its own hidden task froze anything)
    const st = this.state;
    if (st.status === "joker") {
      for (const pile of st.foundations) if (pile.at(-1)?.joker) pile.pop();
      st.status = "playing";
      this.sprites.get("joker")?.setVisible(false);
    }
    this.busy = false;
    this.afterMove();
  }

  /** The joker went down: Butterfly takes over (the JokerFly secret). */
  jokerPlaced() {
    this.busy = true;
    this.clearHint?.();
    this.autoButton.setVisible(false);
    const card = this.sprites.get("joker");
    if (card) this.tweens.add({ targets: card, angle: 360, scale: card.scale * 1.25, duration: 700, ease: "Cubic.easeInOut" });
    this.time.delayedCall(1000, () => triggerSecretGame("butterfly", this));
  }

  /** Play every remaining card up to the foundations, one after another. */
  async autoComplete() {
    const steps = getAutoCompleteSteps(this.state);
    if (!steps || this.busy) return;
    this.busy = true;
    this.autoButton.setVisible(false);
    this.clearHint();
    for (const step of steps) {
      if (!this.scene.isActive()) return;
      const ok = step.type === "draw" ? drawFromStock(this.state) : moveToFoundation(this.state, step);
      if (!ok) break;
      if (step.type !== "draw") cardSlide();
      this.render(true);
      this.updateHud();
      await new Promise((r) => this.time.delayedCall(step.type === "draw" ? 90 : 75, r));
    }
    this.busy = false;
    if (this.state.status === "won") this.win();
  }

  win() {
    earnPoints(this, { won: true, tier: (this.drawCount === 3 ? 3 : 2), mistakes: 0 }); // (mistakes don't lower Birditaire's ★)
    if (this.ended) return;
    this.ended = true;
    this.busy = true;
    this.autoButton.setVisible(false);
    feedbackCorrect(this);
    this.time.delayedCall(250, () => trill());
    // Celebration: the cards bounce off the foundations, one by one
    const cards = [];
    for (let r = 13; r >= 1; r--) for (let f = 0; f < 4; f++) {
      const card = this.state.foundations[f][r - 1];
      if (card) cards.push(this.sprites.get(card.id));
    }
    cards.forEach((s, k) => {
      const dir = Math.random() < 0.5 ? -1 : 1;
      this.time.delayedCall(600 + k * 45, () => {
        s.setDepth(3000 + k);
        this.tweens.add({ targets: s, x: s.x + dir * Phaser.Math.Between(60, 240), duration: 1400, ease: "Linear" });
        this.tweens.add({ targets: s, y: TABLE_BOTTOM - CH + 20, duration: 1400, ease: "Bounce.easeOut" });
        this.tweens.add({ targets: s, angle: dir * Phaser.Math.Between(90, 360), alpha: 0.85, duration: 1400 });
      });
    });
    const st = this.state;
    this.time.delayedCall(600 + cards.length * 45 + 900, () => showDialog(this, {
      payout: payoutText(this),
      title: "You Win!",
      message: `All 52 birds are home to roost.\n${st.moves} moves · ${formatTime(this.elapsed)} · ${st.score} points`,
      primary: this.quick
        ? { label: "Next game ⚡", onPress: () => startQuickGame(this, this.quick) }
        : { label: "New Deal", onPress: () => this.scene.restart() },
      secondary: { label: "Home", onPress: () => this.scene.start("HomeScene") },
      depth: 4000,
    }));
  }

  /** No useful moves anywhere: undo, or give up (and face hateful Heather). */
  showStuck() {
    if (this.ended || this.dialog || !isStuck(this.state)) return;
    feedbackWrong(this, { subtle: true });
    this.dialog = showDialog(this, {
      title: "No moves left",
      message: "The stock has nothing that fits and the tableau is stuck.",
      primary: { label: "↶ Undo", onPress: () => { this.dialog.destroy(); this.dialog = null; this.undo(); } },
      secondary: { label: "Give up", onPress: () => { this.dialog.destroy(); this.dialog = null; this.giveUp(); } },
      depth: 1000,
    });
  }

  giveUp() {
    this.ended = true;
    playJumpscare(this, { onRetry: () => this.scene.restart({ quick: this.quick }) });
  }

  askHome() {
    if (this.state.moves === 0 || this.ended) return this.scene.start("HomeScene");
    if (this.dialog) return;
    this.dialog = confirmLeave(this, "Your progress in this game will be lost.",
      () => { this.dialog = null; },
      () => this.scene.start("HomeScene"));
    this.dialog.setDepth(1000);
  }
}

