/* Vérifie la base d'athlètes (choisis à la main + importés de Wikidata) et affiche un tableau par sport.
   node scripts/check-athletes.mjs            → tableau + erreurs (code de sortie 1 s'il y a une erreur)
   Utilisé aussi par tests/athletes.test.js. */
import { pathToFileURL } from 'node:url';
import { ATHLETES_RAW } from '../src/data/athletes.js';
import { ATHLETES_EXTRA } from '../src/data/extra.js';
import { ATHLETES_WIKIDATA } from '../src/data/athletes/index.js';
import { SPORTS, COUNTRIES } from '../src/data/sports.js';
import { readActionPhotos } from './lib/action-photos-io.mjs';

const ACTION_PHOTOS = await readActionPhotos();

export const MIN_PER_SPORT = 100;
const slug = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
/* mêmes seuils que SM.rarityFromOvr (src/core/rarity.js) */
const rarity = (o) => (o >= 97 ? 'M' : o >= 94 ? 'L' : o >= 92 ? 'E' : o >= 90 ? 'R' : o >= 87 ? 'PC' : 'C');

/* Toutes les cartes athlètes, construites comme src/core/cards.js (un id déjà vu est ignoré) */
export function allAthletes() {
  const out = [];
  const seen = new Set();
  for (const [src, data] of [
    ['main', ATHLETES_RAW],
    ['main', ATHLETES_EXTRA],
    ['wikidata', ATHLETES_WIKIDATA],
  ])
    for (const [sport, raw] of Object.entries(data))
      for (const entry of raw ? raw.split(';') : []) {
        const [name, cc, o, qid, wiki, sex, born, suffix] = entry.split('|');
        const id = `${sport}-${slug(name)}${suffix ? '-' + suffix : ''}`;
        const dup = seen.has(id);
        seen.add(id);
        if (dup && src === 'main') continue; /* doublons voulus entre athletes.js et extra.js */
        out.push({ id, name, cc, ovr: +o, sport, src, qid, wiki, female: sex === 'F', born: born ? +born : null, dup });
      }
  return out;
}

export function checkAthletes(year = new Date().getFullYear()) {
  const list = allAthletes();
  const errors = [];
  const sports = new Set(SPORTS.map((s) => s.id));
  const qids = new Map();
  for (const a of list) {
    if (a.dup) errors.push(`id en double : ${a.id}`);
    if (!sports.has(a.sport)) errors.push(`sport inconnu : ${a.sport} (${a.name})`);
    if (!COUNTRIES[a.cc]) errors.push(`code pays inconnu : ${a.cc} (${a.id})`);
    if (!(a.ovr >= 60 && a.ovr <= 99)) errors.push(`note hors 60-99 : ${a.ovr} (${a.id})`);
    if (a.born && year - a.born < 18) errors.push(`mineur : ${a.id} (né en ${a.born})`);
    if (a.src === 'wikidata') {
      if (!/^Q\d+$/.test(a.qid || '')) errors.push(`QID manquant : ${a.id}`);
      else if (qids.has(a.qid)) errors.push(`QID en double : ${a.qid} (${qids.get(a.qid)} et ${a.id})`);
      else qids.set(a.qid, a.id);
      if (!a.born) errors.push(`année de naissance manquante : ${a.id}`);
    }
  }
  const table = SPORTS.map((s) => {
    const own = list.filter((a) => a.sport === s.id);
    const rar = { C: 0, PC: 0, R: 0, E: 0, L: 0, M: 0 };
    for (const a of own) rar[rarity(a.ovr)]++;
    const photo = own.filter((a) => (ACTION_PHOTOS[a.id] || []).some((e) => e.k === 'a')).length;
    return {
      sport: s.id,
      total: own.length,
      before: own.filter((a) => a.src === 'main').length,
      women: own.filter((a) => a.female).length,
      fr: own.filter((a) => a.cc === 'FR').length,
      rar,
      photo: own.length ? Math.round((100 * photo) / own.length) : 0,
    };
  });
  const under = table.filter((t) => t.total < MIN_PER_SPORT).map((t) => `${t.sport} (${t.total})`);
  return { list, errors, table, under };
}

/* Lancé directement : affiche le tableau */
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { list, errors, table, under } = checkAthletes();
  const pad = (v, n) => String(v).padStart(n);
  console.log('sport        avant  total  femmes   FR     C   PC    R    É    L    M  photo');
  for (const t of table)
    console.log(
      t.sport.padEnd(11) +
        pad(t.before, 7) +
        pad(t.total, 7) +
        pad(t.women || '-', 8) +
        pad(t.fr, 5) +
        Object.values(t.rar)
          .map((n) => pad(n, 5))
          .join('') +
        pad(t.photo + ' %', 7)
    );
  console.log(`\n${list.length} athlètes, dont ${list.filter((a) => a.src === 'wikidata').length} importés de Wikidata.`);
  if (under.length) console.log(`Sports sous le minimum de ${MIN_PER_SPORT} : ${under.join(', ')}`);
  console.log(errors.length ? `\n${errors.length} erreur(s) :\n` + errors.slice(0, 50).join('\n') : '\nAucune erreur.');
  process.exit(errors.length ? 1 : 0);
}
