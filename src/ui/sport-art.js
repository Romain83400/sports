/* ======================= MOTIFS SVG DES SPORTS ======================= */
import { SM } from '../core/sm.js';
import { U } from '../core/utils.js';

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
  circuit: `<path d="M20 120 C0 90 30 80 30 60 C30 30 10 30 20 15 C35 0 70 10 75 30 C80 50 60 60 70 80 C80 100 95 110 80 125 C65 140 35 140 20 120 Z" stroke="rgba(255,255,255,.2)" fill="none" stroke-width="4"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${i * 6 + 64}" y="4" width="3" height="3" fill="rgba(255,255,255,${i % 2 ? 0.1 : 0.35})"/><rect x="${i * 6 + 64}" y="7" width="3" height="3" fill="rgba(255,255,255,${i % 2 ? 0.35 : 0.1})"/>`).join('')}`,
  road: `<path d="M30 140 C30 100 70 95 70 70 C70 45 30 40 35 0" stroke="rgba(255,255,255,.14)" fill="none" stroke-width="16"/><path d="M30 140 C30 100 70 95 70 70 C70 45 30 40 35 0" stroke="rgba(255,255,255,.35)" fill="none" stroke-width="1" stroke-dasharray="5 6"/>`,
  track: Array.from(
    { length: 6 },
    (_, i) =>
      `<path d="M${-10 + i * 6} 140 L${-10 + i * 6} 60 A${60 - i * 6} ${60 - i * 6} 0 0 1 ${110 - i * 6} 60 L${110 - i * 6} 140" ${W}/>`
  ).join(''),
  lanes:
    Array.from(
      { length: 6 },
      (_, i) =>
        `<line x1="${i * 16 + 10}" y1="0" x2="${i * 16 + 10}" y2="140" stroke="rgba(255,255,255,.18)" stroke-dasharray="3 3" stroke-width="1.5"/>`
    ).join('') + `<line x1="0" y1="20" x2="100" y2="20" ${W}/>`,
  waves: Array.from(
    { length: 7 },
    (_, i) =>
      `<path d="M0 ${20 + i * 18} Q12.5 ${12 + i * 18} 25 ${20 + i * 18} T50 ${20 + i * 18} T75 ${20 + i * 18} T100 ${20 + i * 18}" ${W}/>`
  ).join(''),
  peaks: `<path d="M0 110 L22 70 L34 86 L56 40 L72 66 L82 54 L100 84" stroke="rgba(255,255,255,.22)" fill="none" stroke-width="1.5"/><path d="M0 126 L18 100 L40 116 L62 84 L84 110 L100 96" ${W}/><path d="M50 48 L56 40 L61 48" stroke="rgba(255,255,255,.5)" fill="none"/>`,
  snow:
    Array.from({ length: 18 }, (_, i) => {
      const r = U.rng(i * 77 + 3);
      return `<circle cx="${(r() * 100).toFixed(1)}" cy="${(r() * 140).toFixed(1)}" r="${(r() * 1.6 + 0.4).toFixed(1)}" fill="rgba(255,255,255,.35)"/>`;
    }).join('') + `<path d="M0 120 L40 90 L100 130" ${W}/>`,
  rays: Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return `<line x1="50" y1="64" x2="${(50 + Math.cos(a) * 120).toFixed(1)}" y2="${(64 + Math.sin(a) * 120).toFixed(1)}" stroke="rgba(255,255,255,.07)" stroke-width="5"/>`;
  }).join(''),
  green: `<circle cx="64" cy="40" r="6" ${W}/><line x1="64" y1="40" x2="64" y2="14" stroke="rgba(255,255,255,.3)"/><path d="M64 14 L76 18 L64 22" fill="rgba(255,255,255,.25)"/>${Array.from({ length: 5 }, (_, i) => `<ellipse cx="60" cy="48" rx="${18 + i * 12}" ry="${10 + i * 8}" ${W}/>`).join('')}`,
  target:
    Array.from({ length: 6 }, (_, i) => `<circle cx="50" cy="62" r="${8 + i * 10}" ${W}/>`).join('') +
    `<line x1="50" y1="0" x2="50" y2="140" ${W}/><line x1="0" y1="62" x2="100" y2="62" ${W}/>`,
  checker: Array.from({ length: 70 }, (_, i) => {
    const x = i % 7,
      y = Math.floor(i / 7);
    return (x + y) % 2 ? `<rect x="${x * 15}" y="${y * 15}" width="15" height="15" fill="rgba(255,255,255,.05)"/>` : '';
  }).join(''),
  gravel:
    Array.from({ length: 50 }, (_, i) => {
      const r = U.rng(i * 13 + 9);
      return `<circle cx="${(r() * 100).toFixed(1)}" cy="${(r() * 140).toFixed(1)}" r="${(r() * 1.4 + 0.3).toFixed(1)}" fill="rgba(255,255,255,.14)"/>`;
    }).join('') +
    `<circle cx="50" cy="60" r="5" stroke="rgba(255,255,255,.3)" fill="none"/><circle cx="66" cy="74" r="7" ${W}/><circle cx="36" cy="80" r="7" ${W}/>`,
  circuitboard: Array.from({ length: 12 }, (_, i) => {
    const r = U.rng(i * 31 + 5);
    const x = Math.round(r() * 90 + 5),
      y = Math.round(r() * 130 + 5),
      l = Math.round(r() * 30 + 10);
    return `<path d="M${x} ${y} h${l} v${l / 2}" ${W}/><circle cx="${x + l}" cy="${y + l / 2}" r="1.8" fill="rgba(255,255,255,.3)"/>`;
  }).join(''),
  grid: Array.from(
    { length: 10 },
    (_, i) =>
      `<line x1="${i * 11}" y1="0" x2="${i * 11}" y2="140" stroke="rgba(255,255,255,.06)"/><line x1="0" y1="${i * 15}" x2="100" y2="${i * 15}" stroke="rgba(255,255,255,.06)"/>`
  ).join(''),
};
SM.patternSVG = (sportId) => {
  const sp = SM.sportById[sportId];
  return `<svg class="cbg" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${PATTERNS[sp.pattern] || PATTERNS.grid}</svg>`;
};

/* Silhouette en mouvement (pas de visage) aux couleurs du pays, quand aucune photo libre correcte n'existe.
   Une pose par famille de sport : frappe, tir en suspension, coup de raquette, garde, course, glisse… */
const P = (pts) => pts.map((p) => p.join(' ')).join(' ');
const POSES = {
  kick: {
    h: [52, 15],
    n: [50, 26],
    p: [48, 52],
    a: [
      [50, 29],
      [62, 34],
      [72, 29],
    ],
    b: [
      [50, 29],
      [38, 37],
      [29, 31],
    ],
    l: [
      [48, 52],
      [46, 72],
      [43, 93],
    ],
    r: [
      [48, 52],
      [62, 63],
      [76, 71],
    ],
  },
  carry: {
    h: [58, 15],
    n: [55, 26],
    p: [46, 52],
    a: [
      [55, 29],
      [64, 40],
      [58, 47],
    ],
    b: [
      [55, 29],
      [43, 35],
      [34, 44],
    ],
    l: [
      [46, 52],
      [60, 65],
      [57, 91],
    ],
    r: [
      [46, 52],
      [35, 66],
      [21, 73],
    ],
  },
  jump: {
    h: [50, 19],
    n: [50, 30],
    p: [50, 56],
    a: [
      [50, 32],
      [58, 21],
      [60, 9],
    ],
    b: [
      [50, 32],
      [43, 21],
      [52, 10],
    ],
    l: [
      [50, 56],
      [57, 72],
      [53, 90],
    ],
    r: [
      [50, 56],
      [41, 70],
      [46, 85],
    ],
  },
  swing: {
    h: [45, 18],
    n: [47, 29],
    p: [50, 55],
    a: [
      [47, 32],
      [60, 25],
      [70, 15],
    ],
    b: [
      [47, 32],
      [36, 39],
      [29, 31],
    ],
    l: [
      [50, 55],
      [60, 71],
      [67, 92],
    ],
    r: [
      [50, 55],
      [42, 72],
      [34, 90],
    ],
  },
  bat: {
    h: [44, 20],
    n: [46, 31],
    p: [50, 57],
    a: [
      [46, 34],
      [56, 38],
      [62, 30],
    ],
    b: [
      [46, 34],
      [54, 40],
      [62, 31],
    ],
    l: [
      [50, 57],
      [60, 74],
      [66, 93],
    ],
    r: [
      [50, 57],
      [40, 74],
      [32, 93],
    ],
  },
  fight: {
    h: [52, 18],
    n: [52, 29],
    p: [50, 56],
    a: [
      [52, 32],
      [64, 39],
      [67, 27],
    ],
    b: [
      [52, 32],
      [42, 41],
      [46, 29],
    ],
    l: [
      [50, 56],
      [60, 73],
      [67, 93],
    ],
    r: [
      [50, 56],
      [41, 73],
      [33, 93],
    ],
  },
  run: {
    h: [58, 15],
    n: [55, 26],
    p: [47, 52],
    a: [
      [55, 29],
      [66, 40],
      [74, 32],
    ],
    b: [
      [55, 29],
      [44, 37],
      [37, 47],
    ],
    l: [
      [47, 52],
      [60, 66],
      [56, 91],
    ],
    r: [
      [47, 52],
      [36, 66],
      [22, 74],
    ],
  },
  ski: {
    h: [57, 31],
    n: [53, 39],
    p: [42, 57],
    a: [
      [53, 41],
      [62, 51],
      [70, 56],
    ],
    b: [
      [53, 41],
      [45, 53],
      [37, 59],
    ],
    l: [
      [42, 57],
      [57, 67],
      [51, 85],
    ],
    r: [
      [42, 57],
      [48, 71],
      [41, 86],
    ],
  },
  swim: {
    h: [75, 51],
    n: [67, 53],
    p: [40, 58],
    a: [
      [67, 53],
      [78, 40],
      [91, 45],
    ],
    b: [
      [67, 53],
      [58, 65],
      [50, 70],
    ],
    l: [
      [40, 58],
      [26, 55],
      [11, 51],
    ],
    r: [
      [40, 58],
      [26, 62],
      [11, 67],
    ],
  },
  ride: {
    h: [64, 29],
    n: [58, 36],
    p: [38, 46],
    a: [
      [58, 38],
      [66, 48],
      [72, 57],
    ],
    b: [
      [58, 38],
      [64, 47],
      [70, 56],
    ],
    l: [
      [38, 46],
      [49, 61],
      [45, 77],
    ],
    r: [
      [38, 46],
      [36, 63],
      [30, 74],
    ],
  },
  gym: {
    h: [50, 21],
    n: [50, 32],
    p: [50, 56],
    a: [
      [50, 34],
      [62, 22],
      [72, 10],
    ],
    b: [
      [50, 34],
      [38, 22],
      [28, 10],
    ],
    l: [
      [50, 56],
      [50, 75],
      [50, 94],
    ],
    r: [
      [50, 56],
      [64, 64],
      [82, 58],
    ],
  },
  lift: {
    h: [50, 22],
    n: [50, 33],
    p: [50, 58],
    a: [
      [50, 35],
      [38, 26],
      [30, 12],
    ],
    b: [
      [50, 35],
      [62, 26],
      [70, 12],
    ],
    l: [
      [50, 58],
      [40, 75],
      [36, 94],
    ],
    r: [
      [50, 58],
      [60, 75],
      [64, 94],
    ],
  },
  aim: {
    h: [40, 21],
    n: [42, 32],
    p: [44, 58],
    a: [
      [42, 35],
      [58, 33],
      [74, 31],
    ],
    b: [
      [42, 35],
      [52, 37],
      [57, 34],
    ],
    l: [
      [44, 58],
      [52, 76],
      [56, 94],
    ],
    r: [
      [44, 58],
      [38, 76],
      [34, 94],
    ],
  },
};
const W8 = 'stroke="rgba(255,255,255,.8)" stroke-linecap="round" fill="none"';
const PROPS = {
  ball: '<circle cx="82" cy="76" r="5.5" fill="#f8fafc" opacity=".92"/>',
  oval: '<ellipse cx="59" cy="45" rx="7" ry="4.5" transform="rotate(-30 59 45)" fill="#a16207" stroke="#fde68a" stroke-width=".8"/>',
  hoop: '<circle cx="57" cy="4" r="5" fill="#f97316" stroke="#7c2d12" stroke-width=".8"/>',
  racket: `<line x1="70" y1="15" x2="76" y2="6" ${W8} stroke-width="2"/><ellipse cx="80" cy="0" rx="6" ry="8" transform="rotate(35 80 0)" ${W8} stroke-width="2"/><circle cx="24" cy="12" r="3" fill="#d9f99d"/>`,
  bat: `<line x1="62" y1="30" x2="80" y2="4" ${W8} stroke-width="3.5"/>`,
  club: `<line x1="70" y1="15" x2="86" y2="-4" ${W8} stroke-width="1.8"/>`,
  stick: `<path d="M70 56 L60 88 L48 90" ${W8} stroke-width="2.5"/><circle cx="44" cy="91" r="2.4" fill="#0b0e17" stroke="#fff" stroke-width=".6"/>`,
  gloves: '<circle cx="67" cy="26" r="4.5" fill="#dc2626"/><circle cx="46" cy="28" r="4.5" fill="#dc2626"/>',
  skis: `<line x1="22" y1="89" x2="82" y2="83" ${W8} stroke-width="2.5"/><line x1="70" y1="56" x2="62" y2="86" ${W8} stroke-width="1.4"/>`,
  board: `<path d="M18 90 Q50 80 84 86" ${W8} stroke-width="3"/>`,
  waves: `<path d="M0 64 Q12 58 24 64 T48 64 T72 64 T100 64" ${W8} stroke-opacity=".45" stroke-width="2"/>`,
  wheels: `<circle cx="26" cy="79" r="14" ${W8} stroke-width="2.2"/><circle cx="77" cy="79" r="14" ${W8} stroke-width="2.2"/><path d="M26 79 L45 77 L72 58 M45 77 L77 79" ${W8} stroke-width="1.6"/>`,
  bar: `<line x1="16" y1="11" x2="84" y2="11" ${W8} stroke-width="2.5"/><rect x="12" y="3" width="6" height="16" rx="1.5" fill="#e2e8f0"/><rect x="82" y="3" width="6" height="16" rx="1.5" fill="#e2e8f0"/>`,
  bow: `<path d="M74 10 Q86 31 74 52" ${W8} stroke-width="2"/><line x1="74" y1="10" x2="57" y2="34" ${W8} stroke-width=".8"/><line x1="74" y1="52" x2="57" y2="34" ${W8} stroke-width=".8"/>`,
  dart: `<line x1="74" y1="31" x2="86" y2="29" ${W8} stroke-width="1.6"/>`,
  helmet: '',
  none: '',
};
// sport → [pose, accessoire] ; sinon selon la catégorie ; échecs, esport : buste
const BY_SPORT = {
  f1: ['drive', 'none'],
  rallye: ['drive', 'none'],
  foot: ['kick', 'ball'],
  rugby: ['carry', 'oval'],
  nfl: ['carry', 'oval'],
  basket: ['jump', 'hoop'],
  volley: ['jump', 'hoop'],
  hand: ['jump', 'hoop'],
  hockey: ['ski', 'stick'],
  baseball: ['bat', 'bat'],
  cricket: ['bat', 'bat'],
  golf: ['swing', 'club'],
  force: ['lift', 'bar'],
  gym: ['gym', 'none'],
  patinage: ['gym', 'none'],
  escalade: ['gym', 'none'],
  surf: ['ski', 'board'],
  skate: ['ski', 'board'],
  freestyle: ['ski', 'board'],
  voile: ['ski', 'board'],
  aviron: ['swim', 'waves'],
  tir: ['aim', 'bow'],
  flechettes: ['aim', 'dart'],
  petanque: ['aim', 'none'],
};
const BY_CAT = {
  COLL: ['run', 'ball'],
  RAQ: ['swing', 'racket'],
  COMB: ['fight', 'gloves'],
  ATH: ['run', 'none'],
  EAU: ['swim', 'waves'],
  VELO: ['ride', 'wheels'],
  HIVER: ['ski', 'skis'],
  OUT: ['run', 'none'],
  ART: ['gym', 'none'],
  MOT: ['ride', 'wheels'],
  PREC: ['aim', 'bow'],
};
SM.poseOf = (card) => {
  if (card.sport === 'echecs' || card.sport === 'esport') return null;
  const sp = SM.sportById[card.sport];
  return BY_SPORT[card.sport] || (sp && BY_CAT[sp.cat]) || null;
};
function bust(card, col, rim, gid, h) {
  const hair = [
    'M36 38 Q50 22 64 38 Q62 28 50 26 Q38 28 36 38Z',
    'M35 40 Q36 24 50 24 Q64 24 65 40 Q60 31 50 31 Q40 31 35 40Z',
    'M37 36 Q50 20 63 36 L63 33 Q50 24 37 33Z',
    '',
  ][h % 4];
  const stripe = h % 3;
  return `<path d="M8 100 C8 80 22 70 38 67 L62 67 C78 70 92 80 92 100 Z" fill="url(#${gid}j)" stroke="${rim}" stroke-opacity=".55" stroke-width="1.2"/>
      ${stripe === 0 ? `<path d="M30 69 L44 100 L56 100 L42 68Z" fill="${col[2]}" opacity=".55"/>` : stripe === 1 ? `<rect x="8" y="82" width="84" height="7" fill="${col[2]}" opacity=".5"/>` : `<path d="M50 67 L50 100" stroke="${col[2]}" stroke-width="10" opacity=".45"/>`}
      <path d="M42 66 Q50 76 58 66" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="3"/>
      <rect x="44" y="54" width="12" height="14" rx="5" fill="#141826"/>
      <ellipse cx="50" cy="42" rx="14.5" ry="17" fill="url(#${gid}h)" stroke="${rim}" stroke-opacity=".7" stroke-width="1.1"/>
      ${hair ? `<path d="${hair}" fill="#05070c" opacity=".85"/>` : ''}`;
}
// Voiture de course vue de profil, pilote casqué (F1, rallye)
const car = (col, rim, gid) => `<g class="cav-fig">
      <ellipse cx="50" cy="92" rx="44" ry="3" fill="rgba(0,0,0,.4)"/>
      <path d="M4 82 L8 70 Q20 64 34 63 L42 55 Q50 50 60 55 L70 63 Q88 64 96 72 L96 82 Z" fill="url(#${gid}j)" stroke="${rim}" stroke-opacity=".6" stroke-width="1.2"/>
      <path d="M4 70 L4 60 L14 60 L16 68" fill="${col[2]}" stroke="${rim}" stroke-opacity=".5" stroke-width="1"/>
      <circle cx="52" cy="52" r="7.5" fill="url(#${gid}h)" stroke="${rim}" stroke-opacity=".75" stroke-width="1"/>
      <path d="M51 50 h8 v4 h-8z" fill="${col[1]}" opacity=".85"/>
      <circle cx="24" cy="82" r="10" fill="#0b0e17" stroke="rgba(255,255,255,.75)" stroke-width="2"/>
      <circle cx="78" cy="82" r="10" fill="#0b0e17" stroke="rgba(255,255,255,.75)" stroke-width="2"/>
      <path d="M30 76 h40" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/>
    </g>`;
function figure(pose, prop, col, rim, gid, sport) {
  if (pose === 'drive') return car(col, rim, gid);
  const o = POSES[pose];
  const limb = (pts, w, c) =>
    `<polyline points="${P(pts)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const back = `${limb(o.b, 6.5, col[2])}${limb(o.r, 7.5, col[2])}`;
  const front = `${limb(o.l, 7.5, `url(#${gid}j)`)}${limb(o.a, 6.5, `url(#${gid}j)`)}`;
  const helmet = sport && (SM.sportById[sport] || {}).cat === 'MOT';
  return `<g class="cav-fig">
      <ellipse cx="50" cy="97" rx="30" ry="2.6" fill="rgba(0,0,0,.35)"/>
      ${prop === 'waves' || prop === 'wheels' ? PROPS[prop] : ''}
      ${back}
      <line x1="${o.n[0]}" y1="${o.n[1]}" x2="${o.p[0]}" y2="${o.p[1]}" stroke="url(#${gid}j)" stroke-width="13" stroke-linecap="round"/>
      <line x1="${o.n[0]}" y1="${o.n[1]}" x2="${o.p[0]}" y2="${o.p[1]}" stroke="${rim}" stroke-opacity=".35" stroke-width="13.8" stroke-linecap="round" fill="none" style="mix-blend-mode:overlay"/>
      ${front}
      <circle cx="${o.h[0]}" cy="${o.h[1]}" r="${helmet ? 8.8 : 7.6}" fill="url(#${gid}h)" stroke="${rim}" stroke-opacity=".75" stroke-width="1"/>
      ${helmet ? `<path d="M${o.h[0] - 1} ${o.h[1] - 2} h9 v4 h-9z" fill="${col[1]}" opacity=".85"/>` : ''}
      ${prop !== 'waves' && prop !== 'wheels' ? PROPS[prop] || '' : ''}
    </g>`;
}
SM.avatarSVG = (card) => {
  const col = SM.COUNTRIES[card.cc] || ['', '#475569', '#1e293b'];
  const rim = SM.RARITIES[card.rarity].glow;
  const gid = 'g' + U.hash(card.id).toString(36);
  const h = U.hash(card.name);
  const pose = SM.poseOf(card);
  const flip = pose && h % 2 && !['swim', 'ride', 'drive'].includes(pose[0]);
  const body = pose ? figure(pose[0], pose[1], col, rim, gid, card.sport) : bust(card, col, rim, gid, h);
  return `<svg class="cav${pose ? ' cav-pose' : ''}" viewBox="${pose ? '0 -8 100 108' : '0 0 100 100'}" aria-hidden="true">
      <defs>
        <linearGradient id="${gid}j" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${col[1]}"/><stop offset="1" stop-color="${col[2]}"/></linearGradient>
        <radialGradient id="${gid}h" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#3b4256"/><stop offset="1" stop-color="#0b0e17"/></radialGradient>
      </defs>
      ${flip ? `<g transform="translate(100 0) scale(-1 1)">${body}</g>` : body}
    </svg>`;
};
