/* Journal de diagnostic léger : les ~200 derniers événements utiles (changements d'écran, connexion,
   mises à jour de l'appli, sauvegarde, erreurs, ouvertures de boosters, mise en arrière-plan…).
   Il est gardé dans sessionStorage, donc il survit à un rechargement de la page (même onglet) :
   après un « rafraîchissement » inattendu, le journal montre ce qui s'est passé juste avant.
   Le joueur peut le copier depuis les réglages (« Copier le journal de diagnostic »).
   Aucune donnée personnelle : ni jeton, ni adresse e-mail, ni contenu de sauvegarde.
   Module sans dépendance : n'importe quel fichier peut l'importer sans changer l'ordre de chargement. */

const KEY = 'sm_diag';
const MAX = 200;
let buf = [];
try {
  buf = JSON.parse(sessionStorage.getItem(KEY) || '[]');
  if (!Array.isArray(buf)) buf = [];
} catch (e) {
  buf = [];
}

let timer = 0;
const write = () => {
  clearTimeout(timer);
  timer = 0;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(buf));
  } catch (e) {}
};

/* Pile d'appel raccourcie : 4 lignes, sans l'adresse du site ni le nom de ce module. */
export function shortStack(stack = new Error().stack) {
  return String(stack || '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/^Error\b/.test(l) && !/diag\.js/.test(l))
    .slice(0, 4)
    .map((l) => l.replace(/https?:\/\/[^/\s)]+\//g, '').replace(/\?[^:\s)]*/g, ''))
    .join(' < ');
}

/* Ajoute un événement. `now: true` l'écrit tout de suite (événements rares et importants). */
export function diag(type, data = {}, { now = false } = {}) {
  const t = typeof performance !== 'undefined' ? Math.round(performance.now()) : 0;
  buf.push({ at: new Date().toISOString().slice(11, 23), t, type, ...data });
  if (buf.length > MAX) buf.splice(0, buf.length - MAX);
  if (now) write();
  else if (!timer) timer = setTimeout(write, 250);
}

export const diagEntries = () => buf.slice();

/* Texte à copier : appareil (sans identifiant) puis un événement par ligne. */
export function diagText() {
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  const head = [
    `SportsMasters — journal de diagnostic (${new Date().toISOString()})`,
    `appareil : ${nav.userAgent || '?'}`,
    `écran : ${typeof innerWidth !== 'undefined' ? innerWidth + '×' + innerHeight : '?'} • mémoire : ${nav.deviceMemory || '?'} Go • en ligne : ${nav.onLine !== false}`,
    `installée (PWA) : ${typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches}`,
    '',
  ];
  const line = (e) => {
    const { at, t, type, ...rest } = e;
    const extra = Object.entries(rest)
      .map(([k, v]) => `${k}=${typeof v === 'string' ? v : JSON.stringify(v)}`)
      .join(' ');
    return `${at} +${t}ms ${type}${extra ? ' ' + extra : ''}`;
  };
  return head.concat(buf.map(line)).join('\n');
}

/* Démarrage de la page : type de chargement, et si la page précédente s'est terminée sans « pagehide »
   (onglet tué par le système, plantage) ou a été jetée par le navigateur pour libérer de la mémoire. */
if (typeof window !== 'undefined') {
  const prev = buf[buf.length - 1];
  let navType = '?';
  try {
    const n = performance.getEntriesByType('navigation')[0];
    navType = (n && n.type) || '?';
  } catch (e) {}
  diag(
    'boot',
    {
      nav: navType,
      discarded: !!document.wasDiscarded,
      prevEndedCleanly: prev ? /^(pagehide|boot)$/.test(prev.type) || prev.type === 'hidden' : null,
    },
    { now: true }
  );
  addEventListener('pagehide', (e) => diag('pagehide', { persisted: e.persisted }, { now: true }));
  addEventListener('pageshow', (e) => e.persisted && diag('pageshow', { fromCache: true }));
  document.addEventListener('visibilitychange', () =>
    diag(document.visibilityState === 'hidden' ? 'hidden' : 'visible', {}, { now: true })
  );
  document.addEventListener('freeze', () => diag('freeze', {}, { now: true }));
  document.addEventListener('resume', () => diag('resume'));
  addEventListener('online', () => diag('online'));
  addEventListener('offline', () => diag('offline'));
}
