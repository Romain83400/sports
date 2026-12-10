import { describe, it, expect } from 'vitest';
import { actionGroup } from '../src/features/photos/photo-score.js';

/* Les photos d'action sont rangées un fichier par sport et chargées à la demande : chaque carte doit être
   dans le fichier que le jeu ira chercher pour elle (le début de son identifiant). */
const files = import.meta.glob('../src/data/action-photos/*.js', { eager: true });

describe("photos d'action par sport", () => {
  it('donne le groupe à partir de l’identifiant', () => {
    expect(actionGroup('tennis-rafael-nadal')).toBe('tennis');
    expect(actionGroup('moment-la-tete-de-98')).toBe('moment');
    expect(actionGroup('sansgroupe')).toBe('');
  });
  it('range chaque carte dans le fichier de son groupe', () => {
    const entries = Object.entries(files);
    expect(entries.length).toBeGreaterThan(10);
    for (const [path, m] of entries) {
      const group = path.split('/').pop().slice(0, -3);
      const ids = Object.keys(m.ACTION_PHOTOS);
      expect(ids.length).toBeGreaterThan(0);
      for (const id of ids) expect(actionGroup(id)).toBe(group);
    }
  });
});
