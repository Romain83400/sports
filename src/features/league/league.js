/* =====================================================================
   4. LIGUE : équipe de 5 avec postes, championnat hebdomadaire
   ===================================================================== */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { rand, s } from '../extras-state.js';
import { ui } from '../../ui/ui.js';

export const ROLES = [
  { k: 'CAP', l: 'Capitaine', i: '©', st: 'ovr', d: 'Note générale' },
  { k: 'ATT', l: 'Attaquant', i: '⚡', st: 'tec', d: 'Technique' },
  { k: 'DEF', l: 'Défenseur', i: '🛡', st: 'phy', d: 'Physique' },
  { k: 'STR', l: 'Stratège', i: '🧠', st: 'men', d: 'Mental' },
  { k: 'JOK', l: 'Joker', i: '🃏', st: 'best', d: 'Sa meilleure stat' },
];
export const LDIVS = [
  ['Bronze', 74, '#b45309'],
  ['Argent', 79, '#94a3b8'],
  ['Or', 84, '#eab308'],
  ['Platine', 88, '#22d3ee'],
  ['Diamant', 91, '#a78bfa'],
  ['Élite', 94, '#ef4444'],
];
const TEAM_A = [
  'Les Foudres',
  'Le Collectif',
  'Les Titans',
  'La Meute',
  'Les Comètes',
  'Le Dream Team',
  'Les Invincibles',
  'Les Corsaires',
  'Les Phénix',
  'Le Gang',
  'Les Gladiateurs',
  'Les Aigles',
];
const TEAM_B = [
  'de Lyon',
  'de Marseille',
  'du Nord',
  'de Bordeaux',
  "d'Ajaccio",
  'de Lille',
  'de Nantes',
  'de Toulouse',
  'de Brest',
  'de Nice',
  'de Grenoble',
  'de Rennes',
];
const weekKey = () => {
  const d = new Date();
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  const w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);
  return `${y}-S${w}`;
};
const weekEnd = () => {
  const d = new Date();
  const day = d.getDay() || 7;
  const e = new Date(d);
  e.setDate(d.getDate() + (8 - day));
  e.setHours(0, 0, 0, 0);
  return e.getTime();
};
export const statOf = (c, st, fin) => {
  const b = SM.FINISHES[fin || 'STANDARD'].bonus;
  const v = st === 'best' ? Math.max(c.tec, c.phy, c.men) : c[st];
  return Math.min(99, v + b);
};
export function synergy(cards) {
  let n = 0;
  for (let i = 0; i < cards.length; i++)
    for (let j = i + 1; j < cards.length; j++) {
      if (cards[i].sport === cards[j].sport) n += 2;
      if (cards[i].cc === cards[j].cc) n += 1;
    }
  n += cards.filter((c) => c.type !== 'athlete').length;
  return Math.min(12, n);
}
function botTeams(week, div) {
  const r = U.rng(U.hash(week + ':' + div));
  const base = LDIVS[div][1];
  const used = new Set();
  const pool = SM.CARDS.filter((c) => c.type === 'athlete');
  return Array.from({ length: 7 }, (_, i) => {
    let nm;
    do {
      nm = U.pick(TEAM_A, r) + ' ' + U.pick(TEAM_B, r);
    } while (used.has(nm));
    used.add(nm);
    const lvl = base + Math.round((r() - 0.5) * 6) + (i < 2 ? 1 : 0);
    const near = pool.filter((c) => Math.abs(c.ovr - lvl) <= 2);
    const cards = [];
    while (cards.length < 5) {
      const c = U.pick(near.length > 8 ? near : pool, r);
      if (!cards.includes(c)) cards.push(c);
    }
    return { name: nm, lvl, cards, pts: 0 };
  });
}
export const L = () => {
  const lg = s().league;
  const wk = weekKey();
  if (lg.week !== wk) {
    if (lg.week && Object.keys(lg.results).length) {
      const rank = standings(lg).findIndex((t) => t.me) + 1;
      const old = lg.div;
      if (rank <= 2 && lg.div < LDIVS.length - 1) lg.div++;
      else if (rank >= 7 && lg.div > 0) lg.div--;
      const rw = {
        coins: [1500, 1000, 700, 500, 350, 250, 150, 100][rank - 1] * (old + 1),
        packs: rank === 1 ? { legendes: 1 } : rank <= 3 ? { premium: 1 } : {},
      };
      lg.pending = { rank, div: old, newDiv: lg.div, r: rw };
    }
    Object.assign(lg, { week: wk, results: {} });
    SM.persist();
  }
  return lg;
};
function standings(lg) {
  const bots = botTeams(lg.week, lg.div);
  const played = Object.keys(lg.results).length;
  const r = U.rng(U.hash(lg.week + 'sim' + lg.div));
  const rows = bots.map((b, i) => {
    let pts = 0,
      gd = 0,
      games = played;
    const res = lg.results[i];
    if (res) {
      pts += res.my < res.op ? 3 : res.my === res.op ? 1 : 0;
      gd += res.op - res.my;
      games--;
    }
    for (let k = 0; k < games; k++) {
      const x = r() + (b.lvl - LDIVS[lg.div][1]) * 0.06;
      if (x > 0.55) {
        pts += 3;
        gd += 2;
      } else if (x > 0.4) pts += 1;
      else gd -= 1;
    }
    return { name: b.name, pts, gd, played };
  });
  let mp = 0,
    mgd = 0;
  Object.values(lg.results).forEach((res) => {
    mp += res.my > res.op ? 3 : res.my === res.op ? 1 : 0;
    mgd += res.my - res.op;
  });
  rows.push({ name: (SM.online && SM.online.pseudo()) || 'Toi', pts: mp, gd: mgd, played, me: true });
  return rows.sort((a, b) => b.pts - a.pts || b.gd - a.gd);
}
export const myTeam = () => s().league.team.map((id) => SM.cardById[id] || null);
function autoTeam() {
  const owned = SM.CARDS.filter((c) => SM.owned(c.id));
  const team = [];
  ROLES.forEach((ro) => {
    const best = owned
      .filter((c) => !team.includes(c.id))
      .sort((a, b) => statOf(b, ro.st, SM.owned(b.id).best) - statOf(a, ro.st, SM.owned(a.id).best))[0];
    team.push(best ? best.id : null);
  });
  s().league.team = team;
  SM.persist();
}
export function leagueView() {
  const lg = L();
  const D = LDIVS[lg.div];
  const team = myTeam();
  const bots = botTeams(lg.week, lg.div);
  if (lg.pending) {
    const p = lg.pending;
    return `<button class="back" data-mode="hub">‹ Jouer</button><div class="lg-end"><h2>🏁 Fin de la semaine</h2><p>Tu termines <b>${p.rank}${p.rank === 1 ? 'er' : 'e'}</b> en division ${LDIVS[p.div][0]}.</p>
        <p class="${p.newDiv > p.div ? 'up' : p.newDiv < p.div ? 'down' : ''}">${p.newDiv > p.div ? `⬆️ Promotion en ${LDIVS[p.newDiv][0]} !` : p.newDiv < p.div ? `⬇️ Relégation en ${LDIVS[p.newDiv][0]}` : `Maintien en ${LDIVS[p.newDiv][0]}`}</p>
        <p>Récompense : <b>${SM.rewardText(p.r)}</b></p><button class="btn gold wide" id="lgClaim">Récupérer</button></div>`;
  }
  const cards = team.filter(Boolean);
  const syn = synergy(cards);
  const slots = ROLES.map((ro, i) => {
    const c = team[i];
    const o = c && SM.owned(c.id);
    return `<button class="lg-slot" data-slot="${i}"><span class="lg-role">${ro.i} ${ro.l}<small>${ro.d}</small></span>${c && o ? `<div class="lg-card">${SM.cardHTML(c, {})}</div><b class="lg-val">${statOf(c, ro.st, o.best)}</b>` : '<div class="lg-empty">+</div>'}</button>`;
  }).join('');
  const table = standings(lg);
  const opps = bots
    .map((b, i) => {
      const res = lg.results[i];
      return `<div class="lg-opp ${res ? 'done' : ''}"><div><b>${U.esc(b.name)}</b><small>Niveau ${b.lvl}</small></div>${res ? `<span class="lg-res ${res.my > res.op ? 'w' : res.my < res.op ? 'l' : 'd'}">${res.my} – ${res.op}</span>` : `<button class="btn green" data-opp="${i}" ${cards.length === 5 ? '' : 'disabled'}>Jouer</button>`}</div>`;
    })
    .join('');
  return `<button class="back" data-mode="hub">‹ Jouer</button>
      <div class="lg-hero" style="--dc:${D[2]}"><div><small>LIGUE • SEMAINE ${lg.week.split('-S')[1]}</small><h2>Division ${D[0]}</h2><p class="muted">Fin dans ${U.timeLeft(weekEnd() - Date.now())} • 2 premiers promus, 2 derniers relégués</p></div><div class="lg-badge">🏆</div></div>
      <h3 class="sec-title">Ton équipe <small>Synergie +${syn}</small></h3>
      <div class="lg-team">${slots}</div>
      <div class="row"><button class="btn ghost" id="lgAuto">✨ Équipe auto</button></div>
      <p class="muted small">Chaque poste affronte le même poste adverse sur sa stat. Synergies : même sport (+2 par paire), même pays (+1), carte spéciale (+1). Les finitions ajoutent des points.</p>
      <h3 class="sec-title">Matchs de la semaine</h3><div class="lg-opps">${opps}</div>
      <h3 class="sec-title">Classement</h3>
      <table class="lg-table"><tr><th>#</th><th>Équipe</th><th>J</th><th>Diff</th><th>Pts</th></tr>${table.map((t, i) => `<tr class="${t.me ? 'me' : ''} ${i < 2 ? 'up' : i >= 6 ? 'down' : ''}"><td>${i + 1}</td><td>${U.esc(t.name)}</td><td>${t.played}</td><td>${t.gd > 0 ? '+' : ''}${t.gd}</td><td><b>${t.pts}</b></td></tr>`).join('')}</table>`;
}
function pickModal(slot) {
  const ro = ROLES[slot];
  const team = s().league.team;
  const list = SM.CARDS.filter((c) => SM.owned(c.id) && !team.includes(c.id))
    .sort((a, b) => statOf(b, ro.st, SM.owned(b.id).best) - statOf(a, ro.st, SM.owned(a.id).best))
    .slice(0, 48);
  const sh = ui.modal(
    `<h2>${ro.i} Choisir le ${ro.l.toLowerCase()}</h2><p class="muted">Trié par ${ro.d.toLowerCase()}.</p><div class="card-grid">${list.map((c) => `<div class="cg-item" data-pick="${c.id}">${SM.cardHTML(c, {})}<b class="lg-val">${statOf(c, ro.st, SM.owned(c.id).best)}</b></div>`).join('')}</div>`
  );
  U.$$('[data-pick]', sh).forEach(
    (el) =>
      (el.onclick = () => {
        team[slot] = el.dataset.pick;
        SM.persist();
        ui.closeModal();
        SM.sfx.click();
        ui.render();
      })
  );
}
function playMatch(i) {
  const lg = L();
  const bot = botTeams(lg.week, lg.div)[i];
  const team = myTeam();
  const mine = team.filter(Boolean);
  if (mine.length < 5) return;
  const synM = synergy(mine),
    synB = synergy(bot.cards);
  const duels = ROLES.map((ro, k) => {
    const a = team[k],
      b = bot.cards[k];
    const va = statOf(a, ro.st, SM.owned(a.id).best) + Math.round(synM / 2) + rand(-5, 5);
    const vb = statOf(b, ro.st) + Math.round(synB / 2) + rand(-5, 5) + (bot.lvl - LDIVS[lg.div][1]);
    return { ro, a, b, va, vb };
  });
  const my = duels.filter((d) => d.va > d.vb).length,
    op = duels.filter((d) => d.vb > d.va).length;
  lg.results[i] = { my, op };
  const win = my > op;
  const coins = win ? 120 + lg.div * 40 : my === op ? 60 : 30;
  SM.save.coins += coins;
  SM.addXP(win ? 40 : 20);
  SM.track('arena', 1);
  if (win) SM.save.stats.arenaWins++;
  SM.persist();
  const sh = ui.modal(
    `<div class="lg-match"><h2>${U.esc((SM.online && SM.online.pseudo()) || 'Toi')} <span>vs</span> ${U.esc(bot.name)}</h2><div class="lg-score"><b id="scA">0</b> – <b id="scB">0</b></div>
      <div class="lg-duels">${duels.map((d, k) => `<div class="lg-duel" data-k="${k}"><div class="ld-side">${SM.cardHTML(d.a, {})}<b>${d.va}</b></div><div class="ld-mid">${d.ro.i}<small>${d.ro.l}</small></div><div class="ld-side">${SM.cardHTML(d.b, { fin: 'STANDARD' })}<b>${d.vb}</b></div></div>`).join('')}</div>
      <div class="lg-final hidden"><h3>${win ? '🏆 Victoire !' : my === op ? '🤝 Match nul' : '😤 Défaite'}</h3><p>+${coins} 🪙 • +${win ? 40 : 20} XP</p><button class="btn gold wide" id="lgOk">Continuer</button></div></div>`,
    { sticky: true, cls: 'match-sheet' }
  );
  let a = 0,
    b = 0;
  duels.forEach((d, k) =>
    setTimeout(
      () => {
        const el = U.$(`.lg-duel[data-k="${k}"]`, sh);
        if (!el) return;
        el.classList.add('show', d.va > d.vb ? 'win' : d.va < d.vb ? 'lose' : 'draw');
        if (d.va > d.vb) a++;
        else if (d.vb > d.va) b++;
        U.$('#scA', sh).textContent = a;
        U.$('#scB', sh).textContent = b;
        d.va > d.vb ? SM.sfx.coin() : SM.sfx.click();
        if (k === duels.length - 1)
          setTimeout(() => {
            U.$('.lg-final', sh).classList.remove('hidden');
            if (win) {
              SM.sfx.fanfare();
              SM.fx.confetti(['#22c55e', '#fde68a', '#fff']);
            }
          }, 600);
      },
      500 + k * 750
    )
  );
  SM.hydrate(sh);
  U.$('#lgOk', sh).onclick = () => {
    ui.closeModal();
    ui.render();
  };
}
export function leagueBind() {
  const main = U.$('#main');
  const lg = L();
  const cl = U.$('#lgClaim', main);
  if (cl) {
    cl.onclick = () => {
      SM.grant(lg.pending.r);
      lg.pending = null;
      SM.persist();
      SM.sfx.fanfare();
      ui.render();
    };
    return;
  }
  U.$$('[data-slot]', main).forEach((b) => (b.onclick = () => pickModal(+b.dataset.slot)));
  U.$('#lgAuto', main).onclick = () => {
    autoTeam();
    SM.sfx.click();
    ui.render();
  };
  U.$$('[data-opp]', main).forEach((b) => (b.onclick = () => playMatch(+b.dataset.opp)));
}
