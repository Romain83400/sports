# SportsMasters v9.3

Jeu de collection de cartes sportives (web app installable / PWA), 1 809 cartes, 48 sports.

## Lancer

- Le plus simple : double-cliquer sur `sportsmasters.html` (un seul fichier, tout est dedans). Les photos des athlètes se chargent automatiquement depuis Wikipédia / Wikimedia Commons (connexion internet nécessaire).
- Installable sur mobile : héberger ce dossier en HTTPS (Netlify Drop, GitHub Pages, Vercel…), ouvrir l'URL sur le téléphone puis « Ajouter à l'écran d'accueil ». Le service worker (`sw.js`) le rend jouable hors ligne.
- Dans l'aperçu Claude, les photos sont bloquées : les cartes affichent alors les silhouettes stylisées.

## Raretés

Commune, Peu commune, Rare, Épique, Légendaire, Mythique, puis les cartes spéciales : Pépite (jeunes talents), Moment de légende (photo de l'exploit), Rivalité (deux légendes face à face), Icône.

## Finitions

Holo, Glace brisée, Réfracteur, Or (numérotée /50), Galaxie, Prisme, Autographe (signature dorée), Matière noire (exemplaire unique 1/1). On peut améliorer une finition avec des éclats dans la fiche de la carte.

## Photos

- Recherche automatique : Wikipédia (en, puis fr), puis Commons. Mise en cache dans le navigateur.
- Moments : `js/data-moments-photos.js` donne pour chaque moment des fichiers Commons précis et les catégories de l'événement ; le jeu y prend la photo où figure l'athlète. Les photos de presse (AFP, Getty) sont protégées : quand l'instant n'existe pas en photo libre, on prend la plus proche.
- Fiche d'une carte possédée : « Autre photo » (choix parmi les photos trouvées), « Recadrer » (glisser + zoom), « Ma photo » (image de l'appareil, gardée dans le navigateur). Réglages → « Recharger toutes les photos ».

## Structure

- `js/data-sports.js` : sports, catégories, pays
- `js/data-athletes.js` + `js/data-extra.js` : athlètes (`Nom|PAYS|NOTE`), Moments supplémentaires, Rivalités, Pépites, titres Wikipédia
- `js/data-specials.js` : Moments de légende + Icônes
- `js/core.js` : raretés, finitions, sauvegarde, sons, effets, rendu des cartes, photos
- `js/packs.js` : boosters, taux, garanties, ouverture, walkout
- `js/packart.js` : visuels des boosters, un style par gamme (Classique alu brossé, Premium holo, Légendes stade de nuit, Prestige noir et or, Édition limitée aux couleurs de la saison)
- `js/faceframe.js` : recadrage automatique des photos sur le visage (détecteur face-api chargé à la demande depuis jsDelivr)
- `js/v9.js` : écran d'accueil et transitions entre onglets (ajoute `?nosplash` à l'adresse pour le sauter)
- `js/ui.js`, `js/modes.js` : écrans, modes de jeu, réglages, mode test (forcer rareté et finition)
- `css/app.css` : tout le style

Sauvegarde dans le navigateur (localStorage, clé `sportsmasters_v7`), export/import dans les réglages.

## Atelier photos

Réglages → « Atelier photos des Moments » : pour chaque Moment, choisir la bonne photo parmi ~30 trouvées sur Commons (ou faire sa propre recherche). « Exporter mes choix » donne une liste `Titre|Fichier` à intégrer dans `js/data-moments-photos.js` (champ `f`).

## Nouveautés v8

- **Dos des cartes** : bouton « Retourner la carte » dans la fiche (stats détaillées, anecdote, résumé Wikipédia chargé en ligne).
- **Album** (Collection → Album) : pages de 12 emplacements par sport + pages Pépites, Moments, Rivalités, Icônes. Chaque page complète donne une récompense.
- **Saisons** (Défis → bannière Saison) : saison de 6 semaines, 30 paliers, piste gratuite + piste Premium (2 500 💎 dans le prototype ; achat réel dans une version commerciale). Toute l'XP compte. Booster de saison thématique.
- **Ligue** (Jouer → Ligue) : équipe de 5 (Capitaine, Attaquant, Défenseur, Stratège, Joker), 7 matchs par semaine, classement, 2 promus / 2 relégués, 6 divisions de Bronze à Élite.
- **En ligne** (Jouer → En ligne) : compte, sauvegarde dans le cloud, classement mondial, échanges entre joueurs.

## Mettre en place le jeu en ligne (Supabase, gratuit)

1. Créer un compte sur https://supabase.com puis un nouveau projet.
2. Menu « SQL Editor » → New query → coller le contenu de `supabase.sql` → Run.
3. Menu « Authentication → Sign In / Providers → Email » : pour les tests, désactiver « Confirm email » (sinon chaque joueur doit cliquer le lien reçu avant de se connecter).
4. Menu « Project Settings → API » : copier l'URL du projet et la clé « anon public ».
5. Dans le jeu : Jouer → En ligne → coller l'URL et la clé → Enregistrer. Puis créer son compte.
   Pour une vraie mise en ligne, l'URL et la clé peuvent être écrites une fois pour toutes dans le code (`js/extras.js`, objet `cfg`) pour que les joueurs n'aient rien à saisir.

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
