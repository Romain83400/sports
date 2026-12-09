/* Règles réseau (sans DOM, testées dans tests/net.test.js). */

export const TIMEOUT_MS = 15000;
export const MAX_TRIES = 3;

// Une requête est retentée seulement si c'est une lecture (GET) : une écriture (achat, vente, échange,
// sauvegarde) n'est jamais renvoyée, pour ne jamais la faire deux fois. On retente une panne réseau,
// un délai dépassé ou une erreur du serveur (5xx), pas un refus (4xx), et pas quand l'appareil est hors ligne.
export function shouldRetry({ method = 'GET', attempt, status = 0, online = true, noRetry = false }) {
  if (noRetry || !online || attempt >= MAX_TRIES - 1) return false;
  if (String(method).toUpperCase() !== 'GET') return false;
  return status === 0 || status >= 500;
}

// Attente avant le nouvel essai : 0,4 s puis 1,2 s.
export const backoff = (attempt) => 400 * 3 ** attempt;
