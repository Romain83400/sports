import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { rand } from '../extras-state.js';
import { ROLES, myTeam, statOf, synergy } from '../league/league.js';
import { O } from './client.js';
import { hideBlocked, moderationBind, playerTag } from './moderation.js';
import { DS, DUEL_MAX } from './duel-state.js';
import { ui } from '../../ui/ui.js';

const oppTeam = (p) => {
  const t = p.team;
  const arr = Array.isArray(t) ? t.map((id) => ({ id, fin: 'STANDARD' })) : t && Array.isArray(t.cards) ? t.cards : [];
  const cards = arr.map((x) => (x && SM.cardById[x.id] ? { c: SM.cardById[x.id], fin: SM.FINISHES[x.fin] ? x.fin : 'STANDARD' } : null));
  return cards.length === 5 && cards.every(Boolean) ? cards : null;
};
const oppElo = (p) => (p.team && !Array.isArray(p.team) && p.team.elo) || 1000;
const power = (cards) =>
  Math.round(ROLES.reduce((a, ro, k) => a + statOf(cards[k].c, ro.st, cards[k].fin), 0) / 5 + synergy(cards.map((x) => x.c)) / 2);
const myDuelTeam = () => {
  const t = myTeam();
  return t.length === 5 && t.every((c) => c && SM.owned(c.id)) ? t.map((c) => ({ c, fin: SM.owned(c.id).best || 'STANDARD' })) : null;
};
export function duelView() {
  const d = DS(),
    mine = myDuelTeam();
  return `<div class="on-box du-head"><div><h3>⚔️ Duels</h3><p class="muted small">Ton équipe de Ligue affronte l'équipe d'un vrai joueur, même s'il n'est pas connecté. Chaque poste joue contre le même poste adverse.</p></div>
      <div class="du-stats"><div><b>${d.elo}</b><small>Cote</small></div><div><b>${d.w}</b><small>Victoires</small></div><div><b>${d.l}</b><small>Défaites</small></div><div><b>${Math.max(0, DUEL_MAX - d.n)}/${DUEL_MAX}</b><small>Récompensés aujourd'hui</small></div></div>
      ${mine ? `<div class="du-mine">${mine.map((x) => `<div class="du-mc">${SM.cardHTML(x.c, { fin: x.fin })}</div>`).join('')}</div><p class="muted small">Puissance de ton équipe : <b>${power(mine)}</b>. Tu la modifies dans Jouer &gt; Ligue.</p>` : `<p class="du-warn">Il te faut une équipe complète de 5 cartes. Compose-la dans Jouer &gt; Ligue (bouton « Équipe auto »).</p>`}</div>
      <div class="on-box"><h3>Adversaires</h3><div id="duList"><p class="muted">Recherche d'adversaires…</p></div></div>
      ${
        d.hist && d.hist.length
          ? `<div class="on-box"><h3>Derniers duels</h3>${d.hist
              .slice(0, 8)
              .map(
                (h) =>
                  `<div class="du-h ${h.r}"><span>${h.r === 'w' ? '🏆' : h.r === 'l' ? '😤' : '🤝'} ${U.esc(h.p)}</span><b>${h.s}</b><small>${h.de > 0 ? '+' : ''}${h.de}</small></div>`
              )
              .join('')}</div>`
          : ''
      }`;
}
export async function duelBind(main) {
  const box = U.$('#duList', main);
  if (!box) return;
  try {
    await O.pushProfile().catch(() => {});
    const rows = await O.req(`/rest/v1/profiles?select=id,pseudo,level,score,team&id=neq.${O.uid()}&order=updated_at.desc&limit=80`);
    const me = DS().elo;
    const opps = hideBlocked(rows, (p) => p.id)
      .map((p) => ({ p, cards: oppTeam(p), elo: oppElo(p) }))
      .filter((o) => o.cards)
      .sort((a, b) => Math.abs(a.elo - me) - Math.abs(b.elo - me))
      .slice(0, 8);
    const mine = myDuelTeam();
    box.innerHTML = opps.length
      ? opps
          .map(
            (o, i) =>
              `<div class="du-opp"><div class="du-oi"><b>${playerTag(o.p.id, o.p.pseudo)}</b><small>Niv. ${o.p.level} • Cote ${o.elo} • Puissance ${power(o.cards)}</small><div class="du-ot">${o.cards.map((x) => `<div class="du-oc">${SM.cardHTML(x.c, { fin: x.fin })}</div>`).join('')}</div></div><button class="btn ${mine ? 'green' : 'ghost'}" data-duel="${i}" ${mine ? '' : 'disabled'}>Défier</button></div>`
          )
          .join('')
      : '<p class="muted">Aucun adversaire pour l\'instant. Les autres joueurs apparaissent ici dès qu\'ils ont une équipe de Ligue complète et une sauvegarde en ligne.</p>';
    SM.hydrate(box);
    moderationBind(box, () => duelBind(main));
    U.$$('[data-duel]', box).forEach((b) => (b.onclick = () => duelMatch(opps[+b.dataset.duel])));
  } catch (e) {
    box.innerHTML = `<p class="muted">${U.esc(e.message === 'Failed to fetch' ? 'Serveur injoignable.' : e.message)}</p>`;
  }
}
function duelMatch(opp) {
  const mine = myDuelTeam();
  if (!mine || !opp) return;
  const d = DS(),
    rewarded = d.n < DUEL_MAX;
  const synM = synergy(mine.map((x) => x.c)),
    synB = synergy(opp.cards.map((x) => x.c));
  const duels = ROLES.map((ro, k) => {
    const A = mine[k],
      B = opp.cards[k];
    return {
      ro,
      A,
      B,
      va: statOf(A.c, ro.st, A.fin) + Math.round(synM / 2) + rand(-5, 5),
      vb: statOf(B.c, ro.st, B.fin) + Math.round(synB / 2) + rand(-5, 5),
    };
  });
  const my = duels.filter((x) => x.va > x.vb).length,
    op = duels.filter((x) => x.vb > x.va).length;
  const res = my > op ? 'w' : my < op ? 'l' : 'd',
    score = res === 'w' ? 1 : res === 'l' ? 0 : 0.5;
  const E = 1 / (1 + Math.pow(10, (opp.elo - d.elo) / 400));
  const de = Math.round(32 * (score - E));
  d.elo = Math.max(100, d.elo + de);
  if (res === 'w') d.w++;
  else if (res === 'l') d.l++;
  const coins = rewarded ? (res === 'w' ? 150 + Math.max(0, Math.round((opp.elo - 1000) / 10)) : res === 'd' ? 70 : 35) : 0;
  if (rewarded) {
    d.n++;
    SM.save.coins += coins;
    SM.addXP(res === 'w' ? 40 : 15);
  }
  SM.track && SM.track('arena', 1);
  if (res === 'w') SM.save.stats.arenaWins = (SM.save.stats.arenaWins || 0) + 1;
  d.hist = [{ p: opp.p.pseudo, r: res, s: `${my} – ${op}`, de }].concat(d.hist || []).slice(0, 20);
  SM.persist();
  O.pushProfile().catch(() => {});
  const sh = ui.modal(
    `<div class="lg-match"><h2>${U.esc(O.pseudo() || 'Toi')} <span>vs</span> ${U.esc(opp.p.pseudo)}</h2><div class="lg-score"><b id="scA">0</b> – <b id="scB">0</b></div>
      <div class="lg-duels">${duels.map((x, k) => `<div class="lg-duel" data-k="${k}"><div class="ld-side">${SM.cardHTML(x.A.c, { fin: x.A.fin })}<b>${x.va}</b></div><div class="ld-mid">${x.ro.i}<small>${x.ro.l}</small></div><div class="ld-side">${SM.cardHTML(x.B.c, { fin: x.B.fin })}<b>${x.vb}</b></div></div>`).join('')}</div>
      <div class="lg-final hidden"><h3>${res === 'w' ? '🏆 Victoire !' : res === 'd' ? '🤝 Match nul' : '😤 Défaite'}</h3><p>Cote ${de >= 0 ? '+' : ''}${de} (${d.elo})${rewarded ? ` • +${coins} 🪙` : " • plus de récompense aujourd'hui"}</p><button class="btn gold wide" id="duOk">Continuer</button></div></div>`,
    { sticky: true, cls: 'match-sheet' }
  );
  let a = 0,
    b = 0;
  duels.forEach((x, k) =>
    setTimeout(
      () => {
        const el = U.$(`.lg-duel[data-k="${k}"]`, sh);
        if (!el) return;
        el.classList.add('show', x.va > x.vb ? 'win' : x.va < x.vb ? 'lose' : 'draw');
        if (x.va > x.vb) a++;
        else if (x.vb > x.va) b++;
        U.$('#scA', sh).textContent = a;
        U.$('#scB', sh).textContent = b;
        x.va > x.vb ? SM.sfx.coin() : SM.sfx.click();
        if (k === duels.length - 1)
          setTimeout(() => {
            U.$('.lg-final', sh).classList.remove('hidden');
            if (res === 'w') {
              SM.sfx.fanfare();
              SM.fx.confetti(['#22c55e', '#fde68a', '#fff']);
            }
          }, 600);
      },
      500 + k * 750
    )
  );
  SM.hydrate(sh);
  U.$('#duOk', sh).onclick = () => {
    ui.closeModal();
    ui.refreshHUD();
    ui.render();
  };
}
