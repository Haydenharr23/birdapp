// 👥 Friends (the 👥 button on the home screen): your account, friends, gifts
// and the friends leaderboard. Four tabs:
//   👤 Me       your picture (default Heather or a secret bird), display name, friend code, backup code
//   👥 Friends  add by code, requests, your friends (🎁 send a gift · ⋯ remove / block / report)
//   🎁 Gifts    gifts waiting for you: Open puts them in your collection
//   🏆 Board    ★ stars, 🐦 birds, or one game's wins / best score, you and your friends
// The talking-to-the-server part is ui/Friends.js; the rules are logic/Friends.js.

import Phaser from "phaser";
import { COLORS, GAME_WIDTH as W, GAME_HEIGHT as H } from "../config.js";
import { FONT, addButton, addHomeButton, fitText, showDialog } from "../ui/Common.js";
import { addPastelBackdrop } from "../ui/Backdrop.js";
import { askText } from "../ui/TextPrompt.js";
import { tick, chime } from "../ui/Sfx.js";
import {
  account, addFriend, answerFriend, avatarKey, devGifts, avatarOptions, birdInfo, claimGift, cloudSave, deleteAccount, eggInfo,
  friendBirds, giftableBirds, giftableEggs, joinFriends, loadCloudSave, loadFriends, myStats, removeFriend, reportFriend, restoreAccount, sendGift, updateProfile,
} from "../ui/Friends.js";
import { GAME_BOARDS, GIFTS_PER_DAY, VBP, cleanName, isOnline, lastOnline, formatKey, isPin, parseCode, parseKey, rankPlayers } from "../logic/Friends.js";
import { isSupporter } from "../ui/Supporter.js";
import { openColorPicker } from "../ui/ColorPicker.js";
import { ownsPack } from "../../../BIRDSSEED/Owned.js";
import { fullCollection, itemKey } from "../ui/PetArt.js";
import { TIERS, TIER_INFO, aviarySort } from "../logic/Collection.js";
import { KINDS, cleanQuery, closeBirdSearch, kindChip, kindLabel, kindMatches, kindOptions, openBirdSearch, searchMatches } from "../ui/BirdFilter.js";
import { getWallet } from "../ui/Points.js";
import { RACE_GAMES, inviteFriend, joinFriend, raceFriend, watchAllowed, watchFriend } from "../ui/Live.js";
import { setSetting } from "../ui/Settings.js";
import { GAMES } from "./HomeScene.js";

const TABS = [["me", "👤 Me"], ["friends", "👥 Friends"], ["gifts", "🎁 Gifts"], ["board", "🏆 Board"]];
const TOP = 112; // where a tab's content starts
const BOTTOM = H - 16;
const PAD = 16;
const CREAM = 0xfdf3dc, ROW = 0xfffaf0, INK = "#1d1a14", SOFT = "#6a5a44", YELLOW = 0xf2d16b;

export default class FriendsScene extends Phaser.Scene {
  constructor() {
    super("FriendsScene");
  }

  init(data) {
    this.back = data?.back ?? "HomeScene";
    this.tab = data?.tab ?? this.tab ?? "friends";
    if (!["me", "friends", "gifts", "board"].includes(this.tab)) this.tab = "friends";
    this.board = this.board ?? "stars";
  }

  create() {
    addPastelBackdrop(this);
    this.birdView = null; // (a friend's 🐦 Birds search and filters start fresh each visit)
    this.events.once("shutdown", closeBirdSearch);
    addHomeButton(this, () => this.scene.start(this.back), this.back === "HomeScene" ? "‹ Home" : "‹ Back", { big: true });
    this.add.text(W / 2, 32, "👥 Friends", { fontFamily: FONT, fontSize: "22px", fontStyle: "bold", color: COLORS.ink }).setOrigin(0.5);
    this.layer = this.add.container(0, 0); // everything below the title (rebuilt on each change)
    this.flock = null;
    if (!account()) this.showWelcome();
    else this.refresh();
  }

  // ---------- helpers ----------

  clear() {
    this.layer.removeAll(true);
    this.scroller?.destroy();
    this.scroller = null;
  }

  /** Text in the layer. */
  text(x, y, str, style = {}, origin = [0.5, 0.5]) {
    const t = this.add.text(x, y, str, { fontFamily: FONT, fontSize: "15px", color: INK, ...style }).setOrigin(...origin);
    return t;
  }

  /** A rounded box. */
  box(x, y, w, h, fill = ROW, { stroke = 0x000000, alpha = 0.35, r = 14, lineW = 1.5 } = {}) {
    return this.add.graphics().fillStyle(fill, 1).fillRoundedRect(x, y, w, h, r).lineStyle(lineW, stroke, alpha).strokeRoundedRect(x, y, w, h, r);
  }

  /** A small rounded button: returns [graphics, text, zone]. */
  smallButton(x, y, w, h, label, onPress, { fill = YELLOW, color = INK, size = 14 } = {}) {
    const g = this.box(x - w / 2, y - h / 2, w, h, fill, { alpha: 0.8, r: 10 });
    const t = fitText(this.text(x, y, label, { fontSize: `${size}px`, fontStyle: "bold", color }), w - 8, h - 4, 9);
    const z = this.add.zone(x, y, w, Math.max(h, 40)).setInteractive({ useHandCursor: true }).onTap(() => {
      const s = this.scroller;
      if (s && z.parentContainer === s.c && (s.dragged || this.input.activePointer.y < s.top)) return; // (a drag, or a row scrolled out of sight)
      tick(); onPress();
    });
    return [g, t, z];
  }

  /** A player's round picture. */
  avatar(x, y, size, id) {
    const ring = this.add.circle(x, y, size / 2, 0xf6e7c8).setStrokeStyle(2, 0x000000, 0.7);
    const img = this.add.image(x, y, avatarKey(this, id));
    img.setScale(Math.min((size * 0.9) / img.width, (size * 0.9) / img.height));
    return [ring, img];
  }

  toast(message) {
    this.toastText?.destroy();
    const t = (this.toastText = this.text(W / 2, this.profileBox?.scene ? H - 128 : H - 70, message, {
      fontSize: "15px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b", padding: { x: 14, y: 9 }, align: "center", wordWrap: { width: W - 60 },
    }).setDepth(90)); // (above a friend's profile too)
    this.tweens.add({ targets: t, alpha: 0, delay: 2600, duration: 400, onComplete: () => t.destroy() });
  }

  /** Run a server call with a "…" note, then refresh; errors are shown. */
  async busy(work, { done, reload = true } = {}) {
    if (this.working) return;
    this.working = true;
    const note = this.text(W / 2, 84, "…", { fontSize: "14px", fontStyle: "bold", color: COLORS.ink }).setDepth(60);
    try {
      const out = await work();
      if (done) this.toast(typeof done === "function" ? done(out) : done);
      if (reload) await this.refresh({ quiet: true });
      return out;
    } catch (err) {
      this.toast(err.message);
      if (!account()) this.scene.restart({ back: this.back });
    } finally {
      note.destroy();
      this.working = false;
    }
  }

  /**
   * A scrolling area from y0 to BOTTOM: returns a container to put rows in
   * (at y positions from 0). Drag to scroll; a drag doesn't count as a tap.
   */
  scrollArea(y0, height) {
    const c = this.add.container(0, y0);
    const maskShape = this.make.graphics({ add: false }).fillStyle(0xffffff).fillRect(0, y0, W, BOTTOM - y0);
    c.setMask(maskShape.createGeometryMask());
    const view = BOTTOM - y0;
    const min = Math.min(0, view - height - 20);
    const s = { c, dragged: false, top: y0 };
    let startY = null, startC = 0;
    const down = (p) => { if (p.y >= y0) { startY = p.y; startC = c.y; s.dragged = false; } };
    const move = (p) => {
      if (startY === null || !p.isDown) return;
      if (Math.abs(p.y - startY) > 8) s.dragged = true;
      if (s.dragged) c.y = Phaser.Math.Clamp(startC + (p.y - startY), y0 + min, y0);
    };
    const up = () => { startY = null; this.time.delayedCall(0, () => { s.dragged = false; }); };
    const wheel = (p, over, dx, dy) => { c.y = Phaser.Math.Clamp(c.y - dy, y0 + min, y0); };
    this.input.on("pointerdown", down);
    this.input.on("pointermove", move);
    this.input.on("pointerup", up);
    this.input.on("wheel", wheel);
    s.destroy = () => {
      this.input.off("pointerdown", down); this.input.off("pointermove", move); this.input.off("pointerup", up); this.input.off("wheel", wheel);
      c.destroy(); maskShape.destroy();
    };
    this.scroller = s;
    return c;
  }

