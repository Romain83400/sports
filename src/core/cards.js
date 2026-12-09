/* ======================= CONSTRUCTION DES CARTES ======================= */
import { SM } from './sm.js';
import { U } from './utils.js';

SM.sportById = {};
SM.SPORTS.forEach((s, i) => {
  s.idx = i;
  SM.sportById[s.id] = s;
});
const STAT_SKEW = {
  COMB: [0, 3, 1],
  ATH: [-1, 3, 0],
  PREC: [2, -4, 4],
  RAQ: [3, 0, 1],
  MOT: [2, -1, 3],
  EAU: [0, 2, 0],
  VELO: [-1, 3, 1],
  HIVER: [1, 1, 0],
  OUT: [0, 2, 2],
  ART: [3, 1, 0],
  COLL: [1, 1, 0],
};
function stats(ovr, key, cat) {
  const r = U.rng(U.hash(key));
  const sk = STAT_SKEW[cat] || [0, 0, 0];
  const f = (i) => U.clamp(Math.round(ovr + sk[i] + (r() * 10 - 5)), 50, 99);
  return { tec: f(0), phy: f(1), men: f(2) };
}
if (SM.ATHLETES_EXTRA)
  Object.keys(SM.ATHLETES_EXTRA).forEach((k) => {
    SM.ATHLETES_RAW[k] = SM.ATHLETES_RAW[k] ? SM.ATHLETES_RAW[k] + ';' + SM.ATHLETES_EXTRA[k] : SM.ATHLETES_EXTRA[k];
  });
if (SM.MOMENTS_EXTRA) SM.MOMENTS_RAW = SM.MOMENTS_RAW.concat(SM.MOMENTS_EXTRA);
SM.CARDS = [];
SM.cardById = {};
SM.cardsBySport = {};
const athleteKey = {};
SM.SPORTS.forEach((s) => {
  SM.cardsBySport[s.id] = [];
});
/* Athlètes importés de Wikidata (src/data/athletes/, générés par scripts/import-athletes.mjs) : ajoutés après les
   athlètes choisis à la main. Format : Nom|PAYS|NOTE|QID|titre Wikipédia (en)|F|année de naissance|suffixe d'id */
const RAW = { ...SM.ATHLETES_RAW };
if (SM.ATHLETES_WIKIDATA)
  Object.keys(SM.ATHLETES_WIKIDATA).forEach((k) => {
    if (SM.ATHLETES_WIKIDATA[k]) RAW[k] = RAW[k] ? RAW[k] + ';' + SM.ATHLETES_WIKIDATA[k] : SM.ATHLETES_WIKIDATA[k];
  });
