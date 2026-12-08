import { beforeEach, describe, expect, it } from 'vitest';
import { SM, freshSave } from './setup.js';

const card = () => SM.CARDS.find((c) => c.type === 'athlete' && c.rarity === 'RARE');

describe('collection', () => {
  beforeEach(() => freshSave(SM));

  it('every card has a unique id and a known rarity and sport', () => {
    const ids = new Set(SM.CARDS.map((c) => c.id));
    expect(ids.size).toBe(SM.CARDS.length);
    expect(SM.CARDS.length).toBeGreaterThan(1500);
    SM.CARDS.forEach((c) => {
      expect(SM.RARITIES[c.rarity]).toBeTruthy();
      expect(SM.sportById[c.sport]).toBeTruthy();
    });
  });

  it('addCard counts copies and keeps the best finish', () => {
    const c = card();
    expect(SM.addCard(c, 'STANDARD')).toBe(true);
    expect(SM.addCard(c, 'OR')).toBe(false);
    expect(SM.addCard(c, 'HOLO')).toBe(false);
    const o = SM.owned(c.id);
    expect(o.n).toBe(3);
    expect(o.best).toBe('OR');
    expect(o.fin).toEqual({ STANDARD: 1, OR: 1, HOLO: 1 });
    expect(SM.uniqueCount()).toBe(1);
  });

  it('removeCopy never removes the last copy and spares the best finish', () => {
    const c = card();
    SM.addCard(c, 'OR');
    SM.addCard(c, 'STANDARD');
    expect(SM.removeCopy(c.id)).toBe(true);
    expect(SM.owned(c.id)).toMatchObject({ n: 1, best: 'OR', fin: { OR: 1 } });
    expect(SM.removeCopy(c.id)).toBe(false);
  });

  it('collection score uses the best finish multiplier', () => {
    const c = card();
    SM.addCard(c, 'STANDARD');
    SM.addCard(c, 'OR');
    expect(SM.collectionScore()).toBe(Math.round(SM.RARITIES.RARE.score * SM.FINISHES.OR.mult));
  });
});
