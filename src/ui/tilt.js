/* Inclinaison 3D + reflets */
import { SM } from '../core/sm.js';
import { U } from '../core/utils.js';

SM.bindTilt = () => {
  const move = (e) => {
    const card = e.target.closest && e.target.closest('.card.tilt, .tilt-zone .card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width,
      py = (e.clientY - r.top) / r.height;
    card.style.setProperty('--mx', `${px * 100}%`);
    card.style.setProperty('--my', `${py * 100}%`);
    card.style.setProperty('--rx', `${(0.5 - py) * 22}deg`);
    card.style.setProperty('--ry', `${(px - 0.5) * 22}deg`);
    card.classList.add('tilting');
  };
  document.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('pointerout', (e) => {
    const c = e.target.closest && e.target.closest('.card');
    if (c && !c.contains(e.relatedTarget)) {
      c.classList.remove('tilting');
      c.style.removeProperty('--rx');
      c.style.removeProperty('--ry');
    }
  });
  window.addEventListener('deviceorientation', (e) => {
    if (e.gamma == null) return;
    const big = U.$('#fullcard .fc-face:not(.hidden) .card, #fullcard .card, #inspector .card, #walkout .card');
    if (!big) return;
    const ry = U.clamp(e.gamma, -30, 30) * 0.7,
      rx = U.clamp(e.beta - 45, -30, 30) * -0.6;
    big.style.setProperty('--rx', `${rx}deg`);
    big.style.setProperty('--ry', `${ry}deg`);
    big.style.setProperty('--mx', `${50 + ry * 2}%`);
    big.style.setProperty('--my', `${50 - rx * 2}%`);
    big.classList.add('tilting');
  });
};
