/* ======================= RÉCOMPENSE QUOTIDIENNE ======================= */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { M } from '../modes.js';
import { ui } from '../../ui/ui.js';

const DAILY = [
  { coins: 200 },
  { packs: { classic: 1 } },
  { shards: 80 },
  { coins: 400 },
  { packs: { premium: 1 } },
  { shards: 200, coins: 300 },
  { packs: { legendes: 1 } },
];
M.dailyModal = () => {
  const s = SM.save;
  const today = U.today();
  const claimed = s.daily.last === today;
  let streak = s.daily.streak;
  if (!claimed && s.daily.last && U.daysBetween(s.daily.last, today) > 1) streak = 0;
  const dayIdx = claimed ? (streak - 1) % 7 : streak % 7;
  const sheet = ui.modal(
    `<h2 class="center">📅 Récompenses quotidiennes</h2><p class="muted center">Connecte-toi chaque jour : le 7e jour, un booster Légendes t'attend !</p>
      <div class="cal">${DAILY.map((r, i) => `<div class="cal-day ${i < dayIdx || (claimed && i === dayIdx) ? 'got' : ''} ${i === dayIdx && !claimed ? 'today' : ''} ${i === 6 ? 'big' : ''}"><small>Jour ${i + 1}</small><span class="cal-ico">${r.packs ? '🎴' : r.shards && !r.coins ? '💎' : '🪙'}</span><b>${SM.rewardText(r)}</b></div>`).join('')}</div>
      <button class="btn gold wide" id="claimDaily" ${claimed ? 'disabled' : ''}>${claimed ? 'Reviens demain !' : 'Récupérer'}</button>`,
    { cls: 'daily-sheet' }
  );
  const b = U.$('#claimDaily', sheet);
  if (b && !claimed)
    b.onclick = () => {
      const r = DAILY[dayIdx];
      SM.grant(r);
      s.daily.last = today;
      s.daily.streak = streak + 1;
      SM.addXP(30);
      SM.persist();
      SM.sfx.fanfare();
      SM.fx.confetti(['#fde68a', '#34d399', '#fff']);
      ui.toast(`🎁 Jour ${dayIdx + 1} : ${SM.rewardText(r)}`, 'gold');
      ui.closeModal();
      ui.render();
    };
};
