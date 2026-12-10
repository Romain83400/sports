/* ======================= SCÈNE D'OUVERTURE ======================= */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { diag } from '../../app/diag.js';

export const Scene = (SM.scene = {});
let st = null;
/* Numéro de la scène : une minuterie lancée par une ouverture fermée ou remplacée ne fait plus rien. */
let gen = 0;
const later = (f, ms) => {
  const g = gen;
  return setTimeout(() => {
    if (g === gen && st) f();
  }, ms);
};
const $ = (s) => U.$(s, U.$('#opening'));

/* Une ouverture est en cours tant que son récapitulatif n'est pas affiché :
   on ne peut pas en lancer une autre (double clic, clic pendant l'animation). */
Scene.isBusy = () => !!st && !st.done;

Scene.start = (id, pulls, mode) => {
  diag('booster:start', { id, cards: pulls.length });
  const ov = U.$('#opening');
  const cfg = SM.getPack(id);
  gen++;
  st = { id, pulls, idx: 0, flipped: false, mode, busy: false, torn: false, done: false, wantAll: false };
  ov.className = 'overlay'; // efface « hot » et « summary » de l'ouverture précédente
  ov.style.setProperty('--pa', cfg.a);
  ov.style.setProperty('--pb', cfg.b);
  const best = pulls.reduce((m, p) => Math.max(m, SM.RARITIES[p.card.rarity].rank), 0);
  ov.dataset.best = best;
  ov.innerHTML = `
      <div class="op-bg"><div class="op-rays"></div><div class="op-glow"></div></div>
      <button class="op-close" aria-label="Fermer">✕</button>
      <div class="op-title">${U.esc(cfg.name)}</div>
      <div class="op-stage">
        <div class="op-pack">${SM.packHTML(id, { split: true })}</div>
        <div class="op-stack"></div>
      </div>
      <div class="op-hint">👆 Glisse le long du haut du booster pour le déchirer<br><small>(ou touche-le)</small></div>
      <div class="op-dots"></div>
      <div class="op-actions"><button class="btn ghost op-skip hidden">Tout révéler ⏭</button></div>
      <div class="op-summary hidden"></div>`;
  ov.classList.add('open');
  document.body.classList.add('noscroll');
  SM.sfx.whoosh();
  $('.op-close').onclick = () => {
    if (st && st.torn && st.idx < st.pulls.length) revealAll();
    else Scene.close();
  };
  bindTear();
};
Scene.close = () => {
  diag('booster:close', { done: !!(st && st.done) });
  gen++;
  const ov = U.$('#opening');
  ov.classList.remove('open');
  document.body.classList.remove('noscroll');
  setTimeout(() => {
    if (!ov.classList.contains('open')) ov.innerHTML = '';
  }, 400);
  st = null;
  SM.ui.render();
  const q = SM.ui.toastQueue.splice(0);
  q.forEach((m, i) => setTimeout(() => SM.ui.toast(m, 'green'), 300 + i * 700));
};

function bindTear() {
  const pack = $('.op-pack .pack');
  const glow = $('.tear-glow');
  let down = false,
    sx = 0,
    prog = 0,
    moved = false;
  const w = () => pack.getBoundingClientRect().width;
  pack.addEventListener('pointerdown', (e) => {
    if (st.torn) return;
    down = true;
    moved = false;
    sx = e.clientX;
    prog = 0;
    pack.setPointerCapture(e.pointerId);
    SM.sfx.init();
  });
  pack.addEventListener('pointermove', (e) => {
    if (!down || st.torn) return;
    const dx = Math.abs(e.clientX - sx);
    if (dx > 6) moved = true;
    prog = U.clamp(dx / (w() * 0.8), 0, 1);
    glow.style.setProperty('--p', prog);
    pack.style.setProperty('--wob', `${((e.clientX - sx) / w()) * 6}deg`);
    if (Math.random() < 0.25) SM.sfx.noise(0.05, 0.08, 0, 2500 + prog * 2000);
    if (prog >= 0.75) {
      down = false;
      tear();
    }
  });
  const up = () => {
    if (!down || st.torn) return;
    down = false;
    if (!moved || prog > 0.35) tear();
    else {
      glow.style.setProperty('--p', 0);
      pack.style.setProperty('--wob', '0deg');
    }
  };
  pack.addEventListener('pointerup', up);
  pack.addEventListener('pointercancel', up);
}

