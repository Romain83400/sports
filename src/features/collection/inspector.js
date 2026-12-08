/* Recadrage : glisser la photo sur la carte, curseur pour zoomer */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { ui } from '../../ui/ui.js';
import { creditHTML } from '../photos/photo-score.js';

ui.cropMode = (sheet, card) => {
  const photos = U.$$('.c-photo.ok', card);
  if (!photos.length) {
    ui.toast('Pas encore de photo à recadrer');
    return;
  }
  let idx = 0;
  const zone = U.$('.insp-card', sheet);
  zone.classList.remove('tilt-zone');
  card.classList.remove('tilt', 'tilting');
  card.style.removeProperty('--rx');
  card.style.removeProperty('--ry');
  card.classList.add('cropping');
  const keyOf = () => photos[idx].dataset.pk;
  let f = Object.assign({ x: 50, y: 25, z: 1 }, SM.getFrame(keyOf()) || {});
  const panel = document.createElement('div');
  panel.className = 'crop-panel';
  panel.innerHTML = `<p class="muted">Fais glisser la photo sur la carte pour la placer.</p><label class="crop-zoom">🔍 Zoom <input type="range" min="1" max="3" step="0.05" value="${f.z}" id="cz"/></label>${photos.length > 1 ? '<div class="row"><button class="btn ghost" data-ph="0">Photo gauche</button><button class="btn ghost" data-ph="1">Photo droite</button></div>' : ''}<div class="row"><button class="btn ghost" id="crR">↺ Auto</button><button class="btn green" id="crOk">✓ Valider</button></div>`;
  U.$('.insp-info', sheet).prepend(panel);
  const apply = () => SM.setFrame(keyOf(), { x: Math.round(f.x), y: Math.round(f.y), z: +f.z });
  let drag = null;
  card.onpointerdown = (e) => {
    e.preventDefault();
    card.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, fx: f.x, fy: f.y };
  };
  card.onpointermove = (e) => {
    if (!drag) return;
    const r = card.getBoundingClientRect();
    const k = 100 / (f.z * 0.9);
    f.x = U.clamp(drag.fx - ((e.clientX - drag.x) / r.width) * k, 0, 100);
    f.y = U.clamp(drag.fy - ((e.clientY - drag.y) / r.height) * k, 0, 100);
    apply();
  };
  card.onpointerup = card.onpointercancel = () => {
    drag = null;
  };
  U.$('#cz', panel).oninput = (e) => {
    f.z = +e.target.value;
    apply();
  };
  U.$$('[data-ph]', panel).forEach(
    (b) =>
      (b.onclick = () => {
        idx = +b.dataset.ph;
        f = Object.assign({ x: 50, y: 25, z: 1 }, SM.getFrame(keyOf()) || {});
        U.$('#cz', panel).value = f.z;
      })
  );
  U.$('#crR', panel).onclick = () => {
    SM.setFrame(keyOf(), null);
    f = { x: 50, y: 25, z: 1 };
    U.$('#cz', panel).value = 1;
  };
  U.$('#crOk', panel).onclick = () => {
    card.onpointerdown = card.onpointermove = card.onpointerup = null;
    card.classList.remove('cropping');
    card.classList.add('tilt');
    zone.classList.add('tilt-zone');
    panel.remove();
    SM.sfx.click();
    ui.toast('✂️ Cadrage enregistré');
  };
};

ui.photosBlocked = () =>
  ui.toast(
    "📷 Les photos ne peuvent pas se charger ici (aperçu Claude). Elles s'affichent automatiquement dans la version téléchargée ou hébergée."
  );

