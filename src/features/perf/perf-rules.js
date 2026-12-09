/* Règles du mode allégé (sans DOM, testées dans tests/perf.test.js). */

// Intervalles entre deux images (ms) pendant une animation ou un défilement : l'appareil ne suit pas quand
// il tient en moyenne moins de 25 images par seconde (plus de 40 ms par image). La moyenne, et non la médiane,
// compte les saccades : beaucoup d'images rapides entre de longs blocages restent une animation qui accroche.
// Les écarts de plus d'une seconde (onglet caché, pause) ne comptent pas.
export function tooSlow(intervals, minFrames = 40) {
  const v = intervals.filter((d) => d > 0 && d < 1000);
  if (v.length < minFrames) return false;
  return v.reduce((a, b) => a + b, 0) / v.length > 40;
}

// Appareil très modeste d'après ce que le navigateur annonce (absent sur certains navigateurs : on ne suppose rien).
export function weakDevice(nav = {}) {
  return (nav.deviceMemory > 0 && nav.deviceMemory <= 2) || (nav.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 2);
}

// Mode allégé : choix du joueur (« Effets réduits »), demande du système, appareil modeste ou trop lent mesuré.
export function liteMode({ reduceFx = false, reducedMotion = false, weak = false, measuredSlow = false } = {}) {
  return !!(reduceFx || reducedMotion || weak || measuredSlow);
}
