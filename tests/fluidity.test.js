import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { describe, expect, it } from 'vitest';

/* Garde-fous de fluidité sur les feuilles de style : ce qui faisait ramer l'appli sur téléphone ne doit pas revenir.
   Une animation sans fin n'anime que ce que le processeur graphique sait faire seul (transform, opacity, rotate,
   translate, scale) : le reste (ombre, flou, fond, propriété --ang…) redessine l'écran à chaque image. */
const dir = join(process.cwd(), 'src/styles');
const css = readdirSync(dir)
  .filter((f) => f.endsWith('.css'))
  .sort()
  .map((f) => readFileSync(join(dir, f), 'utf8'))
  .join('\n')
  .replace(/\/\*[\s\S]*?\*\//g, '');

const keyframes = {};
for (const m of css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g))
  keyframes[m[1]] = new Set([...m[2].matchAll(/([\w-]+)\s*:/g)].map((x) => x[1]));

const infinite = new Set();
for (const m of css.matchAll(/animation(?:-name)?\s*:([^;]*);/g))
  m[1]
    .split(',')
    .filter((part) => part.includes('infinite'))
    .forEach((part) => (part.match(/[\w-]+/g) || []).forEach((w) => keyframes[w] && infinite.add(w)));

const COMPOSITED = new Set(['transform', 'opacity', 'rotate', 'translate', 'scale']);
// Effets des cartes en grand seulement (ouverture, walkout, fiche) : figés sur les cartes des listes (13-perf.css).
const BIG_CARDS_ONLY = new Set(['spin', 'holoDrift', 'sparkRise']);

describe('fluidité des feuilles de style', () => {
  it('lit bien les animations', () => {
    expect(infinite.size).toBeGreaterThan(10);
    expect(infinite.has('turn')).toBe(true);
  });

  it("n'anime sans fin que des propriétés gérées par le processeur graphique", () => {
    const repaint = [...infinite].filter((k) => !BIG_CARDS_ONLY.has(k) && [...keyframes[k]].some((p) => !COMPOSITED.has(p)));
    expect(repaint).toEqual([]);
  });

  it('fige les effets coûteux sur les cartes des listes', () => {
    expect(css).toMatch(/\.card:not\([^{]*\)\s*:is\(\.c-frame, \.c-foil\)\s*\{\s*animation: none !important;/);
  });

  it("ne remet ni flou d'arrière-plan, ni fond fixe, ni :has() sur les photos", () => {
    expect(css).not.toMatch(/backdrop-filter:\s*blur/);
    expect(css).not.toMatch(/background-attachment:\s*fixed/);
    expect(css).not.toMatch(/:has\([^)]*c-photo/);
  });
});
