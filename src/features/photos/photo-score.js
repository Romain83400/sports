/* Photos d'action : score d'une photo Wikimedia Commons, licences libres et crédit de l'auteur.
   Module pur (sans DOM) : utilisé par le jeu et par scripts/find-action-photos.mjs. */
import { U } from '../../core/utils.js';

/* Par sport : [mots attendus dans la description Wikipédia, mot-clé de recherche en anglais] */
export const SPORT_EN = {
  foot: ['footballer|soccer|football', 'footballer'],
  basket: ['basketball', 'basketball'],
  rugby: ['rugby', 'rugby'],
  hand: ['handball', 'handball'],
  volley: ['volleyball', 'volleyball'],
  hockey: ['hockey', 'ice hockey'],
  nfl: ['football|quarterback|linebacker', 'American football'],
  baseball: ['baseball', 'baseball'],
  cricket: ['cricket', 'cricketer'],
  tennis: ['tennis', 'tennis'],
  badminton: ['badminton', 'badminton'],
  pingpong: ['table tennis', 'table tennis'],
  padel: ['padel', 'padel'],
  squash: ['squash', 'squash player'],
  boxe: ['box', 'boxer'],
  mma: ['martial|mma|fighter|ufc', 'mixed martial artist'],
  judo: ['judo', 'judoka'],
  escrime: ['fenc', 'fencer'],
  lutte: ['wrestl', 'wrestler'],
  tkd: ['taekwondo|karate', 'taekwondo'],
  f1: ['racing driver|formula', 'racing driver'],
  moto: ['motorcycle|rider|motocross|racer', 'motorcycle racer'],
  rallye: ['rally|driver|racing|racer', 'racing driver'],
  athle: ['athlete|sprinter|runner|jumper|thrower|hurdler|decathlete|vault|heptathlete|distance|track', 'athlete'],
  force: ['weightlift|strongman|powerlift', 'weightlifter'],
  trail: ['runner|ultra|trail|mountaineer|skier', 'ultrarunner'],
  tri: ['triathl', 'triathlete'],
  natation: ['swimmer', 'swimmer'],
  plongeon: ['diver', 'diver'],
  surf: ['surfer', 'surfer'],
  voile: ['sailor|yachts', 'sailor'],
  aviron: ['rower|canoe|kayak|slalom', 'rower'],
  velo: ['cyclist', 'cyclist'],
  vtt: ['cyclist|bmx|mountain bike|rider|trials', 'cyclist'],
  ski: ['skier|ski', 'alpine skier'],
  biathlon: ['biathl|skier', 'biathlete'],
  freestyle: ['snowboard|skier|jumper|freestyle', 'snowboarder'],
  patinage: ['skater|skating', 'skater'],
  escalade: ['climber|mountaineer', 'climber'],
  skate: ['skateboard|stunt|motocross|bmx', 'skateboarder'],
  equitation: ['equestrian|rider|jockey|dressage|jumper', 'equestrian'],
  gym: ['gymnast', 'gymnast'],
  golf: ['golfer', 'golfer'],
  tir: ['archer|shooter', 'archer'],
  flechettes: ['darts|snooker|pool|billiards', 'darts'],
  echecs: ['chess', 'chess'],
  petanque: ['pétanque|petanque|boules', 'pétanque'],
  esport: ['esports|player|gamer|professional|league|counter', 'esports player'],
};

/* ---------- Licences : uniquement CC0, domaine public, CC BY et CC BY-SA ---------- */
export function freeLicense(shortName, url) {
  const s = String(shortName || '')
    .replace(/<[^>]*>/g, '')
    .trim();
  if (!s || /\b(nc|nd)\b|non[- ]?commercial|no[- ]?deriv|fair use/i.test(s)) return null;
  const safeUrl = /^https?:\/\/creativecommons\.org\//i.test(String(url || '')) ? String(url).replace(/^http:/, 'https:') : '';
  if (/^cc0\b|^cc[- ]zero/i.test(s)) return { license: 'CC0', licenseUrl: safeUrl || 'https://creativecommons.org/publicdomain/zero/1.0/' };
  if (/public domain|^pd\b|^pd[- ]|domaine public/i.test(s)) return { license: 'Domaine public', licenseUrl: '' };
  const m = s.match(/^cc[- ]by(-sa)?(?:[- ](\d\.\d))?(?:[- ]([a-z]{2}))?$/i);
  if (!m) return null;
  const sa = !!m[1],
    ver = m[2] || '';
  const label = `CC BY${sa ? '-SA' : ''}${ver ? ' ' + ver : ''}${m[3] ? ' ' + m[3].toUpperCase() : ''}`;
  const fallback = ver ? `https://creativecommons.org/licenses/by${sa ? '-sa' : ''}/${ver}/` : '';
  return { license: label, licenseUrl: safeUrl || fallback };
}

