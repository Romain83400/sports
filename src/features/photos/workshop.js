/* ======================= ATELIER PHOTOS ======================= */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { M } from '../modes.js';
import { ioModal } from '../settings/settings.js';
import { ui } from '../../ui/ui.js';

const PICK_KEY = 'sm7_moment_picks';
const getPicks = () => {
  try {
    return JSON.parse(localStorage.getItem(PICK_KEY) || '{}');
  } catch (e) {
    return {};
  }
};
M.atelier = async (i, extra) => {
  const moms = SM.CARDS.filter((c) => c.type === 'moment');
  i = (i + moms.length) % moms.length;
  const c = moms[i];
  const picks = getPicks();
  const done = moms.filter((m) => picks[m.title]).length;
  const sh = ui.modal(
    `<div id="atelier">
      <div class="at-head"><h2>🖼️ Atelier photos</h2><span class="muted">${done} / ${moms.length} validés</span></div>
      <div class="at-moment"><b>${U.esc(c.title)}</b><span>${U.esc(c.name)} • ${U.esc(c.place)}</span><small class="muted">« ${U.esc(c.text || '')} »</small></div>
      <p class="muted small">Touche la photo qui montre vraiment ce moment. Si aucune ne va, tape une recherche (en anglais, ça marche mieux) : « Messi trophy 2022 », « Zidane header 1998 »…</p>
      <form class="at-search row" id="atF"><input id="atQ" placeholder="Autre recherche…" value="${U.esc(extra || '')}"/><button class="btn blue" type="submit">🔎</button></form>
      <div class="at-grid" id="atG"><p class="muted">Recherche des photos…</p></div>
      <div class="row at-nav"><button class="btn ghost" id="atP">← Précédent</button><button class="btn ghost" id="atS">Passer →</button></div>
      <div class="row"><select id="atJ">${moms.map((m, k) => `<option value="${k}" ${k === i ? 'selected' : ''}>${picks[m.title] ? '✅' : '⬜'} ${U.esc(m.title)}</option>`).join('')}</select><button class="btn green" id="atE">📤 Exporter mes choix</button></div>
    </div>`,
    { cls: 'atelier-sheet', sticky: true }
  );
  U.$('#atP', sh).onclick = () => M.atelier(i - 1);
  U.$('#atS', sh).onclick = () => M.atelier(i + 1);
  U.$('#atJ', sh).onchange = (e) => M.atelier(+e.target.value);
  U.$('#atF', sh).onsubmit = (e) => {
    e.preventDefault();
    M.atelier(i, U.$('#atQ', sh).value.trim());
  };
  U.$('#atE', sh).onclick = () => {
    const p = getPicks();
    const lines = Object.keys(p)
      .map((t) => `${t}|${p[t].file}`)
      .join('\n');
    ioModal(
      'Exporter mes choix',
      `${Object.keys(p).length} moment(s) validé(s). Copie ce texte et envoie-le dans la conversation : il sera intégré au jeu pour tout le monde.`,
      U.esc(lines),
      false
    );
  };
  const list = await SM.photoWorkshop(c, extra);
  const grid = U.$('#atG', sh);
  if (!grid) return;
  if (!list.length) {
    grid.innerHTML = `<p class="muted">${SM.photosBlocked ? 'Les photos ne peuvent pas se charger ici. Ouvre la version téléchargée.' : 'Aucune photo trouvée. Essaie une autre recherche.'}</p>`;
    return;
  }
  const cur = picks[c.title] && picks[c.title].url;
  grid.innerHTML = list
    .map(
      (it, k) =>
        `<button class="at-pp ${it.url === cur ? 'on' : ''}" data-k="${k}"><img src="${U.esc(it.url)}" loading="lazy" alt=""/><span>${U.esc(it.title.replace(/^File:/, '').replace(/\.[a-z]+$/i, ''))}</span></button>`
    )
    .join('');
  U.$$('.at-pp', grid).forEach(
    (b) =>
      (b.onclick = () => {
        const it = list[+b.dataset.k];
        const p = getPicks();
        p[c.title] = { file: it.title.replace(/^File:/, ''), url: it.url };
        try {
          localStorage.setItem(PICK_KEY, JSON.stringify(p));
        } catch (e) {}
        SM.setCustomPhoto(c, it.url);
        SM.sfx.coin();
        ui.toast('✅ Photo validée');
        setTimeout(() => M.atelier(i + 1), 350);
      })
  );
};
