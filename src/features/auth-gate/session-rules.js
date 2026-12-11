/* Rules of the sign-in gate (no screen, tested in tests/auth-gate.test.js). */

/* The sign-in screen shows until the player is signed in or chose « Jouer sans compte ». */
export const needsAuth = ({ logged, guest }) => !logged && !guest;

/* Which save to keep when a player signs in on this device.
   - local:      the save of this device ({ coll } at least)
   - localOwner: id of the account this device's save belongs to ('' when it was made without an account)
   - uid:        id of the account that just signed in
   - cloud:      the save stored for that account ({ data, updated_at }) or null
   Returns:
   - 'push'  : keep this device's save and send it to the account
   - 'cloud' : replace this device's save by the account's one
   - 'fresh' : start a new save (this device's save belongs to another account, which keeps it online)
   - 'ask'   : both have progress and nothing says which one is right: the player chooses */
export function chooseSave({ local, localOwner, uid, cloud }) {
  const localCount = countCards(local);
  const cloudCount = countCards(cloud && cloud.data);
  const hasCloud = !!(cloud && cloud.data && typeof cloud.data === 'object');
  if (localOwner && localOwner !== uid) return hasCloud ? 'cloud' : 'fresh';
  if (!hasCloud) return 'push';
  if (localOwner === uid) return cloudCount > localCount ? 'ask' : 'push';
  // save made without an account: never lose it, never overwrite the account's one silently
  if (localCount === 0) return 'cloud';
  if (cloudCount === 0) return 'push';
  return 'ask';
}

export function countCards(save) {
  const coll = save && save.coll;
  if (!coll || typeof coll !== 'object') return 0;
  return Object.values(coll).filter((o) => o && o.n > 0).length;
}
