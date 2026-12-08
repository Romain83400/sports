/* =====================================================================
   5. EN LIGNE (Supabase) : compte, sauvegarde, classement, échanges
   ===================================================================== */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { s } from '../extras-state.js';
import { duelTeamPayload } from './duel-state.js';
import { ui } from '../../ui/ui.js';

// Retire un exemplaire d'une finition précise (on garde toujours au moins une carte)
function takeCopy(id, fin) {
  const o = SM.save.coll[id];
  if (!o || o.n < 2 || !(o.fin[fin] > 0)) return false;
  o.fin[fin]--;
  if (!o.fin[fin]) delete o.fin[fin];
  o.n--;
  if (!o.fin[o.best])
    o.best =
      SM.FIN_ORDER.slice()
        .reverse()
        .find((k) => o.fin[k] > 0) || 'STANDARD';
  return true;
}
// Rows written by other players are untrusted: only keep finishes the game knows
// (they end up in HTML attributes and in SM.FINISHES lookups).
const safeFin = (f) => (Object.prototype.hasOwnProperty.call(SM.FINISHES, f) ? f : 'STANDARD');
const cleanRow = (r) => {
  if (r && typeof r === 'object') {
    if ('fin' in r) r.fin = safeFin(r.fin);
    if ('give_fin' in r) r.give_fin = safeFin(r.give_fin);
  }
  return r;
};
const cleanRows = (x) => (Array.isArray(x) ? x.map(cleanRow) : cleanRow(x));
const ON_KEY = 'sm8_online';
export let cfg = {};
try {
  cfg = JSON.parse(localStorage.getItem(ON_KEY) || '{}');
} catch (e) {}
export const saveCfg = () => {
  try {
    localStorage.setItem(ON_KEY, JSON.stringify(cfg));
  } catch (e) {}
};
export const resetCfg = () => {
  cfg = {};
  saveCfg();
};
export const O = (SM.online = {
  configured: () => !!(cfg.url && cfg.key),
  logged: () => !!(cfg.session && cfg.session.access_token),
  pseudo: () => cfg.pseudo || '',
  async req(path, opt = {}) {
    const h = { apikey: cfg.key, 'Content-Type': 'application/json', ...(opt.headers || {}) };
    if (cfg.session && !opt.noAuth) h.Authorization = 'Bearer ' + cfg.session.access_token;
    let r = await fetch(cfg.url.replace(/\/$/, '') + path, { ...opt, headers: h });
    if (r.status === 401 && cfg.session && cfg.session.refresh_token && !opt.retried) {
      if (await O.refresh()) return O.req(path, { ...opt, retried: true });
    }
    const txt = await r.text();
    let data;
    try {
      data = txt ? JSON.parse(txt) : null;
    } catch (e) {
      data = txt;
    }
    if (!r.ok) throw new Error((data && (data.msg || data.message || data.error_description || data.error)) || 'Erreur ' + r.status);
    return cleanRows(data);
  },
  async refresh() {
    try {
      const d = await O.req('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: cfg.session.refresh_token }),
        noAuth: true,
        retried: true,
      });
      cfg.session = d;
      saveCfg();
      return true;
    } catch (e) {
      return false;
    }
  },
  async signup(email, password, pseudo) {
    const d = await O.req('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email, password }), noAuth: true });
    if (!d.access_token) throw new Error('Compte créé : confirme ton e-mail (lien reçu), puis connecte-toi.');
    cfg.session = d;
    cfg.pseudo = pseudo;
    saveCfg();
    await O.pushProfile();
    return d;
  },
  async login(email, password) {
    const d = await O.req('/auth/v1/token?grant_type=password', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      noAuth: true,
    });
    cfg.session = d;
    saveCfg();
    const p = await O.req(`/rest/v1/profiles?id=eq.${d.user.id}&select=pseudo`);
    if (p && p[0]) {
      cfg.pseudo = p[0].pseudo;
      saveCfg();
    }
    return d;
  },
  logout() {
    cfg.session = null;
    saveCfg();
  },
  uid: () => cfg.session && cfg.session.user && cfg.session.user.id,
  async pushProfile() {
    if (!O.logged()) return;
    const body = {
      id: O.uid(),
      pseudo: cfg.pseudo || 'Joueur',
      score: SM.collectionScore(),
      uniq: SM.uniqueCount(),
      level: s().level,
      team: duelTeamPayload(),
      updated_at: new Date().toISOString(),
    };
    await O.req('/rest/v1/profiles', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(body) });
  },
  async pushSave() {
    if (!O.logged()) return;
    await O.pushProfile();
    await O.req('/rest/v1/saves', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({ id: O.uid(), data: s(), updated_at: new Date().toISOString() }),
    });
    cfg.lastSync = Date.now();
    saveCfg();
  },
  async pullSave() {
    const d = await O.req(`/rest/v1/saves?id=eq.${O.uid()}&select=data,updated_at`);
    return d && d[0];
  },
  async leaderboard() {
    return O.req('/rest/v1/profiles?select=id,pseudo,score,uniq,level&order=score.desc&limit=50');
  },
  async trades() {
    return O.req('/rest/v1/trades?status=eq.open&select=*&order=created_at.desc&limit=60');
  },
  async myTrades() {
    return O.req(`/rest/v1/trades?from_id=eq.${O.uid()}&select=*&order=created_at.desc&limit=40`);
  },
  async offer(give, want) {
    const o = SM.owned(give);
    if (!o || o.n < 2) throw new Error('Il faut au moins un doublon de cette carte.');
    const fin = SM.FIN_ORDER.find((k) => o.fin[k] > 0 && (k !== o.best || o.fin[k] > 1)) || 'STANDARD';
    SM.removeCopy(give, fin);
    try {
      await O.req('/rest/v1/trades', {
        method: 'POST',
        body: JSON.stringify({ from_id: O.uid(), from_pseudo: cfg.pseudo, give_card: give, give_fin: fin, want_card: want }),
      });
    } catch (e) {
      SM.addCard(SM.cardById[give], fin);
      throw e;
    }
    SM.persist();
    await O.pushSave();
  },
  async accept(t) {
    const o = SM.owned(t.want_card);
    if (!o || o.n < 2) throw new Error('Il te faut un doublon de la carte demandée.');
    const d = await O.req('/rest/v1/rpc/accept_trade', { method: 'POST', body: JSON.stringify({ trade_id: t.id }) });
    if (!d || !d.id) throw new Error("Échange déjà pris par quelqu'un d'autre.");
    SM.removeCopy(t.want_card);
    SM.addCard(SM.cardById[t.give_card], t.give_fin || 'STANDARD');
    SM.persist();
    await O.pushSave();
  },
  async cancel(t) {
    await O.req(`/rest/v1/trades?id=eq.${t.id}&status=eq.open`, { method: 'PATCH', body: JSON.stringify({ status: 'cancelled' }) });
    SM.addCard(SM.cardById[t.give_card], t.give_fin || 'STANDARD');
    SM.persist();
  },
  /* ---- Marché : vendre ses doublons contre des pièces ---- */
  MARKET_TAX: 0.05,
  async listings() {
    return O.req('/rest/v1/listings?status=eq.open&select=*&order=created_at.desc&limit=200');
  },
  async myListings() {
    return O.req(`/rest/v1/listings?seller_id=eq.${O.uid()}&select=*&order=created_at.desc&limit=60`);
  },
  async sell(card, fin, price) {
    const o = SM.owned(card);
    price = Math.round(+price);
    if (!o || o.n < 2) throw new Error('Tu ne peux vendre que des doublons (il faut garder un exemplaire).');
    if (!(o.fin[fin] > 0)) throw new Error("Tu n'as pas cette finition.");
    if (!(price >= 10 && price <= 1000000)) throw new Error('Prix entre 10 et 1 000 000 🪙.');
    takeCopy(card, fin);
    try {
      await O.req('/rest/v1/listings', {
        method: 'POST',
        body: JSON.stringify({ seller_id: O.uid(), seller_pseudo: cfg.pseudo, card, fin, price }),
      });
    } catch (e) {
      SM.addCard(SM.cardById[card], fin);
      SM.persist();
      throw e;
    }
    SM.persist();
    await O.pushSave();
  },
  async buy(l) {
    if (s().coins < l.price) throw new Error(`Il te manque ${U.fmt(l.price - s().coins)} 🪙.`);
    const d = await O.req('/rest/v1/rpc/buy_listing', { method: 'POST', body: JSON.stringify({ listing_id: l.id }) });
    if (!d || !d.id) throw new Error("Trop tard : cette carte vient d'être achetée.");
    s().coins -= l.price;
    SM.addCard(SM.cardById[l.card], l.fin || 'STANDARD');
    SM.track && SM.track('market', 1);
    SM.persist();
    ui.refreshHUD();
    await O.pushSave();
  },
  async unlist(l) {
    const d = await O.req(`/rest/v1/listings?id=eq.${l.id}&status=eq.open`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ status: 'cancelled' }),
    });
    if (!d || !d.length) throw new Error('Cette carte a déjà été vendue.');
    SM.addCard(SM.cardById[l.card], l.fin || 'STANDARD');
    SM.persist();
    await O.pushSave();
  },
  async collectSales() {
    const sold = await O.req('/rest/v1/rpc/claim_sales', { method: 'POST', body: '{}' });
    let gain = 0;
    for (const l of sold || []) {
      const g = Math.floor(l.price * (1 - O.MARKET_TAX));
      gain += g;
      ui.toast(`💰 Vendu : ${U.esc(cardName(l.card))} • +${U.fmt(g)} 🪙`, 'gold');
    }
    if (gain) {
      s().coins += gain;
      SM.persist();
      ui.refreshHUD();
      await O.pushSave();
    }
    return gain;
  },
  async collect() {
    if (!O.logged()) return 0;
    const done = await O.req(`/rest/v1/trades?from_id=eq.${O.uid()}&status=eq.done&claimed=eq.false&select=*`);
    let n = 0;
    for (const t of done || []) {
      await O.req(`/rest/v1/trades?id=eq.${t.id}`, { method: 'PATCH', body: JSON.stringify({ claimed: true }) });
      const c = SM.cardById[t.want_card];
      if (c) {
        SM.addCard(c, 'STANDARD');
        n++;
        ui.toast(`🔁 Échange conclu : tu reçois ${U.esc(c.name)} !`, 'gold');
      }
    }
    if (n) {
      SM.persist();
      await O.pushSave();
    }
    try {
      await O.collectSales();
    } catch (e) {}
    return n;
  },
});
// synchronisation automatique toutes les 2 minutes si connecté
setInterval(() => {
  if (O.logged() && document.visibilityState === 'visible')
    O.pushSave()
      .then(() => O.collect())
      .catch(() => {});
}, 120000);
setTimeout(() => {
  if (O.logged()) O.collect().catch(() => {});
}, 4000);

export const cardName = (id) => {
  const c = SM.cardById[id];
  return c ? (c.type === 'moment' ? c.title : c.name) : id;
};
