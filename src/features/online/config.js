/* Server settings written into the site at build time, so players have nothing to type.
   Set them as environment variables when building (see LISEZMOI.md, « Mettre en place le jeu en ligne ») :
     VITE_SUPABASE_URL        https://xxxx.supabase.co
     VITE_SUPABASE_ANON_KEY   the « anon public » key (never the service_role key)
     VITE_TURNSTILE_SITE_KEY  Cloudflare Turnstile site key (anti-robot check), optional
   Without them, the game falls back to the old screen where a player pastes the URL and key. */
const env = import.meta.env || {};
const clean = (v) => (typeof v === 'string' ? v.trim() : '');

export const BUILT_IN = {
  url: clean(env.VITE_SUPABASE_URL).replace(/\/$/, ''),
  key: clean(env.VITE_SUPABASE_ANON_KEY),
  captcha: clean(env.VITE_TURNSTILE_SITE_KEY),
};
export const hasBuiltInServer = () => /^https:\/\//.test(BUILT_IN.url) && BUILT_IN.key.length >= 20;
