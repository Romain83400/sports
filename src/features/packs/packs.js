/* SportsMasters v7 — boosters, tirages & scène d'ouverture */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { Scene } from './opening.js';

/* ======================= DÉFINITION DES BOOSTERS ======================= */
SM.PACKS = {
  free: {
    name: 'Booster gratuit',
    count: 3,
    cost: 0,
    boost: 1,
    special: 1,
    fin: 1,
    min: 0,
    emblem: '🎁',
    a: '#10b981',
    b: '#064e3b',
    tag: '3 cartes • toutes les 30 min',
  },
  classic: {
    name: 'Classique',
    count: 5,
    cost: 150,
    boost: 1,
    special: 1,
    fin: 1,
    min: 0,
    emblem: '⚡',
    a: '#2563eb',
    b: '#0b1a4a',
    tag: '5 cartes • tous sports',
  },
  france: {
    name: 'Bleu-Blanc-Rouge',
    count: 5,
    cost: 300,
    boost: 1.3,
    special: 1.5,
    fin: 1.2,
    min: 2,
    emblem: '🐓',
    a: '#1e3a8a',
    b: '#b91c1c',
    tag: '5 cartes 100 % françaises • 1 Rare+',
    filter: (c) => c.cc === 'FR',
  },
  premium: {
    name: 'Premium',
    count: 5,
    cost: 450,
    boost: 1.8,
    special: 1.8,
    fin: 1.6,
    min: 3,
    emblem: '💠',
    a: '#7c3aed',
    b: '#1e0b4a',
    tag: '5 cartes • 1 Épique+ garantie',
  },
  legendes: {
    name: 'Légendes',
    count: 5,
    cost: 1200,
    boost: 3,
    special: 3,
    fin: 2.5,
    min: 4,
    emblem: '👑',
    a: '#f59e0b',
    b: '#451a03',
    tag: '5 cartes • 1 Légendaire+ garantie',
  },
  prestige: {
    name: 'Prestige',
    count: 3,
    cost: 3000,
    boost: 5,
    special: 6,
    fin: 4,
    min: 4,
    all: true,
    emblem: '💎',
    a: '#0f172a',
    b: '#000000',
    accent: '#fde68a',
    tag: '3 cartes Légendaire+ • cartes spéciales ×6',
  },
};
// Boosters dynamiques : 3 sports du jour + catégorie de la semaine
const bigSports = SM.SPORTS.filter((s) => SM.cardsBySport[s.id].length >= 12);
SM.dailySports = () => {
  const r = U.rng(U.hash('sports' + U.today()));
  return U.shuffle(bigSports, r).slice(0, 3);
};
SM.weekCategory = () => {
  const keys = Object.keys(SM.CATEGORIES);
  const wk = Math.floor((Date.now() / 86400000 + 3) / 7);
  return keys[wk % keys.length];
};
SM.getPack = (id) => {
  if (SM.PACKS[id]) return SM.PACKS[id];
  if (id.startsWith('sport:')) {
    const sp = SM.sportById[id.slice(6)];
    if (!sp) return null;
    return {
      name: sp.name,
      count: 5,
      cost: 300,
      boost: 1.3,
      special: 2,
      fin: 1.2,
      min: 2,
      emblem: sp.icon,
      a: sp.c1,
      b: sp.c2,
      tag: '5 cartes 100 % ' + sp.name + ' • 1 Rare+',
      filter: (c) => c.sport === sp.id,
      sport: sp.id,
    };
  }
  if (id === 'ltd') {
    const k = SM.seasonId(),
      th = SM.SEASON_THEMES[k % SM.SEASON_THEMES.length];
    return {
      name: 'Édition limitée',
      count: 5,
      cost: 500,
      boost: 1.4,
      special: 1.5,
      fin: 1.5,
      min: 2,
      ltd: true,
      emblem: '⏳',
      a: th[2],
      b: '#0a0a0a',
      accent: '#fda4af',
      tag: `Saison ${k + 1} « ${th[0]} » • 1 carte Édition limitée garantie`,
      filter: (c) => c.type !== 'limited' && SM.sportById[c.sport].cat === th[1],
    };
  }
  if (id.startsWith('cat:')) {
    const k = id.slice(4),
      cat = SM.CATEGORIES[k];
    if (!cat) return null;
    return {
      name: cat.name,
      count: 5,
      cost: 280,
      boost: 1.3,
      special: 1.5,
      fin: 1.2,
      min: 2,
      emblem: cat.icon,
      a: '#0891b2',
      b: '#172554',
      tag: '5 cartes • thème de la semaine • 1 Rare+',
      filter: (c) => SM.sportById[c.sport].cat === k,
    };
  }
  return null;
};

