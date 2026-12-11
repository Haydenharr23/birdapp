// Birdination — spotlight bird identification quiz. Pure logic, no Phaser.
//
// A narrow spotlight shows one signature feature of a bird for 5 seconds (it
// drifts and widens a little as time passes); pick the species from 4 choices.
// Faster answers score more, and a run of right answers adds a streak bonus.
// A wrong answer or running out of time costs one of 3 lives. Name 10 birds
// (TOTAL_ROUNDS) to win.
//
// Focal points are in the bird illustration's own coordinates (ART_SIZE square).

export const ART_SIZE = 300;
export const SPOT_TIME = 5; // s the spotlight shows (Normal)
/** Seconds of spotlight per bird: Easy 7 · Normal 5 · Hard 3.5. */
export const SPOT_TIMES = { easy: 7, normal: SPOT_TIME, hard: 3.5, hardcore: 3 };
export const LIVES_BY_LEVEL = { hardcore: 1 }; // Cockatoo: one wrong answer ends it
export const LIVES = 3;

// Every drawn bird is common unless it says `tier: "uncommon"` (or "legendary": the Rainbow Lorikeet). All of them are in the quiz.
export const BIRDS = [
  { id: "cockatiel", name: "Cockatiel", focal: { x: 178, y: 82, r: 44 }, feature: "yellow crest & orange cheek patch",
    fact: "Cockatiels raise or flatten their crest to show how they feel, and males often whistle whole tunes." },
  { id: "bluejay", name: "Blue Jay", focal: { x: 132, y: 172, r: 44 }, feature: "barred blue-and-black wing",
    fact: "Blue Jays aren't really blue: the color comes from light scattering inside their feathers." },
  { id: "toucan", name: "Toco Toucan", focal: { x: 214, y: 118, r: 48 }, feature: "huge orange beak",
    fact: "A toucan's giant beak is light and hollow, and it helps the bird shed heat on hot days." },
  { id: "flamingo", name: "Flamingo", focal: { x: 196, y: 92, r: 44 }, feature: "bent black-tipped pink bill",
    fact: "Flamingos feed upside down, and their pink color comes from the shrimp and algae they eat." },
  { id: "snowyowl", name: "Snowy Owl", focal: { x: 150, y: 104, r: 46 }, feature: "golden eyes & speckled white face",
    fact: "Snowy Owls hunt in daylight during the Arctic summer, when the sun never sets." },
  { id: "budgie", name: "Budgerigar", focal: { x: 128, y: 150, r: 42 }, feature: "wavy black-and-yellow back bars",
    fact: "Wild budgies are green and yellow and fly in flocks of thousands across Australia." },
  { id: "cardinal", name: "Northern Cardinal", focal: { x: 176, y: 86, r: 42 }, feature: "red crest & black face mask",
    fact: "Both male and female Northern Cardinals sing, and pairs sometimes sing duets." },
  { id: "puffin", name: "Atlantic Puffin", focal: { x: 206, y: 108, r: 38 }, feature: "striped triangular beak",
    fact: "Puffins can carry a dozen or more small fish crosswise in their beak at once." },
  { id: "peacock", name: "Peacock", focal: { x: 92, y: 86, r: 40 }, feature: "iridescent tail eye-spot",
    fact: "A peacock's 'tail' is really long covert feathers; he rattles them to show off." },
  { id: "penguin", name: "Emperor Penguin", focal: { x: 170, y: 106, r: 40 }, feature: "golden-yellow neck patch",
    fact: "Emperor Penguin dads balance the egg on their feet for about two months through the winter." },
  { id: "hummingbird", name: "Ruby-throated Hummingbird", focal: { x: 172, y: 132, r: 34 }, feature: "glittering red throat",
    fact: "Hummingbirds beat their wings about 50 times a second and can fly backwards." },
  { id: "eagle", name: "Bald Eagle", focal: { x: 196, y: 92, r: 44 }, feature: "white head & hooked yellow beak",
    fact: "Bald Eagles build the biggest nests of any North American bird, adding to them year after year." },
  { id: "lorikeet", tier: "legendary", name: "Rainbow Lorikeet", focal: { x: 178, y: 98, r: 44 }, feature: "violet-blue head & red beak",
    fact: "Rainbow Lorikeets have brush-tipped tongues for lapping up nectar and pollen." },
  { id: "africangrey", name: "African Grey Parrot", focal: { x: 120, y: 240, r: 40 }, feature: "bright red tail",
    fact: "African Greys are famous talkers; some learn hundreds of words and use them to ask for things." },
  { id: "raven", name: "Common Raven", focal: { x: 214, y: 112, r: 44 }, feature: "heavy black bill & shaggy throat",
    fact: "Ravens solve puzzles, slide down snowy roofs for fun and can copy other animals' calls." },
  { id: "goose", name: "Canada Goose", focal: { x: 188, y: 78, r: 40 }, feature: "black neck & white chin strap",
    fact: "Canada Geese fly in a V so each bird gets a lift from the wingtip of the one ahead." },
  { id: "chicken", name: "Chicken", focal: { x: 182, y: 84, r: 42 }, feature: "red comb & wattles",
    fact: "Chickens have over 20 different calls, with separate alarms for danger from the sky and on the ground." },
  { id: "duck", name: "Mallard", focal: { x: 196, y: 108, r: 42 }, feature: "glossy green head & yellow bill",
    fact: "Only female Mallards make the classic loud quack; the males make a soft, raspy call." },
  { id: "pigeon", name: "Rock Pigeon", focal: { x: 178, y: 136, r: 40 }, feature: "iridescent green-and-purple neck",
    fact: "Rock Pigeons can find their way home from hundreds of miles away." },
  { id: "dove", name: "Mourning Dove", focal: { x: 130, y: 168, r: 40 }, feature: "black spots on tan wings",
    fact: "A Mourning Dove's wings whistle when it takes off, a sound that warns other doves." },
  { id: "robin", name: "American Robin", focal: { x: 162, y: 190, r: 42 }, feature: "orange-red breast",
    fact: "American Robins are often the first birds singing at dawn, and they tilt their heads to spot worms." },
  { id: "sparrow", name: "House Sparrow", focal: { x: 198, y: 144, r: 38 }, feature: "black bib & grey crown",
    fact: "House Sparrows love company: they nest in colonies and take dust baths together." },
  { id: "goldfinch", name: "American Goldfinch", focal: { x: 136, y: 182, r: 40 }, feature: "black wings with white bars",
    fact: "American Goldfinches nest late in summer so they can line their nests with soft thistle down." },
  { id: "mockingbird", name: "Northern Mockingbird", focal: { x: 138, y: 184, r: 40 }, feature: "white wing patches",
    fact: "A Northern Mockingbird can learn around 200 songs, copying other birds, frogs and even car alarms." },
  { id: "woodpecker", name: "Red-headed Woodpecker", focal: { x: 154, y: 102, r: 40 }, feature: "all-red head",
    fact: "Red-headed Woodpeckers store food for later, tucking nuts and insects into cracks in bark." },
  { id: "crow", name: "American Crow", focal: { x: 80, y: 226, r: 40 }, feature: "fan-shaped glossy black tail",
    fact: "American Crows recognize human faces and remember people who treated them badly." },
  { id: "wren", name: "Carolina Wren", focal: { x: 194, y: 126, r: 40 }, feature: "white eyebrow stripe",
    fact: "Carolina Wrens are tiny but loud; one male can sing his song nearly 3,000 times in a day." },
  { id: "heron", tier: "uncommon", name: "Great Blue Heron", focal: { x: 204, y: 70, r: 42 }, feature: "black head plume & dagger bill",
    fact: "Great Blue Herons stand perfectly still in shallow water, then spear fish with a lightning-fast jab." },
  { id: "turkey", name: "Wild Turkey", focal: { x: 204, y: 114, r: 40 }, feature: "bare blue head & red wattle",
    fact: "Wild Turkeys can run about 25 mph, and they fly up into trees to sleep at night." },
  { id: "falcon", name: "Peregrine Falcon", focal: { x: 182, y: 110, r: 40 }, feature: "dark 'moustache' helmet",
    fact: "Peregrine Falcons are the fastest animals on Earth, diving at over 200 mph." },
  { id: "barnowl", name: "Barn Owl", focal: { x: 150, y: 108, r: 44 }, feature: "heart-shaped white face",
    fact: "A Barn Owl's heart-shaped face funnels sound to its ears, so it can catch mice in total darkness." },
  { id: "greathornedowl", name: "Great Horned Owl", focal: { x: 150, y: 56, r: 42 }, feature: "feathery ear tufts",
    fact: "A Great Horned Owl's 'horns' are just feather tufts; its real ears are hidden on the sides of its face." },
  { id: "redtailedhawk", name: "Red-tailed Hawk", focal: { x: 84, y: 240, r: 40 }, feature: "brick-red tail",
    fact: "The fierce scream used for eagles in films is usually a Red-tailed Hawk's call." },
  { id: "harrishawk", name: "Harris's Hawk", focal: { x: 146, y: 154, r: 40 }, feature: "chestnut shoulders",
    fact: "Harris's Hawks hunt in family teams, taking turns to chase prey, a bit like wolves." },
  { id: "bluebird", name: "Eastern Bluebird", focal: { x: 162, y: 184, r: 42 }, feature: "sky-blue back & rusty breast",
    fact: "Eastern Bluebirds can spot a beetle in the grass from a perch about 60 feet away." },
  { id: "loon", name: "Common Loon", focal: { x: 124, y: 186, r: 40 }, feature: "checkered black-and-white back",
    fact: "Common Loons have heavy, solid bones that help them dive as deep as 200 feet." },
  { id: "magpie", name: "Eurasian Magpie", focal: { x: 72, y: 232, r: 40 }, feature: "long green-blue tail",
    fact: "Eurasian Magpies are one of the few animals known to recognize themselves in a mirror." },
  { id: "condor", name: "Andean Condor", focal: { x: 170, y: 124, r: 40 }, feature: "fluffy white neck ruff",
    fact: "Andean Condors have wings over 10 feet across and can soar for hours without flapping." },
  { id: "stork", name: "White Stork", focal: { x: 222, y: 96, r: 38 }, feature: "long red bill",
    fact: "White Storks often nest on rooftops, and pairs greet each other by clattering their bills." },
  { id: "emu", name: "Emu", focal: { x: 192, y: 84, r: 42 }, feature: "blue-grey neck & shaggy body",
    fact: "Emus can't fly but can sprint at about 30 mph, and the dads hatch the eggs." },
  { id: "ostrich", name: "Ostrich", focal: { x: 104, y: 176, r: 44 }, feature: "black body with white plumes",
    fact: "Ostriches lay the biggest eggs of any living bird, and their eyes are bigger than their brains." },
  { id: "rockhopper", name: "Rockhopper Penguin", focal: { x: 152, y: 86, r: 40 }, feature: "spiky yellow eyebrow crest",
    fact: "Rockhopper Penguins hop from rock to rock with both feet together instead of waddling." },
  { id: "adelie", name: "Adélie Penguin", focal: { x: 170, y: 96, r: 34 }, feature: "white eye-ring",
    fact: "Adélie Penguins build nests out of pebbles and sometimes steal stones from their neighbors." },
  { id: "macaw", name: "Scarlet Macaw", focal: { x: 126, y: 190, r: 42 }, feature: "red, yellow & blue wings",
    fact: "Scarlet Macaws eat clay from riverbanks, which may protect them from toxins in the seeds they eat." },
  { id: "shoebill", tier: "uncommon", name: "Shoebill", focal: { x: 218, y: 106, r: 42 }, feature: "huge shoe-shaped bill",
    fact: "Shoebills stand still for hours waiting for lungfish, then lunge with their enormous bill." },
  { id: "cockatoo", name: "Sulphur-crested Cockatoo", focal: { x: 176, y: 86, r: 42 }, feature: "swept-forward yellow crest",
    fact: "Sulphur-crested Cockatoos can live 70 years or more, and some in Sydney have learned to open bins." },
  { id: "booby", name: "Blue-footed Booby", focal: { x: 156, y: 254, r: 42 }, feature: "bright blue feet",
    fact: "Male Blue-footed Boobies show off their blue feet in a high-stepping dance; the bluer, the better." },
  { id: "hornbill", name: "Great Hornbill", focal: { x: 222, y: 108, r: 42 }, feature: "yellow casque on top of the bill",
    fact: "A nesting female hornbill seals herself into a tree hole, and the male feeds her through a slit." },
  { id: "secretarybird", name: "Secretarybird", focal: { x: 170, y: 76, r: 42 }, feature: "quill-like black crest",
    fact: "Secretarybirds hunt snakes on foot, stamping on them with powerful kicks." },
  { id: "frogmouth", name: "Tawny Frogmouth", focal: { x: 186, y: 120, r: 40 }, feature: "wide, frog-like mouth",
    fact: "Tawny Frogmouths freeze with their bill pointed up to look just like a broken branch." },
  { id: "lyrebird", tier: "uncommon", name: "Superb Lyrebird", focal: { x: 96, y: 96, r: 44 }, feature: "lyre-shaped tail",
    fact: "Superb Lyrebirds copy almost any sound they hear, from other birds to camera shutters." },
  { id: "nightjar", tier: "uncommon", name: "European Nightjar", focal: { x: 140, y: 186, r: 42 }, feature: "bark-like camouflage",
    fact: "Nightjars hunt moths at dusk with huge gaping mouths and hide in plain sight by day." },
  { id: "birdofparadise", name: "Greater Bird-of-Paradise", focal: { x: 92, y: 176, r: 44 }, feature: "golden flank plumes",
    fact: "Male Greater Birds-of-Paradise gather in treetops and fluff out their golden plumes to impress females." },
  { id: "bleedingheart", name: "Bleeding-heart Dove", focal: { x: 176, y: 198, r: 36 }, feature: "red patch on a white breast",
    fact: "The red patch on a Bleeding-heart Dove's chest looks like a wound, but it's just feathers." },
  { id: "potoo", tier: "uncommon", name: "Common Potoo", focal: { x: 151, y: 72, r: 38 }, feature: "huge yellow eyes",
    fact: "Potoos perch upright on stumps all day, pretending to be part of the tree." },
  { id: "kiwi", tier: "uncommon", name: "Kiwi", focal: { x: 244, y: 220, r: 38 }, feature: "long thin bill",
    fact: "Kiwis are the only birds with nostrils at the tip of the bill, which they use to sniff out worms." },
  { id: "diamonddove", name: "Diamond Dove", focal: { x: 198, y: 128, r: 36 }, feature: "red eye-ring",
    fact: "Diamond Doves are among the smallest doves, named for the white 'diamond' dots on their wings." },
  { id: "swan", name: "Mute Swan", focal: { x: 216, y: 92, r: 38 }, feature: "orange bill with a black knob",
    fact: "Mute Swans aren't silent: they hiss and snort, and their wings throb loudly in flight." },
  { id: "hoatzin", tier: "uncommon", name: "Hoatzin", focal: { x: 184, y: 102, r: 42 }, feature: "spiky crest & blue face",
    fact: "Hoatzin chicks have claws on their wings to climb back up if they fall from the nest." },
  { id: "conure", name: "Sun Conure", focal: { x: 192, y: 134, r: 40 }, feature: "sunny orange face & yellow body",
    fact: "Sun Conures are famously loud flock birds from South America; wild ones are now endangered." },
  { id: "ringneck", name: "Indian Ringneck", focal: { x: 186, y: 148, r: 38 }, feature: "black-and-rose neck ring",
    fact: "Indian Ringnecks are good talkers, and wild flocks now live in cities like London." },
  { id: "lovebird", name: "Peach-faced Lovebird", focal: { x: 150, y: 162, r: 44 }, feature: "rosy peach faces",
    fact: "Lovebirds get their name from pairs sitting close together and preening each other." },
  { id: "quaker", name: "Quaker Parrot", focal: { x: 178, y: 166, r: 38 }, feature: "grey scalloped bib",
    fact: "Quaker Parrots are the only parrots that build big stick nests, sometimes shared by many families." },
  { id: "canary", name: "Canary", focal: { x: 148, y: 182, r: 44 }, feature: "bright lemon-yellow feathers",
    fact: "Canaries are named after the Canary Islands, and the males sing to win a mate." },
  { id: "zebrafinch", name: "Zebra Finch", focal: { x: 198, y: 138, r: 38 }, feature: "orange cheek & red beak",
    fact: "Young male Zebra Finches learn their song by copying their dad." },
  { id: "starling", name: "European Starling", focal: { x: 146, y: 184, r: 42 }, feature: "white-speckled shiny feathers",
    fact: "European Starlings form huge swirling flocks called murmurations, sometimes hundreds of thousands strong." },
  // ---------- uncommon drawn birds (ui/BirdArtNew.js) ----------
  { id: "gibber", tier: "uncommon", name: "Gibber Italicus Canary", focal: { x: 162, y: 158, r: 42 }, feature: "frilly feathers & a hunched-over stance",
    fact: "The Gibber Italicus is an Italian 'posture canary', bred to stand hunched over with curly, frilled feathers." },
  { id: "scarletibis", tier: "uncommon", name: "Scarlet Ibis", focal: { x: 252, y: 128, r: 42 }, feature: "long, down-curved bill",
    fact: "Scarlet Ibises get their red from the crabs and shrimp they eat; the chicks start out grey-brown." },
  { id: "scarlettanager", tier: "uncommon", name: "Scarlet Tanager", focal: { x: 134, y: 184, r: 42 }, feature: "red body with jet-black wings",
    fact: "Male Scarlet Tanagers turn yellow-green each fall, keeping only their black wings." },
  { id: "paradisetanager", tier: "uncommon", name: "Paradise Tanager", focal: { x: 192, y: 128, r: 38 }, feature: "lime-green face",
    fact: "Paradise Tanagers travel through the Amazon canopy in mixed flocks, flashing turquoise, red and green." },
  { id: "turkeyvulture", tier: "uncommon", name: "Turkey Vulture", focal: { x: 206, y: 104, r: 38 }, feature: "small, bare red head",
    fact: "Turkey Vultures find their food by smell, which is rare for a bird." },
  { id: "cassowary", tier: "uncommon", name: "Southern Cassowary", focal: { x: 196, y: 60, r: 44 }, feature: "tall casque on a blue head",
    fact: "Cassowaries have a dagger-like claw on each foot and can sprint at 30 mph through the rainforest." },
  { id: "albatross", tier: "uncommon", name: "Wandering Albatross", focal: { x: 64, y: 142, r: 46 }, feature: "enormous long, narrow wings",
    fact: "Wandering Albatrosses have the longest wingspan of any bird, up to 11 feet, and can glide for hours without a flap." },
  { id: "kingfisher", tier: "uncommon", name: "Common Kingfisher", focal: { x: 212, y: 132, r: 40 }, feature: "dagger bill & orange cheek",
    fact: "Kingfishers dive headfirst after fish, closing a see-through eyelid to protect their eyes." },
  // ---------- more common parrots (ui/BirdArtNew.js) ----------
  { id: "goldencappedconure", name: "Golden-capped Conure", focal: { x: 188, y: 120, r: 36 }, feature: "golden-yellow crown",
    fact: "Golden-capped Conures live in Brazil's forests and are named for their sunny yellow crowns." },
  { id: "blackcappedconure", name: "Black-capped Conure", focal: { x: 186, y: 122, r: 36 }, feature: "dark cap & scalloped chest",
    fact: "Black-capped Conures are among the smallest conures, living in the foothills of the Andes." },
  { id: "greencheekedconure", name: "Green-cheeked Conure", focal: { x: 192, y: 136, r: 36 }, feature: "green cheeks under a dark head",
    fact: "Green-cheeked Conures are little clowns, famous for hanging upside down and 'dancing'." },
  { id: "crimsonbelliedconure", name: "Crimson-bellied Conure", focal: { x: 168, y: 196, r: 36 }, feature: "bright crimson belly",
    fact: "Crimson-bellied Conures only get their red bellies as adults; young birds are mostly green." },
  { id: "maroonbelliedconure", name: "Maroon-bellied Conure", focal: { x: 168, y: 196, r: 36 }, feature: "brownish-maroon belly patch",
    fact: "Maroon-bellied Conures live in Brazil's Atlantic Forest and chatter nonstop in small flocks." },
  { id: "bluethroatedconure", name: "Blue-throated Conure", focal: { x: 194, y: 146, r: 36 }, feature: "blue throat & red ear patch",
    fact: "Blue-throated Conures are endangered, surviving in small patches of Brazilian forest." },
  { id: "bluewingedparrotlet", name: "Blue-winged Parrotlet", focal: { x: 140, y: 176, r: 36 }, feature: "blue wing patch",
    fact: "Blue-winged Parrotlets are about as small as a sparrow, and pairs stay together for life." },
  { id: "pacificparrotlet", name: "Pacific Parrotlet", focal: { x: 186, y: 126, r: 34 }, feature: "blue streak behind the eye",
    fact: "Pacific Parrotlets weigh about as much as a few coins, but act like they're giant parrots." },
  { id: "spectacledparrotlet", name: "Spectacled Parrotlet", focal: { x: 196, y: 126, r: 32 }, feature: "blue ring around the eye",
    fact: "Spectacled Parrotlets are named for the bright blue 'glasses' around the male's eyes." },
  { id: "redrumpedparrot", name: "Red-rumped Parrot", focal: { x: 118, y: 190, r: 34 }, feature: "red rump patch",
    fact: "Red-rumped Parrots feed on the ground in pairs and are a common sight in Australian parks." },
  { id: "bourkesparrot", name: "Bourke's Parrot", focal: { x: 168, y: 196, r: 38 }, feature: "rosy-pink belly",
    fact: "Bourke's Parrots are most active at dawn and dusk, flying to waterholes in the half-light." },
  { id: "princessparrot", name: "Princess Parrot", focal: { x: 196, y: 140, r: 38 }, feature: "pink throat & sky-blue crown",
    fact: "Princess Parrots are named after Princess Alexandra and wander the deserts of central Australia." },
  { id: "regentparrot", name: "Regent Parrot", focal: { x: 132, y: 180, r: 38 }, feature: "yellow body with a red wing stripe",
    fact: "Regent Parrots, also called Rock Pebblers, nest in tree hollows along rivers in southern Australia." },
  { id: "superbparrot", name: "Superb Parrot", focal: { x: 196, y: 140, r: 38 }, feature: "yellow face & red throat band",
    fact: "Superb Parrots often nest in old, hollow river red gums and fly long distances to feed." },
  { id: "redwingedparrot", name: "Red-winged Parrot", focal: { x: 136, y: 180, r: 40 }, feature: "big red shoulder patch",
    fact: "Red-winged Parrots have a slow, floppy flight and live in the open woodlands of northern Australia." },
  { id: "waxbill", name: "Common Waxbill", focal: { x: 198, y: 126, r: 34 }, feature: "red eye stripe & waxy red bill",
    fact: "Waxbills are named for their bright red bills, which look like sealing wax." },
];

