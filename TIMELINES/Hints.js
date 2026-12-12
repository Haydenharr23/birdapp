// A Tear Through Timelines: the witch's ghost, Heather's spirit guide.
// Once the story is over (record.finale), now and then (rarely!) her ghost pops in
// as a game begins and whispers a tip for it (RiftBase.spirit).

/** How often she turns up: about one game in twenty-five. */
export const SPIRIT_CHANCE = 0.04;

/** What she says first. */
export const SPIRIT_HELLOS = ["BOO! …Ha! Got you again.", "Psst. Little knight. Over here.", "Miss me? Of course you did.", "Don't scream. It's only me.", "Ooooh… (sorry, force of habit.)"];

/** Her tips, by game title. */
export const HINTS = {
  // the Rift Engine
  "Scattered Space Suit": "Drag slowly and look behind the junk: every part is peeking out somewhere. Tap only what you're sure of!",
  "Rift Engine Wiring": "Find the plug's color on the right before you drag. A careful second is cheaper than wasted air.",
  "The Multiverse Alien": "Keep moving, but not too far: stay near the middle so you're close when it goes dizzy.",
  "Set the Coordinates": "Count the grid lines from the corner, X first, then Y. A small star means a small ring.",
  // Ancient Egypt
  "Sandstorm Run": "Watch the shape coming: low things to jump, hanging things to duck. Don't jump too early!",
  "Pyramid Door Lock": "Tap a hair before it lines up. Your wing is slower than your eyes.",
  "Hieroglyph Floor": "Flip the corners first and remember them. Only guess when you truly have to.",
  "Sunbeam Mirrors": "Work backwards: start with the mirror nearest the scarab and aim it at the light.",
  "Mummy Maze": "Don't dash blind: glance at the whole maze first, then take the path that keeps walls between you and the Mummy.",
  // Monster World
  "Monster Alley": "Count the lantern's rhythm. Creep the moment it swings away, and stop a beat early.",
  "Slime-Burger Rush": "Read the whole ticket before your first tap. Rushing is how you get slime on your feathers.",
  "Sewer Pipe Maze": "Start from the grate and turn one pipe at a time. Follow the water in your head.",
  "Cyclops Arena": "Small moves dodge better than big ones. Don't run yourself into a corner.",
  "Bone-Chime Lock": "Hum the tune in your head as it plays. Your ears remember better than your eyes.",
  // Mirror Dimension
  "Illusion Bridge": "Look DOWN, not across. A tile with no reflection isn't really there.",
  "Rogue Reflection": "Pick one feather on yourself and check it in each mirror. The fake gets one tiny thing wrong.",
  "Gravity-Flip Climb": "Flip early, not late. The shards come faster than you think.",
  "Kaleidoscope": "Find the corners first. Then the edges. Then the middle sorts itself out.",
  "Reverse Mirror Duel": "Say the opposite out loud before you tap. Yes, out loud. Nobody's watching. (Except me.)",
  // Ancient Rome
  "Aqueduct Repair": "Don't chase the water: build two or three channels ahead of it.",
  "Piazza Slalom": "Steer toward the next gap as soon as you pass the last one. Small moves win races.",
  "Gladiator Gear": "Helmet up top, sandals at the bottom. Start with the pieces that only fit one place.",
  "Chariot Race": "Gold strips first, pillars second, rivals last. Speed solves most problems.",
  "Marble Lion": "Stand right in front of the pillar and wait until it's nearly on you. Then step aside!",
  // Prehistoric World
  "Canopy Glide": "Look at the next row, not the one you're in. Glide early, small moves.",
  "Tar Pit Stones": "Pull back the same distance each time and only change your aim a little.",
  "Lava Leap": "Plan your next hop before you land. Standing still is how you get toasted.",
  "Egg Heist": "Slow and steady. The corners are where your wing slips.",
  "T-Rex Escape": "Find a steady left-right rhythm, like a drum. Panic tapping trips you up.",
  // Frozen World
  "Thin-Ice Crossing": "Look for the rock that stops you right next to the crystal, then work backwards from it.",
  "Avalanche Dodge": "Look two rows ahead, not at your own feet.",
  "Silent Icicles": "Watch the line, not the icicles. Tap when the snowflake touches it.",
  "Ice-Chip Puzzle": "Plan the whole path before your first chip. Red ice is never worth it.",
  "Frostfire Escape": "Walls get a tap ahead, gaps get a tap on the ground. Keep your taps calm.",
  // Water World
  "Coral Reef Swim": "Bubbles before everything. You can dodge a jellyfish, but not running out of air.",
  "Shipwreck Dive": "Short holds, short sinks. Stay in the middle and the bubbles come to you.",
  "Sandcastle Sculpt": "Tap when the layer is right above the last one. Watch its edge, not its middle.",
  "Birdkini Volleyball": "Tap as the ball touches the ring, not as it falls in. Early is better than late.",
  "Coconut Toss": "Wait for him to poke his head out. Then throw. Then wait again.",
  // Cyber World
  "Searchlight Rooftops": "Count the drone's turns. It always looks away for a moment: that's your moment.",
  "Laser Grid": "Count the blinks. Move the instant one switches off, never halfway through.",
  "Drone Defense": "Keep your aim moving in slow circles. Most drones fly right into it.",
  "Circuit Hack": "Fix the top row first, then the next one down. Leave the last two rows till the end.",
  "Falcon Mech": "Tap a bolt as it gets close to your ring. Watch all three cannons, not just one.",
  // Another Featherhold
  "Bakery Cart Sort": "Look at the shape, not the color. Round is pie, long is bread, bundled is grain.",
  "Drawbridge Archery": "Shoot where the rope is going, not where it is.",
  "Village Anvil": "Tap the spots in a sweep across the key, not a zigzag. Every wasted reach cools the iron.",
  "Banquet Food Fight": "Dodge first, throw second. A bandit can wait. A flying pie cannot.",
  "Gargoyle's Honor": "Don't guess. Wait until you see where the strike is coming from, then block. Calm wings, little knight.",
  // The Void
  "Shattered Reality": "Never stop on a shard. Keep hopping and choose your path as you go.",
  "Shadow Echoes": "Sweep your light in slow circles from the middle out. Echoes hate patience.",
  "Frequency Tuner": "Fix the outer ring first. The inner rings are quicker to line up.",
  "Tendril Gauntlet": "When the floor glows, wait. When it's dark, dash.",
  "Heart Clash": "Steady taps, and save your best one for the golden pulse.",
  // the finale
  "Artifact Shield": "Stand between him and the orbs, and angle them back with small moves.",
  "Seal the Rifts": "One long, straight slash. Wobbly slashes don't seal anything.",
  "Multiverse Debris": "Look up before every hop and aim for the widest piece of debris.",
  "Ten Worlds Collide": "Read the word at the top first. Then act. In that order.",
  "BIRDS, FLOCKSEMBLE": "Stay under him so your friends' shots land too. When the echoes come, sweep your spotlight across them early, before they get close. (I'm proud of you, little knight.)",
};

/** The tip for any boss battle she hasn't a special one for. */
export const BOSS_HINT = "Don't attack until it's dizzy. Dodge, wait for the 💫, then strike fast!";

/** Her tip for a game. */
export const hintFor = (def) => HINTS[def?.title] ?? (def?.engine === "boss" ? BOSS_HINT : "Breathe, little knight. You've beaten worse than this.");
