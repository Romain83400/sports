/* Import d'athlètes réels depuis Wikidata (lancé à la main, jamais pendant le build).
   node scripts/import-athletes.mjs --sports foot,petanque,esport      → essai : affiche le classement, n'écrit rien
   node scripts/import-athletes.mjs --all --write                      → écrit src/data/athletes/<sport>.js
   Options : --sample (top 30 / 10 milieu / 10 bas), --report fichier.md
   Cache disque (reprise possible) : SM_CACHE=D:/sm-cache, sinon .cache/ (ignoré par git).

   Aucun nom n'est écrit à la main : la liste vient des requêtes SPARQL ci-dessous. Les athlètes déjà présents
   (src/data/athletes.js et extra.js) gardent leur nom et leur note ; ils servent seulement à calibrer.
   Corrections manuelles : scripts/athletes-overrides.mjs (nom affiché, note forcée, exclusion). */
import { writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, cacheDir, sparql, getJSON, chunks, stats } from './lib/wikimedia.mjs';
import { ATHLETES_RAW } from '../src/data/athletes.js';
import { ATHLETES_EXTRA, WIKI } from '../src/data/extra.js';
import { COUNTRIES } from '../src/data/sports.js';
import { IMPORT_SPORTS, OTHER_JOBS, COUNTRY_FIX } from './import-sports.mjs';
import { OVERRIDES } from './athletes-overrides.mjs';

const args = process.argv.slice(2);
const opt = (k) => {
  const i = args.indexOf('--' + k);
  return i < 0 ? null : args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true;
};
const DIR = cacheDir('wikidata');
const WP = cacheDir('wikipedia');
const TODAY = new Date();
const ADULT = new Date(TODAY.getFullYear() - 18, TODAY.getMonth(), TODAY.getDate());

/* ---------- noms : clé de comparaison tolérante (accents, tirets, initiales, translittérations) ---------- */
export const slug = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
export function nameKey(s) {
  const words = slug(String(s).replace(/\s*\(.*\)\s*$/, ''))
    .split('-')
    .filter(
      (w) =>
        w.length > 1 &&
        !['jr', 'sr', 'ii', 'iii', 'de', 'da', 'do', 'dos', 'van', 'von', 'der', 'den', 'di', 'le', 'la', 'el', 'al'].includes(w)
    );
  return words
    .map((w) =>
      w
        .replace(/sch/g, 'sh')
        .replace(/tch|tsch|ch/g, 'sh')
        .replace(/kh/g, 'h')
        .replace(/ph/g, 'f')
        .replace(/ou/g, 'u')
        .replace(/gu(?=[ei])/g, 'g')
        .replace(/[yj]/g, 'i')
        .replace(/w/g, 'v')
        .replace(/ck|k|q/g, 'c')
        .replace(/(.)\1+/g, '$1')
        .replace(/(?<=..)e$/, '')
    )
    .join(' ');
}

/* ---------- athlètes déjà dans le jeu ---------- */
function existingAthletes() {
  const out = {};
  for (const src of [ATHLETES_RAW, ATHLETES_EXTRA])
    for (const [sid, raw] of Object.entries(src))
      for (const e of raw.split(';')) {
        const [name, cc, o] = e.split('|');
        const id = `${sid}-${slug(name)}`;
        (out[sid] ||= []).find((a) => a.id === id) || out[sid].push({ id, name, cc, ovr: +o, wiki: WIKI[id] || null });
      }
  return out;
}

/* ---------- requêtes ---------- */
const V = (ids) => ids.map((q) => 'wd:' + q).join(' ');

