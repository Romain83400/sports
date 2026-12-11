/* Règles de la reprise après rechargement (sans DOM, testées dans tests/resume.test.js). */
export const RESUME_KEY = 'sm_resume';

// Sous-écrans qu'on sait rouvrir sans l'état en mémoire d'une partie en cours (mini-jeux : on revient au menu Jouer).
const PLAY_OK = ['hub', 'draft'];
const plain = (v) => v === null || typeof v === 'string' || (typeof v === 'object' && !Array.isArray(v));

/* Lit l'écran à rouvrir. `get(key)` lit le stockage. Renvoie { tab, sub } ou null. */
export function readResume(get, tabs) {
  let r;
  try {
    r = JSON.parse(get(RESUME_KEY) || 'null');
  } catch (e) {
    return null;
  }
  if (!r || typeof r !== 'object' || !tabs.includes(r.tab)) return null;
  let sub = plain(r.sub) ? r.sub : null;
  if (r.tab === 'play' && !PLAY_OK.includes(sub)) sub = 'hub';
  return { tab: r.tab, sub: sub === null ? undefined : sub };
}

/* Vrai si la page s'est rechargée au milieu d'une ouverture de booster (cartes pas encore toutes vues) :
   dans le journal de diagnostic, avant le démarrage en cours, la dernière étape de booster est son début. */
export function interruptedOpening(entries) {
  const boots = entries.map((e, i) => (e.type === 'boot' ? i : -1)).filter((i) => i >= 0);
  if (boots.length < 2) return false;
  const before = entries.slice(boots[boots.length - 2], boots[boots.length - 1]);
  const steps = before.filter((e) => /^booster:(start|summary|close)$/.test(e.type));
  return steps.length > 0 && steps[steps.length - 1].type === 'booster:start';
}
