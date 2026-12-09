// A tiny go-between so the win/loss tracker (ui/Secrets.js) and the jumpscare
// can set off a secret mini-game without importing the mini-games themselves
// (which pull in Phaser and the browser). ui/SecretGames.js registers itself here.
let starter = null;
export const setSecretStarter = (fn) => { starter = fn; };
/** Set off a secret mini-game by name (ui/SecretGames.js SECRET_GAMES). */
export const triggerSecretGame = (name, scene, opts) => starter?.(name, scene, opts) ?? false; // opts: { keep, onSkip } (ui/SecretGames.js startSecretGame)

// Hidden tasks that can happen in ordinary play (3 strawberry combos, a whole
// Flocking game without a tap, 5 losses in a row…) only set off their mini-game
// until you've won its secret. After that it's replayed from 🏠 → Mini-games, so
// a game never gets interrupted "for no reason". (ui/SecretGames.js registers the check.)
let wanted = () => true;
export const setSecretWanted = (fn) => { wanted = fn; };
/** Should this hidden task still set off its mini-game? (false once its secret is really yours) */
export const secretGameWanted = (name) => wanted(name);
