/* Account form rules (no screen, tested in tests/account.test.js). */
export const PSEUDO_RE = /^[A-Za-z0-9_-]{3,20}$/;
export const PASSWORD_MIN = 8;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const checkEmail = (email) => (EMAIL_RE.test(String(email || '').trim()) ? '' : 'Adresse e-mail invalide.');

export const checkPassword = (password) => {
  const p = String(password || '');
  if (p.length < PASSWORD_MIN) return `Mot de passe : ${PASSWORD_MIN} caractères minimum.`;
  if (!/[A-Za-z]/.test(p) || !/[0-9]/.test(p)) return 'Mot de passe : au moins une lettre et un chiffre.';
  return '';
};

/* Returns the first problem with the sign-up form, or '' when it can be sent. */
export function checkSignup({ pseudo, email, password, age, terms, captcha, captchaNeeded }) {
  if (!PSEUDO_RE.test(String(pseudo || '').trim())) return 'Pseudo : 3 à 20 caractères, lettres, chiffres, « _ » ou « - ».';
  const e = checkEmail(email) || checkPassword(password);
  if (e) return e;
  if (!age) return "Coche la case d'âge (15 ans ou plus, ou accord d'un parent).";
  if (!terms) return "Accepte les conditions d'utilisation et les règles de la communauté.";
  if (captchaNeeded && !captcha) return 'Termine la vérification anti-robot.';
  return '';
}

/* Turns Supabase error messages into French. */
const ERRORS = [
  [/invalid login credentials/i, 'E-mail ou mot de passe incorrect.'],
  [/email not confirmed/i, "Confirme d'abord ton e-mail : clique sur le lien reçu (pense aux indésirables)."],
  [
    /already registered|already been registered|user already exists/i,
    'Un compte existe déjà avec cet e-mail. Connecte-toi, ou utilise « Mot de passe oublié ».',
  ],
  [/link is invalid|has expired|otp_expired/i, 'Ce lien a expiré ou a déjà servi. Demande-en un nouveau.'],
  [/captcha/i, 'La vérification anti-robot a échoué. Réessaie.'],
  [/rate limit|too many|security purposes/i, 'Trop de tentatives. Attends un peu avant de réessayer.'],
  [/password.*(short|weak|at least)/i, 'Mot de passe trop faible.'],
  [/same.*password|different from the old/i, "Choisis un mot de passe différent de l'ancien."],
  [/failed to fetch|networkerror|load failed/i, 'Serveur injoignable. Vérifie ta connexion internet.'],
];
export const authError = (msg) => {
  const hit = ERRORS.find(([re]) => re.test(String(msg || '')));
  return hit ? hit[1] : String(msg || 'Erreur inconnue.');
};

/* The delete-account button unlocks only once the player has typed their pseudo (case and spaces ignored). */
export const deleteConfirmed = (typed, pseudo) =>
  !!pseudo &&
  String(typed || '')
    .trim()
    .toLowerCase() === String(pseudo).trim().toLowerCase();