  // ---------- no account yet ----------

  showWelcome() {
    this.clear();
    const L = this.layer;
    L.add(this.box(PAD, 90, W - PAD * 2, 488, CREAM, { alpha: 1, lineW: 3, r: 20 })); // (tall enough for the backup-code button)
    L.add(this.avatar(W / 2, 180, 120, "heather"));
    L.add(this.text(W / 2, 270, "Play with friends!", { fontSize: "24px", fontStyle: "bold" }));
    L.add(this.text(W / 2, 336, "Pick a display name to get your friend code. Add friends with theirs, send them birds and eggs, and see who's top of the flock.", {
      fontSize: "15px", color: SOFT, align: "center", wordWrap: { width: W - 70 }, lineSpacing: 3,
    }));
    L.add(addButton(this, W / 2, 430, "✏️ Pick a display name", () => this.askName(true), { primary: true, width: 280 }));
    L.add(addButton(this, W / 2, 492, "☁️ Load my save", () => this.askLoad(), { fontSize: 16, width: 280 }));
    L.add(this.smallButton(W / 2, 540, 200, 32, "🔑 I have a backup code", () => this.askRestore(), { fill: 0xefe2c4, size: 13 }));
    L.add(this.text(W / 2, 604, "No email or password. Only friends you add can see your name, picture and scores.", {
      fontSize: "13px", color: COLORS.ink, align: "center", wordWrap: { width: W - 60 },
    }));
  }

  async askName(first = false) {
    const name = await askText({
      title: first ? "Your display name" : "Change your name",
      message: "Friends see this name. Keep it friendly!",
      value: first ? "" : account()?.name ?? "", placeholder: "e.g. Heather's Human", maxLength: 16, ok: first ? "Next" : "Save",
      check: (t) => cleanName(t).error,
    });
    if (name === null) return;
    if (first) {
      await this.busy(() => joinFriends(name), { done: "Welcome! Share your friend code to add friends.", reload: false });
      if (account()) { this.tab = "me"; this.refresh(); }
    } else {
      await this.busy(() => updateProfile({ name }), { done: "Name saved." });
    }
  }

  async askRestore() {
    const text = await askText({
      title: "🔑 Backup code", message: "Type the 20-character backup code from your other device's 👥 Friends → Me.",
      placeholder: "ABCDE-FGHJK-MNPQR-STUVW", maxLength: 30, ok: "Restore", upper: true,
      check: (t) => (parseKey(t) ? null : "Backup codes are 20 letters and numbers."),
    });
    if (text === null) return;
    await this.busy(() => restoreAccount(text), { done: (me) => `Welcome back, ${me.name}!`, reload: false });
    if (account()) { this.tab = "me"; this.refresh(); }
  }

  // ---------- with an account ----------

  async refresh({ quiet = false } = {}) {
    if (!quiet) {
      this.clear();
      this.layer.add(this.text(W / 2, 300, "Loading your flock…", { fontSize: "17px", fontStyle: "bold", color: COLORS.ink }));
    }
    try {
      this.flock = await loadFriends();
    } catch (err) {
      if (!account()) return this.scene.restart({ back: this.back }); // (the account was deleted elsewhere)
      if (!this.flock) return this.showError(err.message);
    }
    if (this.scene.isActive()) this.render();
  }

  showError(message) {
    this.clear();
    const L = this.layer;
    L.add(this.text(W / 2, 280, "😕", { fontSize: "48px" }));
    L.add(this.text(W / 2, 340, message, { fontSize: "16px", fontStyle: "bold", color: COLORS.ink, align: "center", wordWrap: { width: W - 60 } }));
    L.add(addButton(this, W / 2, 420, "↻ Try again", () => this.refresh(), { primary: true }));
  }

  render() {
    const scrollY = this.scroller ? this.scroller.c.y : null;
    const sameTab = this.renderedTab === this.tab;
    this.clear();
    this.drawTabs();
    ({ me: () => this.drawMe(), friends: () => this.drawFriends(), gifts: () => this.drawGifts(), board: () => this.drawBoard() })[this.tab]();
    if (sameTab && scrollY !== null && this.scroller) this.scroller.c.y = scrollY; // (keep your place after a change)
    this.renderedTab = this.tab;
  }

  drawTabs() {
    const L = this.layer, gap = 6, w = (W - PAD * 2 - gap * 3) / 4, y = 84;
    const badge = { friends: this.flock.incoming.length, gifts: this.flock.gifts.length };
    TABS.forEach(([id, label], k) => {
      const on = id === this.tab, x = PAD + k * (w + gap);
      L.add(this.box(x, y - 19, w, 38, on ? YELLOW : 0x3a3226, { alpha: on ? 1 : 0.5, lineW: on ? 2.5 : 1.5, r: 12 }));
      L.add(fitText(this.text(x + w / 2, y, label, { fontSize: "14px", fontStyle: "bold", color: on ? INK : "#f3ead8" }), w - 8, 30, 9));
      if (badge[id]) {
        L.add(this.add.circle(x + w - 6, y - 17, 10, 0xe0442f).setStrokeStyle(2, 0xffffff));
        L.add(this.text(x + w - 6, y - 17, String(badge[id]), { fontSize: "11px", fontStyle: "bold", color: "#ffffff" }));
      }
      L.add(this.add.zone(x + w / 2, y, w, 44).setInteractive({ useHandCursor: true }).onTap(() => { if (this.tab !== id) { tick(); this.tab = id; this.render(); } }));
    });
  }

  // ---------- 👤 Me ----------

