/* ======================= DRAFT DU JOUR : écran Jouer › Draft du jour =======================
   1 carte sur 3, 11 fois. Le tirage est le même pour tous ce jour-là ; le score est comparé
   au score parfait du jour et, en ligne, aux autres joueurs (table drafts, voir supabase.sql). */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { M } from '../modes.js';
import { O } from '../online/client.js';
import { moderationBind, playerTag } from '../online/moderation.js';
import { back } from '../play/shared.js';
import { ui } from '../../ui/ui.js';
import { PAIR_COUNTRY, PAIR_SPORT, ROUNDS, bestScore, dayDraft, draftReward, draftScore, draftStars, validScore } from './draft-rules.js';

let cache = null; // { day, draft, perfect }
function today() {
  const day = U.today();
  if (!cache || cache.day !== day) {
    cache = {
      day,
      draft: dayDraft(
        day,
        SM.CARDS.filter((c) => c.type === 'athlete')
      ),
      perfect: 0,
    };
  }
  return cache;
}
const perfect = () => {
  const t = today();
  if (!t.perfect) t.perfect = bestScore(t.draft.rounds);
  return t.perfect;
};
/* État du joueur pour aujourd'hui (remis à zéro chaque jour, le record est gardé). */
function state() {
  const d = SM.save.draft;
  if (d.date !== U.today()) Object.assign(d, { date: U.today(), picks: [], score: 0, sent: false, reward: 0 });
  d.picks = d.picks.filter((id) => SM.cardById[id]);
  return d;
}
const team = () => state().picks.map((id) => SM.cardById[id]);
const done = () => state().picks.length >= ROUNDS;
const pct = (score) => Math.round((score / perfect()) * 1000) / 10;

const linkLabel = (l) =>
  l.kind === 'cc' ? `${U.flag(l.key)} ${U.esc(U.country(l.key))}` : `${SM.sportById[l.key].icon} ${U.esc(SM.sportById[l.key].name)}`;
const linkChips = (links) =>
  links.length
    ? links.map((l) => `<span class="chip">${linkLabel(l)} ×${l.n} +${l.pts}</span>`).join('')
    : '<span class="muted">Même pays : +3 par paire • même sport : +2 par paire</span>';
const teamList = (cards) =>
  `<ol class="dr-team">${cards
    .map(
      (c) =>
        `<li><span class="dr-ovr">${c.ovr}</span><span class="dr-name">${U.esc(c.name)}</span><span class="dr-tags">${U.flag(c.cc)} ${SM.sportById[c.sport].icon}</span></li>`
    )
    .join('')}</ol>`;
