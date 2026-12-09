/* Corrections manuelles de l'import Wikidata (scripts/import-athletes.mjs), par QID.
   { name: 'Nom affiché' }  { ovr: 88 }  { exclude: 'raison' }
   { keep: 'raison' }   garder malgré une condamnation, une affaire de dopage ou un autre métier sur Wikidata
   { sport: 'athle' }   ne le prendre que dans ce sport (quand Wikidata le classe aussi ailleurs)
   Les athlètes déjà présents dans src/data/athletes.js et extra.js ne sont jamais modifiés par l'import. */
export const OVERRIDES = {
  /* connus surtout pour autre chose */
  Q110816964: { exclude: 'connu surtout pour des escroqueries (« l’arnaqueur de Tinder »)' },
  Q466532: { exclude: 'connu surtout pour des records retirés et des procès' },
  Q60772: { exclude: 'femme politique (cavalière amateur)' },
  Q108447: { exclude: 'homme politique (triathlète amateur)' },
  Q42323: { exclude: 'pape (alpiniste amateur)' },
  Q638558: { exclude: 'biophysicien (titre olympique de voile, mais connu pour la science)' },
  Q357676: { exclude: 'connu surtout comme homme politique' },
  /* connus surtout comme entraîneurs */
  Q44980: { exclude: 'connu comme entraîneur' },
  Q553321: { exclude: 'connu comme entraîneur' },
  Q2256996: { exclude: 'connu comme entraîneur' },
  Q212914: { exclude: 'connu comme entraîneur (rallye en amateur)' },
  /* suspendu pour dopage, sans affaire de dopage sur Wikidata */
  Q717441: { exclude: 'suspendu pour violations des règles antidopage' },
  /* gardés malgré Wikidata */
  Q2925780: { keep: 'détention en Russie jugée arbitraire ; connue pour le basket' },
  /* rangés dans leur sport principal */
  Q317422: { sport: 'athle' },
  Q203982: { sport: 'freestyle' },
  Q57365: { sport: 'rallye' },
  Q1605124: { sport: 'tennis' },
};
