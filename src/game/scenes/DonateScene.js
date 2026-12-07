// 💛 Support Falling Feathers: the support tiers as cards (logic/Supporter.js).
//
// App Store build (Release.js): each tier is an Apple in-app purchase
// (ui/Store.js). Tap a card (or Support us) to buy it; ↺ Restore brings
// purchases back on a new device. No supporter code here.
//
// Website: the Donate box takes any amount from $3 and pays through Stripe
// Checkout, via the payments Worker (ui/WebPayments.js, worker/). In dev mode it also offers "Record a test donation", so the
// unlocks can be tried. 🎟 Code: the supporter code unlocks every tier.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config.js";
import { FONT, addButton, addHomeButton, fitText } from "../ui/Common.js";
import { SHADES, addPastelBackdrop, followBackdrop, tone } from "../ui/Backdrop.js";
import { MIN_DONATION, QUICK_AMOUNTS, TIERS, parseAmount, tiersReached, validAmount } from "../logic/Supporter.js";
import { isSupportCode, recordDonation, redeemSupportCode, restoreDonationTotal, supportTotal } from "../ui/Supporter.js";
import { grantSupporterBirds } from "../ui/SupporterBirds.js";
import { isDevMode } from "../ui/Points.js";
import { getSettings } from "../ui/Settings.js";
import { chime, tick } from "../ui/Sfx.js";
import { APP_STORE } from "../Release.js";
import { buyTier, loadPrices, restorePurchases, storeAvailable } from "../ui/Store.js";
import { payOnWeb, restoreFinish, restoreStart, webPaymentsReady } from "../ui/WebPayments.js";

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
    const code = !APP_STORE && getSettings().support?.code;
    const status = this.add.text(cx, 74, code ? "🎟 Code active: everything's unlocked. Thank you! 💛"
      : total ? (APP_STORE ? "Thank you for supporting us! 💛" : `You've given ${money(total)}. Thank you! 💛`)
      : APP_STORE ? "Tap a tier to unlock it. Each is a one-time purchase." : `Donate any amount from ${money(MIN_DONATION)}. It all adds up.`, {
      fontFamily: FONT, fontSize: "14px", fontStyle: "bold", color: COLORS.ink, align: "center",
    }).setOrigin(0.5);
    fitText(status, 360, 20, 10);

    this.list = this.add.container(0, 0);
    this.prices = {};
    this.buildCards();
    if (APP_STORE) loadPrices().then((p) => { if (this.list?.scene && Object.keys(p).length) { this.prices = p; this.buildCards(); } });

    if (APP_STORE) {
      const next = TIERS.find((t) => !tiersReached(total).some((r) => r.id === t.id));
      const main = this.add.text(CARD_X + 116, 790, next ? "💛 Support us" : "💛 Thank you!", {
        fontFamily: FONT, fontSize: "21px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b",
        padding: { x: 10, y: 12 }, fixedWidth: 232, align: "center",
      }).setOrigin(0.5);
      if (next) main.setInteractive({ useHandCursor: true }).onTap(() => this.buy(next));
      this.add.text(CARD_X + CARD_W - 59, 790, "↺ Restore", {
        fontFamily: FONT, fontSize: "17px", fontStyle: "bold", color: COLORS.text, backgroundColor: "#3a3226",
        padding: { x: 6, y: 13 }, fixedWidth: 118, align: "center",
      }).setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => this.restore());
      fitText(this.add.text(cx, 830, "One-time purchases with your Apple ID. Restore brings them back on a new device.", {
        fontFamily: FONT, fontSize: "12px", color: COLORS.inkSoft,
      }).setOrigin(0.5), 360, 16, 9);
      return;
    }
    this.add.text(CARD_X + 116, 790, "💛 Donate", {
      fontFamily: FONT, fontSize: "21px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b",
      padding: { x: 10, y: 12 }, fixedWidth: 232, align: "center",
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => this.openAmountBox());
    this.add.text(CARD_X + CARD_W - 59, 790, "🎟 Code", {
      fontFamily: FONT, fontSize: "17px", fontStyle: "bold", color: COLORS.text, backgroundColor: "#3a3226",
      padding: { x: 6, y: 13 }, fixedWidth: 118, align: "center",
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => this.openCodeBox());
    // Donated on another device (or cleared this browser)? Get it back with the email you paid with
    this.add.text(cx, 832, "Donated before? ↺ Restore with your email", {
      fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: COLORS.ink, padding: { x: 10, y: 6 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).onTap(() => this.openRestoreBox());
  }

  /** Website: restore donations on this device — email → 6-digit code → your tiers come back. */
  openRestoreBox() {
    if (document.getElementById("donate-box")) return;
    tick();
    if (!webPaymentsReady()) return this.notice("↺ Restore", "Restoring isn't available right now.");
    const wrap = document.createElement("div");
    wrap.id = "donate-box";
    Object.assign(wrap.style, { position: "fixed", inset: "0", zIndex: "10000", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.55)", fontFamily: "system-ui, sans-serif" });
    const box = document.createElement("div");
    Object.assign(box.style, { background: "#fbf8f2", border: "3px solid #000", borderRadius: "18px", padding: "20px", width: "300px", textAlign: "center", color: "#3d3529" });
    const head = document.createElement("div");
    Object.assign(head.style, { fontSize: "22px", fontWeight: "bold", marginBottom: "6px" });
    head.textContent = "↺ Restore donations";
    const info = document.createElement("div");
    Object.assign(info.style, { fontSize: "14px", lineHeight: "1.4", marginBottom: "12px" });
    info.textContent = "Type the email you paid with. We'll email you a 6-digit code.";
    const input = document.createElement("input");
    Object.assign(input, { type: "email", placeholder: "you@example.com", autocomplete: "email", autocapitalize: "off", spellcheck: false });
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
    const ok = btn("Send code", true);
    const row = document.createElement("div");
    Object.assign(row.style, { display: "flex", gap: "10px", marginTop: "10px" });
    row.append(cancel, ok);
    box.append(head, info, input, msg, row);
    wrap.append(box);
    document.body.append(wrap);
    const close = () => wrap.remove();
    let token = null, busy = false;
    const step = async () => {
      if (busy) return;
      busy = true; ok.disabled = true; msg.style.color = "#3d3529"; msg.textContent = token ? "Checking…" : "Sending…";
      try {
        if (!token) {
          token = await restoreStart(input.value);
          // step 2: the code
          info.textContent = `If ${input.value.trim()} has donated, a code is on its way. Check your inbox (and spam), then type it here.`;
          input.value = ""; input.type = "text"; input.inputMode = "numeric"; input.placeholder = "6-digit code"; input.maxLength = 6;
          input.setAttribute("autocomplete", "one-time-code");
          ok.textContent = "Restore";
          msg.textContent = "";
          input.focus();
        } else {
          const amount = await restoreFinish(token, input.value);
          close();
          if (!amount) return this.notice("↺ Restore", "We couldn't find any donations for that email.");
          restoreDonationTotal(amount);
          grantSupporterBirds();
          chime();
          this.scene.restart({ back: this.back });
        }
      } catch (err) {
        msg.style.color = "#c4121a";
        msg.textContent = err.message;
      }
      busy = false; ok.disabled = false;
    };
    ok.addEventListener("click", step);
    cancel.addEventListener("click", close);
    input.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") step(); if (e.key === "Escape") close(); });
    wrap.addEventListener("pointerdown", (e) => { if (e.target === wrap) close(); });
    setTimeout(() => input.focus(), 50);
    this.events.once("shutdown", close);
  }

  /** The tier cards, drawn at the biggest text size that fits them all on the screen. */
  buildCards() {
    const reached = tiersReached(supportTotal()).map((t) => t.id);
    for (let size = 14; size >= 9; size -= 0.5) {
      this.list.removeAll(true);
      let y = VIEW.top;
      const gap = Math.round(size * 0.6);
      for (const tier of TIERS) y = this.addCard(tier, y, reached.includes(tier.id), size) + gap;
      if (y - gap <= VIEW.bottom) break;
    }
  }

  /** App Store build: buy a tier with Apple in-app purchase. */
  async buy(tier) {
    if (this.busy) return;
    tick();
    if (!storeAvailable()) return this.notice("💛 Support us", "Purchases work in the Falling Feathers iPhone app.");
    this.busy = this.notice("💛 Support us", "Opening the App Store…", false);
    try {
      const ok = await buyTier(tier.id);
      this.busy?.close(); this.busy = null;
      if (!ok || !this.scene.isActive()) return;
      chime();
      this.scene.restart({ back: this.back });
    } catch {
      this.busy?.close(); this.busy = null;
      this.notice("💛 Support us", "The purchase didn't go through. Nothing was charged. Please try again.");
    }
  }

  /** App Store build: Restore Purchases. */
  async restore() {
    if (this.busy) return;
    tick();
    if (!storeAvailable()) return this.notice("↺ Restore", "Restoring works in the Falling Feathers iPhone app.");
    this.busy = this.notice("↺ Restore", "Checking your purchases…", false);
    try {
      const owned = await restorePurchases();
      this.busy?.close(); this.busy = null;
      if (!this.scene.isActive()) return;
      if (owned.length) { chime(); this.scene.restart({ back: this.back }); return; }
      this.notice("↺ Restore", "No purchases found for this Apple ID.");
    } catch {
      this.busy?.close(); this.busy = null;
      this.notice("↺ Restore", "Couldn't reach the App Store. Please try again.");
    }
  }

  /** A small HTML message box (with an OK button unless `ok` is false). Returns { close }. */
  notice(title, text, ok = true) {
    document.getElementById("donate-box")?.remove();
    const wrap = document.createElement("div");
    wrap.id = "donate-box";
    Object.assign(wrap.style, { position: "fixed", inset: "0", zIndex: "10000", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.55)", fontFamily: "system-ui, sans-serif" });
    const box = document.createElement("div");
    Object.assign(box.style, { background: "#fbf8f2", border: "3px solid #000", borderRadius: "18px", padding: "20px", width: "290px", textAlign: "center", color: "#3d3529" });
    const head = document.createElement("div");
    Object.assign(head.style, { fontSize: "21px", fontWeight: "bold", marginBottom: "10px" });
    head.textContent = title;
    const body = document.createElement("div");
    Object.assign(body.style, { fontSize: "15px", lineHeight: "1.4" });
    body.textContent = text;
    box.append(head, body);
    const close = () => wrap.remove();
    if (ok) {
      const b = document.createElement("button");
      b.textContent = "OK";
      Object.assign(b.style, { marginTop: "16px", width: "100%", fontSize: "16px", fontWeight: "bold", padding: "12px 0", borderRadius: "12px", border: "2px solid #000", background: "#f2d16b", color: "#1d1a14" });
      b.addEventListener("click", close);
      box.append(b);
    }
    wrap.append(box);
    document.body.append(wrap);
    this.events.once("shutdown", close);
    return { close };
  }

  /** Website: a supporter code unlocks every tier. */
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
    const price = APP_STORE ? (this.prices[tier.id] ?? money(tier.min)) : `${money(tier.min)}+`;
    const head = this.add.text(CARD_X + pad, top + headH / 2, `${tier.emoji} ${price}  ${tier.title}`, {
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
      .onTap(() => (APP_STORE ? (got ? null : this.buy(tier)) : this.openAmountBox(tier.min)));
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
      if (webPaymentsReady()) {
        msg.textContent = "Opening the secure payment page…";
        go.disabled = true;
        payOnWeb(amount()).catch((err) => { go.disabled = false; msg.style.color = "#c4121a"; msg.textContent = err.message; });
        return;
      }
      msg.textContent = "Donations go through the Falling Feathers iPhone app. Thank you for wanting to support us! 💛";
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
