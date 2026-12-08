/* ======================= CARTE EN PLEIN ÉCRAN ======================= */
import { SM } from '../core/sm.js';
import { U } from '../core/utils.js';

SM.fullscreenCard = (id, o = {}) => {
  const c = SM.cardById[id];
  if (!c) return;
  const locked = !SM.owned(id) && !o.fin;
  let el = U.$('#fullcard');
  if (el) el.remove();
  el = document.createElement('div');
  el.id = 'fullcard';
  const back = !locked && SM.cardBackHTML ? `<div class="fc-face back hidden">${SM.cardBackHTML(c)}</div>` : '';
  el.innerHTML = `<div class="fc-stage"><div class="fc-card tilt-zone"><div class="fc-face front">${SM.cardHTML(c, { locked, fin: o.fin, cls: 'big' })}</div>${back}</div></div>
      <div class="fc-bar">${back ? '<button class="btn ghost" id="fcFlip">↺ Retourner</button>' : ''}<button class="btn ghost" id="fcClose">✕ Fermer</button></div>
      <div class="fc-hint">${back ? 'Touche la carte pour la retourner' : ''}</div>`;
  document.body.appendChild(el);
  SM.hydrate && SM.hydrate(el);
  U.$('.fc-face.front .card', el).classList.add('tilt');
  requestAnimationFrame(() => el.classList.add('open'));
  SM.sfx.whoosh && SM.sfx.whoosh();
  const card = U.$('.fc-card', el);
  const flip = () => {
    if (!back) return;
    const f = U.$('.fc-face.front', el),
      b = U.$('.fc-face.back', el);
    const toBack = b.classList.contains('hidden');
    card.classList.add('flipping');
    SM.sfx.click();
    setTimeout(() => {
      f.classList.toggle('hidden', toBack);
      b.classList.toggle('hidden', !toBack);
      card.classList.remove('flipping');
      if (toBack && SM.fillBio) SM.fillBio(b, c);
    }, 200);
  };
  const close = () => {
    el.classList.remove('open');
    document.removeEventListener('keydown', key);
    setTimeout(() => el.remove(), 300);
  };
  const key = (e) => {
    if (e.key === 'Escape') close();
    else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      flip();
    }
  };
  document.addEventListener('keydown', key);
  card.addEventListener('click', (e) => {
    e.stopPropagation();
    flip();
  });
  el.addEventListener('click', (e) => {
    if (e.target === el || e.target.classList.contains('fc-stage')) close();
  });
  const fb = U.$('#fcFlip', el);
  if (fb) fb.onclick = flip;
  U.$('#fcClose', el).onclick = close;
};
// Dans la fiche d'une carte : toucher la carte l'ouvre en grand
const insp0 = SM.ui.inspect;
SM.ui.inspect = (id) => {
  insp0(id);
  const sheet = U.$('#modal .sheet');
  if (!sheet) return;
  const front = U.$('.insp-card > .card', sheet);
  if (!front) return;
  front.title = 'Afficher en grand';
  front.addEventListener('click', () => SM.fullscreenCard(id));
  const fl = U.$('#iFlip', sheet);
  if (fl) fl.insertAdjacentHTML('afterend', '<button class="btn ghost flip-btn" id="iFull">⛶ Plein écran</button>');
  const fu = U.$('#iFull', sheet);
  if (fu) fu.onclick = () => SM.fullscreenCard(id);
};
