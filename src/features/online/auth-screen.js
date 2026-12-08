/* Account forms of the online screen: sign in, create an account, forgotten password. */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { ui } from '../../ui/ui.js';
import { O, cfg, saveCfg } from './client.js';
import { PASSWORD_MIN, authError, checkEmail, checkSignup } from './account-rules.js';
import { captchaNeeded, mountCaptcha } from './captcha.js';
import { bindLegalLinks, legalFooter } from './legal.js';

const form = () => ui.sub.auth || 'login';
// Redraws the screen holding the forms: the online tab, or the sign-in gate.
let rerender = () => ui.render();
const go = (f) => {
  ui.sub.auth = f;
  rerender();
};
const captchaBox = () => (captchaNeeded() ? '<div class="captcha" id="auCaptcha"></div>' : '');
const field = (id, label, attrs) => `<label class="au-field" for="${id}"><span>${label}</span><input id="${id}" ${attrs}/></label>`;
const serverLink = () => (O.builtIn() ? '' : '<button class="btn ghost small-btn" id="onReset">Changer de serveur</button>');

export function authView() {
  const f = form();
  if (f === 'signup')
    return `<form class="on-box au-form" id="auForm" novalidate><h3>Créer un compte</h3>
      <p class="muted small">Déjà inscrit ? <a href="#" data-au="login">Se connecter</a></p>
      ${field('auPseudo', "Nom d'utilisateur", 'autocomplete="username" maxlength="20" placeholder="Champion42" required')}
      ${field('auMail', 'Adresse e-mail', 'type="email" autocomplete="email" placeholder="toi@exemple.com" required')}
      ${field('auPass', 'Mot de passe', `type="password" autocomplete="new-password" minlength="${PASSWORD_MIN}" placeholder="${PASSWORD_MIN} caractères, lettres et chiffres" required`)}
      <label class="au-check"><input type="checkbox" id="auAge"/><span>J'ai <b>au moins 15 ans</b>, ou l'accord d'un parent pour créer ce compte.</span></label>
      <label class="au-check"><input type="checkbox" id="auTerms"/><span>J'accepte les <a href="#" data-legal="terms">conditions d'utilisation</a> et les <a href="#" data-legal="rules">règles de la communauté</a>.</span></label>
      ${captchaBox()}
      <button class="btn green wide" type="submit">Créer mon compte</button>
      <p class="muted small" id="onMsg" role="status"></p>${legalFooter()}${serverLink()}</form>`;
  if (f === 'forgot')
    return `<form class="on-box au-form" id="auForm" novalidate><h3>Mot de passe oublié</h3>
      <p class="muted small">Indique l'e-mail de ton compte : tu recevras un lien pour choisir un nouveau mot de passe.</p>
      ${field('auMail', 'Adresse e-mail', 'type="email" autocomplete="email" placeholder="toi@exemple.com" required')}
      ${captchaBox()}
      <button class="btn blue wide" type="submit">Envoyer le lien</button>
      <p class="muted small" id="onMsg" role="status"></p>
      <p class="muted small"><a href="#" data-au="login">‹ Retour à la connexion</a></p></form>`;
  return `<form class="on-box au-form" id="auForm" novalidate><h3>Connexion</h3>
      <p class="muted small">Ta collection est sauvegardée en ligne et tu apparais au classement.</p>
      ${field('auMail', 'Adresse e-mail', 'type="email" autocomplete="email" placeholder="toi@exemple.com" required')}
      ${field('auPass', 'Mot de passe', 'type="password" autocomplete="current-password" required')}
      <p class="small au-forgot"><a href="#" data-au="forgot">Mot de passe oublié ?</a></p>
      ${captchaBox()}
      <button class="btn green wide" type="submit">Connexion</button>
      <p class="muted small" id="onMsg" role="status"></p>
      <p class="muted small">Pas encore de compte ? <a href="#" data-au="signup">Créer un compte</a></p>${legalFooter()}${serverLink()}</form>`;
}

