/* =====================================================================
   3. SAISONS & PASSE DE COMBAT
   ===================================================================== */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { s } from '../extras-state.js';
import { M } from '../modes.js';
import { ui } from '../../ui/ui.js';

const SEASON_LEN = SM.SEASON_LEN,
  EPOCH = SM.SEASON_EPOCH;
const TIERS = 30,
  TIER_XP = 350,
  PREMIUM_COST = 2500;
SM.season = () => {
  const id = SM.seasonId();
  const t = SM.SEASON_THEMES[id % SM.SEASON_THEMES.length];
  return { id, n: id + 1, name: t[0], cat: t[1], color: t[2], end: EPOCH + (id + 1) * SEASON_LEN };
};
const seasonState = () => {
  const S = s().season;
  const cur = SM.season();
  if (S.id !== cur.id) {
    Object.assign(S, { id: cur.id, xp: 0, premium: false, claimed: {}, claimedP: {} });
    SM.persist();
  }
  return S;
};
const tierOf = () => Math.min(TIERS, Math.floor(seasonState().xp / TIER_XP));
const freeReward = (i) =>
  i === 20
    ? { card: 'LIMITEE', fin: 'STANDARD' }
    : i % 10 === 0
      ? { packs: { legendes: 1 } }
      : i % 5 === 0
        ? { packs: { premium: 1 } }
        : i % 2
          ? { coins: 150 + i * 15 }
          : { shards: 40 + i * 6 };
const premReward = (i) =>
  i === TIERS
    ? { card: 'ICONE', fin: 'GALAXIE' }
    : i === 25
      ? { card: 'LIMITEE', fin: 'OR' }
      : i % 10 === 0
        ? { packs: { prestige: 1 } }
        : i % 5 === 0
          ? { card: i % 2 ? 'LIMITEE' : 'MOMENT', fin: 'HOLO' }
          : i % 3 === 0
            ? { packs: { legendes: 1 } }
            : { packs: { premium: 1 }, shards: 60 + i * 5 };
