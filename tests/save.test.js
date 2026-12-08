import { beforeEach, describe, expect, it } from 'vitest';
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
