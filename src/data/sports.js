/* SportsMasters — sports, catégories & pays
   Aucune marque ni logo officiel : seulement des noms de sports et de pays. */

export const CATEGORIES = {
  COLL:  { name: 'Sports collectifs',      icon: '🤝' },
  RAQ:   { name: 'Sports de raquette',     icon: '🎾' },
  COMB:  { name: 'Sports de combat',       icon: '🥊' },
  MOT:   { name: 'Sports mécaniques',      icon: '🏁' },
  ATH:   { name: 'Athlétisme & force',     icon: '🏃' },
  EAU:   { name: 'Aquatique & nautique',   icon: '🌊' },
  VELO:  { name: 'Cyclisme',               icon: '🚴' },
  HIVER: { name: 'Sports d\'hiver',        icon: '❄️' },
  OUT:   { name: 'Outdoor & glisse',       icon: '🏔️' },
  ART:   { name: 'Gym & artistique',       icon: '🤸' },
  PREC:  { name: 'Précision & esprit',     icon: '🎯' }
};

/* pattern = motif SVG d'arrière-plan de la carte */
export const SPORTS = [
  { id: 'foot',    name: 'Football',               icon: '⚽', cat: 'COLL', c1: '#0f9d58', c2: '#053d24', pattern: 'pitch' },
  { id: 'basket',  name: 'Basketball',             icon: '🏀', cat: 'COLL', c1: '#f97316', c2: '#5a1e04', pattern: 'court' },
  { id: 'rugby',   name: 'Rugby',                  icon: '🏉', cat: 'COLL', c1: '#7c3aed', c2: '#2a0f57', pattern: 'pitch' },
  { id: 'hand',    name: 'Handball',               icon: '🤾', cat: 'COLL', c1: '#2563eb', c2: '#0b1f55', pattern: 'court' },
  { id: 'volley',  name: 'Volley-ball',            icon: '🏐', cat: 'COLL', c1: '#eab308', c2: '#4a3503', pattern: 'net' },
  { id: 'hockey',  name: 'Hockey sur glace',       icon: '🏒', cat: 'COLL', c1: '#38bdf8', c2: '#0b3352', pattern: 'ice' },
  { id: 'nfl',     name: 'Football américain',     icon: '🏈', cat: 'COLL', c1: '#a16207', c2: '#3a2203', pattern: 'pitch' },
  { id: 'baseball',name: 'Baseball',               icon: '⚾', cat: 'COLL', c1: '#dc2626', c2: '#4a0b0b', pattern: 'diamond' },
  { id: 'cricket', name: 'Cricket',                icon: '🏏', cat: 'COLL', c1: '#65a30d', c2: '#1f3305', pattern: 'pitch' },

  { id: 'tennis',  name: 'Tennis',                 icon: '🎾', cat: 'RAQ',  c1: '#84cc16', c2: '#1d3a0a', pattern: 'tennis' },
  { id: 'badminton',name:'Badminton',              icon: '🏸', cat: 'RAQ',  c1: '#06b6d4', c2: '#08343d', pattern: 'net' },
  { id: 'pingpong',name: 'Tennis de table',        icon: '🏓', cat: 'RAQ',  c1: '#ef4444', c2: '#14245c', pattern: 'tennis' },
  { id: 'padel',   name: 'Padel',                  icon: '🥎', cat: 'RAQ',  c1: '#10b981', c2: '#063b2c', pattern: 'tennis' },
  { id: 'squash',  name: 'Squash',                 icon: '🔴', cat: 'RAQ',  c1: '#f43f5e', c2: '#4c0717', pattern: 'court' },

  { id: 'boxe',    name: 'Boxe',                   icon: '🥊', cat: 'COMB', c1: '#dc2626', c2: '#3b0606', pattern: 'ring' },
  { id: 'mma',     name: 'MMA',                    icon: '🤼', cat: 'COMB', c1: '#b91c1c', c2: '#1c0505', pattern: 'cage' },
  { id: 'judo',    name: 'Judo',                   icon: '🥋', cat: 'COMB', c1: '#1d4ed8', c2: '#0a1640', pattern: 'mat' },
  { id: 'escrime', name: 'Escrime',                icon: '🤺', cat: 'COMB', c1: '#94a3b8', c2: '#1e2533', pattern: 'piste' },
  { id: 'lutte',   name: 'Lutte',                  icon: '🤼‍♂️', cat: 'COMB', c1: '#c2410c', c2: '#3d1404', pattern: 'mat' },
  { id: 'tkd',     name: 'Taekwondo & Karaté',     icon: '🦶', cat: 'COMB', c1: '#e11d48', c2: '#1e1b4b', pattern: 'mat' },

  { id: 'f1',      name: 'Formule 1',              icon: '🏎️', cat: 'MOT',  c1: '#e10600', c2: '#1a1a1a', pattern: 'circuit' },
  { id: 'moto',    name: 'Moto',                   icon: '🏍️', cat: 'MOT',  c1: '#f59e0b', c2: '#2b1a02', pattern: 'circuit' },
  { id: 'rallye',  name: 'Rallye & Endurance',     icon: '🚙', cat: 'MOT',  c1: '#78716c', c2: '#1c1917', pattern: 'road' },

  { id: 'athle',   name: 'Athlétisme',             icon: '🏃', cat: 'ATH',  c1: '#ea580c', c2: '#431407', pattern: 'track' },
  { id: 'force',   name: 'Haltérophilie & Force',  icon: '🏋️', cat: 'ATH',  c1: '#57534e', c2: '#0c0a09', pattern: 'grid' },
  { id: 'trail',   name: 'Trail & Ultra',          icon: '⛰️', cat: 'OUT',  c1: '#15803d', c2: '#0b2412', pattern: 'peaks' },
  { id: 'tri',     name: 'Triathlon',              icon: '🏊‍♂️', cat: 'ATH',  c1: '#0ea5e9', c2: '#7c2d12', pattern: 'track' },

  { id: 'natation',name: 'Natation',               icon: '🏊', cat: 'EAU',  c1: '#0284c7', c2: '#062a4a', pattern: 'lanes' },
  { id: 'plongeon',name: 'Plongeon',               icon: '🤿', cat: 'EAU',  c1: '#22d3ee', c2: '#083344', pattern: 'waves' },
  { id: 'surf',    name: 'Surf',                   icon: '🏄', cat: 'EAU',  c1: '#14b8a6', c2: '#042f2e', pattern: 'waves' },
  { id: 'voile',   name: 'Voile',                  icon: '⛵', cat: 'EAU',  c1: '#1e40af', c2: '#0b1533', pattern: 'waves' },
  { id: 'aviron',  name: 'Aviron & Canoë-kayak',   icon: '🚣', cat: 'EAU',  c1: '#0369a1', c2: '#0b2e1f', pattern: 'lanes' },

  { id: 'velo',    name: 'Cyclisme sur route',     icon: '🚴', cat: 'VELO', c1: '#facc15', c2: '#3b2f04', pattern: 'road' },
  { id: 'vtt',     name: 'Piste, VTT & BMX',       icon: '🚵', cat: 'VELO', c1: '#a3e635', c2: '#1f2d06', pattern: 'peaks' },

  { id: 'ski',     name: 'Ski alpin',              icon: '⛷️', cat: 'HIVER',c1: '#60a5fa', c2: '#0f2350', pattern: 'peaks' },
  { id: 'biathlon',name: 'Biathlon & Ski de fond', icon: '🎿', cat: 'HIVER',c1: '#93c5fd', c2: '#1e293b', pattern: 'snow' },
  { id: 'freestyle',name:'Snowboard, Freestyle & Saut', icon: '🏂', cat: 'HIVER', c1: '#c084fc', c2: '#1e1b4b', pattern: 'snow' },
  { id: 'patinage',name: 'Patinage',               icon: '⛸️', cat: 'HIVER',c1: '#a5b4fc', c2: '#1e1b4b', pattern: 'ice' },

  { id: 'escalade',name: 'Escalade & Alpinisme',   icon: '🧗', cat: 'OUT',  c1: '#d97706', c2: '#2a1a05', pattern: 'peaks' },
  { id: 'skate',   name: 'Skate & Extrême',        icon: '🛹', cat: 'OUT',  c1: '#d946ef', c2: '#2e0a3a', pattern: 'grid' },
  { id: 'equitation',name:'Équitation & Courses',  icon: '🏇', cat: 'OUT',  c1: '#92400e', c2: '#1f1206', pattern: 'track' },

  { id: 'gym',     name: 'Gymnastique',            icon: '🤸', cat: 'ART',  c1: '#ec4899', c2: '#3b0a28', pattern: 'rays' },

  { id: 'golf',    name: 'Golf',                   icon: '⛳', cat: 'PREC', c1: '#16a34a', c2: '#052e16', pattern: 'green' },
  { id: 'tir',     name: 'Tir à l\'arc & Tir',     icon: '🏹', cat: 'PREC', c1: '#eab308', c2: '#1c1917', pattern: 'target' },
  { id: 'flechettes',name:'Fléchettes & Snooker',  icon: '🎯', cat: 'PREC', c1: '#15803d', c2: '#190b05', pattern: 'target' },
  { id: 'echecs',  name: 'Échecs',                 icon: '♟️', cat: 'PREC', c1: '#a8a29e', c2: '#0c0a09', pattern: 'checker' },
  { id: 'petanque',name: 'Pétanque',               icon: '🟤', cat: 'PREC', c1: '#b45309', c2: '#2b1606', pattern: 'gravel' },
  { id: 'esport',  name: 'Esport',                 icon: '🎮', cat: 'PREC', c1: '#8b5cf6', c2: '#0b0820', pattern: 'circuitboard' }
];

