import { describe, it, expect } from 'vitest';
import {
  scorePhoto,
  rankPhotos,
  freeLicense,
  plainText,
  cleanAuthor,
  creditHTML,
  thumbUrl,
  fileFromUrl,
  commonsPage,
  photoYear,
} from '../src/features/photos/photo-score.js';

const who = { name: 'Rafael Nadal', sport: 'tennis', born: 1986 };
const photo = (o) => ({ w: 3000, h: 2000, inOwnCat: true, cats: [], ...o });

describe('score des photos', () => {
  it('préfère une photo de match à un portrait ou une conférence de presse', () => {
    const match = scorePhoto(photo({ title: 'File:Rafael Nadal forehand Roland Garros 2012.jpg' }), who);
    const portrait = scorePhoto(photo({ title: 'File:Rafael Nadal portrait 2012.jpg' }), who);
    const press = scorePhoto(photo({ title: 'File:Rafael Nadal press conference.jpg', desc: 'Nadal at a press conference' }), who);
    expect(match.kind).toBe('action');
    expect(match.s).toBeGreaterThan(portrait.s);
    expect(press.kind).toBe('bad');
    expect(match.s).toBeGreaterThan(press.s);
  });
  it('écarte les objets, les petites images, les fichiers sans le nom et les agences de presse', () => {
    expect(scorePhoto(photo({ title: 'File:Rafael Nadal jersey.jpg' }), who).kind).toBe('bad');
    expect(scorePhoto(photo({ title: 'File:Rafael Nadal match.jpg', w: 300, h: 400 }), who).kind).toBe('bad');
    expect(scorePhoto(photo({ title: 'File:Tennis match 2012.jpg', inOwnCat: false }), who).kind).toBe('bad');
    expect(scorePhoto(photo({ title: 'File:Rafael Nadal match.jpg', credit: 'Getty Images' }), who).kind).toBe('bad');
    expect(scorePhoto(photo({ title: 'File:Rafael Nadal sig.svg' }), who).kind).toBe('bad');
  });
  it('donne un bonus aux grandes images et pénalise les formats extrêmes', () => {
    const big = scorePhoto(photo({ title: 'File:Rafael Nadal match.jpg', w: 2000, h: 3000 }), who).s;
    const small = scorePhoto(photo({ title: 'File:Rafael Nadal match.jpg', w: 640, h: 900 }), who).s;
    const pano = scorePhoto(photo({ title: 'File:Rafael Nadal match.jpg', w: 6000, h: 1500 }), who).s;
    expect(big).toBeGreaterThan(small);
    expect(big).toBeGreaterThan(pano);
  });
  it("reconnaît le sport de la carte et l'athlète à la retraite", () => {
    const jordan = { name: 'Michael Jordan', sport: 'basket', born: 1963 };
    const dunk = scorePhoto(photo({ title: 'File:Michael Jordan dunk contest February 1985.jpg' }), jordan);
    const golf = scorePhoto(photo({ title: 'File:Michael Jordan golf tournament 2012.jpg' }), jordan);
    expect(dunk.kind).toBe('action');
    expect(golf.kind).not.toBe('action');
    expect(dunk.s).toBeGreaterThan(golf.s);
  });
  it("un mot d'action seulement dans une catégorie ne suffit pas pour une photo d'action", () => {
    const cat = scorePhoto(photo({ title: 'File:Rafael Nadal 2012.jpg', cats: ['Rafael Nadal at the 2012 French Open'] }), who);
    const title = scorePhoto(photo({ title: 'File:Rafael Nadal serve 2012.jpg' }), who);
    expect(cat.kind).toBe('portrait');
    expect(title.kind).toBe('action');
    expect(scorePhoto(photo({ title: 'File:Rafael Nadal with his gold medal.jpg' }), who).kind).toBe('bad');
    expect(scorePhoto(photo({ title: 'File:Allée Rafael Nadal - Antony.jpg' }), who).kind).toBe('bad');
  });
  it('un mot gênant dans une catégorie pénalise moins que dans le titre', () => {
    const inCat = scorePhoto(photo({ title: 'File:Rafael Nadal match.jpg', cats: ['Portraits of Rafael Nadal'] }), who);
    const inTitle = scorePhoto(photo({ title: 'File:Rafael Nadal portrait match.jpg' }), who);
    expect(inCat.s).toBeGreaterThan(inTitle.s);
    expect(inTitle.kind).toBe('bad');
  });
  it('Moment : podium et cérémonie sont acceptés, la bonne année compte', () => {
    const zz = { name: 'Zinedine Zidane', sport: 'foot', born: 1972 };
    const ok = scorePhoto(photo({ title: 'File:Zidane World Cup final ceremony 1998.jpg' }), zz, { moment: true, year: 1998 });
    const other = scorePhoto(photo({ title: 'File:Zidane World Cup final ceremony 2006.jpg' }), zz, { moment: true, year: 1998 });
    expect(ok.kind).not.toBe('bad');
    expect(ok.s).toBeGreaterThan(other.s);
  });
  it("trouve l'année de la photo", () => {
    expect(photoYear({ title: 'Nadal 2010.jpg' })).toBe(2010);
    expect(photoYear({ title: 'Nadal.jpg', cats: ['Files uploaded in 2020', 'Rafael Nadal in 2008'] }, 'nadal')).toBe(2008);
    expect(photoYear({ title: 'Nadal.jpg', date: '2015-06-07 14:00' })).toBe(2015);
  });
  it('classe les actions avant les portraits et jette les mauvaises', () => {
    const r = rankPhotos([
      { kind: 'portrait', s: 30 },
      { kind: 'bad', s: 40 },
      { kind: 'action', s: 12 },
      { kind: 'action', s: 20 },
    ]);
    expect(r.map((x) => x.kind + x.s)).toEqual(['action20', 'action12', 'portrait30']);
  });
});

