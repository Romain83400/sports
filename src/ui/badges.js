/* ---------- Badges ---------- */
import { SM } from '../core/sm.js';
import { U } from '../core/utils.js';
import { ui } from './ui.js';

const origHUD = ui.refreshHUD;
ui.refreshHUD = () => {
  origHUD();
  const a = SM.albumReady(),
    p = SM.passReady();
  const cb = U.$('[data-tab="coll"] .badge');
  const setN = SM.setRewardsReady() + a;
  cb.classList.toggle('show', setN > 0);
  cb.textContent = setN || '';
  const qb = U.$('[data-tab="quests"] .badge');
  const qn = (+qb.textContent || 0) + p;
  qb.classList.toggle('show', qn > 0);
  qb.textContent = qn || '';
};
