/* ======================= WALKOUT (révélation cinématique) ======================= */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { diag } from '../../app/diag.js';

SM.walkout = (p) =>
  new Promise((resolve) => {
    diag('walkout:start', { rarity: p.card.rarity });
    const ov = U.$('#walkout');
    const R = SM.RARITIES[p.card.rarity];
    const sp = SM.sportById[p.card.sport];
    const fin = SM.FINISHES[p.fin];
    ov.style.setProperty('--rc', R.color);
    ov.style.setProperty('--rg', R.glow);
    ov.className = 'overlay open r-' + p.card.rarity;
    ov.innerHTML = `<div class="wo-rays"></div><div class="wo-stage"></div><div class="wo-skip">Touche pour passer</div>`;
    const stage = U.$('.wo-stage', ov);
    const steps = [
      () => {
        stage.innerHTML = `<div class="wo-step"><div class="wo-big">${U.flag(p.card.cc)}</div><div class="wo-txt">${U.esc(U.country(p.card.cc))}</div></div>`;
        SM.sfx.rumble();
        U.vibrate(40);
      },
      () => {
        stage.innerHTML = `<div class="wo-step"><div class="wo-big">${sp.icon}</div><div class="wo-txt">${U.esc(sp.name)}</div></div>`;
        SM.sfx.tone(330, 0.3, 'sine', 0.12);
      },
      () => {
        stage.innerHTML = `<div class="wo-step"><div class="wo-rar">${SM.RAR_ICON[p.card.rarity]} ${R.label.toUpperCase()}</div>${fin.rank ? `<div class="wo-txt fin">Finition ${fin.label}</div>` : ''}</div>`;
        SM.sfx.tone(440, 0.4, 'sine', 0.14);
        SM.sfx.tone(660, 0.5, 'sine', 0.1, 0.1);
      },
      () => {
        stage.innerHTML = `<div class="wo-card tilt-zone">${SM.cardHTML(p.card, { fin: p.fin })}</div><div class="wo-name">${U.esc(p.card.title && p.card.type === 'moment' ? p.card.title : p.card.name)}</div>`;
        SM.hydrate(stage);
        SM.fx.flash('#fff', 600);
        SM.sfx.flip(p.card.rarity);
        SM.sfx.fanfare();
        U.vibrate([30, 50, 60]);
        SM.fx.confetti([R.color, R.glow, '#fff']);
        SM.fx.burst(innerWidth / 2, innerHeight / 2, [R.color, R.glow, '#fff'], 120, { speed: 13 });
        SM.fx.shake(ov);
        const sk = U.$('.wo-skip', ov);
        if (sk) sk.textContent = 'Touche pour continuer';
      },
    ];
    let i = 0,
      timer = null,
      done = false;
    const next = () => {
      if (done) return;
      if (i < steps.length) {
        steps[i++]();
        timer = setTimeout(next, i === steps.length ? 99999 : 900);
      } else finish();
    };
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      ov.classList.add('closing');
      setTimeout(() => {
        ov.className = 'overlay';
        ov.innerHTML = '';
        diag('walkout:end');
        resolve();
      }, 300);
    };
    ov.onclick = () => {
      clearTimeout(timer);
      if (i >= steps.length) finish();
      else {
        i = steps.length - 1;
        next();
      }
    };
    next();
  });
