# Falling Feathers

**Falling Feathers** is a collection of twelve original bird-themed games built with Phaser 3 + Vite. Every game is laid out for a phone screen and played with touch (it's headed for iOS). The 390×844 layout is drawn at the screen's real pixel density (up to 3×), so text and lines stay sharp on retina screens (`src/game/ui/HiDpi.js`). Scenes still lay things out, and read taps, in 390×844 coordinates.

The app opens on a **title screen**: "Falling Feathers", with "With Happy Heather" underneath in a script font (Pacifico), Heather bobbing, feathers drifting down, and three buttons: **▶ Play** (opens the game menu), **⚡ Quick shuffle** (random games back to back) and **⚙ Settings**. Every so often (at a random moment 8–20 seconds apart), Heather suddenly flickers into a **red-filtered angry Heather** for about 2 seconds, "Happy" turns into a red **HATEFUL** in the scary font, and the music turns scary. Then everything switches back as if nothing happened. **Supporters** also see "Happy" fade into a pink, glowing **Grateful** (Pacifico) for about 3 seconds every 7–15 seconds. The game menu has a **‹ Title** button to go back.

**Every screen change** (opening a game, going home, Try again, Next level…) plays a **falling-feathers transition**: a flurry of pastel feathers tumbles down, the screen switches behind them, and they fall away. It's in `src/game/ui/FeatherTransition.js`, and `src/main.js` routes every scene change through it, so new screens get it automatically.

The **game menu** has a **tab for each of the twelve games**, in two rows of six along the top (a big 46px icon + name). The selected tab opens that game's page: a big logo and its name, a **Birdscription** (what the game's about, with the odd bird pun), **Modes & options** (board size, level, bird, mode or draw; or the best score for games without options), a big **▶ Play** button with **⚡ Quick** beside it (a quick game of just that game), and a short **Rules** section. **Swipe left or right on the page** to flip to the next or previous game (it wraps around and slides across); the yellow **‹ ›** arrows beside the logo do the same and nudge now and then to show the cards swipe. The last game you opened is remembered. **⚡ Quick game: every game** is at the bottom, and **⚙ Settings** is top-right. The page and tabs are a darker shade of the rotating background, with a black outline. It's all in `src/game/scenes/HomeScene.js`; each game's blurb, options and rules are in its `GAMES` entry there.

**Story and star birds:** each game's page opens with a story line ("Help Canariana Grande build a nest.", "Help Maysilee fly back to Heather.", "Help Herbie collect seeds.", "Help Wednesday make a tasty snack.", "Find Espresso.", "Help TreeTrunks avoid going back in the cage."…). Heather sits big at the bottom as if she's the one playing, and the game's star bird watches, big and perched right on the board (`src/game/ui/Players.js`): Canariana on Nest Building's board, Herbie on top of Seed Rush's, Wednesday inside Bubble Bird Pop's bottom corner. A bird that's on the board never also watches or sits at the bottom: no bottom Heather in Birddoku, Preening, Flocking, Cage Round Up or Retreat (she's the safe spot there), no watching TreeTrunks in Color Flock, and in Bubble Bird Pop whoever isn't at the launcher sits out (Wednesday watches while Heather launches; once a Wednesday launches, Heather sits at the bottom). In Seed Rush and Nest Building the star bird also hops down onto every match for a second, as if taking the seeds or the nest material. Retreat and House Tour have no watcher, because Maysilee is the one running and Espresso is the one hiding. The game page scrolls inside its panel when it doesn't all fit.

The games:
- **Nesting:** the main game, described in detail below. Tapping it opens the bird difficulty picker.
- **Birddoku:** a bird region puzzle. The square board is split into as many irregular, connected pastel-colored regions as it has rows. Place one Heather in **every row, every column and every color region**, and no two birds can touch, not even diagonally. Board size is set on the home screen (6×6 up to 10×10; `BIRDDOKU_SIZES` in `src/game/ui/Settings.js`), and the palette has 12 pastels, plenty for one color per region. Every puzzle is generated fresh with **exactly one solution**. Touching regions never use look-alike colors (two pinks, two greens, two blues), so the borders stay easy to see. The controls match Preening: **double-tap** to place a bird, and **tap or swipe** to X squares out. After each correct bird, the rest of its row, column and color region and the 8 squares around it are **auto-crossed**: lighter X's that are locked. A wrong bird costs one of **3 hearts** and leaves a permanent red X. About a third of puzzles (`SINGLE_SQUARE_CHANCE` in `src/game/logic/Birddoku.js`) have **one color that's a single square**, so only one bird can go there: a free first clue. No bird is ever placed for you. Small dots around the board fill in as each row and column gets its bird, and a pill shows how many birds are placed. All screens share a slowly rotating pastel background (sage, sky blue, lilac, mint, peach, periwinkle).
- **Preening:** a logic puzzle. Board size is set on the home screen (7×7 to 12×12). Put exactly one bird next to each cage: up, down, left or right. The numbers along the rows and columns say how many birds go in each line, and no two birds can touch, not even diagonally.
  - **Double-tap** a square to place a bird. **Single-tap** to X a square out, and tap it again to undo the X.
  - **Swipe** across squares to X them all out. Start a swipe on one of your X's to erase instead. These X's are never permanent.
  - **Auto-cross:** squares the rules rule out are crossed off automatically, shown as lighter X's that are locked and won't take a bird. That covers squares with no cage beside them (from the start), the 8 squares around each bird, and the rest of any row or column that already has all its birds.
  - You get **3 hearts**. A bird in the wrong square costs a heart, brings up angry Heather, and leaves a permanent bold red X. Losing all 3 hearts ends the game and shows where the birds belonged.
  - A row or column number turns green once its line has all its birds.
  - The board squares are a darker shade of the current background, like the home screen cards, with black lines between them. Seed Rush, Flocking, Bubble Bird Pop and Nest Building boards follow the same rule (`followBackdrop` + `tone` in `src/game/ui/Backdrop.js`), Retreat's house is tinted a light version of the background, Color Flock's sky is the background colour itself, and Birditaire's shaving-strewn table is a darker shade of it too.
  - The art is in `public/assets/images/pairing/`: the bird is `heather.png` (made from `new heather.png`), the cage is `cage.png`, and the wrong-guess flash is `heather-angry.png` (made from `angry heather.png`, at 512×512 so it stays sharp when shown large). All have transparent backgrounds and were trimmed and centered from the originals in `art/pairing/`. The bird and cage are 256×256. Every puzzle is generated so that it **can be solved with logic alone, without guessing**: the game only keeps a puzzle if its own deduction-only solver can finish it, which also guarantees there is exactly one answer.

- **Cage Round Up:** a one-button flying game. Tap to flap Heather upward while gravity pulls her down, and she tilts with her speed. Fly through the gaps between the wooden perches (an upright stick with a crossbar, like the perches in a bird cage) and into her open cage at the end of the level, over a panning sky-and-hills background (`art/roundup/background.png`). A progress bar shows how far she is from home. It has four bird levels, like Nest Building, and each is faster, has narrower gaps and has more branches than the last:

  | Bird | Level | Hearts | Branches | Extra |
  |---|---|---|---|---|
  | Parakeet | Easy | 3 | 10 | |
  | Conure | Normal | 2 | 14 | |
  | Cockatiel | Hard | 1 | 18 | |
  | Macaw | Hardcore | none | 22 | gusts of wind push Heather up or down, gaps bob up and down, and a flurry of leaves blows across the screen |

  Hitting a branch, the ground or the ceiling, or missing the cage, costs a heart. Angry Heather appears in the corner, bigger with every heart lost, without dimming or blocking the game, Heather pops back up and blinks while she can't be hurt, and the perch she hit is cleared away (a missed cage comes around again). Crashing with no hearts left ends the run with the hateful Heather jumpscare, then **Try again**. Every gap she clears plays the screech and pops up a star in the current background color. Reaching the cage shows "Home Sweet Home!" with the next bird. Pick the bird on its home screen card. Every feel setting is a named constant in `TUNING` and `LEVELS` at the top of `src/game/logic/CageRoundUp.js`. 

