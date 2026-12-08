/* ======================= RENDU D'UNE CARTE ======================= */
import { SM } from '../core/sm.js';
import { U } from '../core/utils.js';

const RAR_ICON = {
  COMMUNE: '●',
  PEU_COMMUNE: '◆',
  RARE: '★',
  EPIQUE: '✦',
  LEGENDAIRE: '✪',
  MYTHIQUE: '✹',
  PEPITE: '❖',
  MOMENT: '◈',
  RIVALITE: '⚔',
  ICONE: '♛',
  LIMITEE: '⏳',
};
SM.RAR_ICON = RAR_ICON;
const photoImg = (card, key, cls = '') =>
  `<img class="c-photo ${cls}" data-pk="${U.esc(key)}" data-cid="${card.id}" alt="" decoding="async" />`;
SM.serialOf = (card, fin) => {
  const F = SM.FINISHES[fin];
  if (!F || !F.serial) return '';
  return F.serial === 1 ? '1/1' : `${(U.hash(card.id + fin) % F.serial) + 1}/${F.serial}`;
};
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
    const A = SM.cardById[card.aId],
      B = SM.cardById[card.bId];
    art = `<div class="c-split"><div class="c-half l">${SM.avatarSVG(A)}${photos ? photoImg(A, 'A:' + A.id) : ''}</div><div class="c-half r">${SM.avatarSVG(B)}${photos ? photoImg(B, 'A:' + B.id) : ''}</div><div class="c-vs">VS</div></div>`;
  } else {
    const key = 'A:' + (card.baseId || card.id);
    art = `${card.type === 'limited' ? `<div class="c-ltd"><span>LTD</span><b>${String(card.no).padStart(2, '0')}/12</b></div>` : ''}${card.type === 'pepite' ? '<div class="c-spark"></div>' : ''}<div class="c-ghost">${sp.icon}</div>${SM.avatarSVG(card)}${photos ? photoImg(card, key) : ''}`;
  }
  const banners = {
    moment: 'MOMENT DE LÉGENDE',
    icone: 'ICÔNE',
    pepite: 'PÉPITE',
    rivalite: 'RIVALITÉ',
    limited: `ÉDITION LIMITÉE • S${(card.season || 0) + 1}`,
  };
  const banner = banners[card.type] ? `<div class="c-banner">${banners[card.type]}</div>` : '';
  const title =
    (card.type === 'moment' || card.type === 'rivalite') && !o.hideName ? `<div class="c-title">${U.esc(card.title)}</div>` : '';
  const sub = card.type === 'moment' ? `${U.esc(card.place)}` : `${sp.icon} ${U.esc(sp.name)}`;
  const signTxt =
    fin === 'AUTO' && !locked
      ? card.type === 'rivalite'
        ? card.a.split(' ').slice(-1)[0] + ' & ' + card.b.split(' ').slice(-1)[0]
        : card.name
      : '';
  const sign = signTxt
    ? `<div class="c-sign" style="--sfs:${Math.min(12.5, Math.max(7.5, 150 / signTxt.length)).toFixed(1)}cqw">${U.esc(signTxt)}</div>`
    : '';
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
  for (let side = -1; side <= 1; side += 2)
    for (let i = 0; i < 7; i++) {
      const a = ((-100 + i * 24) * Math.PI) / 180;
      const x = 50 + side * Math.cos(a) * 40,
        y = 52 + Math.sin(a) * -40;
      s += `<ellipse cx="${x.toFixed(1)}" cy="${(100 - y).toFixed(1)}" rx="3" ry="7" transform="rotate(${(side * (i * 24 - 10)).toFixed(0)} ${x.toFixed(1)} ${(100 - y).toFixed(1)})" fill="rgba(253,230,138,.55)"/>`;
    }
  return s;
}
