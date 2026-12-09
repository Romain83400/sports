#!/usr/bin/env node
/* SportsMasters — sélection des photos d'action (Wikimedia Commons, licences libres uniquement).
   Lancé à la main, jamais au build :
     node scripts/find-action-photos.mjs                 tout (athlètes + Moments), écrit src/data/action-photos.js
     node scripts/find-action-photos.mjs --sample        échantillon de contrôle, affiche les choix sans rien écrire
     node scripts/find-action-photos.mjs --only id1,id2  quelques cartes, affiche les choix sans rien écrire (--write : écrit quand même)
     node scripts/find-action-photos.mjs --new --batch 500 --write
                                                         seulement les athlètes absents de action-photos.js, par lots de 500 :
                                                         chaque lot est ajouté au fichier, relancer pour le lot suivant ;
                                                         une seule photo par carte (--keep N pour en garder plus)
   Les réponses de l'API sont gardées dans .cache/commons/ (ignoré par git) : on peut interrompre et relancer. */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { U } from '../src/core/utils.js';
import { ATHLETES_RAW } from '../src/data/athletes.js';
import { ATHLETES_EXTRA, MOMENTS_EXTRA, WIKI, MOMENT_QUERY } from '../src/data/extra.js';
import { MOMENTS_RAW } from '../src/data/specials.js';
import { MOMENT_PHOTO } from '../src/data/moment-photos.js';
import { ATHLETES_WIKIDATA } from '../src/data/athletes/index.js';
import { ACTION_PHOTOS } from '../src/data/action-photos.js';
import { SPORT_EN, scorePhoto, preScore, freeLicense, cleanAuthor, plainText, rankPhotos } from '../src/features/photos/photo-score.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// Cache des réponses (compressé) ; PHOTO_CACHE=D:/... pour le mettre sur un autre disque
const CACHE = process.env.PHOTO_CACHE || join(ROOT, '.cache', 'commons');
const OUT = join(ROOT, 'src', 'data', 'action-photos.js');
const REPORT = join(ROOT, 'scripts', 'photos-a-verifier.md');
const UA = 'SportsMastersPhotoCurator/1.0 (hand-run photo curation for a hobby card game; a few requests per second, cached)';
const PAUSE = 120; // ms entre deux appels réseau (les réponses en cache n'attendent pas)
const args = process.argv.slice(2);
const opt = (k) => {
  const i = args.indexOf(k);
  return i < 0 ? null : args[i + 1] || '';
};
mkdirSync(CACHE, { recursive: true });

/* ---------------- réseau : cache disque, pause, nouvel essai si l'API sature ---------------- */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let calls = 0,
  hits = 0;
async function api(url) {
  const file = join(CACHE, createHash('sha1').update(url).digest('hex') + '.json.gz');
  if (existsSync(file)) {
    hits++;
    return JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'));
  }
  for (let attempt = 0; attempt < 6; attempt++) {
    await sleep(PAUSE * (attempt ? 10 * attempt : 1));
    calls++;
    let r;
    try {
      r = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA } });
    } catch {
      continue;
    }
    if (r.status === 429 || r.status >= 500 || r.status === 403) {
      console.warn(`HTTP ${r.status}, nouvel essai…`);
      await sleep(Number(r.headers.get('retry-after') || 10 * (attempt + 1)) * 1000);
      continue;
    }
    let d;
    try {
      d = await r.json();
    } catch {
      // Page d'erreur HTML au lieu du JSON (surcharge passagère) : on attend et on réessaie
      console.warn(`Réponse illisible (HTTP ${r.status}), nouvel essai…`);
      await sleep(10000 * (attempt + 1));
      continue;
    }
    if (d.error && d.error.code === 'maxlag') {
      await sleep(5000);
      continue;
    }
    writeFileSync(file, gzipSync(JSON.stringify(d)));
    return d;
  }
  throw new Error('API injoignable : ' + url);
}
const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
// Lots de 50 titres au plus, et une adresse pas trop longue (sinon HTTP 414)
function titleChunks(list) {
  const out = [];
  let cur = [],
    len = 0;
  for (const t of list) {
    const l = encodeURIComponent(t).length + 3;
    if (cur.length && (cur.length >= 50 || len + l > 5000)) {
      out.push(cur);
      cur = [];
      len = 0;
    }
    cur.push(t);
    len += l;
  }
  if (cur.length) out.push(cur);
  return out;
}
const COMMONS = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&maxlag=5';