  drawMe() {
    const me = this.flock.me, st = myStats(), vip = isSupporter();
    const c = this.scrollArea(TOP, vip ? 1130 : 1270);
    const add = (...o) => c.add(o.flat());
    const card = (y, h) => add(this.box(PAD, y, W - PAD * 2, h, CREAM, { alpha: 1, lineW: 3, r: 20 }));
    const label = (y, text) => add(this.text(W / 2, y, text, { fontSize: "11px", fontStyle: "bold", color: SOFT, letterSpacing: 1.5 }));

    // you: picture, name (a supporter's in their colour, with ⭐), VBP badge
    let y = 8;
    card(y, vip ? 350 : 320);
    add(this.avatar(W / 2, y + 72, 110, me.avatar));
    add(this.smallButton(W / 2, y + 148, 170, 34, "🖼 Change picture", () => this.pickAvatar(), { fill: 0xefe2c4 }));
    add(fitText(this.playerName(W / 2, y + 194, { ...me, vip }, 26, [0.5, 0.5]), W - 80, 36, 14));
    if (vip) add(this.vbpBadge(W / 2, y + 230));
    const by = y + (vip ? 272 : 236);
    if (vip) {
      add(this.smallButton(W / 2 - 80, by, 150, 34, "✏️ Change name", () => this.askName(), { fill: 0xefe2c4 }));
      add(this.smallButton(W / 2 + 80, by, 150, 34, "🎨 Name color", () => this.pickColor(), { fill: 0xefe2c4 }));
    } else add(this.smallButton(W / 2, by, 150, 34, "✏️ Change name", () => this.askName(), { fill: 0xefe2c4 }));
    add(this.text(W / 2, by + 44, `★ ${st.stars.toLocaleString()} earned  ·  🐦 ${st.birds} birds  ·  👥 ${this.flock.friends.length}`, { fontSize: "14px", fontStyle: "bold", color: SOFT }));
    y += (vip ? 350 : 320) + 16;

    // 💛 what supporters get (for everyone else)
    if (!vip) {
      card(y, 124);
      add(fitText(this.text(W / 2, y + 24, "💛 BECOME A VBP (VERY BIRDPORTANT PERSON)", { fontSize: "11px", fontStyle: "bold", color: SOFT, letterSpacing: 1.5 }), W - 60, 20, 8));
      add(this.text(W / 2, y + 56, `Supporters get the ${VBP} badge friends can see, any bird as their picture, a name in any color and a ⭐ by their name.`, {
        fontSize: "13px", color: SOFT, align: "center", wordWrap: { width: W - 70 },
      }));
      add(this.smallButton(W / 2, y + 100, 190, 32, "💛 See Supporter", () => this.scene.start("DonateScene", { back: "FriendsScene" })));
      y += 124 + 16;
    }

    // your friend code
    card(y, 128);
    label(y + 22, "YOUR FRIEND CODE");
    add(this.text(W / 2, y + 58, me.code, { fontSize: "36px", fontStyle: "bold", letterSpacing: 6 }));
    add(this.smallButton(W / 2 - 64, y + 102, 116, 34, "📋 Copy", () => this.copy(me.code, "Friend code copied!")));
    add(this.smallButton(W / 2 + 64, y + 102, 116, 34, "📤 Share", () => this.share(me.code), { fill: 0xefe2c4 }));
    y += 128 + 16;

    // 🎮 live play: may friends watch you?
    card(y, 104);
    label(y + 22, "🎮 PLAY WITH FRIENDS");
    add(this.text(W / 2, y + 48, "Friends can 👀 watch you, ⚔️ race you, and 🤝 play in the same game with you. Tap a friend to start.", { fontSize: "13px", color: SOFT, align: "center", wordWrap: { width: W - 70 } }));
    add(this.smallButton(W / 2, y + 82, 240, 32, watchAllowed() ? "👀 Friends can watch me: On" : "👀 Friends can watch me: Off", () => {
      setSetting("liveWatch", !watchAllowed()); this.render();
    }, { fill: watchAllowed() ? YELLOW : 0xefe2c4, size: 13 }));
    y += 104 + 16;

    // ☁️ cloud save
    const cloud = me.cloud ?? {};
    card(y, 196);
    label(y + 22, "☁️ CLOUD SAVE");
    add(this.text(W / 2, y + 52, cloud.savedAt
      ? `Synced ${new Date(cloud.savedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}. Load it on another device with your friend code + PIN, and they stay in sync.`
      : "Save your birds, eggs and stars to your account. Load them on another device with your friend code + a PIN, and every device stays in sync.", {
      fontSize: "13px", color: SOFT, align: "center", wordWrap: { width: W - 70 },
    }));
    add(this.smallButton(W / 2, y + 100, 240, 38, cloud.pin ? "☁️ Sync now" : "☁️ Turn on cloud save", () => this.saveToCloud()));
    if (cloud.pin) add(this.smallButton(W / 2 - 64, y + 148, 116, 34, "🔢 New PIN", () => this.saveToCloud(true), { fill: 0xefe2c4, size: 13 }));
    add(this.smallButton(cloud.pin ? W / 2 + 64 : W / 2, y + 148, cloud.pin ? 116 : 200, 34, "📥 Load a save", () => this.askLoad(), { fill: 0xefe2c4, size: 13 }));
    add(this.text(W / 2, y + 180, cloud.pin ? "New birds, eggs and stars sync by themselves." : "", { fontSize: "11px", color: SOFT }));
    y += 196 + 16;

    // backup code, switching, deleting
    card(y, 210);
    label(y + 24, "KEEP YOUR ACCOUNT");
    add(this.text(W / 2, y + 54, "Your backup code brings this account to a new phone. It's your login: never share it.", {
      fontSize: "13px", color: SOFT, align: "center", wordWrap: { width: W - 70 },
    }));
    add(this.smallButton(W / 2, y + 98, 240, 38, "🔑 Show my backup code", () => this.showKey()));
    add(this.smallButton(W / 2, y + 144, 240, 34, "Use a different backup code", () => this.askRestore(), { fill: 0xefe2c4, size: 13 }));
    add(this.smallButton(W / 2, y + 186, 200, 30, "Delete my account", () => this.confirmDelete(), { fill: 0xf3d0c8, color: "#9a2a1e", size: 12 }));
  }

  /** A player's name: a VBP's in their colour, with a ⭐. */
  playerName(x, y, p, size, origin = [0, 0.5], suffix = "") {
    const color = p.vip && p.color ? p.color : INK;
    const n = parseInt(color.slice(1), 16);
    const light = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > 0.62;
    return this.text(x, y, `${p.name}${suffix}${p.vip ? " ⭐" : ""}`, {
      fontSize: `${size}px`, fontStyle: "bold", color, ...(light && { stroke: "#1d1a14", strokeThickness: 3 }),
    }, origin);
  }

  /** 🟢 The online dot (on a friend's picture). */
  onlineDot(x, y, r) {
    return this.add.circle(x, y, r, 0x3cc04a).setStrokeStyle(2.5, 0xffffff, 1);
  }

  /** The 💛 VBP badge every friend sees on a supporter. */
  vbpBadge(x, y) {
    return this.text(x, y, `💛 ${VBP}`, {
      fontSize: "13px", fontStyle: "bold", color: "#1d1a14", backgroundColor: "#f2d16b", padding: { x: 10, y: 5 },
    });
  }

  pickColor() {
    const start = this.flock.me.color || "#e0442f";
    openColorPicker({
      start,
      onChange: () => {},
      onDone: (hex) => this.busy(() => updateProfile({ color: hex }), { done: "Name color saved." }),
      onCancel: () => {},
    });
  }

  async saveToCloud(newPin = false) {
    const cloud = this.flock.me.cloud ?? {};
    let pin;
    if (!cloud.pin || newPin) {
      pin = await askText({
        title: newPin ? "🔢 New PIN" : "☁️ Pick a PIN",
        message: "4 numbers. You'll need your friend code and this PIN to load your save on another device.",
        placeholder: "e.g. 0427", maxLength: 4, ok: "Save",
        check: (t) => (isPin(t) ? null : "Your PIN is 4 numbers."),
      });
      if (pin === null) return;
    }
    await this.busy(() => cloudSave(pin), { done: newPin ? "New PIN saved, and your game too. ☁️" : cloud.pin ? "Synced! ☁️" : "Cloud save is on! Your devices will stay in sync. ☁️" });
  }

  async askLoad() {
    const code = await askText({
      title: "📥 Load a save", message: "Type the friend code of the account. (On the other device, turn on cloud save in 👥 Friends → Me first.)",
      placeholder: "K7Q2MX", maxLength: 10, ok: "Next", upper: true,
      check: (t) => (parseCode(t) ? null : "Friend codes are 6 letters and numbers."),
    });
    if (code === null) return;
    const pin = await askText({
      title: "🔢 PIN", message: "And its 4-digit cloud save PIN. Loading replaces the game on this device.",
      placeholder: "····", maxLength: 4, ok: "Load",
      check: (t) => (isPin(t) ? null : "Your PIN is 4 numbers."),
    });
    if (pin === null) return;
    await this.busy(() => loadCloudSave(parseCode(code), pin), { done: "Loading your save…", reload: false });
  }

  copy(text, done) {
    navigator.clipboard?.writeText(text).then(() => this.toast(done), () => this.toast(text));
  }

  share(code) {
    const message = `Add me on Falling Feathers! My friend code is ${code} 🐦`;
    if (navigator.share) navigator.share({ text: message }).catch(() => {});
    else this.copy(message, "Copied a message with your code!");
  }

  showKey() {
    const key = formatKey(account()?.key);
    const box = showDialog(this, {
      title: "🔑 Backup code",
      message: `${key}\n\nWrite it down somewhere safe. Anyone with it can use your account.`,
      primary: { label: "📋 Copy", onPress: () => { this.copy(key, "Backup code copied. Keep it secret!"); box.destroy(); } },
      secondary: { label: "Close", onPress: () => box.destroy() },
      depth: 70, replay: false,
    });
  }

