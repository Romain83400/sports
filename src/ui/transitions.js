/* ======================= TRANSITIONS D'ONGLETS ======================= */
import { SM } from '../core/sm.js';
import { U } from '../core/utils.js';

const ORDER = ['shop', 'coll', 'play', 'quests', 'forge'];
const go0 = SM.ui.go;
SM.ui.go = (t, sub) => {
  const from = SM.ui.current ? SM.ui.current() : null,
    main = U.$('#main');
  if (from && from !== t) {
    const d = ORDER.indexOf(t) > ORDER.indexOf(from) ? 'r' : 'l';
    main.classList.remove('sw-r', 'sw-l');
    void main.offsetWidth;
    main.classList.add('sw-' + d);
    clearTimeout(SM.ui._swT);
    SM.ui._swT = setTimeout(() => main.classList.remove('sw-r', 'sw-l'), 420);
  }
  go0(t, sub);
  const btn = U.$(`.nav-btn[data-tab="${t}"]`);
  if (btn) {
    // Relance l'animation deux images plus tard plutôt qu'en lisant offsetWidth : lire une taille juste après
    // avoir construit le nouvel écran forçait le calcul immédiat de toute sa mise en page.
    btn.classList.remove('pop');
    requestAnimationFrame(() => requestAnimationFrame(() => btn.classList.add('pop')));
  }
};
