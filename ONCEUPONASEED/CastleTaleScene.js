// CastleCrawl's story: the storybook (the book opens at the start, closes at
// the end) and the talking scenes between fights. The Ancient Witch appears by
// astral projection at the start of every floor to tell Heather what's ahead.
// Every tale is just data (TALES below); tap to go on.

import Phaser from "phaser";
import { GAME_WIDTH as W, GAME_HEIGHT as H } from "../src/game/config.js";
import { FONT, POPUP_ARM_MS, addButton } from "../src/game/ui/Common.js";
import { rustle, tick, warn, zap, chime, boom } from "../src/game/ui/Sfx.js";
import { duckMusic } from "../src/game/ui/Music.js";
import CastleBase, { PARCHMENT, SERIF, STORY_FONT, addChar, charKey, storyWords } from "./CastleBase.js";
import { astral, drawCastle, drawLandscape, drawRoom } from "./CastleScenery.js";
import { abandonPrincess, advance } from "./Castle.js";
import { castleItem, levelInfo, partyFor } from "./PackData.js";
import { ownsPack } from "../BIRDSSEED/Owned.js";
import { TIMELINES } from "../TIMELINES/PackData.js";

// ---------- the script ----------

const NAMES = {
  witch: "Ye Ancient Witch", evil: "Ye EVIL Witch", heather: "Heather", blacksmith: "Ye Olde Blacksmith", baker: "Ye Olde Baker",
  knight: "Ye Olde Haunted Knight", canariana: "Princess Canariana",
};

