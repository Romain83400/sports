/* Store-app rules (no screen, tested in tests/native.test.js). */

/* Turns a navigator.vibrate pattern (ms, or a list) into a haptic strength: Light, Medium or Heavy. */
export function hapticFor(p) {
  if (Array.isArray(p)) return p.length > 1 ? 'Heavy' : hapticFor(p[0]);
  const ms = Number(p) || 0;
  if (ms >= 35) return 'Heavy';
  if (ms >= 20) return 'Medium';
  return 'Light';
}

export const REMINDER = {
  id: 1001,
  hour: 18,
  title: '🎁 Ton cadeau du jour t’attend',
  body: 'Tes boosters gratuits sont rechargés : viens les ouvrir !',
};

/* On by default; the player can switch it off in Réglages. */
export const reminderOn = (save) => !!save && !!save.settings && save.settings.reminder !== false;
