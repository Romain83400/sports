/* ======================= SAUVEGARDE ======================= */
import { emit } from './bus.js';
import { SM } from './sm.js';
import { U } from './utils.js';
import { diag } from '../app/diag.js';

const SAVE_KEY = 'sportsmasters_v7';
SM.FREE_COOLDOWN = 30 * 60 * 1000;
SM.FREE_MAX = 3;
SM.defaultSave = () => ({
  v: 7,
  created: Date.now(),
  coins: 600,
  shards: 100,
  xp: 0,
  level: 1,
  packs: { classic: 2, premium: 1 },
  freeCharges: 1,
  lastFreeTick: Date.now(),
  daily: { last: '', streak: 0 },
  quests: { date: '', list: [], chest: false },
  wheel: { date: '', paidSpins: 0 },
  mini: { date: '', earned: 0 },
  draft: { date: '', picks: [], score: 0, sent: false, reward: 0, record: 0, played: 0 },
  pity: { epic: 0, leg: 0, special: 0 },
  coll: {}, // id -> { n: copies, fin: {FIN: count}, best: 'FIN', new: bool }
  vitrine: [],
  setRewards: {},
  ach: {},
  arena: { pts: 0, team: [] },
  market: { next: 0, items: [] },
  stats: { packs: 0, pulls: 0, arenaWins: 0, hlBest: 0, quizBest: 0, fusions: 0, recycled: 0, legPulls: 0, crafts: 0 },
  settings: {
    sound: true,
    vibrate: true,
    // effets réduits par défaut si le téléphone demande moins d'animations
    reduceFx: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
    photos: true,
    photosV: 2,
  },
  onboarded: false,
});
/* Brings an older or partial save up to the current format. Pure: no storage access.
   The format stays v7 so existing players keep their collections; add future steps here. */
export function migrateSave(p, defaults = SM.defaultSave, cardById = SM.cardById) {
  const d = defaults();
  const merged = Object.assign(d, p);
  ['daily', 'quests', 'wheel', 'mini', 'draft', 'pity', 'arena', 'market', 'stats', 'settings'].forEach((k) => {
    merged[k] = Object.assign(defaults()[k], p[k] || {});
  });
  merged.coll = merged.coll || {};
  Object.keys(merged.coll).forEach((id) => {
    const o = merged.coll[id];
    if (!cardById[id]) {
      delete merged.coll[id];
      return;
    }
    if (o.fin && o.fin.CHROME) {
      o.fin.REFRACTEUR = (o.fin.REFRACTEUR || 0) + o.fin.CHROME;
      delete o.fin.CHROME;
    }
    if (o.best === 'CHROME') o.best = 'REFRACTEUR';
  });
  if (merged.settings.photosV !== 2) {
    merged.settings.photos = true;
    merged.settings.photosV = 2;
  }
  return merged;
}
function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return SM.defaultSave();
    return migrateSave(JSON.parse(raw));
  } catch (e) {
    // Unreadable save: keep a copy instead of silently overwriting it on the next persist.
    if (raw)
      try {
        localStorage.setItem(SAVE_KEY + '_backup', raw);
      } catch (e2) {
        /* storage full */
      }
    return SM.defaultSave();
  }
}
SM.loadSave = load;
SM.save = load();
/* Écrire toute la sauvegarde prend du temps sur un petit téléphone, et une seule action (un booster) en
   demande une quinzaine. SM.persist() annonce le changement tout de suite mais n'écrit qu'une fois,
   au plus 300 ms après, et sans attendre quand l'appli passe en arrière-plan ou se ferme. */
const WRITE_MS = 300;
let dirty = false,
  timer = 0;
