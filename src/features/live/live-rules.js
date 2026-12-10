/* When the game may redraw by itself (no DOM, tested in tests/live.test.js). */

/* Changes made by the player on this screen already redraw it; only changes coming from elsewhere
   (another tab, the cloud save, other players) redraw the current screen by themselves.
   Never in the middle of something: booster opening, walkout, an open window, typing, sign-in screen. */
export function canRedrawScreen({ source, opening, walkout, modal, typing, locked }) {
  if (locked || opening || walkout || modal || typing) return false;
  return source !== 'local';
}

/* Another tab wrote the save: this tab keeps its own (and writes it at once) while the player is opening a
   booster here or has changes not written yet, so cards just drawn are never replaced by an older copy. */
export function keepMine({ pending, opening, walkout }) {
  return !!(pending || opening || walkout);
}

/* Groups bursts of changes (several SM.persist() in one action, a flood of realtime events) into one call. */
export function coalesce(run, schedule) {
  let pending = null;
  return (detail) => {
    if (pending) {
      if (detail && detail.source !== 'local') pending.source = detail.source;
      return;
    }
    pending = { ...(detail || {}) };
    schedule(() => {
      const d = pending;
      pending = null;
      run(d);
    });
  };
}
