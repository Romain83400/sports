/* SportsMasters v7 — cœur : cartes, sauvegarde, audio, effets, rendu des cartes */
import { SM } from './sm.js';

/* ======================= UTILITAIRES ======================= */
export const U = (SM.U = {});
U.hash = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
U.rng = (seed) => {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
U.pick = (arr, r = Math.random) => arr[Math.floor(r() * arr.length)];
U.shuffle = (arr, r = Math.random) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
U.slug = (s) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
U.fmt = (n) => Math.round(n).toLocaleString('fr-FR');
U.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
U.today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
U.daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
U.$ = (sel, root = document) => root.querySelector(sel);
U.$$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
U.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
U.initials = (name) =>
  name
    .replace(/[.']/g, '')
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 3)
    .toUpperCase();
U.timeLeft = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    sec = s % 60;
  if (h >= 48) return `${Math.floor(h / 24)} j ${h % 24} h`;
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}min` : `${m}:${String(sec).padStart(2, '0')}`;
};
U.flag = (cc) => {
  const tags = { ENG: 'gbeng', SCO: 'gbsct', WAL: 'gbwls' };
  if (tags[cc]) return '\u{1F3F4}' + [...tags[cc]].map((c) => String.fromCodePoint(0xe0000 + c.charCodeAt(0))).join('') + '\u{E007F}';
  const code = cc === 'NIR' ? 'GB' : cc;
  return [...code].map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65)).join('');
};
U.country = (cc) => (SM.COUNTRIES[cc] || [cc, '#334155', '#0f172a'])[0];
U.vibrate = (p) => {
  if (SM.save && SM.save.settings.vibrate && navigator.vibrate)
    try {
      navigator.vibrate(p);
    } catch (e) {}
};