const stars = (n) => `<span class="dr-stars" aria-label="${n} étoile(s) sur 3">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
function untilTomorrow() {
  const d = new Date();
  d.setHours(24, 0, 0, 0);
  return U.timeLeft(d - Date.now());
}

export function draftView() {
  const t = today();
  const picks = team();
  const sc = draftScore(picks);
  const theme = `<div class="dr-theme"><span class="muted">Fil rouge du jour</span>${t.draft.sports.map((s) => `<span class="chip">${SM.sportById[s].icon} ${U.esc(SM.sportById[s].name)}</span>`).join('')}${t.draft.countries.map((c) => `<span class="chip">${U.flag(c)} ${U.esc(U.country(c))}</span>`).join('')}</div>`;
  if (done()) return `${back()}<h2 class="dr-h">Draft du jour</h2>${resultView(sc, picks)}`;
  const i = picks.length;
  const options = t.draft.rounds[i];
  return `${back()}<h2 class="dr-h">Draft du jour</h2>
      <p class="muted">Garde 1 carte sur 3, onze fois. Les joueurs d'un même pays ou d'un même sport se renforcent entre eux. Même tirage pour tout le monde aujourd'hui.</p>
      ${theme}
      <div class="dr-bar"><span>Tour <b>${i + 1}</b> / ${ROUNDS}</span><span>Score <b>${sc.total}</b>${sc.bonus ? ` <small>(${sc.base} + ${sc.bonus} liens)</small>` : ''}</span></div>
      <div class="dr-progress" style="--p:${i / ROUNDS}"></div>
      <div class="dr-pick">${options
        .map((c, k) => {
          const gain =
            c.ovr + picks.filter((p) => p.cc === c.cc).length * PAIR_COUNTRY + picks.filter((p) => p.sport === c.sport).length * PAIR_SPORT;
          return `<button class="dr-opt" data-pick="${k}" aria-label="Choisir ${U.esc(c.name)}">${SM.cardHTML(c, { fin: 'STANDARD' })}<span class="dr-gain">+${gain}</span></button>`;
        })
        .join('')}</div>
      <div class="chips dr-links">${linkChips(sc.links)}</div>
      ${picks.length ? `<h3 class="cat-title">Ton équipe</h3>${teamList(picks)}` : ''}`;
}

function resultView(sc, picks) {
  const d = state();
  const p = pct(sc.total);
  return `<div class="dr-result">
      <div class="dr-score"><small>Ton score</small><b>${sc.total}</b>${stars(draftStars(p))}<span class="muted">${p} % du score parfait (${perfect()})</span></div>
      <p class="center">${d.reward ? `🪙 +${d.reward} gagnées` : ''}${SM.save.draft.record === sc.total ? ' • 🏅 Nouveau record !' : ` • Record : ${SM.save.draft.record}`}</p>
      <div class="chips dr-links">${linkChips(sc.links)}</div>
      <h3 class="cat-title">Ton équipe</h3>${teamList(picks)}
      <h3 class="cat-title">Classement du jour</h3>
      <div class="on-box" id="drLb"><p class="muted">Chargement…</p></div>
      <p class="muted center">Nouveau draft dans ${untilTomorrow()}</p>
    </div>`;
}

function finish() {
  const d = state();
  const sc = draftScore(team());
  d.score = sc.total;
  d.reward = draftReward(pct(sc.total));
  d.record = Math.max(d.record || 0, sc.total);
  d.played = (d.played || 0) + 1;
  SM.save.coins += d.reward;
  SM.addXP(30);
  SM.sfx.coin();
  ui.toast(`📋 Draft terminé : ${sc.total} pts • +${d.reward} 🪙`, 'gold');
}

/* ---------- En ligne ---------- */
async function submit() {
  const d = state();
  if (d.sent || !done() || !O.logged()) return;
  const body = JSON.stringify({ user_id: O.uid(), day: d.date, score: d.score, picks: d.picks });
  try {
    await O.req('/rest/v1/drafts', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates' }, body });
  } catch (e) {
    // le profil public n'existe pas encore (lien de la table) : on le crée puis on renvoie
    if (e.status !== 409 && e.status !== 400) throw e;
    await O.pushProfile();
    await O.req('/rest/v1/drafts', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates' }, body });
  }
  d.sent = true;
  SM.persist();
}
async function leaderboard(box) {
  if (!O.logged()) {
    box.innerHTML = '<p class="muted">Connecte-toi (Jouer › En ligne) pour comparer ton score aux autres joueurs.</p>';
    return;
  }
  try {
    await submit();
    const day = encodeURIComponent(state().date);
    const rows = await O.req(`/rest/v1/drafts?day=eq.${day}&select=user_id,score,profiles(pseudo)&order=score.desc&limit=50`);
    const ok = (Array.isArray(rows) ? rows : []).filter((r) => validScore(r.score) && r.profiles && typeof r.profiles.pseudo === 'string');
    const mine = ok.findIndex((r) => r.user_id === O.uid());
    box.innerHTML = ok.length
      ? `<table class="lg-table"><tr><th>#</th><th>Joueur</th><th>Score</th></tr>${ok
          .map(
            (r, i) =>
              `<tr class="${r.user_id === O.uid() ? 'me' : ''}"><td>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td><td>${playerTag(r.user_id, r.profiles.pseudo)}</td><td><b>${r.score}</b></td></tr>`
          )
          .join('')}</table>${mine < 0 ? '<p class="muted center">Tu es au-delà du top 50.</p>' : ''}`
      : '<p class="muted">Personne d’autre n’a encore joué aujourd’hui.</p>';
    moderationBind(box, () => leaderboard(box));
  } catch (e) {
    box.innerHTML =
      e.status === 404
        ? '<p class="muted">Le classement du draft n’est pas encore activé sur le serveur.</p>'
        : `<p class="muted">${U.esc(e.message)}</p>`;
  }
}

export function draftBind() {
  const main = U.$('#main');
  U.$$('[data-pick]', main).forEach(
    (b) =>
      (b.onclick = () => {
        if (done() || main.classList.contains('dr-busy')) return;
        const c = today().draft.rounds[state().picks.length][+b.dataset.pick];
        main.classList.add('dr-busy');
        b.classList.add('dr-chosen');
        SM.sfx.good();
        U.vibrate(15);
        setTimeout(() => {
          main.classList.remove('dr-busy');
          state().picks.push(c.id);
          if (done()) finish();
          SM.persist();
          if (ui.current() === 'play' && ui.sub.play === 'draft') ui.render();
        }, 320);
      })
  );
  const box = U.$('#drLb', main);
  if (box) leaderboard(box);
}

/* ---------- Tuile dans l'écran Jouer ---------- */
const origPlay = M.renderPlay;
M.renderPlay = () => {
  if ((ui.sub.play || 'hub') === 'draft') return draftView();
  const d = state();
  const left = d.picks.length < ROUNDS;
  const tile = `<button class="mode m-draft" data-mode="draft">${left ? '<span class="b-dot">1</span>' : ''}<span class="m-ico">📋</span><b>Draft du jour</b><small>${
    left
      ? d.picks.length
        ? `Tour ${d.picks.length + 1} / ${ROUNDS} : reprends ton équipe`
        : '1 carte sur 3, 11 fois. Même tirage pour tous !'
      : `Fait : ${d.score} pts • revenir demain`
  }</small></button>`;
  return origPlay().replace('<div class="modes">', '<div class="modes">' + tile);
};
const origAfter = ui.afterRender.play;
ui.afterRender.play = () => {
  origAfter();
  if ((ui.sub.play || 'hub') === 'draft') draftBind();
};
