/* ======================= ATELIER PHOTOS =======================
   Pour une carte (athlète ou Moment) : toutes les photos libres possibles, avec leur score, leur licence et leur auteur.
   On touche la meilleure : elle s'affiche tout de suite sur la carte. « Exporter » donne les lignes à coller
   dans src/data/action-photos/<sport>.js pour que tout le monde en profite. */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { M } from '../modes.js';
import { ioModal } from '../settings/settings.js';
import { ui } from '../../ui/ui.js';
import { thumbUrl, commonsPage } from './photo-score.js';

const PICK_KEY = 'sm7_photo_picks';
const getPicks = () => {
  try {
    return JSON.parse(localStorage.getItem(PICK_KEY) || '{}');
  } catch (e) {
    return {};
  }
};
const FILTERS = { moment: 'Moments de légende', check: 'Athlètes sans photo d’action', athlete: 'Tous les athlètes' };
let filter = 'moment';
async function cardsFor(f) {
  if (f === 'moment') return SM.CARDS.filter((c) => c.type === 'moment');
  const ath = SM.CARDS.filter((c) => c.type === 'athlete');
  if (f === 'athlete') return ath;
  const out = [];
  for (const c of ath) {
    const l = (await SM.actionFor(c.id)) || [];
    if (!l.length || l[0].k !== 'a') out.push(c);
  }
  return out;
}
const label = (c) => (c.type === 'moment' ? `${c.title} — ${c.name}` : `${c.name} — ${(SM.sportById[c.sport] || {}).name || c.sport}`);
// Une entrée propre pour src/data/action-photos/<sport>.js (sans les champs de l'atelier)
const clean = (e) => ({
  file: e.file,
  p: e.p,
  author: e.author,
  license: e.license,
  licenseUrl: e.licenseUrl,
  w: e.w,
  h: e.h,
  s: e.s,
  k: e.k,
});

