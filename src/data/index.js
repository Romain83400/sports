/* Game data (pure modules). Registered on the shared namespace so the
 rest of the game can read SM.SPORTS, SM.ATHLETES_RAW, etc. */
import { SM } from '../core/sm.js';
import { CATEGORIES, SPORTS, COUNTRIES } from './sports.js';
import { ATHLETES_RAW } from './athletes.js';
import { ATHLETES_WIKIDATA } from './athletes/index.js';
import { MOMENTS_RAW, ICONS_RAW } from './specials.js';
import { ATHLETES_EXTRA, MOMENTS_EXTRA, RIVALRIES_RAW, PEPITES_RAW, WIKI, MOMENT_QUERY } from './extra.js';
import { MOMENT_PHOTO } from './moment-photos.js';

Object.assign(SM, {
  CATEGORIES, SPORTS, COUNTRIES,
  ATHLETES_RAW, ATHLETES_WIKIDATA,
  MOMENTS_RAW, ICONS_RAW,
  ATHLETES_EXTRA, MOMENTS_EXTRA, RIVALRIES_RAW, PEPITES_RAW, WIKI, MOMENT_QUERY,
  MOMENT_PHOTO,
});
