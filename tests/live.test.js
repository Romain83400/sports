import { describe, expect, it } from 'vitest';
import { canRedrawScreen, coalesce, keepMine } from '../src/features/live/live-rules.js';

const calm = { opening: false, walkout: false, modal: false, typing: false, locked: false };

describe('automatic redraw', () => {
  it('redraws the screen for changes made elsewhere', () => {
    for (const source of ['tab', 'cloud', 'remote', 'poll']) expect(canRedrawScreen({ ...calm, source })).toBe(true);
  });

  it("leaves the player's own actions to their screen (HUD only)", () => {
    expect(canRedrawScreen({ ...calm, source: 'local' })).toBe(false);
  });

  it('never interrupts an animation, a window, typing or the sign-in screen', () => {
    for (const k of ['opening', 'walkout', 'modal', 'typing', 'locked'])
      expect(canRedrawScreen({ ...calm, source: 'tab', [k]: true })).toBe(false);
  });
});

describe('coalesce', () => {
  it('runs once per burst and keeps an outside source', () => {
    const runs = [];
    let queued = null;
    const f = coalesce(
      (d) => runs.push(d.source),
      (cb) => (queued = cb)
    );
    f({ source: 'local' });
    f({ source: 'local' });
    f({ source: 'tab' });
    f({ source: 'local' });
    queued();
    expect(runs).toEqual(['tab']);
    f({ source: 'local' });
    queued();
    expect(runs).toEqual(['tab', 'local']);
  });
});

describe('save events', () => {
  it('SM.persist() announces a local change', async () => {
    const { SM } = await import('./setup.js');
    const { on } = await import('../src/core/bus.js');
    const seen = [];
    const off = on('state:changed', (d) => seen.push(d.source));
    SM.save = SM.defaultSave();
    SM.persist();
    SM.replaceSave(SM.defaultSave(), { source: 'tab' });
    off();
    expect(seen).toEqual(['local', 'tab']);
  });
});

describe('two tabs', () => {
  it('keeps this tab’s save while a booster opens here or changes are not written yet', () => {
    expect(keepMine({ pending: false, opening: true, walkout: false })).toBe(true);
    expect(keepMine({ pending: false, opening: false, walkout: true })).toBe(true);
    expect(keepMine({ pending: true, opening: false, walkout: false })).toBe(true);
    expect(keepMine({ pending: false, opening: false, walkout: false })).toBe(false);
  });
});