/* ---------------- les cartes (mêmes identifiants que src/core/cards.js) ---------------- */
function athletes() {
  const raw = { ...ATHLETES_RAW };
  Object.keys(ATHLETES_EXTRA).forEach((k) => (raw[k] = raw[k] ? raw[k] + ';' + ATHLETES_EXTRA[k] : ATHLETES_EXTRA[k]));
  const out = [],
    seen = new Set();
  for (const sid of Object.keys(raw))
    for (const entry of raw[sid].split(';')) {
      const name = entry.split('|')[0];
      if (!name) continue;
      const id = `${sid}-${U.slug(name)}`;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ id, name, sport: sid });
    }
  for (const [sid, raw] of Object.entries(ATHLETES_WIKIDATA))
    for (const entry of raw ? raw.split(';') : []) {
      const [name, , , qid, wiki, , , suffix] = entry.split('|');
      const id = `${sid}-${U.slug(name)}${suffix ? '-' + suffix : ''}`;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ id, name, sport: sid, qid, wiki: wiki || name });
    }
  return out;
}
function moments(byKey) {
  return MOMENTS_RAW.concat(MOMENTS_EXTRA).map(([title, name, sid, , place]) => ({
    id: `moment-${U.slug(title)}`,
    title,
    name,
    sport: sid,
    year: (place.match(/(\d{4})(?!.*\d{4})/) || [])[1] || '',
    query: MOMENT_QUERY[title],
    mp: MOMENT_PHOTO[title] || {},
    base: byKey[`${sid}-${U.slug(name)}`],
  }));
}