Object.keys(RAW).forEach((sid) => {
  const sp = SM.sportById[sid];
  if (!sp) return;
  RAW[sid].split(';').forEach((entry) => {
    const [name, cc, o, qid, wiki, sex, born, suffix] = entry.split('|');
    const ovr = parseInt(o, 10);
    const id = `${sid}-${U.slug(name)}${suffix ? '-' + suffix : ''}`;
    if (SM.cardById[id]) return;
    const card = { id, name, cc, ovr, sport: sid, rarity: SM.rarityFromOvr(ovr), type: 'athlete', ...stats(ovr, id, sp.cat) };
    if (qid) {
      card.qid = qid;
      if (sex === 'F') card.female = true;
      if (born) card.born = +born;
      if (wiki && SM.WIKI && !SM.WIKI[id]) SM.WIKI[id] = wiki;
    }
    SM.CARDS.push(card);
    SM.cardById[id] = card;
    SM.cardsBySport[sid].push(card);
    athleteKey[name + '|' + sid] ||= card; /* un homonyme importé ne remplace pas l'athlète choisi à la main */
  });
});
SM.MOMENTS_RAW.forEach((m) => {
  const [title, athlete, sid, cc, place, text] = m;
  const base = athleteKey[athlete + '|' + sid];
  const ovr = Math.min(99, (base ? base.ovr : 95) + 2);
  const id = `moment-${U.slug(title)}`;
  const yr = (place.match(/(\d{4})(?!.*\d{4})/) || [])[1] || '';
  const card = {
    id,
    name: athlete,
    title,
    cc,
    ovr,
    sport: sid,
    rarity: 'MOMENT',
    type: 'moment',
    place,
    year: yr,
    text,
    baseId: base && base.id,
    query: (SM.MOMENT_QUERY || {})[title],
    mp: (SM.MOMENT_PHOTO || {})[title],
    ...stats(ovr, id, SM.sportById[sid].cat),
  };
  SM.CARDS.push(card);
  SM.cardById[id] = card;
});
SM.ICONS_RAW.forEach((m) => {
  const [athlete, sid, cc, text] = m;
  const base = athleteKey[athlete + '|' + sid];
  const id = `icone-${U.slug(athlete)}`;
  const card = {
    id,
    name: athlete,
    title: 'Icône',
    cc,
    ovr: 99,
    sport: sid,
    rarity: 'ICONE',
    type: 'icone',
    text,
    baseId: base && base.id,
    ...stats(99, id, SM.sportById[sid].cat),
  };
  card.tec = Math.max(card.tec, 95);
  card.phy = Math.max(card.phy, 93);
  card.men = Math.max(card.men, 96);
  SM.CARDS.push(card);
  SM.cardById[id] = card;
});
(SM.PEPITES_RAW || []).forEach((m) => {
  const [athlete, sid, text] = m;
  const base = athleteKey[athlete + '|' + sid];
  if (!base) return;
  const id = `pepite-${U.slug(athlete)}`;
  const ovr = Math.min(99, base.ovr + 4);
  const card = {
    id,
    name: athlete,
    title: 'Pépite',
    cc: base.cc,
    ovr,
    sport: sid,
    rarity: 'PEPITE',
    type: 'pepite',
    text,
    baseId: base.id,
    ...stats(ovr, id, SM.sportById[sid].cat),
  };
  SM.CARDS.push(card);
  SM.cardById[id] = card;
});
(SM.RIVALRIES_RAW || []).forEach((m) => {
  const [title, a, b, sid, text] = m;
  const A = athleteKey[a + '|' + sid],
    B = athleteKey[b + '|' + sid];
  if (!A || !B) return;
  const id = `rivalite-${U.slug(title)}`;
  const card = {
    id,
    name: `${a.split(' ').slice(-1)[0]} × ${b.split(' ').slice(-1)[0]}`,
    title,
    a,
    b,
    aId: A.id,
    bId: B.id,
    cc: A.cc,
    cc2: B.cc,
    ovr: 99,
    sport: sid,
    rarity: 'RIVALITE',
    type: 'rivalite',
    text,
    tec: Math.max(A.tec, B.tec),
    phy: Math.max(A.phy, B.phy),
    men: Math.max(A.men, B.men),
  };
  SM.CARDS.push(card);
  SM.cardById[id] = card;
});
/* Éditions limitées : 12 cartes par saison, disponibles uniquement pendant la saison */
SM.SEASON_LEN = 42 * 86400000;
SM.SEASON_EPOCH = Date.UTC(2026, 10, 30);
SM.SEASON_THEMES = [
  ["Légendes d'hiver", 'HIVER', '#38bdf8'],
  ['Rois du ring', 'COMB', '#ef4444'],
  ['Vitesse pure', 'MOT', '#f97316'],
  ["Esprit d'équipe", 'COLL', '#22c55e'],
  ['Grand Chelem', 'RAQ', '#eab308'],
  ['Record du monde', 'ATH', '#a855f7'],
  ['Grand large', 'EAU', '#06b6d4'],
  ['Maillot jaune', 'VELO', '#facc15'],
];
SM.seasonId = () => Math.max(0, Math.floor((Date.now() - SM.SEASON_EPOCH) / SM.SEASON_LEN));
SM.limitedBySeason = {};
for (let k = 0; k <= SM.seasonId(); k++) {
  const th = SM.SEASON_THEMES[k % SM.SEASON_THEMES.length];
  const r = U.rng(U.hash('ltd' + k));
  const pool = SM.CARDS.filter((c) => c.type === 'athlete' && SM.sportById[c.sport].cat === th[1])
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 40);
  const picked = U.shuffle(pool, r).slice(0, 12);
  SM.limitedBySeason[k] = picked.map((base, i) => {
    const id = `ltd-s${k + 1}-${U.slug(base.name)}`;
    const ovr = Math.min(99, base.ovr + 3);
    const card = {
      id,
      name: base.name,
      title: `Saison ${k + 1}`,
      cc: base.cc,
      ovr,
      sport: base.sport,
      rarity: 'LIMITEE',
      type: 'limited',
      season: k,
      seasonName: th[0],
      seasonColor: th[2],
      no: i + 1,
      baseId: base.id,
      tec: Math.min(99, base.tec + 3),
      phy: Math.min(99, base.phy + 3),
      men: Math.min(99, base.men + 3),
      text: `Édition limitée « ${th[0]} » : disponible uniquement pendant la saison ${k + 1}.`,
    };
    SM.CARDS.push(card);
    SM.cardById[id] = card;
    return card;
  });
}
SM.limitedNow = () => SM.limitedBySeason[SM.seasonId()] || [];
SM.pickLimited = () => {
  const L = SM.limitedNow();
  const miss = L.filter((c) => !SM.owned(c.id));
  return U.pick(miss.length && Math.random() < 0.4 ? miss : L);
};
SM.byRarity = {};
SM.RAR_ORDER.forEach((r) => {
  SM.byRarity[r] = SM.CARDS.filter((c) => c.rarity === r);
});
SM.SPECIALS = SM.CARDS.filter((c) => c.type !== 'athlete');
