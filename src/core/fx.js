/* ======================= EFFETS (particules, flash, secousse) ======================= */
import { SM } from './sm.js';

const FX = (SM.fx = {});
let cv,
  ctx,
  parts = [],
  running = false;
FX.init = () => {
  cv = document.getElementById('fxCanvas');
  ctx = cv.getContext('2d');
  const rs = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = innerWidth * dpr;
    cv.height = innerHeight * dpr;
    cv.style.width = innerWidth + 'px';
    cv.style.height = innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  addEventListener('resize', rs);
  rs();
};
function loop() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= p.decay;
    if (p.life <= 0) {
      parts.splice(i, 1);
      continue;
    }
    p.vy += p.g;
    p.vx *= p.drag;
    p.vy *= p.drag;
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vr;
    ctx.globalAlpha = Math.min(1, p.life * 1.5);
    ctx.fillStyle = p.color;
    if (p.shape === 'rect') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillRect(-p.s, -p.s * 0.45, p.s * 2, p.s * 0.9);
      ctx.restore();
    } else if (p.shape === 'star') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        ctx.rotate(Math.PI / 2);
        ctx.moveTo(0, 0);
        ctx.lineTo(p.s * 0.35, p.s * 0.35);
        ctx.lineTo(0, p.s * 1.6);
        ctx.lineTo(-p.s * 0.35, p.s * 0.35);
      }
      ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.s * p.life, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  if (parts.length) requestAnimationFrame(loop);
  else running = false;
}
function kick() {
  if (!running) {
    running = true;
    requestAnimationFrame(loop);
  }
}
FX.burst = (x, y, colors, n = 60, o = {}) => {
  // mode allégé (features/perf/perf-mode.js) ou « Effets réduits » : quatre fois moins de particules
  if (SM.fxLite ? SM.fxLite() : SM.save.settings.reduceFx) n = Math.ceil(n / 4);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2,
      sp = (o.speed || 9) * (0.3 + Math.random());
    parts.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - (o.up || 2),
      g: o.g ?? 0.18,
      drag: 0.985,
      s: (o.size || 4) * (0.5 + Math.random()),
      color: colors[i % colors.length],
      life: 1,
      decay: 0.008 + Math.random() * 0.012,
      rot: Math.random() * 6,
      vr: (Math.random() - 0.5) * 0.3,
      shape: o.shape || (Math.random() < 0.5 ? 'rect' : 'dot'),
    });
  }
  kick();
};
FX.confetti = (colors) => {
  for (let k = 0; k < 2; k++)
    FX.burst(k ? innerWidth * 0.85 : innerWidth * 0.15, innerHeight * 0.75, colors, 70, { speed: 14, up: 9, g: 0.25, shape: 'rect' });
};
FX.sparkles = (x, y, colors, n = 24) => FX.burst(x, y, colors, n, { speed: 5, up: 0.5, g: 0.02, size: 5, shape: 'star' });
FX.flash = (color = '#fff', dur = 350) => {
  const f = document.getElementById('flash');
  f.style.background = color;
  f.style.transition = 'none';
  f.style.opacity = '0.95';
  requestAnimationFrame(() => {
    f.style.transition = `opacity ${dur}ms ease-out`;
    f.style.opacity = '0';
  });
};
FX.shake = (el = document.body, cls = 'shake') => {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 600);
};
