/* Ouverture des boosters : double clic, enchaînement, état de la scène (jsdom, minuteries simulées). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SM, seedRandom, freshSave } from './setup.js';
import '../src/ui/sport-art.js';
import '../src/ui/card-render.js';

const quiet = new Proxy({}, { get: () => () => {} });
const $ = (sel) => document.querySelector(sel);
const tear = () => {
  const pack = $('#opening .op-pack .pack');
  pack.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  pack.dispatchEvent(new Event('pointerup', { bubbles: true }));
};

beforeEach(() => {
  vi.useFakeTimers();
  seedRandom(3);
  freshSave(SM);
  SM.save.packs = { classic: 5 };
  document.body.innerHTML = '<div id="opening" class="overlay"></div><div id="walkout" class="overlay"></div>';
  Element.prototype.setPointerCapture = () => {};
  SM.sfx = quiet;
  SM.fx = quiet;
  SM.hydrate = () => {};
  SM.prefetchPhotos = () => {};
  SM.walkout = () => Promise.resolve();
  SM.track = () => {};
  SM.persist = () => {};
  SM.ui = { render() {}, refreshHUD() {}, toast() {}, toastQueue: [], inspect() {} };
});
afterEach(() => {
  if (SM.scene.isBusy()) SM.scene.close();
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
});

/* déchire le booster, « Tout révéler », puis laisse finir les animations */
async function revealToSummary() {
  tear();
  await vi.advanceTimersByTimeAsync(700);
  $('#opening .op-skip').click();
  await vi.advanceTimersByTimeAsync(500);
}

describe('opening a booster', () => {
  it('spends one booster for a double click on « Ouvrir »', () => {
    SM.buyOrOpen('classic', 'inventory');
    SM.buyOrOpen('classic', 'inventory');
    expect(SM.save.packs.classic).toBe(4);
    expect(SM.save.stats.packs).toBe(1);
    expect(SM.scene.isBusy()).toBe(true);
  });

  it('refuses another booster while the cards are being revealed', async () => {
    SM.buyOrOpen('classic', 'inventory');
    tear();
    await vi.advanceTimersByTimeAsync(700);
    SM.buyOrOpen('classic', 'inventory');
    expect(SM.save.packs.classic).toBe(4);
  });

  it('opens exactly one more booster for a double click on « Ouvrir le suivant »', async () => {
    SM.buyOrOpen('classic', 'inventory');
    await revealToSummary();
    expect($('#opening .op-summary').classList.contains('hidden')).toBe(false);
    expect(SM.scene.isBusy()).toBe(false);
    const again = $('#opening .sum-again');
    again.click();
    again.click();
    expect(SM.save.packs.classic).toBe(3);
    expect($('#opening .op-pack')).not.toBeNull();
  });

  it('chains ten boosters in a row without losing one', async () => {
    SM.save.packs.classic = 10;
    SM.buyOrOpen('classic', 'inventory');
    for (let i = 1; i < 10; i++) {
      await revealToSummary();
      $('#opening .sum-again').click();
    }
    await revealToSummary();
    expect(SM.save.packs.classic).toBeUndefined();
    expect(SM.save.stats.packs).toBe(10);
    expect($('#opening .sum-again')).toBeNull();
  });

  it('starts each opening with a clean scene (no glow left from the previous one)', async () => {
    SM.buyOrOpen('classic', 'inventory');
    await revealToSummary();
    $('#opening').classList.add('hot');
    $('#opening .sum-again').click();
    expect($('#opening').className).toBe('overlay open');
  });

  it('does not rebuild the card stack over the summary when « Tout révéler » comes during the tear', async () => {
    SM.buyOrOpen('classic', 'inventory');
    tear();
    $('#opening .op-close').click(); // pendant la déchirure : tout révéler
    await vi.advanceTimersByTimeAsync(2000);
    expect($('#opening .op-summary').classList.contains('hidden')).toBe(false);
    expect($('#opening .op-skip').classList.contains('hidden')).toBe(true);
    expect($('#opening .op-stack').innerHTML).toBe('');
  });

  it('remembers « Tout révéler » pressed during a walkout', async () => {
    const ends = [];
    SM.walkout = vi.fn(() => new Promise((r) => ends.push(r)));
    SM.buyOrOpen('classic', 'inventory');
    tear();
    await vi.advanceTimersByTimeAsync(700);
    // chaque carte devient légendaire le temps du test : la 1re retournée lance un walkout
    const ranks = Object.entries(SM.RARITIES).map(([k, r]) => [k, r.rank]);
    ranks.forEach(([k]) => (SM.RARITIES[k].rank = 5));
    try {
      $('#opening .op-stack').click();
      expect(SM.walkout).toHaveBeenCalledTimes(1);
      $('#opening .op-skip').click(); // pendant le walkout : avant, ce clic était perdu
      expect($('#opening .op-summary').classList.contains('hidden')).toBe(true);
      ends[0]();
      await vi.advanceTimersByTimeAsync(0);
    } finally {
      ranks.forEach(([k, r]) => (SM.RARITIES[k].rank = r));
    }
    expect($('#opening .op-summary').classList.contains('hidden')).toBe(false);
  });

  it('ignores timers of a closed scene', async () => {
    SM.buyOrOpen('classic', 'inventory');
    tear();
    SM.scene.close();
    await vi.advanceTimersByTimeAsync(2000);
    expect($('#opening').classList.contains('open')).toBe(false);
    expect(SM.scene.isBusy()).toBe(false);
  });
});
