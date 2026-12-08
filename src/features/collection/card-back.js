/* =====================================================================
   1. DOS DES CARTES : fiche Wikipédia, stats détaillées, anecdote
   ===================================================================== */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { ui } from '../../ui/ui.js';

const BIO_KEY = 'sm8_bios';
let bios = {};
try {
  bios = JSON.parse(localStorage.getItem(BIO_KEY) || '{}');
} catch (e) {}
async function fetchBio(card) {
  const base = card.baseId ? SM.cardById[card.baseId] : card;
  const name = (base && base.name) || card.name;
  const key = U.slug(name);
  if (bios[key] !== undefined) return bios[key];
  let txt = '';
  for (const lang of ['fr', 'en']) {
    try {
      const r = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name.replace(/ /g, '_'))}`);
      if (!r.ok) continue;
      const d = await r.json();
      if (d.type === 'disambiguation' || !d.extract) continue;
      txt = d.extract
        .split(/(?<=\.)\s/)
        .slice(0, 3)
        .join(' ');
      break;
    } catch (e) {
      return '';
    }
  }
  bios[key] = txt;
  try {
    localStorage.setItem(BIO_KEY, JSON.stringify(bios));
  } catch (e) {}
  return txt;
}
const bar = (l, v, c) => `<div class="cb-stat"><span>${l}</span><i><b style="width:${v}%;background:${c}"></b></i><em>${v}</em></div>`;
function backHTML(card) {
  const o = SM.owned(card.id);
  const R = SM.RARITIES[card.rarity];
  const sp = SM.sportById[card.sport];
  const fin = o ? o.best : 'STANDARD';
  const F = SM.FINISHES[fin];
  const serial = o ? SM.serialOf(card, fin) : '';
  const no = SM.CARDS.indexOf(card) + 1;
  const facts = [];
  if (card.type === 'moment') facts.push(`📍 ${U.esc(card.place)}`);
  if (card.type === 'rivalite') facts.push(`⚔️ ${U.esc(card.a)} contre ${U.esc(card.b)}`);
  facts.push(
    `${U.flag(card.cc)} ${U.esc(U.country(card.cc))}${card.cc2 ? ' / ' + U.flag(card.cc2) + ' ' + U.esc(U.country(card.cc2)) : ''}`
  );
  facts.push(`${sp.icon} ${U.esc(sp.name)} • ${U.esc(SM.CATEGORIES[sp.cat].name)}`);
  return `<div class="card-back" style="--rc:${R.color};--rg:${R.glow};--c1:${sp.c1};--c2:${sp.c2}">
      <div class="cb-in">
        <div class="cb-top"><span class="cb-no">N° ${String(no).padStart(4, '0')}</span><span class="cb-rar" style="color:${R.color}">${SM.RAR_ICON[card.rarity]} ${R.label}</span></div>
        <div class="cb-name">${U.esc(card.type === 'moment' ? card.title : card.name)}</div>
        ${card.type === 'moment' ? `<div class="cb-sub">${U.esc(card.name)} • ${card.year}</div>` : ''}
        <div class="cb-facts">${facts.map((f) => `<span>${f}</span>`).join('')}</div>
        <div class="cb-stats">${bar('Note', card.ovr, R.color)}${bar('Technique', card.tec, '#38bdf8')}${bar('Physique', card.phy, '#f97316')}${bar('Mental', card.men, '#a78bfa')}</div>
        ${card.text ? `<div class="cb-quote">« ${U.esc(card.text)} »</div>` : ''}
        <div class="cb-bio" data-bio="${card.id}"><span class="muted">Chargement de la fiche…</span></div>
        <div class="cb-foot"><span>${F.label}${serial ? ' • ' + serial : ''}</span><span>${o ? '×' + o.n : 'Non possédée'}</span></div>
      </div></div>`;
}
async function fillBio(root, card) {
  const el = U.$('.cb-bio', root);
  if (!el) return;
  if (!SM.save.settings.photos || SM.photosBlocked) {
    el.innerHTML = '<span class="muted">Fiche Wikipédia disponible avec internet (version téléchargée).</span>';
    return;
  }
  const t = await fetchBio(card);
  el.innerHTML = t
    ? `<b>📖 Fiche</b> ${U.esc(t)} <small class="muted">— Wikipédia</small>`
    : '<span class="muted">Pas de fiche trouvée.</span>';
}
SM.cardBackHTML = (c) => backHTML(c);
SM.fillBio = (root, c) => fillBio(root, c);
const origInspect = ui.inspect;
ui.inspect = (id) => {
  origInspect(id);
  const sheet = U.$('#modal .sheet');
  const c = SM.cardById[id];
  if (!sheet || !c) return;
  const zone = U.$('.insp-card', sheet);
  const front = U.$('.card', zone);
  zone.insertAdjacentHTML(
    'beforeend',
    `<div class="cb-wrap hidden" style="width:${front.getBoundingClientRect().width || 300}px">${backHTML(c)}</div><button class="btn ghost flip-btn" id="iFlip">↺ Retourner la carte</button>`
  );
  const wrap = U.$('.cb-wrap', zone);
  U.$('#iFlip', sheet).onclick = () => {
    const showBack = wrap.classList.contains('hidden');
    zone.classList.add('flipping');
    SM.sfx.click();
    setTimeout(() => {
      wrap.classList.toggle('hidden', !showBack);
      front.classList.toggle('hidden', showBack);
      zone.classList.remove('flipping');
      if (showBack) fillBio(wrap, c);
    }, 180);
  };
};
