/* SportsMasters v7 — interface : navigation, boutique, collection, inspecteur */
(function () {
  'use strict';
  const SM = window.SM, U = SM.U;
  const ui = SM.ui = {};
  let tab = 'shop';
  ui.sub = {}; // sous-état par écran

  /* ======================= OUTILS UI ======================= */
  ui.toastQueue = [];
  ui.toast = (msg, kind = '') => {
    if (kind === 'green' && U.$('#opening.open')) { ui.toastQueue.push(msg); return; }
    const box = U.$('#toasts'); const t = document.createElement('div');
    t.className = 'toast ' + kind; t.innerHTML = msg; box.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 2800);
  };
  ui.modal = (html, o = {}) => {
    const m = U.$('#modal'); m.innerHTML = `<div class="sheet ${o.cls || ''}"><button class="sheet-x" aria-label="Fermer">✕</button>${html}</div>`;
    m.classList.add('open'); document.body.classList.add('noscroll');
    U.$('.sheet-x', m).onclick = ui.closeModal;
    m.onclick = (e) => { if (e.target === m && !o.sticky) ui.closeModal(); };
    SM.hydrate(m);
    return U.$('.sheet', m);
  };
  ui.closeModal = () => { const m = U.$('#modal'); m.classList.remove('open'); document.body.classList.remove('noscroll'); setTimeout(() => { if (!m.classList.contains('open')) m.innerHTML = ''; }, 300); if (ui.onModalClose) { const f = ui.onModalClose; ui.onModalClose = null; f(); } };
  ui.go = (t, sub) => { tab = t; if (sub !== undefined) ui.sub[t] = sub; U.$$('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === t)); ui.render(); window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' }); };
  ui.render = () => {
    const main = U.$('#main');
    const R = { shop: ui.renderShop, coll: ui.renderCollection, play: SM.modes.renderPlay, quests: SM.modes.renderQuests, forge: SM.modes.renderForge }[tab];
    main.innerHTML = `<section class="screen s-${tab}">${R()}</section>`;
    ui.afterRender && ui.afterRender[tab] && ui.afterRender[tab]();
    SM.hydrate(main);
    ui.refreshHUD();
  };
  ui.afterRender = {};
  ui.current = () => tab;

  ui.refreshHUD = () => {
    const s = SM.save;
    const cmp = (n) => n >= 100000 ? (Math.floor(n / 100) / 10).toLocaleString('fr-FR') + ' k' : U.fmt(n);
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
    U.$('[data-tab="quests"] .badge').textContent = (qReady + (daily ? 1 : 0)) || '';
    const setReady = SM.setRewardsReady();
    U.$('[data-tab="coll"] .badge').classList.toggle('show', setReady > 0);
    U.$('[data-tab="coll"] .badge').textContent = setReady || '';
    const wheel = s.wheel.date !== U.today();
    U.$('[data-tab="play"] .badge').classList.toggle('show', wheel);
    U.$('[data-tab="play"] .badge').textContent = wheel ? '1' : '';
  };

  ui.levelUp = (lvl, r) => {
    SM.sfx.fanfare(); SM.fx.confetti(['#fde68a', '#38bdf8', '#f472b6', '#fff']);
    ui.toast(`<b>Niveau ${lvl} !</b> ${SM.rewardText(r)}`, 'gold');
    ui.refreshHUD();
  };

  /* ======================= BOUTIQUE ======================= */
  function packTile(id, o = {}) {
    const p = SM.getPack(id);
    const btn = o.inv ? `<button class="btn gold" data-open="${id}" data-mode="inventory">Ouvrir ×${SM.save.packs[id]}</button>`
      : id === 'free' ? `<button class="btn green" data-open="free" ${SM.save.freeCharges ? '' : 'disabled'} id="freeBtn">${SM.save.freeCharges ? `Ouvrir (${SM.save.freeCharges}/${SM.FREE_MAX})` : 'Bientôt…'}</button>`
      : `<button class="btn ${p.cost >= 1000 ? 'gold' : 'blue'}" data-open="${id}" ${SM.save.coins < p.cost ? 'data-poor="1"' : ''}>${U.fmt(p.cost)} 🪙</button>`;
    return `<div class="pack-tile ${o.cls || ''}">
      <div class="pack-wrap" data-open="${id}" ${o.inv ? 'data-mode="inventory"' : ''}>${SM.packHTML(id)}${o.inv ? `<span class="inv-count">×${SM.save.packs[id]}</span>` : ''}</div>
      <div class="pt-name">${U.esc(p.name)}</div>
      <div class="pt-tag">${id === 'free' ? `<span id="freeTimer">${p.tag}</span>` : U.esc(p.tag)}</div>
      ${btn}
    </div>`;
  }
  ui.renderShop = () => {
    const s = SM.save; const daily = s.daily.last !== U.today();
    const inv = Object.keys(s.packs).filter((k) => s.packs[k] > 0 && SM.getPack(k));
    const ds = SM.dailySports(); const cat = SM.weekCategory();
    const pity = (v, max, lbl, cls) => `<div class="pity ${cls}"><div class="pity-top"><span>${lbl}</span><b>${Math.max(0, max - v)}</b></div><div class="bar"><i style="width:${Math.min(100, v / max * 100)}%"></i></div></div>`;
    return `
      ${daily ? `<button class="banner daily-banner" id="openDaily"><span class="b-ico">🎁</span><span><b>Récompense du jour prête !</b><small>Jour ${(s.daily.streak % 7) + 1}/7 de ta série — touche pour la récupérer</small></span><span class="b-go">›</span></button>` : ''}
      ${inv.length ? `<h2 class="sec-title">🎒 Mes boosters</h2><div class="shelf inv">${inv.map((k) => packTile(k, { inv: true })).join('')}</div>` : ''}
      <h2 class="sec-title">⚡ Boosters du jour <small>renouvelés à minuit</small></h2>
      <div class="shelf">${packTile('free', { cls: 'hl' })}${ds.map((sp) => packTile('sport:' + sp.id)).join('')}${packTile('cat:' + cat)}</div>
      <h2 class="sec-title">🎴 Collection</h2>
      <div class="shelf">${packTile('classic')}${packTile('france')}${packTile('premium')}</div>
      <h2 class="sec-title">👑 Haut de gamme</h2>
      <div class="shelf">${packTile('legendes', { cls: 'lux' })}${packTile('prestige', { cls: 'lux' })}</div>
      <h2 class="sec-title">🎯 Garanties <small>compteurs de chance</small></h2>
      <div class="pity-row">
        ${pity(s.pity.epic, 10, '✦ Épique+ garantie dans', 'p-epic')}
        ${pity(s.pity.leg, 40, '✪ Légendaire+ garantie dans', 'p-leg')}
        ${pity(s.pity.special, 120, '◈ Carte spéciale dans', 'p-spe')}
      </div>
      <div class="rates"><details><summary>Taux d'apparition par carte (booster Classique)</summary>
        <div class="rates-grid">${SM.RAR_ORDER.filter((r) => SM.RARITIES[r].weight > 0).map((r) => { const R = SM.RARITIES[r]; const tot = SM.RAR_ORDER.reduce((a, k) => a + SM.RARITIES[k].weight, 0); return `<span style="color:${R.color}">${SM.RAR_ICON[r]} ${R.label}</span><b>${(R.weight / tot * 100).toFixed(R.weight < 1 ? 2 : 1)} %</b>`; }).join('')}</div>
        <p class="muted">Finitions (indépendantes de la rareté) : Holo 10 % • Glace brisée 5 % • Réfracteur 3,5 % • Or numérotée /50 1,5 % • Galaxie 1 % • Prisme 0,5 % • Autographe 0,4 % • Matière noire 1/1 0,08 %. Cartes spéciales : Pépite, Moment de légende, Rivalité, Icône. Les boosters haut de gamme multiplient ces chances.</p>
      </details></div>`;
  };
  ui.afterRender.shop = () => {
    U.$$('[data-open]', U.$('#main')).forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation(); const id = b.dataset.open; const mode = b.dataset.mode;
      if (b.disabled) return; SM.sfx.click(); SM.buyOrOpen(id, mode);
    }));
    const d = U.$('#openDaily'); if (d) d.onclick = () => SM.modes.dailyModal();
  };

  /* ======================= COLLECTION ======================= */
  SM.setProgress = (sid) => {
    const cards = SM.cardsBySport[sid]; const own = cards.filter((c) => SM.owned(c.id)).length;
    return { own, total: cards.length, pct: cards.length ? own / cards.length : 0 };
  };
  SM.SET_TIERS = [
    { p: 0.25, r: { coins: 250 } },
    { p: 0.5, r: { coins: 300, packs: { classic: 2 } } },
    { p: 0.75, r: { shards: 300, packs: { premium: 1 } } },
    { p: 1, r: { coins: 2000, packs: { legendes: 1 } } }
  ];
  SM.setRewardsReady = () => {
    let n = 0; SM.SPORTS.forEach((sp) => { const pr = SM.setProgress(sp.id); const got = SM.save.setRewards[sp.id] || 0; SM.SET_TIERS.forEach((t, i) => { if (i >= got && pr.pct >= t.p) n++; }); }); return n;
  };
  function ring(p, size = 54, color = '#38bdf8') {
    const r = size / 2 - 4, c = 2 * Math.PI * r;
    return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="rgba(255,255,255,.1)" stroke-width="5" fill="none"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 ${size / 2} ${size / 2})"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-size="${size * 0.24}" font-weight="800" fill="#fff">${Math.floor(p * 100)}%</text></svg>`;
  }
  ui.ring = ring;
  const PAGE = 60;
  ui.renderCollection = () => {
    const sub = ui.sub.coll || { view: 'sports' };
    const u = SM.uniqueCount(), T = SM.CARDS.length;
    const vit = SM.save.vitrine.filter((id) => SM.owned(id));
    const header = `
      <div class="coll-head">
        ${ring(u / T, 76, '#fbbf24')}
        <div class="ch-txt"><b>${U.fmt(u)} / ${U.fmt(T)}</b><span>cartes uniques • ${SM.SPORTS.length} sports</span><span class="score">⭐ Score de collection : <b>${U.fmt(SM.collectionScore())}</b></span></div>
      </div>
      <div class="vitrine"><div class="vit-title">🏛️ Ma vitrine <small>épingle tes 5 plus belles cartes depuis leur fiche</small></div>
        <div class="vit-row tilt-zone">${[0, 1, 2, 3, 4].map((i) => vit[i] ? `<div class="vit-slot filled">${SM.cardHTML(SM.cardById[vit[i]])}</div>` : `<div class="vit-slot">+</div>`).join('')}</div></div>
      <div class="seg">${[['sports', '📚 Par sport'], ['specials', '◈ Spéciales'], ['all', '🔎 Toutes']].map(([k, l]) => `<button class="seg-btn ${sub.view === k || (sub.view === 'sport' && k === 'sports') ? 'on' : ''}" data-view="${k}">${l}</button>`).join('')}</div>`;
    if (sub.view === 'sport') return header + sportPage(sub.sport);
    if (sub.view === 'specials') return header + gridPage(SM.SPECIALS.slice().sort((a, b) => SM.RARITIES[b.rarity].rank - SM.RARITIES[a.rarity].rank || a.sport.localeCompare(b.sport)), 'specials');
    if (sub.view === 'all') return header + allPage(sub);
    // vue par sport, groupée par catégorie
    return header + Object.keys(SM.CATEGORIES).map((ck) => {
      const sps = SM.SPORTS.filter((s) => s.cat === ck); if (!sps.length) return '';
      return `<h3 class="cat-title">${SM.CATEGORIES[ck].icon} ${SM.CATEGORIES[ck].name}</h3><div class="binder-grid">${sps.map((sp) => {
        const pr = SM.setProgress(sp.id); const got = SM.save.setRewards[sp.id] || 0;
        const ready = SM.SET_TIERS.some((t, i) => i >= got && pr.pct >= t.p);
        return `<button class="binder ${pr.pct >= 1 ? 'done' : ''}" data-sport="${sp.id}" style="--c1:${sp.c1};--c2:${sp.c2}">
          ${ready ? '<span class="b-dot">!</span>' : ''}
          <span class="bi-ico">${sp.icon}</span><span class="bi-name">${U.esc(sp.name)}</span>
          <span class="bi-prog"><i style="width:${pr.pct * 100}%"></i></span><span class="bi-num">${pr.own}/${pr.total}</span></button>`;
      }).join('')}</div>`;
    }).join('');
  };
  function sportPage(sid) {
    const sp = SM.sportById[sid]; const pr = SM.setProgress(sid); const got = SM.save.setRewards[sid] || 0;
    const cards = SM.cardsBySport[sid].slice().sort((a, b) => b.ovr - a.ovr || a.name.localeCompare(b.name));
    const specials = SM.SPECIALS.filter((c) => c.sport === sid);
    const tiers = SM.SET_TIERS.map((t, i) => {
      const done = i < got, ready = !done && pr.pct >= t.p;
      return `<div class="tier ${done ? 'done' : ''} ${ready ? 'ready' : ''}"><b>${t.p * 100}%</b><span>${SM.rewardText(t.r)}</span>${ready ? `<button class="btn gold sm" data-claimset="${sid}">Récupérer</button>` : done ? '✓' : ''}</div>`;
    }).join('');
    return `<div class="sport-head" style="--c1:${sp.c1};--c2:${sp.c2}">
        <button class="back" data-view="sports">‹ Sports</button>
        <div class="sh-main"><span class="sh-ico">${sp.icon}</span><div><h2>${U.esc(sp.name)}</h2><small>${pr.own} / ${pr.total} athlètes • ${SM.CATEGORIES[sp.cat].name}</small></div>${ring(pr.pct, 60, sp.c1)}</div>
        <div class="tiers">${tiers}</div>
        <button class="btn blue sm" data-open-sport="${sid}">Acheter un booster ${U.esc(sp.name)} (300 🪙)</button>
      </div>
      ${specials.length ? `<h3 class="cat-title">◈ Cartes spéciales</h3>${grid(specials)}` : ''}
      <h3 class="cat-title">Athlètes</h3>${grid(cards)}`;
  }
  function grid(cards, fin) {
    return `<div class="card-grid tilt-zone">${cards.map((c) => { const o = SM.owned(c.id); return `<div class="cg-item">${SM.cardHTML(c, { locked: !o, count: true, markNew: true, fin: fin && o ? fin : undefined })}</div>`; }).join('')}</div>`;
  }
  function gridPage(cards) { return grid(cards); }
  function allPage(sub) {
    const q = (sub.q || '').toLowerCase().trim(); const rar = sub.rar || 'ALL'; const st = sub.st || 'ALL'; const sort = sub.sort || 'rar'; const fin = sub.fin || 'ALL';
    const nq = q.normalize('NFD').replace(/[̀-ͯ]/g, '');
    let list = SM.CARDS.filter((c) => {
      if (nq) { const hay = (c.name + ' ' + (c.title || '') + ' ' + SM.sportById[c.sport].name + ' ' + U.country(c.cc)).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); if (!hay.includes(nq)) return false; }
      if (rar !== 'ALL' && c.rarity !== rar) return false;
      const o = SM.owned(c.id);
      if (st === 'OWN' && !o) return false; if (st === 'MISS' && o) return false; if (st === 'DUP' && !(o && o.n > 1)) return false;
      if (st === 'FIN' && !(o && o.best !== 'STANDARD')) return false; if (st === 'NEW' && !(o && o.new)) return false;
      if (fin !== 'ALL' && !(o && o.fin && o.fin[fin] > 0)) return false;
      return true;
    });
    list.sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'ovr' ? b.ovr - a.ovr : (SM.RARITIES[b.rarity].rank - SM.RARITIES[a.rarity].rank || b.ovr - a.ovr));
    const page = sub.page || 1; const shown = list.slice(0, page * PAGE);
    return `<div class="filters">
        <input type="search" id="fQ" placeholder="🔍 Nom, sport, pays…" value="${U.esc(sub.q || '')}" />
        <select id="fRar"><option value="ALL">Toutes raretés</option>${SM.RAR_ORDER.slice().reverse().map((r) => `<option value="${r}" ${rar === r ? 'selected' : ''}>${SM.RAR_ICON[r]} ${SM.RARITIES[r].label}</option>`).join('')}</select>
        <select id="fSt">${[['ALL', 'Tout'], ['OWN', 'Possédées'], ['MISS', 'Manquantes'], ['NEW', 'Nouvelles'], ['DUP', 'Doublons'], ['FIN', 'Finitions spéciales']].map(([k, l]) => `<option value="${k}" ${st === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <select id="fFin"><option value="ALL">Toutes finitions</option>${SM.FIN_ORDER.filter((f) => f !== 'STANDARD').slice().reverse().map((f) => { const n = Object.values(SM.save.coll).filter((o) => o.n > 0 && o.fin && o.fin[f] > 0).length; return `<option value="${f}" ${fin === f ? 'selected' : ''}>✨ ${SM.FINISHES[f].label} (${n})</option>`; }).join('')}</select>
        <select id="fSort">${[['rar', 'Tri : rareté'], ['ovr', 'Tri : note'], ['name', 'Tri : nom']].map(([k, l]) => `<option value="${k}" ${sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      </div>
      <p class="muted">${U.fmt(list.length)} carte${list.length > 1 ? 's' : ''}</p>
      ${grid(shown, fin !== 'ALL' ? fin : null)}
      ${list.length > shown.length ? `<button class="btn ghost wide" id="more">Afficher plus (${U.fmt(list.length - shown.length)} restantes)</button>` : ''}`;
  }
  ui.afterRender.coll = () => {
    const main = U.$('#main'); const sub = ui.sub.coll || (ui.sub.coll = { view: 'sports' });
    U.$$('[data-view]', main).forEach((b) => b.onclick = () => { ui.sub.coll = { view: b.dataset.view }; ui.render(); });
    U.$$('[data-sport]', main).forEach((b) => b.onclick = () => { ui.sub.coll = { view: 'sport', sport: b.dataset.sport }; ui.render(); window.scrollTo(0, 0); });
    U.$$('.cg-item .card, .vit-slot .card', main).forEach((c) => c.addEventListener('click', () => ui.inspect(c.dataset.id)));
    U.$$('[data-claimset]', main).forEach((b) => b.onclick = () => {
      const sid = b.dataset.claimset; const got = SM.save.setRewards[sid] || 0; const t = SM.SET_TIERS[got];
      if (!t || SM.setProgress(sid).pct < t.p) return;
      SM.grant(t.r); SM.save.setRewards[sid] = got + 1; SM.addXP(60); SM.persist(); SM.sfx.fanfare(); SM.fx.confetti(['#fde68a', '#fff', SM.sportById[sid].c1]);
      ui.toast(`🏆 Palier ${t.p * 100}% ${SM.sportById[sid].name} : ${SM.rewardText(t.r)}`, 'gold'); ui.render();
    });
    const os = U.$('[data-open-sport]', main); if (os) os.onclick = () => SM.buyOrOpen('sport:' + os.dataset.openSport);
    if (sub.view === 'all') {
      const upd = (k, v) => { sub[k] = v; sub.page = 1; ui.render(); };
      const q = U.$('#fQ'); let tm;
      q.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { sub.q = q.value; sub.page = 1; const pos = q.selectionStart; ui.render(); const nq = U.$('#fQ'); nq.focus(); try { nq.setSelectionRange(pos, pos); } catch (e) {} }, 250); };
      U.$('#fRar').onchange = (e) => upd('rar', e.target.value); U.$('#fSt').onchange = (e) => upd('st', e.target.value); U.$('#fSort').onchange = (e) => upd('sort', e.target.value); U.$('#fFin').onchange = (e) => upd('fin', e.target.value);
      const m = U.$('#more'); if (m) m.onclick = () => { sub.page = (sub.page || 1) + 1; const y = scrollY; ui.render(); scrollTo(0, y); };
    }
  };

  /* Recadrage : glisser la photo sur la carte, curseur pour zoomer */
  ui.cropMode = (sheet, card) => {
    const photos = U.$$('.c-photo.ok', card); if (!photos.length) { ui.toast('Pas encore de photo à recadrer'); return; }
    let idx = 0; const zone = U.$('.insp-card', sheet); zone.classList.remove('tilt-zone'); card.classList.remove('tilt', 'tilting'); card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); card.classList.add('cropping');
    const keyOf = () => photos[idx].dataset.pk; let f = Object.assign({ x: 50, y: 25, z: 1 }, SM.getFrame(keyOf()) || {});
    const panel = document.createElement('div'); panel.className = 'crop-panel';
    panel.innerHTML = `<p class="muted">Fais glisser la photo sur la carte pour la placer.</p><label class="crop-zoom">🔍 Zoom <input type="range" min="1" max="3" step="0.05" value="${f.z}" id="cz"/></label>${photos.length > 1 ? '<div class="row"><button class="btn ghost" data-ph="0">Photo gauche</button><button class="btn ghost" data-ph="1">Photo droite</button></div>' : ''}<div class="row"><button class="btn ghost" id="crR">↺ Auto</button><button class="btn green" id="crOk">✓ Valider</button></div>`;
    U.$('.insp-info', sheet).prepend(panel);
    const apply = () => SM.setFrame(keyOf(), { x: Math.round(f.x), y: Math.round(f.y), z: +f.z });
    let drag = null;
    card.onpointerdown = (e) => { e.preventDefault(); card.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, fx: f.x, fy: f.y }; };
    card.onpointermove = (e) => { if (!drag) return; const r = card.getBoundingClientRect(); const k = 100 / (f.z * 0.9);
      f.x = U.clamp(drag.fx - (e.clientX - drag.x) / r.width * k, 0, 100); f.y = U.clamp(drag.fy - (e.clientY - drag.y) / r.height * k, 0, 100); apply(); };
    card.onpointerup = card.onpointercancel = () => { drag = null; };
    U.$('#cz', panel).oninput = (e) => { f.z = +e.target.value; apply(); };
    U.$$('[data-ph]', panel).forEach((b) => b.onclick = () => { idx = +b.dataset.ph; f = Object.assign({ x: 50, y: 25, z: 1 }, SM.getFrame(keyOf()) || {}); U.$('#cz', panel).value = f.z; });
    U.$('#crR', panel).onclick = () => { SM.setFrame(keyOf(), null); f = { x: 50, y: 25, z: 1 }; U.$('#cz', panel).value = 1; };
    U.$('#crOk', panel).onclick = () => { card.onpointerdown = card.onpointermove = card.onpointerup = null; card.classList.remove('cropping'); card.classList.add('tilt'); zone.classList.add('tilt-zone'); panel.remove(); SM.sfx.click(); ui.toast('✂️ Cadrage enregistré'); };
  };

  ui.photosBlocked = () => ui.toast('📷 Les photos ne peuvent pas se charger ici (aperçu Claude). Elles s\'affichent automatiquement dans la version téléchargée ou hébergée.');

  /* ======================= INSPECTEUR DE CARTE ======================= */
  const UPG = { HOLO: 0.5, GLACE: 0.8, REFRACTEUR: 1.2, OR: 2, GALAXIE: 3, PRISME: 4 };
  ui.inspect = (id) => {
    const c = SM.cardById[id]; if (!c) return; const o = SM.owned(id); const R = SM.RARITIES[c.rarity]; const sp = SM.sportById[c.sport];
    if (o && o.new) { o.new = false; SM.persist(); }
    const finList = o ? SM.FIN_ORDER.filter((f) => o.fin[f] > 0).map((f) => `<span class="fin-chip f-${f}">${SM.FINISHES[f].label} ×${o.fin[f]}</span>`).join('') : '';
    const nextFin = o ? SM.FIN_ORDER[SM.FINISHES[o.best].rank + 1] : null;
    const upCost = nextFin && UPG[nextFin] ? Math.round(R.craft * UPG[nextFin]) : 0;
    const inVit = SM.save.vitrine.includes(id);
    const sheet = ui.modal(`
      <div id="inspector">
        <div class="insp-card tilt-zone">${SM.cardHTML(c, { locked: !o, cls: 'big' })}</div>
        <div class="insp-info">
          <div class="insp-rar" style="color:${R.color}">${SM.RAR_ICON[c.rarity]} ${R.label}</div>
          <h2>${U.esc(c.type === 'moment' ? c.title : c.name)}</h2>
          <p class="muted">${c.type === 'moment' ? U.esc(c.name) + ' • ' : ''}${U.flag(c.cc)} ${U.esc(U.country(c.cc))} • ${sp.icon} ${U.esc(sp.name)}</p>
          ${c.text ? `<p class="insp-quote">« ${U.esc(c.text)} »</p>` : ''}
          ${o ? `<div class="insp-own">Possédée ×${o.n} ${finList}</div><div class="muted">Valeur au score : ⭐ ${U.fmt(SM.cardValue(c, o.best))}</div>` : `<div class="insp-own miss">Pas encore dans ta collection</div>`}
          <div class="insp-actions">
            ${o ? `<button class="btn ${inVit ? 'ghost' : 'green'}" id="iVit">${inVit ? '📌 Retirer de la vitrine' : '📌 Épingler en vitrine'}</button>` : ''}
            ${o && nextFin && upCost ? `<button class="btn purple" id="iUp">✨ Finition ${SM.FINISHES[nextFin].label} (${U.fmt(upCost)} 💎)</button>` : ''}
            ${o && o.n > 1 ? `<button class="btn ghost" id="iRec">♻️ Recycler 1 doublon (+${R.recycle} 💎)</button>` : ''}
            ${o && SM.save.settings.photos ? `<div class="row photo-row"><button class="btn ghost" id="iPhoto">🖼️ Autre photo</button><button class="btn ghost" id="iCrop">✂️ Recadrer</button><button class="btn ghost" id="iUpload">📁 Ma photo</button></div><input type="file" id="iFile" accept="image/*" hidden />` : ''}
            ${!o && c.type === 'limited' ? `<div class="insp-own miss">⏳ ${c.season === SM.seasonId() ? 'Disponible uniquement dans le booster Édition limitée et le passe de saison' : 'Saison terminée : cette carte ne peut plus être obtenue'}</div>` : ''}
            ${!o && c.type !== 'limited' ? `<button class="btn purple" id="iCraft">🔨 Fabriquer (${U.fmt(R.craft)} 💎)</button>` : ''}
          </div>
          <div id="photoPick" class="photo-pick hidden"></div>
          <p class="muted small">Photos : Wikipédia / Wikimedia Commons (licences libres).</p>
        </div>
      </div>`, { cls: 'insp-sheet' });
    SM.hydrate && SM.hydrate(sheet);
    const big = U.$('.insp-card .card', sheet); big.classList.add('tilt');
    const re = () => { ui.inspect(id); if (ui.current() !== 'shop') ui.render(); };
    const b1 = U.$('#iVit', sheet); if (b1) b1.onclick = () => { const v = SM.save.vitrine; if (inVit) SM.save.vitrine = v.filter((x) => x !== id); else { if (v.length >= 5) v.pop(); v.unshift(id); } SM.persist(); SM.sfx.click(); re(); };
    const b2 = U.$('#iUp', sheet); if (b2) b2.onclick = () => {
      if (SM.save.shards < upCost) { SM.sfx.bad(); ui.toast(`Il te faut ${U.fmt(upCost)} 💎`); return; }
      SM.save.shards -= upCost; o.fin[nextFin] = (o.fin[nextFin] || 0) + 1; o.n++; o.best = nextFin; SM.addXP(20); SM.persist(); SM.sfx.flip('EPIQUE');
      const r = big.getBoundingClientRect(); SM.fx.sparkles(r.left + r.width / 2, r.top + r.height / 2, ['#fff', '#f0abfc', '#a5f3fc'], 40); ui.toast(`✨ Nouvelle finition ${SM.FINISHES[nextFin].label} !`); re();
    };
    const b3 = U.$('#iRec', sheet); if (b3) b3.onclick = () => { if (SM.removeCopy(id)) { SM.save.shards += R.recycle; SM.save.stats.recycled++; SM.track('recycle', 1); SM.persist(); SM.sfx.coin(); re(); } };
    const bp = U.$('#iPhoto', sheet); if (bp) bp.onclick = async () => {
      const box = U.$('#photoPick', sheet); box.classList.remove('hidden'); box.innerHTML = '<p class="muted">Recherche de photos…</p>';
      const list = SM.photoCandidates ? await SM.photoCandidates(c) : [];
      if (!list.length) { box.innerHTML = `<p class="muted">${SM.photosBlocked ? 'Photos indisponibles ici (aperçu sans internet). Ouvre la version téléchargée ou hébergée.' : 'Aucune autre photo trouvée.'}</p>`; return; }
      box.innerHTML = `<div class="pp-grid">${list.map((u, i) => `<button class="pp" data-i="${i}"><img src="${U.esc(u)}" loading="lazy" alt=""/></button>`).join('')}<button class="pp reset" data-i="-1">↺ Auto</button></div>`;
      U.$$('.pp', box).forEach((b) => b.onclick = () => { const i = +b.dataset.i; SM.setCustomPhoto(c, i < 0 ? null : list[i]); SM.sfx.click(); re(); });
    };
    const bc = U.$('#iCrop', sheet); if (bc) bc.onclick = () => ui.cropMode(sheet, big);
    const bu = U.$('#iUpload', sheet), fi = U.$('#iFile', sheet); if (bu) { bu.onclick = () => fi.click(); fi.onchange = () => { const file = fi.files && fi.files[0]; if (!file) return;
      const rd = new FileReader(); rd.onload = () => { const img = new Image(); img.onload = () => { const m = 640 / Math.max(img.width, img.height), sc = Math.min(1, m); const cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        try { SM.setCustomPhoto(c, cv.toDataURL('image/jpeg', 0.85)); ui.toast('📁 Photo ajoutée à la carte'); re(); } catch (e) { ui.toast('Mémoire du navigateur pleine : impossible d\'ajouter la photo'); } }; img.src = rd.result; }; rd.readAsDataURL(file); }; }
    const b4 = U.$('#iCraft', sheet); if (b4) b4.onclick = () => {
      if (SM.save.shards < R.craft) { SM.sfx.bad(); ui.toast(`Il te faut ${U.fmt(R.craft)} 💎`); return; }
      SM.save.shards -= R.craft; SM.addCard(c, 'STANDARD'); SM.save.coll[c.id].new = false; SM.save.stats.crafts++; SM.addXP(15); SM.track('new', 1); SM.persist();
      SM.sfx.flip(c.rarity); const r = big.getBoundingClientRect(); SM.fx.burst(r.left + r.width / 2, r.top + r.height / 2, [R.color, R.glow, '#fff'], 60); ui.toast(`🔨 ${U.esc(c.name)} ajouté(e) à ta collection !`); re();
    };
    ui.refreshHUD();
  };
})();