export const TALES = {
  intro: {
    book: "open",
    pages: [
      { art: "castle", text: "Once upon a seed, in the Kingdom of Featherhold, there stood a castle so tall that its tower tickled the clouds." },
      { art: "princess", text: "Within its walls dwelt the fair Princess Canariana, whose song was the sweetest in all the land. Truly, she was the toast of the realm." },
      { art: "dragon", text: "But one dark night, the dreaded Dragonspresso came roaring o'er the hills, snatched the princess in her claws, and carried her off!" },
      { art: "tower", text: "She flew the princess to the very top of the tower and locked her behind glass. Then she set foul monsters upon every floor, so that none could climb to save her." },
      { art: "heather", text: "Only one bird in all the kingdom was brave enough to venture through the castle and save the princess: Heather, the bravest knight in the realm." },
      { art: "cell", text: "There was but one small problem…" },
    ],
  },
  cell: {
    stage: 1, heather: "doin-time", friends: [], cage: true,
    lines: [
      { who: null, text: "Deep in the dungeon, behind rusted bars, sat Heather. Locked up for… well, nobody quite remembers. Something about a stolen seed bun." },
      { who: "heather", text: "Hark! Is anyone there? I've been cooped up in here for a fortnight!" },
      { who: "witch", text: "Fear not, little knight. 'Tis I, the Ancient Witch… or rather, my astral projection. My true self is far, far away.", do: "witch" },
      { who: "witch", text: "Dragonspresso hath taken Princess Canariana to the top of the tower. Thou art her only hope." },
      { who: "heather", text: "Me? I am a prisoner! I have no armor, no sword… I have not even had breakfast." },
      { who: "witch", text: "Then 'tis a good thing I have the key.", do: "openCage" },
      { who: "witch", text: "Go forth, brave Heather. Fly true, and may thy blade never dull." },
    ],
  },
  "witch-1": {
    stage: 1, witch: true,
    lines: [
      { who: "witch", text: "Thou art free, but the dungeon is not. Moss Monsters and Cement Monsters have crawled out of the very walls and floor." },
      { who: "witch", text: "They loathe visitors, and they shall not let thee pass quietly." },
      { who: "witch", text: "At the far end of this overgrown cellar lieth the armory… and I sense someone trapped within." },
      { who: null, text: "Drag anywhere to move. Heather's blade striketh on its own when a foe draweth near. Defeat every wave, then the hall's boss." },
    ],
  },
  blacksmith: {
    stage: 1, extra: "blacksmith",
    lines: [
      { who: "blacksmith", text: "By mine anvil! The lock hath sprung, and I am free! I knew a knight would come." },
      { who: "blacksmith", text: "Thou hast mended that blade finer than I ever could. Here, take this armor. 'Tis forged for a knight… or a very brave cockatiel.", do: "armor" },
      { who: "heather", text: "It fits like a glove! Well… like a wing." },
      { who: "blacksmith", text: "I shall come with thee! My hammer is ready, and I am feeling quite… steeled for battle.", do: "join:blacksmith" },
    ],
  },
  // ---- after each hall: the walk to the room (the witch says who's inside), then the prisoner, behind bars ----
  "to-1": {
    stage: 1, walking: true,
    lines: [
      { who: null, text: "Heather and her friends hurry down the hall, toward the door at the far end…", do: "walk" },
      { who: "witch", text: "Well fought! The armory lieth just ahead. Within, the castle's blacksmith is locked away with nought but a ruined sword for company.", do: "witch" },
      { who: "witch", text: "Free him, and thou shalt have a smith on thy side." },
    ],
  },
  "in-1": {
    stage: 1, extra: "blacksmith", caged: true,
    lines: [
      { who: "blacksmith", text: "A visitor! Praise be! Dragonspresso locked me in mine own armory, so that no blade could ever be forged against her." },
      { who: "blacksmith", text: "The door answereth only to a true blade, and this one is bent all over. Hammer out every glowing kink before the iron cooleth, and the lock shall spring." },
      { who: "heather", text: "Hand me that hammer. I shall strike while the iron is hot!" },
    ],
  },
  "to-2": {
    stage: 2, walking: true,
    lines: [
      { who: null, text: "Heather and her friends weave between the ovens to the back of the kitchen…", do: "walk" },
      { who: "witch", text: "Behind the great ovens lieth the secret pantry. The castle baker is trapped within, buried in a dreadful mess.", do: "witch" },
    ],
  },
  "in-2": {
    stage: 2, extra: "baker", caged: true,
    lines: [
      { who: "baker", text: "Oh, help! When McCarthy gobbled her way through the kitchen, she flung every jar and sack in here, and now the shelves have jammed the door shut." },
      { who: "baker", text: "Put everything back where it belongeth and the shelves shall slide free. Watch closely: where each thing goeth is shown but a moment!" },
      { who: "heather", text: "Fear not, good baker. I shall have this sorted in no time… well, five times." },
    ],
  },
  "to-3": {
    stage: 3, walking: true,
    lines: [
      { who: null, text: "Heather and her friends tiptoe through the bedchamber, past the rattling armor…", do: "walk" },
      { who: "witch", text: "Through yon door is the sunroom, the princess's greenhouse. A ghostly knight is bound there by an oath he cannot break.", do: "witch" },
    ],
  },
  "in-3": {
    stage: 3, extra: "haunted-knight", caged: true,
    lines: [
      { who: "knight", text: "Who goeth there? …A living knight. I swore to guard the princess's garden, and I cannot leave while a single plant withereth." },
      { who: "knight", text: "Give each plant what it asketh: water, sun or fertilizer, and quickly. Save enough of them and mine oath is kept, and I am free." },
      { who: "heather", text: "Then leaf it to me!" },
    ],
  },
  "to-4": {
    stage: 4, walking: true,
    lines: [
      { who: null, text: "Heather and her friends climb the cursed stair to its very end…", do: "walk" },
      { who: "witch", text: "Here the stair endeth, and the climb beginneth: stones that float up the inside of the tower. Leap from one to the next, and mind the cursed thorns.", do: "witch" },
      { who: "witch", text: "Somewhere above, I sense someone… but first, climb." },
    ],
  },
  "in-4": {
    stage: 4, extra: "princess-canariana", caged: true,
    lines: [
      { who: "canariana", text: "A knight! At last! I am Princess Canariana. Dragonspresso sealed me behind this enchanted glass." },
      { who: "canariana", text: "Only a song can shatter it: the secret song of the royal birds. Follow the lights and hold each note as it reacheth its button, ten notes in all." },
      { who: "heather", text: "I am no singer… but for thee, Princess, I shall give it my best tweet." },
    ],
  },
  "to-5": {
    stage: 5, walking: true,
    lines: [
      { who: null, text: "Heather and her friends climb the last steps to the top of the tower…", do: "walk" },
      { who: "witch", text: "Every monster is fallen. Beyond this last door, atop the tower, Dragonspresso herself awaiteth.", do: "witch" },
      { who: "witch", text: "Dodge her fire, reach her, and strike true." },
    ],
  },
  "witch-2": {
    stage: 2, witch: true,
    lines: [
      { who: "witch", text: "Above thee lieth the castle kitchen. Beware: Theresa the cook was caught trying to eat every crumb in the castle." },
      { who: "witch", text: "She gorged so greedily that she turned into a monster. Now they call her McCarthy, and the very food she stole hath risen up against thee." },
      { who: "witch", text: "Past the ovens is a secret pantry. Someone is trapped in there, too." },
    ],
  },
  baker: {
    stage: 2, extra: "baker",
    lines: [
      { who: "baker", text: "Oh, bless thy feathers! The pantry was such a mess that I could not find mine own way out!" },
      { who: "baker", text: "I am the castle baker. Let me join thee! I can throw bread at our foes." },
      { who: "heather", text: "Doth bread… hurt?" },
      { who: "baker", text: "Not much, truth be told. But 'tis the thought that crumbs.", do: "join:baker" },
    ],
  },
  "witch-3": {
    stage: 3, witch: true,
    lines: [
      { who: "witch", text: "Now the Royal Bedroom. 'Tis haunted by the wretched souls of the knights Dragonspresso hath eaten." },
      { who: "witch", text: "The Doom Knight and the Agatha Knight lead them. Their armor rattleth with sorrow, and they strike at any who pass." },
      { who: "witch", text: "Beyond the bedchamber is the sunroom, the princess's greenhouse. A restless spirit tendeth her plants still." },
    ],
  },
  knight: {
    stage: 3, extra: "haunted-knight",
    lines: [
      { who: "knight", text: "Thou hast saved her garden… The princess's plants were all I had left to guard." },
      { who: "knight", text: "Long ago I was the princess's knight, until Dragonspresso swallowed me whole. Now I am but a ghost in armor." },
      { who: "knight", text: "Let me repay thee. Each of you shall wear the armor of the royal guard!", do: "knights" },
      { who: "heather", text: "Now we look the part! A true knight's flock!", do: "join:haunted-knight" },
    ],
  },
  "witch-4": {
    stage: 4, witch: true,
    lines: [
      { who: "witch", text: "Now the tower itself. Dragonspresso's servants guard every step: Stone Pterodactyls and Gargoyles, carved from cursed stone." },
      { who: "witch", text: "Smash thy way up the stair. At the top lieth the climb to Dragonspresso's nest." },
    ],
  },
  choice: {
    stage: 4, witch: false,
    lines: [
      { who: null, text: "Halfway up the tower, a terrible SCREECH echoeth through the stones!", do: "screech" },
      { who: "witch", text: "Hark! Didst thou hear that? 'Tis the princess! She is locked in a cell, just off the stair!", do: "witch" },
      { who: "witch", text: "Thou must choose, knight. Abandon thy climb and save the princess… or abandon the princess and climb on.", choice: true },
    ],
  },
  canariana: {
    stage: 4, extra: "princess-canariana",
    lines: [
      { who: "canariana", text: "The glass hath shattered! My heroes! That dreadful Dragonspresso kept me here only so she could hear me sing all day." },
      { who: "canariana", text: "I shall fight beside thee! My song notes may not hurt much… but they are music to mine ears.", do: "join:princess-canariana" },
      { who: null, text: "Back to the stair! The top of the tower awaiteth." },
    ],
  },
  "witch-5": {
    stage: 5, witch: true,
    lines: [
      { who: "witch", text: "This is it, brave knights: the Dragon's Nest. Slay Dragonspresso, and the kingdom is saved." },
      { who: "witch", text: "Beware: she shall call upon every monster in the castle at once. Fight together!" },
      { who: "witch", text: "Go now, and may fortune guide thy blade." },
    ],
  },
  betrayal: {
    stage: 5, witch: false,
    lines: [
      { who: null, text: "Dragonspresso fell with a mighty crash. The friends cheered. The kingdom was saved!", do: "cheer" },
      { who: "evil", text: "Ha! Hahaha! Ye fools!", do: "evil" },
      { who: "evil", text: "Didst thou truly think I freed thee out of kindness? I needed a knight to slay Dragonspresso, for she alone stood in my way." },
      { who: "evil", text: "Now the princess is mine, and the kingdom with her!" },
      { who: "heather", text: "Thou art no friend of ours, witch! And thou art about to be… plucked." },
      { who: "evil", text: "We shall see. Into the cages with the lot of you!", do: "cages" },
    ],
  },
  ending: {
    book: "close", tease: "…or was she?", // (after "The End": a black screen, 3 s of silence, then the tease)
    pages: [
      { art: "witch-gone", text: "The witch let out one final shriek, and vanished in a puff of black feathers." },
      { art: "leaving", text: "Then the friends walked out of the castle together, into the morning sun: the blacksmith, the baker, the haunted knight, Princess Canariana… and Heather, the bravest knight of all." },
      { art: "kingdom", text: "And so it was, the witch was dead, and the heroes lived happily ever after." },
    ],
  },
  abandoned: {
    book: "close", secretEnding: true,
    lines: [
      { who: "witch", text: "THOU WOULDST ABANDON HER?! After all I have done for thee?!", do: "witch" },
      { who: "witch", text: "Then thy quest endeth here, coward!", do: "smite" },
    ],
    pages: [
      { art: "abandon", text: "And so it was, the knight who turned away was locked in the pillory for all the kingdom to see." },
      { art: "tower", text: "The princess was never saved, and the tale ended here. Perhaps another knight shall be braver…" },
    ],
  },
};