  confirmDelete() {
    const box = showDialog(this, {
      title: "Delete your account?",
      message: "Your name, friend code, friends and unopened gifts are deleted for good. Your birds and eggs on this phone stay.",
      primary: { label: "Keep it", onPress: () => box.destroy() },
      secondary: { label: "Delete", onPress: async () => { box.destroy(); await this.busy(() => deleteAccount(), { reload: false }); if (!account()) this.scene.restart({ back: this.back }); } },
      depth: 70, replay: false,
    });
  }

  pickAvatar() {
    const options = avatarOptions().map((o) => ({ ...o, key: o.id === "heather" ? "heather" : itemKey(this, o) }));
    this.openGrid({
      title: "Your picture",
      subtitle: isSupporter() ? `💛 ${VBP}: any bird you own` : options.length > 1 ? `Heather or a secret bird (💛 ${VBP}: any bird)` : `Find secret birds to use here (💛 ${VBP}: any bird)`,
      options, current: this.flock.me.avatar,
      pick: (o) => this.busy(() => updateProfile({ avatar: o.id }), { done: "Picture saved." }),
    });
  }

  // ---------- 👥 Friends ----------

  drawFriends() {
    const { friends, incoming, outgoing } = this.flock;
    const rowH = 66;
    const height = 70 + (incoming.length ? 30 + incoming.length * (rowH + 8) : 0) + (outgoing.length ? 30 + outgoing.length * (rowH + 8) : 0) + 30 + Math.max(1, friends.length) * (rowH + 8) + 40;
    const c = this.scrollArea(TOP, height);
    const add = (...o) => c.add(o.flat());
    let y = 6;
    add(this.smallButton(W / 2, y + 22, W - PAD * 2, 46, "➕ Add a friend by code", () => this.askAdd(), { size: 17 }));
    y += 62;
    const heading = (label) => { add(this.text(PAD + 4, y + 10, label.toUpperCase(), { fontSize: "11px", fontStyle: "bold", color: COLORS.ink, letterSpacing: 1.5 }, [0, 0.5])); y += 26; };
    const row = (p, sub, buttons) => {
      add(this.box(PAD, y, W - PAD * 2, rowH, ROW));
      add(this.avatar(PAD + 34, y + rowH / 2, 48, p.avatar));
      if (p.stats && isOnline(p.seen)) add(this.onlineDot(PAD + 52, y + rowH / 2 + 18, 7)); // 🟢 online now
      const right = buttons.length ? W - PAD - 12 - buttons.reduce((s, b) => s + b.w + 6, 0) : W - PAD - 12;
      add(this.add.zone((PAD + right) / 2, y + rowH / 2, right - PAD, rowH).setInteractive({ useHandCursor: true }).onTap(() => {
        const sc = this.scroller;
        if (sc && (sc.dragged || this.input.activePointer.y < sc.top)) return;
        tick();
        if (p.stats) this.profile(p); else this.moreMenu(p, { request: true });
      })); // (tap a friend for their profile: 📊 compare, 🐦 their birds)
      add(fitText(this.playerName(PAD + 66, y + (sub ? 22 : rowH / 2), p, 17), right - PAD - 70, 24, 11));
      if (sub) add(fitText(this.text(PAD + 66, y + 44, sub, { fontSize: "12px", color: SOFT }, [0, 0.5]), right - PAD - 70, 18, 9));
      let x = W - PAD - 12;
      for (const b of buttons) { add(this.smallButton(x - b.w / 2, y + rowH / 2, b.w, 36, b.label, b.press, b.style)); x -= b.w + 6; }
      y += rowH + 8;
    };
    if (incoming.length) {
      heading(`Friend requests · ${incoming.length}`);
      for (const p of incoming) row(p, "wants to be friends", [
        { w: 40, label: "⋯", press: () => this.moreMenu(p, { request: true }), style: { fill: 0xefe2c4 } },
        { w: 40, label: "✕", press: () => this.busy(() => answerFriend(p.code, false), { done: "Request declined." }), style: { fill: 0xefe2c4 } },
        { w: 70, label: "✓ Add", press: () => this.busy(() => answerFriend(p.code, true), { done: `You and ${p.name} are friends!` }) },
      ]);
    }
    if (outgoing.length) {
      heading(`Sent · ${outgoing.length}`);
      for (const p of outgoing) row(p, "waiting for them to add you", [
        { w: 80, label: "Cancel", press: () => this.busy(() => removeFriend(p.code), { done: "Request cancelled." }), style: { fill: 0xefe2c4 } },
      ]);
    }
    heading(`Friends · ${friends.length}`);
    if (!friends.length) {
      add(this.text(W / 2, y + 30, `No friends yet. Share your code ${this.flock.me.code} and add theirs!`, { fontSize: "14px", fontStyle: "bold", color: COLORS.ink, align: "center", wordWrap: { width: W - 60 } }));
    }
    for (const p of friends) row(p, `${isOnline(p.seen) ? "🟢 Online" : lastOnline(p.seen).replace(/^Online /, "Seen ")}  ·  ★ ${p.stats.stars.toLocaleString()}  ·  🐦 ${p.stats.birds}`, [
      { w: 40, label: "⋯", press: () => this.moreMenu(p), style: { fill: 0xefe2c4 } },
      { w: 54, label: "🎁", press: () => this.openGift(p), style: { size: 20 } },
    ]);
  }

  async askAdd() {
    const text = await askText({
      title: "➕ Add a friend", message: "Type your friend's 6-character code (it's on their 👥 Friends → Me).",
      placeholder: "K7Q2MX", maxLength: 10, ok: "Add", upper: true,
      check: (t) => (parseCode(t) ? null : "Friend codes are 6 letters and numbers."),
    });
    if (text === null) return;
    await this.busy(() => addFriend(parseCode(text)), { done: (r) => (r.status === "friends" ? "You're friends now!" : "Request sent! They'll see it in their 👥 Friends.") });
  }

  /** A friend's profile: picture, name, VBP badge, scores, and what you can do. */
  moreMenu(p, { request = false } = {}) {
    const box = this.add.container(0, 0).setDepth(70);
    box.add(this.add.rectangle(W / 2, H / 2, W, H, 0x0d0b08, 0.82).setInteractive().on("pointerup", (ptr) => { if (ptr.y < top || ptr.y > top + bh) box.destroy(); }));
    const friend = !request && p.stats;
    const bh = (friend ? 470 : 360) + (p.vip ? 34 : 0), top = H / 2 - bh / 2;
    box.add(this.box(30, top, W - 60, bh, CREAM, { alpha: 1, lineW: 3, r: 20 }));
    box.add(this.avatar(W / 2, top + 62, 88, p.avatar));
    box.add(fitText(this.playerName(W / 2, top + 128, p, 22, [0.5, 0.5]), W - 90, 30, 12));
    let y = top + 162;
    if (p.vip) { box.add(this.vbpBadge(W / 2, y)); y += 34; }
    if (friend) {
      box.add(this.text(W / 2, y, `★ ${p.stats.stars.toLocaleString()} earned  ·  🐦 ${p.stats.birds} birds`, { fontSize: "14px", fontStyle: "bold", color: SOFT }));
      y += 40;
    }
    const btn = (label, fill, color, fn) => { box.add(this.smallButton(W / 2, y, W - 100, 40, label, () => { box.destroy(); fn(); }, { fill, color })); y += 46; };
    if (friend) btn("🎁 Send a gift", YELLOW, INK, () => this.openGift(p));
    if (friend) btn("Remove friend", 0xefe2c4, INK, () => this.busy(() => removeFriend(p.code), { done: `${p.name} is no longer your friend.` }));
    btn("🚫 Block", 0xefe2c4, INK, () => this.busy(() => removeFriend(p.code, true), { done: `${p.name} is blocked. They can't send you requests.` }));
    btn("⚑ Report name", 0xf3d0c8, "#9a2a1e", () => this.busy(() => reportFriend(p.code), { done: "Thanks. We'll look at it, and they're blocked." }));
    btn("Close", 0x3a3226, "#f3ead8", () => {});
  }

