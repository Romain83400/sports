/* ---------- Arène ---------- */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { M } from '../modes.js';
import { back } from './shared.js';
import { ui } from '../../ui/ui.js';

const DIVS = [
  { name: '🥉 Bronze', min: 0, opp: [80, 88] },
  { name: '🥈 Argent', min: 150, opp: [84, 91] },
  { name: '🥇 Or', min: 400, opp: [87, 93] },
  { name: '💠 Platine', min: 800, opp: [89, 95] },
  { name: '💎 Diamant', min: 1400, opp: [91, 97] },
  { name: '👑 Légende', min: 2200, opp: [93, 99] },
];
export function getDivision(p) {
  let d = DIVS[0];
  DIVS.forEach((x) => {
    if (p >= x.min) d = x;
  });
  return d;
}
M.getDivision = getDivision;
let match = null;
function effStats(c) {
  const o = SM.owned(c.id);
  const b = o ? SM.FINISHES[o.best].bonus : 0;
  return { tec: c.tec + b, phy: c.phy + b, men: c.men + b };
}
function synergies(cards) {
  const chips = [];
  let bonus = 0;
  if (cards.length === 3) {
    if (cards.every((c) => c.sport === cards[0].sport)) {
      chips.push(`${SM.sportById[cards[0].sport].icon} Même sport +3`);
      bonus += 3;
    } else if (cards.every((c) => SM.sportById[c.sport].cat === SM.sportById[cards[0].sport].cat)) {
      chips.push(`${SM.CATEGORIES[SM.sportById[cards[0].sport].cat].icon} Même famille +2`);
      bonus += 2;
    }
    if (cards.every((c) => c.cc === cards[0].cc)) {
      chips.push(`${U.flag(cards[0].cc)} Même pays +3`);
      bonus += 3;
    }
  }
  const sp = cards.filter((c) => c.type !== 'athlete').length;
  if (sp) {
    chips.push(`◈ Spéciales +${sp * 2}`);
    bonus += sp * 2;
  }
  return { chips, bonus };
}
export function arenaView() {
  const team = SM.save.arena.team.filter((id) => SM.owned(id)).map((id) => SM.cardById[id]);
  SM.save.arena.team = team.map((c) => c.id);
  const div = getDivision(SM.save.arena.pts);
  const nextDiv = DIVS[DIVS.indexOf(div) + 1];
  if (match) return arenaMatchView();
  const syn = synergies(team);
  const owned = SM.CARDS.filter((c) => SM.owned(c.id) && !SM.save.arena.team.includes(c.id))
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 40);
  return `${back()}<div class="arena-head"><h2>⚔️ Arène</h2><div class="div-badge">${div.name} • ${SM.save.arena.pts} pts${nextDiv ? ` <small>(${nextDiv.min - SM.save.arena.pts} pts avant ${nextDiv.name})</small>` : ''}</div></div>
      <p class="muted">Compose une équipe de 3. À chaque manche, choisis la statistique qui affronte la carte adverse. Les synergies (même sport, même pays, cartes spéciales) et les finitions donnent des bonus.</p>
      <div class="team tilt-zone">${[0, 1, 2].map((i) => (team[i] ? `<div class="team-slot filled" data-rm="${i}">${SM.cardHTML(team[i])}</div>` : `<div class="team-slot">Emplacement ${i + 1}</div>`)).join('')}</div>
      <div class="chips">${syn.chips.map((c) => `<span class="chip">${c}</span>`).join('') || '<span class="muted">Astuce : 3 cartes du même sport ou du même pays = bonus</span>'}</div>
      <div class="row"><button class="btn ghost" id="autoTeam">✨ Meilleure équipe</button><button class="btn gold" id="startMatch" ${team.length < 3 ? 'disabled' : ''}>Lancer le match</button></div>
      <h3 class="cat-title">Tes meilleures cartes</h3>
      <div class="card-grid small">${owned.length ? owned.map((c) => `<div class="cg-item" data-add="${c.id}">${SM.cardHTML(c)}</div>`).join('') : '<p class="muted">Ouvre des boosters pour recruter des athlètes !</p>'}</div>`;
}
function arenaMatchView() {
  const m = match;
  const i = m.round;
  const pc = m.p[Math.min(i, 2)],
    ec = m.e[Math.min(i, 2)];
  return `<div class="match">
      <div class="match-score"><span>Toi <b>${m.ps}</b></span><small>Manche ${Math.min(i + 1, 3)} / 3</small><span><b>${m.es}</b> ${m.oppName}</span></div>
      <div class="duel tilt-zone"><div class="duel-side">${SM.cardHTML(pc)}</div><div class="vs">VS</div><div class="duel-side ${m.revealed ? '' : 'hidden-card'}">${SM.cardHTML(ec, { locked: !m.revealed, hideName: !m.revealed })}</div></div>
      <div class="match-log">${m.log || 'Choisis ta statistique :'}</div>
      ${
        m.over
          ? `<button class="btn gold wide" id="endMatch">Continuer</button>`
          : `<div class="stat-btns">${[
              ['tec', '⚡ Technique'],
              ['phy', '💪 Physique'],
              ['men', '🧠 Mental'],
            ]
              .map(
                ([k, l]) =>
                  `<button class="btn blue" data-stat="${k}" ${m.lock ? 'disabled' : ''}>${l}<small>${effStats(pc)[k] + m.bonus}</small></button>`
              )
              .join('')}</div>`
      }
    </div>`;
}
export function arenaBind() {
  const main = U.$('#main');
  U.$$('[data-add]', main).forEach(
    (el) =>
      (el.onclick = () => {
        const t = SM.save.arena.team;
        if (t.length < 3) {
          t.push(el.dataset.add);
          SM.persist();
          SM.sfx.click();
          ui.render();
        }
      })
  );
  U.$$('[data-rm]', main).forEach(
    (el) =>
      (el.onclick = () => {
        SM.save.arena.team.splice(+el.dataset.rm, 1);
        SM.persist();
        ui.render();
      })
  );
  const a = U.$('#autoTeam', main);
  if (a)
    a.onclick = () => {
      SM.save.arena.team = SM.CARDS.filter((c) => SM.owned(c.id))
        .sort((x, y) => y.tec + y.phy + y.men - (x.tec + x.phy + x.men))
        .slice(0, 3)
        .map((c) => c.id);
      SM.persist();
      ui.render();
    };
  const st = U.$('#startMatch', main);
  if (st)
    st.onclick = () => {
      const div = getDivision(SM.save.arena.pts);
      const pool = SM.CARDS.filter((c) => c.type === 'athlete' && c.ovr >= div.opp[0] && c.ovr <= div.opp[1]);
      const p = SM.save.arena.team.map((id) => SM.cardById[id]);
      const e = U.shuffle(pool).slice(0, 3);
      const names = [
        'Les Titans',
        'Team Comète',
        'Les Invincibles',
        'Olympia FC',
        'Les Foudres',
        'Dream Team',
        'Les Mustangs',
        'Phénix Club',
      ];
      match = {
        p,
        e,
        round: 0,
        ps: 0,
        es: 0,
        bonus: synergies(p).bonus,
        oppName: U.pick(names),
        revealed: false,
        lock: false,
        over: false,
        log: '',
      };
      ui.render();
    };
  U.$$('[data-stat]', main).forEach(
    (b) =>
      (b.onclick = () => {
        const m = match;
        if (m.lock) return;
        m.lock = true;
        const k = b.dataset.stat;
        const pc = m.p[m.round],
          ec = m.e[m.round];
        const pv = effStats(pc)[k] + m.bonus;
        const ev = ec[k] + (getDivision(SM.save.arena.pts).min >= 800 ? 1 : 0);
        m.revealed = true;
        const win = pv >= ev;
        if (win) m.ps++;
        else m.es++;
        m.log = `${win ? '✅ Manche gagnée' : '❌ Manche perdue'} — ${{ tec: 'Technique', phy: 'Physique', men: 'Mental' }[k]} ${pv} contre ${ev}`;
        win ? SM.sfx.good() : SM.sfx.bad();
        ui.render();
        setTimeout(() => {
          m.round++;
          if (m.round >= 3 || m.ps === 2 || m.es === 2) {
            m.over = true;
            m.round = Math.min(m.round, 2);
            if (m.ps > m.es) {
              const g = 150;
              SM.save.coins += g;
              SM.save.arena.pts += 40;
              SM.save.stats.arenaWins++;
              SM.addXP(30);
              SM.track('arena', 1);
              m.log = `🏆 VICTOIRE ${m.ps}-${m.es} ! +${g} 🪙 • +40 pts`;
              SM.sfx.fanfare();
              SM.fx.confetti(['#fde68a', '#38bdf8', '#fff']);
            } else {
              SM.save.coins += 40;
              SM.save.arena.pts = Math.max(0, SM.save.arena.pts - 15);
              SM.addXP(10);
              m.log = `Défaite ${m.ps}-${m.es}… +40 🪙 de consolation • −15 pts`;
            }
            SM.persist();
          } else {
            m.revealed = false;
            m.log = '';
          }
          m.lock = false;
          ui.render();
        }, 1300);
      })
  );
  const end = U.$('#endMatch', main);
  if (end)
    end.onclick = () => {
      match = null;
      ui.render();
    };
}
