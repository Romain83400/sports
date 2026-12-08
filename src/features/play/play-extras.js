/* ---------- Branchement dans l'écran Jouer ---------- */
import { U } from '../../core/utils.js';
import { L, LDIVS, leagueBind, leagueView } from '../league/league.js';
import { M } from '../modes.js';
import { O } from '../online/client.js';
import { onlineBind, onlineView } from '../online/online-screen.js';
import { ui } from '../../ui/ui.js';

const origPlay = M.renderPlay;
M.renderPlay = () => {
  const sub = ui.sub.play || 'hub';
  if (sub === 'league') return leagueView();
  if (sub === 'online') {
    ui.pendingOnline = true;
    return '<div id="onRoot"><p class="muted">Chargement…</p></div>';
  }
  const lg = L();
  const extra = `<button class="mode m-league" data-mode="league"><span class="m-ico">🏆</span><b>Ligue</b><small>Équipe de 5 avec postes • division ${LDIVS[lg.div][0]} • ${7 - Object.keys(lg.results).length} match(s) restant(s)</small></button>
      <button class="mode m-online" data-mode="online"><span class="m-ico">🌐</span><b>En ligne</b><small>${O.logged() ? 'Connecté : ' + U.esc(O.pseudo()) : 'Compte, sauvegarde, classement, échanges'}</small></button>`;
  return origPlay().replace('<div class="modes">', '<div class="modes">' + extra);
};
const origPlayAfter = ui.afterRender.play;
ui.afterRender.play = () => {
  origPlayAfter();
  const sub = ui.sub.play || 'hub';
  if (sub === 'league') leagueBind();
  if (sub === 'online') {
    onlineView().then((h) => {
      const r = U.$('#onRoot');
      if (!r) return;
      r.outerHTML = h;
      U.$$('[data-mode]', U.$('#main')).forEach(
        (b) =>
          (b.onclick = () => {
            ui.sub.play = b.dataset.mode;
            ui.render();
          })
      );
      onlineBind();
    });
  }
};
