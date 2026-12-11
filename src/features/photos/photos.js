/* ======================= PHOTOS (Wikipédia / Wikimedia Commons, chargées automatiquement) ======================= */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { SPORT_EN, actionGroup, thumbUrl, fileFromUrl, freeLicense, cleanAuthor, plainText, scorePhoto } from './photo-score.js';

// v9.6 : nouvelle clé, car les photos d'action passent avant les portraits mis en cache par sm7_photos4
const PHOTO_KEY = 'sm7_photos5',
  CUSTOM_KEY = 'sm7_photos_custom';
let photoCache = {},
  custom = {};
try {
  photoCache = JSON.parse(localStorage.getItem(PHOTO_KEY) || '{}');
} catch (e) {}
try {
  custom = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '{}');
} catch (e) {}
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
const okPhoto = (u) =>
  u && /\/wikipedia\/commons\//.test(u) && /\.(jpe?g|png|webp)/i.test(u) && !BANNED.some((b) => u.toLowerCase().includes(b));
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
/* ---- Photos d'action choisies à l'avance (src/data/action-photos/<sport>.js, un fichier par sport) ---- */
/* Un petit fichier par sport, chargé seulement quand une carte de ce sport a besoin de sa photo : un téléphone
   ne télécharge plus tout le fichier (≈ 1 Mo) au démarrage, seulement les sports qu'il affiche. */
const ACTION_FILES = import.meta.glob('../../data/action-photos/*.js');
const ACTION = {};
const byFile = new Map();
const groupP = {};
const loadedGroups = new Set();
const loadGroup = (g) => {
  if (groupP[g]) return groupP[g];
  const load = ACTION_FILES[`../../data/action-photos/${g}.js`];
  return (groupP[g] = (load ? load() : Promise.resolve({}))
    .then((m) => {
      const part = m.ACTION_PHOTOS || {};
      Object.assign(ACTION, part);
      loadedGroups.add(g);
      Object.values(part).forEach((list) => list.forEach((e) => byFile.has(e.file) || byFile.set(e.file, e)));
    })
    .catch(() => {
      delete groupP[g]; // hors ligne : on réessaiera à la prochaine demande
    }));
};
/* Fichiers utiles pour une carte : le sien, et pour un Moment celui de son athlète */
const groupsFor = (id) => {
  const c = SM.cardById && SM.cardById[id];
  return [actionGroup(id), c && c.baseId ? actionGroup(c.baseId) : ''].filter(Boolean);
};
/* Vrai quand les fichiers de la clé (« A:id » ou « M:id ») sont là : avant, une photo mise en cache par une ancienne
   recherche ne doit pas passer devant une photo d'action ajoutée depuis. */
const actionKnown = (key) => groupsFor(key.slice(2)).every((g) => loadedGroups.has(g));
const actionReady = (id) => Promise.all(groupsFor(id).map(loadGroup));
const entryFor = (url) => byFile.get(fileFromUrl(url)) || null;
/* Adresse de la photo d'action d'une clé (« A:id » ou « M:id ») :
   null = carte absente du fichier (ancienne recherche) ; '' = aucune photo libre correcte (la carte garde son dessin) */