M.atelier = async (i = 0, extra = '', id = null) => {
  if (id) {
    const c0 = SM.cardById[id];
    if (c0) filter = c0.type === 'moment' ? 'moment' : 'athlete';
  }
  const cards = await cardsFor(filter);
  if (!cards.length) {
    filter = 'moment';
    return M.atelier(0);
  }
  if (id)
    i = Math.max(
      0,
      cards.findIndex((c) => c.id === id)
    );
  i = (i + cards.length) % cards.length;
  const c = cards[i];
  const picks = getPicks();
  const own = (await SM.actionFor(c.id)) || [];
  const status = !own.length ? 'aucune photo retenue' : own[0].k === 'a' ? 'photo d’action retenue' : 'portrait seulement';
  const sh = ui.modal(
    `<div id="atelier">
      <div class="at-head"><h2>🖼️ Atelier photos</h2><span class="muted">${Object.keys(picks).length} choix à exporter</span></div>
      <div class="row at-filter">
        <select id="atFl">${Object.entries(FILTERS)
          .map(([k, v]) => `<option value="${k}" ${k === filter ? 'selected' : ''}>${v}</option>`)
          .join('')}</select>
        <form id="atCF" class="row"><input id="atC" placeholder="Aller à une carte (nom)…" /><button class="btn ghost" type="submit">↵</button></form>
      </div>
      <div class="at-moment"><b>${U.esc(c.type === 'moment' ? c.title : c.name)}</b><span>${U.esc(c.type === 'moment' ? `${c.name} • ${c.place}` : label(c))}</span><small class="muted">${picks[c.id] ? '✅ choisie dans l’atelier' : status}</small></div>
      <p class="muted small">Touche la photo où l’athlète est <b>en action</b> dans son sport, net et en grand (pas de conférence de presse, de costume ni de podium). Seules les photos sous licence libre de Wikimedia Commons sont proposées. Une recherche en anglais marche mieux : « Nadal forehand », « Zidane header 1998 ».</p>
      <form class="at-search row" id="atF"><input id="atQ" placeholder="Autre recherche sur Commons…" value="${U.esc(extra || '')}"/><button class="btn blue" type="submit">🔎</button></form>
      <div class="at-grid" id="atG"><p class="muted">Recherche des photos…</p></div>
      <div class="row at-nav"><button class="btn ghost" id="atP">← Précédente</button><span class="muted">${i + 1} / ${cards.length}</span><button class="btn ghost" id="atS">Suivante →</button></div>
      <div class="row"><select id="atJ">${cards
        .map((m, k) => `<option value="${k}" ${k === i ? 'selected' : ''}>${picks[m.id] ? '✅' : '⬜'} ${U.esc(label(m))}</option>`)
        .join('')}</select><button class="btn green" id="atE">📤 Exporter mes choix</button></div>
    </div>`,
    { cls: 'atelier-sheet', sticky: true }
  );
  U.$('#atP', sh).onclick = () => M.atelier(i - 1);
  U.$('#atS', sh).onclick = () => M.atelier(i + 1);
  U.$('#atJ', sh).onchange = (e) => M.atelier(+e.target.value);
  U.$('#atFl', sh).onchange = (e) => {
    filter = e.target.value;
    M.atelier(0);
  };
  U.$('#atCF', sh).onsubmit = (e) => {
    e.preventDefault();
    const q = U.slug(U.$('#atC', sh).value || '');
    if (!q) return;
    const hit =
      SM.CARDS.find((x) => (x.type === 'athlete' || x.type === 'moment') && U.slug(x.type === 'moment' ? x.title : x.name) === q) ||
      SM.CARDS.find((x) => (x.type === 'athlete' || x.type === 'moment') && U.slug(label(x)).includes(q));
    if (hit) M.atelier(0, '', hit.id);
    else ui.toast('Aucune carte trouvée');
  };
  U.$('#atF', sh).onsubmit = (e) => {
    e.preventDefault();
    M.atelier(i, U.$('#atQ', sh).value.trim(), c.id);
  };
  U.$('#atE', sh).onclick = async () => {
    const p = getPicks();
    const lines = [];
    for (const cid of Object.keys(p).sort()) {
      const rest = ((await SM.actionFor(cid)) || []).filter((x) => x.file !== p[cid].file);
      lines.push(
        `  ${JSON.stringify(cid)}: [${[p[cid], ...rest]
          .slice(0, 5)
          .map((x) => '\n    ' + JSON.stringify(clean(x)))
          .join(',')}\n  ],`
      );
    }
    ioModal(
      'Exporter mes choix',
      `${lines.length} carte(s). Remplace les lignes correspondantes dans <code>src/data/action-photos/&lt;sport&gt;.js</code> (ou envoie ce texte dans la conversation).`,
      U.esc(lines.join('\n')),
      false
    );
  };

  // Les photos retenues par le script d'abord, puis la recherche en direct sur Commons
  let list = [];
  try {
    const seen = new Set();
    const add = (e, src) => {
      if (e && !seen.has(e.file)) {
        seen.add(e.file);
        list.push({ ...e, src });
      }
    };
    (await SM.actionEntries(c)).forEach((e) => add(e, 'data'));
    (await SM.liveCandidates(c, extra)).forEach((e) => add(e, 'live'));
  } catch (e) {}
  const grid = U.$('#atG', sh);
  if (!grid || !grid.isConnected) return;
  if (!list.length) {
    grid.innerHTML = `<p class="muted">${SM.photosBlocked ? 'Les photos ne peuvent pas se charger ici. Ouvre la version hébergée.' : 'Aucune photo libre trouvée. Essaie une autre recherche.'}</p>`;
    return;
  }
  const cur = picks[c.id] && picks[c.id].file;
  const badge = (e) =>
    e.bad
      ? `<em class="at-badge bad" title="${U.esc((e.why || []).join(', '))}">✗ ${e.s}</em>`
      : `<em class="at-badge ${e.k === 'a' ? 'a' : 'p'}" title="${U.esc((e.why || []).join(', '))}">${e.k === 'a' ? '🏃 action' : '🙂 portrait'} ${e.s}</em>`;
  grid.innerHTML = list
    .map(
      (e, k) =>
        `<div class="at-cell ${e.file === cur ? 'on' : ''}"><button class="at-pp ${e.file === cur ? 'on' : ''} ${e.bad ? 'is-bad' : ''}" data-k="${k}"><img src="${U.esc(thumbUrl(e, 330))}" loading="lazy" alt=""/>${badge(e)}${e.src === 'data' ? '<em class="at-src">★ retenue</em>' : ''}<span>${U.esc(e.file.replace(/\.[a-z]+$/i, ''))}</span></button><a class="at-cred" href="${U.esc(commonsPage(e.file))}" target="_blank" rel="noopener noreferrer">${U.esc(e.author)} — ${U.esc(e.license)} • ${e.w}×${e.h}</a></div>`
    )
    .join('');
  U.$$('.at-pp', grid).forEach(
    (b) =>
      (b.onclick = () => {
        const e = list[+b.dataset.k];
        const p = getPicks();
        p[c.id] = clean(e);
        try {
          localStorage.setItem(PICK_KEY, JSON.stringify(p));
        } catch (err) {}
        SM.setCustomPhoto(c, thumbUrl(e, 500));
        SM.sfx.coin();
        ui.toast('✅ Photo choisie');
        setTimeout(() => M.atelier(i + 1), 350);
      })
  );
};
SM.openWorkshop = (id) => M.atelier(0, '', id);