  // ---------- a friend's profile: 📊 compare and 🐦 their birds ----------

  /** A friend's profile: you and them side by side (📊), and their whole Aviary (🐦), fetched once per visit. */
  profile(p, { tab = "compare", filter = "all", page = 0 } = {}) {
    this.profileBox?.destroy();
    const box = (this.profileBox = this.add.container(0, 0).setDepth(70));
    const top = 40, bh = H - 80, L = 20, BW = W - 40;
    box.add(this.add.rectangle(W / 2, H / 2, W, H, 0x0d0b08, 0.85).setInteractive());
    box.add(this.box(L, top, BW, bh, CREAM, { alpha: 1, lineW: 3, r: 20 }));
    box.add(this.avatar(L + 50, top + 52, 76, p.avatar));
    const online = isOnline(p.seen);
    if (online) box.add(this.onlineDot(L + 78, top + 80, 10));
    box.add(fitText(this.playerName(L + 98, top + 30, p, 21), BW - 112, 28, 12));
    box.add(fitText(this.text(L + 98, top + 58, `${online ? "🟢 " : ""}${lastOnline(p.seen)}`, { fontSize: "14px", fontStyle: "bold", color: online ? "#2f8a3a" : SOFT }, [0, 0.5]), BW - 112, 20, 9));
    box.add(fitText(this.text(L + 98, top + 80, p.vip ? `💛 VBP  ·  ${p.code}` : `Friend code ${p.code}`, { fontSize: "12px", fontStyle: "bold", color: SOFT }, [0, 0.5]), BW - 112, 18, 9));
    const tw = (BW - 24) / 2, ty = top + 118;
    [["compare", "📊 Compare"], ["birds", "🐦 Birds"]].forEach(([k, label], i) => {
      box.add(this.smallButton(L + 12 + i * tw + tw / 2, ty, tw - 6, 40, label, () => { if (tab !== k) this.profile(p, { tab: k }); }, { fill: tab === k ? YELLOW : 0xefe2c4, size: 16 }));
    });
    const area = { x: L + 12, y: ty + 30, w: BW - 24, bottom: top + bh - 116 };
    // 🎮 live: watch, race, join (they need to be online)
    const ly = top + bh - 84, lw = (BW - 42) / 4;
    const live = (i, label, fn) => box.add(this.smallButton(L + 12 + lw / 2 + i * (lw + 6), ly, lw, 40, label, () => {
      if (!online) return this.toast(`${p.name} isn't online right now. When they are, you'll see 🟢.`);
      this.profileBox?.destroy(); this.profileBox = null; fn();
    }, { fill: online ? 0xc8e8c0 : 0xe6dcc8, size: 14 }));
    live(0, "👀 Watch", () => watchFriend(p));
    live(1, "⚔️ Race", () => this.pickRaceGame(p));
    live(2, "🤝 Join", () => joinFriend(p)); // (their game: play on it together)
    live(3, "🎮 Invite", () => inviteFriend(p)); // (your game: they play on it with you)
    if (tab === "compare") this.drawCompare(box, p, area);
    else this.drawFriendBirds(box, p, area, filter, page);
    const by = top + bh - 34, bw = (BW - 36) / 3;
    const close = () => { closeBirdSearch(); box.destroy(); this.profileBox = null; };
    box.add(this.smallButton(L + 12 + bw / 2, by, bw, 42, "🎁 Gift", () => { close(); this.openGift(p); }, { size: 16 }));
    box.add(this.smallButton(L + 18 + bw * 1.5, by, bw, 42, "⋯ More", () => { close(); this.moreMenu(p); }, { fill: 0xefe2c4, size: 16 }));
    box.add(this.smallButton(L + 24 + bw * 2.5, by, bw, 42, "Close", close, { fill: 0x3a3226, color: "#f3ead8", size: 16 }));
  }

  /** ⚔️ Which game to race a friend in. */
  pickRaceGame(p) {
    const games = RACE_GAMES.map((id) => GAMES.find((g) => g.id === id)).filter(Boolean);
    this.openGrid({
      title: `⚔️ Race ${p.name}`,
      subtitle: "Same game, same board: first to win gets the bonus. Your level/size is used.",
      options: games.map((g) => ({ id: g.id, name: g.title, key: this.textures.exists(g.icon) ? g.icon : null, emoji: "🎮" })),
      pick: (o) => raceFriend(p, o.id),
    });
  }

  /** 📊 You vs them: ★, birds, and every game either of you has played (the better number in yellow). */
  drawCompare(box, p, { x, y, w, bottom }) {
    const mine = myStats(), theirs = p.stats;
    const games = GAME_BOARDS.filter((b) => (!b.pack || ownsPack() || theirs.pack))
      .filter((b) => (mine.games?.[b.id]?.[b.stat] || 0) + (theirs.games?.[b.id]?.[b.stat] || 0) > 0);
    const rows = [
      { label: "★ Stars earned", a: mine.stars, b: theirs.stars },
      { label: "🐦 Birds", a: mine.birds, b: theirs.birds },
      ...games.map((g) => ({ label: g.stat === "best" ? `${g.title} best` : `${g.title} wins`, a: mine.games?.[g.id]?.[g.stat] || 0, b: theirs.games?.[g.id]?.[g.stat] || 0 })),
    ];
    const cA = x + w - 150, cB = x + w - 54; // (you · them columns)
    box.add(this.text(cA, y + 6, "You", { fontSize: "13px", fontStyle: "bold", color: SOFT }));
    box.add(fitText(this.text(cB, y + 6, p.name, { fontSize: "13px", fontStyle: "bold", color: SOFT }), 90, 18, 9));
    const rowH = Math.max(24, Math.min(34, (bottom - y - 24) / rows.length));
    rows.forEach((r, i) => {
      const ry = y + 24 + i * rowH;
      if (i % 2 === 0) box.add(this.box(x, ry, w, rowH - 2, ROW, { alpha: 0, r: 8 }));
      const mid = ry + (rowH - 2) / 2;
      box.add(fitText(this.text(x + 10, mid, r.label, { fontSize: "13px", fontStyle: "bold" }, [0, 0.5]), cA - x - 60, rowH - 4, 9));
      const cell = (cx, v, win) => {
        const t = this.text(cx, mid, v.toLocaleString(), { fontSize: "14px", fontStyle: "bold", ...(win && { backgroundColor: "#f2d16b", padding: { x: 6, y: 1 } }) });
        box.add(fitText(t, 88, rowH - 2, 9));
      };
      cell(cA, r.a, r.a > r.b); cell(cB, r.b, r.b > r.a);
    });
    const wins = rows.filter((r) => r.a > r.b).length, losses = rows.filter((r) => r.b > r.a).length;
    if (rows.length * rowH + 40 < bottom - y) {
      box.add(this.text(x + w / 2, y + 40 + rows.length * rowH, wins > losses ? `You're ahead on ${wins} of ${rows.length}! 🏆` : losses > wins ? `${p.name} is ahead on ${losses} of ${rows.length}.` : "Neck and neck!", { fontSize: "14px", fontStyle: "bold", color: SOFT }));
    }
  }