/* Passe 1 : liste des candidats d'un sport, classés par nombre de Wikipédias (sitelinks). */
async function candidates(cfg) {
  const where = cfg.where.map((w) => `{ ${w} }`).join(' UNION ');
  const run = (extra, min, limit) =>
    sparql(
      DIR,
      `SELECT DISTINCT ?p ?sl WHERE { { ${where} } ?p wdt:P31 wd:Q5; wikibase:sitelinks ?sl. FILTER(?sl >= ${min}) ${extra} } ORDER BY DESC(?sl) LIMIT ${limit}`
    );
  const all = new Map();
  for (const r of await run('', cfg.minSitelinks, cfg.pool)) all.set(r.p, +r.sl);
  /* les femmes ont moins d'articles : on les cherche à part avec un seuil plus bas */
  for (const r of await run('?p wdt:P21 wd:Q6581072.', cfg.minSitelinksWomen ?? cfg.minSitelinks, cfg.poolWomen ?? cfg.pool))
    all.set(r.p, +r.sl);
  return all;
}

/* Passe 2 : détails, par paquets de 150 personnes, quelques requêtes simples (pas de produit cartésien). */
async function details(qids) {
  const P = {};
  const get = (q) => (P[q] ||= { qid: q, occ: new Set(), sports: new Set(), p1532: [], p27: [], aliases: new Set(), n: {} });
  for (const ids of chunks(qids, 150)) {
    const vals = V(ids);
    for (const r of await sparql(
      DIR,
      `SELECT ?p ?sl ?born ?died ?g ?lfr ?lmul ?len ?enwiki ?frwiki WHERE { VALUES ?p { ${vals} } ?p wikibase:sitelinks ?sl.
        OPTIONAL { ?p wdt:P569 ?born } OPTIONAL { ?p wdt:P570 ?died } OPTIONAL { ?p wdt:P21 ?g }
        OPTIONAL { ?p rdfs:label ?lfr FILTER(LANG(?lfr)='fr') } OPTIONAL { ?p rdfs:label ?lmul FILTER(LANG(?lmul)='mul') }
        OPTIONAL { ?p rdfs:label ?len FILTER(LANG(?len)='en') }
        OPTIONAL { ?a schema:about ?p; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?enwiki }
        OPTIONAL { ?b schema:about ?p; schema:isPartOf <https://fr.wikipedia.org/>; schema:name ?frwiki } }`
    )) {
      const p = get(r.p);
      p.sl = +r.sl;
      if (r.born && /^\d{4}/.test(r.born) && (!p.born || r.born < p.born)) p.born = r.born.slice(0, 10);
      if (r.died) p.died = r.died.slice(0, 10);
      if (r.g) p.female = r.g === 'Q6581072' || p.female;
      p.lfr = r.lfr || p.lfr;
      p.len = r.len || p.len;
      p.lmul = r.lmul || p.lmul;
      p.enwiki = r.enwiki || p.enwiki;
      p.frwiki = r.frwiki || p.frwiki;
    }
    for (const r of await sparql(DIR, `SELECT ?p ?o WHERE { VALUES ?p { ${vals} } ?p wdt:P106 ?o }`)) get(r.p).occ.add(r.o);
    for (const r of await sparql(
      DIR,
      `SELECT ?p ?k ?c ?iso WHERE { VALUES ?p { ${vals} } { ?p wdt:P1532 ?c BIND("P1532" AS ?k) } UNION { ?p wdt:P27 ?c BIND("P27" AS ?k) } OPTIONAL { ?c wdt:P297 ?iso } }`
    ))
      get(r.p)[r.k === 'P1532' ? 'p1532' : 'p27'].push({ c: r.c, iso: r.iso });
    for (const r of await sparql(
      DIR,
      `SELECT ?p ?a WHERE { VALUES ?p { ${vals} } ?p skos:altLabel ?a FILTER(LANG(?a) IN ('fr','en','mul')) }`
    ))
      get(r.p).aliases.add(r.a);
    /* signaux de palmarès : médailles olympiques, distinctions, participations, équipes, sélections nationales, condamnations */
    for (const r of await sparql(
      DIR,
      `SELECT ?p ?k (COUNT(DISTINCT ?x) AS ?n) WHERE { VALUES ?p { ${vals} }
        { ?p p:P166/ps:P166 ?x. VALUES (?x ?k) { (wd:Q15243387 "og") (wd:Q15889641 "os") (wd:Q15889643 "ob") } }
        UNION { ?p p:P166/ps:P166 ?x BIND("aw" AS ?k) } UNION { ?p p:P1344/ps:P1344 ?x BIND("pa" AS ?k) }
        UNION { ?p p:P54/ps:P54 ?x BIND("te" AS ?k) } UNION { ?p p:P54/ps:P54 ?x. ?x wdt:P31/wdt:P279* wd:Q1194951 BIND("nt" AS ?k) }
        UNION { ?p wdt:P1399 ?x BIND("cv" AS ?k) } } GROUP BY ?p ?k`
    ))
      get(r.p).n[r.k] = +r.n;
    /* titre de noblesse (P97), grade militaire (P410), affaire de dopage (P793 = Q166376) */
    for (const r of await sparql(
      DIR,
      `SELECT ?p ?k (COUNT(*) AS ?n) WHERE { VALUES ?p { ${vals} }
        { ?p wdt:P97 ?x BIND("no" AS ?k) } UNION { ?p wdt:P410 ?x BIND("mi" AS ?k) } UNION { ?p wdt:P793 wd:Q166376 BIND("dp" AS ?k) } } GROUP BY ?p ?k`
    ))
      get(r.p).n[r.k] = +r.n;
    /* sport(s) déclaré(s) sur Wikidata (P641) */
    for (const r of await sparql(DIR, `SELECT ?p ?s WHERE { VALUES ?p { ${vals} } ?p wdt:P641 ?s }`)) get(r.p).sports.add(r.s);
    process.stdout.write('.');
  }
  /* longueur des articles Wikipédia (fr et en) : départage les sports où presque tout le monde n'a qu'un ou deux articles */
  for (const [lang, field] of [
    ['fr', 'frwiki'],
    ['en', 'enwiki'],
  ]) {
    const byTitle = new Map(
      Object.values(P)
        .filter((p) => p[field])
        .map((p) => [p[field], p])
    );
    for (const titles of chunks([...byTitle.keys()], 50)) {
      const d = await getJSON(
        WP,
        `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&prop=info&inprop=displaytitle&titles=${encodeURIComponent(titles.join('|'))}`
      );
      const norm = new Map((d.query?.normalized || []).map((x) => [x.to, x.from]));
      for (const pg of d.query?.pages || []) {
        const p = byTitle.get(norm.get(pg.title) || pg.title);
        if (p && pg.length) p.bytes = Math.max(p.bytes || 0, pg.length);
        if (p && lang === 'en' && pg.displaytitle) p.enDisplay = pg.displaytitle.replace(/<[^>]*>/g, '');
      }
    }
  }
  return P;
}

