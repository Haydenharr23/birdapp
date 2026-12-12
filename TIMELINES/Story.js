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
      { who: null, text: "Past the last star, a plain and weary figure tumbles through a void of fractured light. Her black feathers are gone. Her magic is gone. Unseen cosmic chains drag the Ancient Witch toward a towering castle at the edge of existence.", do: "dragged" },
      { who: "narrator", text: "For her crimes against Featherhold, the Ancient Witch was bound to the Castle at the End of All Things, sentenced to watch over every timeline, every world, every ending, for all eternity." },
      { who: "narrator", text: "Some say eternity is a punishment. She would tell you it is far worse: it is a front-row seat." },
      { who: null, text: "Back in Featherhold, the castle's great hall rings with laughter. The kingdom is saved, and Heather's friends have thrown her a victory feast: the Blacksmith, the Baker, the Haunted Knight and Princess Canariana herself.", do: "fade", to: "featherhold" },
      { who: "baker", text: "Seed buns for the hero! Fresh from mine oven, and not a single one stolen. This time." },
      { who: "heather", text: "Hey! That was ONE time! And it was a very small bun!" },
      { who: "blacksmith", text: "I have polished thine armor until it shineth like the sun. Thou couldst see thy beak in it." },
      { who: "knight", text: "'Tis good to feast among friends again. Friends who are not ghosts, I mean. Well. Mostly not ghosts." },
      { who: "canariana", text: "A toast! To Heather: the bravest knight in all of Featherhold!" },
      { who: "heather", text: "Aw, stop. Okay, don't stop. Keep going. Maybe a little louder." },
      { who: null, text: "Then the candles gutter out. The air goes cold. And in the middle of the great hall, reality splits open with a sound like tearing silk: a jagged rift, crackling with purple and gold.", do: "rift" },
      { who: "canariana", text: "Heather! Get away from it!" },
      { who: "heather", text: "Squawk! What IS that thing?!" },
      { who: null, text: "The rift begins to pull. Plates, goblets and seed buns whirl into it. Heather's talons scrape across the stone floor as she's dragged backward, toward the tear.", do: "shake" },
      { who: "blacksmith", text: "Hold on, Heather! Grab mine hammer!" },
      { who: "heather", text: "I'm trying! It's too strong! Don't let go, don't let—" },
      { who: null, text: "Her wing slips from the Blacksmith's grip. Her friends' cries fade behind her as the rift swallows her whole, and she's flung through the tear in space onto the cold stone floor of a vast, silent castle hall.", do: "pull", to: "hall" },
      { who: "heather", text: "Oof! My feathers! My dignity! Where… where am I?" },
      { who: "heather", text: "Hello?! Send me BACK! My friends saw that! They'll be tearing the castle apart looking for me!" },
      { who: null, text: "Ten empty pedestals line the hall. At its far end, a stained-glass window looks out over swirling galaxies. And from the shadows beside it, a familiar silhouette steps into the light.", do: "witch" },
      { who: "heather", text: "YOU. Stay back! I took you down once, and I swear on every feather I own, I'll do it again!" },
      { who: "witch", text: "Peace, Heather. Look at me. No staff of bones. No black feathers. No dark power at all. I couldn't hurt you if I wanted to." },
      { who: "heather", text: "You locked my friends in cages! You tried to steal the whole kingdom! 'Peace' is not on the menu!" },
      { who: "witch", text: "And for that, I was sent here, to the end of the multiverse. Time moves differently at the end of all things. For you, it's been days. For me… it's been an eternity of watching." },
      { who: "witch", text: "I have seen every world there is, Heather. I have watched them all end, millions of times, in millions of ways. Fire. Ice. Silence." },
      { who: "heather", text: "Wow. Great. Sounds like a fun hobby. What does any of it have to do with me?" },
      { who: "witch", text: "Because now… I can't see the endings anymore. Every timeline just stops. At the same moment. All of them. As if someone is erasing the pages before they're written." },
      { who: "witch", text: "Someone is coming. Something. I don't know its face, only its footsteps, and they're getting closer." },
      { who: "witch", text: "There are ten artifacts scattered across ten timelines, each holding a spark of its world's power. Together, they might be enough to stop it." },
      { who: "heather", text: "Then go get them! You're the all-powerful witch! Wave a stick or something!" },
      { who: "witch", text: "I can't. My sentence chains me to these walls. I can never leave. But I can open the rifts, and send my voice along with you." },
      { who: "heather", text: "And why should I believe a single word? Last time you 'helped' me, it was all a trick to get rid of a dragon!" },
      { who: "witch", text: "…You're right not to trust me. So don't take my word for it. See for yourself." },
      { who: null, text: "She raises a trembling hand. Visions bloom in the air: worlds crumbling into static, skies burning black, and then, flickering at the very end… Featherhold's castle, dissolving into nothing.", do: "illusion" },
      { who: "heather", text: "That's… that's home. That's our castle. Canariana, the Blacksmith, the Baker, the Knight… they're all in there." },
      { who: "witch", text: "In every ending I've seen since the darkness began. Every single one." },
      { who: "heather", text: "Then send BIRDSSEED! Or the Fantastic Flock! They do multiverse stuff for breakfast! I'm just one cockatiel!" },
      { who: "witch", text: "They're gone, Heather. Each one fighting their own collapsing world. There's no one left to send. There's only you." },
      { who: null, text: "Heather stares at the dissolving castle for a long, silent moment. Then she smooths down her feathers and lifts her beak." },
      { who: "heather", text: "Fine. I'll get your artifacts. But hear me, witch: if this is another trick, there is no corner of the multiverse dark enough to hide you." },
      { who: "witch", text: "I'd expect nothing less from you. Step up to the first pedestal. I'm opening the rift." },
      { who: null, text: "She lifts her staff, and with a sound like a struck bell, a glowing rift begins to unfurl above the first pedestal…", do: "pedestal" },
      { who: null, text: "…then it sputters. Flickers. And with a sad little fizz, it winks out of existence.", do: "fizzle" },
      { who: "heather", text: "…Was that supposed to happen?" },
      { who: null, text: "The witch sways, and catches herself on her staff. For a moment she looks very, very tired." },
      { who: "witch", text: "Pulling you across the multiverse took the last of my magic. I have nothing left to open the rifts." },
      { who: "heather", text: "Let me get this straight. You kidnapped me from my own victory party with your LAST spell, and now you're out of batteries?!" },
      { who: "witch", text: "…When you put it like that, it sounds bad." },
      { who: "heather", text: "IT IS BAD!" },
      { who: "witch", text: "There's another way. This castle has its own Rift Engine, bolted to the outer walls. It's been dark for an age. Get it running, and it will open the rifts and carry my voice to you." },
      { who: "heather", text: "The outer walls. As in… outside. In SPACE." },
      { who: "witch", text: "In space." },
      { who: "heather", text: "Of course. Of COURSE it's in space." },
    ],
  },

  // ---------- THE RIFT ENGINE (before the first timeline) ----------
  "s-0": { place: "hall", title: "The Rift Engine", lines: [
    { who: "witch", text: "You can't go out there in nothing but feathers. There's a space suit somewhere in this castle." },
    { who: "heather", text: "Somewhere? What do you mean, SOMEWHERE?" },
    { who: "witch", text: "I may have taken it apart. A few centuries ago. The pieces ended up… all over the hall." },
    { who: "heather", text: "You took apart the only space suit in the castle. Why?!" },
    { who: "witch", text: "Eternity is very long, Heather. I got bored." },
    { who: "heather", text: "Unbelievable. Okay. Helmet, suit, gloves, boots, air pack, oxygen tank. How hard can it be?" },
    { who: "witch", text: "The hall is enormous and full of my junk. Look carefully, and don't waste time on anything that isn't a suit part." },
  ] },
  "s-1": { place: "hall", lines: [
    { who: null, text: "Heather drags the last piece out from under a pile of dusty spellbooks. She clicks the helmet into place, and the suit hisses as it seals around her." },
    { who: null, text: "The old suit glows, shrinks, and wraps itself snugly around her, from crest to talon.", do: "outfit" },
    { who: "heather", text: "Huh. It shrank to fit me? Fancy." },
    { who: "heather", text: "One small step for a cockatiel… and this helmet smells like a cheese that died. How old IS this suit?!" },
    { who: "witch", text: "Older than Featherhold. Breathe through your beak." },
    { who: null, text: "The castle's great airlock grinds open. Beyond it: stars in every direction, the castle's dark walls, and nothing but empty space beneath Heather's feet.", do: "fade", to: "space" },
    { who: "heather", text: "Okay. Okay okay okay. Don't look down. There IS no down. That's worse." },
    { who: null, text: "Bolted to the outer wall is the Rift Engine: a towering machine of brass and crystal, dark and cold, its wiring torn loose and tangled like spaghetti." },
    { who: "witch", text: "The wires are all pulled out of their sockets. Plug each one back into the socket of its own colour. And keep an eye on your oxygen." },
    { who: "heather", text: "Fixing ancient alien wiring in space with a cheese helmet. Just a normal Tuesday." },
  ] },
  "s-2": { place: "space", lines: [
    { who: null, text: "The last wire clicks home. The Rift Engine shudders, and a faint violet glow crawls through its crystals." },
    { who: "heather", text: "Ha! It's working! Who's the electrical genius? This cockatiel!" },
    { who: null, text: "Then something blots out the stars. A lime-green bird with two eyes wobbling on stalks floats out from behind the castle tower and hovers right in front of Heather.", do: "shake" },
    { who: null, text: "\"ZORP. THE ENGINE AWAKENS. FINALLY. A RIFT-MAKER… FOR MY COLLECTION.\"" },
    { who: "heather", text: "Your COLLECTION?! I just fixed that! Get your own!" },
    { who: "witch", text: "A multiverse alien! They drift between worlds, stealing anything that glows. It wants the engine! Dodge its zaps, and strike when it's dizzy!" },
  ] },
  "s-3": { place: "space", lines: [
    { who: null, text: "The alien spins away into the dark, wobbling and sparking. \"ZORP… NOT WORTH IT…\" and it's gone." },
    { who: "heather", text: "And STAY gone! This engine is OURS!" },
    { who: "witch", text: "Well done. Now the engine needs to know where to aim. Each world in the multiverse has its own star." },
    { who: "witch", text: "Find each blinking star on the chart. Dial in its X and Y, match the size of its ring with Z, then lock it in. The last one will be Ancient Egypt." },
    { who: "heather", text: "Space navigation. Sure. I can barely navigate the bird bath." },
  ] },
  "s-4": { place: "space", lines: [
    { who: null, text: "The last coordinate locks in. The Rift Engine ROARS to life, and a beam of violet light blasts out of it, straight through the castle walls.", do: "flash" },
    { who: "witch", text: "You did it! Get back inside, quickly!" },
    { who: null, text: "Heather scrambles back through the airlock into the great hall, just in time to see the beam strike the first pedestal.", do: "fade", to: "hall" },
    { who: null, text: "And this time, the rift doesn't fizzle. It roars open, sandish-yellow and blazing with heat.", do: "pedestal" },
    { who: "heather", text: "I'll admit it. That's pretty cool." },
    { who: "witch", text: "The engine will carry my voice through every rift. Wherever you go, I'll be with you. Now go, Heather. The Ankh of Life is waiting in Ancient Egypt." },
    { who: "heather", text: "In the cheese helmet?" },
    { who: "witch", text: "In the cheese helmet." },
  ] },

  // ---------- LEVEL 1: ANCIENT EGYPT ----------
  "w1-0": { place: "egypt", title: "Ancient Egypt", lines: [
    { who: null, text: "Heather tumbles out of a sandish-yellow rift onto blistering dunes. The sun hammers down. Far away, a golden pyramid shimmers in the heat, and beside her, the witch's astral projection flickers into being.", do: "arrive" },
    { who: "heather", text: "Hot, hot, HOT! It's like an oven in this space suit! You couldn't drop me somewhere with shade?!" },
    { who: null, text: "Then the air shimmers around her. Gold light swirls up from the sand and wraps her from crest to talon.", do: "outfit" },
    { who: "heather", text: "Wait. WAIT. What just happened?! Where's my suit?! Why am I wearing a HEADDRESS?!" },
    { who: "witch", text: "The timeline is rewriting you. Every world has its own rules, and you're breaking all of them just by standing there. So it's… editing you to fit in." },
    { who: "heather", text: "Editing me?! Nobody edits me without asking!" },
    { who: null, text: "Heather catches her reflection in a golden shield half-buried in the sand. A striped royal headdress, and a golden staff topped with a jackal's head." },
    { who: "heather", text: "…Okay. I look incredible. Bow down, peasants." },
    { who: "witch", text: "Ancient Egypt. The Ankh of Life lies deep within that pyramid, guarded by traps older than the kingdom of Featherhold itself." },
    { who: "heather", text: "Great. Love a good booby-trapped tomb. Anything else I should know?" },
    { who: null, text: "The ground trembles. On the horizon, a churning brown wall of sand rises higher and higher, swallowing the sky as it roars toward them.", do: "shake" },
    { who: "witch", text: "Yes. RUN! That sandstorm will bury you alive! Make for the pyramid, and don't stop for anything!" },
  ] },
  "w1-1": { place: "pyramid-door", lines: [
    { who: null, text: "Heather dives against the pyramid's stone door as the sandstorm slams into the walls behind her, howling like a living thing." },
    { who: "heather", text: "Made it… barely. Okay. Big door. No handle. Ideas?" },
    { who: "witch", text: "An ancient tumbler lock. Each stone pin slides back and forth. Stop each one just as it meets its glowing notch, and the door is yours. Miss, and it resets." },
    { who: "heather", text: "Steady wing. Steady wing…" },
  ] },
  "w1-2": { place: "pyramid", lines: [
    { who: null, text: "With a deep grinding groan, the door shudders open. Inside, torchlight flickers across a hall whose floor is a grid of carved stone tiles." },
    { who: null, text: "Heather steps forward. Something clicks. A row of bronze spikes snaps up a beak's width from her face.", do: "shake" },
    { who: "heather", text: "…Nope. Nope nope nope." },
    { who: "witch", text: "The floor hides hieroglyphs in matching pairs. Flip the tiles and match every pair to disarm it. But remember what you've seen: guess wrong on a tile you already know, and the spikes return." },
  ] },
  "w1-3": { place: "pyramid", lines: [
    { who: null, text: "The last pair clicks into place, and the spikes sink into the floor. Beyond lies a round chamber of towering brass mirrors and a single, dusty beam of sunlight." },
    { who: "heather", text: "Dead end. Brilliant. All I see are mirrors and a lot of dust." },
    { who: "witch", text: "The tomb's inner door only opens to pure sunlight. Tilt the mirrors and bounce that beam around the stones, all the way onto the golden scarab seal." },
    { who: "heather", text: "So I'm doing interior decorating. In a tomb. Got it." },
  ] },
  "w1-4": { place: "pyramid", lines: [
    { who: null, text: "Light floods the scarab seal. It clicks open, revealing a winding labyrinth… and a stone sarcophagus at its heart, its lid slowly, slowly sliding aside.", do: "shake" },
    { who: null, text: "A bandaged wing grips the edge. Then a Mummy hauls itself upright with a long, rattling groan: a bird wrapped head to talon, only its beak poking out." },
    { who: "heather", text: "Oh, come on. A bird in bandages with an attitude. Of course." },
    { who: "witch", text: "The Ankh lies on the far side of this labyrinth! Find the way out, and whatever you do, don't let him corner you!" },
  ] },
  "w1-b": { place: "pyramid", lines: [
    { who: null, text: "Heather bursts out of the labyrinth just ahead of the Mummy, who trips over his own trailing bandages and unravels into a groaning heap." },
    { who: null, text: "There it is, in the chamber beyond: the Ankh of Life, glowing on its pedestal. She reaches for it, and the whole chamber shudders. Sand pours from the ceiling.", do: "shake" },
    { who: null, text: "Behind the pedestal, a colossal stone Sphinx with the head of a bird tears itself free of the wall. Its eyes ignite with molten gold." },
    { who: "heather", text: "Oh, come ON! It was RIGHT THERE!" },
    { who: "witch", text: "The Great Sphinx guards the Ankh! Dodge its scarab swarms and its eye beams, and the moment it staggers, strike!" },
  ] },
  "w1-5": { place: "egypt", lines: [
    { who: null, text: "With a final, grinding roar, the Great Sphinx cracks apart and crumbles into a harmless mountain of sand. Heather snatches the glowing Ankh of Life from its pedestal.", do: "artifact" },
    { who: "heather", text: "One down. Nine to go. And I'm going to be finding sand in my feathers for a month." },
    { who: "witch", text: "You did well, Heather. Truly." },
    { who: "heather", text: "Don't. Don't be nice. It's weird." },
    { who: null, text: "A sandish-yellow rift tears open beside her and pulls her home to the castle.", do: "home" },
  ] },

  // ---------- LEVEL 2: MONSTER WORLD ----------
  "w2-0": { place: "monster", title: "Monster World", lines: [
    { who: null, text: "Heather steps out into a neon-lit metropolis of crooked towers, where huge, goofy monsters with bird faces stomp down cobblestone streets and the moon glows green. The witch's projection appears.", do: "arrive" },
    { who: null, text: "A flicker of green light crawls up her feathers. It's happening again.", do: "outfit" },
    { who: "heather", text: "Again?! A BEDSHEET with eyeholes and a ghost blaster?! I look like a trick-or-treater who means business." },
    { who: "witch", text: "Monster World thinks you're a ghost who hunts monsters. Don't argue with it. It's a good disguise." },
    { who: "heather", text: "Okay. This place looks like a Halloween party that got wildly out of hand." },
    { who: "witch", text: "Monster World. The Fang of the Titan is locked in the Monster King's coliseum, and every guard in this city will be looking for an intruder exactly your size." },
    { who: "heather", text: "Small, adorable and extremely visible. Perfect." },
    { who: "witch", text: "Then stay out of sight. Creep forward while their backs are turned, and freeze the instant their lanterns swing your way!" },
  ] },
  "w2-1": { place: "monster-market", lines: [
    { who: null, text: "Heather slips out of the alley into a roaring street market. At the bridge to the coliseum, a huge green bouncer in a black suit looms, arms crossed, his beak in the air." },
    { who: "heather", text: "Uh… hi. Excuse me. Just a tiny cockatiel passing through…" },
    { who: "bouncer", text: "NO TICKET. NO CROSSING. ALSO… HUNGRY." },
    { who: "heather", text: "Hungry for what, exactly?" },
    { who: "bouncer", text: "SLIME-BURGERS. LOTS OF SLIME-BURGERS." },
    { who: "witch", text: "Quick, take over the slime-burger stand! Serve him exactly what's on his ticket, and fast, before he realizes you're not supposed to be here!" },
  ] },
  "w2-2": { place: "sewer", lines: [
    { who: null, text: "Stuffed and humming happily, the bouncer waves Heather past. But the coliseum's gates are chained shut, and the only way in is a rusted sewer grate." },
    { who: "heather", text: "Of course it's the sewer. It's always the sewer." },
    { who: "witch", text: "Turn the pipes to build a path from the grate to the coliseum floor. Connect it all the way, and you're in." },
  ] },
  "w2-3": { place: "monster-arena", lines: [
    { who: null, text: "Heather pops out of a grate in the middle of the coliseum, right beside a sleeping Cyclops the size of a house: a hulking green brute with a beak, a horn and a club. His eyes snap open.", do: "shake" },
    { who: "heather", text: "Hi. Don't mind me. Just a dream. Go back to—" },
    { who: null, text: "The Cyclops ROARS, hefts his club, and rips a boulder out of the arena wall." },
    { who: "witch", text: "Dodge, Heather! Keep moving and outlast him! He'll wear himself out before long!" },
  ] },
  "w2-4": { place: "monster-arena", lines: [
    { who: null, text: "The Cyclops finally topples over, snoring so loudly the stands shake. On the royal podium, the Fang of the Titan glitters inside a glass case, wired to a ribcage xylophone." },
    { who: "heather", text: "A skeleton piano. Sure. Why not." },
    { who: "witch", text: "Listen closely as the bone-chimes play their tune, then play it back, note for note. One wrong bone and the case stays locked." },
  ] },
  "w2-b": { place: "monster-arena", lines: [
    { who: null, text: "The glass case slides open with a sweet little chime. Heather reaches in… and the entire coliseum quakes beneath her feet.", do: "shake" },
    { who: null, text: "Through the royal gates stalks a towering, bone-thin creature with claws like rakes, a spiked crown jammed on its head: the Monster King himself." },
    { who: "heather", text: "Let me guess. You're the king, and that's your fang." },
    { who: null, text: "The Monster King scrapes his long claws together so hard that dust rains from the stands." },
    { who: "witch", text: "Dodge his stomps and the bones he hurls, and when he gets dizzy, hit him with everything you've got!" },
  ] },
  "w2-5": { place: "monster-arena", lines: [
    { who: null, text: "The Monster King wobbles, sees stars, and topples face-first into the sand with a mighty THUD. Heather plucks the Fang of the Titan from its case.", do: "artifact" },
    { who: "heather", text: "Long live the king. Preferably asleep." },
    { who: "witch", text: "Two artifacts. You're faster than I expected." },
    { who: "heather", text: "Is that a compliment? Are you okay? Are you sick?" },
    { who: null, text: "A slime-green rift spirals open behind her and pulls her home.", do: "home" },
  ] },

  // ---------- LEVEL 3: MIRROR DIMENSION ----------
  "w3-0": { place: "mirror", title: "Mirror Dimension", lines: [
    { who: null, text: "Heather steps into a silent realm of floating mirrors and upside-down staircases. A thousand Heathers step out with her. The witch's projection flickers, as if even the light isn't sure where it is.", do: "arrive" },
    { who: null, text: "Her reflection changes before she does. Then, a heartbeat later, she catches up.", do: "outfit" },
    { who: "heather", text: "Why am I TEAL?! My cheeks are blue, my crest is see-through… every color I own got flipped inside out!" },
    { who: "witch", text: "This realm turns everything inside out. Now you too." },
    { who: "heather", text: "Ugh. And everything's backward. I think my left foot is my right foot now." },
    { who: "witch", text: "The Mirror Dimension, where every path might be a lie. The Shard of Truth rests in the Grand Kaleidoscope, at the very top of this place." },
    { who: "witch", text: "First, the bridge. Half of its glass tiles are illusions. Watch their reflections in the water below. The fakes don't have one." },
    { who: "heather", text: "And if I step on a fake?" },
    { who: "witch", text: "Then I'd recommend not doing that." },
  ] },
  "w3-1": { place: "mirror-court", lines: [
    { who: null, text: "Heather reaches a floating courtyard ringed with dozens of warped mirrors. In every one, a Heather stares back. One of them is smiling. Heather isn't." },
    { who: "heather", text: "Okay. That's creepy. That's extremely creepy." },
    { who: "witch", text: "One of those reflections isn't copying you. It's the one with the gate key. Find it before it slips away." },
  ] },
  "w3-2": { place: "prism", lines: [
    { who: null, text: "The gate swings open into a spinning prism chamber. Then the floor drops out from under her, and suddenly the ceiling is the floor.", do: "shake" },
    { who: "heather", text: "WHICH WAY IS DOWN?!" },
    { who: "witch", text: "Both, every few seconds! Flip between the floor and the ceiling and dodge the mirror shards, all the way to the top!" },
  ] },
  "w3-3": { place: "kaleido", lines: [
    { who: null, text: "Heather climbs through the upper doorway into the Grand Kaleidoscope. Hundreds of glass shards orbit the Shard of Truth, and the whole chamber groans as it shifts." },
    { who: "witch", text: "The frame around the Shard is broken, and the chamber is tearing itself apart. Swap the pieces back where they belong to rebuild it before it shatters for good." },
  ] },
  "w3-4": { place: "kaleido", lines: [
    { who: null, text: "The last piece clicks into place. Silence. Then, in the largest mirror, Heather's reflection tilts its head… and steps out of the glass.", do: "shake" },
    { who: null, text: "Its feathers are blood-red, every last one. And it is smiling the smile Heather saw in the courtyard." },
    { who: "heather", text: "Okay. Red is NOT my color." },
    { who: "witch", text: "Your dark reflection! Everything she does, answer with the opposite. Shatter her illusions before she shatters you!" },
  ] },
  "w3-b": { place: "kaleido", lines: [
    { who: null, text: "Evil Heather bursts into a storm of glass… but the shards don't fall. They hang in the air. Then they swirl together, faster and faster, into a towering, shattered Heather, her feathers splintered into a thousand jagged slivers.", do: "shake" },
    { who: "heather", text: "Seriously?! Even my evil twin won't take a hint!" },
    { who: "witch", text: "Every shard is still her! Dodge the flying glass, and when she wobbles, strike!" },
  ] },
  "w3-5": { place: "kaleido", lines: [
    { who: null, text: "Shattered Heather lets out a ringing scream and bursts into harmless sparkling light. In the quiet that follows, Heather picks up the Shard of Truth.", do: "artifact" },
    { who: "heather", text: "…Hey, witch. Did you know that was going to happen? The evil me?" },
    { who: "witch", text: "I knew there'd be something. There's always something in the mirrors. Everyone has a reflection they'd rather not meet." },
    { who: "heather", text: "Even you?" },
    { who: "witch", text: "…Especially me." },
    { who: null, text: "A crimson-silver rift opens and pulls her home.", do: "home" },
  ] },

  // ---------- LEVEL 4: ANCIENT ROME ----------
  "w4-0": { place: "rome", title: "Ancient Rome", lines: [
    { who: null, text: "Heather lands in the bright, bustling streets of Ancient Rome, among marble fountains, flower stalls and the roar of a distant crowd. The witch's projection appears beside her.", do: "arrive" },
    { who: null, text: "Sunlight glints off her feathers, and suddenly there's bronze where there wasn't before.", do: "outfit" },
    { who: "heather", text: "A shiny helmet with a big brush on top! …That's it? Just the helmet? Where's the rest of the armor?!" },
    { who: "witch", text: "Rome dresses its champions as gladiators. Consider it a compliment." },
    { who: "heather", text: "Ooh, but fancy columns! Okay, I'll admit it. This one's nice." },
    { who: "witch", text: "The Shield of Victory is the grand prize of the Emperor's Games. But no stranger enters the Colosseum without earning the city's favor first." },
    { who: null, text: "A great CRACK echoes overhead. The city's aqueduct splits open, and water starts gushing down into the street.", do: "shake" },
    { who: "witch", text: "There's your chance! The water's already flowing. Turn the stone channels and build it a path to the fountain before it spills and floods the plaza!" },
  ] },
  "w4-1": { place: "rome-market", lines: [
    { who: null, text: "The fountain sparkles back to life, and the crowd cheers. A grateful senator presses an invitation into Heather's wing. But between her and the Colosseum lies the busiest market in Rome." },
    { who: "heather", text: "Excuse me! Pardon me! Official champion coming through!" },
    { who: "witch", text: "Steer through the gaps between the stalls, and don't knock over a single pot. Romans take their pottery very seriously." },
  ] },
  "w4-2": { place: "colosseum-gates", lines: [
    { who: null, text: "At the Colosseum gates, a frantic armor-smith is outfitting the contestants. Trumpets blare. The games are about to begin." },
    { who: "heather", text: "Do they have armor in cockatiel size?" },
    { who: "witch", text: "They do now. Drag every piece onto the right spot on the stand and suit up before the horn sounds!" },
  ] },
  "w4-3": { place: "hippodrome", lines: [
    { who: null, text: "Heather marches into the thundering Hippodrome, helmet plume bobbing, and climbs into a tiny bird-drawn chariot. The rival racers sneer at her." },
    { who: "heather", text: "Laugh it up. Let's see what this thing can do." },
    { who: "witch", text: "Steer around the marble pillars, grab the golden boost strips, and leave every rival in your dust!" },
  ] },
  "w4-4": { place: "colosseum", lines: [
    { who: null, text: "Heather blazes across the finish line first! The crowd goes wild, and the Emperor raises the gleaming Shield of Victory… then lowers it, smiling, and snaps his fingers.", do: "shake" },
    { who: null, text: "The arena floor slides open. Out of the darkness prowls a lion carved from white marble, with a bird's beak where its nose should be, its stone eyes glowing." },
    { who: "witch", text: "One last test! Stand in front of a pillar, and when the lion charges, dodge at the very last second so it crashes!" },
  ] },
  "w4-b": { place: "colosseum", lines: [
    { who: null, text: "The marble lion slams into a pillar and bursts apart in a shower of stone chips. But the Emperor isn't finished. He raises his hand, and the great gates swing open.", do: "shake" },
    { who: null, text: "The ground trembles with every step. An enormous war elephant in a horned bronze helmet lumbers into the sand and trumpets a blast that shakes the stands." },
    { who: "heather", text: "Is that an ELEPHANT wearing a HORNED HELMET?! Who keeps giving these people ideas?!" },
    { who: "witch", text: "Dodge its charges and its stomps! When it gets dizzy, strike!" },
  ] },
  "w4-5": { place: "colosseum", lines: [
    { who: null, text: "The war elephant sits down with a dazed little trumpet, and the whole Colosseum erupts. The Emperor himself steps down and places the gleaming Shield of Victory in Heather's wings.", do: "artifact" },
    { who: "heather", text: "Are you not entertained?!" },
    { who: "witch", text: "…Did you just quote a gladiator movie in Ancient Rome?" },
    { who: "heather", text: "I've been saving that one. Let me have this." },
    { who: null, text: "An imperial purple rift opens and pulls her home.", do: "home" },
  ] },

  // ---------- LEVEL 5: PREHISTORIC WORLD ----------
  "w5-0": { place: "prehistoric", title: "Prehistoric World", lines: [
    { who: null, text: "Heather steps out into a steaming jungle. Giant shadows sweep overhead, the ground shudders with distant footsteps, and a volcano on the horizon belches black smoke. The witch's projection appears.", do: "arrive" },
    { who: null, text: "A puff of jungle steam swirls around her, and when it clears…", do: "outfit" },
    { who: "heather", text: "A whole DINOSAUR suit?! Teeth, tail, tiny arms, the works. I went so far back in time, I turned into one." },
    { who: "witch", text: "In this timeline, that is high fashion." },
    { who: "heather", text: "And please tell me those are just really, really big birds." },
    { who: "witch", text: "Dinosaurs. Dragonspresso's ancient ancestors rule this timeline. The Primal Amber Egg rests in a nest at the top of that volcano." },
    { who: "heather", text: "The volcano. The angry, smoking volcano. Cool. Cool cool cool." },
    { who: "witch", text: "First, down through the jungle canopy. Glide through the gaps in the treetops, and mind the snapping flytraps. Some of those plants are hungrier than the dinosaurs." },
  ] },
  "w5-1": { place: "tarpit", lines: [
    { who: null, text: "Heather reaches the edge of a bubbling tar pit. In the middle, a family of baby Stegosauruses are stuck fast, crying for their mother." },
    { who: "heather", text: "Aw, no. Hang on, little guys! I'm coming!" },
    { who: "witch", text: "Throw flat stones into the glowing spots to build them a bridge. Drag back, aim, and let go. Gently!" },
  ] },
  "w5-2": { place: "lava", lines: [
    { who: null, text: "The babies scramble to safety, and their enormous mother lowers her head to Heather in thanks. She carries Heather up the foothills to a roaring river of molten lava." },
    { who: "heather", text: "Thanks, big mama. Uh… I don't suppose you swim in lava?" },
    { who: "witch", text: "That's as far as she can go. Leap across the magma stones, and don't linger. They sink the moment you land!" },
  ] },
  "w5-3": { place: "volcano", lines: [
    { who: null, text: "At the volcano's rim, curled around a glowing egg of amber, sleeps a Pterodactyl. Every snore sends a puff of ash into the air." },
    { who: "heather", text: "Shhh… easy does it… nobody panic…" },
    { who: "witch", text: "Drag the egg along the narrow path out of the nest. Steady, Heather. Touch the sides and the noise will wake it." },
  ] },
  "w5-4": { place: "volcano", lines: [
    { who: null, text: "Heather eases the egg free. For one perfect second, everything is quiet. Then the volcano ERUPTS.", do: "shake" },
    { who: null, text: "Lava rockets into the sky, and up the ridge, roaring over the blast, charges a strange, blocky T-Rex, all hard square corners, with its eyes locked on the egg under Heather's wing." },
    { who: "witch", text: "RUN! Left foot, right foot, as fast as you can! Jump the lava rocks, and don't look back!" },
  ] },
  "w5-b": { place: "prehistoric", lines: [
    { who: null, text: "At the foot of the slope, a jungle-amber rift flickers into view. Heather sprints for it, and the T-Rex leaps clean over her head and lands in front of the rift with an earth-shaking ROAR.", do: "shake" },
    { who: "heather", text: "Okay, big guy. Looks like it's you or me." },
    { who: "witch", text: "Dodge its charges and stomps, and strike whenever it's dazed!" },
  ] },
  "w5-5": { place: "prehistoric", lines: [
    { who: null, text: "The T-Rex wobbles, blinks at the stars spinning around its head, and flops over into a very sleepy heap. Heather tucks the Primal Amber Egg safely under her wing.", do: "artifact" },
    { who: "heather", text: "Witch? Five artifacts. That's halfway." },
    { who: "witch", text: "Halfway. But the timelines are fading faster than I thought. Whatever is coming, it's in a hurry." },
    { who: "heather", text: "Then so are we." },
    { who: null, text: "Heather dives into the jungle-amber rift, and home.", do: "home" },
  ] },

  // ---------- LEVEL 6: FROZEN WORLD ----------
  "w6-0": { place: "frozen", title: "Frozen World", lines: [
    { who: null, text: "A howling blizzard. Towering glaciers. And inside the clear blue ice, dozens of furry, bird-faced beasts, frozen mid-roar, their eyes wide open. The witch's projection flickers, weaker than before.", do: "arrive" },
    { who: null, text: "Frost races up her feathers, and in a swirl of snow, the timeline wraps her up.", do: "outfit" },
    { who: "heather", text: "I'm… inside an ICE CUBE?! The timeline froze me SOLID! FINALLY dressed for the weather, and it's THIS?!" },
    { who: "heather", text: "M-m-my beak is still fr-freezing. And please, PLEASE tell me those monsters stay frozen." },
    { who: "witch", text: "Mostly. As long as you're quiet. The Frostfire Core is sealed in the ice citadel up ahead." },
    { who: "heather", text: "'Mostly.' I hate 'mostly.'" },
    { who: "witch", text: "First, the frozen lake. Once you start sliding, you won't stop until you hit a rock. Plan every slide, or the ice will crack beneath you." },
  ] },
  "w6-1": { place: "snow-slope", lines: [
    { who: null, text: "Heather reaches the slope below the citadel. Above her, the snow gives a deep, ominous CRACK, and the whole mountainside starts to move.", do: "shake" },
    { who: "heather", text: "Why does EVERY world try to bury me?!" },
    { who: "witch", text: "Avalanche! Weave between the pines and snowdrifts and don't stop until you reach the citadel!" },
  ] },
  "w6-2": { place: "icecave", lines: [
    { who: null, text: "Inside, the ice caverns are utterly silent. Frozen monsters line the walls on every side. And blocking the inner door: a frost-lock of hanging icicles." },
    { who: "witch", text: "The lock answers to music. Tap each icicle right as its snowflake reaches the line. A note out of time is too loud, and you don't want to wake the neighbors." },
    { who: "heather", text: "No pressure. Just a recital for monsters." },
  ] },
  "w6-3": { place: "icecave", lines: [
    { who: null, text: "The door melts away. In the central chamber, the Frostfire Core burns inside a glacier, red and gold through the blue, surrounded by the cages of the biggest monsters yet." },
    { who: "witch", text: "Chip a path through the ice to the Core. But never, ever touch the red cracked ice near the cages." },
  ] },
  "w6-4": { place: "icecave", lines: [
    { who: null, text: "Heather pulls the warm Frostfire Core free. For a moment, there's only the gentle crackle of its heat.", do: "shake" },
    { who: null, text: "Then a long crack zigzags across the biggest glacier on the wall, and with a deafening ROAR, the Abominable Snow-Monster bursts free." },
    { who: "heather", text: "I KNEW it! I KNEW they wouldn't stay frozen!" },
    { who: "witch", text: "Run! Use the Core's heat to melt the snow walls ahead of you, and get out of there!" },
  ] },
  "w6-b": { place: "frozen", lines: [
    { who: null, text: "The ice-blue rift glows at the edge of the glacier. Heather is almost there when the Snow-Monster smashes through the last wall of snow and plants itself in her way.", do: "shake" },
    { who: "heather", text: "You again?! Fine. Let's settle this." },
    { who: "witch", text: "Dodge its icy breath and the falling icicles! Strike when it gets dizzy!" },
  ] },
  "w6-5": { place: "frozen", lines: [
    { who: null, text: "The Snow-Monster slumps into a snowdrift, snoring like a blizzard. Heather clutches the Frostfire Core close, its warmth seeping into her frozen feathers.", do: "artifact" },
    { who: "witch", text: "Heather… your projection link flickered for a moment back there. I couldn't see you." },
    { who: "heather", text: "Were you worried about me?" },
    { who: "witch", text: "I was worried about the Core." },
    { who: "heather", text: "Sure you were." },
    { who: null, text: "Heather dives through the ice-blue rift, back to the castle.", do: "home" },
  ] },

  // ---------- LEVEL 7: WATER WORLD ----------
  "w7-0": { place: "underwater", title: "Water World", lines: [
    { who: null, text: "Heather steps out of the ocean-turquoise rift and straight into deep, crystal-clear water! Sunlight dances through coral reefs, and the witch's projection bobs along inside a floating air bubble.", do: "arrive" },
    { who: "heather", text: "Blub-blub… HEY! A little warning next time?! Cockatiels are NOT built for deep-sea diving!" },
    { who: null, text: "A swirl of bubbles spins around her, and the timeline does its thing.", do: "outfit" },
    { who: "heather", text: "A BOW TIE and FLIP-FLOPS?! Underwater?! In front of all these FISH?! They're staring! That clownfish is LAUGHING at me!" },
    { who: "witch", text: "You'll fit right in on the beach. Eventually." },
    { who: "witch", text: "The rift dropped you just offshore. The Tidal Pearl is the grand trophy of the Summer Island Festival, up on the beach. You'll have to swim for it." },
    { who: "witch", text: "Weave through the reef, watch out for the clams and jellyfish, and grab every air bubble you can!" },
  ] },
  "w7-1": { place: "underwater", lines: [
    { who: null, text: "Past the reef, the seabed drops away into deep blue. Below lies an old sunken ship, broken in two, its hold glittering with jellyfish and grumpy pufferfish." },
    { who: "heather", text: "The beach is THAT way. And the shipwreck is… in the way. Of course it is." },
    { who: "witch", text: "Straight through it! Hold to swim up, let go to sink. Grab the air bubbles and stay clear of the stingers!" },
  ] },
  "w7-2": { place: "beach", lines: [
    { who: null, text: "Heather bursts up out of the waves and paddles ashore onto warm white sand, where tropical birds in tiny birdkinis lounge under palm umbrellas beside an enormous sandcastle contest." },
    { who: "heather", text: "Now THIS is more my speed. Dry sand, sunshine, no monsters." },
    { who: "witch", text: "Don't get comfortable. To enter the tournament, you need the tallest sandcastle on the beach. Drop each layer square on the last one, before the tide comes in!" },
  ] },
  "w7-3": { place: "beach", lines: [
    { who: null, text: "The judges gasp at her towering sandcastle, and the beach flock invites Heather to the main event: the Birdkini Volleyball Championship." },
    { who: "heather", text: "Alright. Who's ready to get spiked?" },
    { who: "witch", text: "Time your taps as the ball reaches the ring: bump, set, spike! First to seven wins!" },
  ] },
  "w7-4": { place: "beach", lines: [
    { who: null, text: "Heather lands a thundering final spike, and the crowd goes wild! But as she lifts the Tidal Pearl trophy, a giant, grumpy Hermit Crab erupts from the surf and snatches it right out of her wings.", do: "shake" },
    { who: "heather", text: "HEY! Give that back, shell-head!" },
    { who: "witch", text: "Swipe up to throw coconuts! He can hide in his shell, so wait until he's out!" },
  ] },
  "w7-b": { place: "beach", lines: [
    { who: null, text: "BONK! The crab drops the Tidal Pearl and scuttles back into the waves… where something enormous stirs beneath the surface. The sea begins to churn and boil." },
    { who: null, text: "A gigantic Kraken rises out of the ocean, blotting out the sun, its tentacles slithering up the sand toward the pearl.", do: "shake" },
    { who: "heather", text: "Whatever happened to a nice, quiet beach day?!" },
    { who: "witch", text: "The Kraken! Dodge its tentacles and ink, and strike when it's dizzy!" },
  ] },
  "w7-5": { place: "beach", lines: [
    { who: null, text: "The Kraken shudders, sinks back beneath the waves, and the sea goes calm. On the sand, the Tidal Pearl shimmers in the sunset. Heather picks it up.", do: "artifact" },
    { who: null, text: "For a moment, the whole horizon flickers, like a bad picture on an old screen. Then it's normal again." },
    { who: "heather", text: "…Witch. Did you see that? The sky." },
    { who: "witch", text: "I saw it. It's getting closer. We have three artifacts left, and very little time." },
    { who: null, text: "An ocean-turquoise rift opens on the beach and carries her home.", do: "home" },
  ] },

  // ---------- LEVEL 8: CYBER WORLD ----------
  "w8-0": { place: "cyber", title: "Cyber World", lines: [
    { who: null, text: "Heather lands on a rain-slicked rooftop high above a neon city. Hover-cars streak past, and holograms flicker across every tower. The witch's projection appears as a crackling hologram.", do: "arrive" },
    { who: null, text: "Neon light flickers across her feathers like a glitch, and the timeline downloads a new look.", do: "outfit" },
    { who: "heather", text: "I'm GLITCHING! Half of me is lagging three seconds behind the other half. I look like a bad video call. …I kind of love it." },
    { who: "heather", text: "Whoa. And look at all the lights! What year IS this?!" },
    { who: "witch", text: "Far in the future. The Quantum Seed is locked in that central skyscraper's mainframe, guarded by an AI that never sleeps." },
    { who: "witch", text: "First, across the rooftops. Security drones sweep them with searchlights. Creep while they look away, and hide behind the vents when they turn!" },
  ] },
  "w8-1": { place: "cyber-balcony", lines: [
    { who: null, text: "Heather lands on the skyscraper's balcony. Between her and the glass doors, rows of red lasers blink on and off in a rhythm only a computer could love." },
    { who: "witch", text: "Step across one row at a time. Wait for each laser to switch off before you cross it, or every alarm in the building goes off." },
  ] },
  "w8-2": { place: "cyber-shaft", lines: [
    { who: null, text: "Inside, Heather leaps onto a magnetic elevator that rockets up the central shaft. Halfway up, red lights flash, and security drones swarm her from every side." },
    { who: "heather", text: "Incoming! Doesn't ANYONE take the stairs anymore?!" },
    { who: "witch", text: "Aim the elevator's pulse turret! It fires on its own. Just point it at the drones!" },
  ] },
  "w8-3": { place: "vault", lines: [
    { who: null, text: "At the very top, a holographic firewall seals the server vault. Behind it, the Quantum Seed glows, and a countdown starts ticking." },
    { who: "witch", text: "The circuit board's been scrambled. Slide the tiles back into place before the countdown ends!" },
  ] },
  "w8-4": { place: "vault", lines: [
    { who: null, text: "The firewall flickers and dies. But as Heather steps toward the Seed, the ceiling splits, and a giant robotic Falcon Mech drops down in front of her, cannons whirring.", do: "shake" },
    { who: "witch", text: "Bat its plasma bolts right back at it! Swipe toward each one just as it reaches you!" },
  ] },
  "w8-b": { place: "vault", lines: [
    { who: null, text: "The Falcon Mech sparks and powers down. Then every screen in the vault turns red, and on the biggest screen, a bird made of fire glares out: MAINFRAME.", do: "shake" },
    { who: null, text: "\"INTRUDER DETECTED. PROBABILITY OF SURVIVAL: ZERO POINT ZERO ZERO ONE PERCENT. INITIATING DELETION.\"" },
    { who: "heather", text: "Rude. Also, I like those odds." },
    { who: "witch", text: "Dodge its lasers and drones, and hit its core whenever it glitches!" },
  ] },
  "w8-5": { place: "vault", lines: [
    { who: null, text: "MAINFRAME's flames flicker and break into static. \"ERROR… ERROR… THE COCKATIEL… WAS NOT… IN THE PLAN…\" Heather grabs the glowing Quantum Seed.", do: "artifact" },
    { who: "heather", text: "Witch? Your hologram's breaking up. Witch!" },
    { who: "witch", text: "…I'm here. Something tried to reach through the rift while you were fighting. Something cold." },
    { who: "heather", text: "The thing that's coming?" },
    { who: "witch", text: "It knows what we're doing now. Hurry home." },
    { who: null, text: "A neon-magenta rift opens beside the server core and pulls her home.", do: "home" },
  ] },

  // ---------- LEVEL 9: ANOTHER FEATHERHOLD ----------
  "w9-0": { place: "village", title: "Another Featherhold", lines: [
    { who: null, text: "Heather steps out onto a dirt road she knows by heart. The thatched cottages. The bakery. And on the hill, the castle tower tickling the clouds. It's Featherhold. The witch's projection appears.", do: "arrive" },
    { who: null, text: "But the banners are torn. The windows are boarded up. The fields are overgrown. And raccoon bandits patrol the streets with sacks of stolen loot." },
    { who: null, text: "Her feathers turn to rough homespun cloth, her talons sink into muddy boots, and a pitchfork drops into her wing.", do: "outfit" },
    { who: "heather", text: "A tunic, muddy boots and a pitchfork? In my timeline I'm a KNIGHT. Here I'm a farmhand. …Fine. Farmhands can be brave too." },
    { who: "heather", text: "But this is home. And it's all… wrong. What happened here?" },
    { who: "witch", text: "This is another Featherhold, from another timeline. One where no knight ever escaped the dungeon. Nobody stopped Dragonspresso. And when the kingdom fell, the raccoon bandits moved in." },
    { who: "heather", text: "So in this world… there was no me." },
    { who: "witch", text: "There was no you. The bandits stole the Crown of the Realm and locked it in the castle keep. It's the artifact we need." },
    { who: null, text: "In the market square, a familiar white-feathered baker in a flour-dusted apron kneels in the mud, surrounded by his toppled carts, while the bandits laugh." },
    { who: "heather", text: "Baker! It's me, it's Heather! …He doesn't recognize me. Of course he doesn't. He never met me." },
    { who: "witch", text: "Help him anyway. Sort every falling treat onto the right cart, and clear the road!" },
  ] },
  "w9-1": { place: "village", lines: [
    { who: "baker", text: "Thou… thou didst help me? Nobody helpeth anybody anymore. Not since the dragon came." },
    { who: "heather", text: "Well, somebody's starting now." },
    { who: null, text: "Heather marches up the hill to the castle. The drawbridge is raised, and from the battlements, the raccoon bandits jeer and pelt her with acorns." },
    { who: "heather", text: "Lower the bridge, you furry little thieves! That's MY castle! Well. Sort of." },
    { who: "witch", text: "Grab the archery bow! Drag back to aim, and snipe both swinging ropes to drop the drawbridge!" },
  ] },
  "w9-2": { place: "armory", lines: [
    { who: null, text: "The drawbridge slams down. Inside, Heather finds the armory, cold and silent, its forge long dead. In this timeline, the Blacksmith was never set free." },
    { who: null, text: "On the anvil lies the vault key, melted into a lump of iron by the bandits.", do: "shake" },
    { who: "heather", text: "He'd have fixed this in a second. Okay. What would the Blacksmith do?" },
    { who: "witch", text: "Hammer out a new key! Strike every glowing spot on the iron before it cools!" },
  ] },
  "w9-3": { place: "castle-hall", lines: [
    { who: null, text: "The new key turns. Heather pushes open the doors of the great hall, the very hall where, in her world, her friends threw her a feast. Here, raccoon bandits swing from the rafters, flinging the stolen food at her." },
    { who: "heather", text: "Oh, you did NOT just throw a pie in Canariana's great hall." },
    { who: "witch", text: "Dodge the flying food, and tap a bandit to throw an apple right back! Knock their leader off the chandelier!" },
  ] },
  "w9-4": { place: "castle-hall", lines: [
    { who: null, text: "The bandit leader tumbles off the chandelier and surrenders the Crown of the Realm. But as Heather reaches for it, a stone gargoyle from the castle tower cracks open its eyes." },
    { who: null, text: "\"This crown belongs to Featherhold's true protector. None has come in a hundred years. Prove thou art worthy, little knight.\"" },
    { who: "witch", text: "Block his strikes! High, middle or low: match each one before it lands!" },
  ] },
  "w9-b": { place: "courtyard", lines: [
    { who: null, text: "The gargoyle lowers his sword and bows. Behind him, the bandit leader grins and blows a sharp whistle. The roof of the keep rips away, and a shadow falls across the hall.", do: "shake" },
    { who: null, text: "Wings like storm clouds. Eyes like embers. A dragon Heather knows all too well." },
    { who: "heather", text: "Dragonspresso?! But I beat you!" },
    { who: "witch", text: "Not this one. In this timeline, nobody ever did. Show her what she missed! Dodge her fire and her dives, and strike when she's dizzy!" },
  ] },
  "w9-5": { place: "courtyard", lines: [
    { who: null, text: "Dragonspresso crashes into the courtyard, dizzy, and the raccoon bandits scatter in every direction. Heather lifts the Crown of the Realm.", do: "artifact" },
    { who: null, text: "One by one, the villagers creep out of their boarded-up homes. The Baker steps forward, wringing his apron in his wings." },
    { who: "baker", text: "Who… who art thou, brave bird?" },
    { who: "heather", text: "Just a knight. Passing through. Take care of this place for me, okay? It's a good kingdom." },
    { who: "heather", text: "Witch… back there, the gargoyle called me 'little knight.' That's what you called me in the dungeon, the night you set me free." },
    { who: "witch", text: "…It suits you. It always has." },
    { who: "heather", text: "One more artifact. Then whatever's coming, we face it together. Right?" },
    { who: "witch", text: "Together. Now come home, little knight." },
    { who: null, text: "A rustic-gold rift opens in the middle of the square and takes her home.", do: "home" },
  ] },

  // ---------- LEVEL 10: THE VOID ----------
  "w10-0": { place: "void-world", title: "The Void", lines: [
    { who: null, text: "Heather steps through the last rift into nothing at all. No sky. No ground. Just endless, silent dark and one floating chunk of shattered reality beneath her feet. The witch's projection flickers, crackling with static.", do: "arrive" },
    { who: null, text: "The darkness seeps into her feathers, and when it settles, she's wearing it.", do: "outfit" },
    { who: "heather", text: "My feathers… they've gone all dark and purple, like the Void soaked right into them. Either I look amazing, or I'm disappearing. Honestly, hard to tell." },
    { who: "witch", text: "The Void dresses you in itself. Try not to get lost in it." },
    { who: "heather", text: "There's… nothing here. It's completely empty." },
    { who: "witch", text: "The Void, the space between realities. The last artifact, the Heart of the Multiverse, is somewhere in this darkness. My magic can barely reach you here. Stay close to the light." },
    { who: "witch", text: "The debris of dead timelines is drifting toward you. Leap across it, and fast. Those fragments dissolve!" },
  ] },
  "w10-1": { place: "void-bridge", lines: [
    { who: null, text: "Heather lands on a silent obsidian bridge. The darkness around her moves. Whispers. And then she sees them: the shadows of every foe she has ever faced, circling closer." },
    { who: "heather", text: "Get out of my head! I already beat every one of you!" },
    { who: "witch", text: "They're only echoes! Drag your light through the dark, and banish each one while it's in the light!" },
  ] },
  "w10-2": { place: "void-lock", lines: [
    { who: null, text: "As the last echo fades, a great cosmic lock rises out of the dark: nine empty sockets, pulsing in time with the nine artifacts waiting back at the castle." },
    { who: "witch", text: "Align the timeline frequencies. Turn each ring until its gap lines up with the beam, and the gate will open." },
  ] },
  "w10-3": { place: "void-light", lines: [
    { who: null, text: "The gate dissolves into starlight. A narrow path of pure light winds toward the blinding Heart of the Multiverse… and from the abyss below, giant tendrils of shadow begin to rise.", do: "shake" },
    { who: "witch", text: "The Void itself is fighting you! Dash past the tendrils, and watch the glow on the floor: that's where the next one will slam!" },
  ] },
  "w10-4": { place: "void-light", lines: [
    { who: null, text: "Heather throws herself onto the central dais and grabs the Heart of the Multiverse. A shockwave rips through the Void, and a colossal shadow-bird of grey smoke rises to tower over her: an avatar of the thing that's coming.", do: "entity" },
    { who: "heather", text: "Hands OFF! This belongs to Featherhold!" },
    { who: "witch", text: "Channel all ten artifacts at once, Heather! Push its darkness back with everything you've got!" },
  ] },
  "w10-b": { place: "void-light", lines: [
    { who: null, text: "The avatar staggers back into the dark… then splits the darkness open and returns, bigger than before, blocking the only path back to the rift.", do: "entity" },
    { who: "heather", text: "Not happening. I'm going home, and I'm taking this with me!" },
    { who: "witch", text: "Dodge everything it throws at you! When it flickers, strike!" },
  ] },
  "w10-5": { place: "void-light", lines: [
    { who: null, text: "With a blinding flash of light, the avatar is blown apart, and Heather holds the Heart of the Multiverse high above her head.", do: "artifact" },
    { who: null, text: "Behind her, the Void begins to collapse in on itself. She runs, and leaps, and blasts back through the pitch-black rift a split second before it slams shut.", do: "home" },
  ] },

  // ---------- EPILOGUE & FINALE: THE BATTLE AT THE END OF ALL THINGS ----------
  "f-0": { place: "hall", title: "The Battle at the End of All Things", lines: [
    { who: null, text: "Back in the Castle at the End of All Things, all ten pedestals blaze with light. Beams of energy pour from the ten artifacts into the heart of the hall, forming a radiant shield around Heather and the Ancient Witch.", do: "converge" },
    { who: "heather", text: "Every pedestal is full. Ten artifacts. Ten timelines. And an absolutely unbelievable amount of sand in my feathers." },
    { who: "witch", text: "You actually did it, Heather. In all the endings I ever saw… I never once saw this." },
    { who: "heather", text: "Was that… pride? From you? Should I sit down?" },
    { who: null, text: "BOOM. A crack splits the great stained-glass window from top to bottom. Outside, the galaxies begin to go dark, one by one, swallowed by an approaching wall of perfect, pitch-black nothing.", do: "shake" },
    { who: "heather", text: "What's happening?! The stars are going OUT!" },
    { who: "witch", text: "It's here. The timelines just ran out." },
    { who: null, text: "Beyond the glass, a colossal whirlpool of perfect darkness opens in the sky, a hole punched through everything, swallowing the last stars as it turns toward the castle, and the small bird inside it.", do: "entity" },
    { who: "entity", text: "Ten little sparks in an ocean of ash. Did you truly believe shiny trinkets could stop the end of everything?" },
    { who: "heather", text: "Hey! I worked really hard for those shiny trinkets! Do you have ANY idea how many monsters I had to punch?!" },
    { who: "entity", text: "Every world ends, little bird. I am simply… the ending." },
    { who: "witch", text: "Stand ready, Heather! He's breaking through!" },
    { who: null, text: "With a deafening CRASH, the window explodes inward. Shadows flood the hall, tearing the floor apart into floating stone platforms above a swirling void.", do: "shatter" },
    { who: "entity", text: "Your timelines are mine. Your little bird is mine. And now… everything fades to black." },
    { who: "witch", text: "I'm channeling the artifacts into your wing-shield! Hold the line, Heather, and send his shadows right back at him!" },
  ] },
  "f-1": { place: "finale", lines: [
    { who: null, text: "Three deflected blasts slam into the Entity, driving it back with a deep, rumbling roar. Furious, its whirling darkness lashes the castle floor, and jagged rifts to all ten timelines tear open across the hall.", do: "shake" },
    { who: "heather", text: "Whoa! Watch the floor! Egypt, Rome, the Void… everything's bleeding together!" },
    { who: "entity", text: "If I cannot have this universe… I will tear every timeline apart until nothing remains!" },
    { who: null, text: "And out of every rift, the monsters of all ten timelines begin clawing their way into the castle: mummies, kings, mechs, dragons and worse.", do: "rifts" },
    { who: "heather", text: "Oh no you don't. I already beat all of you once!" },
    { who: "witch", text: "Seal the rifts before they get through, Heather! Slash straight across each one!" },
  ] },
  "f-1b": { place: "finale", lines: [
    { who: null, text: "Heather slashes the last rift shut. The Entity lets out a roar so furious that the whole castle shakes to its foundations.", do: "shake" },
    { who: null, text: "Gravity warps. Chunks of pyramids, cyber-towers, icebergs and Colosseum stones are ripped loose and whirl through the air around the Entity's swirling core.", do: "rifts" },
    { who: "entity", text: "Then I will swallow them all. Every world. Every star. Every last feather." },
    { who: "witch", text: "He's pulling the multiverse into himself! Leap across the debris and strike his core before he swallows the castle!" },
  ] },
  "f-1c": { place: "finale", lines: [
    { who: null, text: "Heather leaps to the highest platform and strikes the Entity's glowing core with a mighty wing-slash, blasting it back in a shower of dark sparks.", do: "flash" },
    { who: "entity", text: "Impossible! You think one little bird can stand against EVERY world at once?" },
    { who: null, text: "The Entity hurls the ten timelines at Heather, one after another: sandstorms, slime, mirrors, chariots, lava, blizzards, waves, lasers, arrows and pure darkness, faster and faster.", do: "shake" },
    { who: "witch", text: "Keep your head, Heather! You've beaten every one of those worlds! Whatever each one throws at you, answer it!" },
  ] },
  "f-2": { place: "finale", lines: [
    { who: null, text: "The last world shatters against Heather's wing. The Entity staggers, cracks of white light spreading across its shadowy form… then it swells to twice its size, gathering every scrap of darkness for one final blast.", do: "entity" },
    { who: "entity", text: "ENOUGH! If I fall… I take this little cockatiel with me!" },
    { who: "heather", text: "Uh, witch?! Little help?! My shield's out of juice!" },
    { who: null, text: "The Ancient Witch looks at the darkness gathering at the heart of the Entity. Then at Heather. Then down at her own plain, powerless hands. And a calm, sad smile crosses her face." },
    { who: "witch", text: "You asked me why you should trust me, Heather. You asked how I could ever repay my debt." },
    { who: "heather", text: "Wait… what are you doing? Witch? Don't you dare!" },
    { who: "witch", text: "I told you I'd seen every ending. Millions of them. In all those millions… there was only ever one where you survived." },
    { who: "heather", text: "No. No, we said TOGETHER! You promised!" },
    { who: null, text: "The Ancient Witch raises her arms. All ten artifacts tear free of their pedestals and pour their blinding light into her, and her old magic blazes back to life for one final, brilliant second.", do: "absorb" },
    { who: "witch", text: "Forgive me for the cages, little knight. Fly true." },
    { who: "witch", text: "I can't hold him back alone. But then… you never once went into a timeline alone, did you?" },
    { who: null, text: "Every ounce of her magic, every year of her long, long life, pours out of her in a blazing golden storm that bursts through the broken window and races out across the multiverse.", do: "call" },
    { who: "witch", text: "One last spell, little knight. A call. To every friend you ever made." },
    { who: null, text: "Then she turns and lays her hand on Heather's wing. Lightning crackles across her feathers, a storm of pure light that wraps her from crest to talon.", do: "outfit", outfit: "guardian-heather" },
    { who: "heather", text: "Witch… what is this? I feel like I could hold up the sky." },
    { who: "witch", text: "My last gift. The Multiverse Guardian. It was always meant to be yours." },
    { who: null, text: "The witch's glow flickers. She is fading, thinner and thinner, like morning mist." },
    { who: "heather", text: "No. No, no, no. Stay. Please. We said together!" },
    { who: "witch", text: "We are together. Look around you." },
    { who: null, text: "She smiles one last time, and then she's gone. Her empty cloak drifts to the floor, and a single glowing feather floats down beside it.", do: "cloak" },
    { who: "entity", text: "Alone at last, little bird.", do: "entity" },
    { who: null, text: "Then, all around Heather, the air rips open. One portal. Then five. Then dozens, in every color of every timeline, spinning open around her in a ring.", do: "portals" },
    { who: "ally", ally: "tutankhawk", text: "The Boy-King of the Sands answers the call!" },
    { who: "ally", ally: "squawkenstein", text: "Ghost on duty! I brought the BIG blaster!" },
    { who: "ally", ally: "rehtaeh", text: "!ereh m'I …Sorry. I'm HERE!" },
    { who: "ally", ally: "julius-seedser", text: "Rome stands with you, Heather! No charge. …Seven percent." },
    { who: "ally", ally: "archie-opteryx", text: "STOMP STOMP! The triceratops is here! …It's me. In the suit." },
    { who: "ally", ally: "sir-waddlesworth", text: "Madam. I have slid all this way to be dignified at this monster." },
    { who: "ally", ally: "pelicanna", text: "Lifeguard's on duty, hon! Nobody drowns in darkness on my watch!" },
    { who: "ally", ally: "chirp-exe", text: "FRIEND.EXE HAS ARRIVED. DELETING ENTITY: 0 PERCENT… LOADING…" },
    { who: "ally", ally: "rebel-canariana", text: "The resistance fights for you, knight. In every timeline." },
    { who: "ally", ally: "twinkle", text: "I found you, Heather! And I'm not fading out now!" },
    { who: null, text: "A blazing pink portal splits the air, and six figures stride out in perfect formation, capes snapping: the Super BIRDSSEED members!", do: "portals" },
    { who: "ally", ally: "secret:bs-birda", text: "Earthly and divine. And right on time." },
    { who: "ally", ally: "secret:bs-birdgan", text: "That evil eye can see your soul, Entity. It is NOT impressed." },
    { who: "ally", ally: "secret:bs-birdyella", text: "Some say I'm from Atlantis. Today, I'm from wherever you need me." },
    { who: "ally", ally: "secret:bs-birdchae", text: "Torches lit. Let's light this place up!" },
    { who: "ally", ally: "secret:bs-birdon", text: "Fresh off Birdatus, and ready to rumble!" },
    { who: "ally", ally: "secret:bs-birdphia", text: "I was on hiatus. This seemed important." },
    { who: null, text: "One more portal flares blue behind them, and four more heroes tumble out in a heap: the Fantastic Flock!", do: "portals" },
    { who: "ally", ally: "secret:bs-invisibird", text: "You can't see me. That's kind of the whole point." },
    { who: "ally", ally: "secret:bs-birdly-torch", text: "Somebody order a little more light in here?" },
    { who: "ally", ally: "secret:bs-stretchtastic", text: "I can reach anywhere. Even the End of All Things." },
    { who: "ally", ally: "secret:bs-the-rock", text: "Rock solid. Ready to roll." },
    { who: "heather", text: "You came. You all came. …She called you. With the very last of her magic, she called you." },
    { who: "entity", text: "Insects. More insects. I will put out every one of you." },
    { who: "heather", text: "No. You're going to meet every one of them." },
    { who: null, text: "Heather rises into the air at the heart of the hall, lightning crackling from her wings. Around her, every friend she ever made forms a great roaring circle, spinning faster and faster, a hurricane of feathers and light.", do: "circle" },
    { who: "heather", text: "BIRDS… FLOCKSEMBLE!!!", do: "flocksemble" },
  ] },
  "f-3": { place: "hall", title: "A New Dawn", lines: [
    { who: null, text: "Every friend from every timeline strikes at once. The Entity's core cracks, and splits, and with a silent, blinding flash of pure starlight, it is gone.", do: "flash" },
    { who: null, text: "As the light fades, the galaxies and the colorful timelines return outside the castle window, brighter than they have ever been.", do: "dawn" },
    { who: null, text: "One by one, her friends step back through their portals, each with a wave, a bow or a very loud goodbye, until the great hall is quiet again." },
    { who: null, text: "Heather lands softly beside the empty cloak, and nudges the glowing feather with her beak. It is still warm.", do: "cloak" },
    { who: "heather", text: "You saw this ending all along, didn't you? And you stayed anyway." },
    { who: "heather", text: "You really did keep your word. Even if you were a pain in the tail feathers." },
    { who: null, text: "A warm, familiar golden rift opens beside her. Through it lies the sunny courtyard of Featherhold, where Princess Canariana, the Blacksmith, the Baker and the Haunted Knight are still waiting, right where she was taken.", do: "featherhold" },
    { who: null, text: "Heather tucks the glowing feather beneath her wing. She looks back one last time at the quiet castle at the end of all things, gives a deep, respectful knight's bow, and steps through the rift toward home.", do: "home" },
  ] },
  "f-4": { place: "featherhold", title: "Home", lines: [
    { who: null, text: "A golden rift tears open above the feast in the great hall of Featherhold, and one small, dusty, very tired cockatiel tumbles out of it… straight into the pudding.", do: "land" },
    { who: "canariana", text: "HEATHER?! You're back! You vanished right in the middle of my toast!" },
    { who: "heather", text: "I'm… home? I'm HOME! How long was I gone?! Months? Years?!" },
    { who: "blacksmith", text: "About a minute. Your pudding's not even cold. Well. It was, before you sat in it." },
    { who: "heather", text: "A MINUTE?! I saved ten timelines! I fought a sphinx! I wore FLIP-FLOPS! I punched the end of everything right in its stupid face!" },
    { who: "baker", text: "…Has somebody been at the cider?" },
    { who: "knight", text: "Ooooh, I believe her. Nobody makes up flip-flops with a bow tie." },
    { who: null, text: "Heather laughs until she cries, and then just cries a little, and her friends pile in around her in one big, warm, crumb-covered hug." },
    { who: "heather", text: "I missed you all. Every single second of that very, very long minute." },
    { who: null, text: "The feast goes on long into the night. One by one her friends drift off to bed, until only Heather is left in the great hall, watching the last embers of the fire, the glowing feather tucked beneath her wing.", do: "night" },
    { who: "heather", text: "You'd have hated this party, you know. Far too much cheer. Not nearly enough cages." },
    { who: null, text: "The candles gutter out. An icy wind sweeps through the hall, and the feather begins to glow brighter… and brighter… and BRIGHTER…" },
    { who: "witch", text: "BOOOOOOOOO!", do: "ghost" },
    { who: "heather", text: "AAAAAAAAAAH!!! W-WITCH?! You're… you're SEE-THROUGH!" },
    { who: "witch", text: "Ha! Oh, that never gets old. You should have seen your face, little knight." },
    { who: "heather", text: "You're DEAD! I cried! I did a whole respectful bow and everything!" },
    { who: "witch", text: "It was a lovely bow. But did you truly think a little thing like the end of everything could get rid of me?" },
    { who: "heather", text: "So… you're staying? For real?" },
    { who: "witch", text: "I poured the last of my magic into that feather. Wherever it goes, I go. I'll always be with you, Heather. Every timeline. Every adventure. Every single silly game." },
    { who: "witch", text: "And if you ever get stuck… well. Perhaps I'll pop in with a hint. Now and then. When I feel like it." },
    { who: "heather", text: "Fine. But please don't do the BOO thing again." },
    { who: "witch", text: "Oh, I am absolutely doing the BOO thing again." },
    { who: "narrator", text: "And so the timelines were mended, the multiverse was saved, and the Ancient Witch's debt was paid in full, all thanks to Heather, the bravest little knight in every world. And she never flew alone again." },
    { who: null, text: "THE END", do: "theend" },
  ] },
};