// ---------- the scene ----------

const BOOK = { x: 22, y: 128, w: W - 44, h: 620 };
const ART = { x: BOOK.x + 26, y: BOOK.y + 30, w: BOOK.w - 52, h: 300 };

export default class CastleTaleScene extends CastleBase {
  constructor() { super("CastleTaleScene"); }

  init(data) {
    super.init(data);
    this.taleId = data?.tale ?? "intro";
    this.tale = TALES[this.taleId];
  }

  create() {
    const t = this.tale;
    this.frame(t.book ? "Once Upon a Seed..." : this.stageTitle(), { bg: t.book ? 0x1a1018 : 0x120e16 });
    this.input.keyboard?.on("keydown-SPACE", () => this.tapNext?.());
    // one tap handler for the whole tale: tap to go on (the book's own button does its own taps)
    this.input.on("pointerup", (p) => {
      if (p.y < 120 || this.dialog || this.choosing || this.coverUp || this.turning) return;
      if (this.inBook && p.y > 770) return;
      this.tapNext?.();
    });
    if (t.lines && t.book && !this.startData?.bookOnly) { this.setupStage(); this.playLines(t.lines, () => this.scene.restart({ ...this.startData, bookOnly: true })); } // (then the book, on a clean page)
    else if (t.book) this.openBook();
    else { this.setupStage(); this.playLines(t.lines, () => this.finish()); }
  }

  stageTitle() {
    const L = levelInfo(this.tale.stage ?? this.level);
    return `Level ${L.n}: ${L.name}`;
  }

  finish(opts = {}) {
    if (this.ended) return;
    this.ended = true;
    if (this.taleId === "abandoned") return this.scene.start("CastleScene", { secretEnding: true });
    advance(this, this.run, opts);
  }

