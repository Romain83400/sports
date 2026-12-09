/* Mode allégé (classe fx-lite sur <html>) : les effets continus des cartes des listes (reflets, holo, rayons,
   étincelles) s'arrêtent et il y a quatre fois moins de particules. Ces effets redessinent chaque carte visible
   à chaque image : sur un petit téléphone, ils divisaient par deux la fluidité du défilement de la collection.
   Il s'active si le joueur a choisi « Effets réduits », si le système demande moins d'animations, si l'appareil
   est très modeste, ou si on mesure pendant un défilement ou une ouverture de booster qu'il n'arrive pas à suivre
   (moins de 25 images par seconde). Les cartes en grand (ouverture, walkout, fiche) gardent leurs effets.
   La mesure ne vaut que pour la session : rien n'est enregistré dans la sauvegarde. */
import { SM } from '../../core/sm.js';
import { on } from '../../core/bus.js';
import { liteMode, tooSlow, weakDevice } from './perf-rules.js';

const root = document.documentElement;
const motion = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
const weak = weakDevice(navigator);
let measuredSlow = false;

function apply() {
  const lite = liteMode({
    reduceFx: !!(SM.save && SM.save.settings && SM.save.settings.reduceFx),
    reducedMotion: !!(motion && motion.matches),
    weak,
    measuredSlow,
  });
  root.classList.toggle('fx-lite', lite);
}
SM.fxLite = () => root.classList.contains('fx-lite');
on('state:changed', apply);
if (motion && motion.addEventListener) motion.addEventListener('change', apply);
apply();

/* Mesure : intervalles entre images pendant un défilement ou une ouverture de booster.
   On décide toutes les 30 images sur les 60 dernières, pour alléger dès que ça accroche. */
let sampling = 0,
  last = 0,
  frames = [];
function sample(ms) {
  if (measuredSlow || SM.fxLite()) return;
  sampling = Math.max(sampling, performance.now() + ms);
  if (last) return;
  last = performance.now();
  const step = (t) => {
    frames.push(t - last);
    last = t;
    if (frames.length % 30 === 0 && tooSlow(frames.slice(-60))) {
      measuredSlow = true;
      apply();
    }
    if (frames.length > 600) frames = frames.slice(-60);
    if (t < sampling && !measuredSlow) return requestAnimationFrame(step);
    last = 0;
  };
  requestAnimationFrame(step);
}

/* Défilement, y compris d'une liste qui défile seule (l'écoute en capture voit tous les défilements) */
addEventListener('scroll', () => sample(1500), { passive: true, capture: true });

/* Ouverture d'un booster : les 3 premières secondes de la scène servent aussi de mesure */
if (SM.scene && SM.scene.start) {
  const start = SM.scene.start;
  SM.scene.start = (...a) => {
    const r = start(...a);
    sample(3000);
    return r;
  };
}