/* ---------- pays ---------- */
function country(p) {
  const codes = (list) => list.map(({ c, iso }) => COUNTRY_FIX[c] || iso).filter((code) => code && COUNTRIES[code]);
  const sport = codes(p.p1532);
  const citizen = codes(p.p27);
  /* plusieurs nationalités sportives (parfois une erreur de Wikidata, ex. Angleterre + États-Unis) :
     on préfère celle qui correspond à la citoyenneté (Angleterre, Écosse… comptent pour le Royaume-Uni) */
  const home = { ENG: 'GB', SCO: 'GB', WAL: 'GB', NIR: 'GB' };
  const matching = new Set(sport).size > 1 ? sport.find((x) => citizen.includes(x) || citizen.includes(home[x])) : null;
  /* nationalité sportive d'abord, puis citoyenneté (pays actuels avant les États disparus) */
  const known = matching || sport[0] || citizen[0];
  if (known) return known;
  /* code ISO absent de COUNTRIES : gardé, et listé pour l'ajouter à COUNTRIES */
  const iso = [...p.p1532, ...p.p27].map((x) => COUNTRY_FIX[x.c] || x.iso).find(Boolean);
  if (iso) missingCountries.set(iso, (missingCountries.get(iso) || 0) + 1);
  return iso || null;
}
export const missingCountries = new Map();
const rawCountries = (p) => [...p.p1532, ...p.p27].map((x) => COUNTRY_FIX[x.c] || x.iso || x.c);