/* No server written into the site (local development without .env.local): the player pastes it. */
export const serverView = () =>
  `<div class="on-box"><h3>Connecter le serveur</h3><p class="muted">Le jeu en ligne utilise Supabase (gratuit). Crée un projet sur supabase.com, exécute le script <b>supabase.sql</b> fourni avec le jeu, puis colle ici l'URL du projet et la clé publique « anon ». Le guide est dans LISEZMOI.md.</p>
      <input id="onUrl" placeholder="https://xxxx.supabase.co"/><input id="onKey" placeholder="Clé anon (eyJ…)"/><button class="btn blue wide" type="button" id="onSave">Enregistrer</button></div>`;

export function serverBind(root, redraw) {
  const sv = U.$('#onSave', root);
  if (!sv) return;
  sv.onclick = () => {
    const url = U.$('#onUrl', root).value.trim();
    const key = U.$('#onKey', root).value.trim();
    if (!/^https:\/\//.test(url) || key.length < 20) {
      ui.toast('URL ou clé invalide');
      return;
    }
    cfg.url = url;
    cfg.key = key;
    saveCfg();
    redraw();
  };
}

/* afterLogin(kind) runs once the player is signed in: kind is 'login' or 'signup'. */
export function authBind(main, { afterLogin, redraw }) {
  rerender = redraw || (() => ui.render());
  const fm = U.$('#auForm', main);
  if (!fm) return;
  const val = (id) => {
    const el = U.$('#' + id, fm);
    return el ? (el.type === 'checkbox' ? el.checked : el.value) : '';
  };
  const msg = (t) => (U.$('#onMsg', fm).textContent = t);
  const btn = U.$('button[type=submit]', fm);
  const captcha = mountCaptcha(U.$('#auCaptcha', fm));
  U.$$('[data-au]', fm).forEach(
    (a) =>
      (a.onclick = (e) => {
        e.preventDefault();
        go(a.dataset.au);
      })
  );
  bindLegalLinks(fm);
  const run = async (work) => {
    btn.disabled = true;
    try {
      await work();
    } catch (e) {
      msg(authError(e.message));
      captcha.reset();
    } finally {
      btn.disabled = false;
    }
  };
  const needCaptcha = () => {
    if (captchaNeeded() && !captcha.token()) {
      msg('Termine la vérification anti-robot.');
      return true;
    }
    return false;
  };
  fm.onsubmit = (e) => {
    e.preventDefault();
    const f = form();
    const email = String(val('auMail')).trim();
    if (f === 'signup') {
      const pseudo = String(val('auPseudo')).trim();
      const problem = checkSignup({
        pseudo,
        email,
        password: val('auPass'),
        age: val('auAge'),
        terms: val('auTerms'),
        captcha: captcha.token(),
        captchaNeeded: captchaNeeded(),
      });
      if (problem) return msg(problem);
      return run(async () => {
        msg('Création du compte…');
        const r = await O.signup(email, val('auPass'), pseudo, captcha.token());
        if (r === 'confirm') {
          ui.sub.auth = 'login';
          ui.modal(
            `<h2>📧 Vérifie ta boîte mail</h2><p>Un lien de confirmation vient d'être envoyé à <b>${U.esc(email)}</b>. Clique dessus pour activer ton compte : tu reviendras ici, déjà connecté.</p><p class="muted small">Rien reçu ? Regarde dans les indésirables.</p>`
          );
          rerender();
          return;
        }
        SM.sfx && SM.sfx.fanfare && SM.sfx.fanfare();
        ui.toast('🎉 Compte créé !', 'gold');
        await afterLogin('signup');
      });
    }
    const bad = checkEmail(email);
    if (bad) return msg(bad);
    if (needCaptcha()) return;
    if (f === 'forgot')
      return run(async () => {
        msg('Envoi…');
        await O.recover(email, captcha.token());
        captcha.reset();
        msg(`Si un compte existe pour ${email}, un lien vient d'y être envoyé.`);
      });
    if (!val('auPass')) return msg('Entre ton mot de passe.');
    return run(async () => {
      msg('Connexion…');
      await O.login(email, val('auPass'), captcha.token());
      await afterLogin('login');
    });
  };
}