const rText = (r) => (r.card ? `Carte ${SM.RARITIES[r.card].label} ${SM.FINISHES[r.fin].label}` : SM.rewardText(r));
const giveR = (r) => {
  if (r.card) {
    const c = r.card === 'LIMITEE' ? SM.pickLimited() : SM.pickCard(r.card, SM.CARDS);
    SM.addCard(c, r.fin);
    ui.toast(`✨ ${U.esc(c.type === 'moment' ? c.title : c.name)} rejoint ta collection !`, 'gold');
  } else SM.grant(r);
};
SM.passReady = () => {
  const S = seasonState();
  const t = tierOf();
  let n = 0;
  for (let i = 1; i <= t; i++) {
    if (!S.claimed[i]) n++;
    if (S.premium && !S.claimedP[i]) n++;
  }
  return n;
};
const origXP = SM.addXP;
SM.addXP = (n) => {
  const S = seasonState();
  const before = tierOf();
  S.xp += n;
  const after = tierOf();
  origXP(n);
  if (after > before) setTimeout(() => ui.toast(`🏆 Passe de saison : palier ${after} atteint !`, 'gold'), 700);
};
function passView() {
  const S = seasonState(),
    se = SM.season(),
    t = tierOf();
  const into = S.xp - t * TIER_XP;
  const tiers = [];
  for (let i = 1; i <= TIERS; i++) {
    const fr = freeReward(i),
      pr = premReward(i);
    const reached = i <= t;
    tiers.push(`<div class="ps-tier ${reached ? 'reached' : ''} ${i === t + 1 ? 'next' : ''}">
        <div class="ps-num">${i}</div>
        <button class="ps-r free ${S.claimed[i] ? 'got' : reached ? 'ready' : ''}" data-cl="f${i}" ${reached && !S.claimed[i] ? '' : 'disabled'}>${S.claimed[i] ? '✅' : '🎁'}<small>${rText(fr)}</small></button>
        <button class="ps-r prem ${S.claimedP[i] ? 'got' : reached && S.premium ? 'ready' : ''} ${S.premium ? '' : 'lock'}" data-cl="p${i}" ${reached && S.premium && !S.claimedP[i] ? '' : 'disabled'}>${S.claimedP[i] ? '✅' : S.premium ? '💠' : '🔒'}<small>${rText(pr)}</small></button>
      </div>`);
  }
  return `<button class="back" data-qv="main">‹ Défis</button>
      <div class="pass-hero" style="--sc:${se.color}">
        <div><small>SAISON ${se.n}</small><h2>${U.esc(se.name)}</h2><p class="muted">Fin dans ${U.timeLeft(se.end - Date.now())} • Booster de saison : ${U.esc(SM.CATEGORIES[se.cat].name)}</p></div>
        <div class="ps-lvl"><b>${t}</b><small>/ ${TIERS}</small></div>
      </div>
      <div class="ps-xp"><div class="bar"><i style="width:${t >= TIERS ? 100 : (into / TIER_XP) * 100}%"></i></div><small>${t >= TIERS ? 'Passe terminé !' : `${into} / ${TIER_XP} XP vers le palier ${t + 1}`} • Toute l'XP gagnée (boosters, défis, matchs) compte.</small></div>
      ${S.premium ? '<p class="ps-prem-on">💠 Passe Premium actif</p>' : `<div class="ps-buy"><div><b>💠 Passe Premium</b><small>Débloque la piste premium : boosters Légendes et Prestige, Moments garantis et une Icône Galaxie au palier 30.</small></div><button class="btn purple" id="psBuy">${U.fmt(PREMIUM_COST)} 💎</button></div>`}
      <div class="ps-cols"><span></span><span>Gratuit</span><span>Premium</span></div>
      <div class="ps-track">${tiers.join('')}</div>
      ${limitedBlock()}`;
}
function passBind() {
  const main = U.$('#main');
  const S = seasonState();
  U.$$('[data-qv]', main).forEach(
    (b) =>
      (b.onclick = () => {
        ui.sub.quests = b.dataset.qv;
        ui.render();
      })
  );
  U.$$('[data-cl]', main).forEach(
    (b) =>
      (b.onclick = () => {
        const p = b.dataset.cl[0] === 'p',
          i = +b.dataset.cl.slice(1);
        const r = p ? premReward(i) : freeReward(i);
        (p ? S.claimedP : S.claimed)[i] = true;
        giveR(r);
        SM.persist();
        SM.sfx.coin();
        const rc = b.getBoundingClientRect();
        SM.fx.sparkles(rc.left + rc.width / 2, rc.top + rc.height / 2, ['#fde68a', '#fff', '#a78bfa'], 30);
        if (!r.card) ui.toast(`🎁 ${rText(r)}`, 'gold');
        ui.render();
      })
  );
  const buy = U.$('#psBuy', main);
  if (buy)
    buy.onclick = () => {
      if (s().shards < PREMIUM_COST) {
        SM.sfx.bad();
        ui.toast(`Il te faut ${U.fmt(PREMIUM_COST)} 💎`);
        return;
      }
      s().shards -= PREMIUM_COST;
      S.premium = true;
      SM.persist();
      SM.sfx.fanfare();
      SM.fx.confetti(['#a78bfa', '#fde68a', '#fff']);
      ui.toast('💠 Passe Premium débloqué !', 'gold');
      ui.render();
    };
  U.$$('[data-ltdopen]', main).forEach((b) => (b.onclick = () => SM.buyOrOpen('ltd')));
  U.$$('.ltd-grid .card', main).forEach((c) => c.addEventListener('click', () => ui.inspect(c.dataset.id)));
}
function limitedBlock() {
  const L = SM.limitedNow();
  const got = L.filter((c) => SM.owned(c.id)).length;
  const se = SM.season();
  return `<div class="ltd-box" style="--sc:${se.color}"><div class="ltd-head"><div><small>⏳ ÉDITION LIMITÉE • SAISON ${se.n}</small><h3>${U.esc(se.name)}</h3><p class="muted">${got} / ${L.length} collectées • disparaissent dans ${U.timeLeft(se.end - Date.now())}</p></div><button class="btn gold" data-ltdopen="1">Booster 500 🪙</button></div>
      <div class="ltd-grid">${L.map((c) => `<div>${SM.cardHTML(c, { locked: !SM.owned(c.id) })}</div>`).join('')}</div></div>`;
}
/* Vitrine de l'édition limitée dans la boutique */
const origShop = ui.renderShop;
ui.renderShop = () => {
  const se = SM.season(),
    L = SM.limitedNow(),
    got = L.filter((c) => SM.owned(c.id)).length;
  const hero = `<div class="ltd-hero" style="--sc:${se.color}"><div class="ltd-pack" data-open="ltd">${SM.packHTML('ltd')}</div><div class="ltd-info"><small>⏳ ÉDITION LIMITÉE • SAISON ${se.n}</small><h2>${U.esc(se.name)}</h2><p>12 cartes exclusives, disponibles seulement jusqu'à la fin de la saison. Ensuite, elles ne pourront plus jamais être obtenues.</p><div class="ltd-timer">⏱ ${U.timeLeft(se.end - Date.now())} restants • ${got}/${L.length} collectées</div><button class="btn gold" data-open="ltd" ${SM.save.coins < 500 ? 'data-poor="1"' : ''}>Ouvrir • 500 🪙</button></div></div>`;
  return hero + origShop();
};
const origQuests = M.renderQuests;
M.renderQuests = () => {
  if (ui.sub.quests === 'pass') return passView();
  const se = SM.season(),
    t = tierOf(),
    ready = SM.passReady();
  const banner = `<button class="pass-banner" data-qv="pass" style="--sc:${se.color}">${ready ? `<span class="b-dot">${ready}</span>` : ''}<span class="pb-ico">🏆</span><span><b>Saison ${se.n} : ${U.esc(se.name)}</b><small>Passe de saison • palier ${t} / ${TIERS} • fin dans ${U.timeLeft(se.end - Date.now())}</small></span><span class="pb-go">›</span></button>`;
  return banner + origQuests();
};
const origQAfter = ui.afterRender.quests;
ui.afterRender.quests = () => {
  U.$$('[data-qv]', U.$('#main')).forEach(
    (b) =>
      (b.onclick = () => {
        ui.sub.quests = b.dataset.qv;
        ui.render();
      })
  );
  if (ui.sub.quests === 'pass') {
    passBind();
    return;
  }
  origQAfter && origQAfter();
};
