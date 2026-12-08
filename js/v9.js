/* SportsMasters v9 — écran d'accueil & transitions entre onglets */
(function () {
  'use strict';
  const SM = window.SM, U = SM.U;
  SM.VERSION = 'v9.3';

  /* ======================= ÉCRAN D'ACCUEIL ======================= */
  let splashOpen = false; const queued = [];
  // Les fenêtres d'accueil (bienvenue, récompense du jour) attendent que le joueur touche JOUER
  ['onboarding', 'dailyModal'].forEach((k) => {
    const f = SM.modes[k]; if (!f) return;
    SM.modes[k] = (...a) => { if (splashOpen) queued.push(() => f(...a)); else f(...a); };
  });

  function splash() {
    if (new URLSearchParams(location.search).has('nosplash')) return;
    splashOpen = true;
    const se = SM.season ? SM.season() : null;
    const nSports = SM.SPORTS.length, nCards = SM.CARDS.length;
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
    document.body.appendChild(el); document.body.classList.add('noscroll');
    const btn = U.$('#spPlay', el), msg = U.$('#spMsg', el);
    const ready = () => { el.classList.add('ready'); btn.disabled = false; msg.textContent = 'Prêt !'; };
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.all([fontsReady, new Promise((r) => setTimeout(r, 900))]).then(ready);
    setTimeout(ready, 3000); // filet de sécurité
    const go = () => {
      if (btn.disabled) return;
      SM.sfx.init(); SM.sfx.whoosh && SM.sfx.whoosh();
      el.classList.add('out'); document.body.classList.remove('noscroll');
      setTimeout(() => { el.remove(); splashOpen = false; queued.splice(0).forEach((f, i) => setTimeout(f, 150 + i * 200)); }, 520);
    };
    btn.onclick = go;
  }

  /* ======================= TRANSITIONS D'ONGLETS ======================= */
  const ORDER = ['shop', 'coll', 'play', 'quests', 'forge'];
  const go0 = SM.ui.go;
  SM.ui.go = (t, sub) => {
    const from = SM.ui.current ? SM.ui.current() : null, main = U.$('#main');
    if (from && from !== t) {
      const d = ORDER.indexOf(t) > ORDER.indexOf(from) ? 'r' : 'l';
      main.classList.remove('sw-r', 'sw-l'); void main.offsetWidth; main.classList.add('sw-' + d);
      clearTimeout(SM.ui._swT); SM.ui._swT = setTimeout(() => main.classList.remove('sw-r', 'sw-l'), 420);
    }
    go0(t, sub);
    const btn = U.$(`.nav-btn[data-tab="${t}"]`);
    if (btn) { btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); }
  };


  /* ======================= CARTE EN PLEIN ÉCRAN ======================= */
  SM.fullscreenCard = (id, o = {}) => {
    const c = SM.cardById[id]; if (!c) return;
    const locked = !SM.owned(id) && !o.fin;
    let el = U.$('#fullcard'); if (el) el.remove();
    el = document.createElement('div'); el.id = 'fullcard';
    const back = !locked && SM.cardBackHTML ? `<div class="fc-face back hidden">${SM.cardBackHTML(c)}</div>` : '';
    el.innerHTML = `<div class="fc-stage"><div class="fc-card tilt-zone"><div class="fc-face front">${SM.cardHTML(c, { locked, fin: o.fin, cls: 'big' })}</div>${back}</div></div>
      <div class="fc-bar">${back ? '<button class="btn ghost" id="fcFlip">↺ Retourner</button>' : ''}<button class="btn ghost" id="fcClose">✕ Fermer</button></div>
      <div class="fc-hint">${back ? 'Touche la carte pour la retourner' : ''}</div>`;
    document.body.appendChild(el); SM.hydrate && SM.hydrate(el);
    U.$('.fc-face.front .card', el).classList.add('tilt');
    requestAnimationFrame(() => el.classList.add('open'));
    SM.sfx.whoosh && SM.sfx.whoosh();
    const card = U.$('.fc-card', el);
    const flip = () => {
      if (!back) return; const f = U.$('.fc-face.front', el), b = U.$('.fc-face.back', el); const toBack = b.classList.contains('hidden');
      card.classList.add('flipping'); SM.sfx.click();
      setTimeout(() => { f.classList.toggle('hidden', toBack); b.classList.toggle('hidden', !toBack); card.classList.remove('flipping'); if (toBack && SM.fillBio) SM.fillBio(b, c); }, 200);
    };
    const close = () => { el.classList.remove('open'); document.removeEventListener('keydown', key); setTimeout(() => el.remove(), 300); };
    const key = (e) => { if (e.key === 'Escape') close(); else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } };
    document.addEventListener('keydown', key);
    card.addEventListener('click', (e) => { e.stopPropagation(); flip(); });
    el.addEventListener('click', (e) => { if (e.target === el || e.target.classList.contains('fc-stage')) close(); });
    const fb = U.$('#fcFlip', el); if (fb) fb.onclick = flip;
    U.$('#fcClose', el).onclick = close;
  };
  // Dans la fiche d'une carte : toucher la carte l'ouvre en grand
  const insp0 = SM.ui.inspect;
  SM.ui.inspect = (id) => {
    insp0(id);
    const sheet = U.$('#modal .sheet'); if (!sheet) return;
    const front = U.$('.insp-card > .card', sheet); if (!front) return;
    front.title = 'Afficher en grand';
    front.addEventListener('click', () => SM.fullscreenCard(id));
    const fl = U.$('#iFlip', sheet);
    if (fl) fl.insertAdjacentHTML('afterend', '<button class="btn ghost flip-btn" id="iFull">⛶ Plein écran</button>');
    const fu = U.$('#iFull', sheet); if (fu) fu.onclick = () => SM.fullscreenCard(id);
  };

  const start = () => splash();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
