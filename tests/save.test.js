import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SM } from './setup.js';
import { migrateSave } from '../src/core/save.js';

const someId = () => SM.CARDS[0].id;

describe('save / load', () => {
  beforeEach(() => localStorage.clear());

  it('starts a new player with the default save', () => {
    const s = SM.loadSave();
    expect(s).toMatchObject({ v: 7, coins: 600, shards: 100, level: 1, onboarded: false });
  });

  it('round-trips through localStorage', () => {
    SM.save = SM.defaultSave();
    SM.addCard(SM.CARDS[0], 'HOLO');
    SM.save.coins = 1234;
    SM.persist();
    SM.flushSave();
    const s = SM.loadSave();
    expect(s.coins).toBe(1234);
    expect(s.coll[someId()]).toMatchObject({ n: 1, best: 'HOLO' });
  });

  it('fills settings and counters missing from old saves', () => {
    const s = migrateSave({ coins: 50, coll: {}, settings: { sound: false } });
    expect(s.coins).toBe(50);
    expect(s.settings).toMatchObject({ sound: false, vibrate: true, photos: true, photosV: 2 });
    expect(s.pity).toEqual({ epic: 0, leg: 0, special: 0 });
    expect(s.stats.packs).toBe(0);
  });

  it('migrates the old CHROME finish to REFRACTEUR and drops unknown cards', () => {
    const id = someId();
    const s = migrateSave({
      coll: {
        [id]: { n: 3, fin: { CHROME: 2, REFRACTEUR: 1 }, best: 'CHROME' },
        'carte-supprimee': { n: 1, fin: { STANDARD: 1 }, best: 'STANDARD' },
      },
    });
    expect(s.coll[id]).toMatchObject({ n: 3, fin: { REFRACTEUR: 3 }, best: 'REFRACTEUR' });
    expect(s.coll['carte-supprimee']).toBeUndefined();
  });

  it('keeps a backup instead of losing an unreadable save', () => {
    localStorage.setItem(SM.SAVE_KEY, '{not json');
    const s = SM.loadSave();
    expect(s.coins).toBe(600);
    expect(localStorage.getItem(SM.SAVE_KEY + '_backup')).toBe('{not json');
  });
});

describe('grouped save writes', () => {
  let writes;
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    SM.save = SM.defaultSave();
    writes = 0;
    const set = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (k, v) {
      if (k === SM.SAVE_KEY) writes++;
      return set.call(this, k, v);
    });
  });
  afterEach(() => {
    SM.dropPendingSave();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('writes once for a burst of changes (a booster calls persist many times)', () => {
    for (let i = 0; i < 15; i++) {
      SM.save.coins = i;
      SM.persist();
    }
    expect(writes).toBe(0);
    vi.advanceTimersByTime(300);
    expect(writes).toBe(1);
    expect(SM.loadSave().coins).toBe(14);
  });

  it('never waits more than 300 ms, even if changes keep coming', () => {
    for (let t = 0; t < 1000; t += 100) {
      SM.persist();
      vi.advanceTimersByTime(100);
    }
    expect(writes).toBeGreaterThanOrEqual(3);
  });

  it('writes right away when the app goes to the background or closes', () => {
    SM.save.coins = 77;
    SM.persist();
    window.dispatchEvent(new Event('pagehide'));
    expect(writes).toBe(1);
    expect(SM.loadSave().coins).toBe(77);
    SM.persist();
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.visibilityState;
    expect(writes).toBe(2);
    vi.advanceTimersByTime(1000);
    expect(writes).toBe(2);
  });

  it('does not write the old game back over a save that replaced it', () => {
    SM.save.coins = 1;
    SM.persist();
    SM.replaceSave({ ...SM.defaultSave(), coins: 999 }, { source: 'tab' });
    vi.advanceTimersByTime(1000);
    window.dispatchEvent(new Event('pagehide'));
    expect(writes).toBe(0);
  });
});
