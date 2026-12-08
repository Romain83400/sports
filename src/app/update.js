/* Nouvelle version de l'appli : le service worker (généré par vite.config.js) prend la main dès qu'une
   version est publiée. On la cherche au retour sur l'appli et toutes les 30 minutes, et quand elle est
   prête on propose « Nouvelle version disponible — mettre à jour » au lieu de rester sur l'ancienne. */
import { U } from '../core/utils.js';

const CHECK_MS = 30 * 60 * 1000;

function offerUpdate() {
  if (U.$('#updBar')) return;
  const bar = document.createElement('div');
  bar.id = 'updBar';
  bar.className = 'upd-bar';
  bar.setAttribute('role', 'status');
  bar.innerHTML = `<span>✨ Nouvelle version disponible</span><button class="btn gold" type="button" id="updGo">Mettre à jour</button><button class="upd-x" type="button" aria-label="Plus tard">✕</button>`;
  document.body.appendChild(bar);
  U.$('#updGo', bar).onclick = () => location.reload();
  U.$('.upd-x', bar).onclick = () => bar.remove();
}

export function watchUpdates() {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  // A page already controlled by a service worker that sees a new one take over = a new version is live.
  let hadController = !!sw.controller;
  sw.addEventListener('controllerchange', () => {
    if (hadController) offerUpdate();
    hadController = true;
  });
  sw.getRegistration().then((reg) => {
    if (!reg) return;
    const check = () => reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) check();
    });
    setInterval(check, CHECK_MS);
  });
}
