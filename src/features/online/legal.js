/* Conditions d'utilisation, règles de la communauté, confidentialité : shown in a window,
   from the account forms (links with data-legal="terms|rules|privacy").
   Le contenu est un modèle de départ : à relire et compléter (éditeur, contact) avant l'ouverture au public. */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { ui } from '../../ui/ui.js';

const CONTACT = 'https://github.com/Romain83400/sports/issues';
const contact = `<a href="${CONTACT}" target="_blank" rel="noopener">${CONTACT.replace('https://', '')}</a>`;
const UPDATED = '8 décembre 2026';

const PAGES = {
  terms: {
    title: "Conditions d'utilisation",
    html: `<p class="muted small">Dernière mise à jour : ${UPDATED}</p>
      <h3>1. Le jeu</h3><p>SportsMasters est un jeu gratuit de collection de cartes sportives. Les pièces, éclats et cartes du jeu n'ont aucune valeur réelle : ils ne s'achètent pas et ne s'échangent pas contre de l'argent.</p>
      <h3>2. Le compte</h3><p>Un compte est nécessaire pour jouer en ligne (sauvegarde, classement, échanges, marché, duels). Il faut avoir au moins 15 ans, ou l'accord d'un parent ou tuteur. Tu es responsable de ton mot de passe et de ce qui est fait avec ton compte. Un seul compte par personne.</p>
      <h3>3. Ton comportement</h3><p>Tu acceptes les <a href="#" data-legal="rules">règles de la communauté</a>. En cas de triche, d'abus ou de pseudo inapproprié, un compte peut être suspendu ou supprimé, avec ou sans préavis.</p>
      <h3>4. Le service</h3><p>Le jeu est fourni tel quel, sans garantie. Il peut évoluer, être interrompu ou remis à zéro (par exemple en cas de bug ou d'équilibrage). Garde une copie de ta collection avec Réglages → Exporter.</p>
      <h3>5. Photos et marques</h3><p>Les photos d'athlètes viennent de Wikipédia et Wikimedia Commons, sous leurs licences libres. Les noms des athlètes et des compétitions appartiennent à leurs titulaires ; SportsMasters n'est affilié à aucun d'eux.</p>
      <h3>6. Contact</h3><p>${contact}</p>`,
  },
  rules: {
    title: 'Règles de la communauté',
    html: `<p class="muted small">Dernière mise à jour : ${UPDATED}</p>
      <ul class="legal-list">
        <li><b>Respect.</b> Pas d'insultes, de harcèlement, de propos haineux ou discriminatoires, ni dans les pseudos ni ailleurs.</li>
        <li><b>Pseudo correct.</b> Pas de pseudo vulgaire, choquant, ou qui se fait passer pour quelqu'un d'autre.</li>
        <li><b>Pas de triche.</b> Pas de modification de sauvegarde, de bug exploité volontairement, de robot ou de comptes multiples pour gagner des cartes ou des pièces.</li>
        <li><b>Échanges et marché honnêtes.</b> Pas d'arnaque, pas de vente de cartes ou de comptes contre de l'argent réel.</li>
        <li><b>Vie privée.</b> Ne partage pas d'informations personnelles (les tiennes ou celles des autres).</li>
      </ul>
      <p>Un bug ou un comportement à signaler : ${contact}</p>`,
  },
  privacy: {
    title: 'Confidentialité',
    html: `<p class="muted small">Dernière mise à jour : ${UPDATED}</p>
      <h3>Sans compte</h3><p>Ta collection reste dans ton navigateur (stockage local). Rien n'est envoyé.</p>
      <h3>Avec un compte</h3><p>Sont enregistrés : ton adresse e-mail et ton mot de passe (chiffré, illisible même pour nous), ton pseudo, ta sauvegarde de jeu, ton score et ton niveau, tes offres d'échange, ventes et duels. Le pseudo, le score, le niveau et l'équipe de duel sont visibles par les autres joueurs. L'e-mail ne l'est jamais.</p>
      <h3>Pourquoi</h3><p>Uniquement pour faire fonctionner le jeu en ligne : te connecter, sauvegarder ta collection, t'envoyer les e-mails de confirmation et de mot de passe. Aucune publicité, aucune revente, aucun pistage.</p>
      <h3>Où</h3><p>Les données sont hébergées par Supabase (base de données et comptes). Le site est servi par GitHub Pages. La vérification anti-robot est faite par Cloudflare Turnstile. Les photos sont chargées depuis Wikipédia.</p>
      <h3>Combien de temps</h3><p>Tant que ton compte existe. À sa suppression, tes données sont effacées.</p>
      <h3>Supprimer ton compte</h3><p>Tu peux le faire toi-même à tout moment : En ligne → Compte → « Supprimer mon compte ». Tout ce qui est en ligne est effacé aussitôt.</p>
      <h3>Tes droits</h3><p>Tu peux demander à consulter, corriger ou supprimer tes données : ${contact}. Tu peux aussi saisir la CNIL (cnil.fr).</p>`,
  },
};

export function showLegal(kind) {
  const p = PAGES[kind];
  if (!p) return;
  const sh = ui.modal(`<h2>${U.esc(p.title)}</h2><div class="legal">${p.html}</div>`, { cls: 'legal-sheet' });
  bindLegalLinks(sh);
}
SM.showLegal = showLegal;

/* Opens the legal pages from every [data-legal] link inside `root`. */
export function bindLegalLinks(root) {
  U.$$('[data-legal]', root).forEach(
    (a) =>
      (a.onclick = (e) => {
        e.preventDefault();
        showLegal(a.dataset.legal);
      })
  );
}

export const legalFooter = () =>
  `<p class="muted small legal-links"><a href="#" data-legal="terms">Conditions d'utilisation</a> · <a href="#" data-legal="rules">Règles de la communauté</a> · <a href="#" data-legal="privacy">Confidentialité</a></p>`;
