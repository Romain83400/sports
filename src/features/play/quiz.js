/* ---------- Qui suis-je ? ---------- */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { back, miniEarn } from './shared.js';
import { ui } from '../../ui/ui.js';

let quiz = null;
function quizNew() {
  const pool = SM.CARDS.filter((c) => c.type === 'athlete' && c.ovr >= 86);
  const ans = U.pick(pool);
  const sameSport = pool.filter((c) => c.sport === ans.sport && c.id !== ans.id);
  const opts = U.shuffle([ans, ...U.shuffle(sameSport.length >= 3 ? sameSport : pool.filter((c) => c.id !== ans.id)).slice(0, 3)]);
  return { ans, opts, clues: 1, done: false, streak: quiz ? quiz.streak : 0 };
}
export function quizView() {
  if (!quiz) quiz = quizNew();
  const a = quiz.ans;
  const sp = SM.sportById[a.sport];
  const clues = [
    `${sp.icon} Sport : <b>${sp.name}</b>`,
    `${U.flag(a.cc)} Pays : <b>${U.country(a.cc)}</b>`,
    `${SM.RAR_ICON[a.rarity]} Rareté : <b>${SM.RARITIES[a.rarity].label}</b> (note ${a.ovr})`,
    `🔤 Initiales : <b>${U.initials(a.name)}</b>`,
  ];
  const reward = Math.max(40, 140 - (quiz.clues - 1) * 30) + quiz.streak * 10;
  return `${back()}<h2>🕵️ Qui suis-je ?</h2>
      <div class="quiz-card tilt-zone">${SM.cardHTML(a, { locked: !quiz.done, hideName: !quiz.done })}</div>
      <div class="clues">${clues.map((c, i) => `<div class="clue ${i < quiz.clues ? 'on' : ''}">${i < quiz.clues ? c : `Indice ${i + 1} verrouillé`}</div>`).join('')}</div>
      <div class="row"><span class="muted">🔥 Série ${quiz.streak} • Gain ${reward} 🪙</span>${quiz.clues < 4 && !quiz.done ? '<button class="btn ghost sm" id="clue">+ Indice (−30)</button>' : ''}</div>
      <div class="opts">${quiz.opts.map((o) => `<button class="opt" data-ans="${o.id}" ${quiz.done ? 'disabled' : ''}>${U.esc(o.name)}</button>`).join('')}</div>
      <div class="match-log" id="quizLog"></div>`;
}
export function quizBind() {
  const main = U.$('#main');
  const c = U.$('#clue', main);
  if (c)
    c.onclick = () => {
      quiz.clues++;
      ui.render();
    };
  U.$$('[data-ans]', main).forEach(
    (b) =>
      (b.onclick = () => {
        if (quiz.done) return;
        quiz.done = true;
        const ok = b.dataset.ans === quiz.ans.id;
        const reward = Math.max(40, 140 - (quiz.clues - 1) * 30) + quiz.streak * 10;
        let msg;
        if (ok) {
          const g = miniEarn(reward);
          quiz.streak++;
          SM.addXP(12);
          SM.track('quiz', 1);
          if (quiz.streak > SM.save.stats.quizBest) SM.save.stats.quizBest = quiz.streak;
          SM.sfx.good();
          msg = `✅ Bravo ! +${g} 🪙`;
        } else {
          quiz.streak = 0;
          SM.sfx.bad();
          msg = `❌ C'était ${quiz.ans.name}`;
        }
        SM.persist();
        ui.render();
        U.$('#quizLog').textContent = msg;
        U.$$('.opt').forEach((x) => {
          if (x.dataset.ans === quiz.ans.id) x.classList.add('good');
          else if (x.dataset.ans === b.dataset.ans) x.classList.add('bad');
        });
        setTimeout(() => {
          const s = quiz.streak;
          quiz = quizNew();
          quiz.streak = s;
          if (ui.sub.play === 'quiz' && ui.current() === 'play') ui.render();
        }, 1700);
      })
  );
}
