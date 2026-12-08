/* ======================= ÉCRAN DÉFIS ======================= */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { M } from '../modes.js';
import { ACH, QUEST_POOL } from './tracking.js';
import { ui } from '../../ui/ui.js';

M.renderQuests = () => {
  M.ensureQuests();
  const s = SM.save;
  const q = s.quests;
  const lvl = s.level;
  const daily = s.daily.last !== U.today();
  const next = [1, 2, 3, 4, 5].map((k) => ({ l: lvl + k, r: SM.levelReward(lvl + k) }));
  const msLeft = (() => {
    const d = new Date();
    d.setHours(24, 0, 0, 0);
    return d - Date.now();
  })();
  const allDone = q.list.length && q.list.every((x) => x.claimed);
  return `
      <div class="lvl-card">
        <div class="lvl-badge">${lvl}</div>
        <div class="lvl-txt"><b>Niveau ${lvl}</b><div class="bar xp"><i style="width:${(s.xp / SM.xpNeed(lvl)) * 100}%"></i></div><small>${U.fmt(s.xp)} / ${U.fmt(SM.xpNeed(lvl))} XP</small></div>
      </div>
      <div class="track">${next.map((n) => `<div class="track-step"><b>Niv. ${n.l}</b><span>${SM.rewardText(n.r)}</span></div>`).join('')}</div>
      <button class="banner ${daily ? 'daily-banner' : ''}" id="openDaily2"><span class="b-ico">📅</span><span><b>Calendrier quotidien</b><small>${daily ? 'Ta récompense du jour est prête !' : `Série en cours : ${s.daily.streak} jour${s.daily.streak > 1 ? 's' : ''}`}</small></span><span class="b-go">›</span></button>
      <h2 class="sec-title">🎯 Défis du jour <small>nouveaux dans ${U.timeLeft(msLeft)}</small></h2>
      <div class="quests">${q.list
        .map((x) => {
          const d = QUEST_POOL.find((k) => k.id === x.id);
          if (!d) return '';
          const p = Math.min(d.n, x.p);
          const ready = p >= d.n && !x.claimed;
          return `<div class="quest ${x.claimed ? 'done' : ''}"><div class="q-main"><b>${d.label}</b><div class="bar"><i style="width:${(p / d.n) * 100}%"></i></div><small>${p}/${d.n} • ${SM.rewardText(d.r)} + 40 XP</small></div>
          ${x.claimed ? '<span class="q-ok">✓</span>' : `<button class="btn ${ready ? 'gold' : 'ghost'} sm" data-q="${x.id}" ${ready ? '' : 'disabled'}>Récupérer</button>`}</div>`;
        })
        .join('')}
      <div class="quest chest ${q.chest ? 'done' : ''}"><div class="q-main"><b>🧰 Coffre bonus : termine les 3 défis</b><small>1 booster Premium + 150 💎</small></div>${q.chest ? '<span class="q-ok">✓</span>' : `<button class="btn ${allDone ? 'gold' : 'ghost'} sm" id="chest" ${allDone ? '' : 'disabled'}>Ouvrir</button>`}</div></div>
      <h2 class="sec-title">🏆 Succès</h2>
      <div class="quests">${ACH.map((a) => {
        const lv = SM.save.ach[a.id] || 0;
        const max = lv >= a.t.length;
        const t = a.t[Math.min(lv, a.t.length - 1)];
        const v = a.get();
        const ready = !max && v >= t;
        return `<div class="quest ${max ? 'done' : ''}"><div class="q-main"><b>${a.label.replace('{t}', U.fmt(t))} <span class="stars">${'★'.repeat(lv)}${'☆'.repeat(a.t.length - lv)}</span></b><div class="bar"><i style="width:${Math.min(100, (v / t) * 100)}%"></i></div><small>${U.fmt(Math.min(v, t))}/${U.fmt(t)}${max ? '' : ' • ' + SM.rewardText(a.r(lv))}</small></div>
          ${max ? '<span class="q-ok">✓</span>' : `<button class="btn ${ready ? 'gold' : 'ghost'} sm" data-ach="${a.id}" ${ready ? '' : 'disabled'}>Récupérer</button>`}</div>`;
      }).join('')}</div>`;
};
ui.afterRender.quests = () => {
  const main = U.$('#main');
  U.$('#openDaily2', main).onclick = M.dailyModal;
  U.$$('[data-q]', main).forEach(
    (b) =>
      (b.onclick = () => {
        const x = SM.save.quests.list.find((k) => k.id === b.dataset.q);
        const d = QUEST_POOL.find((k) => k.id === x.id);
        if (!x || x.claimed || x.p < d.n) return;
        x.claimed = true;
        SM.grant(d.r);
        SM.addXP(40);
        SM.persist();
        SM.sfx.coin();
        ui.toast(`🎯 ${SM.rewardText(d.r)}`, 'gold');
        ui.render();
      })
  );
  const ch = U.$('#chest', main);
  if (ch)
    ch.onclick = () => {
      SM.save.quests.chest = true;
      SM.grant({ packs: { premium: 1 }, shards: 150 });
      SM.addXP(60);
      SM.persist();
      SM.sfx.fanfare();
      SM.fx.confetti(['#fde68a', '#a855f7', '#fff']);
      ui.toast('🧰 Coffre ouvert : booster Premium + 150 💎', 'gold');
      ui.render();
    };
  U.$$('[data-ach]', main).forEach(
    (b) =>
      (b.onclick = () => {
        const a = ACH.find((k) => k.id === b.dataset.ach);
        const lv = SM.save.ach[a.id] || 0;
        if (lv >= a.t.length || a.get() < a.t[lv]) return;
        const r = a.r(lv);
        SM.grant(r);
        SM.save.ach[a.id] = lv + 1;
        SM.addXP(80);
        SM.persist();
        SM.sfx.fanfare();
        ui.toast(`🏆 Succès : ${SM.rewardText(r)}`, 'gold');
        ui.render();
      })
  );
};
