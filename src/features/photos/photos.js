/* ======================= PHOTOS (Wikipédia / Wikimedia Commons, chargées automatiquement) ======================= */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';

const PHOTO_KEY = 'sm7_photos4',
  CUSTOM_KEY = 'sm7_photos_custom';
let photoCache = {},
  custom = {};
try {
  photoCache = JSON.parse(localStorage.getItem(PHOTO_KEY) || '{}');
} catch (e) {}
try {
  custom = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '{}');
} catch (e) {}
const SPORT_EN = {
  foot: ['footballer|soccer|football', 'footballer'],
  basket: ['basketball', 'basketball'],
  rugby: ['rugby', 'rugby'],
  hand: ['handball', 'handball'],
  volley: ['volleyball', 'volleyball'],
  hockey: ['hockey', 'ice hockey'],
  nfl: ['football|quarterback|linebacker', 'American football'],
  baseball: ['baseball', 'baseball'],
  cricket: ['cricket', 'cricketer'],
  tennis: ['tennis', 'tennis'],
  badminton: ['badminton', 'badminton'],
  pingpong: ['table tennis', 'table tennis'],
  padel: ['padel', 'padel'],
  squash: ['squash', 'squash player'],
  boxe: ['box', 'boxer'],
  mma: ['martial|mma|fighter|ufc', 'mixed martial artist'],
  judo: ['judo', 'judoka'],
  escrime: ['fenc', 'fencer'],
  lutte: ['wrestl', 'wrestler'],
  tkd: ['taekwondo|karate', 'taekwondo'],
  f1: ['racing driver|formula', 'racing driver'],
  moto: ['motorcycle|rider|motocross|racer', 'motorcycle racer'],
  rallye: ['rally|driver|racing|racer', 'racing driver'],
  athle: ['athlete|sprinter|runner|jumper|thrower|hurdler|decathlete|vault|heptathlete|distance|track', 'athlete'],
  force: ['weightlift|strongman|powerlift', 'weightlifter'],
  trail: ['runner|ultra|trail|mountaineer|skier', 'ultrarunner'],
  tri: ['triathl', 'triathlete'],
  natation: ['swimmer', 'swimmer'],
  plongeon: ['diver', 'diver'],
  surf: ['surfer', 'surfer'],
  voile: ['sailor|yachts', 'sailor'],
  aviron: ['rower|canoe|kayak|slalom', 'rower'],
  velo: ['cyclist', 'cyclist'],
  vtt: ['cyclist|bmx|mountain bike|rider|trials', 'cyclist'],
  ski: ['skier|ski', 'alpine skier'],
  biathlon: ['biathl|skier', 'biathlete'],
  freestyle: ['snowboard|skier|jumper|freestyle', 'snowboarder'],
  patinage: ['skater|skating', 'skater'],
  escalade: ['climber|mountaineer', 'climber'],
  skate: ['skateboard|stunt|motocross|bmx', 'skateboarder'],
  equitation: ['equestrian|rider|jockey|dressage|jumper', 'equestrian'],
  gym: ['gymnast', 'gymnast'],
  golf: ['golfer', 'golfer'],
  tir: ['archer|shooter', 'archer'],
  flechettes: ['darts|snooker|pool|billiards', 'darts'],
  echecs: ['chess', 'chess'],
  petanque: ['pétanque|petanque|boules', 'pétanque'],
  esport: ['esports|player|gamer|professional|league|counter', 'esports player'],
};
const BANNED = [
  '.svg',
  '.tif',
  '.webm',
  '.ogv',
  '.pdf',
  'logo',
  'icon',
  'flag',
  'map',
  'diagram',
  'chart',
  'jersey',
  'kit_',
  'emblem',
  'coat_of_arms',
  'signature',
  'pictogram',
  'symbol',
  'locator',
  'silhouette',
];
const okPhoto = (u) => u && /\.(jpe?g|png|webp)/i.test(u) && !BANNED.some((b) => u.toLowerCase().includes(b));
const STEPS = [20, 40, 60, 120, 250, 330, 500, 960, 1280, 1920];
const big = (u, origW) => {
  const m = u.match(/\/(\d+)px-/);
  if (!m) return u;
  let w = origW >= 500 ? 500 : STEPS.filter((s) => s <= +m[1]).pop() || 120;
  return u.replace(/\/(\d+)px-/, `/${w}px-`);
};
let okCount = 0,
  failCount = 0;
