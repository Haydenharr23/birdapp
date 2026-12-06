// 💛 Support Falling Feathers: the donation tiers as cards, and a Donate
// button that asks for any amount from $3 (logic/Supporter.js).
//
// Payments aren't wired up yet: "Continue" explains that, and nothing is
// charged. In dev mode the box also offers "Record a test donation", which
// adds the amount as if it went through, so the unlocks can be tried.
// 🎟 "Have a code?": the supporter code unlocks every tier (until App Store
// payments are set up; ui/Supporter.js).

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import { FONT, addButton, addHomeButton, fitText } from "../ui/Common.js";
import { SHADES, addPastelBackdrop, followBackdrop, tone } from "../ui/Backdrop.js";
import { MIN_DONATION, QUICK_AMOUNTS, TIERS, parseAmount, tiersReached, validAmount } from "../logic/Supporter.js";
import { isSupportCode, recordDonation, redeemSupportCode, supportTotal } from "../ui/Supporter.js";
import { grantSupporterBirds } from "../ui/SupporterBirds.js";
import { isDevMode } from "../ui/Points.js";
import { getSettings } from "../ui/Settings.js";
import { chime, tick } from "../ui/Sfx.js";

const VIEW = { top: 98, bottom: 756 }; // the cards always fit here (no scrolling)
const CARD_X = 16;
const CARD_W = GAME_WIDTH - 32;
const money = (n) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;

export default class DonateScene extends Phaser.Scene {
  constructor() {
    super("DonateScene");
  }

  init(data) {
    this.back = data?.back ?? "HomeScene";
  }

