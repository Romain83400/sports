/* ======================= RARETÉS & FINITIONS ======================= */
import { SM } from './sm.js';

SM.RARITIES = {
  COMMUNE: { label: 'Commune', short: 'C', rank: 0, weight: 50, recycle: 5, craft: 40, score: 1, color: '#9ca3af', glow: '#cbd5e1' },
  PEU_COMMUNE: {
    label: 'Peu commune',
    short: 'PC',
    rank: 1,
    weight: 27,
    recycle: 10,
    craft: 90,
    score: 3,
    color: '#22c55e',
    glow: '#4ade80',
  },
  RARE: { label: 'Rare', short: 'R', rank: 2, weight: 13, recycle: 20, craft: 200, score: 8, color: '#3b82f6', glow: '#60a5fa' },
  EPIQUE: { label: 'Épique', short: 'É', rank: 3, weight: 6.5, recycle: 45, craft: 450, score: 20, color: '#a855f7', glow: '#c084fc' },
  LEGENDAIRE: {
    label: 'Légendaire',
    short: 'L',
    rank: 4,
    weight: 2.6,
    recycle: 110,
    craft: 1100,
    score: 60,
    color: '#f59e0b',
    glow: '#fcd34d',
  },
  MYTHIQUE: {
    label: 'Mythique',
    short: 'M',
    rank: 5,
    weight: 0.6,
    recycle: 300,
    craft: 3000,
    score: 180,
    color: '#ef4444',
    glow: '#fb7185',
  },
  PEPITE: { label: 'Pépite', short: 'P', rank: 6, weight: 0.4, recycle: 350, craft: 3500, score: 220, color: '#2dd4bf', glow: '#99f6e4' },
  MOMENT: {
    label: 'Moment de légende',
    short: 'ML',
    rank: 7,
    weight: 0.25,
    recycle: 450,
    craft: 4500,
    score: 280,
    color: '#eab308',
    glow: '#fde68a',
  },
  RIVALITE: {
    label: 'Rivalité',
    short: 'RV',
    rank: 8,
    weight: 0.12,
    recycle: 600,
    craft: 6000,
    score: 380,
    color: '#f43f5e',
    glow: '#60a5fa',
  },
  ICONE: { label: 'Icône', short: 'IC', rank: 9, weight: 0.06, recycle: 900, craft: 9000, score: 550, color: '#e2e8f0', glow: '#ffffff' },
  LIMITEE: {
    label: 'Édition limitée',
    short: 'EL',
    rank: 10,
    weight: 0,
    recycle: 500,
    craft: 5000,
    score: 320,
    color: '#f43f5e',
    glow: '#fda4af',
    limited: true,
  },
};
SM.RAR_ORDER = Object.keys(SM.RARITIES).sort((a, b) => SM.RARITIES[a].rank - SM.RARITIES[b].rank);

SM.FINISHES = {
  STANDARD: { label: 'Standard', rank: 0, chance: 0, mult: 1, bonus: 0 },
  HOLO: { label: 'Holo', rank: 1, chance: 0.1, mult: 1.5, bonus: 1 },
  GLACE: { label: 'Glace brisée', rank: 2, chance: 0.05, mult: 1.8, bonus: 2 },
  REFRACTEUR: { label: 'Réfracteur', rank: 3, chance: 0.035, mult: 2.2, bonus: 2 },
  OR: { label: 'Or', serial: 50, rank: 4, chance: 0.015, mult: 3, bonus: 3 },
  GALAXIE: { label: 'Galaxie', rank: 5, chance: 0.01, mult: 4, bonus: 4 },
  PRISME: { label: 'Prisme', rank: 6, chance: 0.005, mult: 5, bonus: 4 },
  AUTO: { label: 'Autographe', rank: 7, chance: 0.004, mult: 7, bonus: 5 },
  NOIRE: { label: 'Matière noire', serial: 1, rank: 8, chance: 0.0008, mult: 12, bonus: 6 },
};
SM.FIN_ORDER = ['STANDARD', 'HOLO', 'GLACE', 'REFRACTEUR', 'OR', 'GALAXIE', 'PRISME', 'AUTO', 'NOIRE'];

SM.rarityFromOvr = (o) =>
  o >= 97 ? 'MYTHIQUE' : o >= 94 ? 'LEGENDAIRE' : o >= 92 ? 'EPIQUE' : o >= 90 ? 'RARE' : o >= 87 ? 'PEU_COMMUNE' : 'COMMUNE';
