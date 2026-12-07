// A tiny go-between so the win/loss tracker (ui/Secrets.js) and the jumpscare
// can set off a secret mini-game without importing the mini-games themselves
// (which pull in Phaser and the browser). ui/SecretGames.js registers itself here.
let starter = null;
export const setSecretStarter = (fn) => { starter = fn; };
/** Set off a secret mini-game by name (ui/SecretGames.js SECRET_GAMES). */
export const triggerSecretGame = (name, scene) => starter?.(name, scene) ?? false;
