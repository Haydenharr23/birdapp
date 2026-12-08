// When to show an ad between games (App Store build). Pure logic, no Phaser.
//
// A full-screen ad can play when the player leaves a finished game (a button on
// the end-of-game dialog), never during play. Supporters never see them.

/** No ads until the player has finished this many games (let them settle in first). */
export const FIRST_AD_AFTER = 3;
/** Then at most one ad every this many finished games… */
export const AD_EVERY = 3;
/** …and never two within this long. */
export const AD_MIN_GAP_MS = 3 * 60 * 1000;

/** The ads record kept in settings: { games, sinceAd, lastAt }. */
export const emptyAdState = () => ({ games: 0, sinceAd: 0, lastAt: 0 });

/** A game just finished: count it. Returns the new record. */
export function countGame(state) {
  const s = { ...emptyAdState(), ...(state || {}) };
  return { ...s, games: s.games + 1, sinceAd: s.sinceAd + 1 };
}

/** Is it time for an ad? */
export function adDue(state, now, supporter = false) {
  if (supporter) return false;
  const s = { ...emptyAdState(), ...(state || {}) };
  return s.games >= FIRST_AD_AFTER && s.sinceAd >= AD_EVERY && now - s.lastAt >= AD_MIN_GAP_MS;
}

/** An ad was shown: reset the count. */
export const adShown = (state, now) => ({ ...emptyAdState(), ...(state || {}), sinceAd: 0, lastAt: now });
