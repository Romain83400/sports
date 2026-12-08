import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { O, cardName, cfg, resetCfg, saveCfg } from './client.js';
import { duelBind, duelView } from './duels.js';
import { marketBind, marketView } from './market.js';
import { ui } from '../../ui/ui.js';

export async function onlineView() {
  const tab = ui.sub.online || 'compte';
  const head = `<button class="back" data-mode="hub">‹ Jouer</button><h2 class="sec-title">🌐 En ligne</h2>
      <div class="seg">${[
        ['compte', '👤 Compte'],
        ['duels', '⚔️ Duels'],
        ['marche', '💰 Marché'],
        ['echanges', '🔁 Échanges'],
        ['classement', '🏅 Classement'],
      ]
        .map(([k, l]) => `<button class="seg-btn ${tab === k ? 'on' : ''}" data-on="${k}">${l}</button>`)
        .join('')}</div>`;
  if (!O.configured())
    return (
      head +
      `<div class="on-box"><h3>Connecter le serveur</h3><p class="muted">Le jeu en ligne utilise Supabase (gratuit). Crée un projet sur supabase.com, exécute le script <b>supabase.sql</b> fourni avec le jeu, puis colle ici l'URL du projet et la clé publique « anon ». Le guide est dans LISEZMOI.md.</p>
      <input id="onUrl" placeholder="https://xxxx.supabase.co"/><input id="onKey" placeholder="Clé anon (eyJ…)"/><button class="btn blue wide" id="onSave">Enregistrer</button></div>`
    );
  if (!O.logged())
    return (
      head +
      `<div class="on-box"><h3>Crée ton compte ou connecte-toi</h3><p class="muted">Ta collection sera sauvegardée en ligne et tu apparaîtras au classement.</p>
      <input id="onPseudo" placeholder="Pseudo (pour un nouveau compte)" maxlength="20"/><input id="onMail" type="email" placeholder="E-mail"/><input id="onPass" type="password" placeholder="Mot de passe (6 caractères min.)"/>
      <div class="row"><button class="btn ghost" id="onSignup">Créer un compte</button><button class="btn green" id="onLogin">Se connecter</button></div><p class="muted small" id="onMsg"></p>
      <button class="btn ghost small-btn" id="onReset">Changer de serveur</button></div>`
    );
  if (tab === 'compte')
    return (
      head +
      `<div class="on-box"><h3>👤 ${U.esc(O.pseudo())}</h3><p class="muted">Dernière sauvegarde en ligne : ${cfg.lastSync ? new Date(cfg.lastSync).toLocaleString('fr-FR') : 'jamais'}</p>
      <div class="row"><button class="btn green" id="onPush">☁️ Sauvegarder maintenant</button><button class="btn ghost" id="onPull">⬇️ Récupérer ma sauvegarde</button></div>
      <p class="muted small">La sauvegarde se fait aussi toute seule toutes les 2 minutes. « Récupérer » remplace la collection de cet appareil par celle du serveur (utile sur un nouveau téléphone).</p>
      <button class="btn red" id="onOut">Se déconnecter</button></div>`
    );
  if (tab === 'classement') return head + `<div class="on-box" id="onLb"><p class="muted">Chargement…</p></div>`;
  if (tab === 'marche') return head + marketView();
  if (tab === 'duels') return head + duelView();
  return (
    head +
    `<div class="on-box"><h3>Proposer un échange</h3><p class="muted small">Tu donnes un doublon, tu demandes une carte. La carte proposée est mise de côté jusqu'à l'échange ou l'annulation.</p>
      <select id="trGive"><option value="">Je donne… (mes doublons)</option>${SM.CARDS.filter((c) => {
        const o = SM.owned(c.id);
        return o && o.n > 1;
      })
        .map((c) => `<option value="${c.id}">${SM.RAR_ICON[c.rarity]} ${U.esc(cardName(c.id))} (×${SM.owned(c.id).n})</option>`)
        .join('')}</select>
      <input id="trWantQ" placeholder="Je veux… (tape un nom)" list="trList"/><datalist id="trList">${SM.CARDS.map((c) => `<option value="${U.esc(cardName(c.id))}">`).join('')}</datalist>
      <button class="btn blue wide" id="trPost">Publier l'offre</button></div><div class="on-box" id="onTr"><p class="muted">Chargement des offres…</p></div>`
  );
}
export async function onlineBind() {
  const main = U.$('#main');
  const tab = ui.sub.online || 'compte';
  const msg = (t) => {
    const m = U.$('#onMsg', main);
    if (m) m.textContent = t;
    else ui.toast(U.esc(t));
  };
  U.$$('[data-on]', main).forEach(
    (b) =>
      (b.onclick = () => {
        ui.sub.online = b.dataset.on;
        ui.render();
      })
  );
  const sv = U.$('#onSave', main);
  if (sv)
    sv.onclick = () => {
      cfg.url = U.$('#onUrl', main).value.trim();
      cfg.key = U.$('#onKey', main).value.trim();
      if (!/^https:\/\//.test(cfg.url) || cfg.key.length < 20) {
        ui.toast('URL ou clé invalide');
        return;
      }
      saveCfg();
      ui.render();
    };
  const rs = U.$('#onReset', main);
  if (rs)
    rs.onclick = () => {
      resetCfg();
      ui.render();
    };
  const su = U.$('#onSignup', main);
  if (su)
    su.onclick = async () => {
      const p = U.$('#onPseudo', main).value.trim();
      if (p.length < 3) {
        msg('Choisis un pseudo de 3 caractères minimum.');
        return;
      }
      try {
        msg('Création…');
        await O.signup(U.$('#onMail', main).value.trim(), U.$('#onPass', main).value, p);
        await O.pushSave();
        ui.toast('🎉 Compte créé !', 'gold');
        ui.render();
      } catch (e) {
        msg(e.message);
      }
    };
  const li = U.$('#onLogin', main);
  if (li)
    li.onclick = async () => {
      try {
        msg('Connexion…');
        await O.login(U.$('#onMail', main).value.trim(), U.$('#onPass', main).value);
        const cloud = await O.pullSave();
        if (cloud && cloud.data && cloud.data.coll && Object.keys(cloud.data.coll).length > SM.uniqueCount()) restoreModal(cloud);
        else await O.pushSave();
        ui.toast('✅ Connecté', 'green');
        ui.render();
      } catch (e) {
        msg(e.message === 'Failed to fetch' ? "Serveur injoignable (internet bloqué dans l'aperçu Claude)." : e.message);
      }
    };
  const ps = U.$('#onPush', main);
  if (ps)
    ps.onclick = async () => {
      try {
        await O.pushSave();
        ui.toast('☁️ Sauvegardé', 'green');
        ui.render();
      } catch (e) {
        ui.toast(U.esc(e.message));
      }
    };
  const pl = U.$('#onPull', main);
  if (pl)
    pl.onclick = async () => {
      try {
        const c = await O.pullSave();
        if (!c) {
          ui.toast('Aucune sauvegarde en ligne');
          return;
        }
        restoreModal(c);
      } catch (e) {
        ui.toast(U.esc(e.message));
      }
    };
  const out = U.$('#onOut', main);
  if (out)
    out.onclick = () => {
      O.logout();
      ui.render();
    };
  if (O.logged() && tab === 'classement') {
    const box = U.$('#onLb', main);
    try {
      const rows = await O.leaderboard();
      box.innerHTML = `<table class="lg-table"><tr><th>#</th><th>Joueur</th><th>Cartes</th><th>Niv.</th><th>Score</th></tr>${rows.map((r, i) => `<tr class="${r.id === O.uid() ? 'me' : ''}"><td>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td><td>${U.esc(r.pseudo)}</td><td>${r.uniq}</td><td>${r.level}</td><td><b>${U.fmt(r.score)}</b></td></tr>`).join('')}</table>`;
    } catch (e) {
      box.innerHTML = `<p class="muted">${U.esc(e.message)}</p>`;
    }
  }
  if (O.logged() && tab === 'marche') await marketBind(main);
  if (O.logged() && tab === 'duels') await duelBind(main);
  if (O.logged() && tab === 'echanges') {
    U.$('#trPost', main).onclick = async () => {
      const give = U.$('#trGive', main).value;
      const q = U.$('#trWantQ', main).value.trim().toLowerCase();
      const want = SM.CARDS.find((c) => cardName(c.id).toLowerCase() === q);
      if (!give || !want) {
        ui.toast('Choisis la carte donnée et une carte demandée existante');
        return;
      }
      try {
        await O.offer(give, want.id);
        ui.toast('📤 Offre publiée', 'green');
        ui.render();
      } catch (e) {
        ui.toast(U.esc(e.message));
      }
    };
    const box = U.$('#onTr', main);
    try {
      await O.collect();
      const [open, mine] = await Promise.all([O.trades(), O.myTrades()]);
      const others = open.filter((t) => t.from_id !== O.uid());
      const row = (t, act) => {
        const g = SM.cardById[t.give_card],
          w = SM.cardById[t.want_card];
        if (!g || !w) return '';
        return `<div class="tr-row"><div class="tr-c">${SM.cardHTML(g, { fin: t.give_fin || 'STANDARD' })}</div><div class="tr-mid"><small>${U.esc(t.from_pseudo || '')}</small>⇄<span class="muted small">${t.status === 'open' ? 'ouvert' : t.status === 'done' ? 'conclu' : 'annulé'}</span></div><div class="tr-c">${SM.cardHTML(w, { locked: !SM.owned(w.id) })}</div>${act}</div>`;
      };
      box.innerHTML = `<h3>Offres des autres joueurs</h3>${others.map((t) => row(t, `<button class="btn green" data-acc="${t.id}" ${SM.owned(t.want_card) && SM.owned(t.want_card).n > 1 ? '' : 'disabled'}>Accepter</button>`)).join('') || '<p class="muted">Aucune offre pour l\'instant.</p>'}
          <h3>Mes offres</h3>${mine.map((t) => row(t, t.status === 'open' ? `<button class="btn ghost" data-can="${t.id}">Annuler</button>` : '')).join('') || '<p class="muted">Aucune.</p>'}`;
      SM.hydrate(box);
      U.$$('[data-acc]', box).forEach(
        (b) =>
          (b.onclick = async () => {
            try {
              await O.accept(others.find((t) => String(t.id) === b.dataset.acc));
              SM.sfx.fanfare();
              ui.toast('🔁 Échange réussi !', 'gold');
              ui.render();
            } catch (e) {
              ui.toast(U.esc(e.message));
            }
          })
      );
      U.$$('[data-can]', box).forEach(
        (b) =>
          (b.onclick = async () => {
            try {
              await O.cancel(mine.find((t) => String(t.id) === b.dataset.can));
              ui.toast('Offre annulée, carte rendue');
              ui.render();
            } catch (e) {
              ui.toast(U.esc(e.message));
            }
          })
      );
    } catch (e) {
      box.innerHTML = `<p class="muted">${U.esc(e.message)}</p>`;
    }
  }
}
function restoreModal(cloud) {
  const n = Object.keys(cloud.data.coll || {}).length;
  const sh = ui.modal(
    `<h2>☁️ Sauvegarde trouvée</h2><p>Sauvegarde du ${new Date(cloud.updated_at).toLocaleString('fr-FR')} : <b>${n} cartes</b>, niveau ${cloud.data.level}. Sur cet appareil : ${SM.uniqueCount()} cartes.</p><div class="row"><button class="btn ghost" id="rsNo">Garder cet appareil</button><button class="btn green" id="rsYes">Récupérer la sauvegarde</button></div>`
  );
  U.$('#rsNo', sh).onclick = () => {
    ui.closeModal();
    O.pushSave().catch(() => {});
  };
  U.$('#rsYes', sh).onclick = () => {
    localStorage.setItem(SM.SAVE_KEY, JSON.stringify(cloud.data));
    location.reload();
  };
}
