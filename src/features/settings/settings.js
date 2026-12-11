/* ======================= RÉGLAGES & MODE TEST ======================= */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { M } from '../modes.js';
import { ui } from '../../ui/ui.js';
import { diagText } from '../../app/diag.js';
import { isNative } from '../../app/platform.js';

M.settings = () => {
  const s = SM.save.settings;
  const tog = (k, l, d) =>
    `<label class="toggle"><span><b>${l}</b><small>${d}</small></span><input type="checkbox" data-set="${k}" ${s[k] ? 'checked' : ''}/><i></i></label>`;
  const sheet = ui.modal(`<h2>Réglages</h2>
      ${tog('sound', 'Son', 'Effets sonores synthétisés')}
      ${tog('vibrate', 'Vibrations', 'Retour haptique sur mobile')}
      ${tog('reduceFx', 'Effets réduits', 'Moins de particules (appareils modestes)')}
      ${tog('photos', 'Photos des athlètes', 'Charge automatiquement les photos Wikipédia / Commons des athlètes et des moments. Nécessite internet.')}
      <div class="set-block row"><button class="btn gold" id="atelier">🖼️ Atelier photos</button><button class="btn ghost" id="clrPh">🔄 Recharger les photos</button></div>
      <div class="set-block row"><button class="btn ghost" id="autoFr">🙂 Recadrage auto sur le visage : ${SM.save.settings.autoFrame === false ? 'non' : 'oui'}</button></div>
      ${isNative() ? '' : `<div class="set-block">${SM.pwa.canInstall() ? '<button class="btn blue wide" id="install">📲 Installer l\'appli</button>' : `<p class="muted">📲 Pour installer l'appli : sur iPhone, bouton Partager puis « Sur l'écran d'accueil » ; sur Android ou ordinateur, menu du navigateur puis « Installer l'application ».</p>`}</div>`}
      <div class="set-block row"><button class="btn ghost" id="exp">💾 Exporter</button><button class="btn ghost" id="imp">📂 Importer</button></div>
      <div class="set-block row"><button class="btn ghost" id="test">🛠️ Mode test</button><button class="btn red" id="reset">🗑️ Réinitialiser</button></div>
      <p class="muted small">SportsMasters v7 • ${SM.CARDS.length} cartes • ${SM.SPORTS.length} sports. Noms d'athlètes réels, photos issues de Wikipédia / Wikimedia Commons, aucun logo officiel.</p>
      <button class="set-diag" type="button" id="diagCopy">Copier le journal de diagnostic</button>`);
  U.$$('[data-set]', sheet).forEach(
    (i) =>
      (i.onchange = () => {
        s[i.dataset.set] = i.checked;
        SM.persist();
        if (i.dataset.set === 'photos') ui.render();
      })
  );
  U.$('#atelier', sheet).onclick = () => M.atelier(0);
  const af = U.$('#autoFr', sheet);
  if (af)
    af.onclick = () => {
      SM.save.settings.autoFrame = SM.save.settings.autoFrame === false;
      SM.persist();
      af.textContent = `🙂 Recadrage auto sur le visage : ${SM.save.settings.autoFrame ? 'oui' : 'non'}`;
      U.$$('img.c-photo[data-pk]').forEach((im) => SM.reframe(im.dataset.pk));
    };
  U.$('#clrPh', sheet).onclick = () => {
    SM.clearPhotoCache();
    SM.clearFaceCache && SM.clearFaceCache();
    ui.toast('🔄 Photos rechargées');
    ui.closeModal();
    ui.render();
  };
  const ins = U.$('#install', sheet);
  if (ins) ins.onclick = () => SM.pwa.install();
  U.$('#exp', sheet).onclick = () => {
    const txt = btoa(unescape(encodeURIComponent(JSON.stringify(SM.save))));
    ioModal('Exporter ma sauvegarde', 'Copie ce texte et garde-le précieusement :', txt, false);
  };
  U.$('#imp', sheet).onclick = () => ioModal('Importer une sauvegarde', 'Colle ici le texte exporté :', '', true);
  U.$('#reset', sheet).onclick = () => {
    const sh = ui.modal(
      `<h2>Tout effacer ?</h2><p class="muted">Ta collection, tes boosters et ta progression seront supprimés définitivement.</p><div class="row"><button class="btn ghost" id="no">Annuler</button><button class="btn red" id="yes">Oui, effacer</button></div>`
    );
    U.$('#no', sh).onclick = ui.closeModal;
    U.$('#yes', sh).onclick = SM.resetSave;
  };
  U.$('#test', sheet).onclick = testModal;
  // Journal de diagnostic (app/diag.js) : à envoyer quand un problème arrive (retour inattendu à la boutique…)
  U.$('#diagCopy', sheet).onclick = () => {
    const txt = diagText();
    try {
      navigator.clipboard.writeText(txt).then(
        () => ui.toast('📋 Journal copié : colle-le dans ton message.'),
        () => ioModal('Journal de diagnostic', 'Copie ce texte et envoie-le :', U.esc(txt), false)
      );
    } catch (e) {
      ioModal('Journal de diagnostic', 'Copie ce texte et envoie-le :', U.esc(txt), false);
    }
  };
};

