/* ---------- Duels en ligne : ton équipe de Ligue contre celle d'un vrai joueur ---------- */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { s } from '../extras-state.js';

export const DUEL_MAX = 5; // duels récompensés par jour
export const DS = () => {
  const d = s().duel || (s().duel = { elo: 1000, day: '', n: 0, w: 0, l: 0, hist: [] });
  if (d.day !== U.today()) {
    d.day = U.today();
    d.n = 0;
  }
  return d;
};
export function duelTeamPayload() {
  const cards = (s().league.team || []).map((id) => {
    const o = id && SM.owned(id);
    return o ? { id, fin: o.best || 'STANDARD' } : null;
  });
  return { v: 2, cards, elo: DS().elo, w: DS().w, l: DS().l };
}
