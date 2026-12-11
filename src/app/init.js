/* SportsMasters v7 — démarrage, minuteries, PWA */
import { SM } from '../core/sm.js';
import { U } from '../core/utils.js';
import { ui } from '../ui/ui.js';
import { watchUpdates } from './update.js';
import { isNative } from './platform.js';

/* PWA : installation + service worker (ignoré si non supporté, ex. aperçu intégré) */
let deferred = null;
SM.pwa = {
  canInstall: () => !!deferred,
  install: async () => {
    if (!deferred) return;
    deferred.prompt();
    try {
      await deferred.userChoice;
    } catch (e) {}
    deferred = null;
    ui.closeModal();
  },
};
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferred = e;
});
// sw.js is generated at build time (see vite.config.js), so only register it in production builds.
// Not in the store app: its files are already on the phone, and updates come from the store.
if (import.meta.env.PROD && !isNative() && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(import.meta.env.BASE_URL + 'sw.js')
      .then(watchUpdates)
      .catch(() => {});
  });
}

/* Minuteries : boosters gratuits, marché, fin de journée */
function tick() {
  // Onglet caché : rien (au retour, « visibilitychange » rattrape le temps passé). Sinon un onglet oublié en
  // arrière-plan écrivait la sauvegarde pendant qu'on jouait dans un autre, et remplaçait ses boosters ouverts.
  if (document.hidden) return;
  const s = SM.save,
    now = Date.now();
  if (s.freeCharges < SM.FREE_MAX) {
    const el = now - s.lastFreeTick;
    if (el >= SM.FREE_COOLDOWN) {
      const g = Math.floor(el / SM.FREE_COOLDOWN);
      s.freeCharges = Math.min(SM.FREE_MAX, s.freeCharges + g);
      s.lastFreeTick = s.freeCharges >= SM.FREE_MAX ? now : s.lastFreeTick + g * SM.FREE_COOLDOWN;
      SM.persist();
      ui.refreshHUD();
      // jamais pendant une ouverture, un walkout, une fenêtre ouverte ou une saisie
      if (ui.current() === 'shop' && !U.$('#opening.open') && !U.$('#walkout.open') && !U.$('#modal.open') && !U.$('#main input:focus'))
        ui.render();
    }
  } else s.lastFreeTick = now;
  const ft = U.$('#freeTimer');
  if (ft)
    ft.textContent =
      s.freeCharges >= SM.FREE_MAX ? 'Charges pleines !' : `Prochain gratuit dans ${U.timeLeft(SM.FREE_COOLDOWN - (now - s.lastFreeTick))}`;
  const mt = U.$('#mkTimer');
  if (mt) {
    if (s.market.next <= now) {
      SM.modes.ensureMarket();
      if (ui.current() === 'forge' && !U.$('#modal.open') && !U.$('#opening.open') && !U.$('#walkout.open')) ui.render();
    } else mt.textContent = `nouvelles offres dans ${U.timeLeft(s.market.next - now)}`;
  }
}

function init() {
  SM.fx.init();
  SM.initPackStyles();
  SM.bindTilt();
  U.$$('.nav-btn').forEach((b) =>
    b.addEventListener('click', () => {
      SM.sfx.click();
      // Tapping the tab you are on brings back its first screen (e.g. Jouer from inside a mini-game).
      if (b.dataset.tab === ui.current() && b.dataset.tab === 'play') ui.sub.play = 'hub';
      ui.go(b.dataset.tab);
    })
  );
  U.$('#btnSettings').onclick = () => SM.modes.settings();
  U.$('#hudLevel').onclick = () => ui.go('quests');
  U.$('#hudCoinsPill').onclick = () => ui.go('shop');
  U.$('#hudShardsPill').onclick = () => ui.go('forge');
  document.addEventListener('pointerdown', () => SM.sfx.init(), { once: true });
  // Rafraîchissement doux des charges gratuites au retour sur l'appli
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      tick();
      SM.modes.ensureQuests();
      ui.refreshHUD();
    }
  });
  document.body.classList.add('ready');
  // Nothing of the game starts before the player is signed in (see features/auth-gate).
  SM.gate.start({ startGame, welcome });
}

// Once signed in (or with a valid session already stored).
function startGame() {
  SM.modes.ensureQuests();
  // Après un rechargement inattendu, on revient sur l'écran où l'on était (features/resume)
  const back = SM.resumeTarget ? SM.resumeTarget() : null;
  if (back) ui.go(back.tab, back.sub);
  else ui.go('shop');
  setInterval(tick, 1000);
  tick();
}
// Welcome window for a new player, daily reward otherwise (after each sign-in).
function welcome() {
  setTimeout(() => {
    if (SM.gate.isLocked() || U.$('#modal.open') || U.$('#opening.open') || U.$('#walkout.open')) return;
    if (!SM.save.onboarded) SM.modes.onboarding();
    else if (SM.save.daily.last !== U.today()) SM.modes.dailyModal();
  }, 500);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
