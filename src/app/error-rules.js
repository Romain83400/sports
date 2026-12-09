/* Erreurs qui ne méritent pas de message au joueur (testé dans tests/net.test.js) :
   pannes réseau (chaque écran en ligne a son message), requête annulée, bruit connu des navigateurs,
   et erreurs de scripts d'autres sites (« Script error. », sans détail). */
const QUIET = [
  /injoignable|failed to fetch|networkerror|load failed|network request failed/i,
  /aborterror|the operation was aborted|signal is aborted/i,
  /resizeobserver loop/i,
  /^script error\.?$/i,
];
export const quietError = (msg) => !msg || QUIET.some((re) => re.test(String(msg)));
