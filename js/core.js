/* SportsMasters v7 — cœur : cartes, sauvegarde, audio, effets, rendu des cartes */
(function () {
  'use strict';
  const SM = window.SM;

  /* ======================= UTILITAIRES ======================= */
  const U = SM.U = {};
  U.hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  U.rng = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  U.pick = (arr, r = Math.random) => arr[Math.floor(r() * arr.length)];
  U.shuffle = (arr, r = Math.random) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  U.slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  U.fmt = (n) => Math.round(n).toLocaleString('fr-FR');
  U.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  U.daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
  U.$ = (sel, root = document) => root.querySelector(sel);
  U.$$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  U.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  U.initials = (name) => name.replace(/[.']/g, '').split(/[\s-]+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 3).toUpperCase();
  U.timeLeft = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    if (h >= 48) return `${Math.floor(h / 24)} j ${h % 24} h`;
    return h > 0 ? `${h}h ${String(m).padStart(2, '0')}min` : `${m}:${String(sec).padStart(2, '0')}`;
  };
  U.flag = (cc) => {
    const tags = { ENG: 'gbeng', SCO: 'gbsct', WAL: 'gbwls' };
    if (tags[cc]) return '\u{1F3F4}' + [...tags[cc]].map((c) => String.fromCodePoint(0xE0000 + c.charCodeAt(0))).join('') + '\u{E007F}';
    const code = cc === 'NIR' ? 'GB' : cc;
    return [...code].map((c) => String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65)).join('');
  };
  U.country = (cc) => (SM.COUNTRIES[cc] || [cc, '#334155', '#0f172a'])[0];
  U.vibrate = (p) => { if (SM.save && SM.save.settings.vibrate && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };

  /* ======================= RARETÉS & FINITIONS ======================= */
  SM.RARITIES = {
    COMMUNE:     { label: 'Commune',      short: 'C',  rank: 0, weight: 50,   recycle: 5,   craft: 40,   score: 1,   color: '#9ca3af', glow: '#cbd5e1' },
    PEU_COMMUNE: { label: 'Peu commune',  short: 'PC', rank: 1, weight: 27,   recycle: 10,  craft: 90,   score: 3,   color: '#22c55e', glow: '#4ade80' },
    RARE:        { label: 'Rare',         short: 'R',  rank: 2, weight: 13,   recycle: 20,  craft: 200,  score: 8,   color: '#3b82f6', glow: '#60a5fa' },
    EPIQUE:      { label: 'Épique',       short: 'É',  rank: 3, weight: 6.5,  recycle: 45,  craft: 450,  score: 20,  color: '#a855f7', glow: '#c084fc' },
    LEGENDAIRE:  { label: 'Légendaire',   short: 'L',  rank: 4, weight: 2.6,  recycle: 110, craft: 1100, score: 60,  color: '#f59e0b', glow: '#fcd34d' },
    MYTHIQUE:    { label: 'Mythique',     short: 'M',  rank: 5, weight: 0.6,  recycle: 300, craft: 3000, score: 180, color: '#ef4444', glow: '#fb7185' },
    PEPITE:      { label: 'Pépite',       short: 'P',  rank: 6, weight: 0.4,  recycle: 350, craft: 3500, score: 220, color: '#2dd4bf', glow: '#99f6e4' },
    MOMENT:      { label: 'Moment de légende', short: 'ML', rank: 7, weight: 0.25, recycle: 450, craft: 4500, score: 280, color: '#eab308', glow: '#fde68a' },
    RIVALITE:    { label: 'Rivalité',     short: 'RV', rank: 8, weight: 0.12, recycle: 600, craft: 6000, score: 380, color: '#f43f5e', glow: '#60a5fa' },
    ICONE:       { label: 'Icône',        short: 'IC', rank: 9, weight: 0.06, recycle: 900, craft: 9000, score: 550, color: '#e2e8f0', glow: '#ffffff' },
    LIMITEE:     { label: 'Édition limitée', short: 'EL', rank: 10, weight: 0, recycle: 500, craft: 5000, score: 320, color: '#f43f5e', glow: '#fda4af', limited: true }
  };
  SM.RAR_ORDER = Object.keys(SM.RARITIES).sort((a, b) => SM.RARITIES[a].rank - SM.RARITIES[b].rank);

  SM.FINISHES = {
    STANDARD:   { label: 'Standard',       rank: 0, chance: 0,      mult: 1,   bonus: 0 },
    HOLO:       { label: 'Holo',           rank: 1, chance: 0.10,   mult: 1.5, bonus: 1 },
    GLACE:      { label: 'Glace brisée',   rank: 2, chance: 0.05,   mult: 1.8, bonus: 2 },
    REFRACTEUR: { label: 'Réfracteur',     rank: 3, chance: 0.035,  mult: 2.2, bonus: 2 },
    OR:         { label: 'Or', serial: 50, rank: 4, chance: 0.015,  mult: 3,   bonus: 3 },
    GALAXIE:    { label: 'Galaxie',        rank: 5, chance: 0.01,   mult: 4,   bonus: 4 },
    PRISME:     { label: 'Prisme',         rank: 6, chance: 0.005,  mult: 5,   bonus: 4 },
    AUTO:       { label: 'Autographe',     rank: 7, chance: 0.004,  mult: 7,   bonus: 5 },
    NOIRE:      { label: 'Matière noire', serial: 1, rank: 8, chance: 0.0008, mult: 12, bonus: 6 }
  };
  SM.FIN_ORDER = ['STANDARD', 'HOLO', 'GLACE', 'REFRACTEUR', 'OR', 'GALAXIE', 'PRISME', 'AUTO', 'NOIRE'];

  SM.rarityFromOvr = (o) => o >= 97 ? 'MYTHIQUE' : o >= 94 ? 'LEGENDAIRE' : o >= 92 ? 'EPIQUE' : o >= 90 ? 'RARE' : o >= 87 ? 'PEU_COMMUNE' : 'COMMUNE';

  /* ======================= CONSTRUCTION DES CARTES ======================= */
  SM.sportById = {}; SM.SPORTS.forEach((s, i) => { s.idx = i; SM.sportById[s.id] = s; });
  const STAT_SKEW = { COMB: [0, 3, 1], ATH: [-1, 3, 0], PREC: [2, -4, 4], RAQ: [3, 0, 1], MOT: [2, -1, 3], EAU: [0, 2, 0], VELO: [-1, 3, 1], HIVER: [1, 1, 0], OUT: [0, 2, 2], ART: [3, 1, 0], COLL: [1, 1, 0] };
  function stats(ovr, key, cat) {
    const r = U.rng(U.hash(key)); const sk = STAT_SKEW[cat] || [0, 0, 0];
    const f = (i) => U.clamp(Math.round(ovr + sk[i] + (r() * 10 - 5)), 50, 99);
    return { tec: f(0), phy: f(1), men: f(2) };
  }
  if (SM.ATHLETES_EXTRA) Object.keys(SM.ATHLETES_EXTRA).forEach((k) => { SM.ATHLETES_RAW[k] = SM.ATHLETES_RAW[k] ? SM.ATHLETES_RAW[k] + ';' + SM.ATHLETES_EXTRA[k] : SM.ATHLETES_EXTRA[k]; });
  if (SM.MOMENTS_EXTRA) SM.MOMENTS_RAW = SM.MOMENTS_RAW.concat(SM.MOMENTS_EXTRA);
  SM.CARDS = []; SM.cardById = {}; SM.cardsBySport = {};
  const athleteKey = {};
  SM.SPORTS.forEach((s) => { SM.cardsBySport[s.id] = []; });
  Object.keys(SM.ATHLETES_RAW).forEach((sid) => {
    const sp = SM.sportById[sid];
    SM.ATHLETES_RAW[sid].split(';').forEach((entry) => {
      const [name, cc, o] = entry.split('|'); const ovr = parseInt(o, 10);
      const id = `${sid}-${U.slug(name)}`;
      if (SM.cardById[id]) return;
      const card = { id, name, cc, ovr, sport: sid, rarity: SM.rarityFromOvr(ovr), type: 'athlete', ...stats(ovr, id, sp.cat) };
      SM.CARDS.push(card); SM.cardById[id] = card; SM.cardsBySport[sid].push(card); athleteKey[name + '|' + sid] = card;
    });
  });
  SM.MOMENTS_RAW.forEach((m) => {
    const [title, athlete, sid, cc, place, text] = m; const base = athleteKey[athlete + '|' + sid];
    const ovr = Math.min(99, (base ? base.ovr : 95) + 2);
    const id = `moment-${U.slug(title)}`;
    const yr = (place.match(/(\d{4})(?!.*\d{4})/) || [])[1] || '';
    const card = { id, name: athlete, title, cc, ovr, sport: sid, rarity: 'MOMENT', type: 'moment', place, year: yr, text, baseId: base && base.id, query: (SM.MOMENT_QUERY || {})[title], mp: (SM.MOMENT_PHOTO || {})[title], ...stats(ovr, id, SM.sportById[sid].cat) };
    SM.CARDS.push(card); SM.cardById[id] = card;
  });
  SM.ICONS_RAW.forEach((m) => {
    const [athlete, sid, cc, text] = m; const base = athleteKey[athlete + '|' + sid];
    const id = `icone-${U.slug(athlete)}`;
    const card = { id, name: athlete, title: 'Icône', cc, ovr: 99, sport: sid, rarity: 'ICONE', type: 'icone', text, baseId: base && base.id, ...stats(99, id, SM.sportById[sid].cat) };
    card.tec = Math.max(card.tec, 95); card.phy = Math.max(card.phy, 93); card.men = Math.max(card.men, 96);
    SM.CARDS.push(card); SM.cardById[id] = card;
  });
  (SM.PEPITES_RAW || []).forEach((m) => {
    const [athlete, sid, text] = m; const base = athleteKey[athlete + '|' + sid]; if (!base) return;
    const id = `pepite-${U.slug(athlete)}`; const ovr = Math.min(99, base.ovr + 4);
    const card = { id, name: athlete, title: 'Pépite', cc: base.cc, ovr, sport: sid, rarity: 'PEPITE', type: 'pepite', text, baseId: base.id, ...stats(ovr, id, SM.sportById[sid].cat) };
    SM.CARDS.push(card); SM.cardById[id] = card;
  });
  (SM.RIVALRIES_RAW || []).forEach((m) => {
    const [title, a, b, sid, text] = m; const A = athleteKey[a + '|' + sid], B = athleteKey[b + '|' + sid]; if (!A || !B) return;
    const id = `rivalite-${U.slug(title)}`;
    const card = { id, name: `${a.split(' ').slice(-1)[0]} × ${b.split(' ').slice(-1)[0]}`, title, a, b, aId: A.id, bId: B.id, cc: A.cc, cc2: B.cc, ovr: 99, sport: sid, rarity: 'RIVALITE', type: 'rivalite', text,
      tec: Math.max(A.tec, B.tec), phy: Math.max(A.phy, B.phy), men: Math.max(A.men, B.men) };
    SM.CARDS.push(card); SM.cardById[id] = card;
  });
  /* Éditions limitées : 12 cartes par saison, disponibles uniquement pendant la saison */
  SM.SEASON_LEN = 42 * 86400000; SM.SEASON_EPOCH = Date.UTC(2026, 10, 30);
  SM.SEASON_THEMES = [['Légendes d\'hiver', 'HIVER', '#38bdf8'], ['Rois du ring', 'COMB', '#ef4444'], ['Vitesse pure', 'MOT', '#f97316'], ['Esprit d\'équipe', 'COLL', '#22c55e'], ['Grand Chelem', 'RAQ', '#eab308'], ['Record du monde', 'ATH', '#a855f7'], ['Grand large', 'EAU', '#06b6d4'], ['Maillot jaune', 'VELO', '#facc15']];
  SM.seasonId = () => Math.max(0, Math.floor((Date.now() - SM.SEASON_EPOCH) / SM.SEASON_LEN));
  SM.limitedBySeason = {};
  for (let k = 0; k <= SM.seasonId(); k++) {
    const th = SM.SEASON_THEMES[k % SM.SEASON_THEMES.length]; const r = U.rng(U.hash('ltd' + k));
    const pool = SM.CARDS.filter((c) => c.type === 'athlete' && SM.sportById[c.sport].cat === th[1]).sort((a, b) => b.ovr - a.ovr).slice(0, 40);
    const picked = U.shuffle(pool, r).slice(0, 12);
    SM.limitedBySeason[k] = picked.map((base, i) => {
      const id = `ltd-s${k + 1}-${U.slug(base.name)}`; const ovr = Math.min(99, base.ovr + 3);
      const card = { id, name: base.name, title: `Saison ${k + 1}`, cc: base.cc, ovr, sport: base.sport, rarity: 'LIMITEE', type: 'limited', season: k, seasonName: th[0], seasonColor: th[2], no: i + 1, baseId: base.id,
        tec: Math.min(99, base.tec + 3), phy: Math.min(99, base.phy + 3), men: Math.min(99, base.men + 3), text: `Édition limitée « ${th[0]} » : disponible uniquement pendant la saison ${k + 1}.` };
      SM.CARDS.push(card); SM.cardById[id] = card; return card;
    });
  }
  SM.limitedNow = () => SM.limitedBySeason[SM.seasonId()] || [];
  SM.pickLimited = () => { const L = SM.limitedNow(); const miss = L.filter((c) => !SM.owned(c.id)); return U.pick(miss.length && Math.random() < 0.4 ? miss : L); };
  SM.byRarity = {}; SM.RAR_ORDER.forEach((r) => { SM.byRarity[r] = SM.CARDS.filter((c) => c.rarity === r); });
  SM.SPECIALS = SM.CARDS.filter((c) => c.type !== 'athlete');

  /* ======================= SAUVEGARDE ======================= */
  const SAVE_KEY = 'sportsmasters_v7';
  SM.FREE_COOLDOWN = 30 * 60 * 1000; SM.FREE_MAX = 3;
  SM.defaultSave = () => ({
    v: 7, created: Date.now(), coins: 600, shards: 100, xp: 0, level: 1,
    packs: { classic: 2, premium: 1 },
    freeCharges: 1, lastFreeTick: Date.now(),
    daily: { last: '', streak: 0 },
    quests: { date: '', list: [], chest: false },
    wheel: { date: '', paidSpins: 0 },
    mini: { date: '', earned: 0 },
    pity: { epic: 0, leg: 0, special: 0 },
    coll: {}, // id -> { n: copies, fin: {FIN: count}, best: 'FIN', new: bool }
    vitrine: [], setRewards: {}, ach: {},
    arena: { pts: 0, team: [] },
    market: { next: 0, items: [] },
    stats: { packs: 0, pulls: 0, arenaWins: 0, hlBest: 0, quizBest: 0, fusions: 0, recycled: 0, legPulls: 0, crafts: 0 },
    settings: { sound: true, vibrate: true, reduceFx: false, photos: true, photosV: 2 },
    onboarded: false
  });
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY); if (!raw) return SM.defaultSave();
      const p = JSON.parse(raw); const d = SM.defaultSave();
      const merged = Object.assign(d, p);
      ['daily', 'quests', 'wheel', 'mini', 'pity', 'arena', 'market', 'stats', 'settings'].forEach((k) => { merged[k] = Object.assign(SM.defaultSave()[k], p[k] || {}); });
      Object.keys(merged.coll).forEach((id) => { const o = merged.coll[id]; if (!SM.cardById[id]) { delete merged.coll[id]; return; }
        if (o.fin && o.fin.CHROME) { o.fin.REFRACTEUR = (o.fin.REFRACTEUR || 0) + o.fin.CHROME; delete o.fin.CHROME; } if (o.best === 'CHROME') o.best = 'REFRACTEUR'; });
      if (merged.settings.photosV !== 2) { merged.settings.photos = true; merged.settings.photosV = 2; }
      return merged;
    } catch (e) { return SM.defaultSave(); }
  }
  SM.save = load();
  SM.persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SM.save)); } catch (e) {} };
  SM.resetSave = () => { localStorage.removeItem(SAVE_KEY); location.reload(); };
  SM.SAVE_KEY = SAVE_KEY;

  SM.owned = (id) => { const o = SM.save.coll[id]; return o && o.n > 0 ? o : null; };
  SM.uniqueCount = () => Object.keys(SM.save.coll).filter((id) => SM.save.coll[id].n > 0).length;
  SM.addCard = (card, fin = 'STANDARD') => {
    const c = SM.save.coll; let o = c[card.id]; const isNew = !o || o.n <= 0;
    if (!o) o = c[card.id] = { n: 0, fin: {}, best: 'STANDARD', new: true };
    o.n++; o.fin[fin] = (o.fin[fin] || 0) + 1;
    if (SM.FINISHES[fin].rank > SM.FINISHES[o.best || 'STANDARD'].rank) o.best = fin;
    if (isNew) o.new = true;
    return isNew;
  };
  SM.cardValue = (card, fin) => Math.round(SM.RARITIES[card.rarity].score * SM.FINISHES[fin || 'STANDARD'].mult);
  SM.collectionScore = () => { let s = 0; for (const id in SM.save.coll) { const o = SM.save.coll[id]; if (o.n > 0) s += SM.cardValue(SM.cardById[id], o.best); } return s; };

  /* XP & niveaux */
  SM.xpNeed = (lvl) => 150 + 50 * (lvl - 1);
  SM.levelReward = (lvl) => {
    const r = { coins: 100 + 25 * lvl, packs: {} };
    if (lvl % 10 === 0) r.packs.legendes = 1; else if (lvl % 5 === 0) r.packs.premium = 1; else if (lvl % 3 === 0) r.packs.classic = 1;
    if (lvl % 4 === 0) r.shards = 50 + lvl * 5;
    return r;
  };
  SM.grant = (r) => {
    if (!r) return;
    if (r.coins) SM.save.coins += r.coins;
    if (r.shards) SM.save.shards += r.shards;
    if (r.packs) Object.keys(r.packs).forEach((k) => { SM.save.packs[k] = (SM.save.packs[k] || 0) + r.packs[k]; });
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
      SM.save.xp -= SM.xpNeed(SM.save.level); SM.save.level++;
      const r = SM.levelReward(SM.save.level); SM.grant(r);
      setTimeout(() => SM.ui && SM.ui.levelUp(SM.save.level, r), 400);
    }
  };

  /* ======================= AUDIO SYNTHÉTIQUE ======================= */
  class Sound {
    constructor() { this.ctx = null; }
    get on() { return SM.save.settings.sound; }
    init() { if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) this.ctx = new AC(); } if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }
    tone(f, d = 0.12, type = 'triangle', v = 0.12, delay = 0, slide = 0) {
      if (!this.on) return; this.init(); if (!this.ctx) return;
      const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + d + 0.03);
    }
    noise(d = 0.3, v = 0.15, delay = 0, freq = 2000) {
      if (!this.on) return; this.init(); if (!this.ctx) return;
      const len = Math.floor(this.ctx.sampleRate * d), buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = v; src.buffer = buf;
      src.connect(f); f.connect(g); g.connect(this.ctx.destination); src.start(this.ctx.currentTime + delay);
    }
    click() { this.tone(900, 0.04, 'square', 0.04); }
    tear() { this.noise(0.35, 0.35, 0, 3200); this.noise(0.25, 0.2, 0.1, 1200); this.tone(220, 0.25, 'sawtooth', 0.05, 0.05, 2.5); }
    whoosh() { this.noise(0.25, 0.15, 0, 900); }
    flip(r) {
      const rk = SM.RARITIES[r] ? SM.RARITIES[r].rank : 0;
      const seqs = [[392], [440, 554], [440, 554, 659], [523, 659, 784, 1046], [523, 659, 784, 1046, 1318], [392, 523, 659, 784, 1046, 1318, 1568], [440, 554, 659, 880, 1108, 1318], [349, 440, 523, 698, 880, 1046, 1396], [330, 415, 494, 659, 831, 988, 1319], [392, 494, 587, 784, 988, 1175, 1568, 1976]]; const _old = [[392], [440, 554], [440, 554, 659], [523, 659, 784, 1046], [523, 659, 784, 1046, 1318], [392, 523, 659, 784, 1046, 1318, 1568], [349, 440, 523, 698, 880, 1046, 1396], [392, 494, 587, 784, 988, 1175, 1568, 1976]];
      (seqs[rk] || seqs[0]).forEach((f, i) => this.tone(f, 0.22 + rk * 0.05, rk >= 4 ? 'sine' : 'triangle', 0.09 + rk * 0.012, i * 0.06));
      if (rk >= 4) this.tone(65, 0.9, 'sine', 0.25, 0, 0.5);
    }
    rumble() { this.tone(55, 1.4, 'sawtooth', 0.08, 0, 1.8); this.noise(1.2, 0.08, 0, 200); }
    coin() { this.tone(988, 0.08, 'square', 0.05); this.tone(1319, 0.18, 'square', 0.05, 0.07); }
    good() { this.tone(523, 0.1, 'triangle', 0.12); this.tone(784, 0.2, 'triangle', 0.12, 0.08); }
    bad() { this.tone(196, 0.18, 'sawtooth', 0.08); this.tone(147, 0.25, 'sawtooth', 0.08, 0.1); }
    fanfare() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.12, i * 0.09)); }
  }
  SM.sfx = new Sound();

  /* ======================= EFFETS (particules, flash, secousse) ======================= */
  const FX = SM.fx = {};
  let cv, ctx, parts = [], running = false;
  FX.init = () => {
    cv = document.getElementById('fxCanvas'); ctx = cv.getContext('2d');
    const rs = () => { const dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    addEventListener('resize', rs); rs();
  };
  function loop() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= p.decay; if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.globalAlpha = Math.min(1, p.life * 1.5); ctx.fillStyle = p.color;
      if (p.shape === 'rect') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.s, -p.s * 0.45, p.s * 2, p.s * 0.9); ctx.restore(); }
      else if (p.shape === 'star') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath(); for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); ctx.moveTo(0, 0); ctx.lineTo(p.s * 0.35, p.s * 0.35); ctx.lineTo(0, p.s * 1.6); ctx.lineTo(-p.s * 0.35, p.s * 0.35); } ctx.fill(); ctx.restore(); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.s * p.life, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    if (parts.length) requestAnimationFrame(loop); else running = false;
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(loop); } }
  FX.burst = (x, y, colors, n = 60, o = {}) => {
    if (SM.save.settings.reduceFx) n = Math.ceil(n / 4);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (o.speed || 9) * (0.3 + Math.random());
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 2), g: o.g ?? 0.18, drag: 0.985, s: (o.size || 4) * (0.5 + Math.random()), color: colors[i % colors.length], life: 1, decay: 0.008 + Math.random() * 0.012, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, shape: o.shape || (Math.random() < 0.5 ? 'rect' : 'dot') });
    }
    kick();
  };
  FX.confetti = (colors) => { for (let k = 0; k < 2; k++) FX.burst(k ? innerWidth * 0.85 : innerWidth * 0.15, innerHeight * 0.75, colors, 70, { speed: 14, up: 9, g: 0.25, shape: 'rect' }); };
  FX.sparkles = (x, y, colors, n = 24) => FX.burst(x, y, colors, n, { speed: 5, up: 0.5, g: 0.02, size: 5, shape: 'star' });
  FX.flash = (color = '#fff', dur = 350) => {
    const f = document.getElementById('flash'); f.style.background = color; f.style.transition = 'none'; f.style.opacity = '0.95';
    requestAnimationFrame(() => { f.style.transition = `opacity ${dur}ms ease-out`; f.style.opacity = '0'; });
  };
  FX.shake = (el = document.body, cls = 'shake') => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 600); };

  /* ======================= MOTIFS SVG DES SPORTS ======================= */
  const W = 'stroke="rgba(255,255,255,.16)" fill="none" stroke-width="1.2"';
  const PATTERNS = {
    pitch: `<rect x="8" y="8" width="84" height="124" ${W}/><line x1="8" y1="70" x2="92" y2="70" ${W}/><circle cx="50" cy="70" r="14" ${W}/><rect x="28" y="8" width="44" height="20" ${W}/><rect x="28" y="112" width="44" height="20" ${W}/><circle cx="50" cy="70" r="1.6" fill="rgba(255,255,255,.25)"/>`,
    court: `<rect x="8" y="8" width="84" height="124" ${W}/><line x1="8" y1="70" x2="92" y2="70" ${W}/><circle cx="50" cy="70" r="12" ${W}/><rect x="34" y="8" width="32" height="34" ${W}/><path d="M18 8 Q18 62 50 62 Q82 62 82 8" ${W}/><rect x="34" y="98" width="32" height="34" ${W}/><path d="M18 132 Q18 78 50 78 Q82 78 82 132" ${W}/>`,
    tennis: `<rect x="12" y="8" width="76" height="124" ${W}/><line x1="22" y1="8" x2="22" y2="132" ${W}/><line x1="78" y1="8" x2="78" y2="132" ${W}/><line x1="4" y1="70" x2="96" y2="70" stroke="rgba(255,255,255,.3)" stroke-width="2"/><line x1="22" y1="40" x2="78" y2="40" ${W}/><line x1="22" y1="100" x2="78" y2="100" ${W}/><line x1="50" y1="40" x2="50" y2="100" ${W}/>`,
    net: `<line x1="0" y1="62" x2="100" y2="62" stroke="rgba(255,255,255,.3)" stroke-width="2"/>${Array.from({ length: 13 }, (_, i) => `<line x1="${i * 8 + 2}" y1="62" x2="${i * 8 + 2}" y2="80" ${W}/>`).join('')}<line x1="0" y1="71" x2="100" y2="71" ${W}/><line x1="0" y1="80" x2="100" y2="80" ${W}/><rect x="8" y="8" width="84" height="124" ${W}/>`,
    ice: `<rect x="8" y="8" width="84" height="124" rx="20" ${W}/><line x1="8" y1="70" x2="92" y2="70" stroke="rgba(239,68,68,.35)" stroke-width="2"/><line x1="8" y1="45" x2="92" y2="45" stroke="rgba(59,130,246,.35)" stroke-width="2"/><line x1="8" y1="95" x2="92" y2="95" stroke="rgba(59,130,246,.35)" stroke-width="2"/><circle cx="50" cy="70" r="11" ${W}/><circle cx="28" cy="25" r="8" ${W}/><circle cx="72" cy="25" r="8" ${W}/><circle cx="28" cy="115" r="8" ${W}/><circle cx="72" cy="115" r="8" ${W}/>`,
    diamond: `<path d="M50 118 L86 82 L50 46 L14 82 Z" ${W}/><path d="M50 118 L4 72 M50 118 L96 72" ${W}/><circle cx="50" cy="82" r="5" ${W}/><path d="M4 40 Q50 -10 96 40" ${W}/>`,
    ring: `<rect x="10" y="20" width="80" height="100" ${W}/><line x1="10" y1="40" x2="90" y2="40" stroke="rgba(255,255,255,.22)" stroke-width="2"/><line x1="10" y1="55" x2="90" y2="55" stroke="rgba(255,255,255,.22)" stroke-width="2"/><line x1="10" y1="70" x2="90" y2="70" stroke="rgba(255,255,255,.22)" stroke-width="2"/><circle cx="10" cy="20" r="3" fill="rgba(255,255,255,.3)"/><circle cx="90" cy="20" r="3" fill="rgba(255,255,255,.3)"/>`,
    cage: `<path d="M35 14 L65 14 L88 37 L88 103 L65 126 L35 126 L12 103 L12 37 Z" ${W}/>${Array.from({ length: 10 }, (_, i) => `<line x1="${i * 11}" y1="0" x2="${i * 11 + 30}" y2="140" stroke="rgba(255,255,255,.05)"/><line x1="${i * 11 + 30}" y1="0" x2="${i * 11}" y2="140" stroke="rgba(255,255,255,.05)"/>`).join('')}`,
    mat: `<rect x="10" y="22" width="80" height="80" ${W}/><rect x="20" y="32" width="60" height="60" ${W}/><circle cx="50" cy="62" r="12" ${W}/>`,
    piste: `<rect x="38" y="0" width="24" height="140" ${W}/><line x1="38" y1="70" x2="62" y2="70" ${W}/><line x1="38" y1="40" x2="62" y2="40" ${W}/><line x1="38" y1="100" x2="62" y2="100" ${W}/>`,
    circuit: `<path d="M20 120 C0 90 30 80 30 60 C30 30 10 30 20 15 C35 0 70 10 75 30 C80 50 60 60 70 80 C80 100 95 110 80 125 C65 140 35 140 20 120 Z" stroke="rgba(255,255,255,.2)" fill="none" stroke-width="4"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${i * 6 + 64}" y="4" width="3" height="3" fill="rgba(255,255,255,${i % 2 ? .1 : .35})"/><rect x="${i * 6 + 64}" y="7" width="3" height="3" fill="rgba(255,255,255,${i % 2 ? .35 : .1})"/>`).join('')}`,
    road: `<path d="M30 140 C30 100 70 95 70 70 C70 45 30 40 35 0" stroke="rgba(255,255,255,.14)" fill="none" stroke-width="16"/><path d="M30 140 C30 100 70 95 70 70 C70 45 30 40 35 0" stroke="rgba(255,255,255,.35)" fill="none" stroke-width="1" stroke-dasharray="5 6"/>`,
    track: Array.from({ length: 6 }, (_, i) => `<path d="M${-10 + i * 6} 140 L${-10 + i * 6} 60 A${60 - i * 6} ${60 - i * 6} 0 0 1 ${110 - i * 6} 60 L${110 - i * 6} 140" ${W}/>`).join(''),
    lanes: Array.from({ length: 6 }, (_, i) => `<line x1="${i * 16 + 10}" y1="0" x2="${i * 16 + 10}" y2="140" stroke="rgba(255,255,255,.18)" stroke-dasharray="3 3" stroke-width="1.5"/>`).join('') + `<line x1="0" y1="20" x2="100" y2="20" ${W}/>`,
    waves: Array.from({ length: 7 }, (_, i) => `<path d="M0 ${20 + i * 18} Q12.5 ${12 + i * 18} 25 ${20 + i * 18} T50 ${20 + i * 18} T75 ${20 + i * 18} T100 ${20 + i * 18}" ${W}/>`).join(''),
    peaks: `<path d="M0 110 L22 70 L34 86 L56 40 L72 66 L82 54 L100 84" stroke="rgba(255,255,255,.22)" fill="none" stroke-width="1.5"/><path d="M0 126 L18 100 L40 116 L62 84 L84 110 L100 96" ${W}/><path d="M50 48 L56 40 L61 48" stroke="rgba(255,255,255,.5)" fill="none"/>`,
    snow: Array.from({ length: 18 }, (_, i) => { const r = U.rng(i * 77 + 3); return `<circle cx="${(r() * 100).toFixed(1)}" cy="${(r() * 140).toFixed(1)}" r="${(r() * 1.6 + 0.4).toFixed(1)}" fill="rgba(255,255,255,.35)"/>`; }).join('') + `<path d="M0 120 L40 90 L100 130" ${W}/>`,
    rays: Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return `<line x1="50" y1="64" x2="${(50 + Math.cos(a) * 120).toFixed(1)}" y2="${(64 + Math.sin(a) * 120).toFixed(1)}" stroke="rgba(255,255,255,.07)" stroke-width="5"/>`; }).join(''),
    green: `<circle cx="64" cy="40" r="6" ${W}/><line x1="64" y1="40" x2="64" y2="14" stroke="rgba(255,255,255,.3)"/><path d="M64 14 L76 18 L64 22" fill="rgba(255,255,255,.25)"/>${Array.from({ length: 5 }, (_, i) => `<ellipse cx="60" cy="48" rx="${18 + i * 12}" ry="${10 + i * 8}" ${W}/>`).join('')}`,
    target: Array.from({ length: 6 }, (_, i) => `<circle cx="50" cy="62" r="${8 + i * 10}" ${W}/>`).join('') + `<line x1="50" y1="0" x2="50" y2="140" ${W}/><line x1="0" y1="62" x2="100" y2="62" ${W}/>`,
    checker: Array.from({ length: 70 }, (_, i) => { const x = i % 7, y = Math.floor(i / 7); return (x + y) % 2 ? `<rect x="${x * 15}" y="${y * 15}" width="15" height="15" fill="rgba(255,255,255,.05)"/>` : ''; }).join(''),
    gravel: Array.from({ length: 50 }, (_, i) => { const r = U.rng(i * 13 + 9); return `<circle cx="${(r() * 100).toFixed(1)}" cy="${(r() * 140).toFixed(1)}" r="${(r() * 1.4 + 0.3).toFixed(1)}" fill="rgba(255,255,255,.14)"/>`; }).join('') + `<circle cx="50" cy="60" r="5" stroke="rgba(255,255,255,.3)" fill="none"/><circle cx="66" cy="74" r="7" ${W}/><circle cx="36" cy="80" r="7" ${W}/>`,
    circuitboard: Array.from({ length: 12 }, (_, i) => { const r = U.rng(i * 31 + 5); const x = Math.round(r() * 90 + 5), y = Math.round(r() * 130 + 5), l = Math.round(r() * 30 + 10); return `<path d="M${x} ${y} h${l} v${l / 2}" ${W}/><circle cx="${x + l}" cy="${y + l / 2}" r="1.8" fill="rgba(255,255,255,.3)"/>`; }).join(''),
    grid: Array.from({ length: 10 }, (_, i) => `<line x1="${i * 11}" y1="0" x2="${i * 11}" y2="140" stroke="rgba(255,255,255,.06)"/><line x1="0" y1="${i * 15}" x2="100" y2="${i * 15}" stroke="rgba(255,255,255,.06)"/>`).join('')
  };
  SM.patternSVG = (sportId) => {
    const sp = SM.sportById[sportId];
    return `<svg class="cbg" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${PATTERNS[sp.pattern] || PATTERNS.grid}</svg>`;
  };

  /* Silhouette stylisée (pas de visage) aux couleurs du pays */
  SM.avatarSVG = (card) => {
    const col = SM.COUNTRIES[card.cc] || ['', '#475569', '#1e293b'];
    const rim = SM.RARITIES[card.rarity].glow;
    const gid = 'g' + U.hash(card.id).toString(36);
    const h = U.hash(card.name);
    const hair = ['M36 38 Q50 22 64 38 Q62 28 50 26 Q38 28 36 38Z', 'M35 40 Q36 24 50 24 Q64 24 65 40 Q60 31 50 31 Q40 31 35 40Z', 'M37 36 Q50 20 63 36 L63 33 Q50 24 37 33Z', ''][h % 4];
    const ini = U.initials(card.name);
    const stripe = h % 3;
    return `<svg class="cav" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id="${gid}j" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${col[1]}"/><stop offset="1" stop-color="${col[2]}"/></linearGradient>
        <radialGradient id="${gid}h" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#3b4256"/><stop offset="1" stop-color="#0b0e17"/></radialGradient>
      </defs>
      <path d="M8 100 C8 80 22 70 38 67 L62 67 C78 70 92 80 92 100 Z" fill="url(#${gid}j)" stroke="${rim}" stroke-opacity=".55" stroke-width="1.2"/>
      ${stripe === 0 ? `<path d="M30 69 L44 100 L56 100 L42 68Z" fill="${col[2]}" opacity=".55"/>` : stripe === 1 ? `<rect x="8" y="82" width="84" height="7" fill="${col[2]}" opacity=".5"/>` : `<path d="M50 67 L50 100" stroke="${col[2]}" stroke-width="10" opacity=".45"/>`}
      <path d="M42 66 Q50 76 58 66" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="3"/>
      <rect x="44" y="54" width="12" height="14" rx="5" fill="#141826"/>
      <ellipse cx="50" cy="42" rx="14.5" ry="17" fill="url(#${gid}h)" stroke="${rim}" stroke-opacity=".7" stroke-width="1.1"/>
      ${hair ? `<path d="${hair}" fill="#05070c" opacity=".85"/>` : ''}
    </svg>`;
  };

  /* ======================= RENDU D'UNE CARTE ======================= */
  const RAR_ICON = { COMMUNE: '●', PEU_COMMUNE: '◆', RARE: '★', EPIQUE: '✦', LEGENDAIRE: '✪', MYTHIQUE: '✹', PEPITE: '❖', MOMENT: '◈', RIVALITE: '⚔', ICONE: '♛', LIMITEE: '⏳' };
  SM.RAR_ICON = RAR_ICON;
  const photoImg = (card, key, cls = '') => `<img class="c-photo ${cls}" data-pk="${U.esc(key)}" data-cid="${card.id}" alt="" />`;
  SM.serialOf = (card, fin) => { const F = SM.FINISHES[fin]; if (!F || !F.serial) return ''; return F.serial === 1 ? '1/1' : `${(U.hash(card.id + fin) % F.serial) + 1}/${F.serial}`; };
  SM.cardHTML = (card, o = {}) => {
    const own = SM.save.coll[card.id];
    const locked = !!o.locked;
    const fin = o.fin || (own && own.n > 0 ? own.best : 'STANDARD') || 'STANDARD';
    const sp = SM.sportById[card.sport];
    const rar = SM.RARITIES[card.rarity];
    const fb = SM.FINISHES[fin].bonus;
    const ovr = Math.min(99, card.ovr + Math.floor(fb / 2));
    const st = { tec: Math.min(99, card.tec + fb), phy: Math.min(99, card.phy + fb), men: Math.min(99, card.men + fb) };
    const flag = card.type === 'rivalite' ? `${U.flag(card.cc)}${U.flag(card.cc2)}` : U.flag(card.cc);
    const cls = ['card', `r-${card.rarity}`, `f-${fin}`, `t-${card.type}`, locked ? 'locked' : '', o.cls || ''].join(' ');
    const photos = !locked && SM.save.settings.photos;
    const count = o.count && own && own.n > 1 ? `<span class="c-count">×${own.n}</span>` : '';
    const isNew = o.markNew && own && own.new ? '<span class="c-new">NEW</span>' : '';
    let art;
    if (card.type === 'moment') {
      art = `<div class="c-year">${card.year}</div><div class="c-ghost">${sp.icon}</div>${SM.avatarSVG(card)}${photos ? photoImg(card, 'M:' + card.id, 'wide') : ''}<div class="c-film"></div>`;
    } else if (card.type === 'icone') {
      art = `<div class="c-rays"></div><svg class="c-laurel" viewBox="0 0 100 100" aria-hidden="true">${laurel()}</svg>${SM.avatarSVG(card)}${photos ? photoImg(card, 'A:' + card.baseId) : ''}`;
    } else if (card.type === 'rivalite') {
      const A = SM.cardById[card.aId], B = SM.cardById[card.bId];
      art = `<div class="c-split"><div class="c-half l">${SM.avatarSVG(A)}${photos ? photoImg(A, 'A:' + A.id) : ''}</div><div class="c-half r">${SM.avatarSVG(B)}${photos ? photoImg(B, 'A:' + B.id) : ''}</div><div class="c-vs">VS</div></div>`;
    } else {
      const key = 'A:' + (card.baseId || card.id);
      art = `${card.type === 'limited' ? `<div class="c-ltd"><span>LTD</span><b>${String(card.no).padStart(2, '0')}/12</b></div>` : ''}${card.type === 'pepite' ? '<div class="c-spark"></div>' : ''}<div class="c-ghost">${sp.icon}</div>${SM.avatarSVG(card)}${photos ? photoImg(card, key) : ''}`;
    }
    const banners = { moment: 'MOMENT DE LÉGENDE', icone: 'ICÔNE', pepite: 'PÉPITE', rivalite: 'RIVALITÉ', limited: `ÉDITION LIMITÉE • S${(card.season || 0) + 1}` };
    const banner = banners[card.type] ? `<div class="c-banner">${banners[card.type]}</div>` : '';
    const title = (card.type === 'moment' || card.type === 'rivalite') && !o.hideName ? `<div class="c-title">${U.esc(card.title)}</div>` : '';
    const sub = card.type === 'moment' ? `${U.esc(card.place)}` : `${sp.icon} ${U.esc(sp.name)}`;
    const serial = !locked ? SM.serialOf(card, fin) : '';
    const signTxt = fin === 'AUTO' && !locked ? (card.type === 'rivalite' ? card.a.split(' ').slice(-1)[0] + ' & ' + card.b.split(' ').slice(-1)[0] : card.name) : '';
    const sign = signTxt ? `<div class="c-sign" style="--sfs:${Math.min(12.5, Math.max(7.5, 150 / signTxt.length)).toFixed(1)}cqw">${U.esc(signTxt)}</div>` : '';
    return `<div class="${cls}" data-id="${card.id}" style="--c1:${sp.c1};--c2:${sp.c2};--rc:${rar.color};--rg:${rar.glow}${card.seasonColor ? ';--sc:' + card.seasonColor : ''}">
      <div class="c-frame"><div class="c-inner">
        ${SM.patternSVG(card.sport)}
        <div class="c-art">${art}</div>
        <div class="c-tint"></div>
        <div class="c-top">
          <div class="c-ovr"><b>${locked ? '?' : ovr}</b><span class="c-flag">${flag}</span></div>
          <div class="c-gem" title="${rar.label}">${RAR_ICON[card.rarity]}</div>
        </div>
        ${count}${isNew}
        <div class="c-plate">${sign}
          ${banner}${title}
          <div class="c-name">${o.hideName ? '? ? ?' : U.esc(card.name)}</div>
          <div class="c-sub">${sub}</div>
          <div class="c-stats${fin !== 'STANDARD' && !locked ? ' has-fin' : ''}">${fin !== 'STANDARD' && !locked ? `<div class="c-fin">${SM.FINISHES[fin].label}</div>` : ''}<span><i>TEC</i>${locked ? '–' : st.tec}</span><span><i>PHY</i>${locked ? '–' : st.phy}</span><span><i>MEN</i>${locked ? '–' : st.men}</span></div>
        </div>
        <div class="c-foil"></div><div class="c-glare"></div>
      </div></div>
    </div>`;
  };
  function laurel() {
    let s = '';
    for (let side = -1; side <= 1; side += 2) for (let i = 0; i < 7; i++) {
      const a = (-100 + i * 24) * Math.PI / 180; const x = 50 + side * Math.cos(a) * 40, y = 52 + Math.sin(a) * -40;
      s += `<ellipse cx="${x.toFixed(1)}" cy="${(100 - y).toFixed(1)}" rx="3" ry="7" transform="rotate(${(side * (i * 24 - 10)).toFixed(0)} ${x.toFixed(1)} ${(100 - y).toFixed(1)})" fill="rgba(253,230,138,.55)"/>`;
    }
    return s;
  }

  /* ======================= PHOTOS (Wikipédia / Wikimedia Commons, chargées automatiquement) ======================= */
  const PHOTO_KEY = 'sm7_photos4', CUSTOM_KEY = 'sm7_photos_custom';
  let photoCache = {}, custom = {};
  try { photoCache = JSON.parse(localStorage.getItem(PHOTO_KEY) || '{}'); } catch (e) {}
  try { custom = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '{}'); } catch (e) {}
  const SPORT_EN = {
    foot: ['footballer|soccer|football', 'footballer'], basket: ['basketball', 'basketball'], rugby: ['rugby', 'rugby'], hand: ['handball', 'handball'], volley: ['volleyball', 'volleyball'],
    hockey: ['hockey', 'ice hockey'], nfl: ['football|quarterback|linebacker', 'American football'], baseball: ['baseball', 'baseball'], cricket: ['cricket', 'cricketer'],
    tennis: ['tennis', 'tennis'], badminton: ['badminton', 'badminton'], pingpong: ['table tennis', 'table tennis'], padel: ['padel', 'padel'], squash: ['squash', 'squash player'],
    boxe: ['box', 'boxer'], mma: ['martial|mma|fighter|ufc', 'mixed martial artist'], judo: ['judo', 'judoka'], escrime: ['fenc', 'fencer'], lutte: ['wrestl', 'wrestler'], tkd: ['taekwondo|karate', 'taekwondo'],
    f1: ['racing driver|formula', 'racing driver'], moto: ['motorcycle|rider|motocross|racer', 'motorcycle racer'], rallye: ['rally|driver|racing|racer', 'racing driver'],
    athle: ['athlete|sprinter|runner|jumper|thrower|hurdler|decathlete|vault|heptathlete|distance|track', 'athlete'], force: ['weightlift|strongman|powerlift', 'weightlifter'],
    trail: ['runner|ultra|trail|mountaineer|skier', 'ultrarunner'], tri: ['triathl', 'triathlete'], natation: ['swimmer', 'swimmer'], plongeon: ['diver', 'diver'], surf: ['surfer', 'surfer'],
    voile: ['sailor|yachts', 'sailor'], aviron: ['rower|canoe|kayak|slalom', 'rower'], velo: ['cyclist', 'cyclist'], vtt: ['cyclist|bmx|mountain bike|rider|trials', 'cyclist'],
    ski: ['skier|ski', 'alpine skier'], biathlon: ['biathl|skier', 'biathlete'], freestyle: ['snowboard|skier|jumper|freestyle', 'snowboarder'], patinage: ['skater|skating', 'skater'],
    escalade: ['climber|mountaineer', 'climber'], skate: ['skateboard|stunt|motocross|bmx', 'skateboarder'], equitation: ['equestrian|rider|jockey|dressage|jumper', 'equestrian'],
    gym: ['gymnast', 'gymnast'], golf: ['golfer', 'golfer'], tir: ['archer|shooter', 'archer'], flechettes: ['darts|snooker|pool|billiards', 'darts'], echecs: ['chess', 'chess'],
    petanque: ['pétanque|petanque|boules', 'pétanque'], esport: ['esports|player|gamer|professional|league|counter', 'esports player']
  };
  const BANNED = ['.svg', '.tif', '.webm', '.ogv', '.pdf', 'logo', 'icon', 'flag', 'map', 'diagram', 'chart', 'jersey', 'kit_', 'emblem', 'coat_of_arms', 'signature', 'pictogram', 'symbol', 'locator', 'silhouette'];
  const okPhoto = (u) => u && /\.(jpe?g|png|webp)/i.test(u) && !BANNED.some((b) => u.toLowerCase().includes(b));
  const STEPS = [20, 40, 60, 120, 250, 330, 500, 960, 1280, 1920];
  const big = (u, origW) => { const m = u.match(/\/(\d+)px-/); if (!m) return u; let w = origW >= 500 ? 500 : STEPS.filter((s) => s <= (+m[1])).pop() || 120; return u.replace(/\/(\d+)px-/, `/${w}px-`); };
  let okCount = 0, failCount = 0;
  SM.photosBlocked = false;
  async function getJSON(url) {
    try { const r = await fetch(url); okCount++; if (!r.ok) return null; return await r.json(); }
    catch (e) { failCount++; if (failCount >= 3 && okCount === 0 && !SM.photosBlocked) { SM.photosBlocked = true; SM.ui && SM.ui.photosBlocked && SM.ui.photosBlocked(); } return null; }
  }
  async function wikiExact(title, re, lang = 'en') {
    const d = await getJSON(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`);
    if (!d || d.type === 'disambiguation' || !d.thumbnail) return null;
    if (re && !re.test(((d.description || '') + ' ' + (d.extract || '').slice(0, 200)).toLowerCase())) return null;
    return okPhoto(d.thumbnail.source) ? big(d.thumbnail.source, d.originalimage && d.originalimage.width) : null;
  }
  async function wikiSearch(q, re) {
    const d = await getJSON(`https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=4&prop=pageimages|description&piprop=thumbnail&pithumbsize=500`);
    const pages = d && d.query ? Object.values(d.query.pages).sort((a, b) => a.index - b.index) : [];
    for (const p of pages) if (p.thumbnail && okPhoto(p.thumbnail.source) && (!re || re.test((p.description || '').toLowerCase()))) return big(p.thumbnail.source, p.thumbnail.width >= 500 ? 500 : 0);
    return null;
  }
  async function commons(q, limit = 8) {
    const d = await getJSON(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=${limit}&gsrsearch=${encodeURIComponent(q)}&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=500`);
    const pages = d && d.query ? Object.values(d.query.pages).sort((a, b) => a.index - b.index) : [];
    return pages.map((p) => p.imageinfo && p.imageinfo[0]).filter((i) => i && i.width >= 300 && okPhoto(i.thumburl || i.url)).map((i) => i.thumburl ? big(i.thumburl, i.width) : i.url);
  }
  async function athletePhoto(card) {
    const [re, kw] = SPORT_EN[card.sport] || ['', ''];
    const rx = re ? new RegExp(re) : null;
    const title = (SM.WIKI && SM.WIKI[card.id]) || card.name;
    return (await wikiExact(title, SM.WIKI && SM.WIKI[card.id] ? null : rx))
      || (await wikiSearch(`${card.name} ${kw}`, rx))
      || (await wikiExact(card.name, null, 'fr'))
      || (await commons(`${card.name} ${kw}`, 4))[0] || '';
  }
  /* ---- Moments : photo de l'événement, pas une photo quelconque de l'athlète ---- */
  const API = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=500';
  const toItem = (p) => { const i = p.imageinfo && p.imageinfo[0]; if (!i || !okPhoto(i.thumburl || i.url) || i.width < 300) return null; return { title: p.title, url: i.thumburl ? big(i.thumburl, i.width) : i.url, w: i.width, h: i.height }; };
  async function filesInfo(titles) {
    if (!titles || !titles.length) return [];
    const d = await getJSON(`${API}&titles=${encodeURIComponent(titles.map((t) => 'File:' + t).join('|'))}`);
    const pages = d && d.query ? Object.values(d.query.pages) : [];
    const norm = (t) => U.slug(t.replace(/^File:/, ''));
    const byT = {}; pages.forEach((p) => { const it = toItem(p); if (it) byT[norm(p.title)] = it; });
    return titles.map((t) => byT[norm(t)]).filter(Boolean);
  }
  async function catItems(cat) {
    const d = await getJSON(`${API}&generator=categorymembers&gcmtype=file&gcmlimit=200&gcmtitle=${encodeURIComponent('Category:' + cat)}`);
    return d && d.query ? Object.values(d.query.pages).map(toItem).filter(Boolean) : [];
  }
  async function searchItems(q, limit = 20) {
    const d = await getJSON(`${API}&generator=search&gsrnamespace=6&gsrlimit=${limit}&gsrsearch=${encodeURIComponent(q)}`);
    return d && d.query ? Object.values(d.query.pages).sort((a, b) => a.index - b.index).map(toItem).filter(Boolean) : [];
  }
  const KEYS = /troph|podium|gold|medal|celebr|final|champion|winner|copa|coupe|cup|victory|wins|record|ceremony|lift/;
  function momentScore(it, card) {
    const t = U.slug(it.title).replace(/-/g, ' ');
    const parts = U.slug(card.name).split('-'); const last = parts[parts.length - 1];
    let s = 0;
    if (last.length > 2 && t.includes(last)) s += 10;
    if (parts.length > 1 && t.includes(parts[0])) s += 2;
    if (card.year && t.includes(card.year)) s += 3;
    if (KEYS.test(t)) s += 2;
    if (/stamp|plaque|statue|museum|signature|autograph|poster|ticket|stadium exterior|mural|wax/.test(t)) s -= 8;
    if (it.w < 500) s -= 2;
    return s;
  }
  async function momentList(card, max = 12) {
    const spec = card.mp || {}; const out = []; const seen = new Set();
    const push = (it) => { if (it && !seen.has(it.url)) { seen.add(it.url); out.push(it); } };
    (await filesInfo(spec.f)).forEach(push);
    const last = U.slug(card.name).split('-').pop();
    for (const c of spec.c || []) {
      const items = await catItems(c);
      const athleteCat = U.slug(c).includes(last);
      items.map((it) => ({ it, s: momentScore(it, card) + (athleteCat ? 6 : 0) })).filter((x) => x.s >= 6 || athleteCat).sort((a, b) => b.s - a.s).forEach((x) => push(x.it));
      if (out.length >= max) break;
    }
    if (out.length < 3) {
      const q = card.query || `${card.name} ${card.year}`;
      (await searchItems(q)).map((it) => ({ it, s: momentScore(it, card) })).filter((x) => x.s >= 10).sort((a, b) => b.s - a.s).forEach((x) => push(x.it));
    }
    return out.slice(0, max);
  }
  /* Atelier photos : toutes les pistes pour un Moment, avec le nom du fichier Commons */
  SM.photoWorkshop = async (card, extra) => {
    const out = [], seen = new Set(); const push = (it) => { if (it && !seen.has(it.url)) { seen.add(it.url); out.push(it); } };
    if (extra) { (await searchItems(extra, 30)).forEach(push); return out; }
    (await momentList(card, 12)).forEach(push);
    const city = (card.place || '').split('•')[0].trim();
    const qs = [card.query, `${card.name} ${card.year}`, `${card.name} ${city} ${card.year}`, `${card.name} trophy`, card.name].filter(Boolean);
    for (const q of qs) { if (out.length >= 30) break; (await searchItems(q, 12)).forEach(push); }
    return out.slice(0, 30);
  };
  async function momentPhoto(card) {
    const list = await momentList(card, 1);
    if (list.length) return list[0].url;
    return card.baseId ? resolve('A:' + card.baseId) : '';
  }
  const inflight = {};
  function resolve(key) {
    if (photoCache[key] !== undefined) return Promise.resolve(photoCache[key]);
    if (inflight[key]) return inflight[key];
    inflight[key] = (async () => {
      const id = key.slice(2); const card = SM.cardById[id]; if (!card) return '';
      const url = key[0] === 'M' ? await momentPhoto(card) : await athletePhoto(card);
      if (!SM.photosBlocked) { photoCache[key] = url || ''; try { localStorage.setItem(PHOTO_KEY, JSON.stringify(photoCache)); } catch (e) {} }
      delete inflight[key];
      return url;
    })();
    return inflight[key];
  }
  SM.photoFor = (key) => custom[key] || photoCache[key] || '';
  /* File d'attente : 4 requêtes en parallèle maximum */
  const queue = []; let active = 0;
  function pump() {
    while (active < 4 && queue.length) {
      const img = queue.shift(); if (!img.isConnected) continue; active++;
      resolve(img.dataset.pk).then((u) => { if (u) setImg(img.dataset.pk, u); }).finally(() => { active--; pump(); });
    }
  }
  /* Recadrage manuel : position (x, y en %) et zoom, mémorisés par photo */
  const FRAME_KEY = 'sm7_photo_frames'; let frames = {};
  try { frames = JSON.parse(localStorage.getItem(FRAME_KEY) || '{}'); } catch (e) {}
  const applyFrame = (im, key) => { const f = frames[key] || (SM.autoFrame && SM.autoFrame(key, im.getAttribute('src') || SM.photoFor(key))); if (f) { im.style.objectPosition = `${f.x}% ${f.y}%`; im.style.transformOrigin = `${f.ox ?? f.x}% ${f.oy ?? f.y}%`; im.style.scale = String(f.z); } else { im.style.objectPosition = ''; im.style.transformOrigin = ''; im.style.scale = ''; } };
  SM.getFrame = (key) => frames[key] || null;
  SM.reframe = (key) => U.$$(`img.c-photo[data-pk="${CSS.escape(key)}"]`).forEach((im) => applyFrame(im, key));
  SM.setFrame = (key, f) => { if (f) frames[key] = f; else delete frames[key]; try { localStorage.setItem(FRAME_KEY, JSON.stringify(frames)); } catch (e) {} U.$$(`img.c-photo[data-pk="${CSS.escape(key)}"]`).forEach((im) => applyFrame(im, key)); };
  function setImg(key, url) {
    U.$$(`img.c-photo[data-pk="${CSS.escape(key)}"]`).forEach((im) => { applyFrame(im, key); if (im.getAttribute('src') !== url) { im.onload = () => { im.classList.add('ok'); im.closest('.c-art') && im.closest('.card').classList.add('has-photo'); applyFrame(im, key); if (SM.onPhotoLoad && !frames[key]) SM.onPhotoLoad(key, url); }; im.onerror = () => { im.classList.remove('ok'); if (photoCache[key] === url) { delete photoCache[key]; try { localStorage.setItem(PHOTO_KEY, JSON.stringify(photoCache)); } catch (e) {} } }; im.src = url; } });
  }
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); queue.push(e.target); pump(); } }), { rootMargin: '300px' }) : null;
  SM.hydrate = (root = document) => {
    if (!SM.save.settings.photos || SM.photosBlocked) return;
    U.$$('img.c-photo:not([src])', root).forEach((img) => {
      const k = img.dataset.pk; const u = SM.photoFor(k);
      if (u) setImg(k, u); else if (photoCache[k] === '') return; else if (io) io.observe(img); else { queue.push(img); pump(); }
    });
  };
  SM.prefetchPhotos = (cards) => cards.forEach((c) => { const k = c.type === 'moment' ? 'M:' + c.id : 'A:' + (c.baseId || c.id); if (c.type !== 'rivalite' && photoCache[k] === undefined) resolve(k); });
  /* Choix manuel d'une photo (fiche carte) */
  SM.photoCandidates = async (card) => {
    const seen = new Set(), out = []; const add = (u) => { if (u && !seen.has(u)) { seen.add(u); out.push(u); } };
    const kw = (SPORT_EN[card.sport] || ['', ''])[1];
    if (card.type === 'moment') { (await momentList(card, 16)).forEach((it) => add(it.url)); }
    add(await resolve('A:' + (card.baseId || card.id)));
    (await commons(`${card.name} ${kw}`, 8)).forEach(add); (await commons(card.name, 8)).forEach(add);
    return out.slice(0, 18);
  };
  SM.photoKeyOf = (card) => card.type === 'moment' ? 'M:' + card.id : 'A:' + (card.baseId || card.id);
  SM.setCustomPhoto = (card, url) => { const k = SM.photoKeyOf(card); if (url) custom[k] = url; else delete custom[k]; SM.setFrame(k, null); if (!url) url = photoCache[k] || ''; try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(custom)); } catch (e) { if (url && url.startsWith('data:')) { delete custom[k]; throw e; } } if (url) setImg(k, url); };
  SM.clearPhotoCache = () => { photoCache = {}; try { localStorage.removeItem(PHOTO_KEY); } catch (e) {} };

  /* Inclinaison 3D + reflets */
  SM.bindTilt = () => {
    const move = (e) => {
      const card = e.target.closest && e.target.closest('.card.tilt, .tilt-zone .card'); if (!card) return;
      const r = card.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', `${px * 100}%`); card.style.setProperty('--my', `${py * 100}%`);
      card.style.setProperty('--rx', `${(0.5 - py) * 22}deg`); card.style.setProperty('--ry', `${(px - 0.5) * 22}deg`);
      card.classList.add('tilting');
    };
    document.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerout', (e) => { const c = e.target.closest && e.target.closest('.card'); if (c && !c.contains(e.relatedTarget)) { c.classList.remove('tilting'); c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); } });
    window.addEventListener('deviceorientation', (e) => {
      if (e.gamma == null) return; const big = U.$('#fullcard .fc-face:not(.hidden) .card, #fullcard .card, #inspector .card, #walkout .card'); if (!big) return;
      const ry = U.clamp(e.gamma, -30, 30) * 0.7, rx = U.clamp(e.beta - 45, -30, 30) * -0.6;
      big.style.setProperty('--rx', `${rx}deg`); big.style.setProperty('--ry', `${ry}deg`);
      big.style.setProperty('--mx', `${50 + ry * 2}%`); big.style.setProperty('--my', `${50 - rx * 2}%`); big.classList.add('tilting');
    });
  };
})();
