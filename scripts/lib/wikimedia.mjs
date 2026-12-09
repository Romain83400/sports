/* Accès Wikimedia pour les scripts lancés à la main : cache disque compressé, pause entre les appels,
   nouvel essai si le serveur sature. Le cache permet d'interrompre et de relancer sans tout refaire.
   Dossier : variable SM_CACHE (ex. D:/sm-cache), sinon .cache/ à la racine du dépôt (ignoré par git). */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync, gunzipSync } from 'node:zlib';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const UA = 'SportsMastersDataScripts/1.0 (hand-run data import for a hobby card game; one request at a time, cached)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const stats = { calls: 0, hits: 0, ms: 0 };

export function cacheDir(name) {
  const dir = join(process.env.SM_CACHE || join(ROOT, '.cache'), name);
  mkdirSync(dir, { recursive: true });
  return dir;
}

/* GET (API) ou POST (SPARQL) avec cache. key : ce qui identifie la requête. */
export async function cached(dir, key, doFetch, pause = 150) {
  const file = join(dir, createHash('sha1').update(key).digest('hex') + '.json.gz');
  if (existsSync(file)) {
    stats.hits++;
    return JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'));
  }
  for (let attempt = 0; attempt < 7; attempt++) {
    await sleep(attempt ? 5000 * attempt : pause);
    stats.calls++;
    let r;
    try {
      r = await doFetch();
    } catch {
      continue;
    }
    if (r.status === 429 || r.status === 403 || r.status >= 500) {
      const wait = Number(r.headers.get('retry-after') || 10 * (attempt + 1));
      console.warn(`HTTP ${r.status}, nouvel essai dans ${wait} s…`);
      await sleep(wait * 1000);
      continue;
    }
    if (!r.ok) throw new Error(`HTTP ${r.status} : ${(await r.text()).slice(0, 300)}`);
    let d;
    try {
      d = await r.json();
    } catch {
      console.warn('Réponse illisible, nouvel essai…');
      continue;
    }
    if (d && d.error && d.error.code === 'maxlag') {
      await sleep(5000);
      continue;
    }
    writeFileSync(file, gzipSync(JSON.stringify(d)));
    return d;
  }
  throw new Error('Serveur injoignable');
}

export const getJSON = (dir, url) => cached(dir, url, () => fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA } }));

/* Requête SPARQL (query.wikidata.org) : renvoie des objets { var: valeur } (QID sans le préfixe) */
export async function sparql(dir, query) {
  const d = await cached(
    dir,
    query,
    async () => {
      const t0 = Date.now();
      const r = await fetch('https://query.wikidata.org/sparql', {
        method: 'POST',
        headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'query=' + encodeURIComponent(query),
      });
      stats.ms += Date.now() - t0;
      if (process.env.SM_DEBUG && Date.now() - t0 > 4000)
        console.warn(`\nrequête lente (${((Date.now() - t0) / 1000).toFixed(1)} s) : ${query.replace(/\s+/g, ' ').slice(0, 90)}`);
      return r;
    },
    1000
  );
  return d.results.bindings.map((b) =>
    Object.fromEntries(Object.entries(b).map(([k, v]) => [k, String(v.value).replace('http://www.wikidata.org/entity/', '')]))
  );
}

export const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
