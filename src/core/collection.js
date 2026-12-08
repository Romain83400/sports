/* Retire une copie (en gardant la meilleure finition si possible) */
import { SM } from './sm.js';

SM.removeCopy = (id, fin) => {
  const o = SM.save.coll[id];
  if (!o || o.n <= 1) return false;
  let f = fin && o.fin[fin] ? fin : null;
  if (!f) f = SM.FIN_ORDER.find((k) => o.fin[k] > 0 && (k !== o.best || o.fin[k] > 1)) || 'STANDARD';
  if (f === o.best && o.fin[f] <= 1) f = SM.FIN_ORDER.find((k) => o.fin[k] > 0 && k !== o.best) || f;
  o.fin[f] = Math.max(0, (o.fin[f] || 0) - 1);
  if (!o.fin[f]) delete o.fin[f];
  o.n--;
  if (!o.fin[o.best])
    o.best =
      SM.FIN_ORDER.slice()
        .reverse()
        .find((k) => o.fin[k] > 0) || 'STANDARD';
  return true;
};
