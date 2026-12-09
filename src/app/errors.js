/* Filet de sécurité : une erreur imprévue (bug, promesse rejetée sans gestion) ne passe plus inaperçue.
   Elle est notée dans la console et le joueur voit un message clair, au plus une fois toutes les 10 s.
   Les pannes réseau ne sont pas concernées : chaque écran en ligne affiche déjà son propre message. */
import { SM } from '../core/sm.js';
import { quietError } from './error-rules.js';

let lastToast = 0;
function report(msg, detail) {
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
