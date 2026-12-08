/* ---------- Roue du jour ---------- */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { back } from './shared.js';
import { ui } from '../../ui/ui.js';

const SLICES = [
  { label: '200 🪙', w: 22, c: '#0284c7', r: { coins: 200 } },
  { label: '60 💎', w: 18, c: '#7c3aed', r: { shards: 60 } },
  { label: 'Classique', w: 14, c: '#2563eb', r: { packs: { classic: 1 } } },
  { label: '500 🪙', w: 14, c: '#059669', r: { coins: 500 } },
  { label: '150 💎', w: 10, c: '#4f46e5', r: { shards: 150 } },
  { label: 'Premium', w: 9, c: '#9333ea', r: { packs: { premium: 1 } } },
  { label: '1 000 🪙', w: 9, c: '#db2777', r: { coins: 1000 } },
  { label: 'Légendes', w: 4, c: '#d97706', r: { packs: { legendes: 1 } } },
];
let wheelAngle = 0,
  spinning = false;
export function wheelView() {
  const free = SM.save.wheel.date !== U.today();
  return `${back()}<h2 class="center">🎡 Roue du jour</h2><p class="muted center">${free ? '1 tour gratuit par jour !' : 'Tours bonus : 200 🪙 (3 max par jour)'}</p>
      <div class="wheel-wrap"><div class="wheel-pointer"></div><canvas id="wheel" width="560" height="560"></canvas></div>
      <button class="btn gold wide" id="spin">${free ? 'Tourner gratuitement' : `Tourner (200 🪙) • ${Math.max(0, 3 - (SM.save.wheel.paidDate === U.today() ? SM.save.wheel.paid || 0 : 0))} restant(s)`}</button>`;
}
function drawWheel(rot) {
  const cv = U.$('#wheel');
  if (!cv) return;
  const c = cv.getContext('2d');
  const cx = 280,
    cy = 280,
    R = 268;
  const arc = (Math.PI * 2) / SLICES.length;
  c.clearRect(0, 0, 560, 560);
  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  SLICES.forEach((s, i) => {
    const g = c.createRadialGradient(0, 0, 40, 0, 0, R);
    g.addColorStop(0, s.c);
    g.addColorStop(1, '#0b1020');
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, R, i * arc, (i + 1) * arc);
    c.closePath();
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = 'rgba(253,230,138,.6)';
    c.lineWidth = 3;
    c.stroke();
    c.save();
    c.rotate(i * arc + arc / 2);
    c.fillStyle = '#fff';
    c.font = '800 26px Inter, system-ui, sans-serif';
    c.textAlign = 'right';
    c.textBaseline = 'middle';
    c.shadowColor = 'rgba(0,0,0,.6)';
    c.shadowBlur = 6;
    c.fillText(s.label, R - 22, 0);
    c.restore();
  });
  c.restore();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    c.beginPath();
    c.arc(cx + Math.cos(a) * (R + 2), cy + Math.sin(a) * (R + 2), 5, 0, Math.PI * 2);
    c.fillStyle = i % 2 ? '#fde68a' : '#fff';
    c.fill();
  }
  c.beginPath();
  c.arc(cx, cy, 46, 0, Math.PI * 2);
  c.fillStyle = '#0b1020';
  c.fill();
  c.lineWidth = 6;
  c.strokeStyle = '#fbbf24';
  c.stroke();
  c.fillStyle = '#fbbf24';
  c.font = '900 30px sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('SM', cx, cy + 2);
}
export function wheelBind() {
  drawWheel(wheelAngle);
  U.$('#spin').onclick = () => {
    if (spinning) return;
    const w = SM.save.wheel;
    const free = w.date !== U.today();
    if (!free) {
      if (w.paidDate !== U.today()) {
        w.paidDate = U.today();
        w.paid = 0;
      }
      if ((w.paid || 0) >= 3) {
        ui.toast('Reviens demain pour de nouveaux tours !');
        return;
      }
      if (SM.save.coins < 200) {
        SM.sfx.bad();
        ui.toast('Il te faut 200 🪙');
        return;
      }
      SM.save.coins -= 200;
      w.paid = (w.paid || 0) + 1;
    } else w.date = U.today();
    SM.persist();
    ui.refreshHUD();
    spinning = true;
    SM.track('wheel', 1);
    const tot = SLICES.reduce((a, s) => a + s.w, 0);
    let t = Math.random() * tot,
      idx = 0;
    for (let i = 0; i < SLICES.length; i++) {
      t -= SLICES[i].w;
      if (t <= 0) {
        idx = i;
        break;
      }
    }
    const arc = (Math.PI * 2) / SLICES.length;
    const target = -Math.PI / 2 - (idx * arc + arc / 2) + (Math.random() - 0.5) * arc * 0.6;
    const start = wheelAngle;
    const base = start - (start % (Math.PI * 2));
    const end = base + Math.PI * 2 * 6 + (((target % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
    const t0 = performance.now(),
      dur = 4200;
    let lastTick = 0;
    const anim = (now) => {
      const p = Math.min(1, (now - t0) / dur),
        e = 1 - Math.pow(1 - p, 4);
      wheelAngle = start + (end - start) * e;
      drawWheel(wheelAngle);
      const tick = Math.floor(wheelAngle / arc);
      if (tick !== lastTick) {
        lastTick = tick;
        SM.sfx.tone(1200, 0.02, 'square', 0.03);
      }
      if (p < 1) requestAnimationFrame(anim);
      else {
        spinning = false;
        const s = SLICES[idx];
        SM.grant(s.r);
        SM.addXP(15);
        SM.persist();
        SM.sfx.fanfare();
        SM.fx.confetti([s.c, '#fde68a', '#fff']);
        ui.toast(`🎡 Gagné : ${SM.rewardText(s.r)} !`, 'gold');
        setTimeout(() => {
          if (ui.sub.play === 'wheel') ui.render();
        }, 900);
      }
    };
    requestAnimationFrame(anim);
  };
}
