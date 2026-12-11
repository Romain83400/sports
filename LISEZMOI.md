# SportsMasters v9.8

Jeu de collection de cartes sportives (web app installable / PWA), 1 809 cartes, 48 sports.

## Lancer

Il faut [Node.js](https://nodejs.org) 20 ou plus.

```bash
npm install        # une seule fois
npm run dev        # serveur de développement : ouvre l'adresse affichée (ajoute ?nosplash pour sauter l'accueil)
npm test           # tests (tirages, collection, sauvegarde)
npm run lint       # vérification du code (ESLint)
npm run format     # mise en forme (Prettier)
npm run check      # tout d'un coup : lint + format + tests + build
```

- Les photos des athlètes se chargent depuis Wikipédia / Wikimedia Commons (connexion internet nécessaire). Dans l'aperçu Claude, elles sont bloquées : les cartes affichent les silhouettes stylisées.

## Construire et mettre en ligne

- **En ligne pour tout le monde : https://romain83400.github.io/sports/** — aucune installation, il suffit d'ouvrir le lien.
- Chaque push sur `main` reconstruit et republie le site automatiquement (`.github/workflows/deploy.yml`, GitHub Pages). Réglage à faire une seule fois sur GitHub : Settings → Pages → Source : « GitHub Actions ».
- `npm run build` crée le dossier `dist/` : c'est lui qu'on héberge en HTTPS (Netlify Drop : glisser `dist/` sur https://app.netlify.com/drop ; ou GitHub Pages, Vercel…). Ouvrir l'URL sur le téléphone puis « Ajouter à l'écran d'accueil ».
- Le service worker `sw.js` est généré au build avec la liste exacte des fichiers : le jeu marche hors ligne après la première visite, et chaque nouvelle version remplace l'ancienne automatiquement.
- `npm run preview` sert `dist/` en local pour vérifier le build.
- **Version un seul fichier** : `npm run build:single` crée `dist-single/index.html`, tout le jeu dans un fichier qui s'ouvre d'un double-clic (comme l'ancien `sportsmasters.html`). C'est un résultat de build : on ne le modifie jamais à la main.

## Raretés

Commune, Peu commune, Rare, Épique, Légendaire, Mythique, puis les cartes spéciales : Pépite (jeunes talents), Moment de légende (photo de l'exploit), Rivalité (deux légendes face à face), Icône.

## Finitions

Holo, Glace brisée, Réfracteur, Or (numérotée /50), Galaxie, Prisme, Autographe (signature dorée), Matière noire (exemplaire unique 1/1). On peut améliorer une finition avec des éclats dans la fiche de la carte.

## Photos

- Uniquement des photos sous licence libre de Wikimedia Commons (CC0, domaine public, CC BY, CC BY-SA). Jamais de photos d'agences (Getty, AFP, Reuters…), de captures de sites de presse ni d'images générées.
- Photos d'action (v9.6) : `src/data/action-photos/` (un fichier par sport, plus `moment.js`) donne pour chaque carte les meilleures photos de l'athlète **en action dans son sport**, avec auteur et licence. Le fichier est préparé à l'avance par `scripts/find-action-photos.mjs` (voir plus bas) et chargé à part : le jeu ne télécharge le fichier d'un sport que quand une carte de ce sport s'affiche (le service worker ne les précharge pas). Une liste vide veut dire « aucune photo libre correcte » : la carte garde sa silhouette dessinée plutôt qu'une mauvaise photo.
- Crédit : la fiche d'une carte affiche « Photo : Auteur — Licence » avec un lien vers la page Commons (obligatoire pour CC BY et CC BY-SA).
- Recherche automatique en dernier recours (cartes absentes du fichier) : Wikipédia (en, puis fr), puis Commons, fichiers de Commons uniquement. Mise en cache dans le navigateur (clé `sm7_photos5`).
- Priorités : ta photo (« Ma photo » ou choix dans « Autre photo ») et ton recadrage manuel passent toujours avant le reste.
- Moments : `src/data/moment-photos.js` donne pour chaque moment des fichiers Commons précis et les catégories de l'événement ; le jeu y prend la photo où figure l'athlète. Les photos de presse (AFP, Getty) sont protégées : quand l'instant n'existe pas en photo libre, on prend la plus proche.
- Fiche d'une carte possédée : « Autre photo » (choix parmi les photos trouvées), « Recadrer » (glisser + zoom), « Ma photo » (image de l'appareil, gardée dans le navigateur). Réglages → « Recharger toutes les photos ».

## Structure du code

`index.html` est une simple coquille ; tout le jeu est dans `src/`, en modules ES chargés par `src/main.js`.

```
src/
  main.js              point d'entrée : importe tout, dans l'ordre
  core/                logique sans écran
    sm.js              espace partagé SM (remplace l'ancien window.SM)
    utils.js           utilitaires (U)
    rarity.js          raretés et finitions
    cards.js           construction des cartes (athlètes choisis à la main + importés de Wikidata), éditions limitées
    save.js            sauvegarde, migration, XP et niveaux
    collection.js      retrait d'exemplaires
    audio.js, fx.js    sons synthétiques, particules
  data/                données pures : sports, athlètes (Nom|PAYS|NOTE), Moments, Icônes, Pépites, Rivalités, photos d'action et des Moments
    athletes/          athlètes importés de Wikidata, un fichier par sport (générés, ne pas modifier à la main)
  ui/                  briques d'interface : ui.js (onglets, modales, toasts), rendu des cartes, visuels des boosters,
                       inclinaison 3D, écran d'accueil, transitions, plein écran, badges
  features/            un dossier par partie du jeu
    packs/             boosters, taux, garanties, scène d'ouverture, walkout
    shop/              boutique
    collection/        collection, fiche carte, recadrage, dos des cartes, album
    quests/            quêtes, succès, récompense du jour, écran Défis
    play/              écran Jouer, Arène, Plus ou Moins, Qui suis-je, Roue
    draft/             Draft du jour : tirage du jour, score, classement (règles pures dans draft-rules.js)
    forge/             forge et marché local
    seasons/           saisons et passe
    league/            ligue
    online/            Supabase : compte, sauvegarde cloud, classement, échanges, marché, duels
    photos/            photos Commons, score des photos d'action, crédits, recadrage visage, atelier photos
    settings/          réglages, import/export, mode test
    onboarding/        premier lancement
  styles/              CSS découpé par zone ; index.css les importe dans l'ordre (l'ordre compte)
public/                icônes et manifeste de l'appli (copiés tels quels)
scripts/               outils lancés à la main (import des athlètes, vérification, sélection des photos d'action)
tests/                 tests Vitest
supabase.sql           base de données du jeu en ligne
```

Règles pour que le code reste propre :

- Une fonctionnalité = un module dans `features/`. Pas de nouveau gros fichier, pas de variable globale.
- Les modules partagent leurs fonctions via l'objet `SM` (importé depuis `core/sm.js`) ou par `import`/`export`.
- Certains modules enveloppent une fonction définie avant eux (ex. `card-back.js` enrichit `ui.inspect`) : l'ordre des imports dans `main.js` compte.
- Les données de jeu restent dans `src/data/` et ne dépendent de rien.

Où est passé l'ancien code (v9.3 → v9.4) :

| Avant                                                 | Maintenant                                                                                                                       |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `sportsmasters.html` (430 Ko, copie de tout le reste) | supprimé ; `npm run build:single` le régénère                                                                                    |
| `js/data-*.js`                                        | `src/data/*.js`                                                                                                                  |
| `js/core.js`                                          | `src/core/` (utils, rarity, cards, save, audio, fx) + `src/ui/` (sport-art, card-render, tilt) + `src/features/photos/photos.js` |
| `js/packs.js`                                         | `src/features/packs/` + `src/core/collection.js`                                                                                 |
| `js/packart.js`, `js/v9.js`                           | `src/ui/` (packart, splash, transitions, fullscreen)                                                                             |
| `js/ui.js`                                            | `src/ui/ui.js` + `src/features/shop/` + `src/features/collection/`                                                               |
| `js/modes.js`                                         | `src/features/` (quests, play, forge, settings, photos/workshop, onboarding)                                                     |
| `js/extras.js`                                        | `src/features/` (collection/card-back, collection/album, seasons, league, online, play/play-extras) + `src/ui/badges.js`         |
| `js/faceframe.js`                                     | `src/features/photos/faceframe.js`                                                                                               |
| `js/main.js`                                          | `src/app/init.js`                                                                                                                |
| `css/app.css`                                         | `src/styles/01-base.css` … `11-polish.css`                                                                                       |
| `sw.js`                                               | généré par `vite.config.js` au build                                                                                             |

Sauvegarde dans le navigateur (localStorage, clé `sportsmasters_v7`, format inchangé : les collections existantes sont conservées), export/import dans les réglages. Si une sauvegarde est illisible, une copie est gardée sous `sportsmasters_v7_backup` au lieu d'être écrasée.

## Athlètes : import depuis Wikidata

Les ~1 600 athlètes de `src/data/athletes.js` et `extra.js` sont choisis à la main : leur nom et leur note ne changent jamais. Les autres (≈ 10 000 en tout) viennent de Wikidata, jamais écrits de mémoire, avec un script lancé à la main (jamais pendant le build) :

```
SM_CACHE=D:/sm-cache node scripts/import-athletes.mjs --sports foot,petanque --sample   # essai : classement affiché, rien d'écrit
SM_CACHE=D:/sm-cache node scripts/import-athletes.mjs --all --write --report rapport.md   # tout : écrit src/data/athletes/<sport>.js
node scripts/check-athletes.mjs                                                         # vérifications + tableau par sport
```

- `scripts/import-sports.mjs` : pour chaque sport, les métiers Wikidata (P106) ou le titre (grands maîtres aux échecs), l'objectif, la part de femmes réservée, les filtres propres au sport (clubs pour le foot, équipe pour l'esport…).
- Filtres : humains (Q5), majeurs, au moins une page Wikipédia fr ou en, pays connu ; écartés : condamnés (P1399), personnes connues surtout pour autre chose (écrivain, acteur, politique, scientifique… sauf vraie carrière sportive), entraîneurs jamais internationaux.
- Note (OVR 60-99) : notoriété (nombre de Wikipédias, longueur des articles) + palmarès (médailles olympiques, distinctions, compétitions, sélections) + petit bonus pour les anciens, puis rang en centiles **dans le sport, hommes et femmes séparément**, selon une pyramide fixe : ~1 % à 95+, ~4 % à 90-94, ~15 % à 84-89, ~35 % à 75-83, le reste à 60-74.
- Doublons : par QID, puis par nom normalisé (accents, tirets, initiales, translittérations). Un athlète déjà dans le jeu est relié à une seule personne Wikidata (même titre Wikipédia, sinon même pays). Un homonyme reçoit un id avec suffixe (année de naissance).
- Format d'une ligne : `Nom|PAYS|NOTE|QID|titre Wikipédia anglais|F|année de naissance|suffixe d'id` (les 3 premiers champs comme avant).
- Corrections à la main : `scripts/athletes-overrides.mjs` (par QID : nom affiché, note forcée, exclusion), puis relancer l'import.
- Les réponses de Wikidata sont gardées en cache (`.cache/` ou `SM_CACHE`) : on peut interrompre et relancer.
- Les athlètes importés vont dans un fichier JS à part (`athletes-*.js`), préchargé en parallèle du code.
- Photos des nouveaux athlètes, par lots (chaque lot est ajouté à `src/data/action-photos/`) : `node scripts/find-action-photos.mjs --new --batch 500 --write`.

## Atelier photos

Réglages → « Atelier photos », ou « 🔬 Atelier » dans la fiche d'une carte. Pour une carte (Moment ou athlète), l'atelier montre les photos retenues par le script (★) puis celles trouvées en direct sur Commons, chacune avec son score (🏃 action, 🙂 portrait, ✗ à éviter), son auteur, sa licence et sa taille. On touche la meilleure : elle s'affiche tout de suite sur la carte. Filtres : Moments, athlètes sans photo d'action, tous les athlètes. « Exporter mes choix » donne les lignes à coller dans `src/data/action-photos/<sport>.js` (le sport est le début de l'identifiant de la carte).

### Préparer les photos d'action (à la main, jamais au build)

```
node scripts/find-action-photos.mjs --sample          # échantillon de contrôle, n'écrit rien
node scripts/find-action-photos.mjs --only id1,id2    # quelques cartes
node scripts/find-action-photos.mjs                   # tout : écrit src/data/action-photos/*.js et scripts/photos-a-verifier.md
node scripts/find-action-photos.mjs --new --batch 500 --write   # seulement les cartes sans ligne, par lots (relancer pour continuer)
```

Pour chaque athlète : sa catégorie Commons (via Wikipédia et Wikidata, `SM.WIKI` pour les homonymes), les sous-catégories utiles (« X in 2019 », « X playing… », matchs, tournois), puis une recherche « Nom + sport ». Chaque photo est notée (`src/features/photos/photo-score.js`, testé) : bonus pour les mots d'action (match, dunk, serve, final, vs…), la compétition, le bon sport, le nom dans le titre, une grande taille (≥ 800 px) ; gros malus pour portrait, conférence de presse, interview, cérémonie, costume, autographe, statue, photo d'équipe, et pour une photo prise après la carrière (date de naissance Wikidata). Les réponses de l'API sont gardées dans `.cache/commons/` (ou `PHOTO_CACHE=D:/…`), ce qui permet d'interrompre et de relancer. La liste des cartes à vérifier à la main est dans `scripts/photos-a-verifier.md`.

## Nouveautés v8

- **Dos des cartes** : bouton « Retourner la carte » dans la fiche (stats détaillées, anecdote, résumé Wikipédia chargé en ligne).
- **Album** (Collection → Album) : pages de 12 emplacements par sport + pages Pépites, Moments, Rivalités, Icônes. Chaque page complète donne une récompense.
- **Saisons** (Défis → bannière Saison) : saison de 6 semaines, 30 paliers, piste gratuite + piste Premium (2 500 💎 dans le prototype ; achat réel dans une version commerciale). Toute l'XP compte. Booster de saison thématique.
- **Ligue** (Jouer → Ligue) : équipe de 5 (Capitaine, Attaquant, Défenseur, Stratège, Joker), 7 matchs par semaine, classement, 2 promus / 2 relégués, 6 divisions de Bronze à Élite.
- **En ligne** (Jouer → En ligne) : compte, sauvegarde dans le cloud, classement mondial, échanges entre joueurs.

## Mettre en place le jeu en ligne (Supabase, gratuit)

1. Créer un compte sur https://supabase.com puis un nouveau projet.
2. Menu « SQL Editor » → New query → coller le contenu de `supabase.sql` → Run.
3. Menu « Project Settings → API » : copier l'URL du projet et la clé « anon public ». N'utiliser que cette clé : jamais la clé « service_role », qui contourne toutes les règles de sécurité.
4. **Écrire le serveur dans le site** (les joueurs n'ont alors rien à saisir) : sur GitHub, Settings → Secrets and variables → Actions → onglet **Variables** → créer `SUPABASE_URL` (l'URL) et `SUPABASE_ANON_KEY` (la clé « anon »). Le déploiement les intègre au build. En local, les mettre dans un fichier `.env.local` (jamais commité) : `VITE_SUPABASE_URL=…` et `VITE_SUPABASE_ANON_KEY=…`. Sans ces variables, l'écran En ligne demande l'URL et la clé au joueur, comme avant.
5. **Liens des e-mails** : menu « Authentication → URL Configuration » : Site URL = `https://romain83400.github.io/sports/`, et ajouter la même adresse (plus `http://localhost:5173/` pour les tests) dans « Redirect URLs ». Sinon, les liens de confirmation et de mot de passe oublié ne ramènent pas dans le jeu.
6. **Sécurité (v9.4)** : exécuter aussi la partie « Sécurité (v9.4) » à la fin de `supabase.sql` (même sur une base existante).
7. **Comptes (v9.5)** : exécuter aussi la partie « Comptes (v9.5) » à la fin de `supabase.sql` (pseudos uniques).
8. **Anti-robot (Cloudflare Turnstile, gratuit, conseillé)** : sur https://dash.cloudflare.com → Turnstile → Add widget, domaine `romain83400.github.io` (+ `localhost` pour les tests). Copier la « Secret key » dans Supabase → Authentication → Attack Protection → Enable Captcha protection → Turnstile. Copier la « Site key » dans la variable GitHub `TURNSTILE_SITE_KEY` (en local : `VITE_TURNSTILE_SITE_KEY` dans `.env.local`). Les deux vont ensemble : activer l'un sans l'autre bloque toutes les connexions.
9. **Confirmation des e-mails** : laisser « Confirm email » activé (Authentication → Sign In / Providers → Email). Le joueur clique sur le lien reçu et revient dans le jeu déjà connecté. Les e-mails gratuits de Supabase sont limités à quelques-uns par heure : pour un vrai lancement, brancher un service d'envoi (Authentication → Emails → SMTP Settings, par exemple Brevo ou Resend, gratuits pour démarrer).
10. **Temps réel (v9.5)** : exécuter aussi la partie « Temps réel (v9.5) » à la fin de `supabase.sql` (marché, échanges, classement et duels en direct). Sans elle, le jeu se rafraîchit toutes les 30 s et au retour sur l'appli.

### Mises à jour en direct (v9.5)

- `SM.persist()` émet `state:changed` (`src/core/bus.js`) : le HUD (pièces, éclats, niveau, pastilles) se met à jour après chaque action. Un changement venu d'ailleurs (autre onglet, sauvegarde du compte, autres joueurs) redessine aussi l'écran affiché, jamais pendant une ouverture de booster, une fenêtre ouverte ou une saisie (`src/features/live/`, règles testées).
- Plusieurs onglets ouverts restent synchronisés : sauvegarde, connexion et déconnexion (événement `storage`).
- Supabase Realtime (`src/features/online/realtime.js`, dépendance `@supabase/realtime-js`) : Marché, Échanges, Classement et Duels se redessinent quand un autre joueur agit ; mes ventes et échanges conclus sont encaissés tout de suite. Repli : rafraîchissement toutes les 30 s si Realtime ne répond pas, et au retour sur l'appli.
- Nouvelle version : la page est servie « réseau d'abord » par le service worker, l'appli vérifie les mises à jour au retour et toutes les 30 min, et affiche « Nouvelle version disponible — Mettre à jour » (`src/app/update.js`).

### Comptes (v9.5)

- Inscription : nom d'utilisateur (3 à 20 caractères, lettres, chiffres, `_`, `-`, unique), e-mail, mot de passe (8 caractères minimum, lettres et chiffres), case « au moins 15 ans ou accord d'un parent » (majorité numérique en France), case « conditions d'utilisation et règles de la communauté », vérification anti-robot.
- **Compte obligatoire (v9.5)** : au lancement, tant que le joueur n'est pas connecté, il ne voit que l'écran de connexion (`src/features/auth-gate/`). Une session déjà valide ouvre directement le jeu ; hors connexion, une session déjà enregistrée suffit pour jouer. Déconnexion : retour à cet écran sans recharger.
- Sauvegarde à la connexion (`auth-gate/session-rules.js`, testé) : une progression faite sans compte est rattachée au compte ; si l'appareil et le compte ont chacun une progression, le joueur choisit ; la sauvegarde d'un autre compte n'est jamais envoyée. Le compte propriétaire de la sauvegarde de l'appareil est noté dans `sm8_online` (le format de `sportsmasters_v7` ne change pas).
- Connexion, « Mot de passe oublié ? » (lien par e-mail, puis choix du nouveau mot de passe dans le jeu), confirmation de l'e-mail par lien.
- Pages Conditions d'utilisation, Règles de la communauté et Confidentialité : `src/features/online/legal.js`. **Modèle de départ à relire** (éditeur, contact) avant l'ouverture au public.
- Code : `config.js` (serveur intégré au build), `account-rules.js` (règles des formulaires, testées), `captcha.js` (Turnstile), `auth-screen.js` (formulaires), `auth-links.js` (retour depuis les liens des e-mails).

## Éditions limitées (v8.1)

Chaque saison a sa série « Édition limitée » de 12 cartes (thème de la saison, cadre animé aux couleurs de la saison, bandeau LIMITED numéroté /12, stats +3).
Elles ne s'obtiennent que pendant la saison : booster « Édition limitée » (500 🪙, une carte limitée garantie, vitrine en haut de la boutique) et passe de saison (palier 20 gratuit, paliers 5, 15 et 25 premium). Impossible de les fabriquer. Une fois la saison finie, elles ne peuvent plus jamais être obtenues.

## Nouveautés v9 (direction artistique)

- Boosters redessinés : un style par gamme. Les boosters de sport, de catégorie, Gratuit et Bleu-Blanc-Rouge reprennent l'alu brossé, teinté à leurs couleurs.
- Logo écusson avec le S symétrique dans la barre du haut et comme icône d'appli.
- Icônes dessinées pour la navigation, les pièces, les éclats et les réglages.
- Écran d'accueil avec bouton JOUER (débloque aussi le son).
- Transitions entre onglets dans le sens de la navigation.

## Nouveautés v9.1

- Autographe plus discret, posé au-dessus du cartouche : il ne cache plus la photo.
- Éditions limitées : petite étiquette « LTD 03/12 » en haut à la place du bandeau sur la photo.
- Collection : filtre par finition (Or, Autographe, Galaxie…), avec le nombre de cartes possédées.
- Plein écran : touche la carte dans sa fiche (ou « ⛶ Plein écran »). Touche-la encore pour la retourner.
- Marché en ligne (Jouer > En ligne > Marché) : vends tes doublons contre des pièces, achète ceux des autres. Filtres par nom, rareté, finition et prix. Le marché prend 5 %.
  **À faire une fois sur Supabase** : exécuter la partie « Marché (v9.1) » à la fin de `supabase.sql` (tables `listings`, fonctions `buy_listing` et `claim_sales`).

## Nouveautés v9.2

- Recadrage automatique : à l'affichage d'une photo, le jeu détecte le visage et centre la carte dessus, avec un zoom si l'athlète est petit sur la photo. Le résultat est mémorisé. Ton recadrage manuel reste prioritaire, et le bouton « ↺ Auto » du recadrage revient au cadrage automatique. Désactivable dans les réglages.
- Duels en ligne (Jouer > En ligne > Duels) : ton équipe de Ligue affronte celle d'un vrai joueur, même hors ligne. Cote de duel (système Elo), 5 duels récompensés par jour. Rien à changer sur Supabase.

## Nouveautés v9.3

- Finitions (Or, Matière noire, Autographe…) : plus de numéro de série, juste le nom, rangé sur le filet au-dessus des stats. Plus rien ne recouvre la photo.

## Nouveautés v9.4 (refonte du code)

- Le code est découpé en 51 modules (Vite + modules ES) au lieu d'un fichier HTML de 430 Ko. Le jeu est strictement le même : un test automatique joue le même scénario sur l'ancienne et la nouvelle version et obtient les mêmes écrans et la même sauvegarde.
- Tests automatiques (Vitest) : contenu et garanties des boosters, compteurs de pitié, taux des raretés et finitions, collection, sauvegarde.
- ESLint + Prettier ; intégration continue GitHub (lint, tests, build) à chaque push.
- Jeu en ligne plus sûr : les données des autres joueurs sont filtrées avant affichage, et `supabase.sql` gagne une partie « Sécurité ».
- Accessibilité : Échap ferme les fenêtres, contour visible au clavier, onglet actif annoncé, effets réduits par défaut si le téléphone le demande.
- Une sauvegarde illisible n'est plus écrasée : une copie est conservée.

## Nouveautés v9.5

- Compte obligatoire pour jouer, avec pseudo unique, mot de passe oublié et confirmation de l'e-mail (détails : « Comptes (v9.5) » plus haut).
- Mises à jour en direct : Marché, Échanges, Classement et Duels se redessinent quand un autre joueur agit, et plusieurs onglets restent synchronisés (détails : « Mises à jour en direct (v9.5) »).
  **À faire une fois sur Supabase** : exécuter les parties « Comptes (v9.5) » et « Temps réel (v9.5) » à la fin de `supabase.sql`.

## Nouveautés v9.6

- Photos d'action : les cartes montrent l'athlète en action dans son sport, avec le crédit de la photo (détails : section « Photos »).
- Démarrage plus rapide, délais et nouvelles tentatives sur le réseau, synchronisation du compte plus économe.

## Nouveautés v9.8

- Nouveau mode **Draft du jour** (Jouer) : garde 1 carte sur 3, onze fois, pour bâtir une équipe. Même tirage pour tout le monde chaque jour, liens bonus (même pays +3 par paire, même sport +2 par paire), score comparé au score parfait du jour et classement entre joueurs (partie « Draft du jour » de supabase.sql à lancer une fois).

## Nouveautés v9.7

- Nouvelle interface « Nocturne » : un stade le soir, titres en Big Shoulders Display, l'or réservé aux actions.
- Appli plus fluide sur téléphone : animations allégées, plus de flou d'arrière-plan.
- Photos d'action rangées dans un fichier par sport, chargé seulement quand il sert : premier chargement plus léger.
- Ouverture des boosters : tirer l'écran vers le bas ne recharge plus la page.
