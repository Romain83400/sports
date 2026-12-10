/* Tout se met à jour sans recharger la page :
   - chaque SM.persist() redessine le HUD (pièces, éclats, niveau, pastilles) ;
   - un changement venu d'ailleurs (autre onglet, sauvegarde du compte, autres joueurs) redessine aussi
     l'écran affiché, sauf pendant une animation, une fenêtre ouverte ou une saisie ;
   - les onglets ouverts du même navigateur restent synchronisés (événement `storage`). */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { emit, on } from '../../core/bus.js';
import { ui } from '../../ui/ui.js';
import { ON_STORAGE_KEY, reloadCfg } from '../online/client.js';
import { canRedrawScreen, coalesce, keepMine } from './live-rules.js';
import { diag } from '../../app/diag.js';

const isLocked = () => !SM.gate || SM.gate.isLocked();
const typing = () => {
  const el = document.activeElement;
  return !!(el && el.closest('#main') && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName));
};

const refresh = coalesce(
  (d) => {
    if (isLocked()) return;
    ui.refreshHUD();
    const ok = canRedrawScreen({
      source: d.source,
      opening: !!U.$('#opening.open'),
      walkout: !!U.$('#walkout.open'),
      modal: !!U.$('#modal.open'),
      typing: typing(),
      locked: isLocked(),
    });
    if (ok) ui.render();
  },
  (f) => requestAnimationFrame(f)
);
on('state:changed', refresh);

/* Other screens can ask for a redraw when their online data changed (features/online/realtime.js). */
SM.live = { changed: (source = 'remote') => refresh({ source }) };

/* Other tabs of this browser. */
window.addEventListener('storage', (e) => {
  if (e.storageArea !== localStorage) return;
  if (e.key === SM.SAVE_KEY || e.key === ON_STORAGE_KEY) diag('storage', { key: e.key });
  if (e.key === SM.SAVE_KEY && e.newValue) {
    // On joue ici (ouverture de booster, walkout) ou des changements ne sont pas encore écrits : on garde cette
    // partie-ci et on l'écrit tout de suite (l'autre onglet la reprendra), pour ne jamais perdre les cartes tirées.
    if (
      keepMine({ pending: !!(SM.hasPendingSave && SM.hasPendingSave()), opening: !!U.$('#opening.open'), walkout: !!U.$('#walkout.open') })
    ) {
      diag('tab-conflict', { kept: 'this-tab' }, { now: true });
      SM.persist();
      SM.flushSave();
      return;
    }
    try {
      SM.replaceSave(JSON.parse(e.newValue), { source: 'tab' });
    } catch (err) {}
  }
  if (e.key === ON_STORAGE_KEY) {
    reloadCfg();
    emit('auth:changed', { source: 'tab' });
    if (SM.gate) SM.gate.sync();
  }
});
