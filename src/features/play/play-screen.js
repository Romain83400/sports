import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { M } from '../modes.js';
import { arenaBind, arenaView, getDivision } from './arena.js';
import { hlBind, hlView } from './higher-lower.js';
import { quizBind, quizView } from './quiz.js';
import { MINI_CAP } from './shared.js';
import { wheelBind, wheelView } from './wheel.js';
import { ui } from '../../ui/ui.js';

M.renderPlay = () => {
  const sub = ui.sub.play || 'hub';
  if (sub === 'arena') return arenaView();
  if (sub === 'hl') return hlView();
  if (sub === 'quiz') return quizView();
  if (sub === 'wheel') return wheelView();
  const m = SM.save.mini;
  const earned = m.date === U.today() ? m.earned : 0;
  const wheelFree = SM.save.wheel.date !== U.today();
  return `<h2 class="sec-title">🎮 Jouer</h2>
      <div class="modes">
        <button class="mode m-arena" data-mode="arena"><span class="m-ico">⚔️</span><b>Arène</b><small>Duel 3 manches avec ton équipe • ${getDivision(SM.save.arena.pts).name}</small></button>
        <button class="mode m-hl" data-mode="hl"><span class="m-ico">📊</span><b>Plus ou Moins</b><small>Devine qui a la meilleure note. Encaisse avant de tout perdre !</small></button>
        <button class="mode m-quiz" data-mode="quiz"><span class="m-ico">🕵️</span><b>Qui suis-je ?</b><small>Trouve l'athlète avec le moins d'indices possible</small></button>
        <button class="mode m-wheel" data-mode="wheel">${wheelFree ? '<span class="b-dot">1</span>' : ''}<span class="m-ico">🎡</span><b>Roue du jour</b><small>${wheelFree ? 'Ton tour gratuit est prêt !' : 'Tours bonus à 200 🪙'}</small></button>
      </div>
      <p class="muted center">Gains des mini-jeux aujourd'hui : ${U.fmt(earned)} / ${U.fmt(MINI_CAP)} 🪙</p>`;
};

// Mode buttons (and « ‹ Jouer ») are handled once on #main: the screen's HTML is rebuilt on every render,
// and the online screen inserts its own back button later.
U.$('#main').addEventListener('click', (e) => {
  const b = e.target.closest('[data-mode]');
  if (!b || ui.current() !== 'play') return;
  ui.sub.play = b.dataset.mode;
  ui.render();
});

ui.afterRender.play = () => {
  const sub = ui.sub.play || 'hub';
  if (sub === 'arena') arenaBind();
  if (sub === 'hl') hlBind();
  if (sub === 'quiz') quizBind();
  if (sub === 'wheel') wheelBind();
};