/* code → [nom, couleur 1, couleur 2] (couleurs utilisées pour le maillot stylisé) */
export const COUNTRIES = {
  FR: ['France', '#1e3a8a', '#ef4444'], US: ['États-Unis', '#1e3a8a', '#dc2626'], BR: ['Brésil', '#facc15', '#16a34a'],
  AR: ['Argentine', '#7dd3fc', '#f8fafc'], PT: ['Portugal', '#b91c1c', '#15803d'], NL: ['Pays-Bas', '#f97316', '#1e3a8a'],
  DE: ['Allemagne', '#f8fafc', '#111827'], ES: ['Espagne', '#dc2626', '#facc15'], IT: ['Italie', '#1d4ed8', '#f8fafc'],
  HU: ['Hongrie', '#dc2626', '#16a34a'], RU: ['Russie', '#dc2626', '#1d4ed8'], ENG: ['Angleterre', '#f8fafc', '#dc2626'],
  SCO: ['Écosse', '#1e3a8a', '#f8fafc'], WAL: ['Pays de Galles', '#dc2626', '#16a34a'], NIR: ['Irlande du Nord', '#16a34a', '#f8fafc'],
  GB: ['Grande-Bretagne', '#1e3a8a', '#dc2626'], IE: ['Irlande', '#16a34a', '#f97316'], NO: ['Norvège', '#dc2626', '#1e3a8a'],
  SE: ['Suède', '#facc15', '#1d4ed8'], DK: ['Danemark', '#dc2626', '#f8fafc'], FI: ['Finlande', '#f8fafc', '#1d4ed8'],
  IS: ['Islande', '#1d4ed8', '#dc2626'], HR: ['Croatie', '#dc2626', '#f8fafc'], BE: ['Belgique', '#dc2626', '#111827'],
  UA: ['Ukraine', '#facc15', '#1d4ed8'], BG: ['Bulgarie', '#f8fafc', '#16a34a'], RO: ['Roumanie', '#facc15', '#1d4ed8'],
  CZ: ['Tchéquie', '#dc2626', '#1d4ed8'], SK: ['Slovaquie', '#1d4ed8', '#dc2626'], PL: ['Pologne', '#f8fafc', '#dc2626'],
  SI: ['Slovénie', '#1d4ed8', '#16a34a'], RS: ['Serbie', '#dc2626', '#1d4ed8'], GR: ['Grèce', '#1d4ed8', '#f8fafc'],
  CH: ['Suisse', '#dc2626', '#f8fafc'], AT: ['Autriche', '#dc2626', '#f8fafc'], MC: ['Monaco', '#dc2626', '#f8fafc'],
  MK: ['Macédoine du Nord', '#dc2626', '#facc15'], XK: ['Kosovo', '#1d4ed8', '#facc15'], LT: ['Lituanie', '#facc15', '#15803d'],
  LV: ['Lettonie', '#7f1d1d', '#f8fafc'], EE: ['Estonie', '#1d4ed8', '#111827'], BY: ['Biélorussie', '#dc2626', '#16a34a'],
  TR: ['Turquie', '#dc2626', '#f8fafc'], GE: ['Géorgie', '#f8fafc', '#dc2626'], AZ: ['Azerbaïdjan', '#0ea5e9', '#16a34a'],
  KZ: ['Kazakhstan', '#0ea5e9', '#facc15'], KG: ['Kirghizistan', '#dc2626', '#facc15'], UY: ['Uruguay', '#7dd3fc', '#111827'],
  CO: ['Colombie', '#facc15', '#1d4ed8'], VE: ['Venezuela', '#facc15', '#dc2626'], PE: ['Pérou', '#dc2626', '#f8fafc'],
  MX: ['Mexique', '#15803d', '#dc2626'], CA: ['Canada', '#dc2626', '#f8fafc'], CU: ['Cuba', '#1d4ed8', '#dc2626'],
  JM: ['Jamaïque', '#facc15', '#16a34a'], DO: ['Rép. dominicaine', '#1d4ed8', '#dc2626'], PR: ['Porto Rico', '#dc2626', '#1d4ed8'],
  PA: ['Panama', '#dc2626', '#1d4ed8'], TT: ['Trinité-et-Tobago', '#dc2626', '#111827'], AG: ['Antigua-et-Barbuda', '#dc2626', '#facc15'],
  LC: ['Sainte-Lucie', '#38bdf8', '#facc15'], BM: ['Bermudes', '#dc2626', '#1e3a8a'], EG: ['Égypte', '#dc2626', '#111827'],
  MA: ['Maroc', '#b91c1c', '#15803d'], DZ: ['Algérie', '#16a34a', '#f8fafc'], SN: ['Sénégal', '#16a34a', '#facc15'],
  CI: ['Côte d\'Ivoire', '#f97316', '#16a34a'], CM: ['Cameroun', '#16a34a', '#dc2626'], NG: ['Nigeria', '#16a34a', '#f8fafc'],
  GH: ['Ghana', '#facc15', '#dc2626'], LR: ['Liberia', '#dc2626', '#1e3a8a'], GN: ['Guinée', '#dc2626', '#facc15'],
  KE: ['Kenya', '#111827', '#dc2626'], ET: ['Éthiopie', '#16a34a', '#facc15'], BW: ['Botswana', '#7dd3fc', '#111827'],
  ZA: ['Afrique du Sud', '#16a34a', '#facc15'], ZW: ['Zimbabwe', '#16a34a', '#facc15'], QA: ['Qatar', '#7f1d1d', '#f8fafc'],
  IR: ['Iran', '#16a34a', '#dc2626'], IN: ['Inde', '#f97316', '#1d4ed8'], PK: ['Pakistan', '#15803d', '#f8fafc'],
  LK: ['Sri Lanka', '#facc15', '#7f1d1d'], CN: ['Chine', '#dc2626', '#facc15'], JP: ['Japon', '#f8fafc', '#dc2626'],
  KR: ['Corée du Sud', '#dc2626', '#1d4ed8'], TW: ['Taïwan', '#1d4ed8', '#dc2626'], TH: ['Thaïlande', '#1d4ed8', '#dc2626'],
  PH: ['Philippines', '#1d4ed8', '#dc2626'], MY: ['Malaisie', '#1d4ed8', '#facc15'], ID: ['Indonésie', '#dc2626', '#f8fafc'],
  AU: ['Australie', '#facc15', '#15803d'], NZ: ['Nouvelle-Zélande', '#111827', '#f8fafc']
};