const writeSave = () => {
  clearTimeout(timer);
  timer = 0;
  if (!dirty) return;
  dirty = false;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(SM.save));
  } catch (e) {}
};
// Oublie une écriture en attente (la sauvegarde va être remplacée ou effacée).
const dropPendingSave = () => {
  dirty = false;
  clearTimeout(timer);
  timer = 0;
};
SM.flushSave = writeSave;
SM.hasPendingSave = () => dirty;
SM.dropPendingSave = dropPendingSave;
SM.persist = () => {
  dirty = true;
  if (!timer) timer = setTimeout(writeSave, WRITE_MS);
  emit('state:changed', { source: 'local' });
};
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') writeSave();
});
window.addEventListener('pagehide', writeSave);
// Replaces the save in memory (cloud save, another tab) without reloading the page.
// Modules that add their own fields at start-up register them with SM.onSaveReplaced.
const replacedHooks = [];
SM.onSaveReplaced = (f) => replacedHooks.push(f);
// source: 'cloud' (account save), 'tab' (another open tab: already stored, so not written again).
SM.replaceSave = (data, { source = 'cloud' } = {}) => {
  diag('replaceSave', { source, hadPending: dirty }, { now: true });
  SM.save = migrateSave(JSON.parse(JSON.stringify(data)));
  dropPendingSave();
  replacedHooks.forEach((f) => f());
  if (source !== 'tab')
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(SM.save));
    } catch (e) {}
  emit('state:changed', { source });
};
SM.resetSave = () => {
  diag('resetSave', {}, { now: true });
  dropPendingSave();
  localStorage.removeItem(SAVE_KEY);
  location.reload();
};
SM.SAVE_KEY = SAVE_KEY;

SM.owned = (id) => {
  const o = SM.save.coll[id];
  return o && o.n > 0 ? o : null;
};
SM.uniqueCount = () => Object.keys(SM.save.coll).filter((id) => SM.save.coll[id].n > 0).length;
SM.addCard = (card, fin = 'STANDARD') => {
  const c = SM.save.coll;
  let o = c[card.id];
  const isNew = !o || o.n <= 0;
  if (!o) o = c[card.id] = { n: 0, fin: {}, best: 'STANDARD', new: true };
  o.n++;
  o.fin[fin] = (o.fin[fin] || 0) + 1;
  if (SM.FINISHES[fin].rank > SM.FINISHES[o.best || 'STANDARD'].rank) o.best = fin;
  if (isNew) o.new = true;
  return isNew;
};
SM.cardValue = (card, fin) => Math.round(SM.RARITIES[card.rarity].score * SM.FINISHES[fin || 'STANDARD'].mult);
SM.collectionScore = () => {
  let s = 0;
  for (const id in SM.save.coll) {
    const o = SM.save.coll[id];
    if (o.n > 0) s += SM.cardValue(SM.cardById[id], o.best);
  }
  return s;
};

/* XP & niveaux */
SM.xpNeed = (lvl) => 150 + 50 * (lvl - 1);
SM.levelReward = (lvl) => {
  const r = { coins: 100 + 25 * lvl, packs: {} };
  if (lvl % 10 === 0) r.packs.legendes = 1;
  else if (lvl % 5 === 0) r.packs.premium = 1;
  else if (lvl % 3 === 0) r.packs.classic = 1;
  if (lvl % 4 === 0) r.shards = 50 + lvl * 5;
  return r;
};
SM.grant = (r) => {
  if (!r) return;
  if (r.coins) SM.save.coins += r.coins;
  if (r.shards) SM.save.shards += r.shards;
  if (r.packs)
    Object.keys(r.packs).forEach((k) => {
      SM.save.packs[k] = (SM.save.packs[k] || 0) + r.packs[k];
    });
  if (r.xp) SM.addXP(r.xp);
};
SM.rewardText = (r) => {
  const parts = [];
  if (r.coins) parts.push(`${U.fmt(r.coins)} 🪙`);
  if (r.shards) parts.push(`${U.fmt(r.shards)} 💎`);
  if (r.packs) Object.keys(r.packs).forEach((k) => parts.push(`${r.packs[k]}× ${SM.PACKS && SM.PACKS[k] ? SM.PACKS[k].name : k}`));
  if (r.xp) parts.push(`${r.xp} XP`);
  return parts.join(' + ');
};
SM.addXP = (n) => {
  SM.save.xp += n;
  while (SM.save.xp >= SM.xpNeed(SM.save.level)) {
    SM.save.xp -= SM.xpNeed(SM.save.level);
    SM.save.level++;
    const r = SM.levelReward(SM.save.level);
    SM.grant(r);
    setTimeout(() => SM.ui && SM.ui.levelUp(SM.save.level, r), 400);
  }
};