/* ======================= TIRAGES ======================= */
function rollRarity(cfg, minRank = 0) {
  const keys = SM.RAR_ORDER.filter((k) => SM.RARITIES[k].rank >= minRank);
  const w = keys.map((k) => {
    const R = SM.RARITIES[k];
    let x = R.weight;
    if (R.rank >= 3) x *= cfg.boost;
    if (R.rank >= 6) x *= cfg.special;
    return x;
  });
  let t = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < keys.length; i++) {
    t -= w[i];
    if (t <= 0) return keys[i];
  }
  return keys[keys.length - 1];
}
function rollFinish(mult = 1) {
  const r = Math.random();
  let acc = 0;
  for (const f of ['NOIRE', 'AUTO', 'PRISME', 'GALAXIE', 'OR', 'REFRACTEUR', 'GLACE', 'HOLO']) {
    acc += SM.FINISHES[f].chance * mult;
    if (r < acc) return f;
  }
  return 'STANDARD';
}
SM.rollFinish = rollFinish;
/* Cartes d'un tirage rangées par rareté, dans leur ordre d'origine : le tirage est identique à un filtre
   sur toutes les cartes, mais on ne parcourt les 10 800 cartes qu'une fois par booster, pas une fois par carte. */
const rarityIndex = new WeakMap();
function byRarity(pool) {
  const hit = rarityIndex.get(pool);
  if (hit && hit.size === pool.length) return hit.idx;
  const idx = {};
  for (const c of pool) (idx[c.rarity] || (idx[c.rarity] = [])).push(c);
  rarityIndex.set(pool, { size: pool.length, idx });
  return idx;
}
function pickCard(rarity, pool) {
  const idx = byRarity(pool);
  let rk = SM.RARITIES[rarity].rank,
    cands = [];
  while (rk >= 0) {
    cands = idx[SM.RAR_ORDER[rk]] || [];
    if (cands.length) break;
    rk--;
  }
  if (!cands.length) cands = pool.length ? pool : SM.CARDS;
  if (Math.random() < 0.25) {
    const miss = cands.filter((c) => !SM.owned(c.id));
    if (miss.length) return U.pick(miss);
  }
  return U.pick(cands);
}
SM.pickCard = pickCard;

SM.generatePulls = (packId, forced) => {
  const cfg = SM.getPack(packId);
  const s = SM.save;
  const pool = cfg.filter ? SM.CARDS.filter(cfg.filter) : SM.CARDS;
  const pulls = [];
  s.pity.epic++;
  s.pity.leg++;
  s.pity.special++;
  for (let i = 0; i < cfg.count; i++) {
    const last = i === cfg.count - 1;
    let min = cfg.all ? cfg.min : 0;
    if (last) {
      if (s.pity.special >= 120) min = 6;
      else if (s.pity.leg >= 40) min = Math.max(min, 4);
      else if (s.pity.epic >= 10) min = Math.max(min, 3);
      min = Math.max(min, cfg.min);
    }
    let rar = rollRarity(cfg, min);
    if (forced === 'GOD') rar = U.pick(['MYTHIQUE', 'PEPITE', 'MOMENT', 'RIVALITE', 'ICONE']);
    else if (forced && last) rar = forced;
    let fin = rollFinish(cfg.fin);
    if (forced === 'GOD' && fin === 'STANDARD') fin = U.pick(['OR', 'PRISME', 'GALAXIE', 'AUTO', 'GLACE']);
    if (forcedFin && last) {
      fin = forcedFin;
      forcedFin = null;
    }
    let card = pickCard(rar, pool);
    if (cfg.ltd && last && SM.limitedNow().length) card = SM.pickLimited();
    const rk = SM.RARITIES[card.rarity].rank;
    if (rk >= 3) s.pity.epic = 0;
    if (rk >= 4) s.pity.leg = 0;
    if (rk >= 6) s.pity.special = 0;
    pulls.push({ card, fin });
  }
  // ordre de révélation : du moins rare au plus rare, pour garder le suspense
  pulls.sort(
    (a, b) =>
      SM.RARITIES[a.card.rarity].rank * 10 + SM.FINISHES[a.fin].rank - (SM.RARITIES[b.card.rarity].rank * 10 + SM.FINISHES[b.fin].rank)
  );
  pulls.forEach((p) => {
    p.isNew = SM.addCard(p.card, p.fin);
  });
  return pulls;
};

