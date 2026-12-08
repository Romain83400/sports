/* SportsMasters v9.2 — recadrage automatique des photos sur le visage
   Détection dans le navigateur (face-api, modèle « tiny face detector », ~1,5 Mo, chargé une seule fois).
   Le cadrage manuel (✂️ Recadrer) reste prioritaire. */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';

const LIB = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/dist/face-api.esm.js';
const MODEL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model/';
const KEY = 'sm9_faces';
let cache = {};
try {
  cache = JSON.parse(localStorage.getItem(KEY) || '{}');
} catch (e) {}
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch (e) {}
};
const sig = (u) => {
  u = String(u || '');
  return u.startsWith('data:') ? 'd' + U.hash(u) : u.slice(-90);
};
const enabled = () => SM.save.settings.autoFrame !== false && SM.save.settings.photos;

// Proportions de la zone photo : carte athlète (photo sur 80 % de la hauteur) ou Moment (pleine carte).
// ty : hauteur visée pour le visage ; face : taille visée du visage ; zmax : zoom maximal.
const GEO = { A: { r: 1 / 1.12, ty: 0.36, face: 0.27, zmax: 2.2 }, M: { r: 1 / 1.4, ty: 0.38, face: 0.2, zmax: 2.2 } };
// Photo d'action : on cadre le corps et le geste. Visage dans le tiers haut, petit, presque pas de zoom
// (on ne coupe ni la balle, ni la raquette, ni les bras et les jambes en mouvement).
const ACTION_GEO = { A: { ty: 0.27, face: 0.1, zmax: 1.3 }, M: { ty: 0.3, face: 0.07, zmax: 1.2 } };

/* Calcule position + zoom pour placer le visage en haut au centre de la carte */
function frameFor(key, W, H, box, mode = '') {
  const base = GEO[key[0]] || GEO.A;
  const g = mode === 'action' ? { ...base, ...(ACTION_GEO[key[0]] || ACTION_GEO.A) } : base,
    r = g.r;
  const s = Math.max(r / W, 1 / H),
    RW = W * s,
    RH = H * s;
  const fx = (box.x + box.width / 2) * s,
    fy = (box.y + box.height / 2) * s;
  const ax = r - RW,
    ay = 1 - RH;
  const x = Math.abs(ax) < 1e-6 ? 0.5 : U.clamp((r / 2 - fx) / ax, 0, 1);
  const y = Math.abs(ay) < 1e-6 ? 0.5 : U.clamp((g.ty - fy) / ay, 0, 1);
  const ox = (ax * x + fx) / r,
    oy = ay * y + fy; // position du visage dans le cadre, en fraction
  const z = U.clamp(g.face / (box.height * s), 1, g.zmax);
  const R = (v) => Math.round(v * 1000) / 10;
  return { x: R(x), y: R(y), z: Math.round(z * 100) / 100, ox: R(ox), oy: R(oy), auto: 1 };
}
SM.faceFrameFor = frameFor; // exposé pour les tests

const modeOf = (key, url) => (SM.photoKind && SM.photoKind(key, url) === 'a' ? 'action' : '');
SM.autoFrame = (key, url) => {
  if (!enabled()) return null;
  const e = cache[key];
  return e && e.f && e.u === sig(url) && (e.m || '') === modeOf(key, url) ? e.f : null;
};

/* ---------- chargement paresseux du détecteur ---------- */
let libP = null,
  broken = false;
const lib = () =>
  libP ||
  (libP = (async () => {
    const f = await import(LIB);
    if (f.tf && f.tf.ready) await f.tf.ready();
    await f.nets.tinyFaceDetector.loadFromUri(MODEL);
    return f;
  })().catch((e) => {
    broken = true;
    console.warn('[SM] détecteur de visages indisponible', e);
    throw e;
  }));

const loadImg = (url) =>
  new Promise((res, rej) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = url;
  });

async function detect(key, url) {
  const f = await lib();
  const im = await loadImg(url);
  const W = im.naturalWidth,
    H = im.naturalHeight;
  if (!W || !H) return null;
  let dets = [];
  for (const size of [416, 608]) {
    dets = await f.detectAllFaces(im, new f.TinyFaceDetectorOptions({ inputSize: size, scoreThreshold: 0.4 }));
    if (dets.length) break;
  }
  if (!dets.length) return 0;
  // Le visage principal : grand, net, plutôt dans le haut de l'image
  const best = dets
    .map((d) => {
      const b = d.box;
      const yc = (b.y + b.height / 2) / H;
      return { b, sc: b.width * b.height * d.score * (yc < 0.7 ? 1 : 0.4) };
    })
    .sort((a, b) => b.sc - a.sc)[0].b;
  if (best.height / H < 0.025) return 0; // trop petit pour être fiable
  return frameFor(key, W, H, { x: best.x, y: best.y, width: best.width, height: best.height }, modeOf(key, url));
}

/* ---------- file d'attente : une détection à la fois, sans gêner l'interface ---------- */
const queue = [],
  pending = new Set(),
  failed = new Set();
let busy = false;
const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200));
function pump() {
  if (busy || !queue.length || broken) return;
  busy = true;
  const { key, url } = queue.shift();
  idle(async () => {
    try {
      const fr = await detect(key, url);
      if (fr !== null) {
        cache[key] = { u: sig(url), f: fr || 0, m: modeOf(key, url) };
        save();
        if (fr && !SM.getFrame(key)) SM.reframe(key);
      }
    } catch (e) {
      failed.add(key + sig(url));
    }
    pending.delete(key);
    busy = false;
    pump();
  });
}
SM.onPhotoLoad = (key, url) => {
  if (!enabled() || broken || !url) return;
  const s = sig(url);
  if ((cache[key] && cache[key].u === s && (cache[key].m || '') === modeOf(key, url)) || pending.has(key) || failed.has(key + s)) return;
  pending.add(key);
  queue.push({ key, url });
  pump();
};
SM.clearFaceCache = () => {
  cache = {};
  save();
};