SM.photosBlocked = false;
async function getJSON(url) {
  try {
    const r = await fetch(url);
    okCount++;
    if (!r.ok) return null;
    return await r.json();
  } catch (e) {
    failCount++;
    if (failCount >= 3 && okCount === 0 && !SM.photosBlocked) {
      SM.photosBlocked = true;
      SM.ui && SM.ui.photosBlocked && SM.ui.photosBlocked();
    }
    return null;
  }
}
async function wikiExact(title, re, lang = 'en') {
  const d = await getJSON(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`);
  if (!d || d.type === 'disambiguation' || !d.thumbnail) return null;
  if (re && !re.test(((d.description || '') + ' ' + (d.extract || '').slice(0, 200)).toLowerCase())) return null;
  return okPhoto(d.thumbnail.source) ? big(d.thumbnail.source, d.originalimage && d.originalimage.width) : null;
}
async function wikiSearch(q, re) {
  const d = await getJSON(
    `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=4&prop=pageimages|description&piprop=thumbnail&pithumbsize=500`
  );
  const pages = d && d.query ? Object.values(d.query.pages).sort((a, b) => a.index - b.index) : [];
  for (const p of pages)
    if (p.thumbnail && okPhoto(p.thumbnail.source) && (!re || re.test((p.description || '').toLowerCase())))
      return big(p.thumbnail.source, p.thumbnail.width >= 500 ? 500 : 0);
  return null;
}
async function commons(q, limit = 8) {
  const d = await getJSON(
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=${limit}&gsrsearch=${encodeURIComponent(q)}&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=500`
  );
  const pages = d && d.query ? Object.values(d.query.pages).sort((a, b) => a.index - b.index) : [];
  return pages
    .map((p) => p.imageinfo && p.imageinfo[0])
    .filter((i) => i && i.width >= 300 && okPhoto(i.thumburl || i.url))
    .map((i) => (i.thumburl ? big(i.thumburl, i.width) : i.url));
}
async function athletePhoto(card) {
  const [re, kw] = SPORT_EN[card.sport] || ['', ''];
  const rx = re ? new RegExp(re) : null;
  const title = (SM.WIKI && SM.WIKI[card.id]) || card.name;
  return (
    (await wikiExact(title, SM.WIKI && SM.WIKI[card.id] ? null : rx)) ||
    (await wikiSearch(`${card.name} ${kw}`, rx)) ||
    (await wikiExact(card.name, null, 'fr')) ||
    (await commons(`${card.name} ${kw}`, 4))[0] ||
    ''
  );
}
/* ---- Moments : photo de l'événement, pas une photo quelconque de l'athlète ---- */
const API = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=500';
const toItem = (p) => {
  const i = p.imageinfo && p.imageinfo[0];
  if (!i || !okPhoto(i.thumburl || i.url) || i.width < 300) return null;
  return { title: p.title, url: i.thumburl ? big(i.thumburl, i.width) : i.url, w: i.width, h: i.height };
};
async function filesInfo(titles) {
  if (!titles || !titles.length) return [];
  const d = await getJSON(`${API}&titles=${encodeURIComponent(titles.map((t) => 'File:' + t).join('|'))}`);
  const pages = d && d.query ? Object.values(d.query.pages) : [];
  const norm = (t) => U.slug(t.replace(/^File:/, ''));
  const byT = {};
  pages.forEach((p) => {
    const it = toItem(p);
    if (it) byT[norm(p.title)] = it;
  });
  return titles.map((t) => byT[norm(t)]).filter(Boolean);
}
async function catItems(cat) {
  const d = await getJSON(`${API}&generator=categorymembers&gcmtype=file&gcmlimit=200&gcmtitle=${encodeURIComponent('Category:' + cat)}`);
  return d && d.query ? Object.values(d.query.pages).map(toItem).filter(Boolean) : [];
}
async function searchItems(q, limit = 20) {
  const d = await getJSON(`${API}&generator=search&gsrnamespace=6&gsrlimit=${limit}&gsrsearch=${encodeURIComponent(q)}`);
  return d && d.query
    ? Object.values(d.query.pages)
        .sort((a, b) => a.index - b.index)
        .map(toItem)
        .filter(Boolean)
    : [];
}
const KEYS = /troph|podium|gold|medal|celebr|final|champion|winner|copa|coupe|cup|victory|wins|record|ceremony|lift/;
function momentScore(it, card) {
  const t = U.slug(it.title).replace(/-/g, ' ');
  const parts = U.slug(card.name).split('-');
  const last = parts[parts.length - 1];
  let s = 0;
  if (last.length > 2 && t.includes(last)) s += 10;
  if (parts.length > 1 && t.includes(parts[0])) s += 2;
  if (card.year && t.includes(card.year)) s += 3;
  if (KEYS.test(t)) s += 2;
  if (/stamp|plaque|statue|museum|signature|autograph|poster|ticket|stadium exterior|mural|wax/.test(t)) s -= 8;
  if (it.w < 500) s -= 2;
  return s;
}
async function momentList(card, max = 12) {
  const spec = card.mp || {};
  const out = [];
  const seen = new Set();
  const push = (it) => {
    if (it && !seen.has(it.url)) {
      seen.add(it.url);
      out.push(it);
    }
  };
  (await filesInfo(spec.f)).forEach(push);
  const last = U.slug(card.name).split('-').pop();
  for (const c of spec.c || []) {
    const items = await catItems(c);
    const athleteCat = U.slug(c).includes(last);
    items
      .map((it) => ({ it, s: momentScore(it, card) + (athleteCat ? 6 : 0) }))
      .filter((x) => x.s >= 6 || athleteCat)
      .sort((a, b) => b.s - a.s)
      .forEach((x) => push(x.it));
    if (out.length >= max) break;
  }
  if (out.length < 3) {
    const q = card.query || `${card.name} ${card.year}`;
    (await searchItems(q))
      .map((it) => ({ it, s: momentScore(it, card) }))
      .filter((x) => x.s >= 10)
      .sort((a, b) => b.s - a.s)
      .forEach((x) => push(x.it));
  }
  return out.slice(0, max);
}
/* Atelier photos : toutes les pistes pour un Moment, avec le nom du fichier Commons */
SM.photoWorkshop = async (card, extra) => {
  const out = [],
    seen = new Set();
  const push = (it) => {
    if (it && !seen.has(it.url)) {
      seen.add(it.url);
      out.push(it);
    }
  };
  if (extra) {
    (await searchItems(extra, 30)).forEach(push);
    return out;
  }
  (await momentList(card, 12)).forEach(push);
  const city = (card.place || '').split('•')[0].trim();
  const qs = [card.query, `${card.name} ${card.year}`, `${card.name} ${city} ${card.year}`, `${card.name} trophy`, card.name].filter(
    Boolean
  );
  for (const q of qs) {
    if (out.length >= 30) break;
    (await searchItems(q, 12)).forEach(push);
  }
  return out.slice(0, 30);
};
async function momentPhoto(card) {
  const list = await momentList(card, 1);
  if (list.length) return list[0].url;
  return card.baseId ? resolve('A:' + card.baseId) : '';
}
const inflight = {};
function resolve(key) {
  if (photoCache[key] !== undefined) return Promise.resolve(photoCache[key]);
  if (inflight[key]) return inflight[key];
  inflight[key] = (async () => {
    const id = key.slice(2);
    const card = SM.cardById[id];
    if (!card) return '';
    const url = key[0] === 'M' ? await momentPhoto(card) : await athletePhoto(card);
    if (!SM.photosBlocked) {
      photoCache[key] = url || '';
      try {
        localStorage.setItem(PHOTO_KEY, JSON.stringify(photoCache));
      } catch (e) {}
    }
    delete inflight[key];
    return url;
  })();
  return inflight[key];
}
SM.photoFor = (key) => custom[key] || photoCache[key] || '';
/* File d'attente : 4 requêtes en parallèle maximum */
const queue = [];
let active = 0;
function pump() {
  while (active < 4 && queue.length) {
    const img = queue.shift();
    if (!img.isConnected) continue;
    active++;
    resolve(img.dataset.pk)
      .then((u) => {
        if (u) setImg(img.dataset.pk, u);
      })
      .finally(() => {
        active--;
        pump();
      });
  }
}
/* Recadrage manuel : position (x, y en %) et zoom, mémorisés par photo */
const FRAME_KEY = 'sm7_photo_frames';
let frames = {};
try {
  frames = JSON.parse(localStorage.getItem(FRAME_KEY) || '{}');
} catch (e) {}
const applyFrame = (im, key) => {
  const f = frames[key] || (SM.autoFrame && SM.autoFrame(key, im.getAttribute('src') || SM.photoFor(key)));
  if (f) {
    im.style.objectPosition = `${f.x}% ${f.y}%`;
    im.style.transformOrigin = `${f.ox ?? f.x}% ${f.oy ?? f.y}%`;
    im.style.scale = String(f.z);
  } else {
    im.style.objectPosition = '';
    im.style.transformOrigin = '';
    im.style.scale = '';
  }
};
SM.getFrame = (key) => frames[key] || null;
SM.reframe = (key) => U.$$(`img.c-photo[data-pk="${CSS.escape(key)}"]`).forEach((im) => applyFrame(im, key));
SM.setFrame = (key, f) => {
  if (f) frames[key] = f;
  else delete frames[key];
  try {
    localStorage.setItem(FRAME_KEY, JSON.stringify(frames));
  } catch (e) {}
  U.$$(`img.c-photo[data-pk="${CSS.escape(key)}"]`).forEach((im) => applyFrame(im, key));
};
function setImg(key, url) {
  U.$$(`img.c-photo[data-pk="${CSS.escape(key)}"]`).forEach((im) => {
    applyFrame(im, key);
    if (im.getAttribute('src') !== url) {
      im.onload = () => {
        im.classList.add('ok');
        im.closest('.c-art') && im.closest('.card').classList.add('has-photo');
        applyFrame(im, key);
        if (SM.onPhotoLoad && !frames[key]) SM.onPhotoLoad(key, url);
      };
      im.onerror = () => {
        im.classList.remove('ok');
        if (photoCache[key] === url) {
          delete photoCache[key];
          try {
            localStorage.setItem(PHOTO_KEY, JSON.stringify(photoCache));
          } catch (e) {}
        }
      };
      im.src = url;
    }
  });
}
const io =
  'IntersectionObserver' in window
    ? new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (e.isIntersecting) {
              io.unobserve(e.target);
              queue.push(e.target);
              pump();
            }
          }),
        { rootMargin: '300px' }
      )
    : null;
