/* =====================================================================
   2. ALBUM façon Panini : pages de 12 emplacements, récompense par page
   ===================================================================== */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { s } from '../extras-state.js';
import { ui } from '../../ui/ui.js';

const PER_PAGE = 12;
/* Les albums (cartes de chaque sport triées) ne changent pas pendant la partie : construits une fois.
   Avant, chaque rafraîchissement des pastilles retriait les 10 800 cartes pour chacun des 48 sports. */
let booksCache = null,
  booksFor = -1;
const albumBooks = () => {
  if (booksCache && booksFor === SM.CARDS.length) return booksCache;
  booksFor = SM.CARDS.length;
  return (booksCache = buildBooks());
};
const buildBooks = () => {
  const books = SM.SPORTS.map((sp) => ({
    key: sp.id,
    name: sp.name,
    icon: sp.icon,
    c1: sp.c1,
    c2: sp.c2,
    cards: SM.CARDS.filter((c) => c.type === 'athlete' && c.sport === sp.id).sort((a, b) => b.ovr - a.ovr),
  }));
  [
    ['pepite', 'Pépites', '❖'],
    ['moment', 'Moments de légende', '◈'],
    ['rivalite', 'Rivalités', '⚔'],
    ['icone', 'Icônes', '♛'],
  ].forEach(([t, n, i]) =>
    books.push({ key: 'sp-' + t, name: n, icon: i, c1: '#a16207', c2: '#1c1917', cards: SM.CARDS.filter((c) => c.type === t) })
  );
  return books;
};
const pageReward = (cards) => {
  const sc = cards.reduce((a, c) => a + SM.RARITIES[c.rarity].rank, 0);
  return { coins: 200 + sc * 40, shards: 30 + sc * 6 };
};
SM.albumReady = () => {
  let n = 0;
  albumBooks().forEach((b) => {
    for (let p = 0; p * PER_PAGE < b.cards.length; p++) {
      const k = b.key + ':' + p;
      if (!s().album[k] && b.cards.slice(p * PER_PAGE, (p + 1) * PER_PAGE).every((c) => SM.owned(c.id))) n++;
    }
  });
  return n;
};
function albumView() {
  const books = albumBooks();
  const st = (ui.sub.album = ui.sub.album || { b: 0, p: 0 });
  const book = books[st.b] || books[0];
  const pages = Math.ceil(book.cards.length / PER_PAGE);
  st.p = Math.min(st.p, pages - 1);
  const cards = book.cards.slice(st.p * PER_PAGE, (st.p + 1) * PER_PAGE);
  const owned = cards.filter((c) => SM.owned(c.id)).length;
  const full = owned === cards.length;
  const k = book.key + ':' + st.p;
  const claimed = s().album[k];
  const totalOwned = book.cards.filter((c) => SM.owned(c.id)).length;
  const slots = cards
    .map((c, i) => {
      const o = SM.owned(c.id);
      const n = book.cards.indexOf(c) + 1;
      return o
        ? `<div class="al-slot got">${SM.cardHTML(c, {})}</div>`
        : `<div class="al-slot empty"><span class="al-n">${n}</span><span class="al-name">${U.esc(c.type === 'moment' ? c.title : c.name)}</span><span class="al-rar" style="color:${SM.RARITIES[c.rarity].color}">${SM.RAR_ICON[c.rarity]}</span></div>`;
    })
    .join('');
  const ready = SM.albumReady();
  return `<div class="album" style="--c1:${book.c1};--c2:${book.c2}">
      <div class="al-bar">
        <select id="alBook">${books.map((b, i) => `<option value="${i}" ${i === st.b ? 'selected' : ''}>${b.icon} ${U.esc(b.name)} (${b.cards.filter((c) => SM.owned(c.id)).length}/${b.cards.length})</option>`).join('')}</select>
        ${ready ? `<span class="al-ready">🎁 ${ready} page(s) à réclamer</span>` : ''}
      </div>
      <div class="al-book">
        <div class="al-head"><span class="al-ico">${book.icon}</span><div><b>${U.esc(book.name)}</b><small>Page ${st.p + 1} / ${pages} • ${totalOwned}/${book.cards.length} cartes collées</small></div></div>
        <div class="al-page" data-dir="${ui.sub.albumDir || ''}">${slots}</div>
        <div class="al-foot">
          <button class="btn ghost" id="alPrev" ${st.p === 0 ? 'disabled' : ''}>‹</button>
          <div class="al-prog"><div class="bar"><i style="width:${(owned / cards.length) * 100}%"></i></div><small>${owned}/${cards.length} sur cette page</small></div>
          <button class="btn ghost" id="alNext" ${st.p >= pages - 1 ? 'disabled' : ''}>›</button>
        </div>
        ${claimed ? '<div class="al-done">✅ Page complétée</div>' : `<button class="btn ${full ? 'gold' : 'ghost'} wide" id="alClaim" ${full ? '' : 'disabled'}>🎁 Page complète : ${SM.rewardText(pageReward(cards))}</button>`}
      </div></div>`;
}
function albumBind() {
  const main = U.$('#main');
  const st = ui.sub.album;
  const books = albumBooks();
  U.$('#alBook', main).onchange = (e) => {
    st.b = +e.target.value;
    st.p = 0;
    ui.sub.albumDir = '';
    ui.render();
  };
  const pv = U.$('#alPrev', main),
    nx = U.$('#alNext', main);
  if (pv)
    pv.onclick = () => {
      st.p--;
      ui.sub.albumDir = 'l';
      SM.sfx.click();
      ui.render();
    };
  if (nx)
    nx.onclick = () => {
      st.p++;
      ui.sub.albumDir = 'r';
      SM.sfx.click();
      ui.render();
    };
  const cl = U.$('#alClaim', main);
  if (cl)
    cl.onclick = () => {
      const book = books[st.b];
      const cards = book.cards.slice(st.p * PER_PAGE, (st.p + 1) * PER_PAGE);
      const r = pageReward(cards);
      s().album[book.key + ':' + st.p] = true;
      SM.grant(r);
      SM.addXP(40);
      SM.persist();
      SM.sfx.fanfare();
      SM.fx.confetti(['#fde68a', '#fff', book.c1]);
      ui.toast(`📒 Page complétée : ${SM.rewardText(r)} !`, 'gold');
      ui.render();
    };
  U.$$('.al-slot.got .card', main).forEach((c) => c.addEventListener('click', () => ui.inspect(c.dataset.id)));
}
const origColl = ui.renderCollection;
ui.renderCollection = () => {
  ui.sub.coll = ui.sub.coll || { view: 'sports' };
  const html = origColl();
  const segBtn = `<button class="seg-btn ${ui.sub.coll.view === 'album' ? 'on' : ''}" data-view="album">📒 Album${SM.albumReady() ? ' <span class="b-dot">!</span>' : ''}</button>`;
  const withSeg = html.replace('<div class="seg">', '<div class="seg">' + segBtn);
  if (ui.sub.coll.view !== 'album') return withSeg;
  const i = withSeg.indexOf('</div>', withSeg.indexOf('<div class="seg">'));
  return withSeg.slice(0, i + 6) + albumView();
};
const origCollAfter = ui.afterRender.coll;
ui.afterRender.coll = () => {
  if (ui.sub.coll && ui.sub.coll.view === 'album') {
    U.$$('[data-view]', U.$('#main')).forEach(
      (b) =>
        (b.onclick = () => {
          ui.sub.coll = { view: b.dataset.view };
          ui.render();
        })
    );
    albumBind();
    return;
  }
  origCollAfter && origCollAfter();
};
