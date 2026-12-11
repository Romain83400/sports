/* ---------- Marché en ligne ---------- */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { s } from '../extras-state.js';
import { O, cardName } from './client.js';
import { hideBlocked, moderationBind, playerTag } from './moderation.js';
import { ui } from '../../ui/ui.js';

const refPrice = (id, fin) => {
  const c = SM.cardById[id];
  if (!c) return 50;
  const R = SM.RARITIES[c.rarity];
  return Math.max(10, Math.round(((R.craft || 100) * 0.6 * (SM.FINISHES[fin] ? SM.FINISHES[fin].mult || 1 : 1)) / 10) * 10);
};
const sellable = () =>
  SM.CARDS.filter((c) => {
    const o = SM.owned(c.id);
    return o && o.n > 1;
  }).sort((a, b) => SM.RARITIES[b.rarity].rank - SM.RARITIES[a.rarity].rank || cardName(a.id).localeCompare(cardName(b.id)));
export function marketView() {
  const f = ui.sub.market || (ui.sub.market = { q: '', rar: 'ALL', fin: 'ALL', sort: 'new' });
  const sel = sellable();
  return `<div class="on-box mk-sell"><h3>💰 Vendre un doublon</h3><p class="muted small">Ta carte est mise en vente contre des pièces. Elle est retirée de ta collection jusqu'à la vente ou l'annulation. Le marché prend ${O.MARKET_TAX * 100} % du prix.</p>
      <select id="mkCard"><option value="">Choisis un doublon…</option>${sel.map((c) => `<option value="${c.id}">${SM.RAR_ICON[c.rarity]} ${U.esc(cardName(c.id))} (×${SM.owned(c.id).n})</option>`).join('')}</select>
      <div class="mk-row"><select id="mkFin" disabled><option>Finition</option></select><input id="mkPrice" type="number" min="10" max="1000000" step="10" placeholder="Prix 🪙" inputmode="numeric"/></div>
      <div id="mkPrev" class="mk-prev"></div>
      <button class="btn gold wide" id="mkSell" disabled>Mettre en vente</button></div>
      <div class="on-box"><h3>🛒 Cartes en vente</h3>
      <div class="filters mk-filters">
        <input type="search" id="mkQ" placeholder="🔍 Nom, sport…" value="${U.esc(f.q)}"/>
        <select id="mkRar"><option value="ALL">Toutes raretés</option>${SM.RAR_ORDER.slice()
          .reverse()
          .map((r) => `<option value="${r}" ${f.rar === r ? 'selected' : ''}>${SM.RAR_ICON[r]} ${SM.RARITIES[r].label}</option>`)
          .join('')}</select>
        <select id="mkFinF"><option value="ALL">Toutes finitions</option>${SM.FIN_ORDER.slice()
          .reverse()
          .map((k) => `<option value="${k}" ${f.fin === k ? 'selected' : ''}>${SM.FINISHES[k].label}</option>`)
          .join('')}</select>
        <select id="mkSort">${[
          ['new', 'Plus récentes'],
          ['cheap', 'Prix croissant'],
          ['dear', 'Prix décroissant'],
          ['rar', 'Rareté'],
        ]
          .map(([k, l]) => `<option value="${k}" ${f.sort === k ? 'selected' : ''}>${l}</option>`)
          .join('')}</select>
      </div><div id="mkList"><p class="muted">Chargement du marché…</p></div></div>
      <div class="on-box"><h3>🏷️ Mes ventes</h3><div id="mkMine"><p class="muted">Chargement…</p></div></div>`;
}
export async function marketBind(main) {
  const f = ui.sub.market;
  const cardSel = U.$('#mkCard', main),
    finSel = U.$('#mkFin', main),
    price = U.$('#mkPrice', main),
    prev = U.$('#mkPrev', main),
    btn = U.$('#mkSell', main);
  const preview = () => {
    const id = cardSel.value,
      fin = finSel.value;
    if (!id) {
      prev.innerHTML = '';
      btn.disabled = true;
      return;
    }
    const p = Math.round(+price.value || 0);
    btn.disabled = !(p >= 10);
    prev.innerHTML = `<div class="mk-mini">${SM.cardHTML(SM.cardById[id], { fin })}</div><div class="muted small">Prix conseillé : <b>${U.fmt(refPrice(id, fin))} 🪙</b>${p >= 10 ? `<br>Tu recevras <b>${U.fmt(Math.floor(p * (1 - O.MARKET_TAX)))} 🪙</b> à la vente` : ''}</div>`;
    SM.hydrate(prev);
  };
  cardSel.onchange = () => {
    const o = SM.owned(cardSel.value);
    finSel.disabled = !o;
    finSel.innerHTML = o
      ? SM.FIN_ORDER.slice()
          .reverse()
          .filter((k) => o.fin[k] > 0)
          .map((k) => `<option value="${k}">${SM.FINISHES[k].label} (×${o.fin[k]})</option>`)
          .join('')
      : '<option>Finition</option>';
    if (o) price.value = refPrice(cardSel.value, finSel.value);
    preview();
  };
  finSel.onchange = () => {
    price.value = refPrice(cardSel.value, finSel.value);
    preview();
  };
  price.oninput = preview;
  btn.onclick = async () => {
    btn.disabled = true;
    try {
      await O.sell(cardSel.value, finSel.value, price.value);
      SM.sfx.coin && SM.sfx.coin();
      ui.toast('🏷️ Carte mise en vente', 'green');
      ui.render();
    } catch (e) {
      btn.disabled = false;
      ui.toast(U.esc(e.message));
    }
  };
  const upd = (k, v) => {
    f[k] = v;
    draw();
  };
  let tm;
  U.$('#mkQ', main).oninput = (e) => {
    clearTimeout(tm);
    tm = setTimeout(() => upd('q', e.target.value), 200);
  };
  U.$('#mkRar', main).onchange = (e) => upd('rar', e.target.value);
  U.$('#mkFinF', main).onchange = (e) => upd('fin', e.target.value);
  U.$('#mkSort', main).onchange = (e) => upd('sort', e.target.value);
  let all = [],
    mine = [];
  const row = (l, act) => {
    const c = SM.cardById[l.card];
    if (!c) return '';
    const sp = SM.sportById[c.sport];
    return `<div class="omk-item"><div class="omk-c" data-full="${c.id}" data-fin="${l.fin || 'STANDARD'}">${SM.cardHTML(c, { fin: l.fin || 'STANDARD' })}</div><div class="omk-info"><b>${U.esc(cardName(c.id))}</b><small>${sp.icon} ${U.esc(sp.name)} • ${SM.RARITIES[c.rarity].label}${l.fin && l.fin !== 'STANDARD' ? ' • ✨ ' + SM.FINISHES[l.fin].label : ''}</small><small class="muted">${l.seller_pseudo ? 'par ' + playerTag(l.seller_id, l.seller_pseudo) : ''}${!SM.owned(c.id) && l.seller_id !== O.uid() ? ' • <span class="mk-new">Pas dans ta collection</span>' : ''}</small><div class="omk-price">${U.fmt(l.price)} 🪙</div>${act}</div></div>`;
  };
  const draw = () => {
    const box = U.$('#mkList', main);
    if (!box) return;
    const nq = (f.q || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
    let L = hideBlocked(all, (l) => l.seller_id)
      .filter((l) => l.seller_id !== O.uid())
      .filter((l) => {
        const c = SM.cardById[l.card];
        if (!c) return false;
        if (f.rar !== 'ALL' && c.rarity !== f.rar) return false;
        if (f.fin !== 'ALL' && (l.fin || 'STANDARD') !== f.fin) return false;
        if (nq) {
          const hay = (cardName(c.id) + ' ' + c.name + ' ' + SM.sportById[c.sport].name).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
          if (!hay.includes(nq)) return false;
        }
        return true;
      });
    L.sort((a, b) =>
      f.sort === 'cheap'
        ? a.price - b.price
        : f.sort === 'dear'
          ? b.price - a.price
          : f.sort === 'rar'
            ? SM.RARITIES[SM.cardById[b.card].rarity].rank - SM.RARITIES[SM.cardById[a.card].rarity].rank
            : new Date(b.created_at) - new Date(a.created_at)
    );
    box.innerHTML = L.length
      ? `<div class="omk-grid">${L.map((l) => row(l, `<button class="btn ${s().coins >= l.price ? 'green' : 'ghost'}" data-buy="${l.id}" ${s().coins >= l.price ? '' : 'disabled'}>Acheter</button>`)).join('')}</div>`
      : '<p class="muted">Aucune carte en vente avec ces filtres.</p>';
    SM.hydrate(box);
    moderationBind(box, draw);
    U.$$('[data-buy]', box).forEach(
      (b) =>
        (b.onclick = async () => {
          const l = all.find((x) => String(x.id) === b.dataset.buy);
          b.disabled = true;
          try {
            await O.buy(l);
            SM.sfx.fanfare();
            ui.toast(`🛒 ${U.esc(cardName(l.card))} rejoint ta collection !`, 'gold');
            ui.render();
          } catch (e) {
            b.disabled = false;
            ui.toast(U.esc(e.message));
          }
        })
    );
    U.$$('[data-full]', box).forEach(
      (c) => (c.onclick = () => SM.fullscreenCard && SM.fullscreenCard(c.dataset.full, { fin: c.dataset.fin }))
    );
  };
  try {
    await O.collectSales().catch(() => {});
    [all, mine] = await Promise.all([O.listings(), O.myListings()]);
    draw();
    const mb = U.$('#mkMine', main);
    mb.innerHTML = mine.length
      ? `<div class="omk-grid">${mine.map((l) => row(l, l.status === 'open' ? `<button class="btn ghost" data-unl="${l.id}">Retirer de la vente</button>` : `<span class="mk-st ${l.status}">${l.status === 'sold' ? 'Vendue ✓' : 'Retirée'}</span>`)).join('')}</div>`
      : '<p class="muted">Tu n\'as encore rien mis en vente.</p>';
    SM.hydrate(mb);
    U.$$('[data-unl]', mb).forEach(
      (b) =>
        (b.onclick = async () => {
          b.disabled = true;
          try {
            await O.unlist(mine.find((x) => String(x.id) === b.dataset.unl));
            ui.toast('Carte retirée et rendue');
            ui.render();
          } catch (e) {
            b.disabled = false;
            ui.toast(U.esc(e.message));
            ui.render();
          }
        })
    );
  } catch (e) {
    const box = U.$('#mkList', main);
    const msg = /listings|relation|schema/i.test(e.message)
      ? "Le marché n'est pas encore activé sur ton serveur : exécute la partie « Marché » du fichier supabase.sql."
      : e.message === 'Failed to fetch'
        ? 'Serveur injoignable.'
        : e.message;
    if (box) box.innerHTML = `<p class="muted">${U.esc(msg)}</p>`;
    const mb = U.$('#mkMine', main);
    if (mb) mb.innerHTML = '';
  }
}