function tear() {
  if (st.torn) return;
  st.torn = true;
  const ov = U.$('#opening');
  const pack = $('.op-pack .pack');
  const best = +ov.dataset.best;
  $('.tear-glow').style.setProperty('--p', 1);
  SM.sfx.tear();
  U.vibrate(30);
  pack.classList.add('torn');
  $('.op-hint').classList.add('hidden');
  const r = pack.getBoundingClientRect();
  const colors = best >= 4 ? ['#fde68a', '#f59e0b', '#fff'] : best >= 3 ? ['#c084fc', '#a855f7', '#fff'] : ['#93c5fd', '#fff', '#a5f3fc'];
  SM.fx.sparkles(r.left + r.width / 2, r.top + r.height * 0.15, colors, 30);
  if (best >= 4) {
    SM.fx.flash(SM.RARITIES[SM.RAR_ORDER[best]].glow, 500);
    SM.sfx.rumble();
    ov.classList.add('hot');
  }
  later(() => {
    if (st.done) return; // déjà tout révélé pendant la déchirure
    pack.classList.add('drop');
    $('.op-pack').style.pointerEvents = 'none';
    buildStack();
    later(() => {
      const op = $('.op-pack');
      if (op) op.classList.add('hidden');
    }, 800);
  }, 650);
}

function backHTML(p) {
  const rk = SM.RARITIES[p.card.rarity].rank;
  const tease = rk >= 3 ? `tease t${Math.min(rk, 6)}` : '';
  return `<div class="cback ${tease}" style="--rg:${SM.RARITIES[p.card.rarity].glow}"><div class="cback-inner"><div class="cback-logo">S<span>M</span></div><div class="cback-txt">SPORTSMASTERS</div></div></div>`;
}
function buildStack() {
  const stack = $('.op-stack');
  stack.innerHTML = st.pulls
    .map(
      (p, i) =>
        `<div class="op-card" data-i="${i}" style="--i:${i};z-index:${100 - i}"><div class="flip"><div class="face back">${backHTML(p)}</div><div class="face front">${SM.cardHTML(p.card, { fin: p.fin, cls: 'tilt' })}</div></div>${p.isNew ? '<div class="op-new">NOUVELLE !</div>' : ''}</div>`
    )
    .join('');
  $('.op-dots').innerHTML = st.pulls
    .map((p, i) => `<span class="dot" data-i="${i}" style="--rc:${SM.RARITIES[p.card.rarity].color}"></span>`)
    .join('');
  SM.hydrate(stack);
  requestAnimationFrame(() => stack.classList.add('in'));
  $('.op-skip').classList.remove('hidden');
  $('.op-skip').onclick = revealAll;
  stack.addEventListener('click', onTap);
  updateTop();
  $('.op-hint').innerHTML = 'Touche la carte pour la retourner';
  $('.op-hint').classList.remove('hidden');
}
function updateTop() {
  U.$$('.op-card', U.$('#opening')).forEach((el) => {
    const i = +el.dataset.i;
    el.style.setProperty('--d', i - st.idx);
    el.classList.toggle('top', i === st.idx);
  });
}
async function onTap() {
  if (!st || st.busy || st.idx >= st.pulls.length) return;
  const p = st.pulls[st.idx];
  const el = $(`.op-card[data-i="${st.idx}"]`);
  $('.op-hint').classList.add('hidden');
  if (!st.flipped) {
    st.busy = true;
    const g = gen;
    const rk = SM.RARITIES[p.card.rarity].rank;
    if (rk >= 4 || SM.FINISHES[p.fin].rank >= 5) await SM.walkout(p);
    if (g !== gen || !st) return; // scène fermée pendant le walkout
    flipEl(el, p);
    st.flipped = true;
    st.busy = false;
    // « Tout révéler » touché pendant le walkout : on le fait maintenant
    if (st.wantAll) revealAll();
  } else {
    el.classList.add('gone');
    SM.sfx.whoosh();
    const dot = $(`.dot[data-i="${st.idx}"]`);
    if (dot) dot.classList.add('done');
    st.idx++;
    st.flipped = false;
    updateTop();
    if (st.idx >= st.pulls.length) later(showSummary, 350);
  }
}
function flipEl(el, p) {
  el.classList.add('flipped');
  const rk = SM.RARITIES[p.card.rarity].rank;
  SM.sfx.flip(p.card.rarity);
  U.vibrate(rk >= 3 ? [20, 40, 30] : 12);
  const r = el.getBoundingClientRect();
  const R = SM.RARITIES[p.card.rarity];
  if (rk >= 2) SM.fx.sparkles(r.left + r.width / 2, r.top + r.height / 2, [R.color, R.glow, '#fff'], 10 + rk * 8);
  if (rk >= 3) SM.fx.burst(r.left + r.width / 2, r.top + r.height / 2, [R.color, R.glow, '#fff'], 30 + rk * 10, { speed: 8 });
  if (SM.FINISHES[p.fin].rank >= 1)
    setTimeout(() => SM.fx.sparkles(r.left + r.width / 2, r.top + r.height * 0.3, ['#fff', '#a5f3fc', '#f0abfc'], 14), 250);
}
async function revealAll() {
  if (!st || st.done) return;
  if (st.busy) {
    st.wantAll = true;
    return;
  }
  st.busy = true;
  const g = gen;
  const rest = st.pulls.slice(st.idx);
  const best = rest.reduce((b, p) => (!b || SM.RARITIES[p.card.rarity].rank > SM.RARITIES[b.card.rarity].rank ? p : b), null);
  if (best && (SM.RARITIES[best.card.rarity].rank >= 4 || SM.FINISHES[best.fin].rank >= 5) && !(st.flipped && best === st.pulls[st.idx]))
    await SM.walkout(best);
  else if (best) SM.sfx.flip(best.card.rarity);
  if (g !== gen || !st) return;
  st.idx = st.pulls.length;
  st.busy = false;
  showSummary();
}

