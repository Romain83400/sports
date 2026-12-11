/* Report / block rules (no screen, tested in tests/moderation.test.js).
   Player ids come from other players' rows: untrusted, so only well-formed ids are accepted. */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const validPlayerId = (id) => typeof id === 'string' && UUID_RE.test(id);

export const REPORT_REASONS = [
  ['pseudo', 'Pseudo insultant ou inapproprié'],
  ['triche', 'Triche ou bug exploité'],
  ['arnaque', 'Arnaque ou vente contre de l’argent réel'],
  ['autre', 'Autre chose'],
];
export const validReason = (r) => REPORT_REASONS.some(([k]) => k === r);

export const BLOCK_MAX = 200;
/* Returns the new block list (ids), without duplicates, newest first, capped. */
export function toggleBlocked(list, id) {
  const cur = Array.isArray(list) ? list.filter(validPlayerId) : [];
  if (!validPlayerId(id)) return cur;
  if (cur.includes(id)) return cur.filter((x) => x !== id);
  return [id, ...cur].slice(0, BLOCK_MAX);
}

/* Keeps the rows whose player (read with `idOf`) is not blocked. */
export const withoutBlocked = (rows, blocked, idOf) => {
  const set = new Set(Array.isArray(blocked) ? blocked : []);
  return (rows || []).filter((r) => !set.has(idOf(r)));
};
