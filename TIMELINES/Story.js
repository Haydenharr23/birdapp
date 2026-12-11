// A Tear Through Timelines: the whole story, as data (TIMELINES/RiftTaleScene.js plays it).
//
// A tale: { place, title?, lines: [{ who, text, do? }] }
//   place: where it's set (RiftTaleScene draws it): "void", "cage", "hall", a world's slug ("egypt"…), "finale"
//   who:   "heather", "witch", "entity", "bouncer", "narrator" (spoken narration), or null (what happens, in italics)
//   do:    something that happens on screen as the line shows:
//          "black" (cut to black) · "orwas" (the Castle pack's "…or was she?") · "dragged" (the witch is pulled into the castle) ·
//          "fade" (fade out and in to the next place: `to`) · "rift" (a rift tears open) · "pull" (Heather is pulled through) ·
//          "witch" (the witch steps in) · "illusion" (her visions of the end) · "pedestal" (a rift opens over the first pedestal) ·
//          "arrive" (Heather steps out of a rift) · "artifact" (Heather holds up the artifact) · "home" (a rift pulls her home) ·
//          "shake" · "flash" (white flash) · "shatter" (the window explodes) · "entity" (the Entity looms) ·
//          "absorb" (the witch takes in the artifacts' light) · "barrier" · "cloak" (only her cloak and a feather remain) ·
//          "featherhold" (a rift home to Featherhold)
//
// Mini-game instructions (touch only) live with each game in PackData.js `how`; the witch reads them out before each game.