/* ======================= VISUEL DES BOOSTERS ======================= */
function zigzag(teeth = 18, depth = 2.2) {
  const pts = [];
  for (let i = 0; i <= teeth; i++) pts.push(`${((i / teeth) * 100).toFixed(2)}% ${i % 2 ? depth : 0}%`);
  for (let i = teeth; i >= 0; i--) pts.push(`${((i / teeth) * 100).toFixed(2)}% ${i % 2 ? 100 - depth : 100}%`);
  return `polygon(${pts.join(',')})`;
}
function tearLine(y = 15, teeth = 24, d = 1.6) {
  const top = ['0% 0%', '100% 0%'];
  const line = [];
  for (let i = teeth; i >= 0; i--) line.push(`${((i / teeth) * 100).toFixed(2)}% ${(y + (i % 2 ? d : -d)).toFixed(2)}%`);
  const topPoly = `polygon(${top.concat(line).join(',')})`;
  const botPoly = `polygon(${line.slice().reverse().concat(['100% 100%', '0% 100%']).join(',')})`;
  return { topPoly, botPoly };
}
SM.initPackStyles = () => {
  const t = tearLine();
  const st = document.createElement('style');
  st.textContent = `.pack-shape{clip-path:${zigzag()}}.pack-half.top{clip-path:${t.topPoly}}.pack-half.bot{clip-path:${t.botPoly}}`;
  document.head.appendChild(st);
};
SM.packHTML = (id, o = {}) => {
  const p = SM.getPack(id);
  if (!p) return '';
  const inner = `<div class="pack-shape" style="--pa:${p.a};--pb:${p.b};--pacc:${p.accent || '#fff'}">
        <div class="pack-foil"></div>
        <div class="pack-band top"><span>SPORTSMASTERS</span></div>
        <div class="pack-emblem"><span>${p.emblem}</span></div>
        <div class="pack-name">${U.esc(p.name)}</div>
        <div class="pack-count">${p.count} CARTES</div>
        <div class="pack-band bot"><span>${'★'.repeat(Math.min(5, 1 + Math.round(p.boost)))}</span></div>
        <div class="pack-shine"></div>
      </div>`;
  if (o.split)
    return `<div class="pack big ${o.cls || ''}" data-pack="${id}"><div class="pack-half top">${inner}</div><div class="pack-half bot">${inner}</div><div class="tear-glow"></div></div>`;
  return `<div class="pack ${o.cls || ''}" data-pack="${id}">${inner}</div>`;
};

/* ======================= ACHAT / OUVERTURE ======================= */
let forced = null;
let forcedFin = null;
SM.setForcedFin = (f) => {
  forcedFin = f;
};
SM.getForcedFin = () => forcedFin;
SM.setForced = (f) => {
  forced = f;
};
SM.getForced = () => forced;

SM.buyOrOpen = (id, mode) => {
  const s = SM.save,
    cfg = SM.getPack(id);
  if (!cfg) return;
  // Une ouverture déjà en cours (double clic, clic pendant l'animation) : rien n'est dépensé
  if (Scene.isBusy()) return;
  if (mode === 'inventory') {
    if (!s.packs[id]) return;
    s.packs[id]--;
    if (!s.packs[id]) delete s.packs[id];
  } else if (id === 'free') {
    if (s.freeCharges <= 0) return;
    s.freeCharges--;
  } else {
    if (s.coins < cfg.cost) {
      SM.sfx.bad();
      SM.ui.toast(`Il te manque ${U.fmt(cfg.cost - s.coins)} 🪙`);
      return;
    }
    s.coins -= cfg.cost;
  }
  const pulls = SM.generatePulls(id, forced);
  forced = null;
  if (SM.prefetchPhotos) SM.prefetchPhotos(pulls.map((p) => p.card));
  s.stats.packs++;
  s.stats.pulls += pulls.length;
  SM.addXP(id === 'prestige' ? 80 : id === 'legendes' ? 50 : id === 'premium' ? 25 : 12);
  SM.track('pack', 1, { id });
  if (id.startsWith('sport:')) SM.track('sportpack', 1);
  pulls.forEach((p) => {
    if (p.isNew) SM.track('new', 1);
    const rk = SM.RARITIES[p.card.rarity].rank;
    if (rk >= 2) SM.track('rare', 1);
    if (rk >= 3) SM.track('epic', 1);
    if (rk >= 4) s.stats.legPulls++;
  });
  SM.persist();
  SM.ui.refreshHUD();
  Scene.start(id, pulls, mode);
};