/* ---------- Texte venu de Commons : non fiable. On retire le HTML et on décode les entités. ---------- */
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
export function plainText(html, max = 80) {
  let s = String(html == null ? '' : html)
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/?(br|p|div|li|tr|td|th|ul|ol|table|h[1-6])\b[^>]*>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (all, e) => {
      if (e[0] === '#') {
        const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ' ';
      }
      return ENT[e.toLowerCase()] ?? ' ';
    })
    .replace(/<[^>]*>/g, '') // une balise encodée (&lt;b&gt;) redevient une balise : on la retire aussi
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (s.length > max) s = s.slice(0, max - 1).trimEnd() + '…';
  return s;
}
export const cleanAuthor = (html) =>
  plainText(html, 60)
    .replace(/^(photo(graph)?( by)?|author|auteur|by)\s*:?\s*/i, '')
    .trim() || 'auteur inconnu';

/* Page Commons d'un fichier, et vignette directe (largeurs standard de Wikimedia) */
const fileUrlPart = (file) => encodeURIComponent(String(file).replace(/ /g, '_')).replace(/%2C/g, ',');
export const commonsPage = (file) => `https://commons.wikimedia.org/wiki/File:${fileUrlPart(file)}`;
export const THUMB_WIDTHS = [60, 120, 250, 330, 500, 960, 1280];
export function thumbUrl(e, width) {
  if (!e || !e.file || !/^[0-9a-f]\/[0-9a-f]{2}$/.test(e.p || '')) return '';
  const f = fileUrlPart(e.file);
  const base = `https://upload.wikimedia.org/wikipedia/commons`;
  if (!e.w || width >= e.w) return `${base}/${e.p}/${f}`;
  const w = THUMB_WIDTHS.find((x) => x >= width) || width;
  return w >= e.w ? `${base}/${e.p}/${f}` : `${base}/thumb/${e.p}/${f}/${w}px-${f}${/\.(tiff?|webp)$/i.test(e.file) ? '.jpg' : ''}`;
}
/* Nom de fichier Commons à partir d'une adresse upload.wikimedia.org (vignette ou original) */
export function fileFromUrl(url) {
  const m = String(url || '').match(/upload\.wikimedia\.org\/wikipedia\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/?#]+)/);
  if (!m) return '';
  try {
    return decodeURIComponent(m[1]).replace(/_/g, ' ');
  } catch (e) {
    return '';
  }
}

/* Une ligne de crédit sûre (HTML échappé) : « Photo : Auteur — CC BY-SA 4.0 » */
export function creditHTML(c) {
  if (!c || !c.file) return '';
  const author = cleanAuthor(c.author);
  const lic = plainText(c.license, 30);
  return `Photo : <a href="${U.esc(commonsPage(c.file))}" target="_blank" rel="noopener noreferrer">${U.esc(author)}${lic ? ' — ' + U.esc(lic) : ''}</a>`;
}

/* ---------- Score : on veut l'athlète EN ACTION, net, en grand ---------- */
const ACTION =
  /\b(match|matches|game|games|playing|plays|in action|action|shot|shoots?|shooting|dunks?|dunking|layup|serves?|serving|tackles?|tackling|goals?|scores?|scoring|races?|racing|vs\.?|versus|v\.|against|finals?|semi-?finals?|quarter-?finals?|championships?|tournament|cup|grand prix|open|olympics?|olympic games|world cup|league|derby|qualif\w*|heats?|stage|lap|bout|fight|round|rally|sprint|jumps?|jumping|throws?|throwing|dribbl\w*|header|kicks?|kicking|pitch(?:ing|er)?|batting|bowling|swing|putt\w*|forehand|backhand|volley|smash|spikes?|dives?|diving|lifts?|routine|floor exercise|beam|vault|slalom|downhill|super-g|giant slalom|run|running|skating|skiing|swimming|riding|cycling|climbing|bouldering|surfing|fencing|wrestling|boxing|sparring|training|practice|warm-?up|friendly|playoffs?|all-star|time trial|marathon|relay|grand slam|masters|nations|series|blitz|olympiad|simul\w*|on stage|lan)\b/gi;
const COMPET =
  /\b(nba|nfl|nhl|mlb|wnba|uefa|fifa|atp|wta|itf|ufc|fiba|ehf|ihf|iaaf|world athletics|diamond league|tour de france|giro|vuelta|roland[- ]garros|french open|wimbledon|us open|australian open|super bowl|stanley cup|world series|six nations|top 14|euroleague|premier league|ligue 1|la liga|serie a|bundesliga|champions league|champions cup|europa league|copa|euro 20\d\d|ryder cup|pga|lpga|fis|ibu|isu|fina|world aquatics|ittf|wtt|bwf|motogp|formula one|formula 1|f1|wrc|dakar|lck|lec|lcs|worlds|esl|iem|blast|evo|candidates|world chess|tata steel|grand chess tour|world cup|olympics|paralympics|commonwealth games|asian games|european championships?)\b/i;
const BAD =
  /\b(portraits?|headshots?|head shot|mugshot|press conference|conf(é|e)rence de presse|conf de presse|press day|press room|media day|mixed zone|interviews?|awards?|award ceremony|ceremony|c(é|e)r(é|e)monie|gala|suits?|signing|autographs?|fans?|supporters|statue|mural|wax|madame tussauds|meets|meeting|visits?|reception|premiere|red carpet|selfie|podium|medal ceremony|presentation|parade|wedding|concert|television|studio|backstage|audience|summit|forum|campaign|election|embassy|minister|president|mayor|prince|king|queen|ambassador|launch|booth|shop|store|talks?|talking|speaks?|speaking|speech|addresses|first pitch|ceremonial|honou?red|tribute|retirement|unveil\w*|girl|boy|child|children|kids?|walk|walking|winners|medall?ists|results|arrives?|arrival|paddock|fan zone|porte-drapeau|flag ?bearer|flagbearer|with (his|her|the|a) (gold |silver |bronze )?medals?|victory ceremony|flower ceremony|medals? ceremony|holds? (his|her|the) (gold |silver |bronze )?medals?)\b/i;
const TEAM =
  /\b(team photo|team picture|squad|line-?ups?|group photo|team before|official photo|équipe|photo d'équipe|starting xi|starting eleven)\b/i;
const OBJECT =
  /\b(jersey|shirt|maillot|shoes?|boots?|sneakers?|trading card|football card|sticker|panini|stamp|coin|poster|logo|banner|painting|drawing|illustration|caricature|cartoon|graffiti|tattoo|doll|figurine|toy|bust|plaque|memorial|grave|tomb|museum|exhibition|display|signature|ticket|programme|scorer s report|report|newspaper|magazine|cover|screenshot|map|chart|graph|stats|statistics|diagram|infographic|planilla|scoresheet|score sheet|sports cent(re|er)|exterior|facade|building|street|avenue|boulevard|freeway|highway|school|named after|allee|rue|square|gymnase|college|lycee|ecole)\b/i;
// Une star à la retraite au golf de gala n'est pas « en action » dans son sport
const OFF_SPORT = /\b(golf|golfer|golfing|pro-am|teeing off|tee shot|celebrity|charity match|exhibition match)\b/i;
/* Mots propres à chaque sport : la photo parle bien du sport de la carte */
export const SPORT_WORDS = {
  foot: 'football|soccer|fifa|uefa|ligue 1|premier league|la liga|serie a|bundesliga|champions league|euro \\d{4}|copa|penalty|header|footballer',
  basket: 'basketball|nba|wnba|fiba|euroleague|eurobasket|dunk|layup|rebound|all-star',
  rugby: 'rugby|six nations|top 14|scrum|ruck|lineout|sevens|champions cup',
  hand: 'handball|ehf|ihf',
  volley: 'volleyball|fivb|spike',
  hockey: 'hockey|nhl|stanley cup|puck|iihf',
  nfl: 'american football|nfl|super bowl|touchdown|quarterback|ncaa',
  baseball: 'baseball|mlb|world series|pitching|pitcher|batting|home run|inning|npb|wbc',
  cricket: 'cricket|test match|odi|t20|ipl|wicket|batting|bowling|ashes',
  tennis: 'tennis|atp|wta|wimbledon|roland|us open|australian open|french open|davis cup|fed cup|serve|forehand|backhand|laver cup',
  badminton: 'badminton|bwf|shuttle',
  pingpong: 'table tennis|ping pong|ittf|wtt|tischtennis|tennis de table',
  padel: 'padel',
  squash: 'squash|psa',
  boxe: 'boxing|boxer|bout|wbc|wba|ibf|wbo|fight',
  mma: 'ufc|mma|mixed martial|fight|bellator|octagon|pfl',
  judo: 'judo|judoka|ijf',
  escrime: 'fencing|fencer|épée|epee|foil|sabre|escrime',
  lutte: 'wrestling|wrestler|uww',
  tkd: 'taekwondo|karate|kumite',
  f1: 'formula one|formula 1|f1|grand prix|qualifying|racing|circuit',
  moto: 'motogp|motorcycle|superbike|motocross|grand prix|racing|rider',
  rallye: 'rally|wrc|dakar|racing',
  athle:
    'athletics|track|sprint|metres|meters|hurdles|marathon|relay|diamond league|long jump|high jump|triple jump|pole vault|javelin|discus|shot put|decathlon|heptathlon|meeting',
  force: 'weightlifting|strongman|powerlifting|deadlift|snatch',
  trail: 'trail|ultra|utmb|marathon|running|runner',
  tri: 'triathlon|ironman|triathlete',
  natation: 'swimming|swimmer|freestyle|butterfly|backstroke|breaststroke|medley|world aquatics|fina',
  plongeon: 'diving|diver|platform|springboard',
  surf: 'surfing|surfer|wsl|pipeline|wave',
  voile: 'sailing|sailor|regatta|vendée globe|route du rhum|yacht',
  aviron: 'rowing|rower|canoe|kayak|slalom|regatta|sculls',
  velo: 'cycling|cyclist|tour de france|giro|vuelta|peloton|time trial|paris-roubaix|uci|velodrome',
  vtt: 'mountain bike|mtb|bmx|cross-country|downhill|trials|enduro|uci',
  ski: 'skiing|skier|slalom|downhill|super-g|giant slalom|fis|alpine',
  biathlon: 'biathlon|ibu|pursuit|mass start',
  freestyle: 'snowboard|freestyle|halfpipe|slopestyle|big air|x games|moguls|ski jumping',
  patinage: 'skating|skater|figure skating|isu|speed skating|short track',
  escalade: 'climbing|climber|bouldering|ifsc',
  skate: 'skateboarding|skateboard|x games|street league|bmx|motocross',
  equitation: 'equestrian|show jumping|dressage|eventing|horse|jockey|fei',
  gym: 'gymnastics|gymnast|floor|beam|vault|uneven bars|rings|pommel',
  golf: 'golf|golfer|pga|lpga|masters|open championship|ryder cup|putt',
  tir: 'archery|archer|shooting|shooter|issf',
  flechettes: 'darts|pdc|snooker|billiards|cue',
  echecs: 'chess|olympiad|blitz|candidates|fide|échecs|schach',
  petanque: 'pétanque|petanque|boules|bocce',
  esport:
    'esports|e-sports|gaming|league of legends|counter-strike|cs:go|cs2|valorant|dota|starcraft|fortnite|rocket league|smash|lck|lec|worlds|iem|esl|blast|on stage',
};
/* Âge au-delà duquel une photo montre l'athlète à la retraite (entraîneur, invité, ambassadeur…) */
const AGE_MAX = {
  tennis: 42,
  foot: 39,
  esport: 32,
  gym: 30,
  patinage: 33,
  natation: 35,
  f1: 46,
  moto: 44,
  rallye: 60,
  golf: 60,
  equitation: 65,
  voile: 70,
  tir: 65,
  echecs: 99,
  petanque: 99,
  flechettes: 70,
};
export const ageMax = (sport) => AGE_MAX[sport] || 40;
/* Année de la photo : dans le titre, sinon catégorie « <Nom> in 2018 », sinon date de prise de vue,
   sinon une autre catégorie « … in 2018 » (pas les catégories techniques d'envoi) */
export function photoYear(it, last = '') {
  const t = String(it.title || '').match(/(?:^|\D)((?:19|20)\d\d)(?!\d)/);
  if (t) return +t[1];
  const cats = (it.cats || []).filter((c) => c && !/upload|flickr|review|license|taken with|files? by/i.test(c));
  const own = cats.find((c) => last && U.slug(c).includes(last) && /\bin (19|20)\d\d\b/.test(c));
  if (own) return +own.match(/\bin ((?:19|20)\d\d)\b/)[1];
  const d = String(it.date || '').match(/\b((?:18|19|20)\d\d)\b/);
  if (d) return +d[1];
  const c = cats.join(' ').match(/\bin ((?:19|20)\d\d)\b/);
  return c ? +c[1] : 0;
}
const sportRe = {};
const ownSport = (sport) =>
  sport && SPORT_WORDS[sport] && (sportRe[sport] = sportRe[sport] || new RegExp(`\\b(${SPORT_WORDS[sport]})\\b`, 'i'));

/* it : { title, desc, cats, w, h, inOwnCat, eventCat, credit } ; who : { name, sport }
   opts.moment : carte Moment, où trophée, podium et cérémonie font partie de l'instant
   opts.trusted : fichier choisi à la main, jamais écarté pour un mot-clé */
export function scorePhoto(it, who, opts = {}) {
  const why = [];
  const title = String(it.title || '').replace(/^File:/, '');
  const titleN = U.slug(title).replace(/-/g, ' ');
  const desc = plainText(it.desc, 400);
  const cats = (it.cats || []).join(' ');
  const strong = `${title} ${desc}`; // ce que dit la photo elle-même
  const text = `${strong} ${cats}`;
  const parts = U.slug(who.name || '').split('-');
  const last = parts[parts.length - 1] || '';
  const nameInTitle = last.length > 2 && titleN.includes(last);
  const eventOnly = !it.inOwnCat && !nameInTitle && opts.moment && it.eventCat;
  if (!it.inOwnCat && !nameInTitle && !eventOnly) return { s: -99, kind: 'bad', why: ['nom absent'] };
  if (!/\.(jpe?g|png|webp)$/i.test(title)) return { s: -99, kind: 'bad', why: ['format'] };
  if (!it.w || it.w < 500 || it.h < 400) return { s: -99, kind: 'bad', why: ['trop petite'] };
  if (/getty|\bafp\b|reuters|associated press|\bap photo|imago|\bepa\b|shutterstock|alamy|panoramic/i.test(plainText(it.credit, 300)))
    return { s: -99, kind: 'bad', why: ['agence de presse'] };
  if (!opts.trusted && (OBJECT.test(titleN) || /\b(in art|statues?|signatures?|jerseys?|logos?)\b/i.test(cats)))
    return { s: -99, kind: 'bad', why: ['objet, pas une photo'] };
  let s = 0;
  if (nameInTitle) {
    s += 8;
    why.push('nom +8');
  } else if (last.length > 2 && U.slug(desc).includes(last)) {
    s += 2;
    why.push('nom (description) +2');
  }
  if (parts.length > 1 && parts[0].length > 2 && titleN.includes(parts[0])) s += 1;
  // Un mot d'action dans le titre ou la description compte plein ; seulement dans une catégorie, c'est un indice
  // (une photo prise « aux championnats » peut très bien être un portrait en zone mixte).
  const hits = new Set((strong.match(ACTION) || []).map((w) => w.toLowerCase()));
  const weak = new Set((cats.match(ACTION) || []).map((w) => w.toLowerCase()).filter((w) => !hits.has(w)));
  const act = Math.min(3, hits.size);
  if (act) {
    s += act * 3;
    why.push(`action ${[...hits].slice(0, 3).join('/')} +${act * 3}`);
  }
  const hint = Math.min(2, weak.size);
  if (hint) {
    s += hint;
    why.push(`catégorie ${[...weak].slice(0, 2).join('/')} +${hint}`);
  }
  if (COMPET.test(text)) {
    s += 3;
    why.push('compétition +3');
  }
  const sp = ownSport(who.sport);
  const inSport = !!(sp && sp.test(text));
  if (inSport) {
    s += 4;
    why.push('bon sport +4');
  }
  if (who.sport && who.sport !== 'golf' && OFF_SPORT.test(text)) {
    s -= inSport ? 4 : 8;
    why.push('hors de son sport');
  }
  // Photo prise quand l'athlète était en activité ?
  const year = photoYear(it, last);
  const retired = !!(who.born && year && year - who.born > ageMax(who.sport));
  if (who.born && year) {
    const age = year - who.born;
    if (retired || age < 14) {
      s -= 10;
      why.push(`à ${age} ans −10`);
    } else if (age >= 19 && age <= 34) s += 2;
  }
  // Moment : la bonne année compte beaucoup
  if (opts.year && year) {
    if (year === opts.year) {
      s += 6;
      why.push(`année ${year} +6`);
    } else {
      s -= 6;
      why.push(`autre année (${year}) −6`);
    }
  }
  if (eventOnly) {
    s -= 6;
    why.push("l'événement, sans le nom −6");
  }
  const okInMoment = (w) =>
    opts.moment && /podium|ceremon|c(é|e)r(é|e)monie|presentation|award|gala|parade|fans?|supporters|honou?red|tribute/i.test(w);
  // Mot gênant dans le titre ou la description : la photo n'est pas une action. Seulement dans une catégorie : simple indice.
  let bad = strong.match(BAD);
  if (bad && okInMoment(bad[0])) bad = null;
  if (bad) {
    s -= 10;
    why.push(`${bad[0].toLowerCase()} −10`);
  } else {
    const soft = cats.match(BAD);
    if (soft && !okInMoment(soft[0])) {
      s -= 4;
      why.push(`catégorie « ${soft[0].toLowerCase()} » −4`);
    }
  }
  const team = TEAM.test(strong);
  if (team) {
    s -= 8;
    why.push('photo de groupe −8');
  }
  if (it.w >= 1600) s += 4;
  else if (it.w >= 800) s += 3;
  else s -= 2;
  if (/\.png$/i.test(title)) s -= 2; // souvent un graphique ou une capture
  const r = it.w / it.h;
  if (r > 2.2 || r < 0.45) {
    s -= 6;
    why.push('format extrême −6');
  }
  if (/cropped/i.test(title) && it.w < 800) s -= 4;
  // Une vue de face très resserrée (≈ carré, petit fichier recadré) ressemble à un portrait
  if (/cropped/i.test(title) && r > 0.7 && r < 1.1 && !act) s -= 3;
  const kind = (bad || team) && !opts.trusted ? 'bad' : act && !retired && s >= 10 ? 'action' : s >= 3 || opts.trusted ? 'portrait' : 'bad';
  return { s, kind, why };
}

/* Préscore rapide sur le seul nom de fichier (avant de demander les métadonnées) */
export function preScore(title, catName, who) {
  return scorePhoto({ title, cats: [catName || ''], w: 1000, h: 800, inOwnCat: true }, who).s;
}

/* Classement final : actions d'abord, puis portraits ; jamais les « bad » */
export const rankPhotos = (list) =>
  list.filter((x) => x.kind !== 'bad').sort((a, b) => (a.kind === b.kind ? b.s - a.s : a.kind === 'action' ? -1 : 1));

/* Photos d'action rangées par sport : src/data/action-photos/<groupe>.js, le groupe étant le début de l'identifiant
   de la carte (« tennis-rafael-nadal » → tennis, « moment-… » → moment). Le jeu ne charge que les groupes utiles. */
export const actionGroup = (id) => {
  const i = String(id).indexOf('-');
  return i > 0 ? String(id).slice(0, i) : '';
};
