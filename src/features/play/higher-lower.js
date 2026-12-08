/* ---------- Plus ou Moins ---------- */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { back, miniEarn } from './shared.js';
import { ui } from '../../ui/ui.js';

let hl = null;
const hlPool = () => SM.CARDS.filter((c) => c.type === 'athlete');
function hlNew() {
  const p = hlPool();
  const a = U.pick(p);
  let b;
  do {
    b = U.pick(p);
  } while (b.ovr === a.ovr || b.id === a.id);
  return { a, b, streak: hl ? hl.streak : 0, pot: hl ? hl.pot : 0, shown: false };
}
export function hlView() {
  if (!hl) hl = hlNew();
  return `${back()}<h2>📊 Plus ou Moins</h2><p class="muted">La carte de droite a-t-elle une note plus haute ou plus basse ? Chaque bonne réponse grossit la cagnotte.</p>
      <div class="hl-stats"><span>🔥 Série <b>${hl.streak}</b></span><span>💰 Cagnotte <b>${hl.pot} 🪙</b></span><button class="btn gold sm" id="hlCash" ${hl.pot ? '' : 'disabled'}>Encaisser</button></div>
      <div class="duel tilt-zone"><div class="duel-side">${SM.cardHTML(hl.a)}</div><div class="vs">?</div><div class="duel-side">${SM.cardHTML(hl.b, { cls: hl.shown ? '' : 'hide-ovr' })}</div></div>
      <div class="hl-btns"><button class="btn green" data-hl="up">⬆ Plus haute</button><button class="btn red" data-hl="down">⬇ Plus basse</button></div>
      <div class="match-log" id="hlLog"></div>`;
}
export function hlBind() {
  const main = U.$('#main');
  U.$$('[data-hl]', main).forEach(
    (b) =>
      (b.onclick = () => {
        if (hl.shown) return;
        hl.shown = true;
        const ok = (b.dataset.hl === 'up') === hl.b.ovr > hl.a.ovr;
        if (ok) {
          hl.streak++;
          hl.pot += 30 + hl.streak * 10;
          SM.sfx.good();
          SM.track('hl', hl.streak);
          if (hl.streak > SM.save.stats.hlBest) SM.save.stats.hlBest = hl.streak;
        } else {
          SM.sfx.bad();
        }
        ui.render();
        U.$('#hlLog').textContent = ok ? `✅ ${hl.b.name} : ${hl.b.ovr}` : `❌ Raté ! ${hl.b.name} : ${hl.b.ovr}. Cagnotte perdue.`;
        setTimeout(() => {
          if (ok) {
            const keep = hl.b;
            hl = Object.assign(hlNew(), { a: keep });
            let b2;
            do {
              b2 = U.pick(hlPool());
            } while (b2.ovr === keep.ovr);
            hl.b = b2;
          } else {
            hl = null;
            hl = hlNew();
            hl.streak = 0;
            hl.pot = 0;
          }
          if (ui.sub.play === 'hl' && ui.current() === 'play') ui.render();
        }, 1400);
      })
  );
  const c = U.$('#hlCash', main);
  if (c)
    c.onclick = () => {
      const g = miniEarn(hl.pot);
      SM.addXP(Math.min(40, hl.streak * 4));
      ui.toast(g ? `💰 +${g} 🪙 encaissées !` : 'Plafond quotidien des mini-jeux atteint', g ? 'gold' : '');
      SM.sfx.coin();
      hl.pot = 0;
      hl.streak = 0;
      SM.persist();
      ui.render();
    };
}
