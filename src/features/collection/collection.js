/* ======================= COLLECTION ======================= */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { ui } from '../../ui/ui.js';

SM.setProgress = (sid) => {
  const cards = SM.cardsBySport[sid];
  const own = cards.filter((c) => SM.owned(c.id)).length;
  return { own, total: cards.length, pct: cards.length ? own / cards.length : 0 };
};
SM.SET_TIERS = [
  { p: 0.25, r: { coins: 250 } },
  { p: 0.5, r: { coins: 300, packs: { classic: 2 } } },
  { p: 0.75, r: { shards: 300, packs: { premium: 1 } } },
  { p: 1, r: { coins: 2000, packs: { legendes: 1 } } },
];
SM.setRewardsReady = () => {
  let n = 0;
  SM.SPORTS.forEach((sp) => {
    const pr = SM.setProgress(sp.id);
    const got = SM.save.setRewards[sp.id] || 0;
    SM.SET_TIERS.forEach((t, i) => {
      if (i >= got && pr.pct >= t.p) n++;
    });
  });
  return n;
};
function ring(p, size = 54, color = '#38bdf8') {
  const r = size / 2 - 4,
    c = 2 * Math.PI * r;
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="rgba(255,255,255,.1)" stroke-width="5" fill="none"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 ${size / 2} ${size / 2})"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-size="${size * 0.24}" font-weight="800" fill="#fff">${Math.floor(p * 100)}%</text></svg>`;
}
ui.ring = ring;
const PAGE = 60;
ui.renderCollection = () => {
  const sub = ui.sub.coll || { view: 'sports' };
  const u = SM.uniqueCount(),
    T = SM.CARDS.length;
  const vit = SM.save.vitrine.filter((id) => SM.owned(id));
  const header = `
      <div class="coll-head">
        ${ring(u / T, 76, '#fbbf24')}
        <div class="ch-txt"><b>${U.fmt(u)} / ${U.fmt(T)}</b><span>cartes uniques • ${SM.SPORTS.length} sports</span><span class="score">⭐ Score de collection : <b>${U.fmt(SM.collectionScore())}</b></span></div>
      </div>
      <div class="vitrine"><div class="vit-title">🏛️ Ma vitrine <small>épingle tes 5 plus belles cartes depuis leur fiche</small></div>
        <div class="vit-row tilt-zone">${[0, 1, 2, 3, 4].map((i) => (vit[i] ? `<div class="vit-slot filled">${SM.cardHTML(SM.cardById[vit[i]])}</div>` : `<div class="vit-slot">+</div>`)).join('')}</div></div>
      <div class="seg">${[
        ['sports', '📚 Par sport'],
        ['specials', '◈ Spéciales'],
        ['all', '🔎 Toutes'],
      ]
        .map(
          ([k, l]) =>
            `<button class="seg-btn ${sub.view === k || (sub.view === 'sport' && k === 'sports') ? 'on' : ''}" data-view="${k}">${l}</button>`
        )
        .join('')}</div>`;
  if (sub.view === 'sport') return header + sportPage(sub.sport, sub.page || 1);
  if (sub.view === 'specials')
    return (
      header +
      gridPage(
        SM.SPECIALS.slice().sort((a, b) => SM.RARITIES[b.rarity].rank - SM.RARITIES[a.rarity].rank || a.sport.localeCompare(b.sport)),
        'specials'
      )
    );
  if (sub.view === 'all') return header + allPage(sub);
  // vue par sport, groupée par catégorie
  return (
    header +
    Object.keys(SM.CATEGORIES)
      .map((ck) => {
        const sps = SM.SPORTS.filter((s) => s.cat === ck);
        if (!sps.length) return '';
        return `<h3 class="cat-title">${SM.CATEGORIES[ck].icon} ${SM.CATEGORIES[ck].name}</h3><div class="binder-grid">${sps
          .map((sp) => {
            const pr = SM.setProgress(sp.id);
            const got = SM.save.setRewards[sp.id] || 0;
            const ready = SM.SET_TIERS.some((t, i) => i >= got && pr.pct >= t.p);
            return `<button class="binder ${pr.pct >= 1 ? 'done' : ''}" data-sport="${sp.id}" style="--c1:${sp.c1};--c2:${sp.c2}">
          ${ready ? '<span class="b-dot">!</span>' : ''}
          <span class="bi-ico">${sp.icon}</span><span class="bi-name">${U.esc(sp.name)}</span>
          <span class="bi-prog"><i style="width:${pr.pct * 100}%"></i></span><span class="bi-num">${pr.own}/${pr.total}</span></button>`;
          })
          .join('')}</div>`;
      })
      .join('')
  );
};
function sportPage(sid, page) {
  const sp = SM.sportById[sid];
  const pr = SM.setProgress(sid);
  const got = SM.save.setRewards[sid] || 0;
  const cards = SM.cardsBySport[sid].slice().sort((a, b) => b.ovr - a.ovr || a.name.localeCompare(b.name));
  const specials = SM.SPECIALS.filter((c) => c.sport === sid);
  const tiers = SM.SET_TIERS.map((t, i) => {
    const done = i < got,
      ready = !done && pr.pct >= t.p;
    return `<div class="tier ${done ? 'done' : ''} ${ready ? 'ready' : ''}"><b>${t.p * 100}%</b><span>${SM.rewardText(t.r)}</span>${ready ? `<button class="btn gold sm" data-claimset="${sid}">Récupérer</button>` : done ? '✓' : ''}</div>`;
  }).join('');
  return `<div class="sport-head" style="--c1:${sp.c1};--c2:${sp.c2}">
        <button class="back" data-view="sports">‹ Sports</button>
        <div class="sh-main"><span class="sh-ico">${sp.icon}</span><div><h2>${U.esc(sp.name)}</h2><small>${pr.own} / ${pr.total} athlètes • ${SM.CATEGORIES[sp.cat].name}</small></div>${ring(pr.pct, 60, sp.c1)}</div>
        <div class="tiers">${tiers}</div>
        <button class="btn blue sm" data-open-sport="${sid}">Acheter un booster ${U.esc(sp.name)} (300 🪙)</button>
      </div>
      ${specials.length ? `<h3 class="cat-title">◈ Cartes spéciales</h3>${grid(specials)}` : ''}
      <h3 class="cat-title">Athlètes <small class="muted">${U.fmt(cards.length)}</small></h3>${grid(remember(cards).slice(0, page * PAGE))}
      ${cards.length > page * PAGE ? `<button class="btn ghost wide" id="more">Afficher plus (${U.fmt(cards.length - page * PAGE)} restantes)</button>` : ''}`;
}
const gridItems = (cards, fin) =>
  cards
    .map((c) => {
      const o = SM.owned(c.id);
      return `<div class="cg-item">${SM.cardHTML(c, { locked: !o, count: true, markNew: true, fin: fin && o ? fin : undefined })}</div>`;
    })
    .join('');
