/* =====================================================================
   5. EN LIGNE (Supabase) : compte, sauvegarde, classement, échanges
   ===================================================================== */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { s } from '../extras-state.js';
import { duelTeamPayload } from './duel-state.js';
import { ui } from '../../ui/ui.js';
import { BUILT_IN, hasBuiltInServer } from './config.js';
import { on } from '../../core/bus.js';
import { TIMEOUT_MS, backoff, shouldRetry } from './net-rules.js';

// La partie a changé sur cet appareil depuis le dernier envoi au serveur
let changed = true;
on('state:changed', (d) => {
  if (d && d.source === 'local') changed = true;
});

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
// Reads the settings again (another tab signed in or out).
export const reloadCfg = () => {
  try {
    cfg = JSON.parse(localStorage.getItem(ON_KEY) || '{}');
  } catch (e) {
    cfg = {};
  }
  useBuiltIn();
};
export const ON_STORAGE_KEY = ON_KEY;
export const saveCfg = () => {
  try {
    localStorage.setItem(ON_KEY, JSON.stringify(cfg));
  } catch (e) {}
};
// A server written into the site at build time always wins over one typed by the player.
const useBuiltIn = () => {
  if (hasBuiltInServer() && (cfg.url !== BUILT_IN.url || cfg.key !== BUILT_IN.key)) {
    if (cfg.url && cfg.url !== BUILT_IN.url) cfg.session = null; // a session from another server is useless here
    cfg.url = BUILT_IN.url;
    cfg.key = BUILT_IN.key;
    saveCfg();
  }
};
useBuiltIn();
export const resetCfg = () => {
  cfg = {};
  useBuiltIn();
  saveCfg();
};
// Where Supabase sends players back after the links in its e-mails (account confirmation, new password).
const backUrl = () => encodeURIComponent(location.origin + location.pathname);
// Cloudflare Turnstile token, when the anti-robot check is enabled in Supabase.
const security = (captcha) => (captcha ? { gotrue_meta_security: { captcha_token: captcha } } : {});
const logoutHooks = [];
export const O = (SM.online = {
  configured: () => !!(cfg.url && cfg.key),
  builtIn: hasBuiltInServer,
  logged: () => !!(cfg.session && cfg.session.access_token),
  pseudo: () => cfg.pseudo || '',
  async req(path, opt = {}) {
    const h = { apikey: cfg.key, 'Content-Type': 'application/json', ...(opt.headers || {}) };
    if (cfg.session && !opt.noAuth) h.Authorization = 'Bearer ' + cfg.session.access_token;
    // Délai maximum, et nouvel essai des lectures seulement (features/online/net-rules.js)
    let r, err, late;
    const { timeout, noRetry, retried, ...init } = opt;
    for (let attempt = 0; ; attempt++) {
      const ctl = typeof AbortController === 'function' ? new AbortController() : null;
      const tm = ctl && setTimeout(() => ctl.abort(), timeout || TIMEOUT_MS);
      r = null;
      try {
        r = await fetch(cfg.url.replace(/\/$/, '') + path, { ...init, headers: h, signal: ctl ? ctl.signal : undefined });
      } catch (e) {
        err = e;
        late = !!(ctl && ctl.signal.aborted);
      } finally {
        clearTimeout(tm);
      }
      const online = typeof navigator === 'undefined' || navigator.onLine !== false;
      if (!shouldRetry({ method: init.method, attempt, status: r ? r.status : 0, online, noRetry })) break;
      await new Promise((ok) => setTimeout(ok, backoff(attempt)));
    }
    if (!r)
      throw new Error(
        late ? 'Serveur injoignable : il ne répond pas. Réessaie dans un instant.' : 'Serveur injoignable. Vérifie ta connexion internet.',
        { cause: err }
      );
    if (r.status === 401 && cfg.session && !opt.noAuth && !retried) {
      if (cfg.session.refresh_token && (await O.refresh())) return O.req(path, { ...opt, retried: true });
      // The session can no longer be renewed (expired, password changed elsewhere): back to the sign-in screen.
      O.logout();
      throw new Error('Session expirée : reconnecte-toi.');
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
  // true when another player already uses this pseudo (case ignored). Needs the « Comptes (v9.5) » part of supabase.sql;
  // on an older database the check is skipped.
  async pseudoTaken(pseudo) {
    try {
      return (await O.req('/rest/v1/rpc/pseudo_taken', { method: 'POST', body: JSON.stringify({ p: pseudo }), noAuth: true })) === true;
    } catch (e) {
      return false;
    }
  },
  // Returns 'logged' when the player is signed in at once, 'confirm' when Supabase sent a confirmation e-mail first.
  async signup(email, password, pseudo, captcha) {
    if (await O.pseudoTaken(pseudo)) throw new Error('Ce pseudo est déjà pris, choisis-en un autre.');
    const d = await O.req('/auth/v1/signup?redirect_to=' + backUrl(), {
      method: 'POST',
      // the pseudo is kept with the account, so it survives the e-mail confirmation
      body: JSON.stringify({ email, password, data: { pseudo }, ...security(captcha) }),
      noAuth: true,
    });
    cfg.pseudo = pseudo;
    if (!d.access_token) {
      saveCfg();
      return 'confirm';
    }
    cfg.session = d;
    saveCfg();
    await O.pushProfile();
    return 'logged';
  },
  async login(email, password, captcha) {
    const d = await O.req('/auth/v1/token?grant_type=password', {
      method: 'POST',
      body: JSON.stringify({ email, password, ...security(captcha) }),
      noAuth: true,
    });
    cfg.session = d;
    saveCfg();
    await O.loadPseudo();
    return d;
  },
  // Pseudo from the public profile, or else the one given at sign-up (first login after confirming the e-mail).
  async loadPseudo() {
    const p = await O.req(`/rest/v1/profiles?id=eq.${O.uid()}&select=pseudo`);
    const meta = cfg.session.user && cfg.session.user.user_metadata;
    if (p && p[0]) cfg.pseudo = p[0].pseudo;
    else if (meta && typeof meta.pseudo === 'string') cfg.pseudo = meta.pseudo.slice(0, 20);
    saveCfg();
    if (!(p && p[0])) await O.pushProfile();
  },
  // Sends the « new password » e-mail. Supabase answers the same whether the address exists or not.
  async recover(email, captcha) {
    await O.req('/auth/v1/recover?redirect_to=' + backUrl(), {
      method: 'POST',
      body: JSON.stringify({ email, ...security(captcha) }),
      noAuth: true,
    });
  },
  async setPassword(password) {
    await O.req('/auth/v1/user', { method: 'PUT', body: JSON.stringify({ password }) });
  },
  // Signs the player in from the link of a Supabase e-mail (#access_token=…&refresh_token=…&type=signup|recovery).
  // Returns the link type, or '' when the address holds no such link.
  async sessionFromLink(hash) {
    const q = new URLSearchParams(String(hash || '').replace(/^#/, ''));
    const access = q.get('access_token');
    if (q.get('error_description')) throw new Error(q.get('error_description'));
    if (!access || !O.configured()) return '';
    cfg.session = { access_token: access, refresh_token: q.get('refresh_token') || '', token_type: 'bearer' };
    cfg.session.user = await O.req('/auth/v1/user');
    saveCfg();
    await O.loadPseudo();
    return q.get('type') || 'magiclink';
  },
  logout() {
    cfg.session = null;
    saveCfg();
    logoutHooks.forEach((f) => f());
  },
  // Called after every sign-out (the sign-in gate comes back).
  onLogout(f) {
    logoutHooks.push(f);
  },
  // Account this device's save belongs to ('' for a save made without an account).
  owner: () => cfg.owner || '',
  setOwner(uid) {
    cfg.owner = uid || '';
    saveCfg();
  },
  // Checks the stored session with the server (the token is refreshed if needed).
  // 'ok' | 'none' (no valid session) | 'offline' (server unreachable: keep playing with the stored session)
  async checkSession() {
    if (!O.configured() || !O.logged()) return 'none';
    try {
      // au démarrage : pas de nouvel essai, on décide vite (hors ligne → on joue avec la sauvegarde de l'appareil)
      const user = await O.req('/auth/v1/user', { timeout: 8000, noRetry: true });
      if (!user || !user.id) throw new Error('no user');
      cfg.session.user = user;
      saveCfg();
      return 'ok';
    } catch (e) {
      if (/injoignable|failed to fetch|networkerror|load failed/i.test(e.message)) return 'offline';
      O.logout();
      return 'none';
    }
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
    // Only once this device's save is tied to the account (features/auth-gate), never over another account's save.
    if (!O.logged() || O.owner() !== O.uid()) return;
    const was = changed;
    changed = false; // un changement pendant l'envoi le remettra à vrai
    try {
      await O.pushProfile();
      await O.req('/rest/v1/saves', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({ id: O.uid(), data: s(), updated_at: new Date().toISOString() }),
      });
    } catch (e) {
      changed = changed || was;
      throw e;
    }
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
// Synchronisation automatique toutes les 2 minutes si connecté : la sauvegarde complète ne part que si la
// partie a changé depuis le dernier envoi (avant, elle partait à chaque fois), et aussi quand l'appli passe
// en arrière-plan, pour ne pas perdre les dernières minutes si le téléphone la ferme.
setInterval(() => {
  if (O.logged() && document.visibilityState === 'visible')
    (changed ? O.pushSave() : Promise.resolve()).then(() => O.collect()).catch(() => {});
}, 120000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && changed && O.logged()) O.pushSave().catch(() => {});
});
setTimeout(() => {
  if (O.logged()) O.collect().catch(() => {});
}, 4000);

export const cardName = (id) => {
  const c = SM.cardById[id];
  return c ? (c.type === 'moment' ? c.title : c.name) : id;
};