SM.hydrate = (root = document) => {
  if (!SM.save.settings.photos || SM.photosBlocked) return;
  U.$$('img.c-photo:not([src])', root).forEach((img) => {
    const k = img.dataset.pk;
    const u = SM.photoFor(k);
    if (u) setImg(k, u);
    else if (photoCache[k] === '') return;
    else if (io) io.observe(img);
    else {
      queue.push(img);
      pump();
    }
  });
};
SM.prefetchPhotos = (cards) =>
  cards.forEach((c) => {
    const k = c.type === 'moment' ? 'M:' + c.id : 'A:' + (c.baseId || c.id);
    if (c.type !== 'rivalite' && photoCache[k] === undefined) resolve(k);
  });
/* Choix manuel d'une photo (fiche carte) */
SM.photoCandidates = async (card) => {
  const seen = new Set(),
    out = [];
  const add = (u) => {
    if (u && !seen.has(u)) {
      seen.add(u);
      out.push(u);
    }
  };
  const kw = (SPORT_EN[card.sport] || ['', ''])[1];
  if (card.type === 'moment') {
    (await momentList(card, 16)).forEach((it) => add(it.url));
  }
  add(await resolve('A:' + (card.baseId || card.id)));
  (await commons(`${card.name} ${kw}`, 8)).forEach(add);
  (await commons(card.name, 8)).forEach(add);
  return out.slice(0, 18);
};
SM.photoKeyOf = (card) => (card.type === 'moment' ? 'M:' + card.id : 'A:' + (card.baseId || card.id));
SM.setCustomPhoto = (card, url) => {
  const k = SM.photoKeyOf(card);
  if (url) custom[k] = url;
  else delete custom[k];
  SM.setFrame(k, null);
  if (!url) url = photoCache[k] || '';
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(custom));
  } catch (e) {
    if (url && url.startsWith('data:')) {
      delete custom[k];
      throw e;
    }
  }
  if (url) setImg(k, url);
};
SM.clearPhotoCache = () => {
  photoCache = {};
  try {
    localStorage.removeItem(PHOTO_KEY);
  } catch (e) {}
};