function grid(cards, fin) {
  return `<div class="card-grid tilt-zone">${gridItems(cards, fin)}</div>`;
}
/* Liste complète de la grille paginée affichée : « Afficher plus » y prend la page suivante
   et l'ajoute au bout, sans reconstruire les cartes déjà affichées. */
let paged = null;
const remember = (cards, fin = null) => {
  paged = { cards, fin };
  return cards;
};
function gridPage(cards) {
  return grid(cards);
}
const hay = new WeakMap();
function allPage(sub) {
  const q = (sub.q || '').toLowerCase().trim();
  const rar = sub.rar || 'ALL';
  const st = sub.st || 'ALL';
  const sort = sub.sort || 'rar';
  const fin = sub.fin || 'ALL';
  const nq = q.normalize('NFD').replace(/[̀-ͯ]/g, '');
  let list = SM.CARDS.filter((c) => {
    if (nq) {
      if (!hay.has(c))
        hay.set(
          c,
          (c.name + ' ' + (c.title || '') + ' ' + SM.sportById[c.sport].name + ' ' + U.country(c.cc))
            .toLowerCase()
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
        );
      if (!hay.get(c).includes(nq)) return false;
    }
    if (rar !== 'ALL' && c.rarity !== rar) return false;
    const o = SM.owned(c.id);
    if (st === 'OWN' && !o) return false;
    if (st === 'MISS' && o) return false;
    if (st === 'DUP' && !(o && o.n > 1)) return false;
    if (st === 'FIN' && !(o && o.best !== 'STANDARD')) return false;
    if (st === 'NEW' && !(o && o.new)) return false;
    if (fin !== 'ALL' && !(o && o.fin && o.fin[fin] > 0)) return false;
    return true;
  });
  list.sort((a, b) =>
    sort === 'name'
      ? a.name.localeCompare(b.name)
      : sort === 'ovr'
        ? b.ovr - a.ovr
        : SM.RARITIES[b.rarity].rank - SM.RARITIES[a.rarity].rank || b.ovr - a.ovr
  );
  const page = sub.page || 1;
  const shown = remember(list, fin !== 'ALL' ? fin : null).slice(0, page * PAGE);
  // nombre de cartes possédées par finition, en un seul passage sur la collection
  const finCount = {};
  for (const id in SM.save.coll) {
    const o = SM.save.coll[id];
    if (o.n > 0 && o.fin) for (const f in o.fin) if (o.fin[f] > 0) finCount[f] = (finCount[f] || 0) + 1;
  }
  return `<div class="filters">
        <input type="search" id="fQ" placeholder="🔍 Nom, sport, pays…" value="${U.esc(sub.q || '')}" />
        <select id="fRar"><option value="ALL">Toutes raretés</option>${SM.RAR_ORDER.slice()
          .reverse()
          .map((r) => `<option value="${r}" ${rar === r ? 'selected' : ''}>${SM.RAR_ICON[r]} ${SM.RARITIES[r].label}</option>`)
          .join('')}</select>
        <select id="fSt">${[
          ['ALL', 'Tout'],
          ['OWN', 'Possédées'],
          ['MISS', 'Manquantes'],
          ['NEW', 'Nouvelles'],
          ['DUP', 'Doublons'],
          ['FIN', 'Finitions spéciales'],
        ]
          .map(([k, l]) => `<option value="${k}" ${st === k ? 'selected' : ''}>${l}</option>`)
          .join('')}</select>
        <select id="fFin"><option value="ALL">Toutes finitions</option>${SM.FIN_ORDER.filter((f) => f !== 'STANDARD')
          .slice()
          .reverse()
          .map((f) => {
            const n = finCount[f] || 0;
            return `<option value="${f}" ${fin === f ? 'selected' : ''}>✨ ${SM.FINISHES[f].label} (${n})</option>`;
          })
          .join('')}</select>
        <select id="fSort">${[
          ['rar', 'Tri : rareté'],
          ['ovr', 'Tri : note'],
          ['name', 'Tri : nom'],
        ]
          .map(([k, l]) => `<option value="${k}" ${sort === k ? 'selected' : ''}>${l}</option>`)
          .join('')}</select>
      </div>
      <p class="muted">${U.fmt(list.length)} carte${list.length > 1 ? 's' : ''}</p>
      ${grid(shown, fin !== 'ALL' ? fin : null)}
      ${list.length > shown.length ? `<button class="btn ghost wide" id="more">Afficher plus (${U.fmt(list.length - shown.length)} restantes)</button>` : ''}`;
}
ui.afterRender.coll = () => {
  const main = U.$('#main');
  const sub = ui.sub.coll || (ui.sub.coll = { view: 'sports' });
  U.$$('[data-view]', main).forEach(
    (b) =>
      (b.onclick = () => {
        ui.sub.coll = { view: b.dataset.view };
        ui.render();
      })
  );
  U.$$('[data-sport]', main).forEach(
    (b) =>
      (b.onclick = () => {
        ui.sub.coll = { view: 'sport', sport: b.dataset.sport };
        ui.render();
        window.scrollTo(0, 0);
      })
  );
  // un seul écouteur par grille (et non un par carte) : il couvre aussi les cartes ajoutées ensuite
  U.$$('.card-grid, .vit-row', main).forEach((g) =>
    g.addEventListener('click', (e) => {
      const c = e.target.closest('.cg-item .card, .vit-slot .card');
      if (c && g.contains(c)) ui.inspect(c.dataset.id);
    })
  );
  U.$$('[data-claimset]', main).forEach(
    (b) =>
      (b.onclick = () => {
        const sid = b.dataset.claimset;
        const got = SM.save.setRewards[sid] || 0;
        const t = SM.SET_TIERS[got];
        if (!t || SM.setProgress(sid).pct < t.p) return;
        SM.grant(t.r);
        SM.save.setRewards[sid] = got + 1;
        SM.addXP(60);
        SM.persist();
        SM.sfx.fanfare();
        SM.fx.confetti(['#fde68a', '#fff', SM.sportById[sid].c1]);
        ui.toast(`🏆 Palier ${t.p * 100}% ${SM.sportById[sid].name} : ${SM.rewardText(t.r)}`, 'gold');
        ui.render();
      })
  );
  const os = U.$('[data-open-sport]', main);
  if (os) os.onclick = () => SM.buyOrOpen('sport:' + os.dataset.openSport);
  if (sub.view === 'all') {
    const upd = (k, v) => {
      sub[k] = v;
      sub.page = 1;
      ui.render();
    };
    const q = U.$('#fQ');
    let tm;
    q.oninput = () => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        sub.q = q.value;
        sub.page = 1;
        const pos = q.selectionStart;
        ui.render();
        const nq = U.$('#fQ');
        nq.focus();
        try {
          nq.setSelectionRange(pos, pos);
        } catch (e) {}
      }, 250);
    };
    U.$('#fRar').onchange = (e) => upd('rar', e.target.value);
    U.$('#fSt').onchange = (e) => upd('st', e.target.value);
    U.$('#fSort').onchange = (e) => upd('sort', e.target.value);
    U.$('#fFin').onchange = (e) => upd('fin', e.target.value);
  }
  const m = U.$('#more');
  if (m)
    m.onclick = () => {
      const grids = U.$$('.card-grid', main);
      const g = grids[grids.length - 1];
      const page = sub.page || 1;
      if (!paged || !g) return;
      const next = paged.cards.slice(page * PAGE, (page + 1) * PAGE);
      sub.page = page + 1;
      g.insertAdjacentHTML('beforeend', gridItems(next, paged.fin));
      SM.hydrate(g);
      const left = paged.cards.length - sub.page * PAGE;
      if (left > 0) m.textContent = `Afficher plus (${U.fmt(left)} restantes)`;
      else m.style.display = 'none';
    };
};