// Pearl's barn birds: farm and livestock birds. They're never in the normal
// quiz — only in Pearl's barn game — and they hatch (rare) from Pearl's egg.
export const BARN_BIRDS = [
  { id: "rooster", name: "Barnyard Rooster", focal: { x: 176, y: 70, r: 40 }, feature: "towering red comb",
    fact: "Roosters crow at dawn, but also any time of day to tell other roosters whose barnyard it is." },
  { id: "silkie", name: "Silkie Chicken", focal: { x: 176, y: 80, r: 42 }, feature: "fluffy white pom-pom crest",
    fact: "Silkie feathers have no barbs to hold them together, so they feel like fur — and Silkies have black skin." },
  { id: "rhodered", name: "Rhode Island Red", focal: { x: 140, y: 192, r: 44 }, feature: "deep rusty-red body",
    fact: "Rhode Island Reds are tough, friendly hens that lay brown eggs almost every day." },
  { id: "guinea", name: "Guinea Fowl", focal: { x: 192, y: 82, r: 34 }, feature: "bony casque on a blue head",
    fact: "Guinea fowl are the barnyard's alarm system: they shriek at anything new, from hawks to visitors." },
  { id: "quail", name: "Coturnix Quail", focal: { x: 196, y: 158, r: 36 }, feature: "pale eyebrow stripe",
    fact: "Coturnix Quail are tiny farm birds whose speckled eggs are about the size of a grape." },
  { id: "pekin", name: "Pekin Duck", focal: { x: 186, y: 112, r: 42 }, feature: "snow-white head & orange bill",
    fact: "Pekin Ducks are too heavy to fly, so they waddle everywhere in noisy little groups." },
  { id: "muscovy", name: "Muscovy Duck", focal: { x: 194, y: 108, r: 34 }, feature: "red, bumpy face",
    fact: "Muscovy Ducks barely quack — they hiss, and wag their tails when they're happy." },
  { id: "embden", name: "Embden Goose", focal: { x: 214, y: 76, r: 36 }, feature: "bright orange bill on a white head",
    fact: "Embden Geese are big white farm geese that guard their yard and honk at strangers." },
  { id: "whiteturkey", name: "White Turkey", focal: { x: 208, y: 116, r: 34 }, feature: "dangling red wattle & snood",
    fact: "A turkey's snood — the floppy bit over its beak — gets longer and redder when it's showing off." },
  { id: "barnswallow", name: "Barn Swallow", focal: { x: 70, y: 244, r: 42 }, feature: "long forked tail",
    fact: "Barn Swallows build mud-cup nests on barn rafters and come back to the same barn every year." },
  { id: "homingpigeon", name: "Homing Pigeon", focal: { x: 140, y: 250, r: 26 }, feature: "a racing band on its leg",
    fact: "Homing pigeons carried messages for thousands of years, flying home from hundreds of miles away." },
  // (moved here from the common birds; its old saves are moved over by ui/Points.js)
  { id: "pheasant", name: "Ring-necked Pheasant", focal: { x: 194, y: 146, r: 40 }, feature: "red face & white neck ring",
    fact: "Startled Ring-necked Pheasants burst into the air almost straight up." },
  { id: "buttonquail", name: "Button Quail", focal: { x: 198, y: 186, r: 32 }, feature: "black-and-white striped face",
    fact: "Button Quail are so small they fit in your palm, and the chicks are about the size of a bumblebee." },
];
/**
 * Colour morphs of a few common birds: collectibles only (common tier, from
 * eggs), never in the quiz (they'd share an answer with their base bird).
 * `base` is the bird they're drawn from (ui/BirdArtVariants.js has the colours).
 */