// ---------- the friend Heather meets in each timeline (PackData TIMELINE_FRIENDS) ----------
// Each one turns up in the timeline's first tale (`meet`, just before the witch's first
// instructions), has a word to say before games 3 and 5 and the boss (`say`, just before
// each tale's last line), and stays behind when Heather goes home (`bye`, before the rift).
// They speak as "friend": whichever friend the tale's timeline has. (meetAt / byeAt: how many
// lines from the end they come in, where the default, 1, would cut into something.)
const FRIEND_LINES = {
  1: {
    meetAt: 4,
    meet: [
      { who: null, text: "A little budgie in an enormous striped headdress pops up from behind a dune, spitting out sand.", do: "friend" },
      { who: "friend", text: "HALT! Who dares wear the royal headdress without permission from the Boy-King of the Sands?!" },
      { who: "heather", text: "The timeline dressed me. Take it up with management." },
      { who: "friend", text: "…Fine. You may be my royal bodyguard. That pyramid is my family's, and I'm not allowed in on my own. Mummy issues." },
      { who: "heather", text: "You and me both, your majesty. Stick close." },
    ],
    say: {
      2: "My great-great-great-grandfather built this floor. He was a VERY annoying man.",
      4: "That's Great-Uncle Ramses! He's been grumpy for four thousand years. RUN!",
      b: "The Sphinx! It always asks a riddle first. …It's skipping the riddle.",
    },
    bye: [
      { who: "friend", text: "You're leaving? But you're the best bodyguard I ever had! You're the ONLY bodyguard I ever had!" },
      { who: "heather", text: "Somebody's got to stay and rule this place. Keep the Sphinx in line, your majesty." },
      { who: "friend", text: "I shall carve you into every wall in Egypt! …Small. In the corner. But there!" },
    ],
  },
  2: {
    meet: [
      { who: null, text: "Something swoops out of an alley: a pitch-black ghost with glowing eyeholes, hugging an enormous blaster.", do: "friend" },
      { who: "friend", text: "FREEZE, MONSTER! …Oh. You're a bird. Sorry. Hard to tell in this city." },
      { who: "heather", text: "Says the ghost with a ray gun." },
      { who: "friend", text: "I'm a ghost who hunts monsters. Long story. Mostly about a curse and a VERY good sale on blasters." },
      { who: "heather", text: "Honestly? Not the weirdest thing today. Want to come along, partner?" },
    ],
    say: {
      2: "I'd float through the pipes for you, but the blaster doesn't fit. And I'm NOT leaving the blaster.",
      4: "Bone music! As a ghost, I have opinions about bones. Mostly: keep yours on the inside.",
      b: "The Monster King! I've been hunting him for a hundred years. Mostly from behind this wall. Get him!",
    },
    bye: [
      { who: "friend", text: "You're going home? I'll stay. Somebody has to keep the monsters in line now the King's gone." },
      { who: "heather", text: "Happy hunting, partner." },
      { who: "friend", text: "BOO! …That means goodbye, where I come from." },
    ],
  },
  3: {
    meetAt: 3,
    meet: [
      { who: null, text: "One of the mirrors ripples, and a bird steps out of it: a budgie whose colors are all flipped inside out, bright green where she should be blue.", do: "friend" },
      { who: "friend", text: "!olleH …Sorry. Hello! I live on the other side of the glass. Everything's backward over there, including me." },
      { who: "heather", text: "Your colors are flipped too! …Wait. So are mine." },
      { who: "friend", text: "Welcome to the Mirror Dimension! Everyone's inverted here. Stick with me, I know the way." },
    ],
    say: {
      2: "Tip from a local: the ceiling's just the floor having a bad day.",
      4: "That's not you! That's your dark reflection. Whatever she does, do the opposite!",
      b: "She's every bad mood you've ever had, Heather. And you've survived every single one of those.",
    },
    bye: [
      { who: "friend", text: "I have to stay. Somebody has to keep the mirrors honest." },
      { who: "heather", text: "Will I ever see you again?" },
      { who: "friend", text: "Wave at any mirror. I'll be the one waving back the wrong way." },
    ],
  },
  4: {
    meetAt: 2,
    meet: [
      { who: null, text: "A little orange songbird in a gladiator's helmet three sizes too big marches out of the crowd, the plume bobbing over his eyes.", do: "friend" },
      { who: "friend", text: "A fellow gladiator! At last! I am the smallest gladiator in Rome, and the loudest. And I need a champion!" },
      { who: "heather", text: "For what? The world's tiniest sword fight?" },
      { who: "friend", text: "I came, I saw, I… couldn't see, the helmet fell over my eyes. No! For the Emperor's Games! I'll be your manager. Ten percent." },
      { who: "heather", text: "Five." },
      { who: "friend", text: "Seven, and I carry the snacks. Deal!" },
    ],
    say: {
      2: "Careful with your helmet! Mine was my uncle Pompeius's. A very small, very brave bird.",
      4: "Et tu, lion?! Who brings a MARBLE lion to a perfectly nice gladiator fight?!",
      b: "An ELEPHANT?! That was NOT in the contract! Seven percent is not enough for this!",
    },
    bye: [
      { who: "friend", text: "Rome will sing of you, Heather! I'll write the songs myself. Mostly about me, but you'll be in the chorus." },
      { who: "heather", text: "You're not coming?" },
      { who: "friend", text: "Somebody has to run for Emperor! Vote for me: a breadstick in every beak!" },
    ],
  },
  5: {
    meet: [
      { who: null, text: "Something stomps out of the ferns: a little budgie zipped into a triceratops costume, three foam horns wobbling.", do: "friend" },
      { who: "friend", text: "RAWR! …Did that work? Are you scared? I'm a fearsome triceratops!" },
      { who: "heather", text: "You're a budgie in a dinosaur suit." },
      { who: "friend", text: "SHHH! In this suit, the dinosaurs think I'm one of them! …Nice suit, by the way. Come on, I'll show you the way up the volcano!" },
    ],
    say: {
      2: "I'd carry you over the lava, but this suit melts. Ask me how I know.",
      4: "RUN! I'll stomp! Stomping is like running, but louder!",
      b: "Great-Aunt Rexie gets really cranky before breakfast. And YOU look like breakfast!",
    },
    bye: [
      { who: null, text: "A herd of real triceratops wanders up and nuzzles the little budgie's foam horns." },
      { who: "friend", text: "They think I'm one of them! The herd ADOPTED me! I'm staying!" },
      { who: "heather", text: "Look after them, little horns. And don't let anyone eat you." },
    ],
  },
  6: {
    meet: [
      { who: null, text: "A block of ice slides across the glacier and bonks into Heather's feet. Frozen inside it, a very polite budgie tries to bow.", do: "friend" },
      { who: "friend", text: "Mmf. At your service, madam. Do forgive the entrance. I appear to be an ice cube." },
      { who: "heather", text: "How are you TALKING in there?" },
      { who: "friend", text: "Very carefully, madam. I know the way to the citadel. If you'd be so kind as to push. Quietly. Very, very quietly." },
    ],
    say: {
      2: "Gentle taps, madam. I sneezed in here once. I slid for three days.",
      4: "Madam, push faster! Sliding is not dignified, but neither is being eaten!",
      b: "Good heavens. I shall slide into its toes. You do the hitting part.",
    },
    bye: [
      { who: "friend", text: "This is where we part, madam. Someone must keep the monsters company now the ice is thawing. I shall read them poetry." },
      { who: "heather", text: "That's either really sweet or really scary." },
      { who: "friend", text: "Both, madam. Always both. Do mind the ice on your way out." },
    ],
  },
  7: {
    meetAt: 2,
    meet: [
      { who: null, text: "A budgie in a bright blue birdkini dives in after her, hooks her by the wing, and tows her up onto a rock.", do: "friend" },
      { who: "friend", text: "LIFEGUARD ON DUTY! You okay, hon? You were sinking like a rock. Which, to be fair, cockatiels kind of do." },
      { who: "heather", text: "I was… handling it." },
      { who: "friend", text: "Sure you were! You're entering the festival? Fabulous! I'll be your coach. This birdkini has pockets. Snacks AND a first-aid kit." },
    ],
    say: {
      2: "Sandcastles are all about the base, hon. Like friendships. And snacks.",
      4: "That crab owes me money! GET HIM!",
      b: "Okay, THAT is above my pay grade. Lifeguard's off duty. Coach says: hit it in the face!",
    },
    bye: [
      { who: "friend", text: "Go save the world, hon! I've got a whole beach to watch. And a clownfish to have a word with." },
      { who: "heather", text: "Thanks for fishing me out, coach." },
      { who: "friend", text: "Anytime! Wear a life jacket next time. Over the bow tie. It's a look!" },
    ],
  },
  8: {
    meet: [
      { who: null, text: "A little budgie flickers out of a drainpipe, glitching in and out like a bad signal, half of her a few pixels to the left.", do: "friend" },
      { who: "friend", text: "HELLO. I AM A FRIEND.EXE. VERSION 0.9. I AM 99 PERCENT BIRD AND 1 PERCENT BUGS." },
      { who: "heather", text: "Hi, little glitch. You're adorable. Are you going to sell me out to the giant evil computer?" },
      { who: "friend", text: "NEGATIVE. MAINFRAME DELETED MY FRIENDS. I WOULD LIKE TO DELETE MAINFRAME. WOULD YOU LIKE TO BE FRIENDS? Y/N" },
      { who: "heather", text: "Y. Definitely Y." },
    ],
    say: {
      2: "I HAVE CALCULATED OUR ODDS OF SUCCESS. I HAVE DECIDED NOT TO TELL YOU.",
      4: "A FALCON MECH. ITS SOFTWARE IS VERY OLD. LIKE YOUR JOKES.",
      b: "MAINFRAME. YOU DELETED MY FRIENDS. NOW MY FRIEND WILL DELETE YOU.",
    },
    bye: [
      { who: "friend", text: "SYSTEM REPORT: CITY FREE. FRIENDS RESTORED FROM BACKUP. HAPPINESS: 100 PERCENT." },
      { who: "heather", text: "You're staying?" },
      { who: "friend", text: "SOMEONE MUST RUN THE CITY NOW. I WILL BE A GOOD MAINFRAME. GOODBYE, HEATHER. SAVING YOU TO MY FAVORITES." },
    ],
  },
  9: {
    byeAt: 5,
    meet: [
      { who: null, text: "A sheaf of wheat comes flying off a rooftop and knocks a bandit flat. Up there stands a little budgie in a peasant's tunic, another bundle of wheat under her wing.", do: "friend" },
      { who: "friend", text: "Back off, bandits! …And you. Pitchfork. Who are you, and why do you fight like a knight?" },
      { who: "heather", text: "Canariana?! It's me! It's… oh. Right. You've never met me either." },
      { who: "friend", text: "I was a princess, once. Now I lead the resistance. Whoever you are, you fight like you mean it. Help me take back my castle?" },
      { who: "heather", text: "Your Highness. It would be an honor. Again." },
    ],
    say: {
      2: "The keep's key was melted down years ago. Forge us a new one. I'll keep watch.",
      4: "The gargoyle is honor-bound to guard the keep. Win his respect, and he'll let us pass.",
      b: "Dragonspresso. She's burned this kingdom for years, and nobody's ever beaten her. …Then again, nobody's ever been you.",
    },
    bye: [
      { who: "friend", text: "Heather. Whoever you are, wherever you're from… thank you. I'll rebuild this kingdom. A better one." },
      { who: "heather", text: "I know you will. You did it in my timeline too." },
      { who: "friend", text: "Then I'm glad she has you. Go on, knight. I'll take it from here." },
    ],
  },
  10: {
    meet: [
      { who: null, text: "In the endless dark, something flickers: a pale little budgie, faded almost to nothing, her feathers the color of the Void itself.", do: "friend" },
      { who: "friend", text: "Oh! Oh! Somebody's HERE! I'm the last bird left in the Void! Everyone else faded away!" },
      { who: "heather", text: "Hi there. I'm Heather. Can you show me the way?" },
      { who: "friend", text: "I can try! I'm a bit see-through. But I'm braver than I look!" },
    ],
    say: {
      2: "The rings hum when they're close! Hmmmm. Hmmmm! …Sorry, that was me.",
      4: "I'm right beside you, Heather! Every little bit helps!",
      b: "That's the thing that faded everyone away! I'm scared… but I'm staying!",
    },
    bye: [
      { who: "friend", text: "Go, Heather! I'll stay. Somebody has to be here when the Void fills back up with color!" },
      { who: "heather", text: "No! It's collapsing!" },
      { who: "friend", text: "Then it's the perfect time to be brave. Bye, Heather! Don't fade on me!" },
    ],
  },
};
for (const [n, f] of Object.entries(FRIEND_LINES)) {
  const before = (id, lines, fromEnd = 1) => { const t = TALES[id].lines; t.splice(t.length - fromEnd, 0, ...lines); };
  before(`w${n}-0`, f.meet, f.meetAt);
  for (const [k, text] of Object.entries(f.say)) before(`w${n}-${k}`, [{ who: "friend", text }]);
  before(`w${n}-5`, f.bye, f.byeAt);
}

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
export const WHISPERS_AFTER = ["(Only the wind… and, somewhere, a cackle.)", "(The glowing feather flickers. Was that a wink?)", "(A cold breeze, a faint \"BOO\", and nothing there.)"];