- **Seed Rush:** a match-3 puzzle on a cozy wooden bird-feeding board (8×8). Swap two neighboring treats by dragging one onto the other, or by tapping one and then the other, to line up 3 or more of the same kind horizontally or vertically. A swap that doesn't make a match bounces back without using a move. Matches pop in a burst of seed hulls, the treats above fall, new ones drop in from the top, and any new lines clear too. Each round of a cascade is worth more (20 points per treat × the round).
  - **The treats** are drawn in code: striped sunflower seed, golden millet spray, pumpkin seed, safflower seed, dried cranberry and peanut half.
  - **Specials:** 4 in a line makes a **Line Shredder**, which clears its whole row (from a horizontal line) or column (from a vertical one) when it's matched. 5 in a line, or an L or T shape, makes a **Seed Bomb**, which clears the 3×3 area around it. Specials caught in another special's blast go off too.
  - **Levels:** 1–3, with targets of 3,500, 5,000 and 7,000 points within 25 moves. They were tuned with simulated players: random swapping wins Level 1 about 60% of the time, while always taking the best-scoring swap wins Level 3 about 2 times in 3. If no move is possible, the board shuffles.
  - **Sound:** synthesized chirps (higher for longer cascades), pops, a zap for shredders and a boom for bombs, with a 🔊/🔇 toggle in the game.
  - Pick the level on its card or under the board. Winning shows **Level Complete!** with **Next Level**, and running out of moves brings the hateful Heather jumpscare, then **Try again**. A swap that doesn't match gets the small, non-blocking angry Heather. The rules are in `src/game/logic/SeedRush.js` and the art in `src/game/ui/SeedArt.js`. It uses a drawn placeholder icon until you add one to `art/Icons/`.

- **Bubble Bird Pop:** a bubble shooter. Fruit orbs hang from a branch in a staggered (honeycomb) grid. Heather sits on her perch at the bottom. Move the pointer, or drag a finger, to aim along a dotted line that shows the shot's bounces off the side walls and where it will land. Release or click to shoot. The fruit snaps into the grid, and 3 or more touching fruits of the same kind pop (10 points each). Any fruit left hanging with no connection to the branch falls off for double points (20 each).
  - **The fruits** are all bird-safe and drawn in code. Each has its own shape as well as its color, so they can be told apart without color: blueberry (round, with a crown), strawberry (heart with seeds and leaves), banana slice (cream disc, seed star), kiwi slice (green ring of black seeds), mango cube (scored golden square) and dragonfruit (magenta with green scales and a speckled middle).
  - **Next fruit:** shown beside Heather. Tap it to swap it with the loaded fruit. Heather only loads fruits that are still on the branch.
  - **The branch drops:** after 6 shots in a row without a pop, the whole cluster moves down one row, with the small angry Heather. The HUD counts down to the next drop.
  - **Win** by clearing every fruit. **Lose** by running out of shots (35) or letting a fruit cross the dashed danger perch. Losing brings the hateful Heather jumpscare, then **Try again**.
  - **Levels:** 1 (5 rows, 4 fruits), 2 (6 rows, 5 fruits) and 3 (6 rows, all 6 fruits). With simulated players, a good player clears Level 1 every time, Level 2 about 70% of the time and Level 3 about 40%.
  - **Sound:** chirps, pops and wall-bounce ticks, with a 🔊/🔇 toggle. The rules are in `src/game/logic/BubbleBirdPop.js` and the art in `src/game/ui/FruitArt.js`. It uses a drawn icon until you add one to `art/Icons/`.

- **Birditaire:** Klondike solitaire on a pine-shaving table with a perch-wood frame, laid out for a phone screen like the other games. There are 7 tableau columns (1 to 7 cards, top card face up), a stock and waste, and 4 foundations that build up from Ace to King by suit.
  - **The suits and cards:** the cards are cockatiel photo cards in four colors. Tableau columns build down, and a card can go on any other color but never its own (so an Orange 9 can go on a Yellow 10; classic Klondike only alternates red and black), and only a King, or a run led by one, can go into an empty column. The originals (1080×1920) live in `art/birditaire/cards/<color>/` (`dark/`, `light/`, `orange/`, `yellow/`, each with `ace.png` … `king.png`). The two jokers in `art/birditaire/cards/jokers/` aren't used, because Klondike has no jokers. The game loads 180×320 copies from `public/assets/images/birditaire/<color>/`. `src/game/ui/CardArt.js` rounds their corners and adds a rank badge (A, 2–10, J, Q, K) in the suit's color, so the cards stay readable when they overlap.
  - **Moving cards:** drag a card or a face-up run onto a column or foundation, and it slides back if the move isn't allowed. Or tap (or double-tap) a card to send it to the best spot: its foundation if it can go there, otherwise a column. Tap the stock to draw, and tap the empty stock (↻) to turn the waste back over (as many times as you like). In Draw-3 the three cards fan out, and only the top one can be played. The top card of a foundation can be dragged back down onto a column.
  - **Toolbar:** **↶ Undo** (any number of moves), **💡 Hint** (rings the card to move in yellow and its destination in green, preferring moves that uncover a face-down card), **Draw 1 / Draw 3** (switching mid-game deals again, after asking) and **New Deal**.
  - **Auto-Complete:** as soon as every tableau card is face up, the rest of the cards play themselves up to the foundations, drawing through the stock if needed. Then the cards bounce off the table in a celebration, with the screech, a synthesized bird trill and "You Win!".
  - **Moves, time and score** are shown at the top. Scoring: +5 for waste to column, +10 for anything to a foundation, +5 for turning a card face up, −15 for taking a card back off a foundation, and −100 for turning the waste over in Draw-1 (−20 in Draw-3), following the classic Windows scoring. The score never drops below 0.
  - **Dead ends:** if no useful move is left anywhere, not even among the cards still in the stock, "No moves left" appears with **↶ Undo** or **Give up**. Giving up brings the hateful Heather jumpscare, and **Try again** deals a new game.
  - **Sound:** soft synthesized card slides, with a 🔊/🔇 toggle. The rules are in `src/game/logic/Birditaire.js`.

- **Retreat:** a side-scrolling runner. Maysilee runs right through a cozy house (wallpaper, a window, sofa and plants scroll past at different speeds) while a giant hand chases him from the left. **Jump** with the Jump button, a tap on the room or a swipe up. Hold it longer to jump higher; there's a little coyote time and a jump pressed just before landing still counts. **Duck** with the Duck button or a swipe down (held), which makes his hitbox smaller.
  - **Obstacles:** on the floor to jump over are water dishes, rolling toy balls, book stacks and cords. Hanging down to duck under are pendant lamps, coffee-table edges and curtains. They're spaced so there's always time to react, and the house speeds up the further she gets.
  - **The hand:** clipping anything costs one of her 3 feathers, and the hand lunges closer, with the small angry Heather and a shake. Running clean lets her pull ahead again. When the hand is close the screen edge glows red and she chirps in alarm. Losing all 3 feathers means the hand catches her: "Caught!", then the hateful Heather jumpscare and **Try again**.
  - **Modes** (picked on the home card; the game starts straight in that mode): **Story Run**, which ends with Heather waiting on top of the bookshelf at 1,500 m with a progress bar (reaching it gives the screech, a bird trill and "Safe in the Sanctuary!"), and **Endless**, which keeps your best distance. Quick games use the Story Run.
  - **Sound:** footsteps, wing flaps and warning chirps, with a 🔊/🔇 toggle. With simulated players, an accurate one always finishes the Story Run, and one whose timing wobbles by ±0.08 s finishes about 80% of the time. The rules and feel settings (`TUNING`) are in `src/game/logic/Retreat.js` and the art in `src/game/ui/RetreatArt.js`.

- **Flocking:** a visual-tracking shell game on a Sudoku-style grid (no row or column labels). Every cell has a bush. Each round has three phases:
  - **Reveal:** birds fly in and hop into their bushes.
  - **Shuffle:** pairs of bushes swap places along curved paths. From round 4, several pairs swap at once.
  - **Guess:** tap the bushes the birds are in.

  A right pick pops the bird out in a burst of colored feathers with a chirp. An empty pick shakes the bush, shows an empty nest, costs one of 3 hearts and gets the small angry Heather. Losing all 3 hearts brings the hateful Heather jumpscare, then **Try again**.
  - **Rounds:** 3×3 for rounds 1–3, 4×4 for 4–6, then 5×5. The bird count grows from 1 to 2 on Easy and Normal (up to 4 on Hard), and the swaps get more numerous and faster. Clearing round 10 wins ("The Whole Flock Found!").
  - **Streak** counts perfect rounds in a row, and the best one shows on the home card. The bushes keep a fixed logical id while they move, so where each bird ends up is always exact. The rules are in `src/game/logic/Flocking.js`.