export function ioModal(title, sub, val, isImport) {
  const sh = ui.modal(
    `<h2>${title}</h2><p class="muted">${sub}</p><textarea id="io" rows="6">${val}</textarea><div class="row"><button class="btn ghost" id="ioC">Fermer</button><button class="btn blue" id="ioA">${isImport ? 'Importer' : 'Copier'}</button></div>`
  );
  U.$('#ioC', sh).onclick = ui.closeModal;
  U.$('#ioA', sh).onclick = () => {
    const ta = U.$('#io', sh);
    if (!isImport) {
      ta.select();
      try {
        navigator.clipboard.writeText(ta.value);
      } catch (e) {
        document.execCommand('copy');
      }
      ui.toast('Copié !');
      return;
    }
    try {
      const d = JSON.parse(decodeURIComponent(escape(atob(ta.value.trim()))));
      if (!d.coll) throw 0;
      SM.dropPendingSave(); // sinon l'ancienne partie serait réécrite par-dessus en quittant la page
      localStorage.setItem(SM.SAVE_KEY, JSON.stringify(d));
      location.reload();
    } catch (e) {
      ui.toast('Texte invalide');
    }
  };
}
function testModal() {
  const sh = ui.modal(`<h2>Mode test</h2><p class="muted">Pour tester l'équilibrage et les animations.</p>
      <div class="grid2"><button class="btn gold" data-t="coins">+10 000 🪙</button><button class="btn purple" data-t="shards">+5 000 💎</button>
      <button class="btn blue" data-t="packs">+5 boosters de chaque</button><button class="btn green" data-t="timers">Recharger gratuits & roue</button>
      <button class="btn ghost" data-t="xp">+1 000 XP</button><button class="btn ghost" data-t="cards">+50 cartes au hasard</button></div>
      <h3>Forcer la dernière carte du prochain booster</h3>
      <div class="grid2">${['LEGENDAIRE', 'MYTHIQUE', 'PEPITE', 'MOMENT', 'RIVALITE', 'ICONE'].map((r) => `<button class="btn ghost" data-f="${r}">${SM.RAR_ICON[r]} ${SM.RARITIES[r].label}</button>`).join('')}<button class="btn red" data-f="GOD" style="grid-column:1/-1">🔥 GOD PACK</button></div>
      <h3>Forcer la finition</h3>
      <div class="grid2">${SM.FIN_ORDER.filter((f) => f !== 'STANDARD')
        .map((f) => `<button class="btn ghost" data-ff="${f}">${SM.FINISHES[f].label}</button>`)
        .join('')}</div>
      <p class="muted">Actuellement : ${SM.getForced() || 'taux normaux'} ${SM.getForcedFin() ? '• ' + SM.getForcedFin() : ''}</p>`);
  U.$$('[data-ff]', sh).forEach(
    (b) =>
      (b.onclick = () => {
        SM.setForcedFin(b.dataset.ff);
        ui.toast(`🛠️ Finition forcée : ${SM.FINISHES[b.dataset.ff].label}`);
        ui.closeModal();
      })
  );
  U.$$('[data-t]', sh).forEach(
    (b) =>
      (b.onclick = () => {
        const t = b.dataset.t;
        const s = SM.save;
        if (t === 'coins') s.coins += 10000;
        if (t === 'shards') s.shards += 5000;
        if (t === 'xp') SM.addXP(1000);
        if (t === 'packs')
          Object.keys(SM.PACKS)
            .filter((k) => k !== 'free')
            .forEach((k) => (s.packs[k] = (s.packs[k] || 0) + 5));
        if (t === 'timers') {
          s.freeCharges = SM.FREE_MAX;
          s.wheel.date = '';
          s.wheel.paid = 0;
          s.daily.last = '';
          s.mini.earned = 0;
        }
        if (t === 'cards') for (let i = 0; i < 50; i++) SM.addCard(U.pick(SM.CARDS), SM.rollFinish(3));
        SM.persist();
        ui.refreshHUD();
        ui.toast('🛠️ Fait !');
        SM.sfx.coin();
      })
  );
  U.$$('[data-f]', sh).forEach(
    (b) =>
      (b.onclick = () => {
        SM.setForced(b.dataset.f);
        ui.toast(`🛠️ Prochain booster : ${b.dataset.f}`);
        ui.closeModal();
      })
  );
}
