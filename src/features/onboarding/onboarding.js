/* ======================= ACCUEIL (premier lancement) ======================= */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { M } from '../modes.js';
import { ui } from '../../ui/ui.js';

M.onboarding = () => {
  const sh = ui.modal(
    `<div class="onb">
      <div class="onb-logo">SPORTS<span>MASTERS</span></div>
      <p>Collectionne <b>${U.fmt(SM.CARDS.length)} cartes</b> d'athlètes de <b>${SM.SPORTS.length} sports</b> : football, basket, tennis, F1, rugby, judo, esport, pétanque…</p>
      <div class="onb-rars">${SM.RAR_ORDER.map((r) => `<span style="color:${SM.RARITIES[r].color}">${SM.RAR_ICON[r]} ${SM.RARITIES[r].label}</span>`).join('')}</div>
      <p class="muted">+ des finitions Holo, Chrome, Or, Prisme et la mythique Matière noire.</p>
      <div class="onb-gift"><div class="tilt-zone">${SM.packHTML('premium')}</div><div><b>Cadeau de bienvenue</b><br>2 boosters Classique, 1 Premium, 600 🪙 et 100 💎</div></div>
      <button class="btn gold wide" id="go">C'est parti !</button></div>`,
    { sticky: true, cls: 'onb-sheet' }
  );
  U.$('#go', sh).onclick = () => {
    SM.save.onboarded = true;
    SM.persist();
    ui.closeModal();
    SM.sfx.fanfare();
    setTimeout(() => SM.buyOrOpen('premium', 'inventory'), 350);
  };
};