export const TALES = {
  // ~ Story so far: Once Upon a Seed… (optional, offered before the prologue) ~
  // pic: a picture from ONCEUPONASEED/art/skins (RiftTaleScene shows it in the middle).
  recap: {
    place: "storybook", title: "The Story So Far…",
    lines: [
      { who: "narrator", pic: "Princess Canariana", text: "Once upon a seed, in the Kingdom of Featherhold, there lived Princess Canariana, whose song was the sweetest in all the land." },
      { who: "narrator", pic: "Dragonspresso", text: "One dark night, the dreaded Dragonspresso snatched her away to the top of the castle tower, and filled every floor with monsters." },
      { who: "narrator", pic: "Doin Time", text: "Only one bird was brave enough to save her: Heather. There was just one problem… she was locked in the dungeon over a stolen seed bun." },
      { who: "narrator", pic: "Ye Ancient Witch", text: "Then the astral projection of the Ancient Witch appeared, unlocked Heather's cell, and sent her off to rescue the princess." },
      { who: "narrator", pic: "moss monster", text: "Heather fought through the Moss Monsters and Cement Monsters in the cellar…" },
      { who: "narrator", pic: "Ye Old Blacksmith", text: "…freed the Blacksmith, who forged her a suit of armor…" },
      { who: "narrator", pic: "Mcarthy", text: "…battled McCarthy, the greedy cook turned monster, and rescued the Baker from the jammed pantry…" },
      { who: "narrator", pic: "Ye Old Haunted Knight", text: "…saved the princess's garden and freed the Haunted Knight, who dressed the whole flock in royal armor…" },
      { who: "narrator", pic: "Gargoyle", text: "…and smashed her way up the tower, past Stone Pterodactyls and Gargoyles." },
      { who: "narrator", pic: "Princess Canariana", text: "Halfway up, she heard the princess cry out, and saved her, shattering the enchanted glass with the secret song of the royal birds." },
      { who: "narrator", pic: "Dragonspresso", text: "Together, the friends climbed to the Dragon's Nest and defeated Dragonspresso at last." },
      { who: "narrator", pic: "Ye EVIL Witch", text: "But it was all a trick! The witch had only freed Heather to get rid of Dragonspresso, the one thing standing in her way. She threw the friends into cages and claimed the kingdom for herself." },
      { who: "narrator", pic: "Knight Heather", text: "Heather broke free and fought the witch, who let out one final shriek and vanished in a puff of black feathers." },
      { who: "narrator", pic: "Shielded Heather", text: "Then the friends walked out of the castle together, into the morning sun: the Blacksmith, the Baker, the Haunted Knight, Princess Canariana… and Heather, the bravest knight of all." },
      { who: "narrator", text: "And so it was, the witch was dead and gone, and the heroes lived happily ever after." },
    ],
  },

  // ~ Prologue: The End of All Things ~ (straight after the Castle pack's "…or was she?")
  prologue: {
    place: "void", title: "Prologue: The End of All Things",
    lines: [
      { who: null, text: "…or was she?", do: "orwas" },
      { who: null, text: "In a swirling void of fractured stars, the Ancient Witch, stripped of her dark, corrupted aura and looking plain and weary, is dragged by unseen cosmic forces into a towering, shadowy castle at the very edge of existence.", do: "dragged" },
      { who: "narrator", text: "Cast beyond the bounds of Featherhold, the Ancient Witch was bound to the Castle at the End of All Things, sentenced to watch over every timeline for eternity to repay her debt to society." },
      { who: null, text: "Back in Featherhold, Heather is sitting alone inside her old wooden birdcage, preening her feathers.", do: "fade", to: "cage" },
      { who: "heather", text: "Well, the kingdom is saved, the seed buns are safe… and somehow I'm still back in the cage. Unbelievable." },
      { who: null, text: "A violent, jagged rift tears open in mid-air inside the cage, crackling with purple and gold energy.", do: "rift" },
      { who: "heather", text: "Squawk! What is that?!" },
      { who: null, text: "The rift pulls Heather violently through the tear in space, dropping her onto the cold stone floor of a vast, dark castle hall.", do: "pull", to: "hall" },
      { who: "heather", text: "Oof! My feathers! Where am I?" },
      { who: null, text: "The Ancient Witch steps out of the shadows, looking toward a massive stained-glass window overlooking swirling galaxies.", do: "witch" },
      { who: "heather", text: "You! Stay back! I took you down once, and I'll gladly do it again!" },
      { who: "witch", text: "Relax, Heather. I'm not here to fight you. I don't even have my dark powers anymore." },
      { who: "heather", text: "Yeah, right! You literally tried to lock us in cages and take over the kingdom!" },
      { who: "witch", text: "And for that, I got sent here, to the end of the multiverse. Time moves differently at the end of all things. Since my attack on you and your friends, I've spent an eternity watching over the timelines." },
      { who: "witch", text: "I've seen everything. I've watched how it all ends millions of times, in millions of different ways." },
      { who: "heather", text: "Sounds exhausting. What does that have to do with me?" },
      { who: "witch", text: "Because now, I can't see past a certain point. Everything just… cuts off. All I know is that someone is coming." },
      { who: "witch", text: "I've located ten powerful artifacts scattered across the multiverse that can help us stop whoever it is." },
      { who: "heather", text: "Then go get them yourself! You're the witch!" },
      { who: "witch", text: "I can't leave this castle. My sentence keeps me trapped inside these walls. I need you to go through the rifts and bring them back." },
      { who: "heather", text: "Why should I trust you? For all I know, this is just another setup!" },
      { who: "witch", text: "Fine. Look for yourself." },
      { who: null, text: "The witch waves her hand, casting illusions into the air in front of Heather: worlds crumbling into static, skies burning black, and entire realities wiping out into nothing.", do: "illusion" },
      { who: "heather", text: "Okay… that's definitely not a fake." },
      { who: "heather", text: "Hold on. If things are that bad, why not send BIRDSSEED? Or the Fantastic Flock? They're way more equipped for multiverse stuff than I am!" },
      { who: "witch", text: "They're unavailable. All of them are tied up in their own crises across the multiverse. You're the only hope once again, Heather." },
      { who: "heather", text: "Sigh. Why is it always me? Fine, I'll get your artifacts. But if you double-cross me again, nowhere in the multiverse is going to save you." },
      { who: "witch", text: "Deal. Step up to the first pedestal. I'm opening the rift now." },
      { who: null, text: "The witch waves her staff, opening a glowing rift at the first pedestal.", do: "pedestal" },
    ],
  },

  // ---------- LEVEL 1: ANCIENT EGYPT ----------
  "w1-0": { place: "egypt", title: "Ancient Egypt", lines: [
    { who: null, text: "Heather steps out of the sandish-yellow rift onto scorching desert dunes, squinting against the bright sun. A massive golden pyramid rises in the distance. The Ancient Witch's astral projection shimmers beside her.", do: "arrive" },
    { who: "heather", text: "Whew, it's hot! Where did you drop me?" },
    { who: "witch", text: "Ancient Egypt. The first artifact, the Ankh of Life, is hidden deep inside that pyramid." },
    { who: null, text: "A massive wall of swirling sand erupts on the horizon, roaring toward them.", do: "shake" },
    { who: "witch", text: "Watch out! A sandstorm is coming! Run for the pyramid and don't let it catch you!" },
  ] },
  "w1-1": { place: "egypt", lines: [
    { who: null, text: "Heather dives up to the massive stone entrance of the pyramid just as the sandstorm slams against the outer walls." },
    { who: "heather", text: "Made it! Okay, now how do we open this thing?" },
    { who: "witch", text: "The door is sealed with an ancient lock mechanism. Tap the prompts fast before the mechanism resets!" },
  ] },
  "w1-2": { place: "egypt", lines: [
    { who: null, text: "The heavy stone doors grind open, revealing a dimly lit chamber covered in glowing wall carvings and a grid of stone tiles on the floor." },
    { who: "witch", text: "Careful where you step! The floor is booby-trapped. Study the hieroglyph clues on the walls to figure out the safe path across the floor tiles!" },
  ] },
  "w1-3": { place: "egypt", lines: [
    { who: null, text: "Heather steps safely across the tiled hall into a circular chamber filled with giant brass mirrors reflecting a single beam of sunlight." },
    { who: "heather", text: "Dead end? All I see are dusty mirrors." },
    { who: "witch", text: "The inner tomb door only opens when bathed in pure sunlight. Angle the mirrors to bounce the light beam onto the golden scarab seal!" },
  ] },
  "w1-4": { place: "egypt", lines: [
    { who: null, text: "The scarab seal clicks open, leading into the inner catacombs… only for a stone sarcophagus to burst open. A wrapped Mummy lurches out with a groan.", do: "shake" },
    { who: "heather", text: "Great, just what I needed: bandages with an attitude!" },
    { who: "witch", text: "The Ankh of Life is right at the center of the labyrinth! Navigate the maze and grab it before that Mummy catches you!" },
  ] },
  "w1-b": { place: "egypt", lines: [
    { who: null, text: "Heather reaches the center of the labyrinth just ahead of the Mummy, who trips over his own bandages and unravels into a heap." },
    { who: null, text: "But as she reaches for the Ankh, the walls rumble, and a giant stone Sphinx rises out of the sand behind the pedestal, its eyes blazing gold.", do: "shake" },
    { who: "heather", text: "Oh, come ON. It was RIGHT THERE!" },
    { who: "witch", text: "The Great Sphinx guards the Ankh! Dodge its scarab swarms and eye beams, and strike whenever it gets dizzy!" },
  ] },
  "w1-5": { place: "egypt", lines: [
    { who: null, text: "The Great Sphinx crumbles into a harmless pile of sand. Heather snatches the glowing Ankh of Life from the center pedestal.", do: "artifact" },
    { who: null, text: "Immediately, a sandish-yellow rift tears open beside her, pulling her back to the castle.", do: "home" },
  ] },

  // ---------- LEVEL 2: MONSTER WORLD ----------
  "w2-0": { place: "monster", title: "Monster World", lines: [
    { who: null, text: "Heather emerges into a spooky, neon-lit monster metropolis filled with towering, goofy beasts stomping down cobblestone streets. The Ancient Witch's projection appears.", do: "arrive" },
    { who: "heather", text: "Okay, this place looks like a giant Halloween party gone wrong." },
    { who: "witch", text: "Welcome to Monster World. The Fang of the Titan is locked inside the Monster King's coliseum, and you'll have to sneak through the city to get there." },
    { who: "witch", text: "Quiet now! Patrol guards are everywhere. Hide in the shadows whenever they turn around!" },
  ] },
  "w2-1": { place: "monster", lines: [
    { who: null, text: "Heather slips out of the alley into a bustling monster street market, where a three-headed bouncer blocks the bridge to the coliseum." },
    { who: "heather", text: "Uh, excuse me, coming through…" },
    { who: "bouncer", text: "No ticket, no crossing! Hungry!" },
    { who: "witch", text: "Quick, grab a spot at the slime-burger stand and serve him before he gets suspicious!" },
  ] },
  "w2-2": { place: "monster", lines: [
    { who: null, text: "Stuffed and happy, the bouncer steps aside. Heather crosses the bridge to the coliseum's outer sewer grate, which is rusted shut." },
    { who: "witch", text: "The main gates are locked tight. Pry open the sewer grate and navigate the underground pipes into the arena!" },
  ] },
  "w2-3": { place: "monster", lines: [
    { who: null, text: "Heather pops out of a grate right onto the coliseum floor, where a massive, goofy Cyclops wakes up from a nap and spots her.", do: "shake" },
    { who: "heather", text: "Oh, come on! Why can't anything stay asleep?!" },
    { who: "witch", text: "He's throwing boulders! Dodge his attacks until he tires himself out!" },
  ] },
  "w2-4": { place: "monster", lines: [
    { who: null, text: "With the Cyclops snoring on the sand, Heather hops up to the Monster King's royal podium, where the Fang of the Titan sits inside a glass case wired to a bone-xylophone lock." },
    { who: "witch", text: "Repeat the melody played by the bone-chimes to unlock the display case!" },
  ] },
  "w2-b": { place: "monster", lines: [
    { who: null, text: "The glass case slides open, but before Heather can grab the Fang, the whole coliseum quakes. The Monster King himself stomps onto the sand, crown askew and absolutely furious.", do: "shake" },
    { who: "heather", text: "Let me guess. You're the king, and that's your fang." },
    { who: "witch", text: "The Monster King! Dodge his stomps and flying bones, and hit him whenever he's dizzy!" },
  ] },
  "w2-5": { place: "monster", lines: [
    { who: null, text: "The Monster King topples over onto the sand, seeing stars. Heather grabs the Fang of the Titan.", do: "artifact" },
    { who: null, text: "A slime-green rift opens behind her, and pulls her home to the castle.", do: "home" },
  ] },

  // ---------- LEVEL 3: MIRROR DIMENSION ----------
  "w3-0": { place: "mirror", title: "Mirror Dimension", lines: [
    { who: null, text: "Heather steps into a surreal, floating realm of endless mirrors and upside-down staircases. The Ancient Witch's projection flickers beside her.", do: "arrive" },
    { who: "heather", text: "Ugh, looking around here is making me dizzy. Everything's backward!" },
    { who: "witch", text: "The Mirror Dimension, where every path is an optical illusion. The Shard of Truth is kept inside the Grand Kaleidoscope at the peak of this realm." },
    { who: "witch", text: "Start by crossing the fractured bridge. Step only on the solid reflections, not the illusions!" },
  ] },
  "w3-1": { place: "mirror", lines: [
    { who: null, text: "Heather reaches a floating courtyard where dozens of distorted funhouse mirrors surround a locked gate." },
    { who: "heather", text: "Why are there fifty versions of me staring back?" },
    { who: "witch", text: "One of those reflections holds the gate key in its beak! Spot the reflection that doesn't match your movements!" },
  ] },
  "w3-2": { place: "mirror", lines: [
    { who: null, text: "The gate swings open into a rotating prism chamber. Light beams bounce wildly off spinning crystal walls." },
    { who: "witch", text: "The gravity here flips every few seconds! Navigate the rotating room to reach the upper doorway!" },
  ] },
  "w3-3": { place: "mirror", lines: [
    { who: null, text: "Heather climbs through the upper doorway into the Grand Kaleidoscope, where hundreds of glass shards float around the Shard of Truth." },
    { who: "witch", text: "Reassemble the broken mirror frame around the pedestal to stabilize the artifact!" },
  ] },
  "w3-4": { place: "mirror", lines: [
    { who: null, text: "As the final piece clicks in, Heather's own reflection steps out of the mirror, wearing dark armor with glowing red eyes.", do: "shake" },
    { who: "heather", text: "Okay, that is not a good look for me." },
    { who: "witch", text: "Your dark counterpart! Mirror her movements in reverse to shatter her illusions and claim the shard!" },
  ] },
  "w3-b": { place: "mirror", lines: [
    { who: null, text: "Evil Heather shatters… but the pieces don't fall. A thousand mirror shards swirl back together into a towering, jagged giant with Heather's face: Shattered Heather.", do: "shake" },
    { who: "heather", text: "Seriously?! Even my evil twin won't take a hint!" },
    { who: "witch", text: "Every shard is still her! Dodge the flying glass and strike whenever she wobbles!" },
  ] },
  "w3-5": { place: "mirror", lines: [
    { who: null, text: "Shattered Heather bursts into harmless light. Heather picks up the Shard of Truth.", do: "artifact" },
    { who: null, text: "A crimson-silver rift pulls her home.", do: "home" },
  ] },

  // ---------- LEVEL 4: ANCIENT ROME ----------
  "w4-0": { place: "rome", title: "Ancient Rome", lines: [
    { who: null, text: "Heather lands in the sunny streets of Ancient Rome beside marble fountains and bustling piazzas. The Ancient Witch's projection appears beside her.", do: "arrive" },
    { who: "heather", text: "Fancy columns! What's the plan here?" },
    { who: "witch", text: "Ancient Rome! The Laurel of Victory is the grand prize of the Emperor's Games at the Colosseum, but first, you need to earn entry by helping the city!" },
    { who: "witch", text: "The city's aqueduct is leaking and flooding the street! Patch the stone channels before the plaza washes out!" },
  ] },
  "w4-1": { place: "rome", lines: [
    { who: null, text: "With the fountain flowing, a grateful Roman senator hands Heather an invitation to the games, but the city market is blocking the road to the Colosseum." },
    { who: "heather", text: "Excuse me! Official champion coming through!" },
    { who: "witch", text: "Weave through the crowded marketplace without knocking over the merchants' pottery!" },
  ] },
  "w4-2": { place: "rome", lines: [
    { who: null, text: "Heather arrives at the Colosseum gates, where an armor-smith is scrambling to outfit the contestants." },
    { who: "witch", text: "You can't enter the arena unarmed! Assemble your Roman shield and helmet on the workbench before the horn blows!" },
  ] },
  "w4-3": { place: "rome", lines: [
    { who: null, text: "Fully geared up, Heather enters the roaring Hippodrome track and climbs into a tiny, bird-drawn chariot." },
    { who: "heather", text: "Let's see what this thing can do!" },
    { who: "witch", text: "Steer around the marble pillars and beat the rival racers across the finish line!" },
  ] },
  "w4-4": { place: "rome", lines: [
    { who: null, text: "Heather crosses the finish line first! The crowd cheers, and the Emperor holds up the golden Laurel of Victory… before signaling a mechanical marble lion into the arena for the final challenge.", do: "shake" },
    { who: "witch", text: "One last test! Lure the clockwork lion into crashing into the arena pillars!" },
  ] },
  "w4-b": { place: "rome", lines: [
    { who: null, text: "The lion breaks apart, but the Emperor isn't finished. He waves his hand, and the great gates swing open for his armored war elephant.", do: "shake" },
    { who: "heather", text: "Is that an ELEPHANT wearing ARMOR?!" },
    { who: "witch", text: "Dodge its charges and stomps! When it gets dizzy, strike!" },
  ] },
  "w4-5": { place: "rome", lines: [
    { who: null, text: "The war elephant sits down with a dizzy trumpet, and the crowd goes wild. The Emperor awards Heather the golden Laurel of Victory.", do: "artifact" },
    { who: null, text: "An imperial purple rift opens, back to the castle.", do: "home" },
  ] },

  // ---------- LEVEL 5: PREHISTORIC WORLD ----------
  "w5-0": { place: "prehistoric", title: "Prehistoric World", lines: [
    { who: null, text: "Heather steps out into a steaming prehistoric jungle as massive shadows pass overhead and volcanoes rumble in the distance. The Ancient Witch's projection appears.", do: "arrive" },
    { who: "heather", text: "Please tell me those are just really big pigeons." },
    { who: "witch", text: "Dinosaurs, Heather. Dragonspresso's ancient ancestors rule this timeline. The Primal Amber Egg is sitting inside a nest atop the smoking volcano." },
    { who: "witch", text: "First, make your way through the dense fern jungle. Watch out for snapping carnivorous plants!" },
  ] },
  "w5-1": { place: "prehistoric", lines: [
    { who: null, text: "Heather reaches the edge of a wide tar pit blocking the trail to the volcano's base, where a family of baby Stegosauruses are stuck in the mud." },
    { who: "heather", text: "Aw, hang on, little guys!" },
    { who: "witch", text: "Help them across by tossing flat boulders to build stepping stones!" },
  ] },
  "w5-2": { place: "prehistoric", lines: [
    { who: null, text: "Grateful, the mama Stegosaurus gives Heather a lift up the rocky foothills to a roaring river of molten lava." },
    { who: "witch", text: "That's as far as she can take you! Leap across the sinking magma stones before they drop beneath the lava!" },
  ] },
  "w5-3": { place: "prehistoric", lines: [
    { who: null, text: "Heather reaches the volcanic rim, where a sleepy Pterodactyl is curled right around the glowing Primal Amber Egg." },
    { who: "heather", text: "Shhh… easy does it…" },
    { who: "witch", text: "Carefully lift the egg out of the nest without waking the Pterodactyl!" },
  ] },
  "w5-4": { place: "prehistoric", lines: [
    { who: null, text: "Just as Heather lifts the egg free, the volcano erupts, sending a massive T-Rex charging up the ridge behind her!", do: "shake" },
    { who: "witch", text: "Run! Slide down the volcanic slope and outrun that T-Rex to the rift!" },
  ] },
  "w5-b": { place: "prehistoric", lines: [
    { who: null, text: "At the bottom of the slope, a jungle-amber rift flickers into view… but the T-Rex leaps clean over Heather and lands right in front of it with a ROAR.", do: "shake" },
    { who: "heather", text: "Okay, big guy. Looks like it's you or me." },
    { who: "witch", text: "Dodge its charges and stomps, and strike whenever it's dazed!" },
  ] },
  "w5-5": { place: "prehistoric", lines: [
    { who: null, text: "The T-Rex wobbles, sees stars and flops over into a very sleepy heap. Heather tucks the Primal Amber Egg safely under her wing.", do: "artifact" },
    { who: null, text: "Straight into a jungle-amber rift, and home.", do: "home" },
  ] },

  // ---------- LEVEL 6: FROZEN WORLD ----------
  "w6-0": { place: "frozen", title: "Frozen World", lines: [
    { who: null, text: "Heather shivers in a howling blizzard surrounded by towering glaciers. Inside the clear blue ice, dozens of huge, grotesque monsters are frozen mid-roar. The Ancient Witch's projection flickers beside her.", do: "arrive" },
    { who: "heather", text: "M-m-my beak is fr-freezing! And tell me those frozen monsters stay frozen!" },
    { who: "witch", text: "Mostly! Just don't make too much noise. The Frostfire Core is encased inside the central ice citadel up ahead." },
    { who: "witch", text: "First, cross the frozen lake. Watch for thin ice cracks under your feet!" },
  ] },
  "w6-1": { place: "frozen", lines: [
    { who: null, text: "Heather reaches the snow-covered slope leading up to the citadel, just as a snowstorm triggers a rumbling avalanche.", do: "shake" },
    { who: "heather", text: "Why does every world try to bury me?!" },
    { who: "witch", text: "Weave between the pine trees and snowdrifts to outrun the avalanche!" },
  ] },
  "w6-2": { place: "frozen", lines: [
    { who: null, text: "Safe inside the quiet, echoing ice cavern beneath the citadel, Heather spots frozen monsters lining the walls, and an icicle chime blocking the inner door." },
    { who: "witch", text: "Whisper-quiet! Tap the icicles gently to match the frost-lock pitch without shattering the monster cages!" },
  ] },
  "w6-3": { place: "frozen", lines: [
    { who: null, text: "The ice door melts open into the central chamber, where the glowing Frostfire Core is locked inside a massive glacier block." },
    { who: "witch", text: "Chip away the enchanted ice blocks in the right sequence without cracking the monster cages around the room!" },
  ] },
  "w6-4": { place: "frozen", lines: [
    { who: null, text: "Heather pulls the warm Frostfire Core free, just as the ice around a massive Abominable Snow-Monster cracks open with a deafening ROAR!", do: "shake" },
    { who: "heather", text: "I knew it! I knew they wouldn't stay frozen!" },
    { who: "witch", text: "Use the heat of the Frostfire Core to melt snow walls in your path and escape to the rift!" },
  ] },
  "w6-b": { place: "frozen", lines: [
    { who: null, text: "The ice-blue rift glows at the edge of the glacier, but the Snow-Monster smashes through the last snow wall and plants itself in the way.", do: "shake" },
    { who: "heather", text: "You again?! Fine. Let's settle this!" },
    { who: "witch", text: "Dodge its icy breath and falling icicles! Strike when it gets dizzy!" },
  ] },
  "w6-5": { place: "frozen", lines: [
    { who: null, text: "The Snow-Monster slumps into a snowdrift, snoring. Heather dives through the ice-blue rift with the Frostfire Core.", do: "artifact" },
    { who: null, text: "Back to the castle.", do: "home" },
  ] },

  // ---------- LEVEL 7: WATER WORLD ----------
  "w7-0": { place: "beach", title: "Water World", lines: [
    { who: null, text: "Heather steps out of the ocean-turquoise rift and splashes straight into deep, crystal-clear tropical ocean waters! Sunlight filters down through colorful coral reefs as schools of tropical fish swim past. The Ancient Witch's projection appears inside a floating air bubble.", do: "arrive" },
    { who: "heather", text: "Blub-blub… Hey! A little warning next time?! Pigeons aren't built for deep-sea diving!" },
    { who: "witch", text: "Sorry, Heather, the rift dropped you just offshore! The Tidal Pearl is the grand trophy for the Summer Island Festival up on the beach, so you'll have to swim your way to the coast first!" },
    { who: "witch", text: "Watch out for the coral labyrinth and snapping clams. Swim through the underwater caves and collect air bubbles to reach the open reef!" },
  ] },
  "w7-1": { place: "beach", lines: [
    { who: null, text: "Heather swims out of the reef into the sunlit open ocean, spotting the sunny tropical island beach just ahead, along with a flock of surfing seagulls riding massive rolling waves toward the shore." },
    { who: "heather", text: "There's the beach! And look: free rides!" },
    { who: "witch", text: "Hop onto that driftwood surfboard and ride the ocean waves all the way to the shore! Keep your balance and pull off tricks off the wave crests!" },
  ] },
  "w7-2": { place: "beach", lines: [
    { who: null, text: "Heather rides the final wave straight onto warm, sunny white sand, where tropical birds wearing tiny birdkinis are lounging under palm umbrellas beside an enormous, intricate sandcastle competition." },
    { who: "heather", text: "Now this is more my speed! Dry sand and sunshine!" },
    { who: "witch", text: "Don't get too comfortable! To enter the main tournament for the Tidal Pearl, build a sandcastle replica matching the judges' blueprint before the high tide washes it away!" },
  ] },
  "w7-3": { place: "beach", lines: [
    { who: null, text: "Impressed by her sandcastle, the beach flock invites Heather to the main event: a volleyball net surrounded by birds in colorful birdkinis." },
    { who: "heather", text: "Alright, who's ready to get spiked?" },
    { who: "witch", text: "Team up and win the match! Time your wing-spikes and dive to keep the ball off the sand!" },
  ] },
  "w7-4": { place: "beach", lines: [
    { who: null, text: "Heather lands a dramatic final spike to win the tournament! As the crowd cheers, a giant grumpy Hermit Crab emerges from the surf and grabs the Tidal Pearl trophy.", do: "shake" },
    { who: "heather", text: "Hey! Give that back, shell-head!" },
    { who: "witch", text: "Toss coconuts at his shell when he peeks out until he drops the pearl!" },
  ] },
  "w7-b": { place: "beach", lines: [
    { who: null, text: "The crab drops the Tidal Pearl and scuttles back into the surf… where something enormous stirs. A gigantic Kraken rises out of the sea, its tentacles reaching for the pearl.", do: "shake" },
    { who: "heather", text: "Whatever happened to a nice, quiet beach day?!" },
    { who: "witch", text: "The Kraken! Dodge its tentacles and ink, and strike when it's dizzy!" },
  ] },
  "w7-5": { place: "beach", lines: [
    { who: null, text: "The Kraken sinks back beneath the waves, dizzy and defeated. Heather picks up the shimmering Tidal Pearl.", do: "artifact" },
    { who: null, text: "An ocean-turquoise rift opens on the beach, and carries her home.", do: "home" },
  ] },

  // ---------- LEVEL 8: CYBER WORLD ----------
  "w8-0": { place: "cyber", title: "Cyber World", lines: [
    { who: null, text: "Heather lands on a rain-slicked cybernetic rooftop surrounded by flying cars and holographic billboards. The Ancient Witch's projection appears in a digital hologram.", do: "arrive" },
    { who: "heather", text: "Whoa! Look at all the lights! What year is this?!" },
    { who: "witch", text: "Far into the future. The Quantum Seed is locked inside the central skyscraper's mainframe, guarded by an automated AI security system." },
    { who: "witch", text: "First, cross the sky-highway by hopping across the roofs of passing hover-cars!" },
  ] },
  "w8-1": { place: "cyber", lines: [
    { who: null, text: "Heather lands on the skyscraper balcony, where laser grids sweep back and forth across the glass entrance." },
    { who: "witch", text: "Watch the laser patterns! Slip through the gaps without tripping the alarm!" },
  ] },
  "w8-2": { place: "cyber", lines: [
    { who: null, text: "Inside the lobby, Heather hops onto a high-speed magnetic elevator shooting straight up the central shaft, only for security drones to swarm around her." },
    { who: "heather", text: "Incoming! Doesn't anyone take the stairs anymore?!" },
    { who: "witch", text: "Blast the drones with the elevator's defense turret before they overload the lift!" },
  ] },
  "w8-3": { place: "cyber", lines: [
    { who: null, text: "Heather reaches the top-floor server vault, where a massive holographic firewall blocks the Quantum Seed." },
    { who: "witch", text: "Hack the security grid by connecting the neon circuits before the firewall locks you out!" },
  ] },
  "w8-4": { place: "cyber", lines: [
    { who: null, text: "The firewall shuts down, revealing the floating Quantum Seed, guarded by a giant robotic Falcon Mech that drops from the ceiling.", do: "shake" },
    { who: "witch", text: "Overload its battery core! Reflect its plasma bolts back at it with your wing-shield!" },
  ] },
  "w8-b": { place: "cyber", lines: [
    { who: null, text: "The Falcon Mech powers down. Then every screen in the vault flashes red, and a giant digital face fills the room: the tower's AI security system, MAINFRAME.", do: "shake" },
    { who: null, text: "\"INTRUDER DETECTED. INITIATING DELETION.\"" },
    { who: "heather", text: "Rude." },
    { who: "witch", text: "Dodge its lasers and drones, and hit its core whenever it glitches!" },
  ] },
  "w8-5": { place: "cyber", lines: [
    { who: null, text: "MAINFRAME glitches out in a shower of sparks. Heather grabs the glowing Quantum Seed.", do: "artifact" },
    { who: null, text: "A neon-magenta rift opens beside the server core, and pulls her home.", do: "home" },
  ] },

  // ---------- LEVEL 9: MEDIEVAL VILLAGE ----------
  "w9-0": { place: "village", title: "Medieval Village", lines: [
    { who: null, text: "Heather steps onto a familiar dirt road lined with thatched-roof cottages, wooden carts, and clucking chickens: an alternate medieval village just like home. The Ancient Witch's projection appears.", do: "arrive" },
    { who: "heather", text: "Huh. Feels weirdly nostalgic after all that time-traveling." },
    { who: "witch", text: "A peaceful medieval village timeline… except a gang of mischievous raccoon bandits has stolen the Crown of the Realm and locked it in the village keep!" },
    { who: "witch", text: "First, help the village baker clear the blocked road by sorting his spilled flour sacks and bread carts!" },
  ] },
  "w9-1": { place: "village", lines: [
    { who: null, text: "With the square clear, Heather marches up to the wooden drawbridge of the village keep, which has been raised by the bandits." },
    { who: "heather", text: "Lower the bridge, you furry thieves!" },
    { who: "witch", text: "Shoot the rope pulleys with the village archery bow to drop the drawbridge!" },
  ] },
  "w9-2": { place: "village", lines: [
    { who: null, text: "The drawbridge slams down. Inside the courtyard, bandit guards patrol around the blacksmith's forge, where the vault key was melted down.", do: "shake" },
    { who: "witch", text: "Grab the tongs and hammer out a new key on the anvil before the iron cools!" },
  ] },
  "w9-3": { place: "village", lines: [
    { who: null, text: "Heather unlocks the keep's treasury door, stepping into a banquet hall where the raccoon bandits are tossing stolen feast food to block her path." },
    { who: "witch", text: "Dodge the flying turnips and pies and knock the bandit leader off the chandelier!" },
  ] },
  "w9-4": { place: "village", lines: [
    { who: null, text: "The bandit leader surrenders, handing over the Crown of the Realm, just as the village's grumpy stone gargoyle statue animates to test if Heather is truly worthy of bearing it." },
    { who: "witch", text: "Answer the gargoyle's shield-parry challenge to prove your knightly honor!" },
  ] },
  "w9-b": { place: "village", lines: [
    { who: null, text: "The gargoyle bows and steps aside, but the bandit leader smirks and blows a whistle. The roof of the keep tears away, and the bandits' secret guard swoops down: a fire-breathing dragon!", do: "shake" },
    { who: "heather", text: "You have GOT to be kidding me. Another dragon?!" },
    { who: "witch", text: "Dodge its fire and its dives, and strike when it's dizzy!" },
  ] },
  "w9-5": { place: "village", lines: [
    { who: null, text: "The dragon crashes into the courtyard, dizzy, and the raccoon bandits scatter. Heather lifts the Crown of the Realm.", do: "artifact" },
    { who: null, text: "A rustic-gold rift opens in the center of the hall, and takes her home.", do: "home" },
  ] },

  // ---------- LEVEL 10: THE VOID ----------
  "w10-0": { place: "void-world", title: "The Void", lines: [
    { who: null, text: "Heather steps through the final rift into a silent, endless expanse of pure darkness, standing on a floating fragment of shattered reality. The Ancient Witch's projection flickers weakly, static crackling around her.", do: "arrive" },
    { who: "heather", text: "There's… nothing here. It's completely empty." },
    { who: "witch", text: "The Void: the space between realities, where the final artifact rests, the Heart of the Multiverse. My magic can barely reach you here, Heather. Stay sharp!" },
    { who: "witch", text: "Floating debris from dead timelines is drifting toward you. Leap across the crumbling fragments before they dissolve!" },
  ] },
  "w10-1": { place: "void-world", lines: [
    { who: null, text: "Heather lands on a silent, obsidian bridge where ghostly echoes of all her past foes swirl around her in the dark." },
    { who: "heather", text: "Get out of my head! I already beat all of you!" },
    { who: "witch", text: "They're just shadow echoes! Shine your lantern beam to banish them before they surround you!" },
  ] },
  "w10-2": { place: "void-world", lines: [
    { who: null, text: "Banishing the shadows reveals a massive cosmic lock floating in mid-air: nine empty sockets pulsing in sync with the artifacts back at the castle." },
    { who: "witch", text: "Align the timeline frequencies to open the gate to the Heart!" },
  ] },
  "w10-3": { place: "void-world", lines: [
    { who: null, text: "The gate dissolves into starlight, revealing a narrow, winding path of pure light leading straight to the blindingly bright Heart of the Multiverse… as giant shadow tendrils erupt from the abyss below.", do: "shake" },
    { who: "witch", text: "The Void itself is trying to stop you! Dodge the shadow blasts and sprint for the center!" },
  ] },
  "w10-4": { place: "void-world", lines: [
    { who: null, text: "Heather reaches the central dais and grabs the Heart of the Multiverse, triggering a massive shockwave as a colossal, shadowy avatar of the approaching threat materializes to snatch it back.", do: "entity" },
    { who: "heather", text: "Hands off! This belongs to Featherhold!" },
    { who: "witch", text: "Channel the power of all ten artifacts! Push back its darkness with everything you've got!" },
  ] },
  "w10-b": { place: "void-world", lines: [
    { who: null, text: "The shadowy avatar staggers back into the dark… then tears the darkness open and returns, bigger than before, blocking the only path back to the rift.", do: "entity" },
    { who: "heather", text: "Not happening. I'm going home with this!" },
    { who: "witch", text: "Dodge everything it throws at you! When it flickers, strike!" },
  ] },
  "w10-5": { place: "void-world", lines: [
    { who: null, text: "With a blinding flash of light, Heather holds the Heart of the Multiverse high.", do: "artifact" },
    { who: null, text: "She blasts back through the pitch-black rift just as the Void collapses behind her.", do: "home" },
  ] },

  // ---------- EPILOGUE & FINALE: THE BATTLE AT THE END OF ALL THINGS ----------
  "f-0": { place: "hall", title: "The Battle at the End of All Things", lines: [
    { who: null, text: "Back in the Castle at the End of All Things, all ten pedestals blaze with light. Beams of energy shoot from the ten artifacts into the center of the hallway, forming a massive, radiant shield around Heather and the Ancient Witch.", do: "converge" },
    { who: "heather", text: "Every pedestal is full. Ten artifacts, ten timelines, and a whole lot of messy feathers." },
    { who: "witch", text: "You actually did it, Heather. I didn't think anyone could pull it off." },
    { who: null, text: "Suddenly, the towering stained-glass window at the end of the hall cracks with a deafening BOOM. Outside, the swirling galaxies begin disappearing, swallowed by an approaching wall of pure pitch-black darkness.", do: "shake" },
    { who: "heather", text: "What's going on?!" },
    { who: "witch", text: "They're here. The timelines just ran out." },
    { who: null, text: "A colossal, shadowy silhouette steps out of the darkness beyond the glass, blotting out the remaining stars and glaring straight down at the castle.", do: "entity" },
    { who: "entity", text: "Ten little sparks in an ocean of ash. Did you truly think shiny trinkets could stop the end?" },
    { who: "heather", text: "Hey, I worked really hard for those shiny trinkets! Do you have any idea how much sand is in my feathers right now?!" },
    { who: "witch", text: "Stand ready, Heather! He's breaking through!" },
    { who: null, text: "With a deafening CRASH, the massive stained-glass window explodes inward. Shadows flood the dark castle hall, tearing the floor apart into floating stone platforms suspended over a swirling void.", do: "shatter" },
    { who: "entity", text: "Your timelines are mine. Your little bird is mine. And now… everything fades to black." },
    { who: "witch", text: "I'm channeling the artifacts into your wing-shield, Heather! Hold the line and push back his shadow blasts!" },
  ] },
  "f-1": { place: "finale", lines: [
    { who: null, text: "Three deflected blasts slam into the Entity, forcing it back with a metallic roar. Furious, the Entity slams its massive clawed hands onto the castle floor, causing jagged rifts from all ten timelines to tear open randomly across the room.", do: "shake" },
    { who: "heather", text: "Whoa! Watch the floor! Egypt, Rome, the Void… everything's bleeding together!" },
    { who: "entity", text: "If I cannot have this universe… I will tear every timeline apart until nothing remains!" },
    { who: null, text: "Out of every rift, the monsters of all ten timelines start clawing their way into the castle: mummies, kings, mechs, dragons and worse.", do: "rifts" },
    { who: "heather", text: "Oh no you don't. I already beat all of you once!" },
    { who: "witch", text: "Seal the rifts before they get through, Heather! Slash straight across each one!" },
  ] },
  "f-1b": { place: "finale", lines: [
    { who: null, text: "Heather slashes the last rift shut. The Entity lets out a furious roar that shakes the whole castle.", do: "shake" },
    { who: null, text: "Gravity begins warping as chunks of pyramids, cyber-buildings, icebergs and coliseum stones whip through the air around the Entity's swirling vortex.", do: "rifts" },
    { who: "witch", text: "He's pulling the multiverse into himself! Leap across the floating debris and strike his core before the rift swallows the castle!" },
  ] },
  "f-1c": { place: "finale", lines: [
    { who: null, text: "Heather reaches the highest platform and strikes the Entity's glowing core with a powerful wing-slash, blasting it backward in a shower of dark sparks.", do: "flash" },
    { who: "entity", text: "You think one little bird can stand against EVERY world at once?" },
    { who: null, text: "The Entity flings the ten timelines at Heather, one after another: sandstorms, slime, mirrors, chariots, lava, blizzards, waves, lasers, arrows and pure darkness, faster and faster.", do: "shake" },
    { who: "witch", text: "Keep your head, Heather! Whatever each world throws at you, answer it!" },
  ] },
  "f-2": { place: "finale", lines: [
    { who: null, text: "The last world shatters harmlessly against Heather's wing. The Entity staggers, cracks of blinding white light spreading across its shadowy form, before suddenly swelling to twice its size, preparing one final, cataclysmic blast aimed straight at Heather.", do: "entity" },
    { who: "entity", text: "ENOUGH! If I fall… I take this little pigeon with me!" },
    { who: "heather", text: "Uh, witch?! Little help?! My shield is out of juice!" },
    { who: null, text: "The Ancient Witch looks at the charging blast, then at Heather, and finally down at her own plain, powerless hands. A calm, sad smile crosses her face." },
    { who: "witch", text: "You asked me why you should trust me, Heather. You asked how I could ever repay my debt to society." },
    { who: "heather", text: "Wait… what are you doing?! Don't you dare!" },
    { who: "witch", text: "I told you I saw how everything ends, millions of ways. There was only ever one way you survived." },
    { who: null, text: "The Ancient Witch raises her arms, pulling all ten artifacts out of the air and absorbing their blinding energy directly into herself, her old magic flaring back to life for one final, brilliant second.", do: "absorb" },
    { who: "witch", text: "Forgive me for the cages, little knight. Fly true." },
    { who: null, text: "She unleashes a massive barrier of golden light around Heather just as the Entity fires its dark beam. The two forces collide in the center of the hall.", do: "barrier" },
    { who: "witch", text: "Channel the last of my magic with me, Heather! Don't let go!" },
  ] },
  "f-3": { place: "hall", title: "A New Dawn", lines: [
    { who: null, text: "With one final surge of golden light, the barrier erupts, obliterating the Entity in a silent, blinding flash of pure starlight.", do: "flash" },
    { who: null, text: "As the light fades, the swirling galaxies and colorful timelines return outside the castle window, brighter than ever before.", do: "dawn" },
    { who: null, text: "Heather lands softly on the stone floor, coughing away a puff of golden dust. Where the Ancient Witch stood, only her empty cloak and a single, gently glowing feather remain drifting in the air.", do: "cloak" },
    { who: "heather", text: "…Witch?" },
    { who: null, text: "Silence fills the hall. Heather walks slowly over to the cloak, nudging the glowing feather with her beak." },
    { who: "heather", text: "You really did keep your word. Even if you were a pain in the tail feathers." },
    { who: null, text: "Suddenly, a warm, familiar golden rift opens beside Heather, leading straight back to the sunny courtyard of Featherhold, where Princess Canariana, the Blacksmith, the Baker and the Haunted Knight are waiting.", do: "featherhold" },
    { who: null, text: "Heather looks back one last time at the quiet castle at the end of all things, gives a respectful little knight's bow, and steps through the rift toward home." },
    { who: "narrator", text: "And so, the timelines were mended, the multiverse was saved, and the Ancient Witch's debt was paid in full, all thanks to Heather, the bravest little knight in every world." },
    { who: null, text: "THE END", do: "theend" },
  ] },
};

/** What the witch whispers at the end of the hall, now and then. */
export const WHISPERS = [
  "The timelines are collapsing… whoever it is, they're getting closer…",
  "Every single reality goes dark at the exact same moment…",
  "Hurry up, Heather. Even eternity is running out of time…",
  "Millions of endings… and every one of them stops at the same place…",
  "I can hear it now. Footsteps, between the stars…",
];
/** …and once every artifact is home. */
export const WHISPERS_DONE = ["They're here. I can feel it.", "Stand by the pedestals, Heather. It's time."];
/** …and after the end (the cloak and the feather, the window bright again). */
export const WHISPERS_AFTER = ["(Only the wind, and a single glowing feather.)"];
