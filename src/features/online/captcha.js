/* Cloudflare Turnstile (anti-robot check) for the account forms.
   Only loaded when a site key is built in (VITE_TURNSTILE_SITE_KEY); the same check must be
   switched on in Supabase (Authentication → Attack Protection), which verifies each token. */
import { BUILT_IN } from './config.js';

let loading = null;
const load = () => {
  if (loading) return loading;
  loading = new Promise((ok, ko) => {
    if (window.turnstile) return ok(window.turnstile);
    const sc = document.createElement('script');
    sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    sc.async = true;
    sc.onload = () => ok(window.turnstile);
    sc.onerror = () => {
      loading = null;
      ko(new Error('Vérification anti-robot indisponible. Vérifie ta connexion.'));
    };
    document.head.appendChild(sc);
  });
  return loading;
};

export const captchaNeeded = () => !!BUILT_IN.captcha;

/* Draws the check in `box`. Returns { token(), reset() }: a token can be used only once. */
export function mountCaptcha(box) {
  let token = '';
  let id = null;
  const api = { token: () => token, reset: () => {} };
  if (!box || !captchaNeeded()) return api;
  load()
    .then((ts) => {
      if (!box.isConnected) return;
      id = ts.render(box, {
        sitekey: BUILT_IN.captcha,
        language: 'fr',
        theme: 'dark',
        callback: (t) => (token = t),
        'expired-callback': () => (token = ''),
        'error-callback': () => (token = ''),
      });
      api.reset = () => {
        token = '';
        if (box.isConnected) ts.reset(id);
      };
    })
    .catch((e) => (box.textContent = e.message));
  return api;
}
