/* SportsMasters v9 — visuels des boosters : un style par gamme (planche DA) */
import { SM } from '../core/sm.js';
import { U } from '../core/utils.js';

const SHIELD = 'M48 4 88 18v34c0 26-17 44-40 54C25 96 8 78 8 52V18Z';
const SPATH = 'M59 32A12 12 0 1 0 48 50A12 12 0 1 1 37 68'; // S symétrique, centré dans l'écusson
SM.LOGO = { SHIELD, S: SPATH };
SM.crestSVG = (o = {}) => {
  const c = o.color || '#F5C451',
    bg = o.bg || 'none';
  return `<svg class="${o.cls || 'crest'}" viewBox="0 0 96 110" aria-hidden="true"><path d="${SHIELD}" fill="${bg}" stroke="${c}" stroke-width="${o.sw || 6}" stroke-linejoin="round"/><path d="${SPATH}" fill="none" stroke="${c}" stroke-width="8.5" stroke-linecap="round"/></svg>`;
};

/* ---------- couleurs ---------- */
const hx = (h) => {
  h = h.replace('#', '');
  if (h.length === 3)
    h = h
      .split('')
      .map((c) => c + c)
      .join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const mix = (a, b, t) => {
  const A = hx(a),
    B = hx(b);
  return (
    '#' +
    A.map((v, i) =>
      Math.round(v + (B[i] - v) * t)
        .toString(16)
        .padStart(2, '0')
    ).join('')
  );
};

/* ---------- textures (rasterisées une fois par le navigateur) ---------- */
const svgURI = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const TEX = {
  brush: svgURI(
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="376"><filter id="f" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9 0.004" numOctaves="2" seed="3"/><feColorMatrix type="saturate" values="0"/></filter><rect width="240" height="376" filter="url(#f)"/></svg>'
  ),
  crinkle: svgURI(
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="376"><filter id="f" x="0" y="0" width="100%" height="100%"><feTurbulence type="turbulence" baseFrequency="0.022" numOctaves="2" seed="11" result="n"/><feSpecularLighting in="n" surfaceScale="2.5" specularConstant="1.1" specularExponent="22" lighting-color="#fff"><feDistantLight azimuth="225" elevation="48"/></feSpecularLighting></filter><rect width="240" height="376" filter="url(#f)"/></svg>'
  ),
  grain: svgURI(
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="376"><filter id="f" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="5"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .07 0"/></filter><rect width="240" height="376" filter="url(#f)"/></svg>'
  ),
};

/* ---------- texte SVG ---------- */
const CW = { 'Chakra Petch': 0.64, Inter: 0.7 };
function T(x, y, str, o = {}) {
  const fs = o.fs || 12,
    ls = o.ls || 0,
    fam = o.fam || 'Chakra Petch';
  const est = str.length * (fs * CW[fam] + ls);
  const fit = o.max && est > o.max;
  const tl = fit ? ` textLength="${o.max}" lengthAdjust="spacingAndGlyphs"` : '';
  const dx = !fit ? ls / 2 : 0; // compense l'espace ajouté après la dernière lettre
  return `<text x="${x + dx}" y="${y}" text-anchor="middle" font-family="'${fam}', sans-serif" font-weight="${o.w || 700}" font-size="${fs}" letter-spacing="${fit ? 0 : ls}" fill="${o.fill || '#fff'}"${tl}${o.style ? ` style="${o.style}"` : ''}>${U.esc(str)}</text>`;
}
const est = (str, fs, ls, fam = 'Inter') => str.length * (fs * CW[fam] + ls);
function pill(cx, cy, str, o = {}) {
  const fs = o.fs || 10,
    ls = o.ls ?? (str.length > 18 ? 1.6 : 2.6),
    w = Math.min(o.max || 210, est(str, fs, ls) + 22),
    h = fs + 12;
  return (
    `<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="4" fill="${o.bg}"${o.stroke ? ` stroke="${o.stroke}"` : ''}/>` +
    T(cx, cy + fs * 0.36, str, { fs, ls, fam: 'Inter', w: 800, fill: o.fg, max: w - 16 })
  );
}
// Nom sur une ligne, réduit si trop long
function title(y, str, o) {
  const fs = Math.min(o.fs, Math.max(18, Math.floor((o.max || 204) / (str.length * 0.66 + 0.2)))),
    sh = o.shadow ? T(120, y + (o.sd || 2), str, { fs, ls: o.ls || 1, fill: o.shadow, max: o.max || 204 }) : '';
  return sh + T(120, y, str, { fs, ls: o.ls || 1, fill: o.fill, max: o.max || 204, style: o.style });
}

/* ---------- infos par booster ---------- */
const MIN_TXT = { 2: '1 RARE+', 3: '1 ÉPIQUE+', 4: '1 LÉGENDAIRE+' };
const countTxt = (p) =>
  p.ltd
    ? '1 CARTE LIMITÉE GARANTIE'
    : p.all
      ? `${p.count} CARTES · LÉGENDAIRE+`
      : `${p.count} CARTES${MIN_TXT[p.min] ? ' · ' + MIN_TXT[p.min] : ''}`;
const shortName = (id, p) => (id === 'free' ? 'GRATUIT' : p.name.toUpperCase());
const styleOf = (id) =>
  id === 'premium' ? 'holo' : id === 'legendes' ? 'stadium' : id === 'prestige' ? 'prestige' : id === 'ltd' ? 'season' : 'alu';

let uid = 0;
const wrapSVG = (body) => `<svg class="pk-art" viewBox="0 0 240 376" preserveAspectRatio="none" aria-hidden="true">${body}</svg>`;
const CRIMP = '<div class="pk-crimp t"></div><div class="pk-crimp b"></div>';

/* ===== Classique & déclinaisons : aluminium brossé ===== */
function alu(id, p) {
  ++uid;
  let pal;
  if (id === 'classic')
    pal = {
      s: ['#5b7bb0', '#c9d8ef', '#6f8fc4', '#e6eefb', '#7896c8', '#f2f6fd', '#6c8bbf', '#cfdcf1', '#5877ad'],
      ink: '#0f2547',
      lite: '#e6eefb',
    };
  else if (id === 'france')
    pal = {
      s: ['#8d97a8', '#e5e9f0', '#9aa4b5', '#f4f6fa', '#a3adbd', '#fbfcfd', '#97a1b2', '#e8ecf2', '#8a94a6'],
      ink: '#14245a',
      lite: '#f4f6fa',
    };
  else {
    const b = p.a || '#2563eb',
      grey = '#9aa6b8';
    const d = mix(mix(b, grey, 0.45), '#000', 0.08),
      m = mix(b, '#fff', 0.55),
      l = mix(b, '#fff', 0.82),
      xl = mix(b, '#fff', 0.92);
    pal = { s: [d, l, m, xl, mix(d, '#fff', 0.15), xl, m, l, d], ink: mix(b, '#020617', 0.72), lite: xl };
  }
  const bg = `linear-gradient(100deg, ${pal.s.map((c, i) => `${c} ${Math.round((i / (pal.s.length - 1)) * 100)}%`).join(', ')})`;
  const ink = pal.ink,
    lite = pal.lite;
  let emblem;
  if (id.startsWith('sport:') || id.startsWith('cat:')) {
    emblem = `<circle cx="120" cy="139" r="48" fill="${ink}"/><circle cx="120" cy="141" r="48" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/><circle cx="120" cy="139" r="41" fill="none" stroke="${lite}" stroke-opacity=".45" stroke-width="1.2" stroke-dasharray="2 3"/>
        <text x="120" y="157" text-anchor="middle" font-size="48" font-family="'Noto Color Emoji', 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif">${p.emblem}</text>`;
  } else {
    emblem = `<g transform="translate(74 86) scale(.958)">
        <path d="${SHIELD}" fill="#fff" opacity=".8" transform="translate(0 2)"/>
        <path d="${SHIELD}" fill="${ink}"/>
        <path d="M48 12 81 24v28c0 21-14 36-33 44-19-8-33-23-33-44V24Z" fill="none" stroke="${lite}" stroke-width="1.5" opacity=".5"/>
        <path d="${SPATH}" fill="none" stroke="${lite}" stroke-width="8" stroke-linecap="round"/></g>`;
    if (id === 'france')
      emblem =
        `<g transform="rotate(-16 120 140)"><rect x="-40" y="120" width="320" height="12" fill="#1e3a8a"/><rect x="-40" y="132" width="320" height="12" fill="#fff"/><rect x="-40" y="144" width="320" height="12" fill="#c81e1e"/></g>` +
        emblem;
  }
  const name = shortName(id, p);
  const art =
    T(120, 70, 'SPORTSMASTERS', { fs: 12, ls: 4, fill: ink }) +
    emblem +
    title(232, name, { fs: 32, ls: 2, fill: ink, shadow: 'rgba(255,255,255,.75)', sd: 1, max: 206 }) +
    pill(120, 260, countTxt(p), { bg: ink, fg: lite });
  return {
    bg,
    glow: id === 'classic' ? 'rgba(96,165,250,.3)' : mix(p.a || '#2563eb', '#fff', 0.2) + '55',
    html: `<div class="pk-tex" style="background-image:${TEX.brush};opacity:.7"></div>${CRIMP}${wrapSVG(art)}`,
  };
}

/* ===== Premium : alu froissé holographique ===== */
function holo(id, p) {
  const k = ++uid;
  const bg =
    'linear-gradient(120deg, #6d28d9 0%, #c4b5fd 14%, #5b21b6 26%, #f0abfc 38%, #7c3aed 50%, #a5f3fc 62%, #6d28d9 74%, #e9d5ff 86%, #4c1d95 100%)';
  const art =
    `<defs><radialGradient id="md${k}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#faf5ff"/><stop offset=".55" stop-color="#c4b5fd"/><stop offset="1" stop-color="#6d28d9"/></radialGradient>
        <radialGradient id="mh${k}" cx="50%" cy="20%" r="60%"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>` +
    T(120, 64, 'SPORTSMASTERS', { fs: 12, ls: 4, fill: '#fff', style: 'filter:drop-shadow(0 1px 2px rgba(46,16,101,.95))' }) +
    `<circle cx="120" cy="146" r="62" fill="#2e1065" opacity=".45" transform="translate(0 8)" style="filter:blur(6px)"/>
       <circle cx="120" cy="140" r="62" fill="url(#md${k})"/>
       <ellipse cx="120" cy="110" rx="40" ry="24" fill="url(#mh${k})"/>
       <circle cx="120" cy="140" r="61" fill="none" stroke="#2e1065" stroke-opacity=".35" stroke-width="2"/>
       <g transform="translate(87 102) scale(.6875)"><path d="${SHIELD}" fill="#2e1065"/><path d="${SPATH}" fill="none" stroke="#f5d0fe" stroke-width="8" stroke-linecap="round"/></g>` +
    title(240, 'PREMIUM', { fs: 34, ls: 2, fill: '#fff', shadow: '#4c1d95', style: 'filter:drop-shadow(0 0 8px rgba(240,171,252,.8))' }) +
    pill(120, 268, countTxt(p), { bg: 'rgba(46,16,101,.85)', fg: '#f5d0fe' });
  return {
    bg,
    glow: 'rgba(167,139,250,.45)',
    html: `<div class="pk-tex" style="background-image:${TEX.crinkle};opacity:.5"></div><div class="pk-dodge"></div><div class="pk-vig"></div>${CRIMP}${wrapSVG(art)}`,
  };
}

/* ===== Légendes : stade de nuit illustré ===== */
function stadium(id, p) {
  const k = ++uid;
  const bg = 'linear-gradient(180deg, #020617 0%, #0b1a3a 45%, #0f2a55 62%, #020617 100%)';
  const dots = [20, 34, 48, 62, 76, 90, 150, 164, 178, 192, 206, 220]
    .map((x, i) => `<circle cx="${x}" cy="${[218, 212, 207, 203, 200, 198, 198, 200, 203, 207, 212, 218][i]}" r="1.4"/>`)
    .join('');
  const art =
    `<defs>
        <radialGradient id="fl${k}"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#e0f2fe" stop-opacity=".9"/><stop offset="1" stop-color="#7dd3fc" stop-opacity="0"/></radialGradient>
        <linearGradient id="bm${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0f2fe" stop-opacity=".5"/><stop offset="1" stop-color="#e0f2fe" stop-opacity="0"/></linearGradient>
        <linearGradient id="pi${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#15803d"/><stop offset="1" stop-color="#052e16"/></linearGradient>
        <linearGradient id="cu${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#F5C451"/><stop offset="1" stop-color="#a16207"/></linearGradient>
        <radialGradient id="ha${k}"><stop offset="0" stop-color="#F5C451" stop-opacity=".55"/><stop offset="1" stop-color="#F5C451" stop-opacity="0"/></radialGradient></defs>
      <g class="pk-tw" fill="#fff"><circle cx="40" cy="70" r=".9"/><circle cx="96" cy="48" r=".7"/><circle cx="150" cy="62" r="1"/><circle cx="196" cy="84" r=".8"/><circle cx="120" cy="90" r=".6"/></g>
      <path class="pk-beam" d="M28 40 L0 260 L110 260 Z" fill="url(#bm${k})"/>
      <path class="pk-beam" d="M212 40 L240 260 L130 260 Z" fill="url(#bm${k})"/>
      <g fill="#0b1020"><rect x="24" y="38" width="8" height="70"/><rect x="208" y="38" width="8" height="70"/></g>
      <g fill="#e0f2fe"><rect x="16" y="32" width="24" height="10" rx="2"/><rect x="200" y="32" width="24" height="10" rx="2"/></g>
      <circle cx="28" cy="37" r="22" fill="url(#fl${k})"/><circle cx="212" cy="37" r="22" fill="url(#fl${k})"/>
      <path d="M0 214 Q120 170 240 214 L240 250 L0 250 Z" fill="#0a1226"/>
      <g fill="#1e3a6e" opacity=".9">${dots}</g>
      <path d="M30 250 L210 250 L240 376 L0 376 Z" fill="url(#pi${k})"/>
      <g fill="none" stroke="#bbf7d0" stroke-opacity=".45" stroke-width="1.2"><path d="M30 250 L210 250M120 250 L120 376M70 250 L52 376M170 250 L188 376"/><ellipse cx="120" cy="300" rx="44" ry="14"/></g>
      <circle cx="120" cy="150" r="70" fill="url(#ha${k})"/>
      <g transform="translate(120 152)">
        <path d="M-26 -50 H26 V-30 C26 -4 12 10 0 12 C-12 10 -26 -4 -26 -30 Z" fill="url(#cu${k})"/>
        <path d="M-26 -42 C-46 -42 -46 -14 -22 -12 M26 -42 C46 -42 46 -14 22 -12" fill="none" stroke="url(#cu${k})" stroke-width="5" stroke-linecap="round"/>
        <path d="M-6 12 H6 L8 30 H-8 Z" fill="url(#cu${k})"/><rect x="-20" y="30" width="40" height="10" rx="2" fill="url(#cu${k})"/>
        <path d="M-18 -46 C-16 -26 -12 -12 -4 -2" stroke="#fff8dc" stroke-width="3" stroke-linecap="round" fill="none" opacity=".75"/></g>
      <g class="pk-tw" fill="#fff3c4"><path d="M168 110l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/><path d="M74 188l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5Z"/></g>` +
    T(120, 62, 'SPORTSMASTERS', { fs: 12, ls: 4, fill: '#bae6fd' }) +
    title(296, 'LÉGENDES', { fs: 38, ls: 1, fill: '#fff', shadow: '#92600e', style: 'filter:drop-shadow(0 0 9px rgba(245,196,81,.7))' }) +
    pill(120, 318, countTxt(p), { bg: 'rgba(2,6,23,.78)', fg: '#fde68a' });
  return { bg, glow: 'rgba(245,196,81,.4)', crimpOp: 0.6, html: `${CRIMP}${wrapSVG(art)}` };
}

/* ===== Prestige : noir mat grainé & dorure ===== */
function prestige(id, p) {
  const k = ++uid;
  const bg = 'radial-gradient(120% 80% at 50% 30%, #222226 0%, #0b0b0c 70%)';
  let rays = '';
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12,
      c = Math.cos(a),
      s = Math.sin(a);
    rays += `M${(120 + 62 * c).toFixed(1)} ${(150 + 62 * s).toFixed(1)}L${(120 + 86 * c).toFixed(1)} ${(150 + 86 * s).toFixed(1)}`;
  }
  const art =
    `<defs><linearGradient id="au${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".3" stop-color="#F5C451"/><stop offset=".55" stop-color="#9a6a12"/><stop offset=".8" stop-color="#fde68a"/><stop offset="1" stop-color="#b7841f"/></linearGradient>
        <linearGradient id="av${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#F5C451"/><stop offset="1" stop-color="#9a6a12"/></linearGradient></defs>
      <path d="${rays}" stroke="url(#au${k})" stroke-width=".6" opacity=".5"/>
      <rect x="18" y="34" width="204" height="308" rx="4" fill="none" stroke="url(#au${k})" stroke-width="1.6"/>
      <rect x="25" y="41" width="190" height="294" rx="2" fill="none" stroke="url(#au${k})" stroke-width=".6"/>
      <path d="M18 58 L42 34M222 58 L198 34M18 318 L42 342M222 318 L198 342" fill="none" stroke="url(#au${k})" stroke-width="1.2"/>
      <circle cx="120" cy="150" r="56" fill="#0b0b0c" stroke="url(#au${k})" stroke-width="1.2"/>
      <circle cx="120" cy="150" r="50" fill="none" stroke="url(#au${k})" stroke-width=".5" stroke-dasharray="2 3"/>
      <g transform="translate(88 113) scale(.67)"><path d="${SHIELD}" fill="none" stroke="url(#au${k})" stroke-width="4.5" stroke-linejoin="round"/><path d="${SPATH}" fill="none" stroke="url(#au${k})" stroke-width="8" stroke-linecap="round"/></g>` +
    T(120, 66, 'SPORTSMASTERS', { fs: 11, ls: 5, fill: '#d6b56a' }) +
    title(292, 'PRESTIGE', { fs: 27, ls: 4, fill: `url(#av${k})`, max: 180 }) +
    T(120, 312, countTxt(p), { fs: 9, ls: 2, fam: 'Inter', w: 800, fill: '#d6b56a', max: 180 });
  return {
    bg,
    glow: 'rgba(245,196,81,.32)',
    gold: true,
    html: `<div class="pk-tex" style="background-image:${TEX.grain}"></div>${CRIMP}${wrapSVG(art)}`,
  };
}

/* ===== Édition limitée : paysage aux couleurs de la saison ===== */
function season(id, p) {
  const k = ++uid,
    n = SM.seasonId(),
    th = SM.SEASON_THEMES[n % SM.SEASON_THEMES.length],
    c = th[2];
  const winter = th[1] === 'HIVER';
  const bg = `linear-gradient(180deg, ${mix(c, '#000', 0.88)} 0%, ${mix(c, '#000', 0.6)} 55%, ${mix(c, '#fff', 0.82)} 100%)`;
  const far = mix(c, '#000', 0.78),
    near = mix(c, '#000', 0.62),
    cap = mix(c, '#fff', 0.85),
    cap2 = mix(c, '#fff', 0.45);
  const words = th[0].toUpperCase().split(' ');
  let l1 = th[0].toUpperCase(),
    l2 = '';
  if (l1.length > 11 && words.length > 1) {
    let best = 1,
      bd = 99;
    for (let i = 1; i < words.length; i++) {
      const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    l1 = words.slice(0, best).join(' ');
    l2 = words.slice(best).join(' ');
  }
  const sh = 'filter:drop-shadow(0 2px 4px rgba(0,0,0,.8))';
  const nameSvg = l2
    ? T(120, 268, l1, { fs: 25, ls: 1, fill: '#fff', max: 200, style: sh }) +
      T(120, 294, l2, { fs: 25, ls: 1, fill: '#fff', max: 200, style: sh })
    : T(120, 290, l1, { fs: 26, ls: 1, fill: '#fff', max: 200, style: sh });
  const art =
    `<defs><linearGradient id="ic${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cap}"/><stop offset="1" stop-color="${cap2}"/></linearGradient></defs>
      <g class="pk-tw" fill="${cap}"><circle cx="30" cy="60" r="1.2"/><circle cx="80" cy="90" r="1"/><circle cx="140" cy="54" r="1.3"/><circle cx="200" cy="96" r="1"/><circle cx="170" cy="140" r=".9"/><circle cx="56" cy="150" r="1.1"/></g>
      <path d="M0 300 L44 230 L70 262 L118 176 L150 232 L176 206 L240 296 L240 376 L0 376 Z" fill="${far}"/>
      ${winter ? `<path d="M118 176 L104 202 L114 198 L122 212 L132 196 Z M44 230 L36 244 L46 240 L52 248 Z M176 206 L168 218 L178 216 L186 222 Z" fill="url(#ic${k})"/>` : `<path d="M118 176 L104 202 L132 196 Z" fill="${cap2}" opacity=".5"/>`}
      <path d="M0 330 L60 286 L100 312 L150 270 L240 336 L240 376 L0 376 Z" fill="${near}"/>
      <g transform="rotate(-24 120 167)"><rect x="-60" y="150" width="360" height="34" fill="#0d0d0f"/><path d="M-60 151H300M-60 183H300" stroke="#fde68a" stroke-width="2"/>
        <text x="30" y="172.5" font-family="'Chakra Petch', sans-serif" font-weight="700" font-size="15" letter-spacing="6" fill="#fde68a">LIMITED</text>
        <text x="146" y="172" font-family="'Chakra Petch', sans-serif" font-weight="700" font-size="13" fill="#fff">SAISON ${n + 1}</text></g>
      <g transform="translate(100 74) scale(.417)"><path d="${SHIELD}" fill="none" stroke="${cap}" stroke-width="6" stroke-linejoin="round"/><path d="${SPATH}" fill="none" stroke="${cap}" stroke-width="9" stroke-linecap="round"/></g>` +
    T(120, 62, 'SPORTSMASTERS', { fs: 12, ls: 4, fill: mix(c, '#fff', 0.6) }) +
    nameSvg +
    pill(120, 319, countTxt(p), { bg: mix(c, '#000', 0.9), fg: mix(c, '#fff', 0.35) });
  return { bg, glow: c + '77', crimpOp: 0.6, html: `${CRIMP}${wrapSVG(art)}` };
}

const BUILD = { alu, holo, stadium, prestige, season };
function face(id, p) {
  const sty = styleOf(id),
    f = BUILD[sty](id, p);
  return {
    glow: f.glow,
    html: `<div class="pack-shape pk-${sty}" style="background:${f.bg};--pk-crimp:${f.crimpOp || 1}">${f.html}<div class="pk-shine${f.gold ? ' gold' : ''}"></div></div>`,
  };
}
SM.packHTML = (id, o = {}) => {
  const p = SM.getPack(id);
  if (!p) return '';
  const sty = styleOf(id),
    a = face(id, p);
  const attrs = `data-pack="${id}" data-style="${sty}" style="--pk-glow:${a.glow}"`;
  if (o.split)
    return `<div class="pack big ${o.cls || ''}" ${attrs}><div class="pack-half top">${a.html}</div><div class="pack-half bot">${face(id, p).html}</div><div class="tear-glow"></div></div>`;
  return `<div class="pack ${o.cls || ''}" ${attrs}>${a.html}</div>`;
};