/* ---------- note : notoriété + palmarès, puis rang en centiles dans le sport ---------- */
export function score(p) {
  const n = p.n || {};
  const olympic = Math.min(6, 1 * (n.og || 0) + 0.7 * (n.os || 0) + 0.5 * (n.ob || 0));
  return (
    Math.log(1 + p.sl) +
    0.25 * Math.log(1 + (p.bytes || 0) / 2000) +
    0.3 * olympic +
    0.04 * Math.min(25, n.aw || 0) +
    0.02 * Math.min(30, n.pa || 0) +
    0.15 * Math.min(1, n.nt || 0) +
    eraBonus(p)
  );
}
/* les anciens ont moins d'articles que les joueurs d'aujourd'hui, et les tout jeunes n'ont pas encore eu le temps d'en avoir : petit bonus aux deux bouts */
export const eraBonus = (p) => {
  if (!p.born) return 0;
  const y = +p.born.slice(0, 4);
  return 0.4 * Math.max(0, Math.min(1, (1970 - y) / 30)) + 0.5 * Math.max(0, Math.min(1, (y - 1994) / 8));
};
/* Pyramide fixe : ~1 % à 95+, ~4 % à 90-94, ~15 % à 84-89, ~35 % à 75-83, le reste à 60-74. */
export const PYRAMID = [
  [0.01, 95, 99],
  [0.05, 90, 94],
  [0.2, 84, 89],
  [0.55, 75, 83],
  [1, 60, 74],
];
export function ovrFromRank(i, total) {
  const q = (i + 0.5) / total; /* 0 = le meilleur */
  let lo = 0;
  for (const [hi, a, b] of PYRAMID) {
    if (q <= hi) return Math.round(b - ((q - lo) / (hi - lo)) * (b - a));
    lo = hi;
  }
  return 60;
}

