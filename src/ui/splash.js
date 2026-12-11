/* SportsMasters v9 — écran d'accueil & transitions entre onglets */
import { SM } from '../core/sm.js';
import { U } from '../core/utils.js';
import { readResume } from '../features/resume/resume-rules.js';
import { version } from '../../package.json';

// Numéro affiché sur l'écran d'accueil : vient de package.json (une seule source).
SM.VERSION = 'v' + version.split('.').slice(0, 2).join('.');

/* ======================= ÉCRAN D'ACCUEIL ======================= */
let splashOpen = false;
const queued = [];
// Les fenêtres d'accueil (bienvenue, récompense du jour) attendent que le joueur touche JOUER
['onboarding', 'dailyModal'].forEach((k) => {
  const f = SM.modes[k];
  if (!f) return;
  SM.modes[k] = (...a) => {
    if (splashOpen) queued.push(() => f(...a));
    else f(...a);
  };
});

function splash() {
  if (new URLSearchParams(location.search).has('nosplash')) return;
  // Page rechargée dans le même onglet (rechargement inattendu) : on reprend la partie sans l'écran d'accueil
  try {
    if (readResume(sessionStorage.getItem.bind(sessionStorage), ['shop', 'coll', 'play', 'quests', 'forge'])) return;
  } catch (e) {}
  splashOpen = true;
  const se = SM.season ? SM.season() : null;
  const nSports = SM.SPORTS.length,
    nCards = SM.CARDS.length;
  const crest = `<svg viewBox="0 0 96 110" aria-hidden="true"><defs><linearGradient id="splAu" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#F5C451"/><stop offset="1" stop-color="#a16207"/></linearGradient></defs><path d="${SM.LOGO.SHIELD}" fill="none" stroke="url(#splAu)" stroke-width="5" stroke-linejoin="round"/><path d="${SM.LOGO.S}" fill="none" stroke="url(#splAu)" stroke-width="7.5" stroke-linecap="round"/></svg>`;
  const el = document.createElement('div');
  el.id = 'splash';
  el.innerHTML = `
      <div class="sp-rays"></div>
      <div class="sp-fan">
        <div class="sp-card l"><i></i></div><div class="sp-card r"><i></i></div>
        <div class="sp-card c"><i>${crest}</i></div>
      </div>
      <div class="sp-title">
        <h1>SPORTS<span>MASTERS</span></h1>
        <p>${U.fmt(nCards)} cartes · ${nSports} sports · une seule collection</p>
      </div>
      <div class="sp-cta">
        <button class="sp-play" id="spPlay" disabled>JOUER</button>
        ${se ? `<span class="sp-season">Saison ${se.n} · ${U.esc(se.name)} · ${U.timeLeft(se.end - Date.now())} restants</span>` : ''}
      </div>
      <div class="sp-load"><div class="sp-bar"><i></i></div><div class="sp-meta"><span id="spMsg">Chargement des cartes…</span><span>${SM.VERSION}</span></div></div>`;
  document.body.appendChild(el);
  document.body.classList.add('noscroll');
  const btn = U.$('#spPlay', el),
    msg = U.$('#spMsg', el);
  const ready = () => {
    el.classList.add('ready');
    btn.disabled = false;
    msg.textContent = 'Prêt !';
  };
  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  // « JOUER » dès que les polices sont là et que l'intro a eu le temps de s'afficher (400 ms), au plus tard 1,5 s
  Promise.all([fontsReady, new Promise((r) => setTimeout(r, 400))]).then(ready);
  setTimeout(ready, 1500); // filet de sécurité
  const go = () => {
    if (btn.disabled) return;
    SM.sfx.init();
    SM.sfx.whoosh && SM.sfx.whoosh();
    el.classList.add('out');
    document.body.classList.remove('noscroll');
    setTimeout(() => {
      el.remove();
      splashOpen = false;
      queued.splice(0).forEach((f, i) => setTimeout(f, 150 + i * 200));
    }, 520);
  };
  btn.onclick = go;
}

const start = () => splash();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