- **Color Flock:** timed floor-drop survival. TreeTrunks stands on an 8×8 floor of colored tiles floating over drifting clouds. There are six colors, and each has its own pattern, so they can be told apart without color: red dots, blue stripes, yellow checks, green waves, purple stars and orange diamonds. Tap a tile to hop there. You have to move every wave: the tile you're on is never safe in the next one.
  - **Each wave:** a target color and a big countdown appear at the top. When it hits 0.0 s, every tile that isn't that color shakes and falls into the clouds. If Heather is standing on one, she flutters in surprise and falls, then comes the hateful Heather jumpscare and **Try again**. There are no walls, either: walking off the edge of the floor (or getting blown off by a gust) drops her into the clouds the same way. The safe tiles stay, the fallen ones pop back with fresh colors, and the next wave starts.
  - **Getting harder:** waves 1–3 have 10 seconds and plenty of safe tiles. Waves 4–6 have fewer safe tiles, plus wind gusts that nudge her. From wave 7 the timer shrinks by a second each wave, down to 5 seconds, and the safe tiles come in small, scattered clusters. Surviving wave 12 wins ("Still Standing!"). The best wave shows on the home card.
  - **Sound:** a tick-tock countdown, a chime for each new color, a whoosh as the floor drops and a happy chirp when she survives, with a 🔊/🔇 toggle. The rules are in `src/game/logic/ColorFlock.js`. A simulated player that walks to the nearest safe tile survives all 12 waves.

- **House Tour:** find Espresso! A hidden-object hunt in an original pastel cutaway dollhouse with six themed rooms, all drawn in code. The back door also hands out the secret Sabrina Espresso (once):
  - mint kitchen: retro fridge, teapot, window herbs
  - blush living room: velvet sofa, a staircase with a banister, framed art
  - lavender music studio: guitar, records, mic stand, amp
  - sky-blue bedroom: canopy bed, vanity mirror, pillows
  - yellow attic loft (built into the roof, under the chimney): an old trunk, hatbox, rafters and posts, fairy lights, a round window with a flower box
  - peach sunroom: hanging ferns, birdbath, cushioned bench, and a mint back door

  A little bird hides in one room each round, tucked behind real furniture or leaves: the house is drawn in two layers and the bird sits between them, peeking over a sofa, out from behind a post or up from the birdbath. No painted-on patches. Tap a room to zoom into it for 4 seconds, with **🔍 Zoom Out Now** to leave early. The wide sunroom zooms into the half you tapped. Press and hold on the bird to catch it: it hops out chirping, and you score 100 plus 10 for every second left. Each round has a 45-second timer. You have **3 hearts** (♥ under the timer): you pick by **pressing and holding** (about half a second, with a filling ring), so quick taps (like tapping out of a room) are always safe. A held pick on furniture that isn't hiding the bird costs a heart, with angry Heather; one on empty wall just puffs. Running out of time or hearts brings the hateful Heather jumpscare. Find the bird in all 8 rounds to win.
  - **The back door** (easter egg): tap the sunroom's back door and the screen dims to "oh i leave quite a birdpression, five tweets to be exact" in the title screen's script font (Pacifico), in the sky blue of the *Espresso* single cover (`#86b5e6`). The game pauses; tap to go back to playing. It only opens once per match; after that the door is just a door. The House Tour rules on the home screen end with "Never enter through the back door."
  - **Getting harder:** the bird gets smaller, more tucked away and closer to the room's colors. In rounds 1–3 a soft rustle plays when you zoom into the right room. From round 4 the bird flies to another room after 3 zooms that miss it.
  - The rules (rooms, hiding spots, timers) are in `src/game/logic/HouseTour.js`. The best score shows on the home card.

- **Names:** Canariana is called **Canariana Grande** wherever a sentence or label names her (`birdName` / `BIRD_DISPLAY` in `src/game/logic/Collection.js`). Unlockable names (looks, duos like "Heather and Canariana", eggs) keep the short name, and so do ids and saves.
- **Birdination:** a spotlight bird-identification quiz. Red velvet curtains part on a pitch-black stage, and a narrow, soft-edged spotlight shows one part of a bird for 5 seconds. The part is random each round, picked from wherever the bird's picture actually has paint (about 1 round in 5 it's the bird's signature feature), so it isn't the same spot every time. After the reveal, the next bird comes on by itself after 5 seconds (a countdown shows), with no button to press. The spotlight slowly widens and drifts a little the longer you wait, and each new bird gets a smaller spotlight than the last, so the quiz gets harder as it goes. Pick the species from 4 buttons. One round each game is a **pet bird look** you have unlocked (uncommon, rare or legendary; rarer looks come up less often: uncommon 6, rare 3, legendary 1; `pickPetRounds` in `src/game/logic/Birdination.js`). You have to name the **exact look** ("Espresso · Double Shot"), and the wrong answers are other looks of the same bird when there are enough. The faster you answer, the more points (100 plus up to 150 for speed), plus a streak bonus for answers in a row.
  - After each answer the whole bird is lit up, with its name, the feature that was spotlit and a fun fact. A wrong pick or running out of time costs one of 3 hearts, with the small angry Heather. Losing all 3 brings the hateful Heather jumpscare. Name all 12 birds to win ("Bird Expert!").
  - **The 67 birds,** all drawn in code with exact spotlight focal points: the first 20 in `src/game/ui/BirdArt.js`, the rest in `src/game/ui/BirdArtMore.js` (most small birds are built from one shared `songbird()` shape in `src/game/ui/BirdArtKit.js`). PNG copies of every one, 300×300, are in `art/birds/<id>.png`:
    - Cockatiel: yellow crest & orange cheek patch
    - Blue Jay: barred blue-and-black wing
    - Toco Toucan: huge orange beak
    - Flamingo: bent black-tipped pink bill
    - Snowy Owl: golden eyes & speckled white face
    - Budgerigar: wavy black-and-yellow back bars
    - Northern Cardinal: red crest & black face mask
    - Atlantic Puffin: striped triangular beak
    - Peacock: iridescent tail eye-spot
    - Emperor Penguin: golden-yellow neck patch
    - Ruby-throated Hummingbird: glittering red throat
    - Bald Eagle: white head & hooked yellow beak
    - Rainbow Lorikeet: violet-blue head & red beak
    - African Grey Parrot: bright red tail
    - Common Raven: heavy black bill & shaggy throat
    - Canada Goose: black neck & white chin strap
    - Chicken: red comb & wattles
    - Mallard: glossy green head & yellow bill
    - Rock Pigeon: iridescent green-and-purple neck
    - Mourning Dove: black spots on tan wings
    - American Robin: orange-red breast
    - House Sparrow: black bib & grey crown
    - American Goldfinch: black wings with white bars
    - Northern Mockingbird: white wing patches
    - Red-headed Woodpecker: all-red head
    - American Crow: fan-shaped glossy black tail
    - Carolina Wren: white eyebrow stripe
    - Great Blue Heron: black head plume & dagger bill
    - Wild Turkey: bare blue head & red wattle
    - Peregrine Falcon: dark 'moustache' helmet
    - Barn Owl: heart-shaped white face
    - Great Horned Owl: feathery ear tufts
    - Red-tailed Hawk: brick-red tail
    - Harris's Hawk: chestnut shoulders
    - Eastern Bluebird: sky-blue back & rusty breast
    - Common Loon: checkered black-and-white back
    - Eurasian Magpie: long green-blue tail
    - Andean Condor: fluffy white neck ruff
    - White Stork: long red bill
    - Emu: blue-grey neck & shaggy body
    - Ostrich: black body with white plumes
    - Rockhopper Penguin: spiky yellow eyebrow crest
    - Adélie Penguin: white eye-ring
    - Scarlet Macaw: red, yellow & blue wings
    - Shoebill: huge shoe-shaped bill
    - Sulphur-crested Cockatoo: swept-forward yellow crest
    - Blue-footed Booby: bright blue feet
    - Ring-necked Pheasant: red face & white neck ring
    - Great Hornbill: yellow casque on top of the bill
    - Secretarybird: quill-like black crest
    - Tawny Frogmouth: wide, frog-like mouth
    - Superb Lyrebird: lyre-shaped tail
    - European Nightjar: bark-like camouflage
    - Greater Bird-of-Paradise: golden flank plumes
    - Bleeding-heart Dove: red patch on a white breast
    - Common Potoo: huge yellow eyes
    - Kiwi: long thin bill
    - Diamond Dove: red eye-ring
    - Mute Swan: orange bill with a black knob
    - Hoatzin: spiky crest & blue face
    - Sun Conure: sunny orange face & yellow body
    - Indian Ringneck: black-and-rose neck ring
    - Peach-faced Lovebird: rosy peach faces
    - Quaker Parrot: grey scalloped bib
    - Canary: bright lemon-yellow feathers
    - Zebra Finch: orange cheek & red beak
    - European Starling: white-speckled shiny feathers
  - The bird data (names, focal points, facts) and the rules are in `src/game/logic/Birdination.js`. The best score shows on the home card.

