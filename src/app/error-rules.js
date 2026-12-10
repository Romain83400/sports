/* Erreurs qui ne méritent pas de message au joueur (testé dans tests/net.test.js) :
   pannes réseau (chaque écran en ligne a son message), requête annulée, bruit connu des navigateurs,
   et erreurs de scripts d'autres sites (« Script error. », sans détail). */
const QUIET = [
  /injoignable|failed to fetch|networkerror|load failed|network request failed/i,
  /aborterror|the operation was aborted|signal is aborted/i,
  /resizeobserver loop/i,
  /^script error\.?$/i,
];
// Un fichier de l'appli chargé à la demande n'existe plus (une nouvelle version a été publiée entre-temps)
export const chunkError = (msg) =>
  /dynamically imported module|importing a module script failed|error loading dynamically imported/i.test(String(msg || ''));
export const quietError = (msg) => !msg || QUIET.some((re) => re.test(String(msg)));
