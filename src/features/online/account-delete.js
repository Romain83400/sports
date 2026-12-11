/* « Supprimer mon compte » : demandé par Apple et Google pour toute appli où l'on crée un compte.
   Le serveur efface le compte et tout ce qui y est lié (profil, sauvegarde, ventes, échanges, drafts) :
   fonction delete_my_account, partie « Suppression de compte (v9.9) » de supabase.sql.
   La collection de cet appareil reste sur l'appareil (le joueur peut la garder ou la réinitialiser). */
import { U } from '../../core/utils.js';
import { ui } from '../../ui/ui.js';
import { O } from './client.js';
import { deleteConfirmed } from './account-rules.js';

export const deleteButton = () => `<button class="btn ghost small" id="onDelete">Supprimer mon compte</button>`;

export function deleteModal() {
  const pseudo = O.pseudo();
  const sh = ui.modal(
    `<h2>Supprimer mon compte ?</h2>
    <p class="muted">Ton compte <b>${U.esc(pseudo)}</b> et tout ce qui est en ligne seront effacés définitivement : sauvegarde en ligne, place au classement, ventes et échanges en cours, scores du Draft du jour.</p>
    <p class="muted small">La collection de cet appareil n'est pas touchée.</p>
    <label class="muted small" for="delPs">Pour confirmer, écris ton pseudo :</label>
    <input id="delPs" autocomplete="off" autocapitalize="off" spellcheck="false">
    <p class="muted small" id="delErr"></p>
    <div class="row"><button class="btn ghost" id="delNo">Annuler</button><button class="btn red" id="delYes" disabled>Supprimer définitivement</button></div>`
  );
  const input = U.$('#delPs', sh);
  const yes = U.$('#delYes', sh);
  input.oninput = () => (yes.disabled = !deleteConfirmed(input.value, pseudo));
  U.$('#delNo', sh).onclick = ui.closeModal;
  yes.onclick = async () => {
    yes.disabled = true;
    yes.textContent = 'Suppression…';
    try {
      await O.deleteAccount();
      ui.closeModal();
      ui.toast('Ton compte a été supprimé.', 'green');
    } catch (e) {
      U.$('#delErr', sh).textContent = e.message;
      yes.textContent = 'Supprimer définitivement';
      yes.disabled = !deleteConfirmed(input.value, pseudo);
    }
  };
}

export function deleteBind(root) {
  const b = U.$('#onDelete', root);
  if (b) b.onclick = deleteModal;
}
