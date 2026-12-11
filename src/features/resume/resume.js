/* Reprise après un rechargement inattendu.
   Le navigateur d'un téléphone recharge parfois la page sans qu'on le demande (geste « tirer pour rafraîchir »,
   onglet vidé faute de mémoire, appli rouverte après un long moment en arrière-plan). Avant, on repartait alors
   sur l'écran d'accueil puis la boutique. Maintenant, dans le même onglet, le jeu revient directement sur l'écran
   où l'on était, sans l'écran d'accueil. Les cartes d'un booster sont déjà dans la sauvegarde dès l'ouverture :
   rien n'est perdu.
   L'écran est gardé dans sessionStorage : il disparaît quand l'onglet ou l'appli est fermé, donc un vrai
   nouveau lancement montre toujours l'écran d'accueil. */
import { SM } from '../../core/sm.js';
import { ui } from '../../ui/ui.js';
import { diag, diagEntries } from '../../app/diag.js';
import { interruptedOpening, readResume, RESUME_KEY } from './resume-rules.js';

const TABS = ['shop', 'coll', 'play', 'quests', 'forge'];

function remember(tab) {
  try {
    const sub = ui.sub[tab];
    sessionStorage.setItem(RESUME_KEY, JSON.stringify({ tab, sub: sub === undefined ? null : sub, at: Date.now() }));
  } catch (e) {
    /* sous-état non enregistrable ou stockage plein : on garde au moins l'onglet */
    try {
      sessionStorage.setItem(RESUME_KEY, JSON.stringify({ tab, sub: null, at: Date.now() }));
    } catch (e2) {}
  }
}

// Chaque affichage d'écran (changement d'onglet avec ui.go, ou de sous-écran : un sport, une page…) passe par
// ui.render : on y note l'écran affiché.
const render = ui.render;
ui.render = (...a) => {
  const r = render(...a);
  remember(ui.current());
  return r;
};

/* Écran à rouvrir au démarrage : { tab, sub } ou null (premier lancement de l'onglet). */
SM.resumeTarget = () => {
  const r = readResume(sessionStorage.getItem.bind(sessionStorage), TABS);
  if (r) {
    diag('resume', { tab: r.tab });
    // les cartes du booster interrompu sont déjà dans la collection : on le dit au joueur
    if (interruptedOpening(diagEntries()))
      setTimeout(() => ui.toast('Ton dernier booster a bien été ouvert : ses cartes sont dans ta collection.', 'gold'), 600);
  }
  return r;
};