  create() {
    const cx = GAME_WIDTH / 2;
    addPastelBackdrop(this);
    addHomeButton(this, () => this.scene.start(this.back), "‹ Back");
    fitText(this.add.text(cx + 30, 32, "💛 Support us", { fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color: COLORS.ink }).setOrigin(0.5), 220, 34, 16);
    const total = supportTotal();
    const code = getSettings().support?.code;
    const status = this.add.text(cx, 74, code ? "🎟 Code active: everything's unlocked. Thank you! 💛" : total ? `You've given ${money(total)}. Thank you! 💛` : `Donate any amount from ${money(MIN_DONATION)}. It all adds up.`, {
      fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: COLORS.ink, align: "center",
    }).setOrigin(0.5);
    fitText(status, 360, 20, 10);

    // the tier cards: drawn at the biggest text size that fits them all on the screen
    this.list = this.add.container(0, 0);
    const reached = tiersReached(total).map((t) => t.id);
    for (let size = 14; size >= 9; size -= 0.5) {
      this.list.removeAll(true);
      let y = VIEW.top;
      const gap = Math.round(size * 0.6);
      for (const tier of TIERS) y = this.addCard(tier, y, reached.includes(tier.id), size) + gap;
      if (y - gap <= VIEW.bottom) break;
    }

    this.add.text(CARD_X + 116, 790, "💛 Donate", {
      fontFamily: FONT, fontSize: "21px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b",
      padding: { x: 10, y: 12 }, fixedWidth: 232, align: "center",
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => this.openAmountBox());
    this.add.text(CARD_X + CARD_W - 59, 790, "🎟 Code", {
      fontFamily: FONT, fontSize: "17px", fontStyle: "bold", color: COLORS.text, backgroundColor: "#3a3226",
      padding: { x: 6, y: 13 }, fixedWidth: 118, align: "center",
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => this.openCodeBox());
    this.add.text(cx, 830, "Payments are coming soon. Nothing is charged yet.", {
      fontFamily: FONT, fontSize: "12px", color: COLORS.inkSoft,
    }).setOrigin(0.5);
  }

  /** A supporter code unlocks every tier (until App Store payments are set up). */
  openCodeBox() {
    if (document.getElementById("donate-box")) return;
    tick();
    const wrap = document.createElement("div");
    wrap.id = "donate-box";
    Object.assign(wrap.style, { position: "fixed", inset: "0", zIndex: "10000", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.55)", fontFamily: "system-ui, sans-serif" });
    const box = document.createElement("div");
    Object.assign(box.style, { background: "#fbf8f2", border: "3px solid #000", borderRadius: "18px", padding: "20px", width: "300px", textAlign: "center", color: "#3d3529" });
    box.innerHTML = `<div style="font-size:22px;font-weight:bold;margin-bottom:12px">🎟 Supporter code</div>`;
    const input = document.createElement("input");
    Object.assign(input, { type: "text", placeholder: "Code", autocomplete: "off", autocapitalize: "off", spellcheck: false });
    input.setAttribute("autocorrect", "off");
    Object.assign(input.style, { width: "100%", boxSizing: "border-box", fontSize: "18px", padding: "12px", borderRadius: "10px", border: "2px solid #3d3529", userSelect: "text", webkitUserSelect: "text" });
    const msg = document.createElement("div");
    Object.assign(msg.style, { fontSize: "13px", minHeight: "20px", margin: "10px 0 0", fontWeight: "bold", color: "#c4121a" });
    const btn = (label, primary) => {
      const b = document.createElement("button");
      b.textContent = label;
      Object.assign(b.style, { flex: "1", fontSize: "16px", fontWeight: "bold", padding: "12px 0", borderRadius: "12px", border: "2px solid #000", background: primary ? "#f2d16b" : "#3a3226", color: primary ? "#1d1a14" : "#f3ead8" });
      return b;
    };
    const cancel = btn("Cancel", false);
    const ok = btn("Redeem", true);
    const row = document.createElement("div");
    Object.assign(row.style, { display: "flex", gap: "10px", marginTop: "10px" });
    row.append(cancel, ok);
    box.append(input, msg, row);
    wrap.append(box);
    document.body.append(wrap);
    const close = () => wrap.remove();
    const redeem = () => {
      if (!isSupportCode(input.value)) { msg.textContent = "That code doesn't work."; input.select(); return; }
      redeemSupportCode();
      grantSupporterBirds();
      chime();
      close();
      this.scene.restart({ back: this.back });
    };
    ok.addEventListener("click", redeem);
    cancel.addEventListener("click", close);
    input.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") redeem(); if (e.key === "Escape") close(); });
    wrap.addEventListener("pointerdown", (e) => { if (e.target === wrap) close(); });
    setTimeout(() => input.focus(), 50);
    this.events.once("shutdown", close);
  }

  /** One tier: a coloured header, a blurb and its perks. Returns the y below it. */
  addCard(tier, top, got, size = 13) {
    const pad = 14;
    const px = (n) => `${n}px`;
    const headH = Math.round(size * 3); // the coloured header strip
    const parts = [];
    const head = this.add.text(CARD_X + pad, top + headH / 2, `${tier.emoji} ${money(tier.min)}+  ${tier.title}`, {
      fontFamily: FONT, fontSize: px(Math.round(size * 1.4)), fontStyle: "bold", color: "#1d1a14",
    }).setOrigin(0, 0.5);
    parts.push(head);
    if (got) parts.push(this.add.text(CARD_X + CARD_W - pad, top + headH / 2, "✓ Unlocked", { fontFamily: FONT, fontSize: px(size), fontStyle: "bold", color: "#1d1a14" }).setOrigin(1, 0.5));
    let y = top + headH + Math.round(size * 0.5);
    const blurb = this.add.text(CARD_X + pad, y, tier.blurb, { fontFamily: FONT, fontSize: px(size), fontStyle: "bold", color: "#ffffff", wordWrap: { width: CARD_W - pad * 2 } });
    parts.push(blurb);
    y += blurb.height + Math.round(size * 0.3);
    for (const perk of tier.perks) {
      const t = this.add.text(CARD_X + pad + 4, y, `•  ${perk}`, { fontFamily: FONT, fontSize: px(size), color: "#f8f3e8", wordWrap: { width: CARD_W - pad * 2 - 8 } });
      parts.push(t);
      y += t.height + Math.round(size * 0.15);
    }
    const bottom = y + Math.round(size * 0.6);
    const g = this.add.graphics();
    const paint = (bg) => {
      g.clear().fillStyle(tone(bg, SHADES.card), 1).fillRoundedRect(CARD_X, top, CARD_W, bottom - top, 16);
      g.fillStyle(tier.color, 1).fillRoundedRect(CARD_X, top, CARD_W, headH, { tl: 16, tr: 16, bl: 0, br: 0 });
      g.lineStyle(got ? 4 : 2.5, got ? tier.color : 0x000000, 1).strokeRoundedRect(CARD_X, top, CARD_W, bottom - top, 16);
    };
    followBackdrop(this, (bg) => { if (g.scene) paint(bg); });
    const zone = this.add.zone(GAME_WIDTH / 2, (top + bottom) / 2, CARD_W, bottom - top).setInteractive({ useHandCursor: true })
      .onTap(() => this.openAmountBox(tier.min));
    this.list.add([g, ...parts, zone]);
    return bottom;
  }

  /** The amount box (a real HTML input, so the phone's number pad comes up). */
  openAmountBox(start = null) {
    if (document.getElementById("donate-box")) return;
    tick();
    const wrap = document.createElement("div");
    wrap.id = "donate-box";
    Object.assign(wrap.style, { position: "fixed", inset: "0", zIndex: "10000", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.55)", fontFamily: "system-ui, sans-serif" });
    const box = document.createElement("div");
    Object.assign(box.style, { background: "#fbf8f2", border: "3px solid #000", borderRadius: "18px", padding: "20px", width: "300px", textAlign: "center", color: "#3d3529" });
    box.innerHTML = `<div style="font-size:22px;font-weight:bold;margin-bottom:4px">💛 Donate</div>
      <div style="font-size:13px;margin-bottom:12px">Any amount from ${money(MIN_DONATION)}</div>`;
    const field = document.createElement("div");
    Object.assign(field.style, { display: "flex", alignItems: "center", border: "2px solid #3d3529", borderRadius: "10px", padding: "0 10px", background: "#fff" });
    field.innerHTML = `<span style="font-size:22px;font-weight:bold">$</span>`;
    const input = document.createElement("input");
    Object.assign(input, { type: "text", inputMode: "decimal", placeholder: String(MIN_DONATION), autocomplete: "off", value: start ? String(start) : "" });
    Object.assign(input.style, { flex: "1", border: "none", outline: "none", fontSize: "22px", padding: "10px 6px", background: "transparent", userSelect: "text", webkitUserSelect: "text", minWidth: "0" });
    field.append(input);
    const chips = document.createElement("div");
    Object.assign(chips.style, { display: "flex", gap: "6px", margin: "10px 0 0" });
    for (const a of QUICK_AMOUNTS) {
      const c = document.createElement("button");
      c.textContent = money(a);
      Object.assign(c.style, { flex: "1", fontSize: "15px", fontWeight: "bold", padding: "8px 0", borderRadius: "10px", border: "2px solid #000", background: "#f6ecd2", color: "#1d1a14" });
      c.addEventListener("click", () => { input.value = String(a); check(); });
      chips.append(c);
    }
    const msg = document.createElement("div");
    Object.assign(msg.style, { fontSize: "13px", minHeight: "36px", margin: "10px 0 0", fontWeight: "bold", color: "#3d3529" });
    const btn = (label, primary) => {
      const b = document.createElement("button");
      b.textContent = label;
      Object.assign(b.style, { flex: "1", fontSize: "16px", fontWeight: "bold", padding: "12px 0", borderRadius: "12px", border: "2px solid #000", background: primary ? "#f2d16b" : "#3a3226", color: primary ? "#1d1a14" : "#f3ead8" });
      return b;
    };
    const row = (...items) => { const r = document.createElement("div"); Object.assign(r.style, { display: "flex", gap: "10px", marginTop: "10px" }); r.append(...items); return r; };
    const cancel = btn("Cancel", false);
    const go = btn("Continue", true);
    box.append(field, chips, msg, row(cancel, go));
    // dev mode: pretend it went through, to test the unlocks
    let test = null;
    if (isDevMode()) { test = btn("🛠 Record a test donation", false); box.append(row(test)); }
    wrap.append(box);
    document.body.append(wrap);
    const close = () => wrap.remove();
    const amount = () => parseAmount(input.value);
    /** What this amount unlocks, for the message line. */
    const check = () => {
      const a = amount();
      if (!input.value.trim()) { msg.textContent = ""; return false; }
      if (!validAmount(a)) { msg.style.color = "#c4121a"; msg.textContent = `The minimum is ${money(MIN_DONATION)}.`; return false; }
      const tiers = tiersReached(supportTotal() + a);
      msg.style.color = "#3f8a3a";
      msg.textContent = tiers.length ? `With this: ${tiers.map((t) => `${t.emoji} ${t.title}`).join(" · ")}` : "";
      return true;
    };
    input.addEventListener("input", check);
    input.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") go.click(); if (e.key === "Escape") close(); });
    cancel.addEventListener("click", close);
    wrap.addEventListener("pointerdown", (e) => { if (e.target === wrap) close(); });
    go.addEventListener("click", () => {
      if (!check()) { msg.style.color = "#c4121a"; msg.textContent = `Enter an amount of ${money(MIN_DONATION)} or more.`; return; }
      msg.style.color = "#3d3529";
      msg.textContent = "Payments aren't set up yet, so nothing was charged. Thank you for wanting to support us! 💛";
    });
    test?.addEventListener("click", () => {
      if (!check()) return;
      recordDonation(amount());
      grantSupporterBirds();
      chime();
      close();
      this.scene.restart({ back: this.back });
    });
    check();
    setTimeout(() => input.focus(), 50);
    this.events.once("shutdown", close);
  }
}
