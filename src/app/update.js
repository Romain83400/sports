/* Nouvelle version de l'appli. Le service worker (généré par vite.config.js) l'installe en arrière-plan,
   mais elle n'est appliquée que quand le joueur touche « Mettre à jour » : avant, elle prenait la main toute
   seule au milieu d'une partie, et la version en cours pouvait perdre ses fichiers chargés à la demande.
   Si le joueur touche le bouton pendant une ouverture de booster, la mise à jour attend la fin de l'ouverture.
   On cherche une nouvelle version au retour sur l'appli et toutes les 30 minutes. */
import { U } from '../core/utils.js';
import { diag } from './diag.js';

const CHECK_MS = 30 * 60 * 1000;
let reg = null;
let applying = false;

const busy = () => !!(U.$('#opening.open') || U.$('#walkout.open'));

function whenIdle(f) {
  if (!busy()) return f();
  const t = setInterval(() => {
    if (busy()) return;
    clearInterval(t);
    f();
  }, 300);
}

function apply(btn) {
  if (applying) return;
  applying = true;
  btn.disabled = true;
  btn.textContent = busy() ? 'Après l’ouverture…' : 'Mise à jour…';
  whenIdle(() => {
    const waiting = reg && reg.waiting;
    diag('sw:apply', { waiting: !!waiting }, { now: true });
    btn.textContent = 'Mise à jour…';
    if (!waiting) return location.reload();
    // la nouvelle version prend la main, puis « controllerchange » recharge la page (la sauvegarde est écrite
    // au « pagehide ») ; rechargement de secours si le navigateur ne prévient pas
    waiting.postMessage({ type: 'SKIP_WAITING' });
    setTimeout(() => location.reload(), 5000);
  });
}

/* Barre « Nouvelle version disponible ». Aussi appelée quand un fichier de l'appli ne se charge plus
   (une nouvelle version a été publiée entre-temps) : recharger est alors la seule solution. */
export function offerUpdate(reason = 'new-version') {
  if (U.$('#updBar')) return;
  diag('update:offer', { reason }, { now: true });
  const bar = document.createElement('div');
  bar.id = 'updBar';
  bar.className = 'upd-bar';
  bar.setAttribute('role', 'status');
  bar.innerHTML = `<span>✨ Nouvelle version disponible</span><button class="btn gold" type="button" id="updGo">Mettre à jour</button><button class="upd-x" type="button" aria-label="Plus tard">✕</button>`;
  document.body.appendChild(bar);
  const go = U.$('#updGo', bar);
  go.onclick = () => apply(go);
  U.$('.upd-x', bar).onclick = () => bar.remove();
}

// Un morceau de l'appli chargé à la demande n'existe plus sur le serveur (nouvelle version publiée) :
// on le note et on propose la mise à jour ; l'écran concerné garde son propre repli.
if (typeof window !== 'undefined')
  window.addEventListener('vite:preloadError', (e) => {
    diag('preload-error', { msg: String((e.payload && e.payload.message) || '').slice(0, 120) }, { now: true });
    offerUpdate('chunk');
  });

export function watchUpdates(registration) {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  let hadController = !!sw.controller;
  sw.addEventListener('controllerchange', () => {
    diag('sw:controllerchange', { hadController, applying }, { now: true });
    if (applying) location.reload();
    // un autre onglet a appliqué la mise à jour : cette page tourne encore sur l'ancienne version
    else if (hadController) offerUpdate('other-tab');
    hadController = true;
  });
  const track = (r) => {
    if (!r) return;
    reg = r;
    // Une version attend déjà (installée lors d'une visite précédente)
    const offerIfWaiting = () => {
      if (r.waiting && sw.controller) offerUpdate();
    };
    offerIfWaiting();
    r.addEventListener('updatefound', () => {
      diag('sw:updatefound', {}, { now: true });
      const nw = r.installing;
      if (nw)
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed') offerIfWaiting();
        });
    });
    const check = () => {
      diag('sw:update');
      return r.update().catch(() => {});
    };
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) check();
    });
    setInterval(check, CHECK_MS);
  };
  if (registration) track(registration);
  else sw.getRegistration().then(track);
}
