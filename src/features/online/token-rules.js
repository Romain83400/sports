/* Règles de la session (sans DOM, testées dans tests/token.test.js). */

// Renouveler le jeton d'accès un peu avant son expiration, pour qu'aucune requête ne parte avec un jeton périmé.
export const REFRESH_EARLY_S = 60;

/* true quand le jeton expire bientôt (expires_at : secondes, renvoyé par Supabase). La marge est d'une minute,
   ou du quart de la durée de vie du jeton s'il vit moins de 4 minutes (sinon on le renouvellerait sans arrêt). */
export function expiresSoon(session, nowMs = Date.now()) {
  const at = session && Number(session.expires_at);
  if (!at) return false;
  const life = Number(session.expires_in) || 3600;
  return at * 1000 - nowMs < Math.min(REFRESH_EARLY_S, life / 4) * 1000;
}

/* Résultat d'un renouvellement de session raté :
   - 'invalid' : Supabase dit clairement que le jeton de renouvellement n'est plus valable
     (déjà utilisé, introuvable, session terminée, mot de passe changé ailleurs) → il faut se reconnecter ;
   - 'error'   : tout le reste (réseau coupé, délai dépassé, serveur en panne…) → on garde la session et on
     réessaiera plus tard. Avant, ces erreurs-là déconnectaient aussi le joueur. */
export function refreshFailure(status, data) {
  if (![400, 401, 403].includes(Number(status))) return 'error';
  const code = String((data && (data.error_code || data.code || data.error)) || '');
  const msg = String((data && (data.msg || data.message || data.error_description)) || '');
  if (/refresh_token|session_not_found|session_expired|invalid_grant|user_not_found/i.test(code)) return 'invalid';
  if (/invalid refresh token|refresh token (not found|already used)|session.*(not found|expired)|invalid grant/i.test(msg))
    return 'invalid';
  return 'error';
}