export const VARIANTS = [
  ["cockatiel", "lutino", "Lutino Cockatiel", "Lutinos lost the grey: all creamy-yellow, with red eyes."],
  ["cockatiel", "whiteface", "Whiteface Cockatiel", "Whiteface Cockatiels have no yellow or orange at all: just grey and white."],
  ["cockatiel", "pearl", "Pearl Cockatiel", "Pearl Cockatiels have scalloped spots; males often lose them as they grow up."],
  ["cockatiel", "cinnamon", "Cinnamon Cockatiel", "Cinnamon Cockatiels are a warm, brownish grey instead of cool grey."],
  ["cockatiel", "pied", "Pied Cockatiel", "Pied Cockatiels have random patches of pale feathers, so no two look alike."],
  ["budgie", "blue", "Sky Blue Budgerigar", "Blue budgies are missing the yellow pigment, which turns green feathers blue."],
  ["budgie", "white", "White Budgerigar", "White budgies keep just a ghost of their wavy markings."],
  ["budgie", "yellow", "Lutino Budgerigar", "Lutino budgies are bright yellow with red eyes and no dark markings."],
  ["budgie", "violet", "Violet Budgerigar", "The violet gene gives budgies a deep purple body."],
  ["budgie", "grey", "Grey Budgerigar", "Grey budgies come from a gene that mutes every colour to soft grey."],
  ["ringneck", "blue", "Blue Indian Ringneck", "Blue is one of the most popular ringneck colours, with a white neck ring."],
  ["ringneck", "lutino", "Lutino Indian Ringneck", "Lutino ringnecks are all yellow, with a rosy ring and red eyes."],
  ["ringneck", "turquoise", "Turquoise Indian Ringneck", "Turquoise ringnecks sit right between green and blue."],
  ["ringneck", "violet", "Violet Indian Ringneck", "Violet ringnecks are a soft lavender all over."],
  ["ringneck", "albino", "Albino Indian Ringneck", "Albino ringnecks are pure white with red eyes, and no neck ring at all."],
  ["canary", "redfactor", "Red Factor Canary", "Red Factor Canaries get their glowing orange-red partly from what they eat."],
  ["canary", "white", "White Canary", "White canaries have no yellow pigment, just snowy feathers."],
  ["canary", "variegated", "Variegated Canary", "Variegated canaries have dark patches, a throwback to wild green canaries."],
  ["canary", "cinnamon", "Cinnamon Canary", "Cinnamon canaries are a soft brown, with dark red eyes."],
  ["chicken", "black", "Black Australorp", "Australorps shine green in the sun and once held the record for most eggs laid in a year."],
  ["chicken", "white", "White Leghorn", "White Leghorns are slim, busy hens that lay big white eggs."],
  ["chicken", "buff", "Buff Orpington", "Buff Orpingtons are fluffy, golden, and famously cuddly."],
  ["chicken", "speckled", "Speckled Sussex", "Speckled Sussex hens get more white speckles every time they molt."],
  ["chicken", "barred", "Barred Rock", "Barred Rocks wear black-and-white stripes from beak to tail."],
  // the drawn pet birds: Heather and friends in the legendary tier (ui/BirdArtVariants.js PET_LOOKS)
  ["cockatiel", "heather", "Cartoon Heather", "Heather, drawn mid-glare. She's not mad at you. Probably."],
  ["canary", "canariana", "Cartoon Canariana", "Canariana Grande, drawn after the Baldnary incident. The feathers are growing back. Slowly."],
  ["budgie", "espresso", "Cartoon Espresso", "Espresso in periwinkle. She'd be hiding from the artist if she could."],
  ["budgie", "puffin", "Cartoon Puffin", "Puffin, drawn with his whole flock just out of frame. He'd never sit still alone."],
  ["budgie", "treetrunks", "Cartoon TreeTrunks", "TreeTrunks in lime green, looking calm before the storm."],
  ["budgie", "herbie", "Cartoon Herbie", "Herbie, drawn between snacks. There is always a next snack."],
  ["budgie", "maysilee", "Cartoon Maysilee", "Maysilee, drawn standing still for once. It took ages."],
  ["budgie", "wednesday", "Cartoon Wednesday", "Wednesday in white and blue. Her witchy side wouldn't fit on the page."],
  ["budgie", "butterfly", "Cartoon Butterfly", "Butterfly, drawn spot by spot. Every one of them counted."],
  ["budgie", "pearl", "Cartoon Pearl", "Pearl in soft tan, with ruby eyes. The whole aviary's gonna know his name."],
].map(([base, look, name, fact]) => ({ id: `${base}-${look}`, base, name, fact, ...(name.startsWith("Cartoon ") ? { tier: "legendary" } : {}) }));
/** A drawn bird or colour morph by id (for its name and fact on Aviary cards). */
export const drawnBird = (id) => BIRDS.find((b) => b.id === id) ?? VARIANTS.find((v) => v.id === id) ?? BARN_BIRDS.find((b) => `barn:${b.id}` === id);