  // ---------- the talking stage ----------

  setupStage() {
    const t = this.tale;
    this.stageParts = [];
    const add = (o) => { this.stageParts.push(o); return o; };
    add(drawRoom(this, t.stage ?? this.level, 110, 640));
    const party = partyFor(t.stage ?? this.level);
    this.heatherSlug = t.heather ?? party.heather;
    this.friendSlugs = [...(t.friends ?? party.friends)];
    // Heather front and centre, her friends behind her
    this.heather = add(addChar(this, this.heatherSlug, W / 2 - 70, 520, 150).setDepth(20));
    this.tweens.add({ targets: this.heather, y: 512, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.friends = [];
    this.friendSlugs.forEach((slug) => this.addFriend(slug, false));
    if (t.cage) {
      this.cage = add(this.add.container(this.heather.x, this.heather.y).setDepth(21));
      const g = this.add.graphics();
      g.lineStyle(6, 0x3a3a40, 1);
      for (let x = -70; x <= 70; x += 20) g.lineBetween(x, -90, x, 80);
      g.lineStyle(8, 0x2a2a30, 1).lineBetween(-76, -90, 76, -90).lineBetween(-76, 80, 76, 80);
      this.cage.add(g);
    }
    if (t.extra) this.extra = add(addChar(this, t.extra, W / 2 + 90, 470, 130).setDepth(19));
    if (t.extra && t.caged) { // the prisoner, behind bars (or glass, for the princess)
      const glass = t.extra === "princess-canariana";
      const bars = add(this.add.graphics().setDepth(19.5));
      const x = this.extra.x, y = this.extra.y;
      if (glass) bars.fillStyle(0xbfe8ff, 0.22).fillRoundedRect(x - 72, y - 80, 144, 160, 14).lineStyle(4, 0xdff4ff, 0.8).strokeRoundedRect(x - 72, y - 80, 144, 160, 14);
      else {
        bars.lineStyle(6, 0x3a3a40, 1);
        for (let bx = -60; bx <= 60; bx += 20) bars.lineBetween(x + bx, y - 76, x + bx, y + 70);
        bars.lineStyle(8, 0x2a2a30, 1).lineBetween(x - 66, y - 76, x + 66, y - 76).lineBetween(x - 66, y + 70, x + 66, y + 70);
      }
    }
    if (t.witch) this.showWitch(false);
    // the speech box
    this.box = add(this.add.graphics().setDepth(100));
    this.box.fillStyle(0xf4e4c1, 1).fillRoundedRect(14, 646, W - 28, 176, 16);
    this.box.lineStyle(4, 0x3a2414, 1).strokeRoundedRect(14, 646, W - 28, 176, 16);
    this.box.lineStyle(1.5, 0x8a5a2a, 1).strokeRoundedRect(22, 654, W - 44, 160, 12);
    this.nameTag = add(this.add.text(30, 636, "", { fontFamily: STORY_FONT, fontSize: "20px", color: "#ffe9b0", backgroundColor: "#5a2a14", padding: { x: 10, y: 3 } }).setDepth(101));
    this.lineText = add(this.add.text(34, 672, "", { fontFamily: SERIF, fontSize: "18px", color: "#2a1a0e", lineSpacing: 4, wordWrap: { width: W - 68 } }).setDepth(101));
    this.nextHint = add(this.add.text(W - 34, 806, "tap ›", { fontFamily: FONT, fontSize: "13px", fontStyle: "bold", color: "#8a5a2a" }).setOrigin(1, 1).setDepth(101));
    this.tweens.add({ targets: this.nextHint, alpha: 0.3, duration: 600, yoyo: true, repeat: -1 });
  }

  clearStage() {
    this.stageParts?.forEach((o) => o.destroy());
    this.friends?.forEach((f) => f.destroy());
    this.witch?.destroy();
    this.stageParts = []; this.friends = []; this.witch = null;
  }

  addFriend(slug, pop = true) {
    const k = this.friends.length;
    const x = W / 2 + 40 + (k % 2) * 80 - (k >= 2 ? 40 : 0), y = 440 + Math.floor(k / 2) * 0 - (k % 2) * 20 + (k >= 2 ? 90 : 0);
    const img = addChar(this, slug, x + 40, y, 96).setDepth(15 + k);
    img.slug = slug;
    if (pop) { img.setScale(img.scale * 0.2); this.tweens.add({ targets: img, scale: img.scale * 5, duration: 380, ease: "Back.easeOut" }); }
    this.friends.push(img);
    return img;
  }

  showWitch(evil) {
    this.witch?.destroy();
    this.witch = addChar(this, evil ? "evil-witch" : "ancient-witch", W / 2 + 92, 270, 150).setDepth(30);
    if (!evil) astral(this, this.witch);
    else this.tweens.add({ targets: this.witch, y: 262, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.witch.setAlpha(0);
    this.tweens.add({ targets: this.witch, alpha: evil ? 1 : 0.72, duration: 600 });
    chime();
  }

  playLines(lines, done) {
    let i = -1;
    const next = () => {
      if (this.choosing) return;
      i += 1;
      if (i >= lines.length) { this.tapNext = null; return done(); }
      tick();
      const line = lines[i];
      if (line.do) this.doAction(line.do);
      this.nameTag.setText(line.who ? storyWords(NAMES[line.who] ?? line.who) : "📖").setVisible(true);
      this.nameTag.setBackgroundColor(line.who === "evil" ? "#5a1a6a" : line.who === "witch" ? "#1a4a6a" : line.who ? "#5a2a14" : "#3a3a3a");
      this.lineText.setText(line.text).setAlpha(0);
      this.tweens.add({ targets: this.lineText, alpha: 1, duration: 200 });
      if (line.choice) this.showChoice();
    };
    this.tapNext = next;
    next();
  }

  doAction(what) {
    if (what === "witch") return this.showWitch(false);
    if (what === "evil") { boom(); this.cameras.main.flash(300, 120, 40, 160); return this.showWitch(true); }
    if (what === "openCage" && this.cage) {
      zap();
      this.tweens.add({ targets: this.cage, y: this.cage.y - 300, alpha: 0, duration: 900, ease: "Cubic.easeIn" });
      return;
    }
    if (what === "armor") return this.swapLook(this.heather, "shielded-heather");
    if (what === "knights") {
      this.cameras.main.flash(400, 160, 255, 230);
      this.swapLook(this.heather, "knight-heather");
      const map = { blacksmith: "knighted-blacksmith", baker: "knighted-baker" };
      this.friends.forEach((f) => { if (map[f.slug]) this.swapLook(f, map[f.slug]); });
      return;
    }
    if (what.startsWith("join:")) {
      const slug = what.slice(5);
      if (this.extra) { this.extra.destroy(); this.extra = null; }
      this.addFriend(slug);
      this.banner(`${castleItem(slug)?.name ?? slug} joineth thy party!`, { size: 24, y: 200, ms: 1600, color: "#ffe680" });
      chime();
      return;
    }
    if (what === "walk") { // Heather (and her friends behind her) walk in from the left, down the hall
      [this.heather, ...this.friends].forEach((o, k) => {
        const to = o.x;
        o.x = -80 - k * 70;
        this.tweens.add({ targets: o, x: to, duration: 1700 + k * 120, ease: "Sine.easeOut" });
        this.tweens.add({ targets: o, angle: { from: -5, to: 5 }, duration: 160, yoyo: true, repeat: 9, onComplete: () => o.setAngle(0) });
      });
      return;
    }
    if (what === "screech") { warn(); this.cameras.main.shake(500, 0.012); return; }
    if (what === "cheer") { chime(); [this.heather, ...this.friends].forEach((o, k) => this.tweens.add({ targets: o, y: o.y - 30, duration: 180, yoyo: true, repeat: 2, delay: k * 60 })); return; }
    if (what === "cages") {
      boom();
      this.friends.forEach((f) => {
        const g = this.add.graphics().setDepth(f.depth + 1);
        g.lineStyle(4, 0x5a2a8a, 1);
        for (let x = -36; x <= 36; x += 12) g.lineBetween(f.x + x, f.y - 50, f.x + x, f.y + 46);
        g.setAlpha(0); this.tweens.add({ targets: g, alpha: 1, duration: 300 });
        this.stageParts.push(g);
      });
      return;
    }
    if (what === "smite") {
      boom();
      this.cameras.main.flash(500, 255, 255, 255);
      this.cameras.main.shake(600, 0.02);
      this.tweens.add({ targets: this.heather, angle: 90, alpha: 0.3, duration: 700 });
    }
  }

  swapLook(img, slug) {
    const sparkle = this.add.circle(img.x, img.y, 10, 0xffffff, 0.9).setDepth(img.depth + 1);
    this.tweens.add({ targets: sparkle, scale: 9, alpha: 0, duration: 500, onComplete: () => sparkle.destroy() });
    const size = img.displayWidth;
    img.setTexture(charKey(this, slug));
    img.setScale(Math.min(size / img.width, size / img.height));
    img.slug = slug;
    chime();
  }

  showChoice() {
    this.choosing = true;
    this.nextHint.setVisible(false);
    const box = this.add.container(0, 0).setDepth(9000);
    box.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.55).setInteractive());
    box.add(this.add.text(W / 2, 300, "What wilt thou do?", { fontFamily: STORY_FONT, fontSize: "34px", color: PARCHMENT, stroke: "#000", strokeThickness: 5 }).setOrigin(0.5));
    box.add(addButton(this, W / 2, 400, "👑 Save the princess", () => { box.destroy(); this.choosing = false; this.finish(); }, { primary: true, fontSize: 20, width: 300, padY: 16, armDelay: POPUP_ARM_MS }));
    box.add(addButton(this, W / 2, 486, "🧗 Abandon the princess", () => {
      box.destroy();
      abandonPrincess();
      this.ended = true;
      this.scene.start("CastleTaleScene", { run: this.run, tale: "abandoned", level: 4 });
    }, { fontSize: 18, width: 300, padY: 14, armDelay: POPUP_ARM_MS }));
    box.add(this.add.text(W / 2, 560, "Choose wisely, knight…", { fontFamily: SERIF, fontSize: "15px", fontStyle: "italic", color: PARCHMENT }).setOrigin(0.5));
  }

  // ---------- the storybook ----------

  openBook() {
    const t = this.tale;
    // the open book: a leather binding with a parchment page
    const g = this.add.graphics().setDepth(1);
    g.fillStyle(0x5a2a14, 1).fillRoundedRect(BOOK.x - 10, BOOK.y - 10, BOOK.w + 20, BOOK.h + 20, 18);
    g.lineStyle(4, 0x2a1408, 1).strokeRoundedRect(BOOK.x - 10, BOOK.y - 10, BOOK.w + 20, BOOK.h + 20, 18);
    g.fillStyle(0xf4e4c1, 1).fillRoundedRect(BOOK.x, BOOK.y, BOOK.w, BOOK.h, 10);
    g.lineStyle(2, 0xc8a878, 1).strokeRoundedRect(BOOK.x + 10, BOOK.y + 10, BOOK.w - 20, BOOK.h - 20, 8);
    // page edges
    for (let k = 1; k <= 3; k++) g.lineStyle(1, 0xd8c098, 1).lineBetween(BOOK.x + BOOK.w + k * 2, BOOK.y + 6, BOOK.x + BOOK.w + k * 2, BOOK.y + BOOK.h - 6);
    this.pageText = this.add.text(W / 2, ART.y + ART.h + 30, "", {
      fontFamily: SERIF, fontSize: "19px", color: "#2a1a0e", align: "center", lineSpacing: 5, wordWrap: { width: BOOK.w - 60 },
    }).setOrigin(0.5, 0).setDepth(5);
    this.pageNum = this.add.text(W / 2, BOOK.y + BOOK.h - 22, "", { fontFamily: SERIF, fontSize: "13px", fontStyle: "italic", color: "#8a6a4a" }).setOrigin(0.5).setDepth(5);
    this.artParts = [];
    this.page = -1;
    const turn = () => {
      if (this.turning) return;
      this.page += 1;
      if (this.page >= t.pages.length) return t.book === "close" ? this.closeBook() : this.finish();
      this.showPage(t.pages[this.page], this.page > 0);
    };
    this.turnButton = addButton(this, W / 2, 800, "Turn the page ›", () => turn(), { primary: true, fontSize: 18, width: 220 }).setDepth(20);
    this.tapNext = turn;
    this.inBook = true;
    if (t.book === "open") this.coverOpening(() => turn()); else turn();
  }

  /** The closed cover: tap and it swings open. */
  coverOpening(then) {
    this.coverUp = true;
    const cover = this.add.container(BOOK.x - 10, BOOK.y - 10).setDepth(200);
    const g = this.add.graphics();
    g.fillStyle(0x6a2a18, 1).fillRoundedRect(0, 0, BOOK.w + 20, BOOK.h + 20, 18);
    g.lineStyle(5, 0x2a1008, 1).strokeRoundedRect(0, 0, BOOK.w + 20, BOOK.h + 20, 18);
    g.lineStyle(3, 0xe8b84a, 1).strokeRoundedRect(18, 18, BOOK.w - 16, BOOK.h - 16, 12);
    g.lineStyle(1.5, 0xe8b84a, 0.7).strokeRoundedRect(28, 28, BOOK.w - 36, BOOK.h - 36, 8);
    cover.add(g);
    const mid = (BOOK.w + 20) / 2;
    cover.add(this.add.text(mid, 170, "Once Upon\na Seed...", { fontFamily: STORY_FONT, fontSize: "50px", color: "#f2d16b", align: "center", stroke: "#2a1008", strokeThickness: 4 }).setOrigin(0.5));
    cover.add(this.add.text(mid, 300, "🏰", { fontSize: "90px" }).setOrigin(0.5));
    cover.add(this.add.text(mid, 410, "CastleCrawl", { fontFamily: STORY_FONT, fontSize: "30px", color: "#f2d16b" }).setOrigin(0.5));
    const hint = this.add.text(mid, BOOK.h - 40, "Tap to open the book", { fontFamily: SERIF, fontSize: "17px", fontStyle: "italic", color: "#f4e4c1" }).setOrigin(0.5);
    cover.add(hint);
    this.tweens.add({ targets: hint, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
    this.turnButton.setVisible(false);
    const zone = this.add.zone(W / 2, H / 2, W, H).setInteractive().setDepth(201);
    zone.once("pointerup", () => {
      zone.destroy();
      rustle();
      // the cover swings open on its left edge (it squashes to nothing, then the pages show)
      this.tweens.add({
        targets: cover, scaleX: 0, duration: 700, ease: "Cubic.easeIn",
        onComplete: () => { cover.destroy(); this.coverUp = false; this.turnButton.setVisible(true); then(); },
      });
    });
  }

  /** The last page: the book closes, then "The End". */
  closeBook() {
    if (this.turning) return;
    this.turning = true;
    this.turnButton.setVisible(false);
    const cover = this.add.container(BOOK.x - 10, BOOK.y - 10).setDepth(200).setScale(0, 1);
    const g = this.add.graphics();
    g.fillStyle(0x6a2a18, 1).fillRoundedRect(0, 0, BOOK.w + 20, BOOK.h + 20, 18);
    g.lineStyle(5, 0x2a1008, 1).strokeRoundedRect(0, 0, BOOK.w + 20, BOOK.h + 20, 18);
    g.lineStyle(3, 0xe8b84a, 1).strokeRoundedRect(18, 18, BOOK.w - 16, BOOK.h - 16, 12);
    cover.add(g);
    const mid = (BOOK.w + 20) / 2;
    const end = this.tale.secretEnding ? "The End…?" : "The End";
    cover.add(this.add.text(mid, (BOOK.h + 20) / 2 - 20, end, { fontFamily: STORY_FONT, fontSize: "60px", color: "#f2d16b", stroke: "#2a1008", strokeThickness: 4 }).setOrigin(0.5));
    rustle();
    this.time.delayedCall(250, () => rustle());
    this.tweens.add({
      targets: cover, scaleX: 1, duration: 800, ease: "Cubic.easeOut",
      onComplete: () => {
        chime();
        if (this.tale.tease) return this.time.delayedCall(1600, () => this.tease());
        this.time.delayedCall(600, () => {
          addButton(this, W / 2, 800, this.tale.secretEnding ? "Close the book" : "🏰 The End", () => this.finish(), { primary: true, fontSize: 18, width: 220, armDelay: 400 }).setDepth(300);
        });
      },
    });
  }

  /** After "The End": cut to black, three seconds of silence, then the tease. */
  tease() {
    duckMusic(true);
    this.events.once("shutdown", () => duckMusic(false));
    const black = this.add.rectangle(W / 2, H / 2, W, H, 0x000000).setDepth(1000).setAlpha(0).setInteractive();
    this.tweens.add({ targets: black, alpha: 1, duration: 250 });
    this.time.delayedCall(250 + 3000, () => {
      const t = this.add.text(W / 2, H / 2 - 20, this.tale.tease, { fontFamily: STORY_FONT, fontSize: "34px", color: PARCHMENT }).setOrigin(0.5).setDepth(1001).setAlpha(0);
      this.tweens.add({ targets: t, alpha: 1, duration: 1400 });
      this.time.delayedCall(2600, () => {
        // (with A Tear Through Timelines, the story carries straight on from this black screen)
        if (ownsPack(TIMELINES)) addButton(this, W / 2, 730, "🌀 Continue the story…", () => { duckMusic(false); this.scene.start("RiftTaleScene", { tale: "recap", run: null, fromCastle: true }); }, { primary: true, fontSize: 18, width: 260, armDelay: 400 }).setDepth(1002);
        addButton(this, W / 2, 800, "🏰 The End", () => { duckMusic(false); this.finish(); }, { primary: !ownsPack(TIMELINES), fontSize: 18, width: 220, armDelay: 400 }).setDepth(1002);
        // stay on the black screen for 15 seconds, and there's one more thing…
        this.time.delayedCall(15000, () => this.endCredit(t));
      });
    });
  }

  /** The after-credits scene: only for those who wait. */
  endCredit(tease) {
    if (!this.scene.isActive()) return;
    this.tweens.add({ targets: tease, alpha: 0, duration: 1200 });
    this.cameras.main.shake(500, 0.004);
    const t = this.add.text(W / 2, H / 2 - 20, "THE WITCH\nWILL RETURN.", { fontFamily: STORY_FONT, fontSize: "40px", color: "#c84aff", align: "center", stroke: "#000000", strokeThickness: 6, lineSpacing: 10 })
      .setOrigin(0.5).setDepth(1001).setAlpha(0).setScale(0.9);
    this.tweens.add({ targets: t, alpha: 1, scale: 1, delay: 1300, duration: 2200, ease: "Sine.easeOut" });
    this.tweens.add({ targets: t, alpha: 0.75, delay: 3600, duration: 1400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  showPage(page, turned) {
    const draw = () => {
      this.artParts.forEach((o) => o.destroy());
      this.artParts = [];
      this.drawArt(page.art);
      this.pageText.setText(page.text);
      this.pageNum.setText(`~ ${this.page + 1} ~`);
    };
    if (!turned) return draw();
    // a page turn: a sheet sweeps across from the right
    this.turning = true;
    rustle();
    const sheet = this.add.rectangle(BOOK.x + BOOK.w, BOOK.y, BOOK.w, BOOK.h, 0xf8ecd0).setOrigin(1, 0).setDepth(150).setStrokeStyle(2, 0xc8a878);
    sheet.setScale(0.02, 1);
    this.tweens.add({
      targets: sheet, scaleX: 1, duration: 260, ease: "Sine.easeIn",
      onComplete: () => {
        draw();
        sheet.setOrigin(0, 0).setX(BOOK.x);
        this.tweens.add({ targets: sheet, scaleX: 0.02, duration: 260, ease: "Sine.easeOut", onComplete: () => { sheet.destroy(); this.turning = false; } });
      },
    });
  }

  /** One page's picture, inside the frame at the top of the page. */
  drawArt(art) {
    const add = (o) => { this.artParts.push(o); return o.setDepth?.(4) ?? o; };
    const { x, y, w, h } = ART;
    const maskShape = this.make.graphics({ add: false });
    maskShape.fillStyle(0xffffff, 1).fillRect(x, y, w, h);
    const mask = maskShape.createGeometryMask();
    const masked = (o) => { o.setMask(mask); return add(o); };
    const night = ["princess", "dragon", "tower", "cell", "witch-gone", "abandon"].includes(art);
    masked(drawLandscape(this, x, y, w, h, { night }));
    const cx = x + w / 2, base = y + h - 20;
    const char = (slug, px, py, size) => masked(addChar(this, slug, px, py, size));
    if (art === "castle" || art === "kingdom") {
      masked(drawCastle(this, cx, base, 0.8));
      if (art === "kingdom") for (let k = 0; k < 6; k++) {
        const f = masked(this.add.text(x + 30 + k * 50, y + 30 + (k % 2) * 30, "✨", { fontSize: "24px" }));
        this.tweens.add({ targets: f, scale: 1.4, alpha: 0.4, duration: 500 + k * 80, yoyo: true, repeat: -1 });
      }
    } else if (art === "princess") {
      masked(drawCastle(this, cx - 60, base, 0.8, { night: true }));
      char("princess-canariana", cx + 70, y + 130, 120);
      for (let k = 0; k < 4; k++) {
        const n = masked(this.add.text(cx + 40 + k * 22, y + 70, "♪", { fontFamily: FONT, fontSize: "26px", color: "#ffe680" }));
        this.tweens.add({ targets: n, y: y + 30, alpha: 0, duration: 1600, delay: k * 380, repeat: -1 });
      }
    } else if (art === "dragon") {
      masked(drawCastle(this, cx, base, 0.7, { night: true }));
      const d = char("dragonspresso", x - 60, y + 80, 140);
      const p = char("princess-canariana", x - 60, y + 150, 60);
      this.tweens.add({ targets: [d, p], x: x + w + 60, duration: 3200, repeat: -1, ease: "Sine.easeInOut" });
      this.tweens.add({ targets: [d, p], y: "-=40", duration: 800, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    } else if (art === "tower") {
      const g = masked(this.add.graphics());
      g.fillStyle(0x4a4a5c, 1).fillRect(cx - 70, y + 120, 140, h - 120);
      g.fillStyle(0x5a2a4a, 1).fillTriangle(cx - 90, y + 122, cx + 90, y + 122, cx, y + 20);
      g.fillStyle(0x9be8ff, 0.4).fillRect(cx - 28, y + 160, 56, 70);
      g.lineStyle(3, 0xdffaff, 0.9).strokeRect(cx - 28, y + 160, 56, 70);
      char("princess-canariana", cx, y + 196, 56);
      const d = char("dragonspresso", cx + 110, y + 160, 110);
      this.tweens.add({ targets: d, y: d.y - 12, duration: 1000, yoyo: true, repeat: -1 });
    } else if (art === "heather") {
      const hh = char("knight-heather", cx, y + 160, 200);
      this.tweens.add({ targets: hh, y: hh.y - 8, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      masked(this.add.text(cx + 80, y + 120, "⚔️", { fontSize: "56px" }).setOrigin(0.5));
    } else if (art === "cell") {
      const g = masked(this.add.graphics());
      g.fillStyle(0x1a1a20, 0.85).fillRect(x, y, w, h);
      char("doin-time", cx, y + 170, 170);
      g.lineStyle(8, 0x3a3a40, 1);
      for (let k = -100; k <= 100; k += 25) g.lineBetween(cx + k, y + 50, cx + k, y + h);
    } else if (art === "witch-gone") {
      const wch = char("evil-witch", cx, y + 150, 180);
      this.tweens.add({ targets: wch, alpha: 0, scale: wch.scale * 1.3, angle: 20, duration: 1800, delay: 500 });
      for (let k = 0; k < 18; k++) {
        const f = masked(this.add.text(cx, y + 150, "🪶", { fontSize: "22px" }).setOrigin(0.5).setTint(0x222222).setAlpha(0));
        this.tweens.add({ targets: f, x: cx + Phaser.Math.Between(-140, 140), y: y + Phaser.Math.Between(20, h - 20), alpha: 1, angle: Phaser.Math.Between(-180, 180), duration: 1600, delay: 700 + k * 40 });
      }
    } else if (art === "leaving") {
      masked(drawCastle(this, cx + 90, base, 0.55));
      ["knight-heather", "knighted-blacksmith", "knighted-baker", "haunted-knight", "princess-canariana"].forEach((slug, k) => {
        const c = char(slug, cx + 30 - k * 46, base - 26, 54);
        this.tweens.add({ targets: c, x: c.x - 110, duration: 4200, repeat: -1 });
        this.tweens.add({ targets: c, y: c.y - 6, duration: 260, yoyo: true, repeat: -1, delay: k * 90 });
      });
    } else if (art === "abandon") {
      const g = masked(this.add.graphics());
      g.fillStyle(0x6a4a2a, 1).fillRect(cx - 8, y + 150, 16, h - 150);
      g.fillStyle(0x8a5a2a, 1).fillRect(cx - 110, y + 120, 220, 40);
      char("pilloried-heather", cx, y + 140, 130);
      for (let k = 0; k < 5; k++) {
        const tom = masked(this.add.text(x - 20, y + 60 + k * 30, "🍅", { fontSize: "22px" }));
        this.tweens.add({ targets: tom, x: cx - 20, y: y + 130, duration: 700, delay: 600 + k * 500, repeat: -1, repeatDelay: 1800 });
      }
    }
    const frameG = add(this.add.graphics());
    frameG.lineStyle(4, 0x5a2a14, 1).strokeRect(x, y, w, h);
    this.artParts.push({ destroy: () => maskShape.destroy() });
  }
}
