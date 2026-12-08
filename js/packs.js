/* SportsMasters v7 — boosters, tirages & scène d'ouverture */
(function () {
  'use strict';
  const SM = window.SM, U = SM.U;

  /* ======================= DÉFINITION DES BOOSTERS ======================= */
  SM.PACKS = {
    free:     { name: 'Booster gratuit', count: 3, cost: 0, boost: 1, special: 1, fin: 1, min: 0, emblem: '🎁', a: '#10b981', b: '#064e3b', tag: '3 cartes • toutes les 30 min' },
    classic:  { name: 'Classique', count: 5, cost: 150, boost: 1, special: 1, fin: 1, min: 0, emblem: '⚡', a: '#2563eb', b: '#0b1a4a', tag: '5 cartes • tous sports' },
    france:   { name: 'Bleu-Blanc-Rouge', count: 5, cost: 300, boost: 1.3, special: 1.5, fin: 1.2, min: 2, emblem: '🐓', a: '#1e3a8a', b: '#b91c1c', tag: '5 cartes 100 % françaises • 1 Rare+', filter: (c) => c.cc === 'FR' },
    premium:  { name: 'Premium', count: 5, cost: 450, boost: 1.8, special: 1.8, fin: 1.6, min: 3, emblem: '💠', a: '#7c3aed', b: '#1e0b4a', tag: '5 cartes • 1 Épique+ garantie' },
    legendes: { name: 'Légendes', count: 5, cost: 1200, boost: 3, special: 3, fin: 2.5, min: 4, emblem: '👑', a: '#f59e0b', b: '#451a03', tag: '5 cartes • 1 Légendaire+ garantie' },
    prestige: { name: 'Prestige', count: 3, cost: 3000, boost: 5, special: 6, fin: 4, min: 4, all: true, emblem: '💎', a: '#0f172a', b: '#000000', accent: '#fde68a', tag: '3 cartes Légendaire+ • cartes spéciales ×6' }
  };
  // Boosters dynamiques : 3 sports du jour + catégorie de la semaine
  const bigSports = SM.SPORTS.filter((s) => SM.cardsBySport[s.id].length >= 12);
  SM.dailySports = () => { const r = U.rng(U.hash('sports' + U.today())); return U.shuffle(bigSports, r).slice(0, 3); };
  SM.weekCategory = () => { const keys = Object.keys(SM.CATEGORIES); const wk = Math.floor((Date.now() / 86400000 + 3) / 7); return keys[wk % keys.length]; };
  SM.getPack = (id) => {
    if (SM.PACKS[id]) return SM.PACKS[id];
    if (id.startsWith('sport:')) {
      const sp = SM.sportById[id.slice(6)]; if (!sp) return null;
      return { name: sp.name, count: 5, cost: 300, boost: 1.3, special: 2, fin: 1.2, min: 2, emblem: sp.icon, a: sp.c1, b: sp.c2, tag: '5 cartes 100 % ' + sp.name + ' • 1 Rare+', filter: (c) => c.sport === sp.id, sport: sp.id };
    }
    if (id === 'ltd') {
      const k = SM.seasonId(), th = SM.SEASON_THEMES[k % SM.SEASON_THEMES.length];
      return { name: 'Édition limitée', count: 5, cost: 500, boost: 1.4, special: 1.5, fin: 1.5, min: 2, ltd: true, emblem: '⏳', a: th[2], b: '#0a0a0a', accent: '#fda4af', tag: `Saison ${k + 1} « ${th[0]} » • 1 carte Édition limitée garantie`, filter: (c) => c.type !== 'limited' && SM.sportById[c.sport].cat === th[1] };
    }
    if (id.startsWith('cat:')) {
      const k = id.slice(4), cat = SM.CATEGORIES[k]; if (!cat) return null;
      return { name: cat.name, count: 5, cost: 280, boost: 1.3, special: 1.5, fin: 1.2, min: 2, emblem: cat.icon, a: '#0891b2', b: '#172554', tag: '5 cartes • thème de la semaine • 1 Rare+', filter: (c) => SM.sportById[c.sport].cat === k };
    }
    return null;
  };

  /* ======================= TIRAGES ======================= */
  function rollRarity(cfg, minRank = 0) {
    const keys = SM.RAR_ORDER.filter((k) => SM.RARITIES[k].rank >= minRank);
    const w = keys.map((k) => { const R = SM.RARITIES[k]; let x = R.weight; if (R.rank >= 3) x *= cfg.boost; if (R.rank >= 6) x *= cfg.special; return x; });
    let t = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < keys.length; i++) { t -= w[i]; if (t <= 0) return keys[i]; }
    return keys[keys.length - 1];
  }
  function rollFinish(mult = 1) {
    const r = Math.random();
    let acc = 0;
    for (const f of ['NOIRE', 'AUTO', 'PRISME', 'GALAXIE', 'OR', 'REFRACTEUR', 'GLACE', 'HOLO']) { acc += SM.FINISHES[f].chance * mult; if (r < acc) return f; }
    return 'STANDARD';
  }
  SM.rollFinish = rollFinish;
  function pickCard(rarity, pool) {
    let rk = SM.RARITIES[rarity].rank, cands = [];
    while (rk >= 0) { const r = SM.RAR_ORDER[rk]; cands = pool.filter((c) => c.rarity === r); if (cands.length) break; rk--; }
    if (!cands.length) cands = pool.length ? pool : SM.CARDS;
    if (Math.random() < 0.25) { const miss = cands.filter((c) => !SM.owned(c.id)); if (miss.length) return U.pick(miss); }
    return U.pick(cands);
  }
  SM.pickCard = pickCard;

  SM.generatePulls = (packId, forced) => {
    const cfg = SM.getPack(packId); const s = SM.save;
    const pool = cfg.filter ? SM.CARDS.filter(cfg.filter) : SM.CARDS;
    const pulls = [];
    s.pity.epic++; s.pity.leg++; s.pity.special++;
    for (let i = 0; i < cfg.count; i++) {
      const last = i === cfg.count - 1;
      let min = cfg.all ? cfg.min : 0;
      if (last) {
        if (s.pity.special >= 120) min = 6; else if (s.pity.leg >= 40) min = Math.max(min, 4); else if (s.pity.epic >= 10) min = Math.max(min, 3);
        min = Math.max(min, cfg.min);
      }
      let rar = rollRarity(cfg, min);
      if (forced === 'GOD') rar = U.pick(['MYTHIQUE', 'PEPITE', 'MOMENT', 'RIVALITE', 'ICONE']);
      else if (forced && last) rar = forced;
      let fin = rollFinish(cfg.fin);
      if (forced === 'GOD' && fin === 'STANDARD') fin = U.pick(['OR', 'PRISME', 'GALAXIE', 'AUTO', 'GLACE']);
      if (forcedFin && last) { fin = forcedFin; forcedFin = null; }
      let card = pickCard(rar, pool);
      if (cfg.ltd && last && SM.limitedNow().length) card = SM.pickLimited();
      const rk = SM.RARITIES[card.rarity].rank;
      if (rk >= 3) s.pity.epic = 0; if (rk >= 4) s.pity.leg = 0; if (rk >= 6) s.pity.special = 0;
      pulls.push({ card, fin });
    }
    // ordre de révélation : du moins rare au plus rare, pour garder le suspense
    pulls.sort((a, b) => (SM.RARITIES[a.card.rarity].rank * 10 + SM.FINISHES[a.fin].rank) - (SM.RARITIES[b.card.rarity].rank * 10 + SM.FINISHES[b.fin].rank));
    pulls.forEach((p) => { p.isNew = SM.addCard(p.card, p.fin); });
    return pulls;
  };

  /* ======================= VISUEL DES BOOSTERS ======================= */
  function zigzag(teeth = 18, depth = 2.2) {
    const pts = [];
    for (let i = 0; i <= teeth; i++) pts.push(`${(i / teeth * 100).toFixed(2)}% ${i % 2 ? depth : 0}%`);
    for (let i = teeth; i >= 0; i--) pts.push(`${(i / teeth * 100).toFixed(2)}% ${i % 2 ? 100 - depth : 100}%`);
    return `polygon(${pts.join(',')})`;
  }
  function tearLine(y = 15, teeth = 24, d = 1.6) {
    const top = ['0% 0%', '100% 0%'], bottom = [];
    const line = []; for (let i = teeth; i >= 0; i--) line.push(`${(i / teeth * 100).toFixed(2)}% ${(y + (i % 2 ? d : -d)).toFixed(2)}%`);
    const topPoly = `polygon(${top.concat(line).join(',')})`;
    const botPoly = `polygon(${line.slice().reverse().concat(['100% 100%', '0% 100%']).join(',')})`;
    return { topPoly, botPoly };
  }
  SM.initPackStyles = () => {
    const t = tearLine(); const st = document.createElement('style');
    st.textContent = `.pack-shape{clip-path:${zigzag()}}.pack-half.top{clip-path:${t.topPoly}}.pack-half.bot{clip-path:${t.botPoly}}`;
    document.head.appendChild(st);
  };
  SM.packHTML = (id, o = {}) => {
    const p = SM.getPack(id); if (!p) return '';
    const inner = `<div class="pack-shape" style="--pa:${p.a};--pb:${p.b};--pacc:${p.accent || '#fff'}">
        <div class="pack-foil"></div>
        <div class="pack-band top"><span>SPORTSMASTERS</span></div>
        <div class="pack-emblem"><span>${p.emblem}</span></div>
        <div class="pack-name">${U.esc(p.name)}</div>
        <div class="pack-count">${p.count} CARTES</div>
        <div class="pack-band bot"><span>${'★'.repeat(Math.min(5, 1 + Math.round(p.boost)))}</span></div>
        <div class="pack-shine"></div>
      </div>`;
    if (o.split) return `<div class="pack big ${o.cls || ''}" data-pack="${id}"><div class="pack-half top">${inner}</div><div class="pack-half bot">${inner}</div><div class="tear-glow"></div></div>`;
    return `<div class="pack ${o.cls || ''}" data-pack="${id}">${inner}</div>`;
  };

  /* ======================= ACHAT / OUVERTURE ======================= */
  let forced = null; let forcedFin = null;
  SM.setForcedFin = (f) => { forcedFin = f; };
  SM.getForcedFin = () => forcedFin;
  SM.setForced = (f) => { forced = f; };
  SM.getForced = () => forced;

  SM.buyOrOpen = (id, mode) => {
    const s = SM.save, cfg = SM.getPack(id); if (!cfg) return;
    if (mode === 'inventory') {
      if (!s.packs[id]) return; s.packs[id]--; if (!s.packs[id]) delete s.packs[id];
    } else if (id === 'free') {
      if (s.freeCharges <= 0) return; s.freeCharges--;
    } else {
      if (s.coins < cfg.cost) { SM.sfx.bad(); SM.ui.toast(`Il te manque ${U.fmt(cfg.cost - s.coins)} 🪙`); return; }
      s.coins -= cfg.cost;
    }
    const pulls = SM.generatePulls(id, forced); forced = null;
    if (SM.prefetchPhotos) SM.prefetchPhotos(pulls.map((p) => p.card));
    s.stats.packs++; s.stats.pulls += pulls.length;
    SM.addXP(id === 'prestige' ? 80 : id === 'legendes' ? 50 : id === 'premium' ? 25 : 12);
    SM.track('pack', 1, { id });
    if (id.startsWith('sport:')) SM.track('sportpack', 1);
    pulls.forEach((p) => {
      if (p.isNew) SM.track('new', 1);
      const rk = SM.RARITIES[p.card.rarity].rank;
      if (rk >= 2) SM.track('rare', 1); if (rk >= 3) SM.track('epic', 1); if (rk >= 4) s.stats.legPulls++;
    });
    SM.persist(); SM.ui.refreshHUD();
    Scene.start(id, pulls, mode);
  };

  /* ======================= SCÈNE D'OUVERTURE ======================= */
  const Scene = SM.scene = {};
  let st = null;
  const $ = (s) => U.$(s, U.$('#opening'));

  Scene.start = (id, pulls, mode) => {
    const ov = U.$('#opening'); const cfg = SM.getPack(id);
    st = { id, pulls, idx: 0, flipped: false, mode, busy: false, torn: false };
    ov.style.setProperty('--pa', cfg.a); ov.style.setProperty('--pb', cfg.b);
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
    ov.classList.add('open'); document.body.classList.add('noscroll');
    SM.sfx.whoosh();
    $('.op-close').onclick = () => { if (st && st.torn && st.idx < st.pulls.length) revealAll(); else Scene.close(); };
    bindTear();
  };
  Scene.close = () => {
    const ov = U.$('#opening'); ov.classList.remove('open'); document.body.classList.remove('noscroll');
    setTimeout(() => { if (!ov.classList.contains('open')) ov.innerHTML = ''; }, 400);
    st = null; SM.ui.render();
    const q = SM.ui.toastQueue.splice(0); q.forEach((m, i) => setTimeout(() => SM.ui.toast(m, 'green'), 300 + i * 700));
  };

  function bindTear() {
    const pack = $('.op-pack .pack'); const glow = $('.tear-glow');
    let down = false, sx = 0, sy = 0, prog = 0, moved = false;
    const w = () => pack.getBoundingClientRect().width;
    pack.addEventListener('pointerdown', (e) => { if (st.torn) return; down = true; moved = false; sx = e.clientX; sy = e.clientY; prog = 0; pack.setPointerCapture(e.pointerId); SM.sfx.init(); });
    pack.addEventListener('pointermove', (e) => {
      if (!down || st.torn) return; const dx = Math.abs(e.clientX - sx); if (dx > 6) moved = true;
      prog = U.clamp(dx / (w() * 0.8), 0, 1); glow.style.setProperty('--p', prog);
      pack.style.setProperty('--wob', `${(e.clientX - sx) / w() * 6}deg`);
      if (Math.random() < 0.25) SM.sfx.noise(0.05, 0.08, 0, 2500 + prog * 2000);
      if (prog >= 0.75) { down = false; tear(); }
    });
    const up = () => { if (!down || st.torn) return; down = false; if (!moved || prog > 0.35) tear(); else { glow.style.setProperty('--p', 0); pack.style.setProperty('--wob', '0deg'); } };
    pack.addEventListener('pointerup', up); pack.addEventListener('pointercancel', up);
  }

  function tear() {
    if (st.torn) return; st.torn = true;
    const ov = U.$('#opening'); const pack = $('.op-pack .pack'); const best = +ov.dataset.best;
    $('.tear-glow').style.setProperty('--p', 1);
    SM.sfx.tear(); U.vibrate(30);
    pack.classList.add('torn');
    $('.op-hint').classList.add('hidden');
    const r = pack.getBoundingClientRect();
    const colors = best >= 4 ? ['#fde68a', '#f59e0b', '#fff'] : best >= 3 ? ['#c084fc', '#a855f7', '#fff'] : ['#93c5fd', '#fff', '#a5f3fc'];
    SM.fx.sparkles(r.left + r.width / 2, r.top + r.height * 0.15, colors, 30);
    if (best >= 4) { SM.fx.flash(SM.RARITIES[SM.RAR_ORDER[best]].glow, 500); SM.sfx.rumble(); ov.classList.add('hot'); }
    setTimeout(() => { pack.classList.add('drop'); $('.op-pack').style.pointerEvents = 'none'; buildStack(); setTimeout(() => { const op = $('.op-pack'); if (op) op.classList.add('hidden'); }, 800); }, 650);
  }

  function backHTML(p) {
    const rk = SM.RARITIES[p.card.rarity].rank;
    const tease = rk >= 3 ? `tease t${Math.min(rk, 6)}` : '';
    return `<div class="cback ${tease}" style="--rg:${SM.RARITIES[p.card.rarity].glow}"><div class="cback-inner"><div class="cback-logo">S<span>M</span></div><div class="cback-txt">SPORTSMASTERS</div></div></div>`;
  }
  function buildStack() {
    const stack = $('.op-stack');
    stack.innerHTML = st.pulls.map((p, i) => `<div class="op-card" data-i="${i}" style="--i:${i};z-index:${100 - i}"><div class="flip"><div class="face back">${backHTML(p)}</div><div class="face front">${SM.cardHTML(p.card, { fin: p.fin, cls: 'tilt' })}</div></div>${p.isNew ? '<div class="op-new">NOUVELLE !</div>' : ''}</div>`).join('');
    $('.op-dots').innerHTML = st.pulls.map((p, i) => `<span class="dot" data-i="${i}" style="--rc:${SM.RARITIES[p.card.rarity].color}"></span>`).join('');
    SM.hydrate(stack);
    requestAnimationFrame(() => stack.classList.add('in'));
    $('.op-skip').classList.remove('hidden');
    $('.op-skip').onclick = revealAll;
    stack.addEventListener('click', onTap);
    updateTop();
    $('.op-hint').innerHTML = 'Touche la carte pour la retourner'; $('.op-hint').classList.remove('hidden');
  }
  function updateTop() {
    U.$$('.op-card', U.$('#opening')).forEach((el) => { const i = +el.dataset.i; el.style.setProperty('--d', i - st.idx); el.classList.toggle('top', i === st.idx); });
  }
  async function onTap() {
    if (!st || st.busy || st.idx >= st.pulls.length) return;
    const p = st.pulls[st.idx]; const el = $(`.op-card[data-i="${st.idx}"]`);
    $('.op-hint').classList.add('hidden');
    if (!st.flipped) {
      st.busy = true;
      const rk = SM.RARITIES[p.card.rarity].rank;
      if (rk >= 4 || SM.FINISHES[p.fin].rank >= 5) await SM.walkout(p);
      flipEl(el, p); st.flipped = true; st.busy = false;
    } else {
      el.classList.add('gone'); SM.sfx.whoosh();
      const dot = $(`.dot[data-i="${st.idx}"]`); if (dot) dot.classList.add('done');
      st.idx++; st.flipped = false; updateTop();
      if (st.idx >= st.pulls.length) setTimeout(showSummary, 350);
    }
  }
  function flipEl(el, p) {
    el.classList.add('flipped');
    const rk = SM.RARITIES[p.card.rarity].rank; SM.sfx.flip(p.card.rarity); U.vibrate(rk >= 3 ? [20, 40, 30] : 12);
    const r = el.getBoundingClientRect(); const R = SM.RARITIES[p.card.rarity];
    if (rk >= 2) SM.fx.sparkles(r.left + r.width / 2, r.top + r.height / 2, [R.color, R.glow, '#fff'], 10 + rk * 8);
    if (rk >= 3) SM.fx.burst(r.left + r.width / 2, r.top + r.height / 2, [R.color, R.glow, '#fff'], 30 + rk * 10, { speed: 8 });
    if (SM.FINISHES[p.fin].rank >= 1) setTimeout(() => SM.fx.sparkles(r.left + r.width / 2, r.top + r.height * 0.3, ['#fff', '#a5f3fc', '#f0abfc'], 14), 250);
  }
  async function revealAll() {
    if (!st || st.busy) return;
    st.busy = true;
    const rest = st.pulls.slice(st.idx);
    const best = rest.reduce((b, p) => (!b || SM.RARITIES[p.card.rarity].rank > SM.RARITIES[b.card.rarity].rank ? p : b), null);
    if (best && (SM.RARITIES[best.card.rarity].rank >= 4 || SM.FINISHES[best.fin].rank >= 5) && !(st.flipped && best === st.pulls[st.idx])) await SM.walkout(best);
    else if (best) SM.sfx.flip(best.card.rarity);
    st.idx = st.pulls.length; st.busy = false; showSummary();
  }

  function showSummary() {
    if (!st) return;
    const sm = $('.op-summary'); const ov = U.$('#opening');
    ov.classList.add('summary'); sm.classList.remove('hidden');
    $('.op-stage').classList.add('hidden'); $('.op-actions').classList.add('hidden'); $('.op-dots').classList.add('hidden'); $('.op-hint').classList.add('hidden');
    const dupShards = st.pulls.filter((p) => !p.isNew).reduce((a, p) => a + SM.RARITIES[p.card.rarity].recycle, 0);
    const newN = st.pulls.filter((p) => p.isNew).length;
    const cfg = SM.getPack(st.id);
    const canAgain = (st.mode === 'inventory' && SM.save.packs[st.id] > 0) || (st.id === 'free' && SM.save.freeCharges > 0) || (st.mode !== 'inventory' && st.id !== 'free' && SM.save.coins >= cfg.cost);
    const againLabel = st.mode === 'inventory' ? `Ouvrir le suivant (${SM.save.packs[st.id] || 0})` : st.id === 'free' ? `Encore un gratuit (${SM.save.freeCharges})` : `Racheter (${U.fmt(cfg.cost)} 🪙)`;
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
    const rec = $('.sum-recycle'); if (rec) rec.onclick = () => {
      let gain = 0; st.pulls.forEach((p) => { if (!p.isNew && !p.recycled) { const o = SM.save.coll[p.card.id]; if (o && o.n > 1) { SM.removeCopy(p.card.id, p.fin); gain += SM.RARITIES[p.card.rarity].recycle; p.recycled = true; } } });
      SM.save.shards += gain; SM.track('recycle', st.pulls.filter((p) => p.recycled).length); SM.persist(); SM.ui.refreshHUD(); SM.sfx.coin();
      rec.disabled = true; rec.textContent = `✓ +${gain} 💎`; U.$$('.sum-tag.dup', sm).forEach((t) => t.textContent = 'Recyclée');
    };
    const ag = $('.sum-again'); if (ag) ag.onclick = () => { const id = st.id, mode = st.mode; SM.buyOrOpen(id, mode); };
    $('.sum-done').onclick = Scene.close;
    const best = st.pulls[st.pulls.length - 1];
    if (SM.RARITIES[best.card.rarity].rank >= 3) SM.fx.confetti([SM.RARITIES[best.card.rarity].color, '#fff', SM.RARITIES[best.card.rarity].glow]);
  }

  /* Retire une copie (en gardant la meilleure finition si possible) */
  SM.removeCopy = (id, fin) => {
    const o = SM.save.coll[id]; if (!o || o.n <= 1) return false;
    let f = fin && o.fin[fin] ? fin : null;
    if (!f) f = SM.FIN_ORDER.find((k) => o.fin[k] > 0 && (k !== o.best || o.fin[k] > 1)) || 'STANDARD';
    if (f === o.best && o.fin[f] <= 1) f = SM.FIN_ORDER.find((k) => o.fin[k] > 0 && k !== o.best) || f;
    o.fin[f] = Math.max(0, (o.fin[f] || 0) - 1); if (!o.fin[f]) delete o.fin[f];
    o.n--;
    if (!o.fin[o.best]) o.best = SM.FIN_ORDER.slice().reverse().find((k) => o.fin[k] > 0) || 'STANDARD';
    return true;
  };

  /* ======================= WALKOUT (révélation cinématique) ======================= */
  SM.walkout = (p) => new Promise((resolve) => {
    const ov = U.$('#walkout'); const R = SM.RARITIES[p.card.rarity]; const sp = SM.sportById[p.card.sport];
    const fin = SM.FINISHES[p.fin];
    ov.style.setProperty('--rc', R.color); ov.style.setProperty('--rg', R.glow);
    ov.className = 'overlay open r-' + p.card.rarity;
    ov.innerHTML = `<div class="wo-rays"></div><div class="wo-stage"></div><div class="wo-skip">Touche pour passer</div>`;
    const stage = U.$('.wo-stage', ov);
    const steps = [
      () => { stage.innerHTML = `<div class="wo-step"><div class="wo-big">${U.flag(p.card.cc)}</div><div class="wo-txt">${U.esc(U.country(p.card.cc))}</div></div>`; SM.sfx.rumble(); U.vibrate(40); },
      () => { stage.innerHTML = `<div class="wo-step"><div class="wo-big">${sp.icon}</div><div class="wo-txt">${U.esc(sp.name)}</div></div>`; SM.sfx.tone(330, 0.3, 'sine', 0.12); },
      () => { stage.innerHTML = `<div class="wo-step"><div class="wo-rar">${SM.RAR_ICON[p.card.rarity]} ${R.label.toUpperCase()}</div>${fin.rank ? `<div class="wo-txt fin">Finition ${fin.label}</div>` : ''}</div>`; SM.sfx.tone(440, 0.4, 'sine', 0.14); SM.sfx.tone(660, 0.5, 'sine', 0.1, 0.1); },
      () => {
        stage.innerHTML = `<div class="wo-card tilt-zone">${SM.cardHTML(p.card, { fin: p.fin })}</div><div class="wo-name">${U.esc(p.card.title && p.card.type === 'moment' ? p.card.title : p.card.name)}</div>`;
        SM.hydrate(stage); SM.fx.flash('#fff', 600); SM.sfx.flip(p.card.rarity); SM.sfx.fanfare(); U.vibrate([30, 50, 60]);
        SM.fx.confetti([R.color, R.glow, '#fff']); SM.fx.burst(innerWidth / 2, innerHeight / 2, [R.color, R.glow, '#fff'], 120, { speed: 13 });
        SM.fx.shake(ov); const sk = U.$('.wo-skip', ov); if (sk) sk.textContent = 'Touche pour continuer';
      }
    ];
    let i = 0, timer = null, done = false;
    const next = () => {
      if (done) return;
      if (i < steps.length) { steps[i++](); timer = setTimeout(next, i === steps.length ? 99999 : 900); }
      else finish();
    };
    const finish = () => { if (done) return; done = true; clearTimeout(timer); ov.classList.add('closing'); setTimeout(() => { ov.className = 'overlay'; ov.innerHTML = ''; resolve(); }, 300); };
    ov.onclick = () => { clearTimeout(timer); if (i >= steps.length) finish(); else { i = steps.length - 1; next(); } };
    next();
  });
})();