Every screen has a big **‹ Home** button (and games with sound have a big 🔊/🔇 button beside it, sized for thumbs). If you'd lose progress, it asks first.

**Difficulty (every game):** every game has a difficulty choice on its home page, named after birds like Nest Building's: **Parakeet / Conure / Cockatiel / Macaw** (easy → hardest; shared helpers in `src/game/logic/Difficulty.js`, each remembered in settings). Birddoku and Preening pick a board size instead, and Birditaire Draw-1 or Draw-3. Every game opens straight from its page (Nest Building no longer has its own menu screen). Seed Rush and Bubble Bird Pop keep their own levels, now named Parakeet–Macaw. **Macaw is hardcore** in every game that didn't already have one: one life and no mistakes (Seed Rush: one invalid swap ends it; Bubble Bird Pop: no aim line, and the branch dropping ends it). Flocking's board grows with difficulty (3×3 / 4×4 / 5×5 / 6×6), like Nest Building's.
- **Retreat:** 4 / 3 / 2 feathers, and the house scrolls at 0.85× / 1× / 1.2× speed. The Story/Endless choice is on the home page too.
- **Flocking:** Easy has fewer, slower swaps; Hard has more, faster ones. Easy and Normal hide at most 2 birds; Hard builds up to 4. Every bird always moves: each shuffle swaps a bird's bush, and no bird ends where it started.
- **Color Flock:** +3 s per wave and gentler wind on Easy; −2 s (never under 4 s) and stronger wind on Hard.
- **House Tour:** 60 / 45 / 30 s per round, and a zoom lasts 5 / 4 / 3 s.
- **Birdination:** the spotlight lasts 7 / 5 / 3.5 s.
Harder levels count as a higher tier, so they pay more ★.

The game icons come from `art/Icons/`, resized to 256×256 with transparent rounded corners in `public/assets/images/icons/`.

