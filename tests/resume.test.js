import { describe, expect, it } from 'vitest';
import { interruptedOpening, readResume, RESUME_KEY } from '../src/features/resume/resume-rules.js';

const TABS = ['shop', 'coll', 'play', 'quests', 'forge'];
const store = (v) => (k) => (k === RESUME_KEY ? (typeof v === 'string' ? v : JSON.stringify(v)) : null);

describe('reprise après un rechargement', () => {
  it("ne reprend rien au premier lancement de l'onglet", () => {
    expect(readResume(() => null, TABS)).toBe(null);
  });

  it("rouvre l'onglet et le sous-écran de la collection", () => {
    expect(readResume(store({ tab: 'coll', sub: { view: 'sport', sport: 'foot', page: 2 } }), TABS)).toEqual({
      tab: 'coll',
      sub: { view: 'sport', sport: 'foot', page: 2 },
    });
  });

  it('revient au menu Jouer plutôt que dans un mini-jeu en cours', () => {
    expect(readResume(store({ tab: 'play', sub: 'quiz' }), TABS)).toEqual({ tab: 'play', sub: 'hub' });
    expect(readResume(store({ tab: 'play', sub: 'draft' }), TABS)).toEqual({ tab: 'play', sub: 'draft' });
  });

  it('ignore un contenu abîmé ou un onglet inconnu', () => {
    expect(readResume(store('{pas du json'), TABS)).toBe(null);
    expect(readResume(store({ tab: 'admin' }), TABS)).toBe(null);
    expect(readResume(store({ tab: 'shop', sub: [1, 2] }), TABS)).toEqual({ tab: 'shop', sub: undefined });
  });
});

describe('booster interrompu par un rechargement', () => {
  const t = (...types) => types.map((type) => ({ type }));
  it('le repère quand la page repart avant le récapitulatif', () => {
    expect(interruptedOpening(t('boot', 'go', 'booster:start', 'walkout:start', 'boot'))).toBe(true);
  });
  it('ne dit rien après une ouverture terminée, ni au premier démarrage', () => {
    expect(interruptedOpening(t('boot', 'booster:start', 'booster:summary', 'boot'))).toBe(false);
    expect(interruptedOpening(t('boot', 'booster:start', 'booster:close', 'boot'))).toBe(false);
    expect(interruptedOpening(t('booster:start', 'boot'))).toBe(false);
  });
});