/* ---------- un sport ---------- */
async function importSport(sid, cfg, existing, taken, allExisting) {
  const pool = await candidates(cfg);
  const P = await details([...pool.keys()]);
  const ex = existing[sid] || [];
  const exByKey = new Map();
  for (const a of ex) {
    exByKey.set(nameKey(a.name), a);
    if (a.wiki) exByKey.set(nameKey(a.wiki), a);
  }
  /* chaque athlète existant est relié à UNE seule personne Wikidata : même titre Wikipédia, sinon même pays,
     sinon la plus connue. Les autres personnes au même nom sont des homonymes (nouvelles cartes, signalées). */
  const sameCountry = (p, cc) => {
    const raw = rawCountries(p);
    return raw.includes(cc) || (['ENG', 'SCO', 'WAL', 'NIR'].includes(cc) && raw.includes('GB'));
  };
  const matches = new Map();
  for (const p of Object.values(P)) {
    if (!p.sl) continue;
    const keys = (p.keys = [p.lfr, p.lmul, p.len, p.enwiki, p.frwiki, ...p.aliases].filter(Boolean).map(nameKey));
    for (const a of new Set(keys.map((k) => exByKey.get(k)).filter(Boolean))) (matches.get(a) || matches.set(a, []).get(a)).push(p);
  }
  for (const [a, list] of matches) {
    const rank = (p) => (a.wiki && p.enwiki === a.wiki ? 1e6 : 0) + (sameCountry(p, a.cc) ? 1e4 : 0) + p.sl;
    list.sort((x, y) => rank(y) - rank(x));
    if (list[0].existing) continue;
    list[0].existing = a;
    for (const other of list.slice(1)) other.homonymOf ||= a;
  }
  /* sports « maison » : les valeurs de P641 portées par au moins 5 % des candidats (football, rugby à XV et à VII…) */
  const freq = new Map();
  const withSport = Object.values(P).filter((p) => p.sports.size);
  for (const p of withSport) for (const x of p.sports) freq.set(x, (freq.get(x) || 0) + 1);
  const homeSports = new Set([...freq].filter(([, n]) => n >= 0.05 * withSport.length).map(([x]) => x));
  const rejected = [];
  const doubtful = [];
  const people = [];
  for (const p of Object.values(P)) {
    if (!p.sl) continue;
    /* nom affiché : titre Wikipédia français (nom d usage), sinon libellé fr / mul / en ; esport : pseudo = titre de l'article anglais */
    const strip = (t) => t && t.replace(/\s*\(.*\)\s*$/, '').trim();
    p.name = strip(cfg.nameFromEnwiki && p.enwiki ? p.enDisplay || p.enwiki : strip(p.frwiki) || p.lfr || p.lmul || p.len);
    if (!p.name || /^Q\d+$/.test(p.name)) {
      rejected.push([p, 'sans nom']);
      continue;
    }
    p.existing ||= null;
    const ov = OVERRIDES[p.qid] || {};
    if (ov.exclude) {
      rejected.push([p, 'exclu (overrides) : ' + ov.exclude]);
      continue;
    }
    if (ov.sport && ov.sport !== sid && !p.existing) {
      rejected.push([p, 'réservé au sport ' + ov.sport + ' (overrides)']);
      continue;
    }
    if (!p.existing) {
      if (!p.enwiki && !p.frwiki) {
        rejected.push([p, 'pas de page Wikipédia en/fr']);
        continue;
      }
      if (!p.born) {
        rejected.push([p, 'date de naissance inconnue (âge invérifiable)']);
        continue;
      }
      if (new Date(p.born) > ADULT) {
        rejected.push([p, 'mineur']);
        continue;
      }
      /* condamnation ou affaire de dopage : gardé, mais signalé dans le rapport pour relecture.
         Ceux qui sont connus surtout pour ça (ou dont les titres ont été retirés) vont dans la liste noire des overrides. */
      p.legal = [p.n.cv && 'condamné (P1399)', p.n.dp && 'dopage (P793)'].filter(Boolean);
      /* autres métiers : 'hard' = toujours écarté, sinon il faut une carrière sportive au moins égale au seuil */
      const jobs = { ...OTHER_JOBS, ...Object.fromEntries(Object.entries(cfg.notJobs || {}).map(([q, l]) => [q, [l, cfg.evidence ?? 6]])) };
      const other = [...p.occ].filter((o) => jobs[o]).map((o) => jobs[o]);
      if (p.n.no) other.push(['titre de noblesse', 'hard']);
      if (p.n.mi) other.push(['grade militaire', 6]);
      const sportEvidence = cfg.evidenceOf
        ? cfg.evidenceOf(p)
        : (p.n.te || 0) + (p.n.pa || 0) + (p.n.og || 0) + (p.n.os || 0) + (p.n.ob || 0);
      const need = other.some(([, t]) => t === 'hard') ? Infinity : Math.max(0, ...other.map(([, t]) => t));
      if (other.length && sportEvidence < need && !ov.keep) {
        rejected.push([p, 'connu surtout comme ' + [...new Set(other.map(([l]) => l))].join(', ')]);
        continue;
      }
      /* sport déclaré sur Wikidata : s'il y en a, l'un d'eux doit être un sport courant de ce sport du jeu */
      if (p.sports.size && homeSports.size && ![...p.sports].some((x) => homeSports.has(x)) && !ov.keep) {
        rejected.push([p, 'autre sport (P641)']);
        continue;
      }
      if (cfg.require && !cfg.require(p)) {
        rejected.push([p, cfg.requireWhy || 'critère du sport']);
        continue;
      }
      if (taken.has(p.qid)) {
        rejected.push([p, 'déjà pris dans ' + taken.get(p.qid)]);
        continue;
      }
      /* même nom qu'un athlète déjà dans le jeu pour un autre sport : on ne crée pas de doublon */
      const elsewhere = p.keys.map((k) => allExisting.get(k)).find((x) => x && x !== sid);
      if (elsewhere) {
        rejected.push([p, 'déjà dans le jeu en ' + elsewhere]);
        continue;
      }
      if (p.homonymOf) doubtful.push([p, `homonyme de ${p.homonymOf.name} (déjà dans le jeu)`]);
      if (other.length) doubtful.push([p, 'autre métier : ' + [...new Set(other.map(([l]) => l))].join(', ')]);
    }
    p.cc = country(p);
    if (!p.cc && !p.existing) {
      rejected.push([p, 'pays inconnu : ' + rawCountries(p).join(',')]);
      continue;
    }
    p.score = score(p);
    p.pick = p.score + (p.cc === 'FR' ? (cfg.frBonus ?? 0.4) : 0);
    people.push(p);
  }
  /* sélection : les existants + les meilleurs nouveaux, avec une part de femmes réservée */
  const known = people.filter((p) => p.existing);
  const fresh = people.filter((p) => !p.existing).sort((a, b) => b.pick - a.pick);
  const room = Math.max(0, cfg.target - ex.length);
  const womenRoom = Math.round(room * (cfg.women ?? 0.2));
  const women = fresh.filter((p) => p.female).slice(0, womenRoom);
  const men = fresh.filter((p) => !p.female).slice(0, room - women.length);
  const chosen = [...known, ...men, ...women];
  /* note : rang en centiles, séparément hommes / femmes (sinon les femmes, moins documentées, finissent toutes en bas) */
  for (const group of [chosen.filter((p) => !p.female), chosen.filter((p) => p.female)]) {
    group.sort((a, b) => b.score - a.score);
    group.forEach((p, i) => {
      p.rank = i;
      p.groupSize = group.length;
      p.ovrCalc = ovrFromRank(i, group.length);
    });
  }
  for (const p of chosen) {
    const ov = OVERRIDES[p.qid] || {};
    p.ovr = p.existing ? p.existing.ovr : ov.ovr || p.ovrCalc;
    if (ov.name) p.name = ov.name;
    taken.set(p.qid, sid);
  }
  /* existants introuvables sur Wikidata (gardés tels quels) */
  const foundIds = new Set(known.map((p) => p.existing.id));
  const missing = ex.filter((a) => !foundIds.has(a.id));
  return { sid, cfg, pool: pool.size, chosen, rejected, doubtful, missing, existing: ex };
}

