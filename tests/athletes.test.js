import { describe, it, expect } from 'vitest';
import { checkAthletes, allAthletes } from '../scripts/check-athletes.mjs';
import { ATHLETES_RAW } from '../src/data/athletes.js';

describe('base d’athlètes', () => {
  const { errors, table } = checkAthletes(2026);

  it('aucun id ou QID en double, aucun pays inconnu, notes 60-99, aucun mineur', () => {
    expect(errors).toEqual([]);
  });

  it('chaque sport a des athlètes', () => {
    for (const t of table) expect(t.total, t.sport).toBeGreaterThan(0);
  });

  it('les athlètes choisis à la main gardent leur nom et leur note', () => {
    const list = allAthletes();
    for (const entry of ATHLETES_RAW.foot.split(';').slice(0, 20)) {
      const [name, , ovr] = entry.split('|');
      const a = list.find((x) => x.sport === 'foot' && x.name === name);
      expect(a.ovr, name).toBe(+ovr);
      expect(a.src, name).toBe('main');
    }
  });
});
