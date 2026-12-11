/* Signaler / bloquer un joueur (demandé par Apple pour les jeux où les joueurs se voient entre eux).
   Un appui sur le pseudo d'un autre joueur (classement, marché, échanges, duels) ouvre le menu.
   - Bloquer : ses ventes, offres et défis ne s'affichent plus chez toi (liste gardée sur l'appareil).
   - Signaler : enregistré dans la table reports (partie « Signalements (v9.9) » de supabase.sql),
     que le propriétaire du jeu consulte dans Supabase → Table Editor. */
import { U } from '../../core/utils.js';
import { ui } from '../../ui/ui.js';
import { O, cfg, saveCfg } from './client.js';
import { REPORT_REASONS, toggleBlocked, validPlayerId, validReason, withoutBlocked } from './moderation-rules.js';

export const blockedIds = () => (Array.isArray(cfg.blocked) ? cfg.blocked : []);
export const isBlocked = (id) => blockedIds().includes(id);
export const hideBlocked = (rows, idOf) => withoutBlocked(rows, blockedIds(), idOf);

/* The pseudo of another player, as a button that opens the report / block menu. */
export function playerTag(id, pseudo) {
  const name = U.esc(pseudo || '?');
  if (!validPlayerId(id) || id === O.uid()) return name;
  return `<button type="button" class="pl-tag" data-player="${id}" data-pseudo="${name}">${name}</button>`;
}

async function sendReport(id, reason) {
  if (!validPlayerId(id) || !validReason(reason)) throw new Error('Signalement invalide.');
  try {
    await O.req('/rest/v1/reports', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ reporter_id: O.uid(), target_id: id, reason }),
      noRetry: true,
    });
  } catch (e) {
    if (e.status === 404 || /reports|relation/i.test(e.message))
      throw new Error('Les signalements ne sont pas encore activés sur le serveur. Bloque ce joueur en attendant.', { cause: e });
    throw e;
  }
}

function playerMenu(id, pseudo, onChange) {
  const blocked = isBlocked(id);
  const sh = ui.modal(
    `<h2>${U.esc(pseudo)}</h2>
    <h3>Signaler</h3>
    <div class="mod-reasons">${REPORT_REASONS.map(([k, l]) => `<button class="btn ghost wide" type="button" data-reason="${k}">${l}</button>`).join('')}</div>
    <p class="muted small">Le signalement est envoyé à l'équipe du jeu, sans prévenir ce joueur.</p>
    <h3>${blocked ? 'Débloquer' : 'Bloquer'}</h3>
    <p class="muted small">${blocked ? 'Ses ventes, offres et défis réapparaîtront.' : 'Tu ne verras plus ses ventes, ses offres d’échange ni son équipe en duel.'}</p>
    <button class="btn ${blocked ? 'ghost' : 'red'} wide" type="button" id="modBlock">${blocked ? 'Débloquer ce joueur' : 'Bloquer ce joueur'}</button>`
  );
  U.$$('[data-reason]', sh).forEach(
    (b) =>
      (b.onclick = async () => {
        try {
          await sendReport(id, b.dataset.reason);
          ui.closeModal();
          ui.toast('Merci, le signalement a été envoyé.', 'green');
        } catch (e) {
          ui.toast(U.esc(e.message));
        }
      })
  );
  U.$('#modBlock', sh).onclick = () => {
    cfg.blocked = toggleBlocked(blockedIds(), id);
    saveCfg();
    ui.closeModal();
    ui.toast(blocked ? 'Joueur débloqué.' : 'Joueur bloqué.', 'green');
    if (onChange) onChange();
  };
}

/* Makes the player tags inside `root` open the menu. `onChange` redraws the list after a (un)block. */
export function moderationBind(root, onChange) {
  U.$$('[data-player]', root).forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      if (validPlayerId(b.dataset.player)) playerMenu(b.dataset.player, b.dataset.pseudo, onChange);
    };
  });
}