/* ---------- ids uniques (homonymes : suffixe stable = année de naissance, sinon QID) ---------- */
function assignIds(res, usedIds) {
  for (const p of res.chosen.filter((x) => !x.existing).sort((a, b) => b.score - a.score)) {
    let id = `${res.sid}-${slug(p.name)}`;
    p.suffix = '';
    if (usedIds.has(id)) {
      p.suffix = p.born ? p.born.slice(0, 4) : p.qid.toLowerCase();
      id = `${id}-${p.suffix}`;
      if (usedIds.has(id)) {
        p.suffix = p.qid.toLowerCase();
        id = `${res.sid}-${slug(p.name)}-${p.suffix}`;
      }
    }
    p.id = id;
    usedIds.add(id);
  }
}

/* ---------- affichage ---------- */
const line = (p) =>
  `${String(p.ovr).padStart(2)} ${p.existing ? '★' : ' '} ${p.name} (${p.cc || '?'}, ${p.born ? p.born.slice(0, 4) : '?'}${p.female ? ', F' : ''}) — ${p.sl} wikis` +
  (p.n.og || p.n.os || p.n.ob ? `, JO ${p.n.og || 0}/${p.n.os || 0}/${p.n.ob || 0}` : '') +
  (p.n.aw ? `, ${p.n.aw} distinctions` : '') +
  (p.existing && p.existing.ovr !== p.ovrCalc ? ` [calcul : ${p.ovrCalc}]` : '');

function sample(res) {
  const out = [];
  for (const [label, group] of [
    ['Hommes', res.chosen.filter((p) => !p.female)],
    ['Femmes', res.chosen.filter((p) => p.female)],
  ]) {
    if (!group.length) continue;
    group.sort((a, b) => a.rank - b.rank);
    const n = label === 'Hommes' ? 30 : 15;
    const mid = Math.max(n, Math.floor(group.length / 2) - 5);
    out.push(`\n### ${label} (${group.length})`, '', '**Haut**', '', ...group.slice(0, n).map((p, i) => `${i + 1}. ${line(p)}`));
    if (group.length >= n + 20) out.push('', '**Milieu**', '', ...group.slice(mid, mid + 10).map((p, i) => `${mid + i + 1}. ${line(p)}`));
    if (group.length > n)
      out.push('', '**Bas**', '', ...group.slice(Math.max(n, group.length - 10)).map((p) => `${p.rank + 1}. ${line(p)}`));
  }
  return out;
}