function showSummary() {
  if (!st || st.done) return;
  st.done = true;
  diag('booster:summary');
  const sm = $('.op-summary');
  const ov = U.$('#opening');
  ov.classList.add('summary');
  sm.classList.remove('hidden');
  $('.op-stage').classList.add('hidden');
  $('.op-actions').classList.add('hidden');
  $('.op-dots').classList.add('hidden');
  $('.op-hint').classList.add('hidden');
  const dupShards = st.pulls.filter((p) => !p.isNew).reduce((a, p) => a + SM.RARITIES[p.card.rarity].recycle, 0);
  const newN = st.pulls.filter((p) => p.isNew).length;
  const cfg = SM.getPack(st.id);
  const canAgain =
    (st.mode === 'inventory' && SM.save.packs[st.id] > 0) ||
    (st.id === 'free' && SM.save.freeCharges > 0) ||
    (st.mode !== 'inventory' && st.id !== 'free' && SM.save.coins >= cfg.cost);
  const againLabel =
    st.mode === 'inventory'
      ? `Ouvrir le suivant (${SM.save.packs[st.id] || 0})`
      : st.id === 'free'
        ? `Encore un gratuit (${SM.save.freeCharges})`
        : `Racheter (${U.fmt(cfg.cost)} 🪙)`;
  sm.innerHTML = `
      <div class="sum-head"><h2>${newN ? `${newN} nouvelle${newN > 1 ? 's' : ''} carte${newN > 1 ? 's' : ''} !` : 'Booster ouvert'}</h2>
      <p>${U.esc(cfg.name)} • Collection : ${SM.uniqueCount()} / ${SM.CARDS.length}</p></div>
      <div class="sum-grid tilt-zone">${st.pulls.map((p, i) => `<div class="sum-item" style="--i:${i}">${SM.cardHTML(p.card, { fin: p.fin })}<div class="sum-tag ${p.isNew ? 'new' : 'dup'}">${p.isNew ? 'NOUVELLE' : `Doublon · +${SM.RARITIES[p.card.rarity].recycle} 💎`}</div></div>`).join('')}</div>
      <div class="sum-actions">
        ${dupShards ? `<button class="btn purple sum-recycle">♻️ Recycler les doublons (+${dupShards} 💎)</button>` : ''}
        ${canAgain ? `<button class="btn gold sum-again">${againLabel}</button>` : ''}
        <button class="btn ghost sum-done">Terminer</button>
      </div>`;
  SM.hydrate(sm);
  U.$$('.sum-item .card', sm).forEach((c) => c.addEventListener('click', () => SM.ui.inspect(c.dataset.id)));
  const rec = $('.sum-recycle');
  if (rec)
    rec.onclick = () => {
      let gain = 0;
      st.pulls.forEach((p) => {
        if (!p.isNew && !p.recycled) {
          const o = SM.save.coll[p.card.id];
          if (o && o.n > 1) {
            SM.removeCopy(p.card.id, p.fin);
            gain += SM.RARITIES[p.card.rarity].recycle;
            p.recycled = true;
          }
        }
      });
      SM.save.shards += gain;
      SM.track('recycle', st.pulls.filter((p) => p.recycled).length);
      SM.persist();
      SM.ui.refreshHUD();
      SM.sfx.coin();
      rec.disabled = true;
      rec.textContent = `✓ +${gain} 💎`;
      U.$$('.sum-tag.dup', sm).forEach((t) => (t.textContent = 'Recyclée'));
    };
  const ag = $('.sum-again');
  if (ag)
    ag.onclick = () => {
      if (!st || ag.disabled) return;
      ag.disabled = true; // un seul booster par clic, même en double-cliquant
      SM.buyOrOpen(st.id, st.mode);
    };
  $('.sum-done').onclick = Scene.close;
  const best = st.pulls[st.pulls.length - 1];
  if (SM.RARITIES[best.card.rarity].rank >= 3)
    SM.fx.confetti([SM.RARITIES[best.card.rarity].color, '#fff', SM.RARITIES[best.card.rarity].glow]);
}
