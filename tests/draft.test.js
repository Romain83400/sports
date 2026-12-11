import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { SM } from './setup.js';
import { migrateSave } from '../src/core/save.js';
import {
  MAX_SCORE,
  MIN_OVR,
  ROUNDS,
  bestScore,
  dayDraft,
  draftReward,
  draftScore,
  draftStars,
  validScore,
} from '../src/features/draft/draft-rules.js';

const athletes = () => SM.CARDS.filter((c) => c.type === 'athlete');
const card = (id, ovr, cc, sport) => ({ id, ovr, cc, sport });

describe('draft du jour', () => {
  it('donne le même tirage à tout le monde le même jour, un autre le lendemain', () => {
    const a = dayDraft('2026-12-11', athletes());
    const b = dayDraft('2026-12-11', athletes().slice().reverse());
    const c = dayDraft('2026-12-12', athletes());
    const ids = (d) => d.rounds.flat().map((x) => x.id);
    expect(ids(a)).toEqual(ids(b));
    expect(ids(a)).not.toEqual(ids(c));
  });

  it('propose 11 tours de 3 cartes différentes, une par palier de note', () => {
    for (const day of ['2026-01-01', '2026-06-15', '2026-12-11', '2027-03-03']) {
      const d = dayDraft(day, athletes());
      expect(d.rounds).toHaveLength(ROUNDS);
      expect(d.sports).toHaveLength(3);
      expect(d.countries).toHaveLength(3);
      const all = d.rounds.flat();
      expect(new Set(all.map((c) => c.id)).size).toBe(ROUNDS * 3);
      d.rounds.forEach((r) => {
        expect(r).toHaveLength(3);
        const sorted = r.map((c) => c.ovr).sort((x, y) => y - x);
        expect(sorted[0]).toBeGreaterThanOrEqual(89);
        expect(sorted[2]).toBeGreaterThanOrEqual(MIN_OVR);
        expect(sorted[2]).toBeLessThanOrEqual(82);
      });
    }
  });

  it('compte les notes et les paires de même pays (+3) et même sport (+2)', () => {
    const team = [card('a', 90, 'FR', 'foot'), card('b', 80, 'FR', 'foot'), card('c', 85, 'FR', 'tennis'), card('d', 70, 'US', 'golf')];
    const s = draftScore(team);
    expect(s.base).toBe(325);
    // FR ×3 → 3 paires × 3 = 9 ; foot ×2 → 1 paire × 2 = 2
    expect(s.bonus).toBe(11);
    expect(s.total).toBe(336);
    expect(s.links.map((l) => [l.key, l.n, l.pts])).toEqual([
      ['FR', 3, 9],
      ['foot', 2, 2],
    ]);
  });

  it('trouve le score parfait (vérifié contre toutes les équipes sur un petit tirage)', () => {
    const rounds = [
      [card('a', 95, 'US', 'basket'), card('b', 80, 'FR', 'foot'), card('c', 78, 'FR', 'rugby')],
      [card('d', 92, 'BR', 'foot'), card('e', 84, 'FR', 'foot'), card('f', 77, 'IT', 'velo')],
      [card('g', 90, 'JP', 'judo'), card('h', 83, 'FR', 'rugby'), card('i', 79, 'FR', 'foot')],
    ];
    let brute = 0;
    for (const x of rounds[0]) for (const y of rounds[1]) for (const z of rounds[2]) brute = Math.max(brute, draftScore([x, y, z]).total);
    expect(bestScore(rounds)).toBe(brute);
  });

  it('calcule le score parfait du jour assez vite', () => {
    const d = dayDraft('2026-12-11', athletes());
    const t = performance.now();
    const best = bestScore(d.rounds);
    expect(performance.now() - t).toBeLessThan(1500);
    const greedy = draftScore(d.rounds.map((r) => r.reduce((m, c) => (c.ovr > m.ovr ? c : m)))).total;
    expect(best).toBeGreaterThanOrEqual(greedy);
    expect(best).toBeLessThanOrEqual(MAX_SCORE);
  });

  it('récompense selon la part du score parfait', () => {
    expect([draftStars(70), draftStars(85), draftStars(92), draftStars(99)]).toEqual([0, 1, 2, 3]);
    expect(draftReward(50)).toBe(80);
    expect(draftReward(100)).toBe(320);
  });

  it("n'affiche que des scores en ligne plausibles, avec le même plafond que la base", () => {
    expect(validScore(900)).toBe(true);
    expect([validScore(-1), validScore(MAX_SCORE + 1), validScore('900'), validScore(1.5)]).toEqual([false, false, false, false]);
    expect(readFileSync('supabase.sql', 'utf8')).toContain(`check (score between 0 and ${MAX_SCORE})`);
  });

  it('ajoute le draft aux anciennes sauvegardes sans rien perdre', () => {
    const s = migrateSave({ coins: 42, coll: {} });
    expect(s.coins).toBe(42);
    expect(s.draft).toEqual({ date: '', picks: [], score: 0, sent: false, reward: 0, record: 0, played: 0 });
    const kept = migrateSave({ draft: { date: '2026-12-11', picks: ['x'], record: 900 } });
    expect(kept.draft).toMatchObject({ date: '2026-12-11', picks: ['x'], record: 900, played: 0 });
  });
});