**⚙ Settings** (on the title screen and below the menu's cards) opens a panel with:
- **Sound effects** on/off: the screech, hiss and scream.
- **Music** on/off: an original, gentle background tune generated live in code (`src/game/ui/Music.js`), so it has no licensing questions. It has soft chords, a quiet bass and a wandering bell-like melody over a C–Am–F–G loop at 80 BPM. **When she turns hateful** (the losing jumpscare, the easter egg and the title screen's angry flash), it turns scary: a low, detuned drone on a tritone with a trembling volume and a sweeping filter, a heartbeat, and the odd eerie high clash. It goes back to normal when she's gone.
- **Background color:** 20 pastels plus ↻ rotate, the default, which cycles through all of them. The background changes live behind the panel. The cards and the Preening board are darkened to the same brightness whatever the color, so white text stays readable.

All settings are remembered on the device.

**⚡ Quick game:**
- **From the title screen or the game menu:** jumps straight into a random level of any of the games. When a level ends, win or lose, **Next level** shuffles to another game, never the same one twice in a row. Birddoku and Preening use the sizes chosen on the home screen.
- **From Nest's bird picker:** the same idea, but Nest only, with a random bird difficulty each level.
- **⚡ on each game card:** shuffles just that game: a random bird each level for Nest Building, a random board size each level for Birddoku (6×6–10×10) and Preening (7×7–12×12), or a random bird each level for Cage Round Up. Birditaire starts a fresh deal.

**Right and wrong moves (every game):** a right move plays the screech sound. A wrong move dims the screen, pops up an over-exposed, red-tinted angry Heather, plays the hiss sound and shakes the screen. A right move is a correctly placed bird (Preening and Birddoku) or a matched combo (Nest). A wrong move is a bird in the wrong square, or a combo dropped on the board where it doesn't match. The shared code is in `src/game/ui/Feedback.js`.

**Points and the Aviary (every game):** every game pays into one shared wallet of ★ points, saved on the device. In-game scores aren't comparable (Nest Building tops out at 25–100, Seed Rush runs into the thousands), so the wallet doesn't add them up. Only **wins** pay, by difficulty and by how cleanly you played:
  - **Base:** 75 + 25 per difficulty tier above the first (75–150 ★). Nest Building and Cage Round Up birds are tiers 1–4, Seed Rush and Bubble Bird Pop levels 1–3, Birddoku sizes 6×6–10×10 and Preening sizes 7×7–12×12 map onto 1–4, Birditaire Draw-1/Draw-3 are 2/3, and the rest are 2.
  - **Accuracy:** a **perfect game** (no mistakes) pays **1.5×** the base; each mistake takes 0.3× off, down to 0.3×. So the easiest win pays 113 ★ perfect, then 90, 68, 45, and at least 23; the hardest pays up to 225 ★. A perfect game also gets a celebration: a big "★ Perfect game! ★" banner with a line of praise ("Not a feather out of place!", "Simply tweet-perfect!"…), a burst of pastel feathers and a chime, and the Aviary keeps count of your perfect games.
  - **What counts as a mistake:** a lost heart (Birddoku, Preening, Cage Round Up, Flocking, House Tour, Birdination), a lost feather (Retreat), a combo dropped in the wrong spot (Nest Building), a swap that doesn't match (Seed Rush), a branch drop from 6 shots without a pop (Bubble Bird Pop), or a card dropped on a pile where it isn't allowed (Birditaire; a drag that just slides back, or a tap with nowhere to go, is free). Color Flock has no lives, so any win there is perfect.
  - **Losing pays nothing.** Retreat's Endless pays a Story Run win once you reach 1,500 m.

Each play pays only once, and every win dialog shows what it paid, e.g. "Perfect! +113 ★" or "+90 ★ (1 mistake)". **🐦 Aviary** (home screen, bottom right, with your balance) is your bird collection, sorted into **tiers**:
  - **Common:** all 67 drawn Birdination birds.
  - **Uncommon, Rare, Legendary:** your pet birds and their skins (Heather, Canariana, Wednesday, Herbie, Maysilee, TreeTrunks, Espresso, plus Pearl, Puffin and Butterfly). The originals live in `Unlockable Skins/Uncommon/`, `Rare/`, `Legendary/` and `Secret/`, named `Bird - Skin Name.png` (e.g. `Espresso - Witchspresso.png`, `Heather - Hexther.png`); the game shows just the skin name, and a name ending in `!` is shown with `?!` (file names can't hold `?`). Each bird's plain default is an uncommon named just the bird (`Heather - Heather.png`, `Espresso - Espresso.png`…); it's used whenever the game needs "that bird" before you've picked one. Renaming a picture changes its id, so add the old → new ids to `SKIN_RENAMES` in `src/game/ui/Points.js` (owned birds then move over once per device), and copies are remade whenever their timestamp differs from the original's. **After adding or changing pictures, run `npm run skins`**: it makes 512px copies in `src/assets/skins/` (the 2000px originals are far too big for a phone), and `src/game/ui/PetArt.js` picks those up at build time, so there's no list to edit. A `Canariana/Golden.png` subfolder or a numbered `Heather 5.png` also work, but every picture so far has its own name.
  - **Secret:** never in any egg; earned by doing things (below). A locked secret gives no hints. Once you own one, its card shows its description (Sabrina Espresso's: "Espresso knows a way in that isn't the front door…"). A secret's picture is matched by file name in `Unlockable Skins/Secret/` (see `SECRETS` for the names). Secrets marked `placeholder` are in the game with a stand-in picture until theirs is added; other secrets without a picture stay hidden.
  - **The screen:** tabs along the top (All, Common, Uncommon, Rare, Legendary, Secret, each with how many you have) and the collection underneath in tier sections, scrolling (drag, flick or mouse wheel; a drag never counts as a tap). Non-common cards have a border in their tier's color. Locked birds are silhouettes. Tapping an owned bird shows its fact, or for pet birds which games you can play as it. **🪺 Cage** (top right) shows your birds flying around a big cage; tap a bird and press **🪺 Put in my cage** to choose who's in it (until you pick any, every bird you own is).
  - **Three eggs** (bottom of the Aviary). A repeat shows ×2, ×3… on the card, and counts toward the repeat tally. Repeats give nothing back, except every **3rd copy** of a bird (3, 6, 9…), which refunds **150 ★** (`REPEAT_REFUND` in `src/game/logic/Wallet.js`). Tiers with no birds yet are skipped and their share is spread over the rest, and the confirm dialog shows the real odds:

    | Egg | Price | Common | Uncommon | Rare | Legendary |
    |---|---|---|---|---|---|
    | 🥚 Speckled | 300 ★ | 80% | 16.5% | 3.5% | never |
    | 🌟 Golden | 900 ★ | 45% | 35% | 19% | 1% |
    | 🌈 Rainbow | 2,000 ★ | 10% | 35% | 50% | 5% |

    Eggs are bought in **packs of 1, 3 or 5** and go to **🥚 The Incubator** (the Aviary's last tab). There you can see each egg's odds, hatch one, or **hatch them all back to back**.
  - **Bird eggs** (one per pet bird, never sold): they hatch only that bird's pictures, uncommon to legendary (never secrets), at 55% / 33% / 12%. A repeat gives 500 ★. Each egg is coloured like its bird (drawn in `src/game/ui/Eggs.js`). A picture with `[egg]` in its file name (e.g. `Heather - Moonther [egg].png`) is **egg-only**: it only hatches from its bird's egg.
  - **📅 Daily puzzles** (`src/game/logic/Daily.js`, `src/game/ui/Daily.js`): every game page has a daily puzzle. It's that game at a hard setting with the board seeded from the date, so it changes each day. One try a day; finish it without running out of hearts (mistakes are fine) for that game's bird egg: Birditaire → Butterfly, Flocking → Puffin, Cage Round Up → Heather, Birdination → Pearl, Nest Building → Canariana, Bubble Bird Pop → Wednesday, Seed Rush → Herbie, Retreat → Maysilee, Color Flock → TreeTrunks, House Tour → Espresso, and Birddoku / Preening → a random bird's egg.
  - **🪺 Cage** (top right of the Aviary): every bird you own flies around a big cage, a few at a time, in a shuffle.

    The egg wobbles, cracks and pops open; **tap it to hurry it along** (each tap speeds it up). The reveal shows the bird's tier.
  - **🔮 Feather Oracle:** opens once you have 6 birds. It offers birds you don't have: common birds, and uncommon and rare pet looks (never legendary or secret, nor egg-only or supporter looks); tiers come up common 5 : uncommon 3 : rare 2 (`ORACLE_TIER_WEIGHT` in `src/game/logic/Wallet.js`). A pet look's wrong answers are other looks of the same bird. It costs 450 ★ a try (more than an egg, since you choose to aim at a bird you don't have) and plays one round of Birdination's spotlight game on a bird you don't have (never a repeat). Name it in time and it's yours. A wrong answer or running out of time spends the ★ without a bird.
  - **Birdination unlocks at 10 birds.** Until then its home tab shows a 🔒 and it's left out of the Quick game shuffle. Each quiz is 10 birds, taken from your Aviary first and topped up with ones you haven't collected.
  - **Secret birds** (`src/game/ui/Secrets.js`; the list is `SECRETS` in `src/game/logic/Collection.js`). A purple banner announces each one, even over the losing screen (House Tour's shows in the back-door pop-up instead). Once you own one, its Aviary card shows its description and a **🔍 How you found it** line (`found` in `SECRETS`), and a secret with a mini-game gets a **🎮 Replay mini-game** button (top right of its card) to play it again any time. Bird cards no longer list the games a bird can be used in:
    - **Every secret with its own task opens a mini-game** (`src/game/ui/SecretGames.js`, scenes in `src/game/scenes/secret/`). The task shows the bird's pop-up, then the mini-game; winning it unlocks the secret, losing offers Try again / Home. Secrets marked ✨ are placeholders until their picture is added (the same way Feather's was).
    - **MiEspresso** (`Sabrina Espresso Secret.png`): tap House Tour's back door three times in a row ("Oh i leave quite a birdpression…", "5 Tweets to be exact…", then "she had ONE rule about her house. ONE." in the scary font). Then a dark, night-time House Tour with Sabrina watching: a flashlight when zoomed in, one look per room each turn, a short zoom. Survive 5 turns.
    - **Feather** (`Feather.png`, ✨): every 5th House Tour game, a gravestone stands on the grass outside the house. Tap it for her pop-up. Her card reads "🌼 Feather / RIP 03-28-26 🌼".
    - **Birdmantha** (`BirdMantha (1).png`): type **twin** in 🔑 Codes (or on a keyboard). After her pop-up: Macaw-level Color Flock in dark green / red / purple with your Heather on the board and a huge Birdmantha in a rainy sky. She glows yellow before her lightning knocks out tiles; be on one and you fall. Replayable.
    - **Hateful Heather** (`Hateful Heather Secret.png`): wake hateful Heather on the title screen (the hold-down easter egg).
    - **SCP: H1128** (`Heather Secret 1.png`): anger Heather 5 games in a row. The Hateful Heather jumpscare plays, then a turn-based battle against her with 3 of your birds (`src/game/logic/Battle.js`): a bird's type comes from its colours (blue = water, yellow/red/orange = fire, green = earth, white/grey = air) and rarer birds hit harder (secrets hardest).
    - **La Bruja** (`Wednesday Secret.png`, ✨): win 5 games in a row as any witch look, of any bird: every bird in a witch hat has "Witch" (or "Hex") in its name, like Witchspresso, Hexther, Witchfly, Witchariana, Witchy Pearl, Witchin' Puffin and Witchtrunks (`isWitchLook` in `src/game/logic/Collection.js`). Brewtrunks (the cauldron) and Wizardnesday (a wizard hat) aren't witches. Wednesday creeps in from the corner and duels you: dodge or tap her green bursts, tap to hit her with magic colored like your bird's egg. 5 rounds of 3 pops + 3 hits; 3 hearts per round.
    - **Big Mama** (`Herbie Secret 3.png`): very rarely a glowing orb seed drops into Seed Rush; a match next to it blasts its row and column. Set off 3 orbs at once and Herbie eats the board. Then a timed, hardest-level Seed Rush inside Big Mama's stomach: 5,000 points in 2 minutes.
    - **ElectTrunks** (`TreeTrunks Secret.png`, ✨): Color Flock's Macaw level has storms; get zapped 3 times in a row for a night-time Color Flock as TreeTrunks.
    - **Baldnary** (`Canariana Secret.png`, ✨): strawberries are Nesting's unmovable wildcards, on both maps (see Strawberries below; tile in `public/assets/images/nest-building/strawberry.png`). A strawberry stays on the board when used (it wobbles), and the **3rd combo** that uses a strawberry (`BERRY_USES`, in total, not in a row) eats it and Canariana swoops in: get Heather to each berry before Espresso does. Save 10; Espresso starts quick and speeds up each time. It triggers every time, even once you own her.
    - **Maysisourus** (`Maysilee Secret 3.png`, ✨): little dinosaur statues stand in Retreat on Normal and Hard. Bumping one is harmless; bump 3 in a row for hide-and-seek: Maysilee hides behind furniture with just a sliver peeking out. Find him 10 times, with less time each round; 3 hearts.
    - **JokerFly** (`Butterfly Secret 1.png`, ✨): about 1 Birditaire deal in 12 has a joker. It can go on any pile or foundation; placing it opens Butterfly's pinball: slingshot a seed up at food dishes, then slide Butterfly's perch along the bottom to bounce it back up (where it lands sets the angle). Every dish hit with the same seed raises a multiplier (x2 at 3 hits, up to x5). 10,000 points to win. The 2,500 jackpot is ringed by four HOT dishes that cost a heart and the seed (wide gaps between them); 3 hearts, 5 seeds. A seed is only lost when it falls past the perch; a stalled seed gets a hop.
    - **Lovin** (`Puffin Secret 1.png`, ✨): in Flocking, waiting 12 s without picking costs a heart. Lose every heart without ever tapping, and the flock flies off and leaves Puffin sad: a 10-level, 5-color light memory game. (There's also a rare **Sad Puffin** look, which only hatches once you own Lovin: `needsSecret` in `src/game/ui/PetArt.js`.)
    - **Pearl** (`Pearl Secret 1.png`, ✨, its name in red script): about 1 Birdination game in 10, an axe comes on between two birds. Answer "Pearl" for Pearl's Barn; anything else just moves on (no heart lost, no reveal). The barn is a faster, dimmer Birdination with 11 barn birds (`BARN_BIRDS`, drawn in `src/game/ui/BirdArtBarn.js`); name 10. The barn birds are rare and hatch only from Pearl's egg.
    - **Lori the Lorikeet** (`Lorikeet.png`, ✨): type **lorikeet** in 🔑 Codes. "Sounds like great quality programming", then a House Tour of a new house with a basement, finding 6 cats one at a time (Noodle, Spooky and Toast only hide in the basement).
    - **Espresso Bean** (`Espresso Bean.png`, no mini-game): House Tour's kitchen is toned periwinkle and has a periwinkle-blue coffee machine on the counter. Very rarely (`COFFEE_CHANCE` = 1 round in 50, main House Tour only; `COFFEE_SPOT` in `src/game/logic/HouseTour.js`) Espresso hides behind it. The first time you find her there, a pop-up reads "That's that….You know the rest." and tapping it gives you Espresso Bean. Her card: "That morning coffee, brewed it for ya."
    - **HH24** (`HH24.png`, a Heather secret): on Nesting's **Forest Floor** map, tap a rock (the seed piece) **10 times in a row** (another piece tapped or a move made resets it; `ROCK_TAPS` in `src/game/scenes/NestBuildingScene.js`), or type **rock** in 🔑 Codes. The pop-up reads "RRRRRRRRRRRROOOOOOOOOOOOOCCCCCCCCCCCCCCKKKKKKKKKKKKKKKKKKKKK music.", then a black-and-white mall game (`src/game/scenes/secret/MallScene.js`; every picture greyscaled, no colour anywhere): different Heather looks peek out of shopping bags (labelled MUSIC, FEATHERS, SEEDS in that order, repeating), duck down (the bags never move), and the one to find shows in the corner box for a moment. Tap her bag. 3 bags at first, then 4, 5 and 6 by the last rounds, and the Heathers peek out for about 4½ seconds (a little less each round); find her 10 times with 3 hearts. The 10th is HH24 herself, and winning gives you her. Her card: "Let's go chirping. I'll buy a seed bag."
    - **Testing:** with dev mode on, typing a pet bird's name (or the secret's word) in 🔑 Codes starts that bird's pop-up and mini-game as if the task were done.
    - **Pools:** a secret's type is the first bird in its name ("Herbie and Maysilee" is a Herbie), and every secret of a type is earned the same way. Earning it gives a random one of that type you don't have yet. Secrets with their own task (all of the above) are never in a pool.
    - **Birdrielle** (`Birdrielle.png`): type **ginger** in 🔑 Codes. "Hate your miserable job?", then a harder Cage Round Up flying as Birdrielle: 3 hearts, faster and with tighter gaps than Macaw, gusts and bobbing gaps, over 10 perches (`BIRDRIELLE_LEVEL` in `src/game/logic/CageRoundUp.js`). Reach the cage to unlock her.
    - **Bird duos** (`DUOS` in `src/game/logic/Collection.js`, pictures named `<Bird> Secret <Other>.png`): every bird has one. Canariana and Canariana (Nesting), Wednesday and Maysilee (Bubble Bird Pop), Herbie and Puffin + Herbie and Maysilee (Seed Rush), Maysilee and Herbie (Retreat), TreeTrunks and Puffin (Color Flock), Espresso and Wednesday (House Tour), Puffin and Wednesday (Flocking), Pearl and Herbie (Birdination), Butterfly and Herbie (Birditaire). Beat that game on Cockatiel or harder 3 times in total (not in a row); every 3 more gives the next duo of that bird you don't have yet. The "Heather and <bird>" secrets are `Heather Secret <Bird>.png`.
    - **Heather and <bird>**: win that bird's own game 3 times in a row on any level (a loss there resets it). Nesting → Canariana, Seed Rush → Herbie, Bubble Bird Pop → Wednesday, Retreat → Maysilee, Flocking → Puffin, Color Flock → TreeTrunks, House Tour → Espresso, Birdination → Pearl, Birditaire → Butterfly. Birddoku, Preening (every bird's) and Cage Round Up (Heather's own) have none.
    - **No picture yet?** A secret without its own picture borrows its bird's plain picture (e.g. `Pearl - Pearl.png`) so it can be earned and its mini-game tested; dropping in the real file replaces it.
  - **Playing as your birds** (`src/game/ui/Pieces.js`):
    - **Birddoku, Preening, Flocking:** nothing to choose. Every game, the board is filled with a fresh shuffle of all the pet birds you own, many different birds on one board. Heather's picture until you have some.
    - **Each star bird's game is that bird only**, once you've unlocked one of them: Retreat → Maysilee, Color Flock → TreeTrunks, House Tour → Espresso (the one hiding). Until then, Retreat, Color Flock and House Tour use that bird's plain picture, so the story always fits; Bubble Bird Pop uses Heather.
    - **Cage Round Up:** Heather only. In Bubble Bird Pop, the bird at the launcher is Heather **or any bird's witch look** (Witchspresso, Witcherbie, Witchsilee, Hexther…; `PIECE_EXTRAS` in `src/game/ui/Pieces.js`), picked on its page, and Wednesday is always the watcher in the corner (her own Watcher row).
    - **The watchers** (Canariana, Herbie, Wednesday) have their own **Watcher** row on their game's page: pick any look of theirs you own, or 🔀 Shuffle. Their default is the bird's plain picture.
    - In those single-bird games, the game's page has a **Bird** row that opens a picker: one exact look, or **🔀 Shuffle** (a random one of the allowed birds you own, new each game).
  - **Floating on the home screen** (`src/game/ui/HomeBirds.js`): each kind of pet bird you own (one Maysilee, one Espresso…) takes turns flying across the title screen, two at most at a time. Tap an owned pet bird in the Aviary and press **🏠 Float on home screen** to pick which look flies for that kind; until then it's the rarest one you own (secret, then legendary, rare, uncommon). They fly only along a lane above the title and one below the buttons, behind everything. Heather doesn't float: pressing **⭐ Make my default Heather** on a Heather makes it the big bird on the title screen **and** the Heather sitting at the bottom of every game (and standing in for birds you don't have yet). **↺ Back to classic Heather** undoes it. The birds watching from the top of games, and the birds on the boards, keep their own pickers on each game's page.
  - **Board birds** (Settings): Birddoku, Preening and Flocking shuffle all your pet birds. **Common birds in shuffles** adds your drawn birds too. **Shuffle only my picks** limits it to up to 10 birds you pick in the Aviary (tap a bird, then 📌).
  - **Saved for good:** birds, stars and settings live in the browser's storage, and the app asks the browser to keep it permanently. The game plays from a copy in memory and writes every change through (`src/game/ui/Settings.js`), so on a device whose storage is blocked or full (private browsing, some in-app browsers) progress still holds for the whole session; 💾 Backup carries it to another device. Old numbered picture ids (`Espresso 6`…) move over to today's names automatically.
  - **💛 Support us** (`src/game/scenes/DonateScene.js`, `src/game/logic/Supporter.js`; the 💛 button on the home screen, Settings, or any locked map chip): one tier card. On the website, a Donate button takes any amount from $3, and the screen suggests **$5 or more** (the card says "$3+", the real minimum; the box starts at $5, and the quick picks are $5 / $10 / $20 / $50; `SUGGESTED_DONATION` in `src/game/logic/Supporter.js`). Donations add up:
    - **$3+ Supporter:** 10 more background colors (or pick your own with the color wheel), the supporter birds (pictures named `… [supporter].png`, e.g. birds on top of our cats: not given on donating, but added to the eggs for supporters to hatch), every supporter map, the Starlight Birditaire deck, +25% ★ from every win, no ads, and a chance to get your pet bird added.
    - **In the iPhone app** the tier is an Apple in-app purchase, with ↺ Restore (see "iPhone app" below). **On the website**, Donate pays any amount from $3 through Stripe Checkout. A small Cloudflare Worker (`worker/`, see `worker/README.md`) creates the checkout for the exact amount and verifies the payment when the player comes back; each payment unlocks once (`src/game/ui/WebPayments.js`). The code `lowbudgetcloaca` in Settings → **🔑 Codes** unlocks the tier, and dev mode offers "Record a test donation".
  - **🎤 The BIRDSSEED pack** (everything in `BIRDSSEED/`; **🛒 Shop** on the title screen, whose other tab, 💛 Supporter, is the Support screen): a paid pack. Nothing in it shows until it's owned: bought in the Shop (an Apple in-app purchase, product `com.fallingfeathers.game.birdsseed`, in the iPhone app; $3 through the same Stripe Checkout on the website), or the code **HIATUS** in 🔑 Codes (website only). Once owned, **Grand Birdano** gets its own tile with the other games on the home screen (mode and bird chosen on its page, like any game; ▶ Play goes to the song list), and the Shop's ▶ opens it too.
    - **Grand Birdano** (`BIRDSSEED/GrandBirdanoScene.js`, rules in `BIRDSSEED/GrandBirdano.js`): piano tiles in four lanes. A main menu (play as any BIRDSSEED bird you own, pick one of 4 modes), a song list (7 original songs, best score and ★ per mode), then the song: tap each black tile as it reaches the line and it plays its note; hold the long ones; tap both of a pair. Every lap of the song is faster; 3 laps win. Parakeet: taps only, 3 lives. Conure: long tiles, 3 lives. Cockatiel: pairs too, 2 lives. Macaw: more pairs, 1 life. A win gives 1, 2, 3 or 4 **BIRDSSEED Eggs** (by mode) into the Incubator.
    - **Birds** (originals in `BIRDSSEED/Rare`, `BIRDSSEED/Legendary` and `BIRDSSEED/Secret`; `npm run skins` makes the copies in `BIRDSSEED/skins/`; listed in `BIRDSSEED/PackData.js`): Birda, Birdyella, Birdgan, Birdchae, Birdphia and Birdon (rare) and the five Birdy Froot legendaries hatch only from the BIRDSSEED Egg, and that egg hatches nothing else.
    - **Secrets:** BIRDSSEED, DEBUT! (`BIRDSSEED/DebutScene.js`) starts when you lose Grand Birdano as any Birdphia: drag to move and shoot, switch members to empty Birdphia's green, orange, blue and pink bars, and dodge her purple lightning. Each member has their own 3 hearts (Birdphia only hurts the one you're playing; a knocked-out member is back in 12 seconds). Each win gives Super Birda, Birdgan, Birdyella or Birdchae, then Super Birdphia; losing gives **hiatus**. **Bird'dela**: win Grand Birdano 5 times. **Concussed**: lose it 10 times. **WILD BIRD TOUR**: hatch every Birdy Froot skin. **Birdly**: tap the rare green tile in Grand Birdano, then clear 10 rows in Everything Birdly, a green falling-block puzzle (`BIRDSSEED/BirdlyBlocksScene.js`). **Birdie Brooke**: type "Brooke" in Codes, then grab, drag and flick the microphone into the hoop 10 times (`BIRDSSEED/BrookeHoopsScene.js`). **Birdriella**: win Grand Birdano 3 times in a row as Birdon, then hop her across the roads and tracks to Hiatus Station (`BIRDSSEED/HiatusStationScene.js`).
  - **🗺 Maps** (`src/game/ui/Maps.js`; "Map" chips on each game page, 💛 = supporter): Retreat **Garden** and **Midnight**, Color Flock **Starry Night** (6 brand new colours), House Tour **Winter**, Nest Building **Forest Floor** (the original feathers/leaves/grass/sticks/rock art, in `public/assets/images/nest-building/forest/`), Cage Round Up **Night Flight**, Flocking **Pumpkin Patch**, and Birditaire's **Starlight** deck. All drawn in code except Forest Floor.
  - **Dark buttons** take the backdrop's colour, darkened, and follow it as it rotates (`installDarkTone` in `src/game/ui/Backdrop.js`).
  - **🔑 Codes (Settings; `src/game/ui/Codes.js`):** one box for every code. **twin**, **lorikeet**, **ginger** and **rock** for everyone; on the website, the supporter code and the dev password too. **Dev mode (for testing, website only):** the dev password adds 100,000 ★ and turns dev mode on until the app reloads; the Codes box then also shows **+100,000 ★**, **Reset ★ to 0** and **🔓 Unlock all birds**, **💔 Remove supporter perks** (back to a non-supporter for testing: clears the donation total and code, and takes back the supporter birds; claimed payments stay claimed) and **Turn off dev mode** (its unlocked birds go right away), and takes the dev codes: **secret** during a pet bird's game unlocks one of that bird's secrets, **RIP** on the home or title screen puts Feather's gravestone outside the next House Tour, **bean** makes Espresso hide behind the coffee machine in the next House Tour round (find her there for Espresso Bean), and a bird's name starts its secret mini-game. A small **🛠 Dev mode** badge stays in the corner and opens the same box. In the Aviary, **double-tap any bird to unlock it** (secrets included; a single tap still opens its card), or **double-tap a tier tab or tier bar to unlock every bird in it**. Cheated birds are listed in `wallet.cheated` and taken away the next time the app starts, unless you earn one for real first. The ★ stay. The password check lives in the app, so it's a convenience, not security.
  - **Text never under the top buttons** (`src/game/ui/ClearButtons.js`): on every game and mini-game screen, any text near the top that would run under ‹ Home, ↻ or 🔊 is shrunk to fit the gap between them, every frame (so changing lines like scores stay clear too).
  - **↻ Replay (`src/game/ui/Replay.js`):** every game and secret mini-game has a ↻ button in the top corner. It restarts the same game and level straight away after a game ends, and asks "Start over?" mid-game. Hidden in the Feather Oracle and the daily puzzle.
  - **Reset (Settings → ↺ Reset Aviary):** after a confirm, sets the wallet back to 0 ★ with no birds, repeats or perfect games. All payouts and prices are in `src/game/logic/Wallet.js`; the saved wallet and the pop-up are in `src/game/ui/Points.js`, and the screen is `src/game/scenes/AviaryScene.js`.

**Losing a game (every game):** the whole screen fades to about 50% black and "you've angered her..." appears in a scary font (Creepster, in `public/assets/fonts/`), black with a 2px white outline. Then hateful Heather jumps in with the scream. The whole video is shown, as large as fits the screen, with everything around it black. Tapping elsewhere doesn't dismiss it. Two seconds after she pops up, **Try again** (same level, size or bird) and **Return to home** appear, so you don't have to sit through the whole scream. Those buttons are the only way out, and pressing one stops the scream and the video immediately. In Preening, Birddoku and Cage Round Up you lose by running out of hearts; in Seed Rush, by running out of moves; in Bubble Bird Pop, by running out of shots or crossing the danger perch; in Retreat, by losing all 3 feathers; in Flocking, by losing all 3 hearts; in Color Flock, by standing on the wrong color when the floor drops; in House Tour, when the round timer runs out or you lose all 3 hearts; in Birdination, by losing all 3 hearts; in Nest Building, the wind takes the nest. The sound is `public/assets/sounds/scream.mp3`; if that file is missing, the hiss plays instead at full volume. The code is in `src/game/ui/Jumpscare.js`.

## Files

```
Unlockable Skins/           pet bird + secret pictures, originals (Uncommon/ Rare/ Legendary/ Secret/); run `npm run skins` after changes
src/assets/skins/           512px copies of them that the game loads (made by scripts/prepare-skins.mjs)
BIRDSSEED/                  the BIRDSSEED pack: its pictures (Rare/ Legendary/ Secret/, copies in skins/), Grand Birdano, its mini-games and the Shop
art/                        original artwork (not loaded by the game)
  Icons/                    game icons: nest building, birddoku, preening, cage round up
  nest-building/            feathers, paper, seeds, sticks, straw, strawberry (the game uses a lighter feathers and a more colorful paper, in public/assets/images/nest-building/)
  birds/                    PNG exports of all 67 Birdination / Aviary birds
  preening/                 cage, new heather, angry heather, hateful heather (gif)
  cage-round-up/            background.png
  design/                   roughsketch.jpg (the original design sketch)
public/assets/              what the game actually loads
  images/icons/             256×256 game icons with rounded corners
  images/nest-building/     256×256 piece tiles
  images/preening/          Heather and the cage (256×256), angry Heather (512×512)
  images/cage-round-up/     the background (1500×844)
  sounds/                   hiss.mp3 (wrong), screach.mp3 (right), scream.mp3 (losing)
  video/                    hateful-heather.mp4 (losing + title easter egg), made from the gif; hateful-heather-phone.mp4
                            ("phone HH version.mp4" shrunk to 720×1280), used instead on phones (touch + screen under 600px wide)
  fonts/                    Creepster (scary font) and Pacifico (script font) + their licenses
src/game/scenes/            one file per screen: Home, NestBuilding(Menu), Birddoku, Preening, CageRoundUp, SeedRush, BubbleBirdPop, Birditaire
src/game/logic/             the rules, with no drawing code, so they can be tested
tests/                      nest-building-*, birddoku-preening, cage-round-up, seed-rush, bubble-bird-pop, birditaire
```

**Easter egg:** on the title screen, **press and hold an empty part of the screen for 5 seconds** (or hold the space bar). Hateful Heather appears full screen with a red filter over her, looping, with the scream (if sound effects are on), and the screen shakes harder the longer she's there. She vanishes the moment you let go (sliding your finger away before she appears cancels it). Switching windows or leaving the title screen also ends it.

## Run it

```bash
npm install
npm run dev     # open the URL it prints (works on your phone over the same Wi-Fi)
npm test        # movement logic tests
```

## Nest Building rules

**Board:** a 5×5 grid that is always full. Every cell holds one of six pieces: five regular pieces (seeds included) plus the strawberry.

| Piece | Looks like | Moves |
|---|---|---|
| X | feathers | diagonally, all four ways (↖ ↗ ↙ ↘) |
| O | paper | vertically (↑ ↓) |
| L | straw | horizontally (← →) |
| V | sticks | never on its own, only when shoved |
| T | seeds | any way: up, down, side to side and all four diagonals |
| berry | strawberry | **never moves at all**, see below (same tile on Meadow and Forest Floor) |

Piece art is in `public/assets/images/nest/`. Each image is a 256×256 tile, cropped from the originals in `art/nest/`. Which image goes with which piece is set by `PIECE_IMAGES` in `src/game/ui/PieceArt.js`.

**A move:** drag a piece in an allowed direction, or tap it and then tap an arrow. There are two modes, and you can switch between them with the button in the top-right corner:
- **Swap (default):** the piece trades places with its neighbor. Nothing wraps, so a piece on the edge can't move off the board.
- **Shove:** the whole line (row, column or diagonal) moves one cell, and the piece pushed off the edge wraps around to the other side.

*Still undecided:* which mode to keep. The other one gets removed once you choose. The default is set by `DEFAULT_MOVE_MODE` in `src/game/config.js`.

**Combos:** the tray holds a set of combos. Each one is a random shape made of blocks, and each block has a piece type. Drag a combo onto the grid. If every block lands on a piece of the same type, it's a match: you get 1 point per square in the combo, plus 1 bonus point for every strawberry it covers. Seeds are a regular piece: they show up in combos and only match seeds. The matched pieces disappear, the pieces above them fall down, and new random pieces drop in from the top, so the board is full again. A new combo to build then takes the used combo's place in the tray. When you pick up a combo, every place it already matches on the board is highlighted.

**Strawberries:** a strawberry never moves. It can't be swapped with, it doesn't fall, and in shove mode a line containing one can't be shoved. When you place a combo, a strawberry counts as any piece, and each one under the combo adds 1 bonus point. Strawberries appear only on the board, never in the tray. Every board starts with at least 3 (`MIN_BERRIES`), and refills sometimes drop in a new one (5% chance per piece, never more than 3 on the board; `BERRY_SPAWN_CHANCE`). Bigger boards get proportionally more, up to 5 to start (max 8) on Macaw's 8×8. A strawberry stays put when a combo uses it (it wobbles), and the 3rd combo on a strawberry calls Canariana (below), even if you already own Baldnary.

**Goal:** pick a bird when the game opens, then reach its target score to win.

| Bird | Difficulty | Board | Target | Scoring |
|---|---|---|---|---|
| Parakeet | Easy | 5×5 | 25 | 1 point per square |
| Conure | Normal | 6×6 | 50 | 1 point per square |
| Cockatiel | Hard | 7×7 | 75 | 1 point per square |
| Macaw | Hardcore | 8×8 | 100 | 1 point per combo, no board highlights, no wind toggle (the wind is always on), and **one mistake ends it**: the first combo dropped in a wrong spot on the board ends the game |

Every bird also gets +1 bonus point for each T a combo covers. The **score bar** at the top is the same size for every bird. It fills toward your target, and its color moves through the whole spectrum as you get closer: red, orange, yellow, green, blue, then violet. The **‹ Home** button in the top-left corner always takes you back to the picker. During a game it asks you to confirm first, and the wind pauses while it asks. When a game ends, **Play again** keeps the same bird, and **Home** goes back to the picker. The difficulties are listed in `DIFFICULTIES` in `src/game/config.js`.

**Head start:** when a game begins, 2–5 of the tray's combos are already formed on the board, without overlapping, so you can match them right away. You build the rest.

**Wind:** after 15 seconds without a move, the game starts shaking (gently: a few pixels, building as time runs out, and the same on every screen density). Once it's shaking, moving doesn't help; only placing a combo calms the wind. If you don't place one within 10 seconds, the wind takes the nest and the game is over. A move before the shaking resets the 15 seconds, and placing a combo resets everything. The **Wind: On/Off** button next to Home turns the timer off for testing (on every bird except Macaw).

## Status

- **Milestone:** Phase 5 (wind and losing) is done, so the full game loop works. Phase 6 (menus and settings) is next.
- **Done:** project setup, a full 5×5 board, movement in swap and shove modes (drag or tap), the combo tray with drag-and-drop matching and board highlights, clearing and refilling the board after a match, a tray that refills itself, the starting head start, scoring with the T bonus, winning at 100 points, the wind with shaking and game over, T pieces, and 34 logic tests.
- **Next:** play-test, choose swap or shove, and then build a main menu.

### Assumptions to confirm
- Diagonals wrap around the board, so they're always 5 cells long.
- The starting board is random.
- The tray has **6 combos** of **3–5 blocks** each, in two rows of 3. I raised it from 4 so that 5 already-formed combos can fit. Change the defaults of `generateCombos` in `src/game/logic/Combos.js`.
- Combos can't be rotated, and they must sit fully on the board (no wrapping).
- Dropping a combo where it doesn't match sends it back to the tray with no penalty.
- A new combo that joins the tray never already matches on the board. You always have to build it.
- Nothing guarantees that every combo can actually be built.
- Matching a combo doesn't count as a turn. Only moves do.

### Open questions
- Swap or shove: which one stays?
- T defaults to confirm: is a T cleared when it's used? Should it start at 2 on the board, with a 5% spawn chance and a cap of 3? All of these are set in `src/game/config.js`.

## Layout

```
src/
  main.js                 Phaser game setup
  game/config.js          sizes, colours, timings
  game/logic/             pure game rules (no Phaser, testable in Node)
    Board.js              board model + full-board check
    MovementRules.js      piece movement + shove/wrap
    GameState.js          single source of truth
  game/ui/
    BoardRenderer.js      draws board, selection, move animation
    PieceArt.js           placeholder piece shapes (swap for real art)
  game/scenes/GameScene.js  input → logic → renderer
tests/movement.test.js
```

## iPhone app (App Store)

The iPhone app wraps the game with [Capacitor](https://capacitorjs.com). The Xcode project is in `ios/`.

- `npm run build:ios` builds the App Store version (`vite --mode appstore`) and copies it into `ios/`.
- `npm run ios` does the same, then opens Xcode.
- `npm run icons` regenerates the app icon and launch screen from `appstore/icon/`.

The App Store build (`src/game/Release.js`) hides Dev mode and turns off the supporter code. It sells the support tiers as Apple in-app purchases (`src/game/ui/Store.js`), with ↺ Restore on the Support screen. The website build keeps the code and Dev mode.

Save backup (Settings → 💾) turns the whole save into a code you can copy or share, and loads one back in. In the iPhone app, the save is also copied into iOS's own storage after every change, and restored if the web storage is ever cleared.

The listing text, in-app purchase setup, privacy answers, screenshots and submission steps are in `appstore/LISTING.md`.
