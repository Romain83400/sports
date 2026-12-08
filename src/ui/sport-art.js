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

/* Silhouette stylisée (pas de visage) aux couleurs du pays */
SM.avatarSVG = (card) => {
  const col = SM.COUNTRIES[card.cc] || ['', '#475569', '#1e293b'];
  const rim = SM.RARITIES[card.rarity].glow;
  const gid = 'g' + U.hash(card.id).toString(36);
  const h = U.hash(card.name);
  const hair = [
    'M36 38 Q50 22 64 38 Q62 28 50 26 Q38 28 36 38Z',
    'M35 40 Q36 24 50 24 Q64 24 65 40 Q60 31 50 31 Q40 31 35 40Z',
    'M37 36 Q50 20 63 36 L63 33 Q50 24 37 33Z',
    '',
  ][h % 4];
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
