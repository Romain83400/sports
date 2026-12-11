# Mise en ligne : à faire une fois (propriétaire du dépôt)

Le code est prêt. Ces réglages se font sur les sites de GitHub et de Supabase, avec le compte **Romain83400** (sur ordinateur : l'appli mobile GitHub n'a pas les paramètres). Cocher au fur et à mesure.

Détails de chaque étape : [LISEZMOI.md](LISEZMOI.md), section « Mettre en place le jeu en ligne ».

## Site

- [x] **Rendre le dépôt public** : [Settings → General](https://github.com/Romain83400/sports/settings), tout en bas, Danger Zone → Change repository visibility → Change to public. (GitHub Pages n'est gratuit que pour les dépôts publics.)
- [x] **Activer Pages** : [Settings → Pages](https://github.com/Romain83400/sports/settings/pages) → Source : **GitHub Actions**.

## Comptes joueurs (Supabase)

- [ ] **Variables du build** : [Settings → Secrets and variables → Actions](https://github.com/Romain83400/sports/settings/variables/actions) → onglet **Variables** → New repository variable :
  - `SUPABASE_URL` : l'URL du projet (Supabase → Project Settings → API), du type `https://xxxx.supabase.co`
  - `SUPABASE_ANON_KEY` : la clé **anon public** (jamais la clé `service_role`)
- [ ] **Base de données** : Supabase → SQL Editor → New query → coller la partie « Comptes (v9.5) » de la fin de [supabase.sql](supabase.sql) → Run. (Si la base est neuve : coller tout le fichier.)
- [ ] **Temps réel** : Supabase → SQL Editor → coller la partie « Temps réel (v9.5) » de la fin de [supabase.sql](supabase.sql) → Run (marché, échanges, classement et duels en direct).
- [ ] **Draft du jour** : Supabase → SQL Editor → coller la partie « Draft du jour (v9.8) » de la fin de [supabase.sql](supabase.sql) → Run (classement du draft entre joueurs ; sans elle, le draft marche mais sans classement).
- [ ] **Liens des e-mails** : Supabase → Authentication → URL Configuration :
  - Site URL : `https://romain83400.github.io/sports/`
  - Redirect URLs : ajouter `https://romain83400.github.io/sports/` et `http://localhost:5173/`
- [ ] **Confirmation des e-mails** : laisser « Confirm email » activé (Authentication → Sign In / Providers → Email).

## Publier

- [x] [Actions → Deploy to GitHub Pages](https://github.com/Romain83400/sports/actions/workflows/deploy.yml) → **Run workflow**. Ensuite, chaque push sur `main` republie tout seul.
- [ ] Ouvrir **https://romain83400.github.io/sports/** → Jouer → En ligne → créer un compte pour vérifier (e-mail de confirmation, connexion, mot de passe oublié).

## Avant d'ouvrir au public

- [ ] Relire les pages légales (Conditions d'utilisation, Règles, Confidentialité) dans [src/features/online/legal.js](src/features/online/legal.js) : contact, éditeur.
- [ ] **Anti-robot (conseillé)** : sur [dash.cloudflare.com](https://dash.cloudflare.com) → Turnstile → Add widget, domaine `romain83400.github.io`. Puis, **les deux en même temps** (l'un sans l'autre bloque toutes les connexions) :
  - la « Secret key » dans Supabase → Authentication → Attack Protection → Enable Captcha protection → Turnstile ;
  - la « Site key » dans la variable GitHub `TURNSTILE_SITE_KEY`, puis relancer le déploiement.
- [ ] **E-mails** : les e-mails gratuits de Supabase sont limités à quelques-uns par heure. Brancher un service d'envoi (Supabase → Authentication → Emails → SMTP Settings ; Brevo ou Resend, gratuits pour démarrer).
