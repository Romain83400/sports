/* Supabase Realtime : les changements des autres joueurs apparaissent en direct.
   - Écran En ligne : Marché (listings), Échanges (trades), Classement et Duels (profiles) se redessinent
     quand la table change. Abonnement en arrivant sur l'onglet, désabonnement en le quittant.
   - Toujours (connecté) : mes ventes conclues et mes échanges acceptés sont encaissés tout de suite.
   - Repli si Realtime ne répond pas : rafraîchissement léger toutes les 30 s et au retour sur l'appli.
   Les tables doivent être dans la publication supabase_realtime (partie « Temps réel (v9.5) » de supabase.sql). */
import { RealtimeClient } from '@supabase/realtime-js';
import { SM } from '../../core/sm.js';
import { on } from '../../core/bus.js';
import { ui } from '../../ui/ui.js';
import { O, cfg } from './client.js';

const TABLES = { marche: 'listings', echanges: 'trades', classement: 'profiles', duels: 'profiles' };
const POLL_MS = 30000;

let client = null;
let token = '';
let screen = { key: '', channel: null, status: '' };
let mine = { uid: '', channel: null };

function getClient() {
  if (!client) {
    client = new RealtimeClient(cfg.url.replace(/^http/, 'ws') + '/realtime/v1', {
      params: { apikey: cfg.key },
      accessToken: async () => (cfg.session && cfg.session.access_token) || null,
    });
  }
  const t = (cfg.session && cfg.session.access_token) || '';
  if (t !== token) {
    token = t;
    client.setAuth(t || null).catch(() => {});
  }
  return client;
}

const debounce = (f, ms) => {
  let t = null;
  return () => {
    clearTimeout(t);
    t = setTimeout(f, ms);
  };
};
const redrawOnline = debounce(() => {
  if (onlineTab()) SM.live.changed('remote');
}, 600);
const collectNow = debounce(() => {
  if (O.logged()) O.collect().catch(() => {});
}, 800);

function drop(ch) {
  if (ch && client) client.removeChannel(ch).catch(() => {});
}

/* The online tab on screen ('marche', 'echanges', …) or ''. */
function onlineTab() {
  if (!O.logged() || ui.current() !== 'play' || ui.sub.play !== 'online') return '';
  return ui.sub.online || 'compte';
}

/* Called after every render: follows the screen the player is on. */
function follow() {
  if (!O.configured() || !O.logged()) return stopAll();
  const key = TABLES[onlineTab()] ? onlineTab() : '';
  if (key !== screen.key) {
    drop(screen.channel);
    screen = { key, channel: null, status: '' };
    if (key) {
      const ch = getClient().channel('sm-screen-' + key);
      ch.on('postgres_changes', { event: '*', schema: 'public', table: TABLES[key] }, redrawOnline);
      ch.subscribe((status) => {
        if (screen.channel === ch) screen.status = status;
      });
      screen.channel = ch;
    }
  }
  const uid = O.uid();
  if (uid && mine.uid !== uid) {
    drop(mine.channel);
    const ch = getClient().channel('sm-mine-' + uid);
    ch.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'listings', filter: `seller_id=eq.${uid}` }, collectNow);
    ch.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'trades', filter: `from_id=eq.${uid}` }, collectNow);
    ch.subscribe();
    mine = { uid, channel: ch };
  } else if (uid) getClient(); // keeps the token up to date after a refresh
}

function stopAll() {
  if (!client) return;
  drop(screen.channel);
  drop(mine.channel);
  screen = { key: '', channel: null, status: '' };
  mine = { uid: '', channel: null };
  client.disconnect().catch(() => {});
  client = null;
  token = '';
}

const origRender = ui.render;
ui.render = (...a) => {
  origRender(...a);
  try {
    follow();
  } catch (e) {}
};

O.onLogout(stopAll);
on('auth:changed', () => (O.logged() ? follow() : stopAll()));

/* Fallback: Realtime down or tables not published yet. */
setInterval(() => {
  if (document.hidden || !O.logged()) return;
  if (screen.key && screen.status !== 'SUBSCRIBED') redrawOnline();
  if (!mine.channel) collectNow();
}, POLL_MS);
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !O.logged()) return;
  if (onlineTab()) redrawOnline();
  collectNow();
});

SM.realtime = { status: () => ({ screen: screen.key, state: screen.status, mine: !!mine.channel }) };
