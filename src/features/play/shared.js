/* ======================= ÉCRAN JOUER ======================= */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';

export const MINI_CAP = 3000;
export function miniEarn(n) {
  const m = SM.save.mini;
  if (m.date !== U.today()) {
    m.date = U.today();
    m.earned = 0;
  }
  const g = Math.max(0, Math.min(n, MINI_CAP - m.earned));
  m.earned += g;
  SM.save.coins += g;
  return g;
}

export const back = () => `<button class="back" data-mode="hub">‹ Jouer</button>`;