/* corrélation de rang entre notes manuelles et notes calculées (calibrage) */
function calibration(res) {
  const k = res.chosen.filter((p) => p.existing);
  if (k.length < 3) return { n: k.length };
  const rk = (arr) => {
    const s = [...arr].map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
    const r = [];
    s.forEach(([, i], j) => (r[i] = j));
    return r;
  };
  const a = rk(k.map((p) => p.existing.ovr));
  const b = rk(k.map((p) => p.ovrCalc));
  const d2 = a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0);
  const rho = 1 - (6 * d2) / (k.length * (k.length ** 2 - 1));
  const gaps = k
    .map((p) => ({ p, d: p.ovrCalc - p.existing.ovr }))
    .filter((x) => Math.abs(x.d) >= 8)
    .sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
  return { n: k.length, rho, gaps };
}

function report(res) {
  const c = calibration(res);
  const fresh = res.chosen.filter((p) => !p.existing);
  const fr = res.chosen.filter((p) => p.cc === 'FR').length;
  const out = [
    `## ${res.sid}`,
    '',
    `Candidats Wikidata : ${res.pool} — retenus : ${res.chosen.length} (dont ${res.chosen.length - fresh.length} déjà dans le jeu, ${fresh.length} nouveaux)` +
      ` — femmes : ${res.chosen.filter((p) => p.female).length} — Français : ${fr} — existants introuvables : ${res.missing.length}`,
  ];
  if (res.chosen.length < res.cfg.target)
    out.push('', `⚠️ Objectif ${res.cfg.target} non atteint : seulement ${res.chosen.length} personnes fiables trouvées.`);
  if (c.n >= 3)
    out.push(
      '',
      `Calibrage sur ${c.n} athlètes existants : corrélation de rang ${c.rho.toFixed(2)}. Écarts ≥ 8 points : ${c.gaps.length}` +
        (c.gaps.length
          ? ' — ' +
            c.gaps
              .slice(0, 12)
              .map((x) => `${x.p.existing.name} ${x.p.existing.ovr}→${x.p.ovrCalc}`)
              .join(', ')
          : '')
    );
  if (opt('sample')) out.push(...sample(res));
  const why = {};
  for (const [, w] of res.rejected) why[w.replace(/ :.*/, '')] = (why[w.replace(/ :.*/, '')] || 0) + 1;
  out.push(
    '',
    'Écartés : ' +
      Object.entries(why)
        .map(([w, n]) => `${w} ${n}`)
        .join(' · ')
  );
  const notable = res.rejected.filter(([p]) => p.sl >= (res.cfg.showRejected ?? 40)).slice(0, 15);
  if (notable.length) out.push('', 'Écartés notables : ' + notable.map(([p, w]) => `${p.name || p.qid} (${p.sl} wikis, ${w})`).join(' ; '));
  const flagged = res.chosen.filter((p) => !p.existing && p.legal && p.legal.length && !OVERRIDES[p.qid]).sort((a, b) => b.sl - a.sl);
  if (flagged.length)
    out.push(
      '',
      'Condamnation ou dopage, gardés (à relire ; liste noire dans les overrides) : ' +
        flagged.map((p) => `${p.name} (${p.qid}, ${p.legal.join(' + ')}, ${p.sl} wikis)`).join(' ; ')
    );
  if (res.doubtful.length)
    out.push(
      '',
      'Cas douteux gardés : ' +
        res.doubtful
          .filter(([p]) => res.chosen.includes(p))
          .slice(0, 20)
          .map(([p, w]) => `${p.name} (${w})`)
          .join(' ; ')
    );
  if (res.missing.length) out.push('', 'Existants non retrouvés : ' + res.missing.map((a) => a.name).join(', '));
  return out.join('\n');
}

