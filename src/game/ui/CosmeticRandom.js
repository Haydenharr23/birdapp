// The real Math.random, kept before anything seeds it. A ⚔️ race or 📅 daily
// puzzle seeds Math.random so everyone gets the same board; anything that only
// changes looks or sounds (music, bird pictures, transitions…) uses this
// instead, so it never uses up the seeded numbers and boards stay identical
// whatever birds you own or how long the music has played.
export const cosmeticRandom = Math.random.bind(Math);