describe('licences libres', () => {
  it('accepte CC0, domaine public, CC BY et CC BY-SA', () => {
    expect(freeLicense('CC0').license).toBe('CC0');
    expect(freeLicense('Public domain').license).toBe('Domaine public');
    expect(freeLicense('CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0').license).toBe('CC BY 2.0');
    expect(freeLicense('CC BY-SA 4.0')).toEqual({ license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' });
    expect(freeLicense('CC BY-SA 3.0 de').license).toBe('CC BY-SA 3.0 DE');
  });
  it('refuse NC, ND, usage loyal, GFDL seule et les licences inconnues', () => {
    ['CC BY-NC 2.0', 'CC BY-NC-SA 4.0', 'CC BY-ND 3.0', 'Fair use', 'GFDL', 'All rights reserved', ''].forEach((l) =>
      expect(freeLicense(l)).toBeNull()
    );
  });
  it("n'accepte un lien de licence que vers creativecommons.org", () => {
    expect(freeLicense('CC BY 4.0', 'javascript:alert(1)').licenseUrl).toBe('https://creativecommons.org/licenses/by/4.0/');
  });
});

describe('crédit : texte venu de Commons, non fiable', () => {
  it('retire le HTML et décode les entités', () => {
    expect(plainText('<a href="//commons.wikimedia.org/wiki/User:Foo" title="User:Foo">Foo&nbsp;Bar</a> &amp; co')).toBe('Foo Bar & co');
    expect(plainText('<script>alert(1)</script>Jean')).toBe('Jean');
    expect(plainText('&lt;img src=x onerror=alert(1)&gt;Jean')).toBe('Jean');
    expect(plainText('a'.repeat(100), 10)).toHaveLength(10);
  });
  it("nettoie le nom de l'auteur", () => {
    expect(cleanAuthor('<bdi><a href="x">Photo by Erik Drost</a></bdi>')).toBe('Erik Drost');
    expect(cleanAuthor('<span></span>')).toBe('auteur inconnu');
  });
  it('produit une ligne échappée avec un lien vers la page Commons', () => {
    const h = creditHTML({ file: 'Nadal "match".jpg', author: '<b onclick="x()">Évil "<i>name</i>"</b>', license: 'CC BY-SA 4.0' });
    expect(h).toContain('Photo : <a href="https://commons.wikimedia.org/wiki/File:Nadal_%22match%22.jpg"');
    expect(h).toContain('Évil &quot;name&quot; — CC BY-SA 4.0</a>');
    expect(h).not.toMatch(/<b|<i|onclick/);
    expect(creditHTML(null)).toBe('');
  });
});

describe('adresses des images', () => {
  const e = { file: 'Rafael Nadal (cropped).jpg', p: 'a/ab', w: 2000, h: 3000 };
  it('construit une vignette à une largeur standard, ou l’original si l’image est plus petite', () => {
    expect(thumbUrl(e, 480)).toBe(
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Rafael_Nadal_(cropped).jpg/500px-Rafael_Nadal_(cropped).jpg'
    );
    expect(thumbUrl({ ...e, w: 400 }, 500)).toBe('https://upload.wikimedia.org/wikipedia/commons/a/ab/Rafael_Nadal_(cropped).jpg');
    expect(thumbUrl({ ...e, p: '../x' }, 500)).toBe('');
  });
  it("retrouve le fichier depuis l'adresse", () => {
    expect(fileFromUrl(thumbUrl(e, 960))).toBe('Rafael Nadal (cropped).jpg');
    expect(fileFromUrl('https://example.com/a.jpg')).toBe('');
    expect(commonsPage('A b.jpg')).toBe('https://commons.wikimedia.org/wiki/File:A_b.jpg');
  });
});
