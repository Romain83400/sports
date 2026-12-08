/* ======================= BOUTIQUE ======================= */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { ui } from '../../ui/ui.js';

function packTile(id, o = {}) {
  const p = SM.getPack(id);
  const btn = o.inv
    ? `<button class="btn gold" data-open="${id}" data-mode="inventory">Ouvrir ×${SM.save.packs[id]}</button>`
    : id === 'free'
      ? `<button class="btn green" data-open="free" ${SM.save.freeCharges ? '' : 'disabled'} id="freeBtn">${SM.save.freeCharges ? `Ouvrir (${SM.save.freeCharges}/${SM.FREE_MAX})` : 'Bientôt…'}</button>`
      : `<button class="btn ${p.cost >= 1000 ? 'gold' : 'blue'}" data-open="${id}" ${SM.save.coins < p.cost ? 'data-poor="1"' : ''}>${U.fmt(p.cost)} 🪙</button>`;
  return `<div class="pack-tile ${o.cls || ''}">
      <div class="pack-wrap" data-open="${id}" ${o.inv ? 'data-mode="inventory"' : ''}>${SM.packHTML(id)}${o.inv ? `<span class="inv-count">×${SM.save.packs[id]}</span>` : ''}</div>
      <div class="pt-name">${U.esc(p.name)}</div>
      <div class="pt-tag">${id === 'free' ? `<span id="freeTimer">${p.tag}</span>` : U.esc(p.tag)}</div>
      ${btn}
    </div>`;
}
ui.renderShop = () => {
  const s = SM.save;
  const daily = s.daily.last !== U.today();
  const inv = Object.keys(s.packs).filter((k) => s.packs[k] > 0 && SM.getPack(k));
  const ds = SM.dailySports();
  const cat = SM.weekCategory();
  const pity = (v, max, lbl, cls) =>
    `<div class="pity ${cls}"><div class="pity-top"><span>${lbl}</span><b>${Math.max(0, max - v)}</b></div><div class="bar"><i style="width:${Math.min(100, (v / max) * 100)}%"></i></div></div>`;
  return `
      ${daily ? `<button class="banner daily-banner" id="openDaily"><span class="b-ico">🎁</span><span><b>Récompense du jour prête !</b><small>Jour ${(s.daily.streak % 7) + 1}/7 de ta série — touche pour la récupérer</small></span><span class="b-go">›</span></button>` : ''}
      ${inv.length ? `<h2 class="sec-title">🎒 Mes boosters</h2><div class="shelf inv">${inv.map((k) => packTile(k, { inv: true })).join('')}</div>` : ''}
      <h2 class="sec-title">⚡ Boosters du jour <small>renouvelés à minuit</small></h2>
      <div class="shelf">${packTile('free', { cls: 'hl' })}${ds.map((sp) => packTile('sport:' + sp.id)).join('')}${packTile('cat:' + cat)}</div>
      <h2 class="sec-title">🎴 Collection</h2>
      <div class="shelf">${packTile('classic')}${packTile('france')}${packTile('premium')}</div>
      <h2 class="sec-title">👑 Haut de gamme</h2>
      <div class="shelf">${packTile('legendes', { cls: 'lux' })}${packTile('prestige', { cls: 'lux' })}</div>
      <h2 class="sec-title">🎯 Garanties <small>compteurs de chance</small></h2>
      <div class="pity-row">
        ${pity(s.pity.epic, 10, '✦ Épique+ garantie dans', 'p-epic')}
        ${pity(s.pity.leg, 40, '✪ Légendaire+ garantie dans', 'p-leg')}
        ${pity(s.pity.special, 120, '◈ Carte spéciale dans', 'p-spe')}
      </div>
      <div class="rates"><details><summary>Taux d'apparition par carte (booster Classique)</summary>
        <div class="rates-grid">${SM.RAR_ORDER.filter((r) => SM.RARITIES[r].weight > 0)
          .map((r) => {
            const R = SM.RARITIES[r];
            const tot = SM.RAR_ORDER.reduce((a, k) => a + SM.RARITIES[k].weight, 0);
            return `<span style="color:${R.color}">${SM.RAR_ICON[r]} ${R.label}</span><b>${((R.weight / tot) * 100).toFixed(R.weight < 1 ? 2 : 1)} %</b>`;
          })
          .join('')}</div>
        <p class="muted">Finitions (indépendantes de la rareté) : Holo 10 % • Glace brisée 5 % • Réfracteur 3,5 % • Or numérotée /50 1,5 % • Galaxie 1 % • Prisme 0,5 % • Autographe 0,4 % • Matière noire 1/1 0,08 %. Cartes spéciales : Pépite, Moment de légende, Rivalité, Icône. Les boosters haut de gamme multiplient ces chances.</p>
      </details></div>`;
};
ui.afterRender.shop = () => {
  U.$$('[data-open]', U.$('#main')).forEach((b) =>
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = b.dataset.open;
      const mode = b.dataset.mode;
      if (b.disabled) return;
      SM.sfx.click();
      SM.buyOrOpen(id, mode);
    })
  );
  const d = U.$('#openDaily');
  if (d) d.onclick = () => SM.modes.dailyModal();
};
