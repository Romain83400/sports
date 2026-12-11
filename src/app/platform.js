/* Where the game runs: in a browser (site / PWA) or inside the store app (Capacitor, see capacitor.config.json).
   Capacitor puts window.Capacitor in the app's web view; nothing of it is loaded on the site. */
export const isNative = () => {
  const C = typeof window !== 'undefined' && window.Capacitor;
  return !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform());
};
export const nativePlatform = () => (isNative() ? window.Capacitor.getPlatform() : 'web'); // 'android' | 'ios' | 'web'

/* Address of the public site. In the app, links in e-mails (confirmation, new password) must open the site,
   since the app's own address (https://localhost) means nothing outside the phone. */
const env = import.meta.env || {};
export const WEB_URL = (typeof env.VITE_WEB_URL === 'string' && env.VITE_WEB_URL.trim()) || 'https://romain83400.github.io/sports/';