/* ---------------- 1. catégorie Commons de chaque athlète (Wikipédia → Wikidata P373) ---------------- */
async function wikiPages(lang, titles) {
  const res = {};
  for (const part of titleChunks(titles)) {
    const d = await api(
      `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageprops|description&ppprop=wikibase_item|disambiguation&titles=${encodeURIComponent(part.join('|'))}`
    );
    const q = d.query || {};
    const back = {};
    (q.normalized || []).forEach((n) => (back[n.to] = n.from));
    (q.redirects || []).forEach((n) => (back[n.to] = back[n.from] || n.from));
    Object.values(q.pages || {}).forEach((p) => {
      const asked = back[p.title] || p.title;
      if (p.missing !== undefined || !p.pageprops || p.pageprops.disambiguation !== undefined) return;
      res[asked] = { qid: p.pageprops.wikibase_item, desc: (p.description || '').toLowerCase() };
    });
  }
  return res;
}
async function commonsCats(qids) {
  const res = {};
  for (const part of chunks(qids, 50)) {
    const d = await api(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids=${part.join('|')}`);
    Object.entries(d.entities || {}).forEach(([q, e]) => {
      const c = e.claims && e.claims.P373 && e.claims.P373[0].mainsnak.datavalue;
      const b = e.claims && e.claims.P569 && e.claims.P569[0].mainsnak.datavalue;
      res[q] = { cat: c ? c.value : '', born: b ? +(String(b.value.time).match(/(\d{4})/) || [])[1] || 0 : 0 };
    });
  }
  return res;
}
async function resolveCategories(all) {
  const known = all.filter((a) => a.qid);
  const list = all.filter((a) => !a.qid);
  const title = (a) => WIKI[a.id] || a.name;
  const en = await wikiPages('en', [...new Set(list.map(title))]);
  const sportOk = (a, p) => {
    if (WIKI[a.id] || !p) return !!p;
    const re = SPORT_EN[a.sport] && new RegExp(SPORT_EN[a.sport][0]);
    return !re || !p.desc || re.test(p.desc);
  };
  const missing = list.filter((a) => !sportOk(a, en[title(a)]));
  const fr = await wikiPages('fr', [...new Set(missing.map((a) => a.name))]);
  const page = (a) => (sportOk(a, en[title(a)]) ? en[title(a)] : fr[a.name]);
  const cats = await commonsCats([...new Set([...list.map((a) => page(a) && page(a).qid), ...known.map((a) => a.qid)].filter(Boolean))]);
  known.forEach((a) => {
    const w = cats[a.qid];
    a.cat = w && w.cat ? 'Category:' + w.cat : '';
    a.born = (w && w.born) || 0;
  });
  list.forEach((a) => {
    const p = page(a);
    const w = p && cats[p.qid];
    a.cat = w && w.cat ? 'Category:' + w.cat : '';
    a.born = (w && w.born) || 0;
  });
}

/* ---------------- 2. fichiers de la catégorie et des sous-catégories utiles ---------------- */
const BADCAT =
  /\b(brand|racing|restaurant|films?|movies?|miniseries|documentar|statues?|in art|art|portraits?|signatures?|jerseys?|logos?|aircraft|gulfstream|house|houses|home|family|wives|wife|husband|children|relatives|museum|clothing|cards|stamps|caricatures?|graves?|funeral|memorials?|honou?rs|awards?|popular culture|videos?|audio|sounds?|pronunciation|cars|car|autographs?|wax|murals?|paintings?|drawings?|businesses|companies|foundation|charity|politic|elections?|by posture|by clothing|with people|with politicians|meetings?|ceremon\w*|press)\b/i;
function catPriority(name, last) {
  const n = name.toLowerCase();
  if (BADCAT.test(n)) return -1;
  if (/by activity|playing|in action|matches|games|competing|racing|riding/.test(n)) return 9;
  if (/by year|by decade|by season/.test(n)) return 8;
  const y = n.match(/\bin (\d{4})\b/);
  if (y) return 5 + Math.min(2, Math.max(0, (+y[1] - 1990) / 20));
  if (/\b(with|at|for|vs\.?|versus)\b/.test(n)) return 4;
  if (/by location|by country|by city/.test(n)) return 3;
  return U.slug(n).includes(last) ? 2 : -1;
}
async function members(cat) {
  const d = await api(`${COMMONS}&list=categorymembers&cmtype=subcat|file&cmlimit=500&cmtitle=${encodeURIComponent(cat)}`);
  return (d.query && d.query.categorymembers) || [];
}
async function crawl(root, last, budget = 10) {
  const files = new Map(),
    seen = new Set([root]);
  const queue = [{ cat: root, p: 10 }];
  while (queue.length && budget-- > 0) {
    queue.sort((a, b) => b.p - a.p);
    const { cat } = queue.shift();
    for (const m of await members(cat)) {
      if (m.ns === 6) {
        if (!files.has(m.title)) files.set(m.title, cat.replace(/^Category:/, ''));
      } else if (m.ns === 14 && !seen.has(m.title)) {
        seen.add(m.title);
        const p = catPriority(m.title.replace(/^Category:/, ''), last);
        if (p >= 0) queue.push({ cat: m.title, p });
      }
    }
  }
  return files;
}
async function search(q, limit = 30) {
  const d = await api(`${COMMONS}&list=search&srnamespace=6&srlimit=${limit}&srsearch=${encodeURIComponent(q)}`);
  return ((d.query && d.query.search) || []).map((s) => s.title);
}

/* ---------------- 3. métadonnées (taille, licence, auteur, description, catégories) ---------------- */
const META = 'LicenseShortName|LicenseUrl|Artist|Credit|ImageDescription|Categories|ObjectName|DateTimeOriginal';
async function infos(titles) {
  const res = {};
  for (const part of titleChunks(titles)) {
    const d = await api(
      `${COMMONS}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiextmetadatalanguage=en&iiextmetadatafilter=${META}&titles=${encodeURIComponent(part.join('|'))}`
    );
    Object.values((d.query && d.query.pages) || {}).forEach((p) => {
      const i = p.imageinfo && p.imageinfo[0];
      if (i) res[p.title] = i;
    });
  }
  return res;
}
const mv = (m, k) => (m && m[k] && m[k].value) || '';
function candidate(title, info, srcCat, who, inOwnCat, extra = {}) {
  if (!info) return null;
  const m = info.extmetadata || {};
  const lic = freeLicense(mv(m, 'LicenseShortName'), mv(m, 'LicenseUrl'));
  if (!lic) return null;
  const p = (String(info.url).match(/\/commons\/([0-9a-f]\/[0-9a-f]{2})\//) || [])[1];
  if (!p) return null;
  const it = {
    title,
    desc: mv(m, 'ImageDescription') + ' ' + mv(m, 'ObjectName'),
    cats: [srcCat, ...mv(m, 'Categories').split('|')],
    w: info.width,
    h: info.height,
    inOwnCat,
    eventCat: !!(extra.moment && srcCat),
    credit: mv(m, 'Artist') + ' ' + mv(m, 'Credit'),
    date: plainText(mv(m, 'DateTimeOriginal'), 40),
  };
  const sc = scorePhoto(it, who, { ...extra, trusted: !!(extra.forced && extra.forced.has(title)) });
  if (extra.bonus) sc.s += extra.bonus(title, it);
  return {
    ...sc,
    e: {
      file: title.replace(/^File:/, ''),
      p,
      author: cleanAuthor(mv(m, 'Artist') || mv(m, 'Credit')),
      license: lic.license,
      licenseUrl: lic.licenseUrl,
      w: info.width,
      h: info.height,
    },
  };
}
// « X (cropped).jpg », « X (cropped) (cropped).jpg » et « X.jpg » : on n'en garde qu'un
const family = (file) =>
  file
    .replace(/\.[a-z]+$/i, '')
    .replace(/\s*\((cropped|rotated|crop|cropped and rotated)[^)]*\)/gi, '')
    .trim()
    .toLowerCase();
// Une même série (« Match X (12).jpg », « Match X (13).jpg »…) : deux photos au plus, pour varier
const series = (file) =>
  family(file)
    .replace(/[\d_()\-–.,]+/g, ' ')
    .replace(/\s[a-z]$/, '')
    .replace(/\s+/g, ' ')
    .trim();
function pick(cands, max = 3) {
  const out = [],
    fams = new Set(),
    per = {};
  for (const c of rankPhotos(cands)) {
    const f = family(c.e.file),
      sr = series(c.e.file);
    if (fams.has(f) || (per[sr] || 0) >= 2) continue;
    fams.add(f);
    per[sr] = (per[sr] || 0) + 1;
    out.push(c);
    if (out.length >= max) break;
  }
  return out;
}

/* ---------------- un athlète ---------------- */
async function forAthlete(a) {
  const who = { name: a.name, sport: a.sport, born: a.born };
  const last = U.slug(a.name).split('-').pop();
  const kw = (SPORT_EN[a.sport] || ['', ''])[1];
  const files = a.cat ? await crawl(a.cat, last) : new Map();
  const own = new Set(files.keys());
  for (const t of await search(`"${a.name}" ${kw}`)) if (!files.has(t)) files.set(t, '');
  const pre = [...files.entries()]
    .map(([t, cat]) => ({ t, cat, s: own.has(t) ? preScore(t, cat, who) : scorePhoto({ title: t, w: 1000, h: 800 }, who).s }))
    .filter((x) => x.s > -50)
    .sort((x, y) => y.s - x.s)
    .slice(0, 60);
  const info = await infos(pre.map((x) => x.t));
  const cands = pre.map((x) => candidate(x.t, info[x.t], x.cat, who, own.has(x.t))).filter(Boolean);
  return { list: pick(cands), seen: files.size, cat: a.cat };
}

/* ---------------- un Moment : la photo de l'instant, sinon de l'événement ---------------- */
async function forMoment(m) {
  const who = { name: m.name, sport: m.sport, born: m.base && m.base.born };
  const last = U.slug(m.name).split('-').pop();
  const files = new Map();
  const forced = new Set((m.mp.f || []).map((f) => 'File:' + f));
  forced.forEach((t) => files.set(t, ''));
  for (const c of m.mp.c || [])
    for (const x of await members('Category:' + c)) if (x.ns === 6 && !files.has(x.title)) files.set(x.title, c);
  for (const t of await search(m.query || `${m.name} ${m.year}`)) if (!files.has(t)) files.set(t, '');
  const ownCat = (cat) => U.slug(cat || '').includes(last);
  const yearBonus = (t) => (forced.has(t) ? 15 : 0);
  const pre = [...files.entries()]
    .map(([t, cat]) => ({
      t,
      cat,
      s: scorePhoto({ title: t, cats: [cat], w: 1000, h: 800, inOwnCat: ownCat(cat) || forced.has(t), eventCat: !!cat }, who, {
        moment: true,
        trusted: forced.has(t),
      }).s,
    }))
    .filter((x) => x.s > -50)
    .sort((x, y) => y.s + (forced.has(y.t) ? 50 : 0) - x.s - (forced.has(x.t) ? 50 : 0))
    .slice(0, 50);
  const info = await infos(pre.map((x) => x.t));
  const cands = pre
    .map((x) =>
      candidate(x.t, info[x.t], x.cat, who, ownCat(x.cat) || forced.has(x.t), {
        moment: true,
        bonus: yearBonus,
        forced,
        year: +m.year || 0,
      })
    )
    .filter(Boolean);
  return { list: pick(cands, 3), seen: files.size, cat: (m.mp.c || []).join(', ') };
}

/* ---------------- sortie ---------------- */
const entry = (c) => ({ ...c.e, s: c.s, k: c.kind === 'action' ? 'a' : 'p' });
const status = (list) => (!list.length ? 'rien' : list[0].kind === 'action' ? 'action' : 'portrait');
function show(card, r) {
  console.log(
    `\n■ ${card.title ? card.title + ' — ' : ''}${card.name} (${card.id}) — ${r.cat || 'pas de catégorie'} — ${r.seen} fichiers vus → ${status(r.list)}`
  );
  r.list.forEach((c, i) =>
    console.log(
      `  ${i + 1}. [${c.kind} ${c.s}] ${c.e.file}  (${c.e.w}×${c.e.h}, ${c.e.license}, ${c.e.author})\n       ${c.why.join(', ')}`
    )
  );
}

const SAMPLE = [
  'foot-kylian-mbappe',
  'foot-zinedine-zidane',
  'basket-michael-jordan',
  'basket-victor-wembanyama',
  'tennis-rafael-nadal',
  'tennis-serena-williams',
  'rugby-antoine-dupont',
  'hand-nikola-karabatic',
  'hockey-wayne-gretzky',
  'baseball-shohei-ohtani',
  'pingpong-felix-lebrun',
  'echecs-magnus-carlsen',
  'esport-zywoo',
  'moment-la-tete-de-98',
  'moment-the-last-shot',
];

async function main() {
  const all = athletes();
  const byKey = Object.fromEntries(all.map((a) => [a.id, a]));
  const moms = moments(byKey);
  const only = args.includes('--sample') ? SAMPLE : opt('--only') ? opt('--only').split(',') : null;
  /* --new : seulement les athlètes qui n'ont encore aucune ligne dans action-photos.js (reprise : relancer pour le lot suivant) */
  const fresh = args.includes('--new');
  const batch = +opt('--batch') || Infinity;
  /* photos gardées par carte : une seule pour les nouveaux athlètes (≈ 10 000 cartes, le fichier doit rester léger) */
  const keep = +opt('--keep') || (fresh ? 1 : Infinity);
  const ath = only ? all.filter((a) => only.includes(a.id)) : fresh ? all.filter((a) => !ACTION_PHOTOS[a.id]).slice(0, batch) : all;
  const mom = only ? moms.filter((m) => only.includes(m.id)) : fresh || args.includes('--no-moments') ? [] : moms;
  if (only) {
    const known = new Set([...ath, ...mom].map((c) => c.id));
    only.filter((id) => !known.has(id)).forEach((id) => console.warn('Carte inconnue :', id));
  }
  console.log(`${ath.length} athlètes, ${mom.length} Moments`);
  await resolveCategories(ath);

  const result = {},
    stats = { action: 0, portrait: 0, rien: 0 },
    check = [];
  let n = 0;
  // Deux athlètes à la fois au plus (chaque appel reste espacé), résultats rangés dans l'ordre des cartes
  const done = {};
  let next = 0;
  const worker = async () => {
    while (next < ath.length) {
      const a = ath[next++];
      done[a.id] = await forAthlete(a);
      if (!only && ++n % 25 === 0) console.log(`${n}/${ath.length} — ${calls} appels, ${hits} en cache`);
    }
  };
  await Promise.all([worker(), worker()]);
  for (const a of ath) {
    const r = done[a.id];
    result[a.id] = r.list.slice(0, keep).map(entry);
    stats[status(r.list)]++;
    if (status(r.list) !== 'action')
      check.push(`- [ ] \`${a.id}\` ${a.name} (${a.sport}) — ${status(r.list)}${a.cat ? '' : ', pas de catégorie Commons'}`);
    if (only) show(a, r);
  }
  const mstats = { action: 0, portrait: 0, rien: 0 };
  for (const m of mom) {
    const r = await forMoment(m);
    result[m.id] = r.list.map(entry);
    mstats[status(r.list)]++;
    if (status(r.list) === 'rien') check.push(`- [ ] \`${m.id}\` Moment « ${m.title} » — aucune photo libre trouvée`);
    if (only) show(m, r);
  }
  console.log(
    `\nAthlètes : ${JSON.stringify(stats)} — Moments : ${JSON.stringify(mstats)} — ${calls} appels réseau, ${hits} réponses en cache`
  );
  if ((only || fresh) && !args.includes('--write')) return;
  /* --new : on ajoute ce lot aux photos déjà choisies, sans toucher aux autres cartes */
  /* (les cartes qui ne sont plus dans le jeu sont retirées) */
  const inGame = new Set([...all, ...moms].map((c) => c.id));
  if (fresh) for (const [id, list] of Object.entries(ACTION_PHOTOS)) if (!(id in result) && inGame.has(id)) result[id] = list;

  const lines = Object.keys(result)
    .sort()
    .map(
      (id) =>
        `  ${JSON.stringify(id)}: [${result[id].map((e) => '\n    ' + JSON.stringify(e)).join(',')}${result[id].length ? '\n  ' : ''}],`
    );
  writeFileSync(
    OUT,
    `/* Photos d'action des cartes : fichiers Wikimedia Commons sous licence libre (CC0, domaine public, CC BY, CC BY-SA).
   Généré par scripts/find-action-photos.mjs (lancé à la main), puis retouché à la main si besoin.
   Par carte : les meilleures photos, de la meilleure à la moins bonne.
   file : nom du fichier Commons ; p : dossier de l'image sur upload.wikimedia.org ; author, license, licenseUrl : crédit ;
   w, h : taille d'origine ; s : score ; k : « a » = en action, « p » = portrait (secours).
   Liste vide : aucune photo libre correcte, la carte garde son dessin. */
export const ACTION_PHOTOS = {
${lines.join('\n')}
};
`
  );
  if (fresh) {
    for (const k of Object.keys(stats)) stats[k] = 0;
    check.length = 0;
    for (const a of all) {
      const l = result[a.id];
      if (!l) continue;
      const st = !l.length ? 'rien' : l[0].k === 'a' ? 'action' : 'portrait';
      stats[st]++;
      if (st !== 'action') check.push(`- [ ] \`${a.id}\` ${a.name} (${a.sport}) — ${st}`);
    }
  }
  const total = stats.action + stats.portrait + stats.rien;
  const pct = (x) => Math.round((x / total) * 100);
  writeFileSync(
    REPORT,
    `# Photos à vérifier

Généré par \`node scripts/find-action-photos.mjs\` le ${new Date().toISOString().slice(0, 10)}.

- Athlètes avec une vraie photo d'action : **${stats.action}** / ${total} (${pct(stats.action)} %)
- Seulement un portrait : **${stats.portrait}** (${pct(stats.portrait)} %)
- Rien de correct (la carte garde son dessin) : **${stats.rien}** (${pct(stats.rien)} %)
- Athlètes pas encore traités : ${all.filter((a) => !result[a.id]).length}
- Moments : ${mstats.action} avec une photo d'action, ${mstats.portrait} avec une photo de secours, ${mstats.rien} sans photo

Pour corriger une carte : Réglages → Atelier photos (ou « 🔬 Atelier » dans la fiche de la carte), choisir la photo, « Exporter », coller la ligne dans \`src/data/action-photos.js\`.

${check.join('\n')}
`
  );
  console.log(`Écrit : ${OUT} et ${REPORT}`);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