/* ---------- écriture : un fichier par sport ---------- */
const esc = (s) =>
  String(s)
    .replace(/[|;`\\$]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
function writeSport(res) {
  const fresh = res.chosen.filter((p) => !p.existing).sort((a, b) => b.ovr - a.ovr || b.score - a.score);
  /* format : Nom|PAYS|NOTE|QID|titre Wikipédia anglais (vide si = nom)|F (femme)|année de naissance|suffixe d'id */
  const rows = fresh.map((p) =>
    [
      esc(p.name),
      p.cc,
      p.ovr,
      p.qid,
      p.enwiki && p.enwiki !== p.name ? esc(p.enwiki) : '',
      p.female ? 'F' : '',
      p.born.slice(0, 4),
      p.suffix,
    ]
      .join('|')
      .replace(/\|+$/, '')
  );
  const dir = join(ROOT, 'src', 'data', 'athletes');
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, `${res.sid}.js`),
    `/* Généré par scripts/import-athletes.mjs — ne pas modifier à la main (corrections : scripts/athletes-overrides.mjs).\n` +
      `   Source : Wikidata (CC0). Format : Nom|PAYS|NOTE|QID|titre Wikipédia (en)|F|année de naissance|suffixe d'id */\n` +
      `export default \`${rows.join(';')}\`;\n`
  );
}

/* index des fichiers par sport : même forme que ATHLETES_RAW ({ sport: 'Nom|PAYS|NOTE…;…' }) */
function writeIndex() {
  const dir = join(ROOT, 'src', 'data', 'athletes');
  const sids = readdirSync(dir)
    .filter((f) => f.endsWith('.js') && f !== 'index.js')
    .map((f) => f.slice(0, -3))
    .sort();
  writeFileSync(
    join(dir, 'index.js'),
    `/* Généré par scripts/import-athletes.mjs — ne pas modifier à la main.\n` +
      `   Athlètes importés de Wikidata, un fichier par sport, réunis ici sous la même forme que ATHLETES_RAW. */\n` +
      sids.map((s) => `import ${s} from './${s}.js';\n`).join('') +
      `\nexport const ATHLETES_WIKIDATA = { ${sids.join(', ')} };\n`
  );
}

/* ---------- main ---------- */
const wanted = opt('all')
  ? Object.keys(IMPORT_SPORTS)
  : String(opt('sports') || '')
      .split(',')
      .filter(Boolean);
if (!wanted.length) {
  console.log('Usage : node scripts/import-athletes.mjs --sports foot,petanque [--sample] [--write] [--report f.md] | --all');
  process.exit(1);
}
const existing = existingAthletes();
const taken = new Map();
const allExisting = new Map();
for (const [sid, list] of Object.entries(existing))
  for (const a of list) {
    allExisting.set(nameKey(a.name), sid);
    if (a.wiki) allExisting.set(nameKey(a.wiki), sid);
  }
const usedIds = new Set(
  Object.values(existing)
    .flat()
    .map((a) => a.id)
);
const results = [];
for (const sid of wanted) {
  const cfg = IMPORT_SPORTS[sid];
  if (!cfg) throw new Error('Sport inconnu dans import-sports.mjs : ' + sid);
  process.stdout.write(`${sid} `);
  const res = await importSport(sid, cfg, existing, taken, allExisting);
  assignIds(res, usedIds);
  results.push(res);
  console.log(` ${res.chosen.length} retenus`);
}
let text = results.map(report).join('\n\n');
if (missingCountries.size)
  text += '\n\nCodes pays absents de COUNTRIES (à ajouter) : ' + [...missingCountries].map(([c, n]) => `${c} (${n})`).join(', ');
console.log('\n' + text + `\n\n(${stats.calls} requêtes, ${stats.hits} depuis le cache)`);
if (opt('report')) writeFileSync(opt('report'), text + '\n');
if (opt('write')) {
  for (const r of results) writeSport(r);
  writeIndex();
}