  /** 🐦 Their birds: all of them, the ones only they have, or the ones only you have (tap one for its name; birds you haven't unlocked show as a ???? silhouette). */
  async drawFriendBirds(box, p, { x, y, w, bottom }, filter, page) {
    this.friendBirdCache = this.friendBirdCache ?? {};
    let owned = this.friendBirdCache[p.code];
    if (owned === undefined) {
      const wait = this.text(x + w / 2, y + 80, "Looking in their Aviary…", { fontSize: "15px", fontStyle: "bold", color: SOFT });
      box.add(wait);
      try { owned = this.friendBirdCache[p.code] = (await friendBirds(p.code)).owned ?? null; } catch (err) { wait.setText(err.message); return; }
      if (!box.scene || this.profileBox !== box) return; // (closed while loading)
      return this.profile(p, { tab: "birds", filter, page });
    }
    if (!owned) {
      box.add(this.text(x + w / 2, y + 90, `${p.name} needs the newest version of the game to show their birds.`, { fontSize: "15px", fontStyle: "bold", color: SOFT, align: "center", wordWrap: { width: w - 30 } }));
      return;
    }
    const all = fullCollection({ all: true });
    const byId = new Map(all.map((i) => [i.id, i]));
    const mineSet = new Set(getWallet().birds), theirSet = new Set(owned);
    const order = ["secret", "legendary", "rare", "uncommon", "common"];
    const sortList = (ids) => order.flatMap((t) => aviarySort(ids.map((id) => byId.get(id)).filter((i) => i && i.tier === t)));
    // 🔍 search · ⭐ rarity · 🐦 type, like the Aviary (ui/BirdFilter.js); kept while you look at this friend
    if (this.birdView?.code !== p.code) this.birdView = { code: p.code, query: "", tier: "all", kind: "all" };
    const view = this.birdView;
    if (!kindOptions().includes(view.kind)) view.kind = "all";
    const passes = (id) => {
      const item = byId.get(id);
      return item && (view.tier === "all" || item.tier === view.tier) && kindMatches(view.kind, item) && searchMatches(item, view.query, mineSet.has(id));
    };
    const lists = {
      all: sortList(owned.filter(passes)),
      them: sortList(owned.filter((id) => !mineSet.has(id) && passes(id))),
      you: sortList([...mineSet].filter((id) => !theirSet.has(id) && passes(id))),
    };
    const fw = (w - 12) / 3;
    [["all", `Theirs · ${lists.all.length}`], ["them", `Only them · ${lists.them.length}`], ["you", `Only you · ${lists.you.length}`]].forEach(([k, label], i) => {
      box.add(this.smallButton(x + i * (fw + 6) + fw / 2, y + 12, fw, 34, label, () => { if (filter !== k) this.profile(p, { tab: "birds", filter: k }); }, { fill: filter === k ? YELLOW : 0xefe2c4, size: 13 }));
    });
    this.drawBirdFilterRow(box, p, { x, y: y + 52, w }, filter);
    const filtering = !!view.query.trim() || view.tier !== "all" || view.kind !== "all";
    const list = lists[filter];
    const cols = 4, cell = w / cols, tileH = cell + 12, gy = y + 76;
    const perPage = cols * Math.max(1, Math.floor((bottom - gy - 40) / (tileH + 6)));
    const pages = Math.max(1, Math.ceil(list.length / perPage));
    page = Math.min(page, pages - 1);
    if (!list.length) {
      box.add(this.text(x + w / 2, gy + 70, filtering ? "No birds match. Try another search or filter." : filter === "them" ? `You have every bird ${p.name} has!` : filter === "you" ? `${p.name} has every bird you have!` : `${p.name} hasn't collected any birds yet.`, { fontSize: "14px", fontStyle: "bold", color: SOFT, align: "center", wordWrap: { width: w - 30 } }));
    }
    list.slice(page * perPage, page * perPage + perPage).forEach((item, i) => {
      const cx = x + (i % cols) * cell + cell / 2, cy = gy + Math.floor(i / cols) * (tileH + 6) + tileH / 2;
      const tier = TIER_INFO[item.tier];
      const g = this.add.graphics().fillStyle(0xefe2c4, 1).fillRoundedRect(cx - cell / 2 + 3, cy - tileH / 2, cell - 6, tileH, 10)
        .lineStyle(2.5, tier?.color ?? 0x000000, 1).strokeRoundedRect(cx - cell / 2 + 3, cy - tileH / 2, cell - 6, tileH, 10);
      box.add(g);
      const known = mineSet.has(item.id); // (a bird you haven't unlocked stays a mystery: a silhouette and ????, like the Aviary)
      const img = this.add.image(cx, cy - 8, itemKey(this, item));
      img.setScale(Math.min((cell - 26) / img.width, (cell - 26) / img.height));
      if (!known) img.setTintFill(0x1d1a14).setAlpha(0.55);
      box.add(img);
      if (filter === "all" && mineSet.has(item.id)) box.add(this.text(cx + cell / 2 - 8, cy - tileH / 2 + 4, "✓", { fontSize: "12px", fontStyle: "bold", color: "#ffffff", backgroundColor: "#4a8a3a", padding: { x: 4, y: 1 } }, [1, 0]));
      box.add(fitText(this.text(cx, cy + tileH / 2 - 11, known ? item.name : "????", { fontSize: "11px", fontStyle: "bold", align: "center" }), cell - 12, 16, 7));
      box.add(this.add.zone(cx, cy, cell - 6, tileH).setInteractive({ useHandCursor: true }).onTap(() => {
        tick();
        const both = mineSet.has(item.id) && theirSet.has(item.id);
        this.toast(`${known ? item.name : "????"} · ${tier?.name ?? ""}${both ? " · you both have it" : theirSet.has(item.id) ? " · you don't have it yet" : ` · ${p.name} doesn't have it`}`);
      }));
    });
    if (pages > 1) {
      const py = bottom - 14;
      box.add(this.text(x + w / 2, py, `${page + 1} / ${pages}`, { fontSize: "14px", fontStyle: "bold", color: SOFT }));
      const go = (d) => this.profile(p, { tab: "birds", filter, page: (page + d + pages) % pages });
      box.add(this.smallButton(x + w / 2 - 80, py, 56, 34, "‹", () => go(-1), { fill: 0xefe2c4, size: 20 }));
      box.add(this.smallButton(x + w / 2 + 80, py, 56, 34, "›", () => go(1), { fill: 0xefe2c4, size: 20 }));
    }
  }

  /** The 🔍 search pill, ⭐ rarity and 🐦 type chips over a friend's birds. */
  drawBirdFilterRow(box, p, { x, y, w }, filter) {
    const view = this.birdView, gap = 6, chipW = 74, searchW = w - 2 * (chipW + gap);
    const redraw = () => { if (this.profileBox === box) this.profile(p, { tab: "birds", filter }); };
    const searching = !!view.query.trim();
    const pill = this.add.graphics().fillStyle(searching ? YELLOW : 0xfbf8f2, 1).fillRoundedRect(x, y - 16, searchW, 32, 16)
      .lineStyle(1.5, 0x000000, 0.6).strokeRoundedRect(x, y - 16, searchW, 32, 16);
    box.add(pill);
    const label = this.text(x + 12, y, searching ? `🔍 "${view.query.trim()}"` : "🔍 Search…", { fontSize: "14px", fontStyle: "bold" }, [0, 0.5]).setAlpha(searching ? 1 : 0.6);
    box.add(fitText(label, searchW - (searching ? 40 : 18), 24, 9));
    box.add(this.add.zone(x + searchW / 2, y, searchW, 34).setInteractive({ useHandCursor: true }).onTap(() => {
      tick();
      openBirdSearch({
        value: view.query,
        onChange: (v) => { view.query = cleanQuery(v); redraw(); },
        onDone: (v) => { view.query = cleanQuery(v); redraw(); },
      });
    }));
    if (searching) {
      box.add(this.text(x + searchW - 8, y, "✕", { fontSize: "17px", fontStyle: "bold", padding: { x: 6, y: 3 } }, [1, 0.5])
        .setInteractive({ useHandCursor: true }).onTap(() => { tick(); view.query = ""; redraw(); }));
    }
    const chip = (cx, text, on, fn) => box.add(this.smallButton(cx, y, chipW, 32, text, fn, { fill: on ? YELLOW : 0xefe2c4, size: 13 }));
    const tierText = view.tier === "all" ? "⭐ Rarity" : TIER_INFO[view.tier].name;
    chip(x + searchW + gap + chipW / 2, tierText, view.tier !== "all", () => this.pickFromList("⭐ Rarity",
      ["all", ...TIERS, "secret"].map((t) => ({ id: t, label: t === "all" ? "All rarities" : TIER_INFO[t].name })), view.tier,
      (t) => { view.tier = t; redraw(); }));
    chip(x + w - chipW / 2, kindChip(view.kind), view.kind !== "all", () => this.pickFromList("🐦 Bird type",
      kindOptions().map((k) => ({ id: k, label: kindLabel(k), wide: k in KINDS })), view.kind,
      (k) => { view.kind = k; redraw(); }));
  }

  /** A popup list of choices (wide ones get a full row, the rest go two to a row); the current one is yellow. */
  pickFromList(title, options, current, pick) {
    tick();
    const layer = this.add.container(0, 0).setDepth(90);
    const close = () => layer.destroy();
    layer.add(this.add.rectangle(W / 2, H / 2, W, H, 0x0d0b08, 0.82).setInteractive());
    layer.add(this.text(W / 2, 110, title, { fontSize: "26px", fontStyle: "bold", color: COLORS.text }));
    const colW = 172, rowH = 50, top = 170;
    let row = 0, col = 0;
    for (const o of options) {
      const wide = o.wide ?? options.length <= 8;
      if (wide && col) { row++; col = 0; }
      const bx = wide ? W / 2 : W / 2 + (col === 0 ? -1 : 1) * (colW / 2 + 4);
      layer.add(addButton(this, bx, top + row * rowH, o.label, () => { close(); if (o.id !== current) pick(o.id); },
        { primary: o.id === current, fontSize: 16, padY: 9, width: wide ? colW * 2 + 8 : colW }));
      if (wide) row++;
      else if (col) { row++; col = 0; } else col = 1;
    }
    if (col) row++;
    layer.add(addButton(this, W / 2, top + row * rowH + 24, "Close", close, { fontSize: 17 }));
  }

  // ---------- sending a gift ----------

  openGift(friend, kind = "egg") {
    const eggs = giftableEggs(friend), birds = giftableBirds(friend);
    const list = kind === "egg"
      ? eggs.map((e) => ({ id: e.egg.id, name: e.egg.name, emoji: e.egg.emoji, badge: `×${e.count}`, locked: e.locked }))
      : birds.map((b) => ({ id: b.item.id, name: b.item.name, key: itemKey(this, b.item), badge: b.count > 1 ? `×${b.count}` : "", locked: b.locked }));
    this.openGrid({
      title: `🎁 A gift for ${friend.name}`,
      subtitle: kind === "egg" ? "Pick an egg: it leaves your Incubator" : devGifts() ? "🛠 Dev mode: secret birds can be gifted too" : "Pick a bird: it leaves your Aviary (repeats first)",
      options: list,
      empty: kind === "egg" ? "No eggs in your Incubator to send." : (devGifts() ? "No birds you can send yet." : "No birds you can send yet. (Secret birds can't be gifted.)"),
      toggle: { kind, eggs: eggs.length, birds: birds.length, switch: (k) => this.openGift(friend, k) },
      pick: (o) => {
        if (o.locked) return this.toast(`${friend.name} doesn't have the BIRDSSEED pack, so BIRDSSEED gifts can't go to them.`);
        const box = showDialog(this, {
          title: `Send ${o.name}?`,
          message: `${friend.name} gets it, and it leaves your ${kind === "egg" ? "Incubator" : "Aviary"}. Up to ${GIFTS_PER_DAY} gifts a day.`,
          primary: { label: "🎁 Send", onPress: () => { box.destroy(); this.busy(() => sendGift(friend, { kind, item: o.id, n: 1 }), { done: `Sent to ${friend.name}! 🎁` }); } },
          secondary: { label: "Cancel", onPress: () => box.destroy() },
          depth: 80, replay: false,
        });
      },
    });
  }

  // ---------- 🎁 Gifts ----------

  drawGifts() {
    const gifts = this.flock.gifts, rowH = 74;
    const c = this.scrollArea(TOP, 60 + Math.max(1, gifts.length) * (rowH + 8) + 120);
    const add = (...o) => c.add(o.flat());
    let y = 6;
    add(this.text(PAD + 4, y + 10, `WAITING FOR YOU · ${gifts.length}`, { fontSize: "11px", fontStyle: "bold", color: COLORS.ink, letterSpacing: 1.5 }, [0, 0.5]));
    y += 26;
    if (!gifts.length) {
      add(this.box(PAD, y, W - PAD * 2, 90, CREAM, { alpha: 1 }));
      add(this.text(W / 2, y + 45, "No gifts right now. Send one: tap 🎁 next to a friend!", { fontSize: "15px", fontStyle: "bold", align: "center", wordWrap: { width: W - 70 } }));
      y += 100;
    }
    for (const g of gifts) {
      add(this.box(PAD, y, W - PAD * 2, rowH, ROW));
      if (g.kind === "egg") add(this.text(PAD + 36, y + rowH / 2, eggInfo(g.item).emoji, { fontSize: "34px" }));
      else {
        const item = birdInfo(g.item);
        const img = this.add.image(PAD + 36, y + rowH / 2, item ? itemKey(this, item) : "heather");
        img.setScale(Math.min(54 / img.width, 54 / img.height));
        add(img);
      }
      const what = g.kind === "egg" ? `${g.n > 1 ? `${g.n} × ` : ""}${eggInfo(g.item).name}` : birdInfo(g.item)?.name ?? "A bird";
      add(fitText(this.text(PAD + 72, y + 24, what, { fontSize: "16px", fontStyle: "bold" }, [0, 0.5]), W - PAD * 2 - 170, 22, 10));
      add(fitText(this.playerName(PAD + 72, y + 50, g.from, 13, [0, 0.5]).setText(`from ${g.from.name}${g.from.vip ? " ⭐" : ""}`), W - PAD * 2 - 170, 18, 9));
      add(this.smallButton(W - PAD - 52, y + rowH / 2, 80, 40, "Open", () => this.open(g)));
      y += rowH + 8;
    }
    add(this.text(W / 2, y + 30, `Gifts move birds and eggs between friends: whatever you send leaves your collection. Secret birds stay yours, and BIRDSSEED gifts only go to friends with the pack.`, {
      fontSize: "12px", color: COLORS.ink, align: "center", wordWrap: { width: W - 50 },
    }));
  }

  async open(g) {
    const got = await this.busy(() => claimGift(g), { reload: true });
    if (!got) return;
    chime?.();
    const name = got.kind === "egg" ? `${got.n > 1 ? `${got.n} × ` : ""}${eggInfo(got.item).name}` : birdInfo(got.item)?.name ?? "a bird";
    this.toast(`🎁 ${name} from ${g.from.name}! It's in your ${got.kind === "egg" ? "Incubator" : "Aviary"}.`);
  }

  // ---------- 🏆 Board ----------

  drawBoard() {
    const boards = GAME_BOARDS.filter((b) => !b.pack || ownsPack());
    if (!["stars", "birds"].includes(this.board) && !boards.some((b) => b.id === this.board)) this.board = "stars";
    const game = boards.find((b) => b.id === this.board);
    const L = this.layer, gap = 6, w = (W - PAD * 2 - gap * 2) / 3, y = TOP + 18;
    const chip = (k, label, on, fn) => {
      const x = PAD + k * (w + gap);
      L.add(this.box(x, y - 17, w, 34, on ? YELLOW : 0xefe2c4, { alpha: on ? 1 : 0.5, lineW: on ? 2.5 : 1.5, r: 10 }));
      L.add(fitText(this.text(x + w / 2, y, label, { fontSize: "13px", fontStyle: "bold" }), w - 10, 28, 9));
      L.add(this.add.zone(x + w / 2, y, w, 42).setInteractive({ useHandCursor: true }).onTap(() => { tick(); fn(); }));
    };
    chip(0, "★ Stars", this.board === "stars", () => { this.board = "stars"; this.render(); });
    chip(1, "🐦 Birds", this.board === "birds", () => { this.board = "birds"; this.render(); });
    chip(2, game ? `🎮 ${game.title} ›` : "🎮 A game ›", !!game, () => this.pickBoardGame(boards));
    const label = this.board === "stars" ? "★ earned in all" : this.board === "birds" ? "birds collected" : game.stat === "best" ? "best score" : "wins";
    L.add(this.text(W / 2, y + 32, `Ranked by ${label}`, { fontSize: "12px", fontStyle: "bold", color: COLORS.ink }));

    const me = { ...this.flock.me, stats: myStats(), vip: isSupporter(), you: true };
    const ranked = rankPlayers([me, ...this.flock.friends], this.board);
    const rowH = 58;
    const c = this.scrollArea(y + 50, ranked.length * (rowH + 6) + 60);
    const add = (...o) => c.add(o.flat());
    ranked.forEach((p, i) => {
      const ry = i * (rowH + 6);
      add(this.box(PAD, ry, W - PAD * 2, rowH, p.you ? 0xfff0b8 : ROW, { alpha: p.you ? 0.9 : 0.35, lineW: p.you ? 2.5 : 1.5 }));
      const medal = ["🥇", "🥈", "🥉"][p.rank - 1];
      add(this.text(PAD + 24, ry + rowH / 2, medal ?? `${p.rank}`, { fontSize: medal ? "24px" : "17px", fontStyle: "bold" }));
      add(this.avatar(PAD + 70, ry + rowH / 2, 42, p.avatar));
      add(fitText(this.playerName(PAD + 100, ry + rowH / 2, p, 16, [0, 0.5], p.you ? " (you)" : ""), 150, 24, 10));
      const unit = this.board === "stars" ? " ★" : this.board === "birds" ? " 🐦" : game.stat === "best" ? game.unit ?? "" : ` win${p.value === 1 ? "" : "s"}`;
      add(fitText(this.text(W - PAD - 14, ry + rowH / 2, `${p.value.toLocaleString()}${unit}`, { fontSize: "16px", fontStyle: "bold" }, [1, 0.5]), 110, 24, 10));
    });
    if (ranked.length === 1) {
      add(this.text(W / 2, rowH + 40, "Add friends to see how you stack up!", { fontSize: "14px", fontStyle: "bold", color: COLORS.ink }));
    }
  }

  pickBoardGame(boards) {
    const box = this.add.container(0, 0).setDepth(70);
    box.add(this.add.rectangle(W / 2, H / 2, W, H, 0x0d0b08, 0.82).setInteractive().on("pointerup", (p) => { if (p.y < 110 || p.y > 110 + 60 + Math.ceil(boards.length / 2) * 52) box.destroy(); }));
    const rows = Math.ceil(boards.length / 2), top = 110;
    box.add(this.box(20, top, W - 40, 60 + rows * 52 + 10, CREAM, { alpha: 1, lineW: 3, r: 20 }));
    box.add(this.text(W / 2, top + 30, "Which game?", { fontSize: "20px", fontStyle: "bold" }));
    const bw = (W - 40 - 30) / 2;
    boards.forEach((b, i) => {
      const x = 35 + (i % 2) * (bw + 10) + bw / 2, y = top + 80 + Math.floor(i / 2) * 52;
      box.add(this.smallButton(x, y, bw, 42, b.title, () => { box.destroy(); this.board = b.id; this.render(); }, { fill: b.id === this.board ? YELLOW : 0xefe2c4 }));
    });
  }

  // ---------- a grid of pictures to pick from (pictures, gift birds and eggs) ----------

  openGrid({ title, subtitle, options, current = null, pick, empty = "", toggle = null, page = 0 }) {
    this.gridBox?.destroy();
    const box = (this.gridBox = this.add.container(0, 0).setDepth(70));
    box.add(this.add.rectangle(W / 2, H / 2, W, H, 0x0d0b08, 0.85).setInteractive());
    const cols = 4, perPage = 16, BW = W - 40, cell = (BW - 20) / cols;
    const pages = Math.max(1, Math.ceil(options.length / perPage));
    page = Math.min(page, pages - 1);
    const shown = options.slice(page * perPage, page * perPage + perPage);
    const rows = Math.max(1, Math.ceil(shown.length / cols));
    const head = toggle ? 128 : 84;
    const BH = head + rows * (cell + 20) + (pages > 1 ? 50 : 0) + 70;
    const top = Math.max(60, H / 2 - BH / 2);
    box.add(this.box(20, top, BW, BH, CREAM, { alpha: 1, lineW: 3, r: 18 }));
    box.add(fitText(this.text(W / 2, top + 28, title, { fontSize: "20px", fontStyle: "bold" }), BW - 24, 28, 12));
    box.add(fitText(this.text(W / 2, top + 54, subtitle, { fontSize: "13px", color: SOFT }), BW - 24, 20, 9));
    if (toggle) {
      const tw = (BW - 40) / 2;
      [["egg", `🥚 Eggs · ${toggle.eggs}`], ["bird", `🐦 Birds · ${toggle.birds}`]].forEach(([k, label], i) => {
        const on = toggle.kind === k;
        box.add(this.smallButton(40 + i * tw + tw / 2, top + 92, tw - 8, 36, label, () => { if (!on) { box.destroy(); toggle.switch(k); } }, { fill: on ? YELLOW : 0xefe2c4 }));
      });
    }
    if (!options.length) box.add(this.text(W / 2, top + head + 40, empty, { fontSize: "14px", fontStyle: "bold", color: SOFT, align: "center", wordWrap: { width: BW - 40 } }));
    shown.forEach((o, i) => {
      const x = 30 + (i % cols) * cell + cell / 2, y = top + head + Math.floor(i / cols) * (cell + 20) + cell / 2;
      const on = o.id === current;
      const g = this.add.graphics();
      g.fillStyle(on ? YELLOW : 0xefe2c4, 1).fillRoundedRect(x - cell / 2 + 4, y - cell / 2, cell - 8, cell + 14, 12);
      g.lineStyle(on ? 3 : 1.5, 0x000000, on ? 1 : 0.4).strokeRoundedRect(x - cell / 2 + 4, y - cell / 2, cell - 8, cell + 14, 12);
      box.add(g);
      if (o.key) {
        const img = this.add.image(x, y - 6, o.key);
        img.setScale(Math.min((cell - 30) / img.width, (cell - 30) / img.height));
        box.add(img);
      } else box.add(this.text(x, y - 6, o.emoji ?? "🥚", { fontSize: `${Math.round(cell * 0.42)}px` }));
      if (o.badge) box.add(this.text(x + cell / 2 - 10, y - cell / 2 + 10, o.badge, { fontSize: "11px", fontStyle: "bold", color: "#ffffff", backgroundColor: "#3a3226", padding: { x: 4, y: 1 } }, [1, 0]));
      if (o.locked) box.add(this.text(x - cell / 2 + 12, y - cell / 2 + 10, "🔒", { fontSize: "14px" }, [0, 0]));
      box.add(fitText(this.text(x, y + cell / 2 - 4, o.name, { fontSize: "11px", fontStyle: "bold", align: "center", wordWrap: { width: cell - 14 } }), cell - 14, 24, 8));
      if (o.locked) g.setAlpha(0.6);
      box.add(this.add.zone(x, y + 7, cell - 8, cell + 14).setInteractive({ useHandCursor: true }).onTap(() => { tick(); if (!o.locked) box.destroy(); pick(o); }));
    });
    let by = top + BH - 34;
    if (pages > 1) {
      const py = top + head + rows * (cell + 20) + 16;
      box.add(this.text(W / 2, py, `${page + 1} / ${pages}`, { fontSize: "14px", fontStyle: "bold", color: SOFT }));
      const go = (d) => this.openGrid({ title, subtitle, options, current, pick, empty, toggle, page: (page + d + pages) % pages });
      box.add(this.smallButton(W / 2 - 80, py, 56, 36, "‹", () => go(-1), { fill: 0xefe2c4, size: 20 }));
      box.add(this.smallButton(W / 2 + 80, py, 56, 36, "›", () => go(1), { fill: 0xefe2c4, size: 20 }));
    }
    box.add(addButton(this, W / 2, by, "Done", () => box.destroy(), { armDelay: 250 }));
  }
}
