/* Lecture / écriture des photos d'action, un fichier par sport : src/data/action-photos/<groupe>.js
   (voir actionGroup dans src/features/photos/photo-score.js). */
import { existsSync, mkdirSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { actionGroup } from '../../src/features/photos/photo-score.js';

export const ACTION_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'data', 'action-photos');

/* Toutes les photos, réunies dans un seul objet { idCarte: [photos] } */
export async function readActionPhotos() {
  if (!existsSync(ACTION_DIR)) return {};
  const all = {};
  for (const f of readdirSync(ACTION_DIR)
    .filter((f) => f.endsWith('.js'))
    .sort())
    Object.assign(all, (await import(pathToFileURL(join(ACTION_DIR, f)).href)).ACTION_PHOTOS);
  return all;
}

const HEADER = (
  group
) => `/* Photos d'action des cartes « ${group} » : fichiers Wikimedia Commons sous licence libre (CC0, domaine public, CC BY, CC BY-SA).
   Généré par scripts/find-action-photos.mjs (lancé à la main), puis retouché à la main si besoin.
   Un fichier par sport, chargé par le jeu seulement quand une carte de ce sport s'affiche.
   Par carte : les meilleures photos, de la meilleure à la moins bonne.
   file : nom du fichier Commons ; p : dossier de l'image sur upload.wikimedia.org ; author, license, licenseUrl : crédit ;
   w, h : taille d'origine ; s : score ; k : « a » = en action, « p » = portrait (secours).
   Liste vide : aucune photo libre correcte, la carte garde son dessin. */
`;

/* Réécrit tous les fichiers à partir de { idCarte: [photos] } ; les fichiers de groupes devenus vides sont supprimés */
export function writeActionPhotos(result) {
  mkdirSync(ACTION_DIR, { recursive: true });
  const groups = {};
  for (const id of Object.keys(result).sort()) {
    const g = actionGroup(id);
    if (!/^[a-z0-9]+$/.test(g)) throw new Error(`Identifiant de carte sans groupe valable : ${id}`);
    (groups[g] = groups[g] || []).push(
      `  ${JSON.stringify(id)}: [${result[id].map((e) => '\n    ' + JSON.stringify(e)).join(',')}${result[id].length ? '\n  ' : ''}],`
    );
  }
  for (const f of readdirSync(ACTION_DIR)) if (f.endsWith('.js') && !groups[f.slice(0, -3)]) unlinkSync(join(ACTION_DIR, f));
  for (const [g, lines] of Object.entries(groups))
    writeFileSync(join(ACTION_DIR, g + '.js'), `${HEADER(g)}export const ACTION_PHOTOS = {\n${lines.join('\n')}\n};\n`);
  return Object.keys(groups).length;
}
