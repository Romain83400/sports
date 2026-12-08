/* ======================= FORGE & MARCHÉ ======================= */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { M } from '../modes.js';
import { ui } from '../../ui/ui.js';

M.renderForge = () => {
  const sub = ui.sub.forge || { rar: 'COMMUNE' };
  const nextOf = (r) => SM.RAR_ORDER[SM.RARITIES[r].rank + 1];
  const dupsOf = (r) =>
    SM.byRarity[r].reduce((a, c) => {
      const o = SM.owned(c.id);
      return a + (o ? o.n - 1 : 0);
    }, 0);
  const fusable = SM.RAR_ORDER.filter((r) => SM.RARITIES[r].rank <= 5);
  const avail = dupsOf(sub.rar);
  ensureMarket();
  const mk = SM.save.market;
  return `<h2 class="sec-title">🔥 Forge <small>fusionne tes doublons</small></h2>
      <div class="forge">
        <p class="muted">Sacrifie 5 doublons d'une même rareté pour obtenir 1 carte de la rareté supérieure (avec 60 % de chances que ce soit une carte qui te manque).</p>
        <div class="fuse-rars">${fusable.map((r) => `<button class="fr ${sub.rar === r ? 'on' : ''}" data-fr="${r}" style="--rc:${SM.RARITIES[r].color}"><b>${SM.RAR_ICON[r]} ${SM.RARITIES[r].label}</b><small>${dupsOf(r)} doublon(s)</small></button>`).join('')}</div>
        <div class="fuse-line"><div class="fuse-slots">${[0, 1, 2, 3, 4].map((i) => `<span class="fs ${i < avail ? 'ok' : ''}" style="--rc:${SM.RARITIES[sub.rar].color}">${SM.RAR_ICON[sub.rar]}</span>`).join('')}</div><span class="fuse-arrow">➜</span><span class="fs big" style="--rc:${SM.RARITIES[nextOf(sub.rar)].color}">${SM.RAR_ICON[nextOf(sub.rar)]}</span></div>
        <button class="btn purple wide" id="fuse" ${avail >= 5 ? '' : 'disabled'}>Fusionner 5 ${SM.RARITIES[sub.rar].label} → 1 ${SM.RARITIES[nextOf(sub.rar)].label}</button>
      </div>
      <h2 class="sec-title">⚡ Marché flash <small id="mkTimer">nouvelles offres dans ${U.timeLeft(mk.next - Date.now())}</small></h2>
      <div class="market tilt-zone">${mk.items
        .map((it, i) => {
          const c = SM.cardById[it.id];
          if (!c) return '';
          return `<div class="mk-item ${it.bought ? 'sold' : ''}">${SM.cardHTML(c, { fin: it.fin })}<button class="btn ${it.cur === 'shards' ? 'purple' : 'gold'} sm" data-buy="${i}" ${it.bought ? 'disabled' : ''}>${it.bought ? 'Acheté' : `${U.fmt(it.price)} ${it.cur === 'shards' ? '💎' : '🪙'}`}</button></div>`;
        })
        .join('')}</div>
      <button class="btn ghost wide" id="mkRefresh">🔄 Renouveler les offres (150 🪙)</button>`;
};
function ensureMarket(force) {
  const mk = SM.save.market;
  if (!force && mk.next > Date.now() && mk.items.length) return;
  const items = [];
  const rars = ['RARE', 'RARE', 'EPIQUE', 'EPIQUE', 'LEGENDAIRE', 'MYTHIQUE'];
  rars.forEach((r, i) => {
    const c = SM.pickCard(Math.random() < 0.05 && i === 5 ? 'MOMENT' : r, SM.CARDS);
    const fin = SM.rollFinish(4);
    const cur = i % 3 === 1 ? 'shards' : 'coins';
    const base = SM.RARITIES[c.rarity].craft * SM.FINISHES[fin].mult;
    items.push({ id: c.id, fin, cur, price: Math.round(cur === 'shards' ? base * 0.8 : (base * 1.6) / 10) * 10, bought: false });
  });
  const H = 4 * 3600000;
  mk.items = items;
  mk.next = Math.ceil(Date.now() / H) * H;
  SM.persist();
}
M.ensureMarket = ensureMarket;
ui.afterRender.forge = () => {
  const main = U.$('#main');
  const sub = ui.sub.forge || (ui.sub.forge = { rar: 'COMMUNE' });
  U.$$('[data-fr]', main).forEach(
    (b) =>
      (b.onclick = () => {
        sub.rar = b.dataset.fr;
        ui.render();
      })
  );
  U.$('#fuse', main).onclick = () => {
    const r = sub.rar;
    const next = SM.RAR_ORDER[SM.RARITIES[r].rank + 1];
    const dupCards = SM.byRarity[r].filter((c) => {
      const o = SM.owned(c.id);
      return o && o.n > 1;
    });
    let need = 5;
    for (const c of dupCards) {
      while (need > 0 && SM.owned(c.id).n > 1) {
        SM.removeCopy(c.id);
        need--;
      }
      if (!need) break;
    }
    if (need > 0) return;
    let pool = SM.byRarity[next];
    const miss = pool.filter((c) => !SM.owned(c.id));
    const card = miss.length && Math.random() < 0.6 ? U.pick(miss) : U.pick(pool);
    const fin = SM.rollFinish(2);
    SM.addCard(card, fin);
    SM.track('fusion', 1);
    SM.addXP(25);
    SM.persist();
    SM.walkout({ card, fin }).then(() => ui.render());
  };
  U.$$('[data-buy]', main).forEach(
    (b) =>
      (b.onclick = () => {
        const it = SM.save.market.items[+b.dataset.buy];
        if (!it || it.bought) return;
        const bal = it.cur === 'shards' ? 'shards' : 'coins';
        if (SM.save[bal] < it.price) {
          SM.sfx.bad();
          ui.toast('Pas assez de ' + (bal === 'shards' ? '💎' : '🪙'));
          return;
        }
        SM.save[bal] -= it.price;
        it.bought = true;
        const isNew = SM.addCard(SM.cardById[it.id], it.fin);
        if (isNew) SM.track('new', 1);
        SM.addXP(15);
        SM.persist();
        SM.sfx.coin();
        ui.toast(`🛒 ${U.esc(SM.cardById[it.id].name)} rejoint ta collection !`, 'gold');
        ui.render();
      })
  );
  U.$('#mkRefresh', main).onclick = () => {
    if (SM.save.coins < 150) {
      SM.sfx.bad();
      ui.toast('Il te faut 150 🪙');
      return;
    }
    SM.save.coins -= 150;
    ensureMarket(true);
    ui.render();
  };
};
