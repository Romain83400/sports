/* ======================= DRAFT DU JOUR : règles (pur, sans écran) =======================
   Chaque jour, le même tirage pour tout le monde : 11 tours de 3 cartes, le joueur en garde une par tour.
   Score = somme des notes + liens : chaque paire de joueurs du même pays rapporte PAIR_COUNTRY,
   chaque paire du même sport PAIR_SPORT. Le tirage met en avant 3 sports et 3 pays du jour
   pour que les liens se construisent, au prix parfois d'une note plus basse. */
import { U } from '../../core/utils.js';

export const ROUNDS = 11;
export const PICKS_PER_ROUND = 3;
export const PAIR_COUNTRY = 3;
export const PAIR_SPORT = 2;
export const MIN_OVR = 76;
/* Paliers de note : à chaque tour, une star, un titulaire solide et un joueur de devoir, dans un ordre mélangé. */
export const TIERS = [
  [89, 99],
  [83, 88],
  [MIN_OVR, 82],
];
const FEATURED_SHARE = 0.6;
/* Plus haut score possible (11 × 99 + toutes les paires) : sert de garde-fou pour les scores reçus en ligne. */
export const MAX_SCORE = ROUNDS * 99 + ((ROUNDS * (ROUNDS - 1)) / 2) * (PAIR_COUNTRY + PAIR_SPORT);

const topKeys = (cards, key, min, n, r) => {
  const count = {};
  cards.forEach((c) => (count[c[key]] = (count[c[key]] || 0) + 1));
  const keys = Object.keys(count)
    .filter((k) => count[k] >= min)
    .sort();
  return U.shuffle(keys, r).slice(0, n);
};

/* Le tirage du jour. `athletes` : les cartes athlètes du jeu (toutes, filtrées ici). Même jour + mêmes cartes = même tirage. */
export function dayDraft(day, athletes) {
  const r = U.rng(U.hash('draft|' + day));
  const pool = athletes.filter((c) => c.ovr >= MIN_OVR).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const sports = topKeys(pool, 'sport', 40, 3, r);
  const countries = topKeys(pool, 'cc', 60, 3, r);
  const featured = (c) => sports.includes(c.sport) || countries.includes(c.cc);
  const used = new Set();
  const draw = (list) => {
    const free = list.filter((c) => !used.has(c.id));
    if (!free.length) return null;
    const c = U.pick(free, r);
    used.add(c.id);
    return c;
  };
  const rounds = [];
  for (let i = 0; i < ROUNDS; i++) {
    const tiers = U.shuffle(TIERS, r);
    rounds.push(
      tiers.map(([lo, hi]) => {
        const inTier = pool.filter((c) => c.ovr >= lo && c.ovr <= hi);
        const pref = r() < FEATURED_SHARE ? inTier.filter(featured) : null;
        return (pref && draw(pref)) || draw(inTier) || draw(pool);
      })
    );
  }
  return { day, sports, countries, rounds };
}

/* Score d'une équipe (liste de cartes). links : les liens qui rapportent, du plus fort au plus faible. */
export function draftScore(cards) {
  const base = cards.reduce((t, c) => t + c.ovr, 0);
  const links = [];
  [
    ['cc', PAIR_COUNTRY],
    ['sport', PAIR_SPORT],
  ].forEach(([key, per]) => {
    const count = {};
    cards.forEach((c) => (count[c[key]] = (count[c[key]] || 0) + 1));
    Object.keys(count).forEach((k) => {
      const n = count[k];
      if (n >= 2) links.push({ kind: key, key: k, n, pts: ((n * (n - 1)) / 2) * per });
    });
  });
  links.sort((a, b) => b.pts - a.pts || (a.key < b.key ? -1 : 1));
  const bonus = links.reduce((t, l) => t + l.pts, 0);
  return { base, bonus, total: base + bonus, links };
}

/* Meilleur score possible du jour : on essaie les 3^11 équipes (177 147), en comptant les paires au fil de l'eau. */
export function bestScore(rounds) {
  const cc = {},
    sp = {};
  let best = 0;
  const go = (i, acc) => {
    if (i === rounds.length) {
      if (acc > best) best = acc;
      return;
    }
    rounds[i].forEach((c) => {
      const gain = c.ovr + (cc[c.cc] || 0) * PAIR_COUNTRY + (sp[c.sport] || 0) * PAIR_SPORT;
      cc[c.cc] = (cc[c.cc] || 0) + 1;
      sp[c.sport] = (sp[c.sport] || 0) + 1;
      go(i + 1, acc + gain);
      cc[c.cc]--;
      sp[c.sport]--;
    });
  };
  go(0, 0);
  return best;
}

/* Étoiles et récompense selon la part du score parfait atteinte. */
export function draftStars(pct) {
  return pct >= 98 ? 3 : pct >= 92 ? 2 : pct >= 85 ? 1 : 0;
}
export function draftReward(pct) {
  return 80 + [0, 60, 140, 240][draftStars(pct)];
}

/* Un score reçu du serveur n'est affiché que s'il est plausible. */
export const validScore = (n) => Number.isInteger(n) && n >= 0 && n <= MAX_SCORE;
