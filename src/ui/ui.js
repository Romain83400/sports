/* SportsMasters v7 — interface : navigation, boutique, collection, inspecteur */
import { SM } from '../core/sm.js';
import { U } from '../core/utils.js';
import { diag, shortStack } from '../app/diag.js';

export const ui = (SM.ui = {});
let tab = 'shop';
ui.sub = {}; // sous-état par écran

/* ======================= OUTILS UI ======================= */
ui.toastQueue = [];
ui.toast = (msg, kind = '') => {
  if (kind === 'green' && U.$('#opening.open')) {
    ui.toastQueue.push(msg);
    return;
  }
  const box = U.$('#toasts');
  const t = document.createElement('div');
  t.className = 'toast ' + kind;
  t.innerHTML = msg;
  box.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => t.remove(), 400);
  }, 2800);
};
ui.modal = (html, o = {}) => {
  const m = U.$('#modal');
  m.innerHTML = `<div class="sheet ${o.cls || ''}"><button class="sheet-x" aria-label="Fermer">✕</button>${html}</div>`;
  m.classList.add('open');
  document.body.classList.add('noscroll');
  U.$('.sheet-x', m).onclick = ui.closeModal;
  m.onclick = (e) => {
    if (e.target === m && !o.sticky) ui.closeModal();
  };
  m.sticky = !!o.sticky;
  SM.hydrate(m);
  U.$('.sheet-x', m).focus({ preventScroll: true });
  return U.$('.sheet', m);
};
ui.closeModal = () => {
  const m = U.$('#modal');
  m.classList.remove('open');
  document.body.classList.remove('noscroll');
  setTimeout(() => {
    if (!m.classList.contains('open')) m.innerHTML = '';
  }, 300);
  if (ui.onModalClose) {
    const f = ui.onModalClose;
    ui.onModalClose = null;
    f();
  }
};
ui.go = (t, sub) => {
  diag('go', { from: tab, to: t, ...(sub !== undefined ? { sub } : {}), stack: shortStack() });
  tab = t;
  if (sub !== undefined) ui.sub[t] = sub;
  U.$$('.nav-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === t);
    if (b.dataset.tab === t) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  // Position lue avant de changer la page (gratuit) : remonter en haut juste après l'avoir changée forçait le
  // navigateur à calculer tout de suite la mise en page du nouvel écran (jusqu'à 2,6 s au démarrage sur un petit téléphone).
  const y = window.scrollY;
  ui.render();
  if (y) window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
};
ui.render = () => {
  const main = U.$('#main');
  const R = {
    shop: ui.renderShop,
    coll: ui.renderCollection,
    play: SM.modes.renderPlay,
    quests: SM.modes.renderQuests,
    forge: SM.modes.renderForge,
  }[tab];
  main.innerHTML = `<section class="screen s-${tab}">${R()}</section>`;
  ui.afterRender && ui.afterRender[tab] && ui.afterRender[tab]();
  SM.hydrate(main);
  ui.refreshHUD();
};
ui.afterRender = {};
ui.current = () => tab;

ui.refreshHUD = () => {
  const s = SM.save;
  const cmp = (n) => (n >= 100000 ? (Math.floor(n / 100) / 10).toLocaleString('fr-FR') + ' k' : U.fmt(n));
  U.$('#hudCoins').textContent = cmp(s.coins);
  U.$('#hudShards').textContent = cmp(s.shards);
  U.$('#hudLvl').textContent = s.level;
  const pct = s.xp / SM.xpNeed(s.level);
  U.$('#hudRing').style.setProperty('--p', pct);
  const invCount = Object.values(s.packs).reduce((a, b) => a + b, 0);
  const daily = s.daily.last !== U.today();
  U.$('[data-tab="shop"] .badge').textContent = invCount + s.freeCharges || '';
  U.$('[data-tab="shop"] .badge').classList.toggle('show', invCount + s.freeCharges > 0);
  const qReady = SM.modes.questsReady();
  U.$('[data-tab="quests"] .badge').classList.toggle('show', qReady > 0 || daily);
  U.$('[data-tab="quests"] .badge').textContent = qReady + (daily ? 1 : 0) || '';
  const setReady = SM.setRewardsReady();
  U.$('[data-tab="coll"] .badge').classList.toggle('show', setReady > 0);
  U.$('[data-tab="coll"] .badge').textContent = setReady || '';
  const wheel = s.wheel.date !== U.today();
  U.$('[data-tab="play"] .badge').classList.toggle('show', wheel);
  U.$('[data-tab="play"] .badge').textContent = wheel ? '1' : '';
};

ui.levelUp = (lvl, r) => {
  SM.sfx.fanfare();
  SM.fx.confetti(['#fde68a', '#38bdf8', '#f472b6', '#fff']);
  ui.toast(`<b>Niveau ${lvl} !</b> ${SM.rewardText(r)}`, 'gold');
  ui.refreshHUD();
};

/* Clavier : Échap ferme la fenêtre ouverte (sauf les fenêtres « sticky » comme l'accueil). */
document.addEventListener('keydown', (e) => {
  const m = U.$('#modal');
  if (e.key === 'Escape' && m && m.classList.contains('open') && !m.sticky && !U.$('#fullcard')) ui.closeModal();
});
