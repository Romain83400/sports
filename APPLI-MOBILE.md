# SportsMasters sur Google Play et l'App Store

Le jeu des stores est le même code que le site, emballé avec [Capacitor](https://capacitorjs.com) :
les fichiers du jeu sont dans l'appli (il démarre sans réseau), et l'appli ajoute ce que le site ne sait pas faire
(retour haptique, bouton retour d'Android, rappel quotidien par notification). Code : `src/features/native/`,
projets natifs : `android/` et `ios/`, réglages : `capacitor.config.json`.

Les applis sont construites par GitHub (Actions → **Appli mobile**), pas besoin de Mac ni d'Android Studio.

## Essayer l'appli Android tout de suite

1. GitHub → onglet **Actions** → **Appli mobile** → la dernière exécution réussie.
2. En bas, **Artifacts** → `android-apk` → décompresser → `app-debug.apk`.
3. L'envoyer sur un téléphone Android et l'ouvrir (accepter « installer des applis inconnues »).

## À faire une seule fois (propriétaire du dépôt et du serveur)

### Serveur Supabase

- SQL Editor : exécuter les parties **Suppression de compte (v9.9)** et **Signalements (v9.9)** de `supabase.sql`.
- Authentication → URL Configuration → Redirect URLs : l'adresse du site doit y être (les e-mails de
  confirmation ouverts depuis l'appli renvoient vers le site).
- Les signalements arrivent dans Table Editor → `reports` (à regarder régulièrement : Apple demande
  qu'on agisse sur les signalements).

### Cloudflare Turnstile

Dans le widget Turnstile, ajouter le nom d'hôte **`localhost`** (c'est l'adresse interne de l'appli).
À vérifier sur un vrai téléphone : créer un compte depuis l'appli.

### Google Play

1. Créer le compte développeur (25 $, une fois) sur [play.google.com/console](https://play.google.com/console),
   vérification d'identité comprise.
2. Créer la **clé d'envoi** (une seule fois, à garder précieusement avec son mot de passe) :
   ```
   keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
   ```
3. GitHub → Settings → Secrets and variables → Actions → **Secrets** :
   - `ANDROID_KEYSTORE_BASE64` : le fichier en base64 (`base64 -w0 upload.jks`, sur Mac `base64 -i upload.jks`)
   - `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`upload`), `ANDROID_KEY_PASSWORD`
4. Relancer **Appli mobile** : l'artifact `android-aab` est le fichier à envoyer dans la Play Console.
5. Dans la Play Console, garder « Play App Signing » (Google garde la clé finale, la clé d'envoi peut être remplacée si elle est perdue).
6. Compte personnel récent : **test fermé avec au moins 12 testeurs pendant 14 jours** avant de pouvoir publier.

### App Store

1. Adhérer à l'Apple Developer Program (99 $/an).
2. App Store Connect → Apps → **+** → identifiant de l'appli **`fr.sportsmasters.app`**.
3. App Store Connect → Utilisateurs et accès → Intégrations → **Clés API App Store Connect** → créer une clé
   avec le rôle « App Manager », télécharger le fichier `.p8` (une seule fois possible).
4. GitHub → Secrets :
   - `APPSTORE_KEY_ID`, `APPSTORE_ISSUER_ID` (affichés sur la page des clés)
   - `APPSTORE_KEY_P8_BASE64` : le fichier `.p8` en base64
   - `APPLE_TEAM_ID` : Membership → Team ID
5. Actions → **Appli mobile** → Run workflow → cocher « Envoyer la version iPhone sur TestFlight ».

## Chaque nouvelle version

1. Monter `version` dans `package.json` (c'est aussi le numéro affiché dans les stores).
2. Fusionner sur `main` : le site se met à jour tout seul ; l'appli Android est construite.
3. Envoyer le `.aab` dans la Play Console, et lancer l'envoi TestFlight pour l'iPhone, puis soumettre aux vérifications.

## Pour la validation des stores

- **Compte de démonstration** : Apple et Google exigent un compte de test (e-mail + mot de passe) pour se connecter,
  car le jeu demande un compte. Créer un compte dédié avec une collection fournie.
- **Note au vérificateur Apple** (pourquoi un compte) : la collection est sauvegardée en ligne et suit le joueur
  sur tous ses appareils ; le marché, les échanges, les duels et les classements se jouent entre joueurs.
- **Suppression de compte** : dans le jeu (En ligne → Compte → Supprimer mon compte) et page web
  `supprimer-compte.html` du site (lien demandé par Google).
- **Contenu des joueurs** : appui sur un pseudo → signaler ou bloquer.
- Pas d'achat en argent réel.

## Développement

- `npm run build && npx cap sync` copie le jeu dans les projets natifs (Node 24 demandé par Capacitor).
- `npx cap open android` / `npx cap open ios` ouvre Android Studio / Xcode pour tester sur un téléphone branché.
- Icônes et écran de lancement : sources dans `assets/`, régénérées avec `npx @capacitor/assets generate`
  (puis annuler ses changements dans `public/`, le site garde ses propres icônes).
