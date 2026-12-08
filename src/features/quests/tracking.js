/* ======================= SUIVI (quêtes & succès) ======================= */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { M } from '../modes.js';
import { ui } from '../../ui/ui.js';

export const QUEST_POOL = [
  { id: 'pack3', ev: 'pack', n: 3, label: 'Ouvre 3 boosters', r: { coins: 200 } },
  { id: 'pack6', ev: 'pack', n: 6, label: 'Ouvre 6 boosters', r: { coins: 350 } },
  { id: 'new5', ev: 'new', n: 5, label: 'Obtiens 5 nouvelles cartes', r: { coins: 250 } },
  { id: 'new12', ev: 'new', n: 12, label: 'Obtiens 12 nouvelles cartes', r: { shards: 120 } },
  { id: 'rare3', ev: 'rare', n: 3, label: 'Obtiens 3 cartes Rare ou mieux', r: { coins: 250 } },
  { id: 'epic1', ev: 'epic', n: 1, label: 'Obtiens une carte Épique ou mieux', r: { shards: 100 } },
  { id: 'arena2', ev: 'arena', n: 2, label: "Gagne 2 matchs d'Arène", r: { coins: 300 } },
  { id: 'hl5', ev: 'hl', n: 5, label: 'Fais une série de 5 au Plus ou Moins', r: { coins: 250 } },
  { id: 'quiz3', ev: 'quiz', n: 3, label: 'Trouve 3 athlètes au Qui suis-je ?', r: { coins: 250 } },
  { id: 'rec5', ev: 'recycle', n: 5, label: 'Recycle 5 doublons', r: { shards: 80 } },
  { id: 'wheel', ev: 'wheel', n: 1, label: 'Fais tourner la roue', r: { coins: 150 } },
  { id: 'fusion', ev: 'fusion', n: 1, label: 'Réalise une fusion à la Forge', r: { shards: 100 } },
  { id: 'sportpk', ev: 'sportpack', n: 1, label: 'Ouvre un booster Sport du jour', r: { coins: 200 } },
];
M.ensureQuests = () => {
  const q = SM.save.quests;
  if (q.date === U.today()) return;
  const r = U.rng(U.hash('q' + U.today() + SM.save.created));
  const picked = [];
  const evs = new Set();
  U.shuffle(QUEST_POOL, r).forEach((d) => {
    if (picked.length < 3 && !evs.has(d.ev)) {
      picked.push(d);
      evs.add(d.ev);
    }
  });
  q.date = U.today();
  q.list = picked.map((d) => ({ id: d.id, p: 0, claimed: false }));
  q.chest = false;
  SM.persist();
};
M.questsReady = () => {
  M.ensureQuests();
  const q = SM.save.quests;
  let n = q.list.filter((x) => {
    const d = QUEST_POOL.find((k) => k.id === x.id);
    return d && !x.claimed && x.p >= d.n;
  }).length;
  if (!q.chest && q.list.length && q.list.every((x) => x.claimed)) n++;
  return n + M.achReady();
};
SM.track = (ev, n = 1) => {
  M.ensureQuests();
  SM.save.quests.list.forEach((x) => {
    const d = QUEST_POOL.find((k) => k.id === x.id);
    if (!d || d.ev !== ev || x.claimed) return;
    const before = x.p;
    x.p = d.ev === 'hl' ? Math.max(x.p, n) : x.p + n;
    if (before < d.n && x.p >= d.n) setTimeout(() => ui.toast(`🎯 Défi terminé : ${d.label}`, 'green'), 600);
  });
  if (ev === 'fusion') SM.save.stats.fusions += n;
  SM.persist();
};

/* Succès à paliers */
export const ACH = [
  {
    id: 'packs',
    label: 'Ouvrir {t} boosters',
    get: () => SM.save.stats.packs,
    t: [10, 50, 150, 400],
    r: (i) => ({ coins: [300, 800, 2000, 5000][i], packs: i >= 2 ? { premium: i - 1 } : undefined }),
  },
  {
    id: 'uniq',
    label: 'Posséder {t} cartes différentes',
    get: () => SM.uniqueCount(),
    t: [50, 200, 500, 1000, SM.CARDS.length],
    r: (i) => ({ shards: [150, 400, 1000, 2500, 10000][i], packs: { [['classic', 'premium', 'legendes', 'legendes', 'prestige'][i]]: 1 } }),
  },
  {
    id: 'leg',
    label: 'Posséder {t} cartes Légendaire ou mieux',
    get: () => Object.keys(SM.save.coll).filter((id) => SM.owned(id) && SM.RARITIES[SM.cardById[id].rarity].rank >= 4).length,
    t: [1, 10, 40, 100],
    r: (i) => ({ coins: [400, 1000, 2500, 6000][i] }),
  },
  {
    id: 'spe',
    label: 'Posséder {t} Moments ou Icônes',
    get: () => SM.SPECIALS.filter((c) => SM.owned(c.id)).length,
    t: [1, 5, 20, 60],
    r: (i) => ({ shards: [200, 600, 1500, 5000][i] }),
  },
  {
    id: 'sets',
    label: 'Compléter {t} sport(s) à 100 %',
    get: () => SM.SPORTS.filter((s) => SM.setProgress(s.id).pct >= 1).length,
    t: [1, 5, 15, 49],
    r: (i) => ({ packs: { [['premium', 'legendes', 'prestige', 'prestige'][i]]: i + 1 } }),
  },
  {
    id: 'fin',
    label: 'Posséder {t} cartes à finition spéciale',
    get: () => Object.values(SM.save.coll).filter((o) => o.n > 0 && o.best !== 'STANDARD').length,
    t: [5, 25, 80, 200],
    r: (i) => ({ shards: [150, 500, 1200, 3000][i] }),
  },
  {
    id: 'arena',
    label: "Gagner {t} matchs d'Arène",
    get: () => SM.save.stats.arenaWins,
    t: [3, 15, 50, 150],
    r: (i) => ({ coins: [300, 800, 2000, 5000][i] }),
  },
  {
    id: 'fus',
    label: 'Réaliser {t} fusions',
    get: () => SM.save.stats.fusions,
    t: [1, 10, 40],
    r: (i) => ({ shards: [100, 400, 1200][i] }),
  },
];
M.achReady = () =>
  ACH.filter((a) => {
    const lv = SM.save.ach[a.id] || 0;
    return lv < a.t.length && a.get() >= a.t[lv];
  }).length;
