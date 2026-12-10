/* Filet de sécurité : une erreur imprévue (bug, promesse rejetée sans gestion) ne passe plus inaperçue.
   Elle est notée dans la console et le joueur voit un message clair, au plus une fois toutes les 10 s.
   Les pannes réseau ne sont pas concernées : chaque écran en ligne affiche déjà son propre message. */
import { SM } from '../core/sm.js';
import { chunkError, quietError } from './error-rules.js';
import { diag } from './diag.js';
import { offerUpdate } from './update.js';

let lastToast = 0;
function report(msg, detail) {
  diag(
    'error',
    { msg: String(msg).slice(0, 200), stack: detail && detail.stack ? String(detail.stack).split('\n').slice(0, 3).join(' < ') : '' },
    { now: true }
  );
  // un fichier de l'appli ne se charge plus : une nouvelle version a été publiée entre-temps
  if (chunkError(msg)) return offerUpdate('chunk');
  if (quietError(msg)) return;
  console.error('[SM] erreur imprévue :', detail || msg);
  const now = Date.now();
  if (now - lastToast < 10000 || !(SM.ui && SM.ui.toast)) return;
  lastToast = now;
  SM.ui.toast('😕 Un petit souci est survenu. Si quelque chose reste bloqué, recharge la page.');
}
window.addEventListener('error', (e) => report(e.message || '', e.error));
window.addEventListener('unhandledrejection', (e) => {
  const r = e.reason;
  report(String((r && r.message) || r || ''), r);
});