/* ======================= INSPECTEUR DE CARTE ======================= */
const UPG = { HOLO: 0.5, GLACE: 0.8, REFRACTEUR: 1.2, OR: 2, GALAXIE: 3, PRISME: 4 };
ui.inspect = (id) => {
  const c = SM.cardById[id];
  if (!c) return;
  const o = SM.owned(id);
  const R = SM.RARITIES[c.rarity];
  const sp = SM.sportById[c.sport];
  if (o && o.new) {
    o.new = false;
    SM.persist();
  }
  const finList = o
    ? SM.FIN_ORDER.filter((f) => o.fin[f] > 0)
        .map((f) => `<span class="fin-chip f-${f}">${SM.FINISHES[f].label} ×${o.fin[f]}</span>`)
        .join('')
    : '';
  const nextFin = o ? SM.FIN_ORDER[SM.FINISHES[o.best].rank + 1] : null;
  const upCost = nextFin && UPG[nextFin] ? Math.round(R.craft * UPG[nextFin]) : 0;
  const inVit = SM.save.vitrine.includes(id);
  const sheet = ui.modal(
    `
      <div id="inspector">
        <div class="insp-card tilt-zone">${SM.cardHTML(c, { locked: !o, cls: 'big' })}</div>
        <div class="insp-info">
          <div class="insp-rar" style="color:${R.color}">${SM.RAR_ICON[c.rarity]} ${R.label}</div>
          <h2>${U.esc(c.type === 'moment' ? c.title : c.name)}</h2>
          <p class="muted">${c.type === 'moment' ? U.esc(c.name) + ' • ' : ''}${U.flag(c.cc)} ${U.esc(U.country(c.cc))} • ${sp.icon} ${U.esc(sp.name)}</p>
          ${c.text ? `<p class="insp-quote">« ${U.esc(c.text)} »</p>` : ''}
          ${o ? `<div class="insp-own">Possédée ×${o.n} ${finList}</div><div class="muted">Valeur au score : ⭐ ${U.fmt(SM.cardValue(c, o.best))}</div>` : `<div class="insp-own miss">Pas encore dans ta collection</div>`}
          <div class="insp-actions">
            ${o ? `<button class="btn ${inVit ? 'ghost' : 'green'}" id="iVit">${inVit ? '📌 Retirer de la vitrine' : '📌 Épingler en vitrine'}</button>` : ''}
            ${o && nextFin && upCost ? `<button class="btn purple" id="iUp">✨ Finition ${SM.FINISHES[nextFin].label} (${U.fmt(upCost)} 💎)</button>` : ''}
            ${o && o.n > 1 ? `<button class="btn ghost" id="iRec">♻️ Recycler 1 doublon (+${R.recycle} 💎)</button>` : ''}
            ${o && SM.save.settings.photos ? `<div class="row photo-row"><button class="btn ghost" id="iPhoto">🖼️ Autre photo</button><button class="btn ghost" id="iCrop">✂️ Recadrer</button><button class="btn ghost" id="iUpload">📁 Ma photo</button>${c.type === 'athlete' || c.type === 'moment' ? '<button class="btn ghost" id="iAtelier">🔬 Atelier</button>' : ''}</div><input type="file" id="iFile" accept="image/*" hidden />` : ''}
            ${!o && c.type === 'limited' ? `<div class="insp-own miss">⏳ ${c.season === SM.seasonId() ? 'Disponible uniquement dans le booster Édition limitée et le passe de saison' : 'Saison terminée : cette carte ne peut plus être obtenue'}</div>` : ''}
            ${!o && c.type !== 'limited' ? `<button class="btn purple" id="iCraft">🔨 Fabriquer (${U.fmt(R.craft)} 💎)</button>` : ''}
          </div>
          <div id="photoPick" class="photo-pick hidden"></div>
          <p class="muted small photo-credit" id="iCredit">Photos : Wikimedia Commons (licences libres).</p>
        </div>
      </div>`,
    { cls: 'insp-sheet' }
  );
  SM.hydrate && SM.hydrate(sheet);
  const big = U.$('.insp-card .card', sheet);
  /* Crédit obligatoire (CC BY / BY-SA) : « Photo : Auteur — Licence », lien vers la page Commons.
     Le texte vient de Commons : creditHTML() le nettoie et l'échappe. */
  const fillCredit = async () => {
    const el = U.$('#iCredit', sheet);
    if (!el || !SM.photoCredit) return;
    const keys = [...new Set(U.$$('img.c-photo', big).map((im) => im.dataset.pk))];
    const parts = [];
    for (const k of keys) {
      let cr = null;
      try {
        cr = await SM.photoCredit(k);
      } catch (e) {}
      if (cr && cr.own) parts.push('Photo : la tienne');
      else if (cr && cr.file) parts.push(creditHTML(cr));
    }
    if (parts.length && el.isConnected) el.innerHTML = parts.join('<br />');
  };
  fillCredit();
  U.$$('img.c-photo', big).forEach((im) => im.addEventListener('load', fillCredit));
  big.classList.add('tilt');
  const re = () => {
    ui.inspect(id);
    if (ui.current() !== 'shop') ui.render();
  };
  const b1 = U.$('#iVit', sheet);
  if (b1)
    b1.onclick = () => {
      const v = SM.save.vitrine;
      if (inVit) SM.save.vitrine = v.filter((x) => x !== id);
      else {
        if (v.length >= 5) v.pop();
        v.unshift(id);
      }
      SM.persist();
      SM.sfx.click();
      re();
    };
  const b2 = U.$('#iUp', sheet);
  if (b2)
    b2.onclick = () => {
      if (SM.save.shards < upCost) {
        SM.sfx.bad();
        ui.toast(`Il te faut ${U.fmt(upCost)} 💎`);
        return;
      }
      SM.save.shards -= upCost;
      o.fin[nextFin] = (o.fin[nextFin] || 0) + 1;
      o.n++;
      o.best = nextFin;
      SM.addXP(20);
      SM.persist();
      SM.sfx.flip('EPIQUE');
      const r = big.getBoundingClientRect();
      SM.fx.sparkles(r.left + r.width / 2, r.top + r.height / 2, ['#fff', '#f0abfc', '#a5f3fc'], 40);
      ui.toast(`✨ Nouvelle finition ${SM.FINISHES[nextFin].label} !`);
      re();
    };
  const b3 = U.$('#iRec', sheet);
  if (b3)
    b3.onclick = () => {
      if (SM.removeCopy(id)) {
        SM.save.shards += R.recycle;
        SM.save.stats.recycled++;
        SM.track('recycle', 1);
        SM.persist();
        SM.sfx.coin();
        re();
      }
    };
  const bp = U.$('#iPhoto', sheet);
  if (bp)
    bp.onclick = async () => {
      const box = U.$('#photoPick', sheet);
      box.classList.remove('hidden');
      box.innerHTML = '<p class="muted">Recherche de photos…</p>';
      let list = [];
      try {
        list = SM.photoCandidates ? await SM.photoCandidates(c) : [];
      } catch (e) {}
      if (!list.length) {
        box.innerHTML = `<p class="muted">${SM.photosBlocked ? 'Photos indisponibles ici (aperçu sans internet). Ouvre la version téléchargée ou hébergée.' : 'Aucune autre photo trouvée.'}</p>`;
        return;
      }
      box.innerHTML = `<div class="pp-grid">${list.map((u, i) => `<button class="pp" data-i="${i}"><img src="${U.esc(u)}" loading="lazy" alt=""/></button>`).join('')}<button class="pp reset" data-i="-1">↺ Auto</button></div>`;
      U.$$('.pp', box).forEach(
        (b) =>
          (b.onclick = () => {
            const i = +b.dataset.i;
            SM.setCustomPhoto(c, i < 0 ? null : list[i]);
            SM.sfx.click();
            re();
          })
      );
    };
  const ba = U.$('#iAtelier', sheet);
  if (ba && SM.openWorkshop) ba.onclick = () => SM.openWorkshop(c.id);
  const bc = U.$('#iCrop', sheet);
  if (bc) bc.onclick = () => ui.cropMode(sheet, big);
  const bu = U.$('#iUpload', sheet),
    fi = U.$('#iFile', sheet);
  if (bu) {
    bu.onclick = () => fi.click();
    fi.onchange = () => {
      const file = fi.files && fi.files[0];
      if (!file) return;
      const rd = new FileReader();
      rd.onload = () => {
        const img = new Image();
        img.onload = () => {
          const m = 640 / Math.max(img.width, img.height),
            sc = Math.min(1, m);
          const cv = document.createElement('canvas');
          cv.width = Math.round(img.width * sc);
          cv.height = Math.round(img.height * sc);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          try {
            SM.setCustomPhoto(c, cv.toDataURL('image/jpeg', 0.85));
            ui.toast('📁 Photo ajoutée à la carte');
            re();
          } catch (e) {
            ui.toast("Mémoire du navigateur pleine : impossible d'ajouter la photo");
          }
        };
        img.src = rd.result;
      };
      rd.readAsDataURL(file);
    };
  }
  const b4 = U.$('#iCraft', sheet);
  if (b4)
    b4.onclick = () => {
      if (SM.save.shards < R.craft) {
        SM.sfx.bad();
        ui.toast(`Il te faut ${U.fmt(R.craft)} 💎`);
        return;
      }
      SM.save.shards -= R.craft;
      SM.addCard(c, 'STANDARD');
      SM.save.coll[c.id].new = false;
      SM.save.stats.crafts++;
      SM.addXP(15);
      SM.track('new', 1);
      SM.persist();
      SM.sfx.flip(c.rarity);
      const r = big.getBoundingClientRect();
      SM.fx.burst(r.left + r.width / 2, r.top + r.height / 2, [R.color, R.glow, '#fff'], 60);
      ui.toast(`🔨 ${U.esc(c.name)} ajouté(e) à ta collection !`);
      re();
    };
  ui.refreshHUD();
};