export const BARN_TO_WIN = 10; // right answers to win Pearl's barn game
export const BARN_SPOT_TIME = 4; // s — less than Easy or Normal, with a dimmer, smaller light

// The axe: about 1 in 10 Birdination games, one round is an axe. Its right
// answer is "Pearl" — pick it and Pearl's barn game opens. Any other answer
// just moves on, no heart lost, and the answer is never shown.
export const AXE_CHANCE = 0.1;
export const AXE = { id: "axe", name: "Pearl", focal: { x: 192, y: 62, r: 40 }, feature: "…", fact: "", axe: true };

export const TOTAL_ROUNDS = 10; // birds per quiz (the scene picks them from your Aviary first)

function shuffled(random, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Pet birds (uncommon, rare, legendary looks) in a normal quiz: exactly one
// round a game is one of the looks you've unlocked, picked by tier weight
// (rarer looks less often). The answer is just which bird it is ("Espresso",
// whatever look), and the wrong answers are other pet birds.
export const PET_TIER_WEIGHTS = { uncommon: 6, rare: 3, legendary: 1 };

/** The pet round's look: [one pet id] picked by tier weight, or [] with no pets. */
export function pickPetRounds(random, pets) {
  if (!pets.length) return [];
  const total = pets.reduce((s, p) => s + (PET_TIER_WEIGHTS[p.tier] ?? 1), 0);
  let x = random() * total, k = 0;
  while (k < pets.length - 1 && (x -= PET_TIER_WEIGHTS[pets[k].tier] ?? 1) >= 0) k++;
  return [pets[k].id];
}

/**
 * order: the birds to ask about (ids); default a random TOTAL_ROUNDS of them.
 * extra: more birds to ask about besides BIRDS (the pet birds, built by the scene:
 * { id, name, focal, feature, fact, pet: true }).
 * Pearl's barn game passes its own pool (BARN_BIRDS), spotTime, rounds (questions
 * at most) and toWin (right answers that win, instead of getting through every round).
 */
export function createGame({ random = Math.random, order = null, level = "normal", extra = [], pool = null, spotTime = null, rounds = TOTAL_ROUNDS, toWin = null } = {}) {
  const st = {
    random, level, pool: pool ?? [...BIRDS, ...extra], spotTime: spotTime ?? SPOT_TIMES[level] ?? SPOT_TIME, round: 0, score: 0, lives: LIVES_BY_LEVEL[level] ?? LIVES, streak: 0, bestStreak: 0, correct: 0,
    totalRounds: rounds, toWin,
    order: (order ?? shuffled(random, BIRDS.map((b) => b.id))).slice(0, rounds), status: "playing", question: null,
  };
  nextQuestion(st);
  return st;
}

/** Set up the next bird: 4 choices (the answer + 3 others), in random order. */
export function nextQuestion(st) {
  if (st.round >= (st.totalRounds ?? TOTAL_ROUNDS)) return null;
  const id = st.order[st.round];
  st.round += 1;
  // wrong answers come from the same kind of bird (pet birds vs drawn birds) when there are enough
  const pool = st.pool ?? BIRDS;
  const me = pool.find((b) => b.id === id);
  // (one choice per name: every look of a pet bird is just "Heather")
  const distinct = (list) => {
    const seen = new Set([me?.name]);
    return list.filter((b) => b.id !== id && !seen.has(b.name) && seen.add(b.name));
  };
  // a pet look: the other pet birds (one choice each)
  const fill = distinct(shuffled(st.random, pool.filter((b) => !!b.pet === !!me?.pet)));
  const others = (fill.length >= 3 ? fill : distinct(shuffled(st.random, pool))).slice(0, 3).map((b) => b.id);
  st.question = { id, choices: shuffled(st.random, [id, ...others]), answered: false, timeLeft: st.spotTime ?? SPOT_TIME };
  return st.question;
}

export const birdById = (id) => BIRDS.find((b) => b.id === id);
/** A bird from this game's pool (drawn birds + any pet birds). */
export const birdIn = (st, id) => (st.pool ?? BIRDS).find((b) => b.id === id);

/** The spotlight starts this much bigger on bird 1 and shrinks steadily to SPOT_LAST on the last bird. */
export const SPOT_FIRST = 1.3;
export const SPOT_LAST = 0.65;
export function spotlightScale(round = 1) {
  const k = TOTAL_ROUNDS > 1 ? (Math.max(1, Math.min(TOTAL_ROUNDS, round)) - 1) / (TOTAL_ROUNDS - 1) : 0;
  return SPOT_FIRST + (SPOT_LAST - SPOT_FIRST) * k;
}

/**
 * Spotlight radius and drift after `elapsed` seconds on bird number `round`:
 * each bird's light is smaller than the last; within a round it widens ~40% and wanders a little.
 */
export function spotlightAt(bird, elapsed, round = 1, spotTime = SPOT_TIME) {
  const t = Math.min(1, elapsed / spotTime);
  return {
    x: bird.focal.x + Math.sin(elapsed * 1.3) * 6 * t,
    y: bird.focal.y + Math.cos(elapsed * 1.1) * 5 * t,
    r: bird.focal.r * spotlightScale(round) * (1 + 0.4 * t),
  };
}

/**
 * Where the spotlight points this round: a random part of the bird, so it's
 * not the same feature every time. isOpaque(x, y) says whether the bird's
 * picture has paint at that pixel; a spot counts only if the light would
 * fall mostly on the bird (not on empty background or a thin perch).
 * About 1 in 5 rounds use the bird's signature feature. Returns { x, y, r, signature }.
 */
export function pickSpot(bird, isOpaque, random = Math.random) {
  const { r } = bird.focal;
  const signature = { x: bird.focal.x, y: bird.focal.y, r, signature: true };
  if (!isOpaque || random() < 1 / 5) return signature;
  const coverage = (cx, cy) => {
    let hit = 0, n = 0;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const x = cx + (i * r * 0.8) / 2, y = cy + (j * r * 0.8) / 2;
      if (Math.hypot(x - cx, y - cy) > r * 0.8) continue;
      n++;
      if (isOpaque(Math.round(x), Math.round(y))) hit++;
    }
    return hit / n;
  };
  for (let k = 0; k < 300; k++) {
    const x = r + random() * (ART_SIZE - 2 * r);
    const y = r + random() * (ART_SIZE - 2 * r);
    if (coverage(x, y) >= 0.75) return { x, y, r, signature: false };
  }
  return signature;
}

