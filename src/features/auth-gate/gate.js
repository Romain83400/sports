/* Écran de connexion au démarrage : tant que le joueur n'a ni compte connecté ni choisi « Jouer sans compte »,
   il ne voit que lui (pas de HUD, de navigation, de boutique ni d'accueil). Réutilise les formulaires de features/online.
   Sans compte, on joue en solo sur cet appareil ; le jeu en ligne (marché, duels…) demande un compte.
   index.html démarre avec <body class="gate-loading"> : rien du jeu n'apparaît avant la décision. */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { ui } from '../../ui/ui.js';
import { O, cfg, saveCfg } from '../online/client.js';
import { authBind, authView, serverBind, serverView } from '../online/auth-screen.js';
import { consumeEmailLink, newPasswordModal } from '../online/auth-links.js';
import { chooseSave, countCards, needsAuth } from './session-rules.js';
import { diag, shortStack } from '../../app/diag.js';

let box = null;
let hooks = null; // { startGame, welcome } from app/init.js
let started = false;
let locked = false;

const setState = (st) => {
  document.body.classList.toggle('gate-loading', st === 'loading');
  document.body.classList.toggle('gate-locked', st === 'locked');
};

function draw() {
  box.innerHTML = `<div class="gate-card">
      <div class="gate-logo">SPORTS<span>MASTERS</span></div>
      <p class="gate-sub muted">Connecte-toi : ta collection est sauvegardée sur ton compte et te suit sur tous tes appareils.</p>
      ${O.configured() ? authView() : serverView()}
      <div class="gate-guest"><button class="btn ghost wide" type="button" id="gateGuest">Jouer sans compte</button>
      <p class="muted small">Ta collection reste sur cet appareil. Tu pourras créer un compte plus tard (Jouer → En ligne) pour la sauvegarder et jouer contre les autres.</p></div></div>`;
  if (O.configured()) authBind(box, { afterLogin: onSignedIn, redraw: draw });
  else serverBind(box, draw);
  U.$('#gateGuest', box).onclick = playAsGuest;
  box.scrollTop = 0;
}

/* Shows the gate (first start without a session, or after signing out). */
function lock(reason = 'logout') {
  diag('gate:lock', { reason, already: locked, stack: shortStack() }, { now: true });
  if (locked) return;
  locked = true;
  if (U.$('#modal.open')) ui.closeModal();
  // Une ouverture de booster en cours n'est pas effacée : l'écran de connexion la cache (12-gate.css)
  // et on la retrouve telle quelle après s'être reconnecté. Ses cartes sont déjà dans la sauvegarde.
  ui.sub.auth = 'login';
  setState('locked');
  draw();
}

/* Asks which save to keep when both this device and the account have progress. Resolves 'push' or 'cloud'. */
function askSave(cloud) {
  return new Promise((done) => {
    const d = cloud.data || {};
    const when = cloud.updated_at ? new Date(cloud.updated_at).toLocaleString('fr-FR') : '?';
    const sh = ui.modal(
      `<h2>Deux sauvegardes</h2>
      <p>Sur cet appareil : <b>${countCards(SM.save)} cartes</b>, niveau ${U.esc(SM.save.level)}.<br>Sur ton compte (${U.esc(when)}) : <b>${countCards(d)} cartes</b>, niveau ${U.esc(d.level)}.</p>
      <p class="muted small">La sauvegarde que tu ne gardes pas est remplacée.</p>
      <div class="row"><button class="btn ghost" type="button" id="gsLocal">Garder cet appareil</button><button class="btn green" type="button" id="gsCloud">Reprendre mon compte</button></div>`,
      { sticky: true }
    );
    const pick = (c) => {
      ui.closeModal();
      done(c);
    };
    U.$('#gsLocal', sh).onclick = () => pick('push');
    U.$('#gsCloud', sh).onclick = () => pick('cloud');
  });
}

/* Ties this device's save to the signed-in account (first sign-in, or another account than last time). */
async function attachSave() {
  let cloud;
  try {
    cloud = await O.pullSave();
  } catch (e) {
    // Server unreachable: keep playing on this device; nothing is sent until the save is attached.
    ui.toast('Sauvegarde en ligne indisponible pour le moment : ta progression reste sur cet appareil.');
    return;
  }
  let choice = chooseSave({ local: SM.save, localOwner: O.owner(), uid: O.uid(), cloud });
  if (choice === 'ask') choice = await askSave(cloud);
  if (choice === 'cloud') SM.replaceSave(cloud.data);
  if (choice === 'fresh') SM.replaceSave(SM.defaultSave());
  O.setOwner(O.uid());
  try {
    if (choice === 'cloud') await O.pushProfile();
    else await O.pushSave();
  } catch (e) {}
}

const setGuest = (on) => {
  cfg.guest = !!on;
  saveCfg();
};
function playAsGuest() {
  setGuest(true);
  enter({ reason: 'guest' });
}

async function onSignedIn() {
  setGuest(false);
  await attachSave();
  enter({ reason: 'signed-in' });
}

/* Shows the game. `recovery`: the player came from a « new password » e-mail. */
function enter({ recovery = false, reason = 'start' } = {}) {
  diag('gate:enter', { reason, started }, { now: true });
  locked = false;
  setState('game');
  box.innerHTML = '';
  if (!started) {
    started = true;
    hooks.startGame();
  } else if (!U.$('#opening.open') && !U.$('#walkout.open')) ui.render();
  // (le jeu était déjà lancé : on reste sur l'écran où l'on était, au lieu de revenir à la boutique)
  ui.refreshHUD();
  if (recovery) {
    newPasswordModal();
    ui.onModalClose = hooks.welcome;
  } else hooks.welcome();
}

/* Called once by app/init.js. */
async function start(h) {
  hooks = h;
  box = U.$('#authGate');
  setState('loading');
  box.innerHTML = '<div class="gate-wait" role="status"><span class="gate-spin"></span>Connexion…</div>';
  const link = await consumeEmailLink();
  const st = await O.checkSession();
  diag('gate:start', { session: st, link: link || '' }, { now: true });
  if (st === 'ok' && cfg.guest) setGuest(false);
  if (needsAuth({ logged: st !== 'none', guest: cfg.guest })) return lock('no-session');
  if (st === 'ok' && O.owner() !== O.uid()) await attachSave();
  enter({ recovery: link === 'recovery' });
}

/* Another tab signed in or out (features/live re-reads the settings first). */
function sync() {
  if (!hooks || document.body.classList.contains('gate-loading')) return;
  diag('gate:sync', { logged: O.logged(), locked });
  if (!locked && needsAuth({ logged: O.logged(), guest: cfg.guest })) lock('other-tab-signed-out');
  // the other tab already tied the save of this browser to the account
  else if (O.logged() && locked && O.owner() === O.uid()) enter({ reason: 'other-tab-signed-in' });
}

O.onLogout((cause) => lock(cause));
/* Signing in from the game itself (Jouer → En ligne) while playing without an account. */
async function signedInFromGame() {
  setGuest(false);
  await attachSave();
}

SM.gate = { start, lock, sync, signedInFromGame, isLocked: () => locked || document.body.classList.contains('gate-loading') };
