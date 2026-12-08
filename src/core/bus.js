/* Tiny event bus (no DOM). 'state:changed' is emitted by SM.persist() and SM.replaceSave();
   features/live redraws the HUD and the current screen from it. */
const listeners = new Map();

export const on = (type, f) => {
  if (!listeners.has(type)) listeners.set(type, new Set());
  listeners.get(type).add(f);
  return () => listeners.get(type).delete(f);
};

export const emit = (type, detail = {}) => {
  (listeners.get(type) || []).forEach((f) => {
    try {
      f(detail);
    } catch (e) {
      console.error(e);
    }
  });
};
