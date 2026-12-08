/* Loads the game logic (no screens) into jsdom, in the same order as src/main.js. */
import '../src/data/index.js';
import '../src/core/utils.js';
import '../src/core/rarity.js';
import '../src/core/cards.js';
import '../src/core/save.js';
import '../src/core/collection.js';
import '../src/features/packs/packs.js';
export { SM } from '../src/core/sm.js';

/* Deterministic Math.random (mulberry32) so statistical tests never flake. */
export function seedRandom(seed = 1) {
  let a = seed >>> 0;
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function freshSave(SM) {
  SM.save = SM.defaultSave();
  return SM.save;
}
