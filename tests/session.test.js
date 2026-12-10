import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import './setup.js';
import { O, reloadCfg } from '../src/features/online/client.js';
import { expiresSoon, refreshFailure } from '../src/features/online/token-rules.js';

const URL = 'http://serveur.test';
const sess = (n, expiresIn = 3600) => ({
  access_token: 'at-' + n,
  refresh_token: 'rt-' + n,
  token_type: 'bearer',
  expires_at: Math.floor(Date.now() / 1000) + expiresIn,
  user: { id: 'u1' },
});
const signIn = (session) => {
  localStorage.setItem('sm8_online', JSON.stringify({ url: URL, key: 'cle-de-test', session, owner: 'u1' }));
  reloadCfg();
};
const json = (status, body) => new Response(body === undefined ? '' : JSON.stringify(body), { status });

/* Faux serveur : jetons d'accès valides, jetons de renouvellement à usage unique. */
function server({ refresh = 'ok', delay = 20 } = {}) {
  const valid = new Set();
  const used = new Set();
  let n = 10;
  const calls = { refresh: 0, paths: [] };
  globalThis.fetch = vi.fn(async (url, init = {}) => {
    const path = String(url).replace(URL, '');
    calls.paths.push(path.split('?')[0]);
    await new Promise((r) => setTimeout(r, delay));
    if (path.startsWith('/auth/v1/token')) {
      calls.refresh++;
      if (refresh === 'network') throw new TypeError('Failed to fetch');
      const rt = JSON.parse(init.body).refresh_token;
      if (refresh === 'invalid' || used.has(rt))
        return json(400, { code: 400, error_code: 'refresh_token_already_used', msg: 'Invalid Refresh Token: Already Used' });
      used.add(rt);
      const s = sess(++n);
      valid.add(s.access_token);
      return json(200, s);
    }
    const token = String((init.headers || {}).Authorization || '').replace('Bearer ', '');
    if (!valid.has(token)) return json(401, { code: 'PGRST301', message: 'JWT expired' });
    return json(200, []);
  });
  return { calls, valid };
}

let loggedOut = 0;
O.onLogout(() => loggedOut++);
beforeEach(() => {
  loggedOut = 0;
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('session renewal', () => {
  it('renews the session only once when several requests find it expired together', async () => {
    const { calls } = server();
    signIn(sess(1)); // jeton inconnu du serveur = expiré
    const all = await Promise.all([O.req('/rest/v1/a'), O.req('/rest/v1/b'), O.req('/rest/v1/c')]);
    expect(all).toEqual([[], [], []]);
    expect(calls.refresh).toBe(1);
    expect(O.logged()).toBe(true);
    expect(loggedOut).toBe(0);
  });

  it('keeps the player signed in when the renewal fails because of the network', async () => {
    const { calls } = server({ refresh: 'network' });
    signIn(sess(2));
    await expect(O.req('/rest/v1/profiles', { method: 'POST', body: '{}' })).rejects.toThrow(/injoignable/);
    expect(calls.refresh).toBe(1);
    expect(O.logged()).toBe(true);
    expect(loggedOut).toBe(0);
  });

  it('signs out only when Supabase says the session is over', async () => {
    server({ refresh: 'invalid' });
    signIn(sess(3));
    await expect(O.req('/rest/v1/profiles')).rejects.toThrow(/Session expirée/);
    expect(O.logged()).toBe(false);
    expect(loggedOut).toBe(1);
  });

  it('renews the session a little before it expires, before sending the request', async () => {
    const { calls } = server();
    signIn(sess(4, 20)); // expire dans 20 s
    await O.req('/rest/v1/profiles').catch(() => {});
    expect(calls.paths[0]).toBe('/auth/v1/token');
    expect(calls.refresh).toBe(1);
  });

  it('reuses a session another tab already renewed instead of spending the token again', async () => {
    const { calls, valid } = server();
    signIn(sess(5));
    // l'autre onglet a renouvelé la session et l'a enregistrée, mais cet onglet ne l'a pas encore relue
    const other = sess(6);
    valid.add(other.access_token);
    localStorage.setItem('sm8_online', JSON.stringify({ url: URL, key: 'cle-de-test', session: other, owner: 'u1' }));
    expect(await O.req('/rest/v1/profiles')).toEqual([]);
    expect(calls.refresh).toBe(0);
    expect(O.logged()).toBe(true);
  });
});

describe('session rules', () => {
  it('knows when a token expires soon', () => {
    const now = 1_000_000_000_000;
    expect(expiresSoon({ expires_at: now / 1000 + 30 }, now)).toBe(true);
    expect(expiresSoon({ expires_at: now / 1000 + 600 }, now)).toBe(false);
    expect(expiresSoon({}, now)).toBe(false);
    // jeton de 20 s : marge de 5 s, pas de renouvellement à chaque requête
    expect(expiresSoon({ expires_at: now / 1000 + 15, expires_in: 20 }, now)).toBe(false);
    expect(expiresSoon({ expires_at: now / 1000 + 4, expires_in: 20 }, now)).toBe(true);
  });

  it('tells a finished session from a network problem', () => {
    expect(refreshFailure(400, { error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found' })).toBe(
      'invalid'
    );
    expect(refreshFailure(400, { msg: 'Invalid Refresh Token: Already Used' })).toBe('invalid');
    expect(refreshFailure(0, null)).toBe('error'); // réseau coupé, délai dépassé
    expect(refreshFailure(500, { msg: 'Internal error' })).toBe('error');
    expect(refreshFailure(429, { msg: 'Too many requests' })).toBe('error');
    expect(refreshFailure(400, { msg: 'Bad request' })).toBe('error');
  });
});
