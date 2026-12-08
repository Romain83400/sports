/* SportsMasters v8 : dos des cartes, album, saisons & passe, ligue, en ligne */
(() => {
  const U = SM.U, ui = SM.ui, M = SM.modes;
  const s = () => SM.save;
  const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const ensure = () => {
    const S = s();
    S.album = S.album || {};
    S.season = Object.assign({ id: -1, xp: 0, premium: false, claimed: {}, claimedP: {} }, S.season || {});
    S.league = Object.assign({ week: '', div: 0, team: [], results: {}, pending: null, history: [] }, S.league || {});
  };
  ensure();

  /* =====================================================================
     1. DOS DES CARTES : fiche Wikipédia, stats détaillées, anecdote
     ===================================================================== */
  const BIO_KEY = 'sm8_bios'; let bios = {};
  try { bios = JSON.parse(localStorage.getItem(BIO_KEY) || '{}'); } catch (e) {}
  async function fetchBio(card) {
    const base = card.baseId ? SM.cardById[card.baseId] : card;
    const name = (base && base.name) || card.name; const key = U.slug(name);
    if (bios[key] !== undefined) return bios[key];
    let txt = '';
    for (const lang of ['fr', 'en']) {
      try {
        const r = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name.replace(/ /g, '_'))}`);
        if (!r.ok) continue; const d = await r.json();
        if (d.type === 'disambiguation' || !d.extract) continue;
        txt = d.extract.split(/(?<=\.)\s/).slice(0, 3).join(' '); break;
      } catch (e) { return ''; }
    }
    bios[key] = txt; try { localStorage.setItem(BIO_KEY, JSON.stringify(bios)); } catch (e) {}
    return txt;
  }
  const bar = (l, v, c) => `<div class="cb-stat"><span>${l}</span><i><b style="width:${v}%;background:${c}"></b></i><em>${v}</em></div>`;
  function backHTML(card) {
    const o = SM.owned(card.id); const R = SM.RARITIES[card.rarity]; const sp = SM.sportById[card.sport];
    const fin = o ? o.best : 'STANDARD'; const F = SM.FINISHES[fin]; const serial = o ? SM.serialOf(card, fin) : '';
    const no = SM.CARDS.indexOf(card) + 1;
    const facts = [];
    if (card.type === 'moment') facts.push(`📍 ${U.esc(card.place)}`);
    if (card.type === 'rivalite') facts.push(`⚔️ ${U.esc(card.a)} contre ${U.esc(card.b)}`);
    facts.push(`${U.flag(card.cc)} ${U.esc(U.country(card.cc))}${card.cc2 ? ' / ' + U.flag(card.cc2) + ' ' + U.esc(U.country(card.cc2)) : ''}`);
    facts.push(`${sp.icon} ${U.esc(sp.name)} • ${U.esc(SM.CATEGORIES[sp.cat].name)}`);
    return `<div class="card-back" style="--rc:${R.color};--rg:${R.glow};--c1:${sp.c1};--c2:${sp.c2}">
      <div class="cb-in">
        <div class="cb-top"><span class="cb-no">N° ${String(no).padStart(4, '0')}</span><span class="cb-rar" style="color:${R.color}">${SM.RAR_ICON[card.rarity]} ${R.label}</span></div>
        <div class="cb-name">${U.esc(card.type === 'moment' ? card.title : card.name)}</div>
        ${card.type === 'moment' ? `<div class="cb-sub">${U.esc(card.name)} • ${card.year}</div>` : ''}
        <div class="cb-facts">${facts.map((f) => `<span>${f}</span>`).join('')}</div>
        <div class="cb-stats">${bar('Note', card.ovr, R.color)}${bar('Technique', card.tec, '#38bdf8')}${bar('Physique', card.phy, '#f97316')}${bar('Mental', card.men, '#a78bfa')}</div>
        ${card.text ? `<div class="cb-quote">« ${U.esc(card.text)} »</div>` : ''}
        <div class="cb-bio" data-bio="${card.id}"><span class="muted">Chargement de la fiche…</span></div>
        <div class="cb-foot"><span>${F.label}${serial ? ' • ' + serial : ''}</span><span>${o ? '×' + o.n : 'Non possédée'}</span></div>
      </div></div>`;
  }
  async function fillBio(root, card) {
    const el = U.$('.cb-bio', root); if (!el) return;
    if (!SM.save.settings.photos || SM.photosBlocked) { el.innerHTML = '<span class="muted">Fiche Wikipédia disponible avec internet (version téléchargée).</span>'; return; }
    const t = await fetchBio(card);
    el.innerHTML = t ? `<b>📖 Fiche</b> ${U.esc(t)} <small class="muted">— Wikipédia</small>` : '<span class="muted">Pas de fiche trouvée.</span>';
  }
  SM.cardBackHTML = (c) => backHTML(c); SM.fillBio = (root, c) => fillBio(root, c);
  const origInspect = ui.inspect;
  ui.inspect = (id) => {
    origInspect(id);
    const sheet = U.$('#modal .sheet'); const c = SM.cardById[id]; if (!sheet || !c) return;
    const zone = U.$('.insp-card', sheet); const front = U.$('.card', zone);
    zone.insertAdjacentHTML('beforeend', `<div class="cb-wrap hidden" style="width:${front.getBoundingClientRect().width || 300}px">${backHTML(c)}</div><button class="btn ghost flip-btn" id="iFlip">↺ Retourner la carte</button>`);
    const wrap = U.$('.cb-wrap', zone);
    U.$('#iFlip', sheet).onclick = () => {
      const showBack = wrap.classList.contains('hidden');
      zone.classList.add('flipping'); SM.sfx.click();
      setTimeout(() => { wrap.classList.toggle('hidden', !showBack); front.classList.toggle('hidden', showBack); zone.classList.remove('flipping'); if (showBack) fillBio(wrap, c); }, 180);
    };
  };

  /* =====================================================================
     2. ALBUM façon Panini : pages de 12 emplacements, récompense par page
     ===================================================================== */
  const PER_PAGE = 12;
  const albumBooks = () => {
    const books = SM.SPORTS.map((sp) => ({ key: sp.id, name: sp.name, icon: sp.icon, c1: sp.c1, c2: sp.c2, cards: SM.CARDS.filter((c) => c.type === 'athlete' && c.sport === sp.id).sort((a, b) => b.ovr - a.ovr) }));
    [['pepite', 'Pépites', '❖'], ['moment', 'Moments de légende', '◈'], ['rivalite', 'Rivalités', '⚔'], ['icone', 'Icônes', '♛']].forEach(([t, n, i]) => books.push({ key: 'sp-' + t, name: n, icon: i, c1: '#a16207', c2: '#1c1917', cards: SM.CARDS.filter((c) => c.type === t) }));
    return books;
  };
  const pageReward = (cards) => {
    const sc = cards.reduce((a, c) => a + SM.RARITIES[c.rarity].rank, 0);
    return { coins: 200 + sc * 40, shards: 30 + sc * 6 };
  };
  SM.albumReady = () => { let n = 0; albumBooks().forEach((b) => { for (let p = 0; p * PER_PAGE < b.cards.length; p++) { const k = b.key + ':' + p; if (!s().album[k] && b.cards.slice(p * PER_PAGE, (p + 1) * PER_PAGE).every((c) => SM.owned(c.id))) n++; } }); return n; };
  function albumView() {
    const books = albumBooks(); const st = ui.sub.album = ui.sub.album || { b: 0, p: 0 };
    const book = books[st.b] || books[0]; const pages = Math.ceil(book.cards.length / PER_PAGE); st.p = Math.min(st.p, pages - 1);
    const cards = book.cards.slice(st.p * PER_PAGE, (st.p + 1) * PER_PAGE);
    const owned = cards.filter((c) => SM.owned(c.id)).length; const full = owned === cards.length; const k = book.key + ':' + st.p; const claimed = s().album[k];
    const totalOwned = book.cards.filter((c) => SM.owned(c.id)).length;
    const offset = SM.CARDS.indexOf(cards[0]);
    const slots = cards.map((c, i) => {
      const o = SM.owned(c.id); const n = book.cards.indexOf(c) + 1;
      return o ? `<div class="al-slot got">${SM.cardHTML(c, {})}</div>`
        : `<div class="al-slot empty"><span class="al-n">${n}</span><span class="al-name">${U.esc(c.type === 'moment' ? c.title : c.name)}</span><span class="al-rar" style="color:${SM.RARITIES[c.rarity].color}">${SM.RAR_ICON[c.rarity]}</span></div>`;
    }).join('');
    const ready = SM.albumReady();
    return `<div class="album" style="--c1:${book.c1};--c2:${book.c2}">
      <div class="al-bar">
        <select id="alBook">${books.map((b, i) => `<option value="${i}" ${i === st.b ? 'selected' : ''}>${b.icon} ${U.esc(b.name)} (${b.cards.filter((c) => SM.owned(c.id)).length}/${b.cards.length})</option>`).join('')}</select>
        ${ready ? `<span class="al-ready">🎁 ${ready} page(s) à réclamer</span>` : ''}
      </div>
      <div class="al-book">
        <div class="al-head"><span class="al-ico">${book.icon}</span><div><b>${U.esc(book.name)}</b><small>Page ${st.p + 1} / ${pages} • ${totalOwned}/${book.cards.length} cartes collées</small></div></div>
        <div class="al-page" data-dir="${ui.sub.albumDir || ''}">${slots}</div>
        <div class="al-foot">
          <button class="btn ghost" id="alPrev" ${st.p === 0 ? 'disabled' : ''}>‹</button>
          <div class="al-prog"><div class="bar"><i style="width:${owned / cards.length * 100}%"></i></div><small>${owned}/${cards.length} sur cette page</small></div>
          <button class="btn ghost" id="alNext" ${st.p >= pages - 1 ? 'disabled' : ''}>›</button>
        </div>
        ${claimed ? '<div class="al-done">✅ Page complétée</div>' : `<button class="btn ${full ? 'gold' : 'ghost'} wide" id="alClaim" ${full ? '' : 'disabled'}>🎁 Page complète : ${SM.rewardText(pageReward(cards))}</button>`}
      </div></div>`;
  }
  function albumBind() {
    const main = U.$('#main'); const st = ui.sub.album; const books = albumBooks();
    U.$('#alBook', main).onchange = (e) => { st.b = +e.target.value; st.p = 0; ui.sub.albumDir = ''; ui.render(); };
    const pv = U.$('#alPrev', main), nx = U.$('#alNext', main);
    if (pv) pv.onclick = () => { st.p--; ui.sub.albumDir = 'l'; SM.sfx.click(); ui.render(); };
    if (nx) nx.onclick = () => { st.p++; ui.sub.albumDir = 'r'; SM.sfx.click(); ui.render(); };
    const cl = U.$('#alClaim', main); if (cl) cl.onclick = () => {
      const book = books[st.b]; const cards = book.cards.slice(st.p * PER_PAGE, (st.p + 1) * PER_PAGE); const r = pageReward(cards);
      s().album[book.key + ':' + st.p] = true; SM.grant(r); SM.addXP(40); SM.persist(); SM.sfx.fanfare(); SM.fx.confetti(['#fde68a', '#fff', book.c1]); ui.toast(`📒 Page complétée : ${SM.rewardText(r)} !`, 'gold'); ui.render();
    };
    U.$$('.al-slot.got .card', main).forEach((c) => c.addEventListener('click', () => ui.inspect(c.dataset.id)));
  }
  const origColl = ui.renderCollection;
  ui.renderCollection = () => {
    ui.sub.coll = ui.sub.coll || { view: 'sports' };
    const html = origColl();
    const segBtn = `<button class="seg-btn ${ui.sub.coll.view === 'album' ? 'on' : ''}" data-view="album">📒 Album${SM.albumReady() ? ' <span class="b-dot">!</span>' : ''}</button>`;
    const withSeg = html.replace('<div class="seg">', '<div class="seg">' + segBtn);
    if (ui.sub.coll.view !== 'album') return withSeg;
    const i = withSeg.indexOf('</div>', withSeg.indexOf('<div class="seg">'));
    return withSeg.slice(0, i + 6) + albumView();
  };
  const origCollAfter = ui.afterRender.coll;
  ui.afterRender.coll = () => {
    if (ui.sub.coll && ui.sub.coll.view === 'album') { U.$$('[data-view]', U.$('#main')).forEach((b) => b.onclick = () => { ui.sub.coll = { view: b.dataset.view }; ui.render(); }); albumBind(); return; }
    origCollAfter && origCollAfter();
  };

  /* =====================================================================
     3. SAISONS & PASSE DE COMBAT
     ===================================================================== */
  const SEASON_LEN = SM.SEASON_LEN, EPOCH = SM.SEASON_EPOCH;
  const TIERS = 30, TIER_XP = 350, PREMIUM_COST = 2500;
  SM.season = () => {
    const id = SM.seasonId(); const t = SM.SEASON_THEMES[id % SM.SEASON_THEMES.length];
    return { id, n: id + 1, name: t[0], cat: t[1], color: t[2], end: EPOCH + (id + 1) * SEASON_LEN };
  };
  const seasonState = () => { const S = s().season; const cur = SM.season(); if (S.id !== cur.id) { Object.assign(S, { id: cur.id, xp: 0, premium: false, claimed: {}, claimedP: {} }); SM.persist(); } return S; };
  const tierOf = () => Math.min(TIERS, Math.floor(seasonState().xp / TIER_XP));
  const freeReward = (i) => i === 20 ? { card: 'LIMITEE', fin: 'STANDARD' } : i % 10 === 0 ? { packs: { legendes: 1 } } : i % 5 === 0 ? { packs: { premium: 1 } } : i % 2 ? { coins: 150 + i * 15 } : { shards: 40 + i * 6 };
  const premReward = (i) => i === TIERS ? { card: 'ICONE', fin: 'GALAXIE' } : i === 25 ? { card: 'LIMITEE', fin: 'OR' } : i % 10 === 0 ? { packs: { prestige: 1 } } : i % 5 === 0 ? { card: i % 2 ? 'LIMITEE' : 'MOMENT', fin: 'HOLO' } : i % 3 === 0 ? { packs: { legendes: 1 } } : { packs: { premium: 1 }, shards: 60 + i * 5 };
  const rText = (r) => r.card ? `Carte ${SM.RARITIES[r.card].label} ${SM.FINISHES[r.fin].label}` : SM.rewardText(r);
  const giveR = (r) => { if (r.card) { const c = r.card === 'LIMITEE' ? SM.pickLimited() : SM.pickCard(r.card, SM.CARDS); SM.addCard(c, r.fin); ui.toast(`✨ ${U.esc(c.type === 'moment' ? c.title : c.name)} rejoint ta collection !`, 'gold'); } else SM.grant(r); };
  SM.passReady = () => { const S = seasonState(); const t = tierOf(); let n = 0; for (let i = 1; i <= t; i++) { if (!S.claimed[i]) n++; if (S.premium && !S.claimedP[i]) n++; } return n; };
  const origXP = SM.addXP;
  SM.addXP = (n) => { const S = seasonState(); const before = tierOf(); S.xp += n; const after = tierOf(); origXP(n); if (after > before) setTimeout(() => ui.toast(`🏆 Passe de saison : palier ${after} atteint !`, 'gold'), 700); };
  function passView() {
    const S = seasonState(), se = SM.season(), t = tierOf(); const into = S.xp - t * TIER_XP;
    const tiers = []; for (let i = 1; i <= TIERS; i++) {
      const fr = freeReward(i), pr = premReward(i); const reached = i <= t;
      tiers.push(`<div class="ps-tier ${reached ? 'reached' : ''} ${i === t + 1 ? 'next' : ''}">
        <div class="ps-num">${i}</div>
        <button class="ps-r free ${S.claimed[i] ? 'got' : reached ? 'ready' : ''}" data-cl="f${i}" ${reached && !S.claimed[i] ? '' : 'disabled'}>${S.claimed[i] ? '✅' : '🎁'}<small>${rText(fr)}</small></button>
        <button class="ps-r prem ${S.claimedP[i] ? 'got' : reached && S.premium ? 'ready' : ''} ${S.premium ? '' : 'lock'}" data-cl="p${i}" ${reached && S.premium && !S.claimedP[i] ? '' : 'disabled'}>${S.claimedP[i] ? '✅' : S.premium ? '💠' : '🔒'}<small>${rText(pr)}</small></button>
      </div>`);
    }
    return `<button class="back" data-qv="main">‹ Défis</button>
      <div class="pass-hero" style="--sc:${se.color}">
        <div><small>SAISON ${se.n}</small><h2>${U.esc(se.name)}</h2><p class="muted">Fin dans ${U.timeLeft(se.end - Date.now())} • Booster de saison : ${U.esc(SM.CATEGORIES[se.cat].name)}</p></div>
        <div class="ps-lvl"><b>${t}</b><small>/ ${TIERS}</small></div>
      </div>
      <div class="ps-xp"><div class="bar"><i style="width:${t >= TIERS ? 100 : into / TIER_XP * 100}%"></i></div><small>${t >= TIERS ? 'Passe terminé !' : `${into} / ${TIER_XP} XP vers le palier ${t + 1}`} • Toute l'XP gagnée (boosters, défis, matchs) compte.</small></div>
      ${S.premium ? '<p class="ps-prem-on">💠 Passe Premium actif</p>' : `<div class="ps-buy"><div><b>💠 Passe Premium</b><small>Débloque la piste premium : boosters Légendes et Prestige, Moments garantis et une Icône Galaxie au palier 30.</small></div><button class="btn purple" id="psBuy">${U.fmt(PREMIUM_COST)} 💎</button></div>`}
      <div class="ps-cols"><span></span><span>Gratuit</span><span>Premium</span></div>
      <div class="ps-track">${tiers.join('')}</div>
      ${limitedBlock()}`;
  }
  function passBind() {
    const main = U.$('#main'); const S = seasonState();
    U.$$('[data-qv]', main).forEach((b) => b.onclick = () => { ui.sub.quests = b.dataset.qv; ui.render(); });
    U.$$('[data-cl]', main).forEach((b) => b.onclick = () => {
      const p = b.dataset.cl[0] === 'p', i = +b.dataset.cl.slice(1); const r = p ? premReward(i) : freeReward(i);
      (p ? S.claimedP : S.claimed)[i] = true; giveR(r); SM.persist(); SM.sfx.coin();
      const rc = b.getBoundingClientRect(); SM.fx.sparkles(rc.left + rc.width / 2, rc.top + rc.height / 2, ['#fde68a', '#fff', '#a78bfa'], 30);
      if (!r.card) ui.toast(`🎁 ${rText(r)}`, 'gold'); ui.render();
    });
    const buy = U.$('#psBuy', main); if (buy) buy.onclick = () => {
      if (s().shards < PREMIUM_COST) { SM.sfx.bad(); ui.toast(`Il te faut ${U.fmt(PREMIUM_COST)} 💎`); return; }
      s().shards -= PREMIUM_COST; S.premium = true; SM.persist(); SM.sfx.fanfare(); SM.fx.confetti(['#a78bfa', '#fde68a', '#fff']); ui.toast('💠 Passe Premium débloqué !', 'gold'); ui.render();
    };
    U.$$('[data-ltdopen]', main).forEach((b) => b.onclick = () => SM.buyOrOpen('ltd'));
    U.$$('.ltd-grid .card', main).forEach((c) => c.addEventListener('click', () => ui.inspect(c.dataset.id)));
  }
  function limitedBlock() {
    const L = SM.limitedNow(); const got = L.filter((c) => SM.owned(c.id)).length; const se = SM.season();
    return `<div class="ltd-box" style="--sc:${se.color}"><div class="ltd-head"><div><small>⏳ ÉDITION LIMITÉE • SAISON ${se.n}</small><h3>${U.esc(se.name)}</h3><p class="muted">${got} / ${L.length} collectées • disparaissent dans ${U.timeLeft(se.end - Date.now())}</p></div><button class="btn gold" data-ltdopen="1">Booster 500 🪙</button></div>
      <div class="ltd-grid">${L.map((c) => `<div>${SM.cardHTML(c, { locked: !SM.owned(c.id) })}</div>`).join('')}</div></div>`;
  }
  /* Vitrine de l'édition limitée dans la boutique */
  const origShop = ui.renderShop;
  ui.renderShop = () => {
    const se = SM.season(), L = SM.limitedNow(), got = L.filter((c) => SM.owned(c.id)).length;
    const hero = `<div class="ltd-hero" style="--sc:${se.color}"><div class="ltd-pack" data-open="ltd">${SM.packHTML('ltd')}</div><div class="ltd-info"><small>⏳ ÉDITION LIMITÉE • SAISON ${se.n}</small><h2>${U.esc(se.name)}</h2><p>12 cartes exclusives, disponibles seulement jusqu'à la fin de la saison. Ensuite, elles ne pourront plus jamais être obtenues.</p><div class="ltd-timer">⏱ ${U.timeLeft(se.end - Date.now())} restants • ${got}/${L.length} collectées</div><button class="btn gold" data-open="ltd" ${SM.save.coins < 500 ? 'data-poor="1"' : ''}>Ouvrir • 500 🪙</button></div></div>`;
    return hero + origShop();
  };
  const origQuests = M.renderQuests;
  M.renderQuests = () => {
    if (ui.sub.quests === 'pass') return passView();
    const se = SM.season(), t = tierOf(), ready = SM.passReady();
    const banner = `<button class="pass-banner" data-qv="pass" style="--sc:${se.color}">${ready ? `<span class="b-dot">${ready}</span>` : ''}<span class="pb-ico">🏆</span><span><b>Saison ${se.n} : ${U.esc(se.name)}</b><small>Passe de saison • palier ${t} / ${TIERS} • fin dans ${U.timeLeft(se.end - Date.now())}</small></span><span class="pb-go">›</span></button>`;
    return banner + origQuests();
  };
  const origQAfter = ui.afterRender.quests;
  ui.afterRender.quests = () => {
    U.$$('[data-qv]', U.$('#main')).forEach((b) => b.onclick = () => { ui.sub.quests = b.dataset.qv; ui.render(); });
    if (ui.sub.quests === 'pass') { passBind(); return; }
    origQAfter && origQAfter();
  };

  /* =====================================================================
     4. LIGUE : équipe de 5 avec postes, championnat hebdomadaire
     ===================================================================== */
  const ROLES = [
    { k: 'CAP', l: 'Capitaine', i: '©', st: 'ovr', d: 'Note générale' },
    { k: 'ATT', l: 'Attaquant', i: '⚡', st: 'tec', d: 'Technique' },
    { k: 'DEF', l: 'Défenseur', i: '🛡', st: 'phy', d: 'Physique' },
    { k: 'STR', l: 'Stratège', i: '🧠', st: 'men', d: 'Mental' },
    { k: 'JOK', l: 'Joker', i: '🃏', st: 'best', d: 'Sa meilleure stat' }
  ];
  const LDIVS = [['Bronze', 74, '#b45309'], ['Argent', 79, '#94a3b8'], ['Or', 84, '#eab308'], ['Platine', 88, '#22d3ee'], ['Diamant', 91, '#a78bfa'], ['Élite', 94, '#ef4444']];
  const TEAM_A = ['Les Foudres', 'Le Collectif', 'Les Titans', 'La Meute', 'Les Comètes', 'Le Dream Team', 'Les Invincibles', 'Les Corsaires', 'Les Phénix', 'Le Gang', 'Les Gladiateurs', 'Les Aigles'];
  const TEAM_B = ['de Lyon', 'de Marseille', 'du Nord', 'de Bordeaux', 'd\'Ajaccio', 'de Lille', 'de Nantes', 'de Toulouse', 'de Brest', 'de Nice', 'de Grenoble', 'de Rennes'];
  const weekKey = () => { const d = new Date(); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y = t.getUTCFullYear(); const w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7); return `${y}-S${w}`; };
  const weekEnd = () => { const d = new Date(); const day = d.getDay() || 7; const e = new Date(d); e.setDate(d.getDate() + (8 - day)); e.setHours(0, 0, 0, 0); return e.getTime(); };
  const statOf = (c, st, fin) => { const b = SM.FINISHES[fin || 'STANDARD'].bonus; const v = st === 'best' ? Math.max(c.tec, c.phy, c.men) : c[st]; return Math.min(99, v + b); };
  function synergy(cards) {
    let n = 0; for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) { if (cards[i].sport === cards[j].sport) n += 2; if (cards[i].cc === cards[j].cc) n += 1; }
    n += cards.filter((c) => c.type !== 'athlete').length; return Math.min(12, n);
  }
  function botTeams(week, div) {
    const r = U.rng(U.hash(week + ':' + div)); const base = LDIVS[div][1]; const used = new Set();
    const pool = SM.CARDS.filter((c) => c.type === 'athlete');
    return Array.from({ length: 7 }, (_, i) => {
      let nm; do { nm = U.pick(TEAM_A, r) + ' ' + U.pick(TEAM_B, r); } while (used.has(nm)); used.add(nm);
      const lvl = base + Math.round((r() - 0.5) * 6) + (i < 2 ? 1 : 0);
      const near = pool.filter((c) => Math.abs(c.ovr - lvl) <= 2);
      const cards = []; while (cards.length < 5) { const c = U.pick(near.length > 8 ? near : pool, r); if (!cards.includes(c)) cards.push(c); }
      return { name: nm, lvl, cards, pts: 0 };
    });
  }
  const L = () => {
    const lg = s().league; const wk = weekKey();
    if (lg.week !== wk) {
      if (lg.week && Object.keys(lg.results).length) {
        const rank = standings(lg).findIndex((t) => t.me) + 1; const old = lg.div;
        if (rank <= 2 && lg.div < LDIVS.length - 1) lg.div++; else if (rank >= 7 && lg.div > 0) lg.div--;
        const rw = { coins: [1500, 1000, 700, 500, 350, 250, 150, 100][rank - 1] * (old + 1), packs: rank === 1 ? { legendes: 1 } : rank <= 3 ? { premium: 1 } : {} };
        lg.pending = { rank, div: old, newDiv: lg.div, r: rw };
      }
      Object.assign(lg, { week: wk, results: {} }); SM.persist();
    }
    return lg;
  };
  function standings(lg) {
    const bots = botTeams(lg.week, lg.div); const played = Object.keys(lg.results).length; const r = U.rng(U.hash(lg.week + 'sim' + lg.div));
    const rows = bots.map((b, i) => {
      let pts = 0, gd = 0, games = played; const res = lg.results[i];
      if (res) { pts += res.my < res.op ? 3 : res.my === res.op ? 1 : 0; gd += res.op - res.my; games--; }
      for (let k = 0; k < games; k++) { const x = r() + (b.lvl - LDIVS[lg.div][1]) * 0.06; if (x > 0.55) { pts += 3; gd += 2; } else if (x > 0.4) pts += 1; else gd -= 1; }
      return { name: b.name, pts, gd, played };
    });
    let mp = 0, mgd = 0; Object.values(lg.results).forEach((res) => { mp += res.my > res.op ? 3 : res.my === res.op ? 1 : 0; mgd += res.my - res.op; });
    rows.push({ name: (SM.online && SM.online.pseudo()) || 'Toi', pts: mp, gd: mgd, played, me: true });
    return rows.sort((a, b) => b.pts - a.pts || b.gd - a.gd);
  }
  const myTeam = () => s().league.team.map((id) => SM.cardById[id] || null);
  function autoTeam() {
    const owned = SM.CARDS.filter((c) => SM.owned(c.id)); const team = [];
    ROLES.forEach((ro) => { const best = owned.filter((c) => !team.includes(c.id)).sort((a, b) => statOf(b, ro.st, SM.owned(b.id).best) - statOf(a, ro.st, SM.owned(a.id).best))[0]; team.push(best ? best.id : null); });
    s().league.team = team; SM.persist();
  }
  function leagueView() {
    const lg = L(); const D = LDIVS[lg.div]; const team = myTeam(); const bots = botTeams(lg.week, lg.div);
    if (lg.pending) {
      const p = lg.pending;
      return `<button class="back" data-mode="hub">‹ Jouer</button><div class="lg-end"><h2>🏁 Fin de la semaine</h2><p>Tu termines <b>${p.rank}${p.rank === 1 ? 'er' : 'e'}</b> en division ${LDIVS[p.div][0]}.</p>
        <p class="${p.newDiv > p.div ? 'up' : p.newDiv < p.div ? 'down' : ''}">${p.newDiv > p.div ? `⬆️ Promotion en ${LDIVS[p.newDiv][0]} !` : p.newDiv < p.div ? `⬇️ Relégation en ${LDIVS[p.newDiv][0]}` : `Maintien en ${LDIVS[p.newDiv][0]}`}</p>
        <p>Récompense : <b>${SM.rewardText(p.r)}</b></p><button class="btn gold wide" id="lgClaim">Récupérer</button></div>`;
    }
    const cards = team.filter(Boolean); const syn = synergy(cards);
    const slots = ROLES.map((ro, i) => { const c = team[i]; const o = c && SM.owned(c.id);
      return `<button class="lg-slot" data-slot="${i}"><span class="lg-role">${ro.i} ${ro.l}<small>${ro.d}</small></span>${c && o ? `<div class="lg-card">${SM.cardHTML(c, {})}</div><b class="lg-val">${statOf(c, ro.st, o.best)}</b>` : '<div class="lg-empty">+</div>'}</button>`; }).join('');
    const table = standings(lg);
    const opps = bots.map((b, i) => { const res = lg.results[i];
      return `<div class="lg-opp ${res ? 'done' : ''}"><div><b>${U.esc(b.name)}</b><small>Niveau ${b.lvl}</small></div>${res ? `<span class="lg-res ${res.my > res.op ? 'w' : res.my < res.op ? 'l' : 'd'}">${res.my} – ${res.op}</span>` : `<button class="btn green" data-opp="${i}" ${cards.length === 5 ? '' : 'disabled'}>Jouer</button>`}</div>`; }).join('');
    return `<button class="back" data-mode="hub">‹ Jouer</button>
      <div class="lg-hero" style="--dc:${D[2]}"><div><small>LIGUE • SEMAINE ${lg.week.split('-S')[1]}</small><h2>Division ${D[0]}</h2><p class="muted">Fin dans ${U.timeLeft(weekEnd() - Date.now())} • 2 premiers promus, 2 derniers relégués</p></div><div class="lg-badge">🏆</div></div>
      <h3 class="sec-title">Ton équipe <small>Synergie +${syn}</small></h3>
      <div class="lg-team">${slots}</div>
      <div class="row"><button class="btn ghost" id="lgAuto">✨ Équipe auto</button></div>
      <p class="muted small">Chaque poste affronte le même poste adverse sur sa stat. Synergies : même sport (+2 par paire), même pays (+1), carte spéciale (+1). Les finitions ajoutent des points.</p>
      <h3 class="sec-title">Matchs de la semaine</h3><div class="lg-opps">${opps}</div>
      <h3 class="sec-title">Classement</h3>
      <table class="lg-table"><tr><th>#</th><th>Équipe</th><th>J</th><th>Diff</th><th>Pts</th></tr>${table.map((t, i) => `<tr class="${t.me ? 'me' : ''} ${i < 2 ? 'up' : i >= 6 ? 'down' : ''}"><td>${i + 1}</td><td>${U.esc(t.name)}</td><td>${t.played}</td><td>${t.gd > 0 ? '+' : ''}${t.gd}</td><td><b>${t.pts}</b></td></tr>`).join('')}</table>`;
  }
  function pickModal(slot) {
    const ro = ROLES[slot]; const team = s().league.team;
    const list = SM.CARDS.filter((c) => SM.owned(c.id) && !team.includes(c.id)).sort((a, b) => statOf(b, ro.st, SM.owned(b.id).best) - statOf(a, ro.st, SM.owned(a.id).best)).slice(0, 48);
    const sh = ui.modal(`<h2>${ro.i} Choisir le ${ro.l.toLowerCase()}</h2><p class="muted">Trié par ${ro.d.toLowerCase()}.</p><div class="card-grid">${list.map((c) => `<div class="cg-item" data-pick="${c.id}">${SM.cardHTML(c, {})}<b class="lg-val">${statOf(c, ro.st, SM.owned(c.id).best)}</b></div>`).join('')}</div>`);
    U.$$('[data-pick]', sh).forEach((el) => el.onclick = () => { team[slot] = el.dataset.pick; SM.persist(); ui.closeModal(); SM.sfx.click(); ui.render(); });
  }
  function playMatch(i) {
    const lg = L(); const bot = botTeams(lg.week, lg.div)[i]; const team = myTeam(); const mine = team.filter(Boolean); if (mine.length < 5) return;
    const synM = synergy(mine), synB = synergy(bot.cards);
    const duels = ROLES.map((ro, k) => { const a = team[k], b = bot.cards[k]; const va = statOf(a, ro.st, SM.owned(a.id).best) + Math.round(synM / 2) + rand(-5, 5); const vb = statOf(b, ro.st) + Math.round(synB / 2) + rand(-5, 5) + (bot.lvl - LDIVS[lg.div][1]); return { ro, a, b, va, vb }; });
    const my = duels.filter((d) => d.va > d.vb).length, op = duels.filter((d) => d.vb > d.va).length;
    lg.results[i] = { my, op }; const win = my > op;
    const coins = win ? 120 + lg.div * 40 : my === op ? 60 : 30; SM.save.coins += coins; SM.addXP(win ? 40 : 20); SM.track('arena', 1); if (win) SM.save.stats.arenaWins++; SM.persist();
    const sh = ui.modal(`<div class="lg-match"><h2>${U.esc((SM.online && SM.online.pseudo()) || 'Toi')} <span>vs</span> ${U.esc(bot.name)}</h2><div class="lg-score"><b id="scA">0</b> – <b id="scB">0</b></div>
      <div class="lg-duels">${duels.map((d, k) => `<div class="lg-duel" data-k="${k}"><div class="ld-side">${SM.cardHTML(d.a, {})}<b>${d.va}</b></div><div class="ld-mid">${d.ro.i}<small>${d.ro.l}</small></div><div class="ld-side">${SM.cardHTML(d.b, { fin: 'STANDARD' })}<b>${d.vb}</b></div></div>`).join('')}</div>
      <div class="lg-final hidden"><h3>${win ? '🏆 Victoire !' : my === op ? '🤝 Match nul' : '😤 Défaite'}</h3><p>+${coins} 🪙 • +${win ? 40 : 20} XP</p><button class="btn gold wide" id="lgOk">Continuer</button></div></div>`, { sticky: true, cls: 'match-sheet' });
    let a = 0, b = 0;
    duels.forEach((d, k) => setTimeout(() => {
      const el = U.$(`.lg-duel[data-k="${k}"]`, sh); if (!el) return; el.classList.add('show', d.va > d.vb ? 'win' : d.va < d.vb ? 'lose' : 'draw');
      if (d.va > d.vb) a++; else if (d.vb > d.va) b++; U.$('#scA', sh).textContent = a; U.$('#scB', sh).textContent = b; d.va > d.vb ? SM.sfx.coin() : SM.sfx.click();
      if (k === duels.length - 1) setTimeout(() => { U.$('.lg-final', sh).classList.remove('hidden'); if (win) { SM.sfx.fanfare(); SM.fx.confetti(['#22c55e', '#fde68a', '#fff']); } }, 600);
    }, 500 + k * 750));
    SM.hydrate(sh);
    U.$('#lgOk', sh).onclick = () => { ui.closeModal(); ui.render(); };
  }
  function leagueBind() {
    const main = U.$('#main'); const lg = L();
    const cl = U.$('#lgClaim', main); if (cl) { cl.onclick = () => { SM.grant(lg.pending.r); lg.pending = null; SM.persist(); SM.sfx.fanfare(); ui.render(); }; return; }
    U.$$('[data-slot]', main).forEach((b) => b.onclick = () => pickModal(+b.dataset.slot));
    U.$('#lgAuto', main).onclick = () => { autoTeam(); SM.sfx.click(); ui.render(); };
    U.$$('[data-opp]', main).forEach((b) => b.onclick = () => playMatch(+b.dataset.opp));
  }

  /* =====================================================================
     5. EN LIGNE (Supabase) : compte, sauvegarde, classement, échanges
     ===================================================================== */
  // Retire un exemplaire d'une finition précise (on garde toujours au moins une carte)
  function takeCopy(id, fin) {
    const o = SM.save.coll[id]; if (!o || o.n < 2 || !(o.fin[fin] > 0)) return false;
    o.fin[fin]--; if (!o.fin[fin]) delete o.fin[fin]; o.n--;
    if (!o.fin[o.best]) o.best = SM.FIN_ORDER.slice().reverse().find((k) => o.fin[k] > 0) || 'STANDARD';
    return true;
  }
  const ON_KEY = 'sm8_online';
  let cfg = {}; try { cfg = JSON.parse(localStorage.getItem(ON_KEY) || '{}'); } catch (e) {}
  const saveCfg = () => { try { localStorage.setItem(ON_KEY, JSON.stringify(cfg)); } catch (e) {} };
  const O = SM.online = {
    configured: () => !!(cfg.url && cfg.key),
    logged: () => !!(cfg.session && cfg.session.access_token),
    pseudo: () => cfg.pseudo || '',
    async req(path, opt = {}) {
      const h = { apikey: cfg.key, 'Content-Type': 'application/json', ...(opt.headers || {}) };
      if (cfg.session && !opt.noAuth) h.Authorization = 'Bearer ' + cfg.session.access_token;
      let r = await fetch(cfg.url.replace(/\/$/, '') + path, { ...opt, headers: h });
      if (r.status === 401 && cfg.session && cfg.session.refresh_token && !opt.retried) { if (await O.refresh()) return O.req(path, { ...opt, retried: true }); }
      const txt = await r.text(); let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
      if (!r.ok) throw new Error((data && (data.msg || data.message || data.error_description || data.error)) || ('Erreur ' + r.status));
      return data;
    },
    async refresh() { try { const d = await O.req('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: cfg.session.refresh_token }), noAuth: true, retried: true }); cfg.session = d; saveCfg(); return true; } catch (e) { return false; } },
    async signup(email, password, pseudo) {
      const d = await O.req('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email, password }), noAuth: true });
      if (!d.access_token) throw new Error('Compte créé : confirme ton e-mail (lien reçu), puis connecte-toi.');
      cfg.session = d; cfg.pseudo = pseudo; saveCfg(); await O.pushProfile(); return d;
    },
    async login(email, password) {
      const d = await O.req('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }), noAuth: true });
      cfg.session = d; saveCfg();
      const p = await O.req(`/rest/v1/profiles?id=eq.${d.user.id}&select=pseudo`); if (p && p[0]) { cfg.pseudo = p[0].pseudo; saveCfg(); }
      return d;
    },
    logout() { cfg.session = null; saveCfg(); },
    uid: () => cfg.session && cfg.session.user && cfg.session.user.id,
    async pushProfile() {
      if (!O.logged()) return;
      const body = { id: O.uid(), pseudo: cfg.pseudo || 'Joueur', score: SM.collectionScore(), uniq: SM.uniqueCount(), level: s().level, team: duelTeamPayload(), updated_at: new Date().toISOString() };
      await O.req('/rest/v1/profiles', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(body) });
    },
    async pushSave() {
      if (!O.logged()) return; await O.pushProfile();
      await O.req('/rest/v1/saves', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ id: O.uid(), data: s(), updated_at: new Date().toISOString() }) });
      cfg.lastSync = Date.now(); saveCfg();
    },
    async pullSave() { const d = await O.req(`/rest/v1/saves?id=eq.${O.uid()}&select=data,updated_at`); return d && d[0]; },
    async leaderboard() { return O.req('/rest/v1/profiles?select=id,pseudo,score,uniq,level&order=score.desc&limit=50'); },
    async trades() { return O.req('/rest/v1/trades?status=eq.open&select=*&order=created_at.desc&limit=60'); },
    async myTrades() { return O.req(`/rest/v1/trades?from_id=eq.${O.uid()}&select=*&order=created_at.desc&limit=40`); },
    async offer(give, want) {
      const o = SM.owned(give); if (!o || o.n < 2) throw new Error('Il faut au moins un doublon de cette carte.');
      const fin = SM.FIN_ORDER.find((k) => o.fin[k] > 0 && (k !== o.best || o.fin[k] > 1)) || 'STANDARD';
      SM.removeCopy(give, fin);
      try { await O.req('/rest/v1/trades', { method: 'POST', body: JSON.stringify({ from_id: O.uid(), from_pseudo: cfg.pseudo, give_card: give, give_fin: fin, want_card: want }) }); }
      catch (e) { SM.addCard(SM.cardById[give], fin); throw e; }
      SM.persist(); await O.pushSave();
    },
    async accept(t) {
      const o = SM.owned(t.want_card); if (!o || o.n < 2) throw new Error('Il te faut un doublon de la carte demandée.');
      const d = await O.req('/rest/v1/rpc/accept_trade', { method: 'POST', body: JSON.stringify({ trade_id: t.id }) });
      if (!d || !d.id) throw new Error('Échange déjà pris par quelqu\'un d\'autre.');
      SM.removeCopy(t.want_card); SM.addCard(SM.cardById[t.give_card], t.give_fin || 'STANDARD'); SM.persist(); await O.pushSave();
    },
    async cancel(t) { await O.req(`/rest/v1/trades?id=eq.${t.id}&status=eq.open`, { method: 'PATCH', body: JSON.stringify({ status: 'cancelled' }) }); SM.addCard(SM.cardById[t.give_card], t.give_fin || 'STANDARD'); SM.persist(); },
    /* ---- Marché : vendre ses doublons contre des pièces ---- */
    MARKET_TAX: 0.05,
    async listings() { return O.req('/rest/v1/listings?status=eq.open&select=*&order=created_at.desc&limit=200'); },
    async myListings() { return O.req(`/rest/v1/listings?seller_id=eq.${O.uid()}&select=*&order=created_at.desc&limit=60`); },
    async sell(card, fin, price) {
      const o = SM.owned(card); price = Math.round(+price);
      if (!o || o.n < 2) throw new Error('Tu ne peux vendre que des doublons (il faut garder un exemplaire).');
      if (!(o.fin[fin] > 0)) throw new Error('Tu n\'as pas cette finition.');
      if (!(price >= 10 && price <= 1000000)) throw new Error('Prix entre 10 et 1 000 000 🪙.');
      takeCopy(card, fin);
      try { await O.req('/rest/v1/listings', { method: 'POST', body: JSON.stringify({ seller_id: O.uid(), seller_pseudo: cfg.pseudo, card, fin, price }) }); }
      catch (e) { SM.addCard(SM.cardById[card], fin); SM.persist(); throw e; }
      SM.persist(); await O.pushSave();
    },
    async buy(l) {
      if (s().coins < l.price) throw new Error(`Il te manque ${U.fmt(l.price - s().coins)} 🪙.`);
      const d = await O.req('/rest/v1/rpc/buy_listing', { method: 'POST', body: JSON.stringify({ listing_id: l.id }) });
      if (!d || !d.id) throw new Error('Trop tard : cette carte vient d\'être achetée.');
      s().coins -= l.price; SM.addCard(SM.cardById[l.card], l.fin || 'STANDARD'); SM.track && SM.track('market', 1);
      SM.persist(); ui.refreshHUD(); await O.pushSave();
    },
    async unlist(l) {
      const d = await O.req(`/rest/v1/listings?id=eq.${l.id}&status=eq.open`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ status: 'cancelled' }) });
      if (!d || !d.length) throw new Error('Cette carte a déjà été vendue.');
      SM.addCard(SM.cardById[l.card], l.fin || 'STANDARD'); SM.persist(); await O.pushSave();
    },
    async collectSales() {
      const sold = await O.req('/rest/v1/rpc/claim_sales', { method: 'POST', body: '{}' }); let gain = 0;
      for (const l of sold || []) { const g = Math.floor(l.price * (1 - O.MARKET_TAX)); gain += g; ui.toast(`💰 Vendu : ${U.esc(cardName(l.card))} • +${U.fmt(g)} 🪙`, 'gold'); }
      if (gain) { s().coins += gain; SM.persist(); ui.refreshHUD(); await O.pushSave(); }
      return gain;
    },
    async collect() {
      if (!O.logged()) return 0; const done = await O.req(`/rest/v1/trades?from_id=eq.${O.uid()}&status=eq.done&claimed=eq.false&select=*`); let n = 0;
      for (const t of done || []) { await O.req(`/rest/v1/trades?id=eq.${t.id}`, { method: 'PATCH', body: JSON.stringify({ claimed: true }) }); const c = SM.cardById[t.want_card]; if (c) { SM.addCard(c, 'STANDARD'); n++; ui.toast(`🔁 Échange conclu : tu reçois ${U.esc(c.name)} !`, 'gold'); } }
      if (n) { SM.persist(); await O.pushSave(); }
      try { await O.collectSales(); } catch (e) {}
      return n;
    }
  };
  // synchronisation automatique toutes les 2 minutes si connecté
  setInterval(() => { if (O.logged() && document.visibilityState === 'visible') O.pushSave().then(() => O.collect()).catch(() => {}); }, 120000);
  setTimeout(() => { if (O.logged()) O.collect().catch(() => {}); }, 4000);

  const cardName = (id) => { const c = SM.cardById[id]; return c ? (c.type === 'moment' ? c.title : c.name) : id; };
  /* ---------- Duels en ligne : ton équipe de Ligue contre celle d'un vrai joueur ---------- */
  const DUEL_MAX = 5; // duels récompensés par jour
  const DS = () => { const d = s().duel || (s().duel = { elo: 1000, day: '', n: 0, w: 0, l: 0, hist: [] }); if (d.day !== U.today()) { d.day = U.today(); d.n = 0; } return d; };
  function duelTeamPayload() {
    const cards = (s().league.team || []).map((id) => { const o = id && SM.owned(id); return o ? { id, fin: o.best || 'STANDARD' } : null; });
    return { v: 2, cards, elo: DS().elo, w: DS().w, l: DS().l };
  }
  const oppTeam = (p) => {
    const t = p.team; const arr = Array.isArray(t) ? t.map((id) => ({ id, fin: 'STANDARD' })) : t && Array.isArray(t.cards) ? t.cards : [];
    const cards = arr.map((x) => x && SM.cardById[x.id] ? { c: SM.cardById[x.id], fin: SM.FINISHES[x.fin] ? x.fin : 'STANDARD' } : null);
    return cards.length === 5 && cards.every(Boolean) ? cards : null;
  };
  const oppElo = (p) => (p.team && !Array.isArray(p.team) && p.team.elo) || 1000;
  const power = (cards) => Math.round(ROLES.reduce((a, ro, k) => a + statOf(cards[k].c, ro.st, cards[k].fin), 0) / 5 + synergy(cards.map((x) => x.c)) / 2);
  const myDuelTeam = () => { const t = myTeam(); return t.length === 5 && t.every((c) => c && SM.owned(c.id)) ? t.map((c) => ({ c, fin: SM.owned(c.id).best || 'STANDARD' })) : null; };
  function duelView() {
    const d = DS(), mine = myDuelTeam();
    return `<div class="on-box du-head"><div><h3>⚔️ Duels</h3><p class="muted small">Ton équipe de Ligue affronte l'équipe d'un vrai joueur, même s'il n'est pas connecté. Chaque poste joue contre le même poste adverse.</p></div>
      <div class="du-stats"><div><b>${d.elo}</b><small>Cote</small></div><div><b>${d.w}</b><small>Victoires</small></div><div><b>${d.l}</b><small>Défaites</small></div><div><b>${Math.max(0, DUEL_MAX - d.n)}/${DUEL_MAX}</b><small>Récompensés aujourd'hui</small></div></div>
      ${mine ? `<div class="du-mine">${mine.map((x) => `<div class="du-mc">${SM.cardHTML(x.c, { fin: x.fin })}</div>`).join('')}</div><p class="muted small">Puissance de ton équipe : <b>${power(mine)}</b>. Tu la modifies dans Jouer &gt; Ligue.</p>` : `<p class="du-warn">Il te faut une équipe complète de 5 cartes. Compose-la dans Jouer &gt; Ligue (bouton « Équipe auto »).</p>`}</div>
      <div class="on-box"><h3>Adversaires</h3><div id="duList"><p class="muted">Recherche d'adversaires…</p></div></div>
      ${d.hist && d.hist.length ? `<div class="on-box"><h3>Derniers duels</h3>${d.hist.slice(0, 8).map((h) => `<div class="du-h ${h.r}"><span>${h.r === 'w' ? '🏆' : h.r === 'l' ? '😤' : '🤝'} ${U.esc(h.p)}</span><b>${h.s}</b><small>${h.de > 0 ? '+' : ''}${h.de}</small></div>`).join('')}</div>` : ''}`;
  }
  async function duelBind(main) {
    const box = U.$('#duList', main); if (!box) return;
    try {
      await O.pushProfile().catch(() => {});
      const rows = await O.req(`/rest/v1/profiles?select=id,pseudo,level,score,team&id=neq.${O.uid()}&order=updated_at.desc&limit=80`);
      const me = DS().elo;
      const opps = (rows || []).map((p) => ({ p, cards: oppTeam(p), elo: oppElo(p) })).filter((o) => o.cards).sort((a, b) => Math.abs(a.elo - me) - Math.abs(b.elo - me)).slice(0, 8);
      const mine = myDuelTeam();
      box.innerHTML = opps.length ? opps.map((o, i) => `<div class="du-opp"><div class="du-oi"><b>${U.esc(o.p.pseudo)}</b><small>Niv. ${o.p.level} • Cote ${o.elo} • Puissance ${power(o.cards)}</small><div class="du-ot">${o.cards.map((x) => `<div class="du-oc">${SM.cardHTML(x.c, { fin: x.fin })}</div>`).join('')}</div></div><button class="btn ${mine ? 'green' : 'ghost'}" data-duel="${i}" ${mine ? '' : 'disabled'}>Défier</button></div>`).join('')
        : '<p class="muted">Aucun adversaire pour l\'instant. Les autres joueurs apparaissent ici dès qu\'ils ont une équipe de Ligue complète et une sauvegarde en ligne.</p>';
      SM.hydrate(box);
      U.$$('[data-duel]', box).forEach((b) => b.onclick = () => duelMatch(opps[+b.dataset.duel]));
    } catch (e) { box.innerHTML = `<p class="muted">${U.esc(e.message === 'Failed to fetch' ? 'Serveur injoignable.' : e.message)}</p>`; }
  }
  function duelMatch(opp) {
    const mine = myDuelTeam(); if (!mine || !opp) return;
    const d = DS(), rewarded = d.n < DUEL_MAX;
    const synM = synergy(mine.map((x) => x.c)), synB = synergy(opp.cards.map((x) => x.c));
    const duels = ROLES.map((ro, k) => { const A = mine[k], B = opp.cards[k]; return { ro, A, B, va: statOf(A.c, ro.st, A.fin) + Math.round(synM / 2) + rand(-5, 5), vb: statOf(B.c, ro.st, B.fin) + Math.round(synB / 2) + rand(-5, 5) }; });
    const my = duels.filter((x) => x.va > x.vb).length, op = duels.filter((x) => x.vb > x.va).length;
    const res = my > op ? 'w' : my < op ? 'l' : 'd', score = res === 'w' ? 1 : res === 'l' ? 0 : 0.5;
    const E = 1 / (1 + Math.pow(10, (opp.elo - d.elo) / 400)); const de = Math.round(32 * (score - E));
    d.elo = Math.max(100, d.elo + de); if (res === 'w') d.w++; else if (res === 'l') d.l++;
    const coins = rewarded ? (res === 'w' ? 150 + Math.max(0, Math.round((opp.elo - 1000) / 10)) : res === 'd' ? 70 : 35) : 0;
    if (rewarded) { d.n++; SM.save.coins += coins; SM.addXP(res === 'w' ? 40 : 15); }
    SM.track && SM.track('arena', 1); if (res === 'w') SM.save.stats.arenaWins = (SM.save.stats.arenaWins || 0) + 1;
    d.hist = [{ p: opp.p.pseudo, r: res, s: `${my} – ${op}`, de }].concat(d.hist || []).slice(0, 20);
    SM.persist(); O.pushProfile().catch(() => {});
    const sh = ui.modal(`<div class="lg-match"><h2>${U.esc(O.pseudo() || 'Toi')} <span>vs</span> ${U.esc(opp.p.pseudo)}</h2><div class="lg-score"><b id="scA">0</b> – <b id="scB">0</b></div>
      <div class="lg-duels">${duels.map((x, k) => `<div class="lg-duel" data-k="${k}"><div class="ld-side">${SM.cardHTML(x.A.c, { fin: x.A.fin })}<b>${x.va}</b></div><div class="ld-mid">${x.ro.i}<small>${x.ro.l}</small></div><div class="ld-side">${SM.cardHTML(x.B.c, { fin: x.B.fin })}<b>${x.vb}</b></div></div>`).join('')}</div>
      <div class="lg-final hidden"><h3>${res === 'w' ? '🏆 Victoire !' : res === 'd' ? '🤝 Match nul' : '😤 Défaite'}</h3><p>Cote ${de >= 0 ? '+' : ''}${de} (${d.elo})${rewarded ? ` • +${coins} 🪙` : ' • plus de récompense aujourd\'hui'}</p><button class="btn gold wide" id="duOk">Continuer</button></div></div>`, { sticky: true, cls: 'match-sheet' });
    let a = 0, b = 0;
    duels.forEach((x, k) => setTimeout(() => {
      const el = U.$(`.lg-duel[data-k="${k}"]`, sh); if (!el) return; el.classList.add('show', x.va > x.vb ? 'win' : x.va < x.vb ? 'lose' : 'draw');
      if (x.va > x.vb) a++; else if (x.vb > x.va) b++; U.$('#scA', sh).textContent = a; U.$('#scB', sh).textContent = b; x.va > x.vb ? SM.sfx.coin() : SM.sfx.click();
      if (k === duels.length - 1) setTimeout(() => { U.$('.lg-final', sh).classList.remove('hidden'); if (res === 'w') { SM.sfx.fanfare(); SM.fx.confetti(['#22c55e', '#fde68a', '#fff']); } }, 600);
    }, 500 + k * 750));
    SM.hydrate(sh);
    U.$('#duOk', sh).onclick = () => { ui.closeModal(); ui.refreshHUD(); ui.render(); };
  }
  /* ---------- Marché en ligne ---------- */
  const refPrice = (id, fin) => { const c = SM.cardById[id]; if (!c) return 50; const R = SM.RARITIES[c.rarity]; return Math.max(10, Math.round((R.craft || 100) * 0.6 * (SM.FINISHES[fin] ? SM.FINISHES[fin].mult || 1 : 1) / 10) * 10); };
  const sellable = () => SM.CARDS.filter((c) => { const o = SM.owned(c.id); return o && o.n > 1; }).sort((a, b) => SM.RARITIES[b.rarity].rank - SM.RARITIES[a.rarity].rank || cardName(a.id).localeCompare(cardName(b.id)));
  function marketView() {
    const f = ui.sub.market || (ui.sub.market = { q: '', rar: 'ALL', fin: 'ALL', sort: 'new' });
    const sel = sellable();
    return `<div class="on-box mk-sell"><h3>💰 Vendre un doublon</h3><p class="muted small">Ta carte est mise en vente contre des pièces. Elle est retirée de ta collection jusqu'à la vente ou l'annulation. Le marché prend ${O.MARKET_TAX * 100} % du prix.</p>
      <select id="mkCard"><option value="">Choisis un doublon…</option>${sel.map((c) => `<option value="${c.id}">${SM.RAR_ICON[c.rarity]} ${U.esc(cardName(c.id))} (×${SM.owned(c.id).n})</option>`).join('')}</select>
      <div class="mk-row"><select id="mkFin" disabled><option>Finition</option></select><input id="mkPrice" type="number" min="10" max="1000000" step="10" placeholder="Prix 🪙" inputmode="numeric"/></div>
      <div id="mkPrev" class="mk-prev"></div>
      <button class="btn gold wide" id="mkSell" disabled>Mettre en vente</button></div>
      <div class="on-box"><h3>🛒 Cartes en vente</h3>
      <div class="filters mk-filters">
        <input type="search" id="mkQ" placeholder="🔍 Nom, sport…" value="${U.esc(f.q)}"/>
        <select id="mkRar"><option value="ALL">Toutes raretés</option>${SM.RAR_ORDER.slice().reverse().map((r) => `<option value="${r}" ${f.rar === r ? 'selected' : ''}>${SM.RAR_ICON[r]} ${SM.RARITIES[r].label}</option>`).join('')}</select>
        <select id="mkFinF"><option value="ALL">Toutes finitions</option>${SM.FIN_ORDER.slice().reverse().map((k) => `<option value="${k}" ${f.fin === k ? 'selected' : ''}>${SM.FINISHES[k].label}</option>`).join('')}</select>
        <select id="mkSort">${[['new', 'Plus récentes'], ['cheap', 'Prix croissant'], ['dear', 'Prix décroissant'], ['rar', 'Rareté']].map(([k, l]) => `<option value="${k}" ${f.sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      </div><div id="mkList"><p class="muted">Chargement du marché…</p></div></div>
      <div class="on-box"><h3>🏷️ Mes ventes</h3><div id="mkMine"><p class="muted">Chargement…</p></div></div>`;
  }
  async function marketBind(main) {
    const f = ui.sub.market; const cardSel = U.$('#mkCard', main), finSel = U.$('#mkFin', main), price = U.$('#mkPrice', main), prev = U.$('#mkPrev', main), btn = U.$('#mkSell', main);
    const preview = () => {
      const id = cardSel.value, fin = finSel.value; if (!id) { prev.innerHTML = ''; btn.disabled = true; return; }
      const p = Math.round(+price.value || 0); btn.disabled = !(p >= 10);
      prev.innerHTML = `<div class="mk-mini">${SM.cardHTML(SM.cardById[id], { fin })}</div><div class="muted small">Prix conseillé : <b>${U.fmt(refPrice(id, fin))} 🪙</b>${p >= 10 ? `<br>Tu recevras <b>${U.fmt(Math.floor(p * (1 - O.MARKET_TAX)))} 🪙</b> à la vente` : ''}</div>`;
      SM.hydrate(prev);
    };
    cardSel.onchange = () => {
      const o = SM.owned(cardSel.value); finSel.disabled = !o;
      finSel.innerHTML = o ? SM.FIN_ORDER.slice().reverse().filter((k) => o.fin[k] > 0).map((k) => `<option value="${k}">${SM.FINISHES[k].label} (×${o.fin[k]})</option>`).join('') : '<option>Finition</option>';
      if (o) price.value = refPrice(cardSel.value, finSel.value); preview();
    };
    finSel.onchange = () => { price.value = refPrice(cardSel.value, finSel.value); preview(); };
    price.oninput = preview;
    btn.onclick = async () => { btn.disabled = true; try { await O.sell(cardSel.value, finSel.value, price.value); SM.sfx.coin && SM.sfx.coin(); ui.toast('🏷️ Carte mise en vente', 'green'); ui.render(); } catch (e) { btn.disabled = false; ui.toast(U.esc(e.message)); } };
    const upd = (k, v) => { f[k] = v; draw(); };
    let tm; U.$('#mkQ', main).oninput = (e) => { clearTimeout(tm); tm = setTimeout(() => upd('q', e.target.value), 200); };
    U.$('#mkRar', main).onchange = (e) => upd('rar', e.target.value); U.$('#mkFinF', main).onchange = (e) => upd('fin', e.target.value); U.$('#mkSort', main).onchange = (e) => upd('sort', e.target.value);
    let all = [], mine = [];
    const row = (l, act) => { const c = SM.cardById[l.card]; if (!c) return ''; const sp = SM.sportById[c.sport];
      return `<div class="omk-item"><div class="omk-c" data-full="${c.id}" data-fin="${l.fin || 'STANDARD'}">${SM.cardHTML(c, { fin: l.fin || 'STANDARD' })}</div><div class="omk-info"><b>${U.esc(cardName(c.id))}</b><small>${sp.icon} ${U.esc(sp.name)} • ${SM.RARITIES[c.rarity].label}${l.fin && l.fin !== 'STANDARD' ? ' • ✨ ' + SM.FINISHES[l.fin].label : ''}</small><small class="muted">${l.seller_pseudo ? 'par ' + U.esc(l.seller_pseudo) : ''}${!SM.owned(c.id) && l.seller_id !== O.uid() ? ' • <span class="mk-new">Pas dans ta collection</span>' : ''}</small><div class="omk-price">${U.fmt(l.price)} 🪙</div>${act}</div></div>`; };
    const draw = () => {
      const box = U.$('#mkList', main); if (!box) return;
      const nq = (f.q || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
      let L = all.filter((l) => l.seller_id !== O.uid()).filter((l) => { const c = SM.cardById[l.card]; if (!c) return false;
        if (f.rar !== 'ALL' && c.rarity !== f.rar) return false; if (f.fin !== 'ALL' && (l.fin || 'STANDARD') !== f.fin) return false;
        if (nq) { const hay = (cardName(c.id) + ' ' + c.name + ' ' + SM.sportById[c.sport].name).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); if (!hay.includes(nq)) return false; }
        return true; });
      L.sort((a, b) => f.sort === 'cheap' ? a.price - b.price : f.sort === 'dear' ? b.price - a.price : f.sort === 'rar' ? SM.RARITIES[SM.cardById[b.card].rarity].rank - SM.RARITIES[SM.cardById[a.card].rarity].rank : new Date(b.created_at) - new Date(a.created_at));
      box.innerHTML = L.length ? `<div class="omk-grid">${L.map((l) => row(l, `<button class="btn ${s().coins >= l.price ? 'green' : 'ghost'}" data-buy="${l.id}" ${s().coins >= l.price ? '' : 'disabled'}>Acheter</button>`)).join('')}</div>` : '<p class="muted">Aucune carte en vente avec ces filtres.</p>';
      SM.hydrate(box);
      U.$$('[data-buy]', box).forEach((b) => b.onclick = async () => { const l = all.find((x) => String(x.id) === b.dataset.buy); b.disabled = true;
        try { await O.buy(l); SM.sfx.fanfare(); ui.toast(`🛒 ${U.esc(cardName(l.card))} rejoint ta collection !`, 'gold'); ui.render(); } catch (e) { b.disabled = false; ui.toast(U.esc(e.message)); } });
      U.$$('[data-full]', box).forEach((c) => c.onclick = () => SM.fullscreenCard && SM.fullscreenCard(c.dataset.full, { fin: c.dataset.fin }));
    };
    try {
      await O.collectSales().catch(() => {});
      [all, mine] = await Promise.all([O.listings(), O.myListings()]);
      draw();
      const mb = U.$('#mkMine', main);
      mb.innerHTML = mine.length ? `<div class="omk-grid">${mine.map((l) => row(l, l.status === 'open' ? `<button class="btn ghost" data-unl="${l.id}">Retirer de la vente</button>` : `<span class="mk-st ${l.status}">${l.status === 'sold' ? 'Vendue ✓' : 'Retirée'}</span>`)).join('')}</div>` : '<p class="muted">Tu n\'as encore rien mis en vente.</p>';
      SM.hydrate(mb);
      U.$$('[data-unl]', mb).forEach((b) => b.onclick = async () => { b.disabled = true; try { await O.unlist(mine.find((x) => String(x.id) === b.dataset.unl)); ui.toast('Carte retirée et rendue'); ui.render(); } catch (e) { b.disabled = false; ui.toast(U.esc(e.message)); ui.render(); } });
    } catch (e) {
      const box = U.$('#mkList', main); const msg = /listings|relation|schema/i.test(e.message) ? 'Le marché n\'est pas encore activé sur ton serveur : exécute la partie « Marché » du fichier supabase.sql.' : e.message === 'Failed to fetch' ? 'Serveur injoignable.' : e.message;
      if (box) box.innerHTML = `<p class="muted">${U.esc(msg)}</p>`; const mb = U.$('#mkMine', main); if (mb) mb.innerHTML = '';
    }
  }
  async function onlineView() {
    const tab = ui.sub.online || 'compte';
    const head = `<button class="back" data-mode="hub">‹ Jouer</button><h2 class="sec-title">🌐 En ligne</h2>
      <div class="seg">${[['compte', '👤 Compte'], ['duels', '⚔️ Duels'], ['marche', '💰 Marché'], ['echanges', '🔁 Échanges'], ['classement', '🏅 Classement']].map(([k, l]) => `<button class="seg-btn ${tab === k ? 'on' : ''}" data-on="${k}">${l}</button>`).join('')}</div>`;
    if (!O.configured()) return head + `<div class="on-box"><h3>Connecter le serveur</h3><p class="muted">Le jeu en ligne utilise Supabase (gratuit). Crée un projet sur supabase.com, exécute le script <b>supabase.sql</b> fourni avec le jeu, puis colle ici l'URL du projet et la clé publique « anon ». Le guide est dans LISEZMOI.md.</p>
      <input id="onUrl" placeholder="https://xxxx.supabase.co"/><input id="onKey" placeholder="Clé anon (eyJ…)"/><button class="btn blue wide" id="onSave">Enregistrer</button></div>`;
    if (!O.logged()) return head + `<div class="on-box"><h3>Crée ton compte ou connecte-toi</h3><p class="muted">Ta collection sera sauvegardée en ligne et tu apparaîtras au classement.</p>
      <input id="onPseudo" placeholder="Pseudo (pour un nouveau compte)" maxlength="20"/><input id="onMail" type="email" placeholder="E-mail"/><input id="onPass" type="password" placeholder="Mot de passe (6 caractères min.)"/>
      <div class="row"><button class="btn ghost" id="onSignup">Créer un compte</button><button class="btn green" id="onLogin">Se connecter</button></div><p class="muted small" id="onMsg"></p>
      <button class="btn ghost small-btn" id="onReset">Changer de serveur</button></div>`;
    if (tab === 'compte') return head + `<div class="on-box"><h3>👤 ${U.esc(O.pseudo())}</h3><p class="muted">Dernière sauvegarde en ligne : ${cfg.lastSync ? new Date(cfg.lastSync).toLocaleString('fr-FR') : 'jamais'}</p>
      <div class="row"><button class="btn green" id="onPush">☁️ Sauvegarder maintenant</button><button class="btn ghost" id="onPull">⬇️ Récupérer ma sauvegarde</button></div>
      <p class="muted small">La sauvegarde se fait aussi toute seule toutes les 2 minutes. « Récupérer » remplace la collection de cet appareil par celle du serveur (utile sur un nouveau téléphone).</p>
      <button class="btn red" id="onOut">Se déconnecter</button></div>`;
    if (tab === 'classement') return head + `<div class="on-box" id="onLb"><p class="muted">Chargement…</p></div>`;
    if (tab === 'marche') return head + marketView();
    if (tab === 'duels') return head + duelView();
    return head + `<div class="on-box"><h3>Proposer un échange</h3><p class="muted small">Tu donnes un doublon, tu demandes une carte. La carte proposée est mise de côté jusqu'à l'échange ou l'annulation.</p>
      <select id="trGive"><option value="">Je donne… (mes doublons)</option>${SM.CARDS.filter((c) => { const o = SM.owned(c.id); return o && o.n > 1; }).map((c) => `<option value="${c.id}">${SM.RAR_ICON[c.rarity]} ${U.esc(cardName(c.id))} (×${SM.owned(c.id).n})</option>`).join('')}</select>
      <input id="trWantQ" placeholder="Je veux… (tape un nom)" list="trList"/><datalist id="trList">${SM.CARDS.map((c) => `<option value="${U.esc(cardName(c.id))}">`).join('')}</datalist>
      <button class="btn blue wide" id="trPost">Publier l'offre</button></div><div class="on-box" id="onTr"><p class="muted">Chargement des offres…</p></div>`;
  }
  async function onlineBind() {
    const main = U.$('#main'); const tab = ui.sub.online || 'compte'; const msg = (t) => { const m = U.$('#onMsg', main); if (m) m.textContent = t; else ui.toast(U.esc(t)); };
    U.$$('[data-on]', main).forEach((b) => b.onclick = () => { ui.sub.online = b.dataset.on; ui.render(); });
    const sv = U.$('#onSave', main); if (sv) sv.onclick = () => { cfg.url = U.$('#onUrl', main).value.trim(); cfg.key = U.$('#onKey', main).value.trim(); if (!/^https:\/\//.test(cfg.url) || cfg.key.length < 20) { ui.toast('URL ou clé invalide'); return; } saveCfg(); ui.render(); };
    const rs = U.$('#onReset', main); if (rs) rs.onclick = () => { cfg = {}; saveCfg(); ui.render(); };
    const su = U.$('#onSignup', main); if (su) su.onclick = async () => { const p = U.$('#onPseudo', main).value.trim(); if (p.length < 3) { msg('Choisis un pseudo de 3 caractères minimum.'); return; } try { msg('Création…'); await O.signup(U.$('#onMail', main).value.trim(), U.$('#onPass', main).value, p); await O.pushSave(); ui.toast('🎉 Compte créé !', 'gold'); ui.render(); } catch (e) { msg(e.message); } };
    const li = U.$('#onLogin', main); if (li) li.onclick = async () => { try { msg('Connexion…'); await O.login(U.$('#onMail', main).value.trim(), U.$('#onPass', main).value); const cloud = await O.pullSave(); if (cloud && cloud.data && cloud.data.coll && Object.keys(cloud.data.coll).length > SM.uniqueCount()) restoreModal(cloud); else await O.pushSave(); ui.toast('✅ Connecté', 'green'); ui.render(); } catch (e) { msg(e.message === 'Failed to fetch' ? 'Serveur injoignable (internet bloqué dans l\'aperçu Claude).' : e.message); } };
    const ps = U.$('#onPush', main); if (ps) ps.onclick = async () => { try { await O.pushSave(); ui.toast('☁️ Sauvegardé', 'green'); ui.render(); } catch (e) { ui.toast(U.esc(e.message)); } };
    const pl = U.$('#onPull', main); if (pl) pl.onclick = async () => { try { const c = await O.pullSave(); if (!c) { ui.toast('Aucune sauvegarde en ligne'); return; } restoreModal(c); } catch (e) { ui.toast(U.esc(e.message)); } };
    const out = U.$('#onOut', main); if (out) out.onclick = () => { O.logout(); ui.render(); };
    if (O.logged() && tab === 'classement') {
      const box = U.$('#onLb', main);
      try { const rows = await O.leaderboard(); box.innerHTML = `<table class="lg-table"><tr><th>#</th><th>Joueur</th><th>Cartes</th><th>Niv.</th><th>Score</th></tr>${rows.map((r, i) => `<tr class="${r.id === O.uid() ? 'me' : ''}"><td>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td><td>${U.esc(r.pseudo)}</td><td>${r.uniq}</td><td>${r.level}</td><td><b>${U.fmt(r.score)}</b></td></tr>`).join('')}</table>`; }
      catch (e) { box.innerHTML = `<p class="muted">${U.esc(e.message)}</p>`; }
    }
    if (O.logged() && tab === 'marche') await marketBind(main);
    if (O.logged() && tab === 'duels') await duelBind(main);
    if (O.logged() && tab === 'echanges') {
      U.$('#trPost', main).onclick = async () => {
        const give = U.$('#trGive', main).value; const q = U.$('#trWantQ', main).value.trim().toLowerCase(); const want = SM.CARDS.find((c) => cardName(c.id).toLowerCase() === q);
        if (!give || !want) { ui.toast('Choisis la carte donnée et une carte demandée existante'); return; }
        try { await O.offer(give, want.id); ui.toast('📤 Offre publiée', 'green'); ui.render(); } catch (e) { ui.toast(U.esc(e.message)); }
      };
      const box = U.$('#onTr', main);
      try {
        await O.collect(); const [open, mine] = await Promise.all([O.trades(), O.myTrades()]);
        const others = open.filter((t) => t.from_id !== O.uid());
        const row = (t, act) => { const g = SM.cardById[t.give_card], w = SM.cardById[t.want_card]; if (!g || !w) return '';
          return `<div class="tr-row"><div class="tr-c">${SM.cardHTML(g, { fin: t.give_fin || 'STANDARD' })}</div><div class="tr-mid"><small>${U.esc(t.from_pseudo || '')}</small>⇄<span class="muted small">${t.status === 'open' ? 'ouvert' : t.status === 'done' ? 'conclu' : 'annulé'}</span></div><div class="tr-c">${SM.cardHTML(w, { locked: !SM.owned(w.id) })}</div>${act}</div>`; };
        box.innerHTML = `<h3>Offres des autres joueurs</h3>${others.map((t) => row(t, `<button class="btn green" data-acc="${t.id}" ${SM.owned(t.want_card) && SM.owned(t.want_card).n > 1 ? '' : 'disabled'}>Accepter</button>`)).join('') || '<p class="muted">Aucune offre pour l\'instant.</p>'}
          <h3>Mes offres</h3>${mine.map((t) => row(t, t.status === 'open' ? `<button class="btn ghost" data-can="${t.id}">Annuler</button>` : '')).join('') || '<p class="muted">Aucune.</p>'}`;
        SM.hydrate(box);
        U.$$('[data-acc]', box).forEach((b) => b.onclick = async () => { try { await O.accept(others.find((t) => String(t.id) === b.dataset.acc)); SM.sfx.fanfare(); ui.toast('🔁 Échange réussi !', 'gold'); ui.render(); } catch (e) { ui.toast(U.esc(e.message)); } });
        U.$$('[data-can]', box).forEach((b) => b.onclick = async () => { try { await O.cancel(mine.find((t) => String(t.id) === b.dataset.can)); ui.toast('Offre annulée, carte rendue'); ui.render(); } catch (e) { ui.toast(U.esc(e.message)); } });
      } catch (e) { box.innerHTML = `<p class="muted">${U.esc(e.message)}</p>`; }
    }
  }
  function restoreModal(cloud) {
    const n = Object.keys(cloud.data.coll || {}).length;
    const sh = ui.modal(`<h2>☁️ Sauvegarde trouvée</h2><p>Sauvegarde du ${new Date(cloud.updated_at).toLocaleString('fr-FR')} : <b>${n} cartes</b>, niveau ${cloud.data.level}. Sur cet appareil : ${SM.uniqueCount()} cartes.</p><div class="row"><button class="btn ghost" id="rsNo">Garder cet appareil</button><button class="btn green" id="rsYes">Récupérer la sauvegarde</button></div>`);
    U.$('#rsNo', sh).onclick = () => { ui.closeModal(); O.pushSave().catch(() => {}); };
    U.$('#rsYes', sh).onclick = () => { localStorage.setItem(SM.SAVE_KEY, JSON.stringify(cloud.data)); location.reload(); };
  }

  /* ---------- Branchement dans l'écran Jouer ---------- */
  const origPlay = M.renderPlay;
  M.renderPlay = () => {
    const sub = ui.sub.play || 'hub';
    if (sub === 'league') return leagueView();
    if (sub === 'online') { ui.pendingOnline = true; return '<div id="onRoot"><p class="muted">Chargement…</p></div>'; }
    const lg = L();
    const extra = `<button class="mode m-league" data-mode="league"><span class="m-ico">🏆</span><b>Ligue</b><small>Équipe de 5 avec postes • division ${LDIVS[lg.div][0]} • ${7 - Object.keys(lg.results).length} match(s) restant(s)</small></button>
      <button class="mode m-online" data-mode="online"><span class="m-ico">🌐</span><b>En ligne</b><small>${O.logged() ? 'Connecté : ' + U.esc(O.pseudo()) : 'Compte, sauvegarde, classement, échanges'}</small></button>`;
    return origPlay().replace('<div class="modes">', '<div class="modes">' + extra);
  };
  const origPlayAfter = ui.afterRender.play;
  ui.afterRender.play = () => {
    origPlayAfter();
    const sub = ui.sub.play || 'hub';
    if (sub === 'league') leagueBind();
    if (sub === 'online') { onlineView().then((h) => { const r = U.$('#onRoot'); if (!r) return; r.outerHTML = h; U.$$('[data-mode]', U.$('#main')).forEach((b) => b.onclick = () => { ui.sub.play = b.dataset.mode; ui.render(); }); onlineBind(); }); }
  };

  /* ---------- Badges ---------- */
  const origHUD = ui.refreshHUD;
  ui.refreshHUD = () => {
    origHUD();
    const a = SM.albumReady(), p = SM.passReady();
    const cb = U.$('[data-tab="coll"] .badge'); const setN = SM.setRewardsReady() + a; cb.classList.toggle('show', setN > 0); cb.textContent = setN || '';
    const qb = U.$('[data-tab="quests"] .badge'); const qn = (+qb.textContent || 0) + p; qb.classList.toggle('show', qn > 0); qb.textContent = qn || '';
  };
})();
