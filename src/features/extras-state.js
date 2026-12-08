/* SportsMasters v8 : dos des cartes, album, saisons & passe, ligue, en ligne */
import { SM } from '../core/sm.js';

export const s = () => SM.save;
export const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const ensure = () => {
  const S = s();
  S.album = S.album || {};
  S.season = Object.assign({ id: -1, xp: 0, premium: false, claimed: {}, claimedP: {} }, S.season || {});
  S.league = Object.assign({ week: '', div: 0, team: [], results: {}, pending: null, history: [] }, S.league || {});
};
ensure();
SM.onSaveReplaced(ensure);
