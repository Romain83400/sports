import { beforeEach, describe, expect, it } from 'vitest';
import { SM, seedRandom, freshSave } from './setup.js';

const rank = (p) => SM.RARITIES[p.card.rarity].rank;

describe('pack definitions', () => {
  it('resolves static, sport, category and limited packs', () => {
    expect(SM.getPack('classic').count).toBe(5);
    expect(SM.getPack('sport:foot').sport).toBe('foot');
    expect(SM.getPack('cat:COLL').name).toBe(SM.CATEGORIES.COLL.name);
    expect(SM.getPack('ltd').ltd).toBe(true);
    expect(SM.getPack('nope')).toBeNull();
  });
});

describe('pack opening', () => {
  beforeEach(() => {
    seedRandom(7);
    freshSave(SM);
  });

  it('gives the advertised number of cards and adds them to the collection', () => {
    const pulls = SM.generatePulls('classic');
    expect(pulls).toHaveLength(5);
    pulls.forEach((p) => expect(SM.owned(p.card.id)).toBeTruthy());
  });

  it('reveals cards from least to most rare', () => {
    for (let i = 0; i < 50; i++) {
      const r = SM.generatePulls('classic').map((p) => rank(p) * 10 + SM.FINISHES[p.fin].rank);
      expect(r).toEqual([...r].sort((a, b) => a - b));
    }
  });

  it.each([
    ['premium', 3],
    ['legendes', 4],
  ])('%s guarantees rarity rank >= %i', (id, min) => {
    for (let i = 0; i < 200; i++) expect(Math.max(...SM.generatePulls(id).map(rank))).toBeGreaterThanOrEqual(min);
  });

  it('prestige gives only Légendaire+ cards', () => {
    for (let i = 0; i < 100; i++) SM.generatePulls('prestige').forEach((p) => expect(rank(p)).toBeGreaterThanOrEqual(4));
  });

  it('themed packs only contain matching cards', () => {
    for (let i = 0; i < 50; i++) {
      SM.generatePulls('france').forEach((p) => expect(p.card.cc).toBe('FR'));
      SM.generatePulls('sport:tennis').forEach((p) => expect(p.card.sport).toBe('tennis'));
    }
  });

  it('pity timer forces an Épique+ after 10 packs without one', () => {
    SM.save.pity.epic = 9;
    SM.save.pity.leg = 0;
    SM.save.pity.special = 0;
    const pulls = SM.generatePulls('classic');
    expect(Math.max(...pulls.map(rank))).toBeGreaterThanOrEqual(3);
    expect(SM.save.pity.epic).toBe(0);
  });

  it('pity timer forces a Légendaire+ after 40 packs without one', () => {
    SM.save.pity.leg = 39;
    expect(Math.max(...SM.generatePulls('classic').map(rank))).toBeGreaterThanOrEqual(4);
  });
});

describe('odds', () => {
  beforeEach(() => {
    seedRandom(42);
    freshSave(SM);
  });

  it('rarity frequencies of a classic pack match the weights', () => {
    const counts = {};
    let n = 0;
    for (let i = 0; i < 4000; i++) {
      SM.save.pity = { epic: 0, leg: 0, special: 0 }; // no guarantee on the last card
      SM.generatePulls('classic').forEach((p) => {
        counts[p.card.rarity] = (counts[p.card.rarity] || 0) + 1;
        n++;
      });
    }
    const cfg = SM.getPack('classic');
    const w = SM.RAR_ORDER.map((k) => {
      const R = SM.RARITIES[k];
      let x = R.weight;
      if (R.rank >= 3) x *= cfg.boost;
      if (R.rank >= 6) x *= cfg.special;
      return [k, x];
    });
    const total = w.reduce((a, [, x]) => a + x, 0);
    for (const [k, x] of w) {
      const expected = x / total,
        got = (counts[k] || 0) / n;
      // 4 standard deviations of a binomial proportion, plus a small absolute floor
      const tol = 4 * Math.sqrt((expected * (1 - expected)) / n) + 0.001;
      expect(Math.abs(got - expected), k).toBeLessThan(tol);
    }
  });

  it('finish frequencies match the configured chances', () => {
    const n = 200000,
      counts = {};
    for (let i = 0; i < n; i++) {
      const f = SM.rollFinish(1);
      counts[f] = (counts[f] || 0) + 1;
    }
    const special = Object.keys(SM.FINISHES).filter((f) => f !== 'STANDARD');
    for (const f of special) {
      const p = SM.FINISHES[f].chance,
        got = (counts[f] || 0) / n;
      expect(Math.abs(got - p), f).toBeLessThan(4 * Math.sqrt((p * (1 - p)) / n) + 0.0005);
    }
    const pStd = 1 - special.reduce((a, f) => a + SM.FINISHES[f].chance, 0);
    expect(counts.STANDARD / n).toBeCloseTo(pStd, 2);
  });
});

describe('card draw index', () => {
  /* l'ancien tirage, qui filtrait toutes les cartes à chaque carte : le nouveau doit donner exactement les mêmes cartes */
  function oldPick(rarity, pool) {
    let rk = SM.RARITIES[rarity].rank,
      cands = [];
    while (rk >= 0) {
      const r = SM.RAR_ORDER[rk];
      cands = pool.filter((c) => c.rarity === r);
      if (cands.length) break;
      rk--;
    }
    if (!cands.length) cands = pool.length ? pool : SM.CARDS;
    if (Math.random() < 0.25) {
      const miss = cands.filter((c) => !SM.owned(c.id));
      if (miss.length) return miss[Math.floor(Math.random() * miss.length)];
    }
    return cands[Math.floor(Math.random() * cands.length)];
  }

  it('draws exactly the same cards as before for the same random numbers', () => {
    freshSave(SM);
    SM.CARDS.slice(0, 400).forEach((c) => SM.addCard(c));
    const foot = SM.CARDS.filter((c) => c.sport === 'foot');
    for (const pool of [SM.CARDS, foot]) {
      for (const rar of SM.RAR_ORDER) {
        for (let seed = 1; seed <= 100; seed++) {
          seedRandom(seed);
          const a = oldPick(rar, pool);
          seedRandom(seed);
          expect(SM.pickCard(rar, pool)).toBe(a);
        }
      }
    }
  });
});
