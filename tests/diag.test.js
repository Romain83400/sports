import { describe, expect, it } from 'vitest';
import { diag, diagEntries, diagText, shortStack } from '../src/app/diag.js';

describe('diagnostic log', () => {
  it('records the page start, then keeps only the last 200 events, also in sessionStorage', () => {
    expect(diagEntries()[0].type).toBe('boot');
    for (let i = 0; i < 250; i++) diag('test', { i }, { now: true });
    const all = diagEntries();
    expect(all.length).toBe(200);
    expect(all[all.length - 1].i).toBe(249);
    expect(JSON.parse(sessionStorage.getItem('sm_diag')).length).toBe(200);
  });

  it('gives a short call stack without the site address', () => {
    const st = shortStack(
      'Error\n    at go (https://exemple.test/assets/index-abc.js?v=1:1:200)\n    at onclick (https://exemple.test/assets/index-abc.js:3:4)'
    );
    expect(st).toBe('at go (assets/index-abc.js:1:200) < at onclick (assets/index-abc.js:3:4)');
  });

  it('copies as plain text, one event per line', () => {
    diag('go', { from: 'shop', to: 'coll' });
    const txt = diagText();
    expect(txt).toMatch(/journal de diagnostic/);
    expect(txt.split('\n').pop()).toMatch(/ go from=shop to=coll$/);
  });
});
