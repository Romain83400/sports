/* Links from the Supabase e-mails bring the player back here with #access_token=…&type=… :
   - type=signup   : the account is confirmed, the player is signed in;
   - type=recovery : the player is signed in and chooses a new password. */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { ui } from '../../ui/ui.js';
import { O } from './client.js';
import { PASSWORD_MIN, authError, checkPassword } from './account-rules.js';

function newPasswordModal() {
  const sh = ui.modal(
    `<h2>🔑 Nouveau mot de passe</h2><form class="au-form" id="npForm" novalidate>
      <label class="au-field" for="npPass"><span>Nouveau mot de passe</span><input id="npPass" type="password" autocomplete="new-password" minlength="${PASSWORD_MIN}" required/></label>
      <label class="au-field" for="npPass2"><span>Encore une fois</span><input id="npPass2" type="password" autocomplete="new-password" required/></label>
      <button class="btn green wide" type="submit">Enregistrer</button><p class="muted small" id="npMsg" role="status"></p></form>`,
    { sticky: true }
  );
  const fm = U.$('#npForm', sh);
  const msg = (t) => (U.$('#npMsg', sh).textContent = t);
  fm.onsubmit = async (e) => {
    e.preventDefault();
    const p = U.$('#npPass', sh).value;
    const bad = checkPassword(p) || (p !== U.$('#npPass2', sh).value ? 'Les deux mots de passe sont différents.' : '');
    if (bad) return msg(bad);
    try {
      msg('Enregistrement…');
      await O.setPassword(p);
      ui.closeModal();
      ui.toast('✅ Mot de passe changé', 'green');
    } catch (err) {
      msg(authError(err.message));
    }
  };
}

async function handleLink() {
  const hash = location.hash;
  if (!/access_token=|error_description=/.test(hash)) return;
  history.replaceState(null, '', location.pathname + location.search); // never leave the token in the address bar
  try {
    const type = await O.sessionFromLink(hash);
    if (!type) return;
    await O.pushSave().catch(() => {});
    if (type === 'recovery') newPasswordModal();
    else ui.toast(`🎉 Compte confirmé : bienvenue ${U.esc(O.pseudo())} !`, 'gold');
    if (ui.render) ui.render();
  } catch (e) {
    ui.toast(U.esc(authError(e.message)));
  }
}
// After the splash and the first render, like the other online timers.
setTimeout(handleLink, 1500);
SM.onlineLinks = { handleLink };