/** Seconds the reveal stays up before the next bird comes on by itself. */
export const REVEAL_TIME = 5;

/** Points for a right answer with `timeLeft` seconds left, at the current streak. */
export function pointsFor(timeLeft, streak, spotTime = SPOT_TIME) {
  return 100 + Math.round((Math.min(timeLeft, spotTime) / spotTime) * 150) + Math.min(streak, 5) * 20;
}

/**
 * Answer with a bird id (or null when the time ran out).
 * Returns { correct, points, answer, lost, won }.
 */
export function answer(st, choice, timeLeft) {
  const q = st.question;
  const out = { correct: false, points: 0, answer: q?.id, lost: false, won: false };
  if (!q || q.answered || st.status !== "playing") return out;
  q.answered = true;
  if (choice === q.id) {
    out.correct = true;
    out.points = pointsFor(Math.max(0, timeLeft), st.streak, st.spotTime ?? SPOT_TIME);
    st.score += out.points;
    st.streak += 1;
    st.correct += 1;
    st.bestStreak = Math.max(st.bestStreak, st.streak);
  } else {
    st.streak = 0;
    st.lives -= 1;
    if (st.lives <= 0) { st.status = "lost"; out.lost = true; }
  }
  const done = st.toWin ? st.correct >= st.toWin : st.round >= (st.totalRounds ?? TOTAL_ROUNDS);
  if (st.status === "playing" && done) { st.status = "won"; out.won = true; }
  return out;
}

/**
 * Swap in the axe as the current question (it doesn't use up a round).
 * Its choices: "Pearl" + 3 other names from the pool. Returns the question.
 */
export function askAxe(st) {
  if (!st.pool.some((b) => b.id === AXE.id)) st.pool = [...st.pool, AXE];
  const others = shuffled(st.random, st.pool.filter((b) => !b.axe && b.name !== AXE.name))
    .filter((b, i, list) => list.findIndex((x) => x.name === b.name) === i).slice(0, 3).map((b) => b.id);
  st.question = { id: AXE.id, choices: shuffled(st.random, [AXE.id, ...others]), answered: false, timeLeft: st.spotTime ?? SPOT_TIME, axe: true };
  return st.question;
}

/** Answer the axe: true if it was "Pearl". No hearts, score or streak change either way. */
export function answerAxe(st, choice) {
  const q = st.question;
  if (!q?.axe || q.answered) return false;
  q.answered = true;
  return choice === AXE.id;
}