function actionUrl(key) {
  if (!loadedGroups.has(actionGroup(key.slice(2)))) return null;
  const id = key.slice(2),
    own = ACTION[id];
  if (own && own.length) return thumbUrl(own[0], 500);
  if (key[0] === 'M') {
    const c = SM.cardById[id];
    const a = c && c.baseId ? actionUrl('A:' + c.baseId) : null;
    return a || (own ? '' : null);
  }
  return own ? '' : null;
}
/* Liste retenue pour un identifiant de carte (null si la carte n'est pas dans le fichier) */
SM.actionFor = async (id) => {
  await actionReady(id);
  return ACTION[id] || null;
};
/* Toutes les photos d'action d'une carte (Moment : celles de l'instant, puis celles de l'athlète) */
SM.actionEntries = async (card) => {
  const ids = card.type === 'moment' ? [card.id, card.baseId] : [card.baseId || card.id];
  await Promise.all(ids.filter(Boolean).map(actionReady));
  return ids.flatMap((id) => (id && ACTION[id]) || []);
};
SM.photoKind = (key, url) => {
  const e = entryFor(url || SM.photoFor(key));
  return e ? e.k : '';
};
/* Crédit de la photo affichée : auteur + licence (texte nettoyé, à échapper à l'affichage) */
const credits = {};
SM.photoCredit = async (key) => {
  const url = SM.photoFor(key);
  if (!url) return null;
  if (url.startsWith('data:')) return { own: true };
  await actionReady(key.slice(2));
  const file = fileFromUrl(url);
  if (!file) return null;
  const e = byFile.get(file);
  if (e) return e;
  if (credits[file]) return credits[file];
  const d = await getJSON(
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=extmetadata&iiextmetadatafilter=LicenseShortName|LicenseUrl|Artist|Credit&titles=${encodeURIComponent('File:' + file)}`
  );
  const pg = d && d.query && Object.values(d.query.pages)[0];
  const m = (pg && pg.imageinfo && pg.imageinfo[0].extmetadata) || {};
  const v = (k) => (m[k] && m[k].value) || '';
  const lic = freeLicense(v('LicenseShortName'), v('LicenseUrl'));
  return (credits[file] = {
    file,
    author: cleanAuthor(v('Artist') || v('Credit')),
    license: lic ? lic.license : plainText(v('LicenseShortName'), 30),
    licenseUrl: lic ? lic.licenseUrl : '',
  });
};
/* Atelier : recherche en direct sur Commons, chaque photo notée comme dans scripts/find-action-photos.mjs */
SM.liveCandidates = async (card, q) => {
  const kw = (SPORT_EN[card.sport] || ['', ''])[1];
  const query = q || `"${card.name}" ${kw}`;
  const d = await getJSON(
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=40&gsrsearch=${encodeURIComponent(query)}&prop=imageinfo&iiprop=url|size|extmetadata&iiextmetadatalanguage=en&iiextmetadatafilter=LicenseShortName|LicenseUrl|Artist|Credit|ImageDescription|Categories|DateTimeOriginal`
  );
  const pages = d && d.query ? Object.values(d.query.pages).sort((a, b) => a.index - b.index) : [];
  const who = { name: card.name, sport: card.sport };
  const out = [];
  for (const pg of pages) {
    const i = pg.imageinfo && pg.imageinfo[0];
    const m = (i && i.extmetadata) || {};
    const v = (k) => (m[k] && m[k].value) || '';
    const lic = i && freeLicense(v('LicenseShortName'), v('LicenseUrl'));
    const p = i && (String(i.url).match(/\/commons\/([0-9a-f]\/[0-9a-f]{2})\//) || [])[1];
    if (!lic || !p) continue; // licence non libre : jamais proposée
    const sc = scorePhoto(
      {
        title: pg.title,
        desc: v('ImageDescription'),
        cats: v('Categories').split('|'),
        w: i.width,
        h: i.height,
        inOwnCat: !!q, // recherche tapée à la main : on fait confiance au nom
        credit: v('Artist') + ' ' + v('Credit'),
        date: plainText(v('DateTimeOriginal'), 40),
      },
      who,
      { moment: card.type === 'moment', year: +card.year || 0 }
    );
    const e = {
      file: pg.title.replace(/^File:/, ''),
      p,
      author: cleanAuthor(v('Artist') || v('Credit')),
      license: lic.license,
      licenseUrl: lic.licenseUrl,
      w: i.width,
      h: i.height,
      s: sc.s,
      k: sc.kind === 'action' ? 'a' : 'p',
    };
    if (!byFile.has(e.file)) byFile.set(e.file, e);
    out.push({ ...e, bad: sc.kind === 'bad', why: sc.why });
  }
  return out.sort((a, b) => a.bad - b.bad || (a.k === b.k ? b.s - a.s : a.k === 'a' ? -1 : 1));
};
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
  if (actionKnown(key) && actionUrl(key) === null && photoCache[key] !== undefined) return Promise.resolve(photoCache[key]);
  if (inflight[key]) return inflight[key];
  inflight[key] = (async () => {
    await actionReady(key.slice(2));
    const a = actionUrl(key);
    if (a !== null || photoCache[key] !== undefined) {
      delete inflight[key];
      return a !== null ? a : photoCache[key];
    }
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
SM.photoFor = (key) => custom[key] || actionUrl(key) || photoCache[key] || '';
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
        if (u && img.isConnected) paint(img, img.dataset.pk, u, entryFor(u));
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
/* Largeur affichée de la carte : le navigateur choisit la vignette 500 ou 960 px (nette sur écran Retina).
   Lire une largeur juste après avoir modifié la page force le navigateur à tout recalculer : on la lit donc une seule
   fois par image, toutes les lectures groupées avant les écritures (ou offerte par l'IntersectionObserver). */
const widths = new WeakMap();
const measure = (im) => {
  if (widths.has(im)) return;
  const c = im.closest('.card');
  widths.set(im, (c && c.clientWidth) || 0);
};
const sizeOf = (im) => Math.max(120, Math.round(widths.get(im) || 240)) + 'px';
function setImg(key, url) {
  const e = entryFor(url);
  const ims = U.$$(`img.c-photo[data-pk="${CSS.escape(key)}"]`);
  ims.forEach(measure);
  ims.forEach((im) => paint(im, key, url, e));
}
/* État de la photo recopié en classes sur son cadre (.c-art, .c-half) et sur la carte : ph-loading, ph-ok.
   La feuille de style s'en sert au lieu de « .card:has(.c-photo.ok) » : avec :has(), chaque photo qui arrivait
   pendant le défilement faisait revérifier le style de toutes les cartes affichées. */
function markPhoto(im) {
  const box = im.parentElement;
  if (box) {
    box.classList.toggle('ph-ok', im.classList.contains('ok'));
    box.classList.toggle('ph-loading', im.classList.contains('loading'));
  }
  const card = im.closest('.card');
  if (!card) return;
  const ims = card.querySelectorAll('img.c-photo');
  let ok = false,
    loading = false;
  ims.forEach((x) => {
    ok = ok || x.classList.contains('ok');
    loading = loading || x.classList.contains('loading');
  });
  card.classList.toggle('ph-ok', ok);
  card.classList.toggle('ph-loading', loading);
}
function paint(im, key, url, e) {
  applyFrame(im, key);
  if (im.getAttribute('src') !== url) {
    // Aperçu flou (vignette de 60 px) pendant le chargement
    if (e && im.parentElement) im.parentElement.style.setProperty('--ph', `url("${thumbUrl(e, 60)}")`);
    im.classList.add('loading');
    markPhoto(im);
    im.classList.toggle('action', !!e && e.k === 'a');
    if (e) {
      im.sizes = sizeOf(im);
      im.srcset = `${thumbUrl(e, 500)} 500w, ${thumbUrl(e, 960)} 960w`;
    } else im.removeAttribute('srcset');
    im.onload = () => {
      im.classList.remove('loading');
      im.classList.add('ok');
      markPhoto(im);
      im.closest('.c-art') && im.closest('.card').classList.add('has-photo');
      applyFrame(im, key);
      if (SM.onPhotoLoad && !frames[key]) SM.onPhotoLoad(key, url);
    };
    im.onerror = () => {
      im.classList.remove('ok', 'loading');
      markPhoto(im);
      if (photoCache[key] === url) {
        delete photoCache[key];
        try {
          localStorage.setItem(PHOTO_KEY, JSON.stringify(photoCache));
        } catch (e) {}
      }
    };
    im.src = url;
  }
}
/* Photos surveillées : l'observateur garde en vie chaque image qu'il surveille, et une image garde en vie tout
   l'ancien écran dont elle faisait partie. On cesse donc de surveiller les images retirées de la page à chaque
   nouvel affichage (sinon chaque changement d'écran laissait des milliers d'éléments en mémoire). */
const watched = new Set();
const unwatch = (im) => {
  watched.delete(im);
  if (io) io.unobserve(im);
};
const pruneWatched = () => watched.forEach((im) => im.isConnected || unwatch(im));
const io =
  'IntersectionObserver' in window
    ? new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (e.isIntersecting) {
              const im = e.target;
              unwatch(im);
              if (!widths.has(im)) widths.set(im, e.boundingClientRect.width);
              const k = im.dataset.pk;
              const u = custom[k] || actionKnown(k) ? SM.photoFor(k) : '';
              if (u) paint(im, im.dataset.pk, u, entryFor(u));
              else {
                queue.push(im);
                pump();
              }
            }
          }),
        { rootMargin: '300px' }
      )
    : null;
/* Une photo ne se charge qu'à l'approche de l'écran (300 px), même quand son adresse est déjà connue :
   ouvrir la collection ne lance plus des centaines de téléchargements d'un coup. */
SM.hydrate = (root = document) => {
  if (!SM.save.settings.photos || SM.photosBlocked) return;
  pruneWatched();
  const ready = [];
  U.$$('img.c-photo:not([src])', root).forEach((img) => {
    const k = img.dataset.pk;
    const u = custom[k] || actionKnown(k) ? SM.photoFor(k) : '';
    if (!u && actionKnown(k) && (photoCache[k] === '' || actionUrl(k) === '')) return;
    if (io) {
      watched.add(img);
      io.observe(img);
    } else if (u) ready.push([img, k, u]);
    else {
      queue.push(img);
      pump();
    }
  });
  ready.forEach(([img]) => measure(img)); // toutes les lectures d'abord…
  ready.forEach(([img, k, u]) => paint(img, k, u, entryFor(u))); // …puis toutes les écritures
};
/* Booster : pendant la déchirure, on télécharge et décode déjà les photos des cartes tirées,
   à la taille de la carte de la scène, pour qu'elles soient là au retournement. */
const warm = new Map();
function warmUp(url, w) {
  if (!url || warm.has(url) || url.startsWith('data:')) return;
  const e = entryFor(url);
  const im = new Image();
  im.decoding = 'async';
  if (e) {
    im.sizes = w + 'px';
    im.srcset = `${thumbUrl(e, 500)} 500w, ${thumbUrl(e, 960)} 960w`;
  }
  im.src = url;
  warm.set(url, im);
  const drop = () => setTimeout(() => warm.delete(url), 60000);
  if (im.decode) im.decode().then(drop, drop);
  else drop();
}
SM.prefetchPhotos = (cards) => {
  if (!SM.save.settings.photos || SM.photosBlocked) return;
  const w = Math.round(Math.min(window.innerWidth * 0.62, 290)); // largeur de .op-card
  cards.forEach((c) => {
    if (c.type === 'rivalite') return;
    const k = SM.photoKeyOf(c);
    const u = custom[k] || actionKnown(k) ? SM.photoFor(k) : '';
    if (u) warmUp(u, w);
    else if (!actionKnown(k) || (photoCache[k] === undefined && actionUrl(k) !== '')) resolve(k).then((v) => warmUp(v, w));
  });
};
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
  // D'abord les autres photos d'action choisies à l'avance
  (await SM.actionEntries(card)).forEach((e) => add(thumbUrl(e, 500)));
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
