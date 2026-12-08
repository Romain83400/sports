/* SportsMasters v7 — modes de jeu, défis, forge, réglages */
(function () {
  'use strict';
  const SM = window.SM, U = SM.U, ui = SM.ui;
  const M = SM.modes = {};

  /* ======================= SUIVI (quêtes & succès) ======================= */
  const QUEST_POOL = [
    { id: 'pack3', ev: 'pack', n: 3, label: 'Ouvre 3 boosters', r: { coins: 200 } },
    { id: 'pack6', ev: 'pack', n: 6, label: 'Ouvre 6 boosters', r: { coins: 350 } },
    { id: 'new5', ev: 'new', n: 5, label: 'Obtiens 5 nouvelles cartes', r: { coins: 250 } },
    { id: 'new12', ev: 'new', n: 12, label: 'Obtiens 12 nouvelles cartes', r: { shards: 120 } },
    { id: 'rare3', ev: 'rare', n: 3, label: 'Obtiens 3 cartes Rare ou mieux', r: { coins: 250 } },
    { id: 'epic1', ev: 'epic', n: 1, label: 'Obtiens une carte Épique ou mieux', r: { shards: 100 } },
    { id: 'arena2', ev: 'arena', n: 2, label: 'Gagne 2 matchs d\'Arène', r: { coins: 300 } },
    { id: 'hl5', ev: 'hl', n: 5, label: 'Fais une série de 5 au Plus ou Moins', r: { coins: 250 } },
    { id: 'quiz3', ev: 'quiz', n: 3, label: 'Trouve 3 athlètes au Qui suis-je ?', r: { coins: 250 } },
    { id: 'rec5', ev: 'recycle', n: 5, label: 'Recycle 5 doublons', r: { shards: 80 } },
    { id: 'wheel', ev: 'wheel', n: 1, label: 'Fais tourner la roue', r: { coins: 150 } },
    { id: 'fusion', ev: 'fusion', n: 1, label: 'Réalise une fusion à la Forge', r: { shards: 100 } },
    { id: 'sportpk', ev: 'sportpack', n: 1, label: 'Ouvre un booster Sport du jour', r: { coins: 200 } }
  ];
  M.ensureQuests = () => {
    const q = SM.save.quests; if (q.date === U.today()) return;
    const r = U.rng(U.hash('q' + U.today() + SM.save.created));
    const picked = []; const evs = new Set();
    U.shuffle(QUEST_POOL, r).forEach((d) => { if (picked.length < 3 && !evs.has(d.ev)) { picked.push(d); evs.add(d.ev); } });
    q.date = U.today(); q.list = picked.map((d) => ({ id: d.id, p: 0, claimed: false })); q.chest = false; SM.persist();
  };
  M.questsReady = () => { M.ensureQuests(); const q = SM.save.quests; let n = q.list.filter((x) => { const d = QUEST_POOL.find((k) => k.id === x.id); return d && !x.claimed && x.p >= d.n; }).length; if (!q.chest && q.list.length && q.list.every((x) => x.claimed)) n++; return n + M.achReady(); };
  SM.track = (ev, n = 1) => {
    M.ensureQuests();
    SM.save.quests.list.forEach((x) => { const d = QUEST_POOL.find((k) => k.id === x.id); if (!d || d.ev !== ev || x.claimed) return; const before = x.p; x.p = d.ev === 'hl' ? Math.max(x.p, n) : x.p + n; if (before < d.n && x.p >= d.n) setTimeout(() => ui.toast(`🎯 Défi terminé : ${d.label}`, 'green'), 600); });
    if (ev === 'fusion') SM.save.stats.fusions += n;
    SM.persist();
  };

  /* Succès à paliers */
  const ACH = [
    { id: 'packs', label: 'Ouvrir {t} boosters', get: () => SM.save.stats.packs, t: [10, 50, 150, 400], r: (i) => ({ coins: [300, 800, 2000, 5000][i], packs: i >= 2 ? { premium: i - 1 } : undefined }) },
    { id: 'uniq', label: 'Posséder {t} cartes différentes', get: () => SM.uniqueCount(), t: [50, 200, 500, 1000, SM.CARDS.length], r: (i) => ({ shards: [150, 400, 1000, 2500, 10000][i], packs: { [['classic', 'premium', 'legendes', 'legendes', 'prestige'][i]]: 1 } }) },
    { id: 'leg', label: 'Posséder {t} cartes Légendaire ou mieux', get: () => Object.keys(SM.save.coll).filter((id) => SM.owned(id) && SM.RARITIES[SM.cardById[id].rarity].rank >= 4).length, t: [1, 10, 40, 100], r: (i) => ({ coins: [400, 1000, 2500, 6000][i] }) },
    { id: 'spe', label: 'Posséder {t} Moments ou Icônes', get: () => SM.SPECIALS.filter((c) => SM.owned(c.id)).length, t: [1, 5, 20, 60], r: (i) => ({ shards: [200, 600, 1500, 5000][i] }) },
    { id: 'sets', label: 'Compléter {t} sport(s) à 100 %', get: () => SM.SPORTS.filter((s) => SM.setProgress(s.id).pct >= 1).length, t: [1, 5, 15, 49], r: (i) => ({ packs: { [['premium', 'legendes', 'prestige', 'prestige'][i]]: i + 1 } }) },
    { id: 'fin', label: 'Posséder {t} cartes à finition spéciale', get: () => Object.values(SM.save.coll).filter((o) => o.n > 0 && o.best !== 'STANDARD').length, t: [5, 25, 80, 200], r: (i) => ({ shards: [150, 500, 1200, 3000][i] }) },
    { id: 'arena', label: 'Gagner {t} matchs d\'Arène', get: () => SM.save.stats.arenaWins, t: [3, 15, 50, 150], r: (i) => ({ coins: [300, 800, 2000, 5000][i] }) },
    { id: 'fus', label: 'Réaliser {t} fusions', get: () => SM.save.stats.fusions, t: [1, 10, 40], r: (i) => ({ shards: [100, 400, 1200][i] }) }
  ];
  M.achReady = () => ACH.filter((a) => { const lv = SM.save.ach[a.id] || 0; return lv < a.t.length && a.get() >= a.t[lv]; }).length;

  /* ======================= RÉCOMPENSE QUOTIDIENNE ======================= */
  const DAILY = [{ coins: 200 }, { packs: { classic: 1 } }, { shards: 80 }, { coins: 400 }, { packs: { premium: 1 } }, { shards: 200, coins: 300 }, { packs: { legendes: 1 } }];
  M.dailyModal = () => {
    const s = SM.save; const today = U.today(); const claimed = s.daily.last === today;
    let streak = s.daily.streak; if (!claimed && s.daily.last && U.daysBetween(s.daily.last, today) > 1) streak = 0;
    const dayIdx = claimed ? (streak - 1) % 7 : streak % 7;
    const sheet = ui.modal(`<h2 class="center">📅 Récompenses quotidiennes</h2><p class="muted center">Connecte-toi chaque jour : le 7e jour, un booster Légendes t'attend !</p>
      <div class="cal">${DAILY.map((r, i) => `<div class="cal-day ${i < dayIdx || (claimed && i === dayIdx) ? 'got' : ''} ${i === dayIdx && !claimed ? 'today' : ''} ${i === 6 ? 'big' : ''}"><small>Jour ${i + 1}</small><span class="cal-ico">${r.packs ? '🎴' : r.shards && !r.coins ? '💎' : '🪙'}</span><b>${SM.rewardText(r)}</b></div>`).join('')}</div>
      <button class="btn gold wide" id="claimDaily" ${claimed ? 'disabled' : ''}>${claimed ? 'Reviens demain !' : 'Récupérer'}</button>`, { cls: 'daily-sheet' });
    const b = U.$('#claimDaily', sheet); if (b && !claimed) b.onclick = () => {
      const r = DAILY[dayIdx]; SM.grant(r); s.daily.last = today; s.daily.streak = streak + 1; SM.addXP(30); SM.persist();
      SM.sfx.fanfare(); SM.fx.confetti(['#fde68a', '#34d399', '#fff']); ui.toast(`🎁 Jour ${dayIdx + 1} : ${SM.rewardText(r)}`, 'gold'); ui.closeModal(); ui.render();
    };
  };

  /* ======================= ÉCRAN DÉFIS ======================= */
  M.renderQuests = () => {
    M.ensureQuests(); const s = SM.save; const q = s.quests; const lvl = s.level;
    const daily = s.daily.last !== U.today();
    const next = [1, 2, 3, 4, 5].map((k) => ({ l: lvl + k, r: SM.levelReward(lvl + k) }));
    const msLeft = (() => { const d = new Date(); d.setHours(24, 0, 0, 0); return d - Date.now(); })();
    const allDone = q.list.length && q.list.every((x) => x.claimed);
    return `
      <div class="lvl-card">
        <div class="lvl-badge">${lvl}</div>
        <div class="lvl-txt"><b>Niveau ${lvl}</b><div class="bar xp"><i style="width:${s.xp / SM.xpNeed(lvl) * 100}%"></i></div><small>${U.fmt(s.xp)} / ${U.fmt(SM.xpNeed(lvl))} XP</small></div>
      </div>
      <div class="track">${next.map((n) => `<div class="track-step"><b>Niv. ${n.l}</b><span>${SM.rewardText(n.r)}</span></div>`).join('')}</div>
      <button class="banner ${daily ? 'daily-banner' : ''}" id="openDaily2"><span class="b-ico">📅</span><span><b>Calendrier quotidien</b><small>${daily ? 'Ta récompense du jour est prête !' : `Série en cours : ${s.daily.streak} jour${s.daily.streak > 1 ? 's' : ''}`}</small></span><span class="b-go">›</span></button>
      <h2 class="sec-title">🎯 Défis du jour <small>nouveaux dans ${U.timeLeft(msLeft)}</small></h2>
      <div class="quests">${q.list.map((x) => {
        const d = QUEST_POOL.find((k) => k.id === x.id); if (!d) return ''; const p = Math.min(d.n, x.p); const ready = p >= d.n && !x.claimed;
        return `<div class="quest ${x.claimed ? 'done' : ''}"><div class="q-main"><b>${d.label}</b><div class="bar"><i style="width:${p / d.n * 100}%"></i></div><small>${p}/${d.n} • ${SM.rewardText(d.r)} + 40 XP</small></div>
          ${x.claimed ? '<span class="q-ok">✓</span>' : `<button class="btn ${ready ? 'gold' : 'ghost'} sm" data-q="${x.id}" ${ready ? '' : 'disabled'}>Récupérer</button>`}</div>`;
      }).join('')}
      <div class="quest chest ${q.chest ? 'done' : ''}"><div class="q-main"><b>🧰 Coffre bonus : termine les 3 défis</b><small>1 booster Premium + 150 💎</small></div>${q.chest ? '<span class="q-ok">✓</span>' : `<button class="btn ${allDone ? 'gold' : 'ghost'} sm" id="chest" ${allDone ? '' : 'disabled'}>Ouvrir</button>`}</div></div>
      <h2 class="sec-title">🏆 Succès</h2>
      <div class="quests">${ACH.map((a) => {
        const lv = SM.save.ach[a.id] || 0; const max = lv >= a.t.length; const t = a.t[Math.min(lv, a.t.length - 1)]; const v = a.get(); const ready = !max && v >= t;
        return `<div class="quest ${max ? 'done' : ''}"><div class="q-main"><b>${a.label.replace('{t}', U.fmt(t))} <span class="stars">${'★'.repeat(lv)}${'☆'.repeat(a.t.length - lv)}</span></b><div class="bar"><i style="width:${Math.min(100, v / t * 100)}%"></i></div><small>${U.fmt(Math.min(v, t))}/${U.fmt(t)}${max ? '' : ' • ' + SM.rewardText(a.r(lv))}</small></div>
          ${max ? '<span class="q-ok">✓</span>' : `<button class="btn ${ready ? 'gold' : 'ghost'} sm" data-ach="${a.id}" ${ready ? '' : 'disabled'}>Récupérer</button>`}</div>`;
      }).join('')}</div>`;
  };
  ui.afterRender.quests = () => {
    const main = U.$('#main');
    U.$('#openDaily2', main).onclick = M.dailyModal;
    U.$$('[data-q]', main).forEach((b) => b.onclick = () => {
      const x = SM.save.quests.list.find((k) => k.id === b.dataset.q); const d = QUEST_POOL.find((k) => k.id === x.id);
      if (!x || x.claimed || x.p < d.n) return; x.claimed = true; SM.grant(d.r); SM.addXP(40); SM.persist(); SM.sfx.coin(); ui.toast(`🎯 ${SM.rewardText(d.r)}`, 'gold'); ui.render();
    });
    const ch = U.$('#chest', main); if (ch) ch.onclick = () => { SM.save.quests.chest = true; SM.grant({ packs: { premium: 1 }, shards: 150 }); SM.addXP(60); SM.persist(); SM.sfx.fanfare(); SM.fx.confetti(['#fde68a', '#a855f7', '#fff']); ui.toast('🧰 Coffre ouvert : booster Premium + 150 💎', 'gold'); ui.render(); };
    U.$$('[data-ach]', main).forEach((b) => b.onclick = () => {
      const a = ACH.find((k) => k.id === b.dataset.ach); const lv = SM.save.ach[a.id] || 0; if (lv >= a.t.length || a.get() < a.t[lv]) return;
      const r = a.r(lv); SM.grant(r); SM.save.ach[a.id] = lv + 1; SM.addXP(80); SM.persist(); SM.sfx.fanfare(); ui.toast(`🏆 Succès : ${SM.rewardText(r)}`, 'gold'); ui.render();
    });
  };

  /* ======================= ÉCRAN JOUER ======================= */
  const MINI_CAP = 3000;
  function miniEarn(n) {
    const m = SM.save.mini; if (m.date !== U.today()) { m.date = U.today(); m.earned = 0; }
    const g = Math.max(0, Math.min(n, MINI_CAP - m.earned)); m.earned += g; SM.save.coins += g; return g;
  }
  M.renderPlay = () => {
    const sub = ui.sub.play || 'hub';
    if (sub === 'arena') return arenaView();
    if (sub === 'hl') return hlView();
    if (sub === 'quiz') return quizView();
    if (sub === 'wheel') return wheelView();
    const m = SM.save.mini; const earned = m.date === U.today() ? m.earned : 0;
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
  const back = () => `<button class="back" data-mode="hub">‹ Jouer</button>`;
  ui.afterRender.play = () => {
    const main = U.$('#main');
    U.$$('[data-mode]', main).forEach((b) => b.onclick = () => { ui.sub.play = b.dataset.mode; ui.render(); });
    const sub = ui.sub.play || 'hub';
    if (sub === 'arena') arenaBind(); if (sub === 'hl') hlBind(); if (sub === 'quiz') quizBind(); if (sub === 'wheel') wheelBind();
  };

  /* ---------- Arène ---------- */
  const DIVS = [
    { name: '🥉 Bronze', min: 0, opp: [80, 88] }, { name: '🥈 Argent', min: 150, opp: [84, 91] }, { name: '🥇 Or', min: 400, opp: [87, 93] },
    { name: '💠 Platine', min: 800, opp: [89, 95] }, { name: '💎 Diamant', min: 1400, opp: [91, 97] }, { name: '👑 Légende', min: 2200, opp: [93, 99] }
  ];
  function getDivision(p) { let d = DIVS[0]; DIVS.forEach((x) => { if (p >= x.min) d = x; }); return d; }
  M.getDivision = getDivision;
  let match = null;
  function effStats(c) { const o = SM.owned(c.id); const b = o ? SM.FINISHES[o.best].bonus : 0; return { tec: c.tec + b, phy: c.phy + b, men: c.men + b }; }
  function synergies(cards) {
    const chips = []; let bonus = 0;
    if (cards.length === 3) {
      if (cards.every((c) => c.sport === cards[0].sport)) { chips.push(`${SM.sportById[cards[0].sport].icon} Même sport +3`); bonus += 3; }
      else if (cards.every((c) => SM.sportById[c.sport].cat === SM.sportById[cards[0].sport].cat)) { chips.push(`${SM.CATEGORIES[SM.sportById[cards[0].sport].cat].icon} Même famille +2`); bonus += 2; }
      if (cards.every((c) => c.cc === cards[0].cc)) { chips.push(`${U.flag(cards[0].cc)} Même pays +3`); bonus += 3; }
    }
    const sp = cards.filter((c) => c.type !== 'athlete').length; if (sp) { chips.push(`◈ Spéciales +${sp * 2}`); bonus += sp * 2; }
    return { chips, bonus };
  }
  function arenaView() {
    const team = SM.save.arena.team.filter((id) => SM.owned(id)).map((id) => SM.cardById[id]); SM.save.arena.team = team.map((c) => c.id);
    const div = getDivision(SM.save.arena.pts); const nextDiv = DIVS[DIVS.indexOf(div) + 1];
    if (match) return arenaMatchView();
    const syn = synergies(team);
    const owned = SM.CARDS.filter((c) => SM.owned(c.id) && !SM.save.arena.team.includes(c.id)).sort((a, b) => b.ovr - a.ovr).slice(0, 40);
    return `${back()}<div class="arena-head"><h2>⚔️ Arène</h2><div class="div-badge">${div.name} • ${SM.save.arena.pts} pts${nextDiv ? ` <small>(${nextDiv.min - SM.save.arena.pts} pts avant ${nextDiv.name})</small>` : ''}</div></div>
      <p class="muted">Compose une équipe de 3. À chaque manche, choisis la statistique qui affronte la carte adverse. Les synergies (même sport, même pays, cartes spéciales) et les finitions donnent des bonus.</p>
      <div class="team tilt-zone">${[0, 1, 2].map((i) => team[i] ? `<div class="team-slot filled" data-rm="${i}">${SM.cardHTML(team[i])}</div>` : `<div class="team-slot">Emplacement ${i + 1}</div>`).join('')}</div>
      <div class="chips">${syn.chips.map((c) => `<span class="chip">${c}</span>`).join('') || '<span class="muted">Astuce : 3 cartes du même sport ou du même pays = bonus</span>'}</div>
      <div class="row"><button class="btn ghost" id="autoTeam">✨ Meilleure équipe</button><button class="btn gold" id="startMatch" ${team.length < 3 ? 'disabled' : ''}>Lancer le match</button></div>
      <h3 class="cat-title">Tes meilleures cartes</h3>
      <div class="card-grid small">${owned.length ? owned.map((c) => `<div class="cg-item" data-add="${c.id}">${SM.cardHTML(c)}</div>`).join('') : '<p class="muted">Ouvre des boosters pour recruter des athlètes !</p>'}</div>`;
  }
  function arenaMatchView() {
    const m = match; const i = m.round; const pc = m.p[Math.min(i, 2)], ec = m.e[Math.min(i, 2)];
    return `<div class="match">
      <div class="match-score"><span>Toi <b>${m.ps}</b></span><small>Manche ${Math.min(i + 1, 3)} / 3</small><span><b>${m.es}</b> ${m.oppName}</span></div>
      <div class="duel tilt-zone"><div class="duel-side">${SM.cardHTML(pc)}</div><div class="vs">VS</div><div class="duel-side ${m.revealed ? '' : 'hidden-card'}">${SM.cardHTML(ec, { locked: !m.revealed, hideName: !m.revealed })}</div></div>
      <div class="match-log">${m.log || 'Choisis ta statistique :'}</div>
      ${m.over ? `<button class="btn gold wide" id="endMatch">Continuer</button>` : `<div class="stat-btns">${[['tec', '⚡ Technique'], ['phy', '💪 Physique'], ['men', '🧠 Mental']].map(([k, l]) => `<button class="btn blue" data-stat="${k}" ${m.lock ? 'disabled' : ''}>${l}<small>${effStats(pc)[k] + m.bonus}</small></button>`).join('')}</div>`}
    </div>`;
  }
  function arenaBind() {
    const main = U.$('#main');
    U.$$('[data-add]', main).forEach((el) => el.onclick = () => { const t = SM.save.arena.team; if (t.length < 3) { t.push(el.dataset.add); SM.persist(); SM.sfx.click(); ui.render(); } });
    U.$$('[data-rm]', main).forEach((el) => el.onclick = () => { SM.save.arena.team.splice(+el.dataset.rm, 1); SM.persist(); ui.render(); });
    const a = U.$('#autoTeam', main); if (a) a.onclick = () => { SM.save.arena.team = SM.CARDS.filter((c) => SM.owned(c.id)).sort((x, y) => (y.tec + y.phy + y.men) - (x.tec + x.phy + x.men)).slice(0, 3).map((c) => c.id); SM.persist(); ui.render(); };
    const st = U.$('#startMatch', main); if (st) st.onclick = () => {
      const div = getDivision(SM.save.arena.pts); const pool = SM.CARDS.filter((c) => c.type === 'athlete' && c.ovr >= div.opp[0] && c.ovr <= div.opp[1]);
      const p = SM.save.arena.team.map((id) => SM.cardById[id]); const e = U.shuffle(pool).slice(0, 3);
      const names = ['Les Titans', 'Team Comète', 'Les Invincibles', 'Olympia FC', 'Les Foudres', 'Dream Team', 'Les Mustangs', 'Phénix Club'];
      match = { p, e, round: 0, ps: 0, es: 0, bonus: synergies(p).bonus, oppName: U.pick(names), revealed: false, lock: false, over: false, log: '' };
      ui.render();
    };
    U.$$('[data-stat]', main).forEach((b) => b.onclick = () => {
      const m = match; if (m.lock) return; m.lock = true; const k = b.dataset.stat;
      const pc = m.p[m.round], ec = m.e[m.round]; const pv = effStats(pc)[k] + m.bonus; const ev = ec[k] + (getDivision(SM.save.arena.pts).min >= 800 ? 1 : 0);
      m.revealed = true; const win = pv >= ev; if (win) m.ps++; else m.es++;
      m.log = `${win ? '✅ Manche gagnée' : '❌ Manche perdue'} — ${{ tec: 'Technique', phy: 'Physique', men: 'Mental' }[k]} ${pv} contre ${ev}`;
      win ? SM.sfx.good() : SM.sfx.bad(); ui.render();
      setTimeout(() => {
        m.round++;
        if (m.round >= 3 || m.ps === 2 || m.es === 2) {
          m.over = true; m.round = Math.min(m.round, 2);
          if (m.ps > m.es) { const g = 150; SM.save.coins += g; SM.save.arena.pts += 40; SM.save.stats.arenaWins++; SM.addXP(30); SM.track('arena', 1); m.log = `🏆 VICTOIRE ${m.ps}-${m.es} ! +${g} 🪙 • +40 pts`; SM.sfx.fanfare(); SM.fx.confetti(['#fde68a', '#38bdf8', '#fff']); }
          else { SM.save.coins += 40; SM.save.arena.pts = Math.max(0, SM.save.arena.pts - 15); SM.addXP(10); m.log = `Défaite ${m.ps}-${m.es}… +40 🪙 de consolation • −15 pts`; }
          SM.persist();
        } else { m.revealed = false; m.log = ''; }
        m.lock = false; ui.render();
      }, 1300);
    });
    const end = U.$('#endMatch', main); if (end) end.onclick = () => { match = null; ui.render(); };
  }

  /* ---------- Plus ou Moins ---------- */
  let hl = null;
  const hlPool = () => SM.CARDS.filter((c) => c.type === 'athlete');
  function hlNew() { const p = hlPool(); const a = U.pick(p); let b; do { b = U.pick(p); } while (b.ovr === a.ovr || b.id === a.id); return { a, b, streak: hl ? hl.streak : 0, pot: hl ? hl.pot : 0, shown: false }; }
  function hlView() {
    if (!hl) hl = hlNew();
    return `${back()}<h2>📊 Plus ou Moins</h2><p class="muted">La carte de droite a-t-elle une note plus haute ou plus basse ? Chaque bonne réponse grossit la cagnotte.</p>
      <div class="hl-stats"><span>🔥 Série <b>${hl.streak}</b></span><span>💰 Cagnotte <b>${hl.pot} 🪙</b></span><button class="btn gold sm" id="hlCash" ${hl.pot ? '' : 'disabled'}>Encaisser</button></div>
      <div class="duel tilt-zone"><div class="duel-side">${SM.cardHTML(hl.a)}</div><div class="vs">?</div><div class="duel-side">${SM.cardHTML(hl.b, { cls: hl.shown ? '' : 'hide-ovr' })}</div></div>
      <div class="hl-btns"><button class="btn green" data-hl="up">⬆ Plus haute</button><button class="btn red" data-hl="down">⬇ Plus basse</button></div>
      <div class="match-log" id="hlLog"></div>`;
  }
  function hlBind() {
    const main = U.$('#main');
    U.$$('[data-hl]', main).forEach((b) => b.onclick = () => {
      if (hl.shown) return; hl.shown = true; const ok = (b.dataset.hl === 'up') === (hl.b.ovr > hl.a.ovr);
      if (ok) { hl.streak++; hl.pot += 30 + hl.streak * 10; SM.sfx.good(); SM.track('hl', hl.streak); if (hl.streak > SM.save.stats.hlBest) SM.save.stats.hlBest = hl.streak; }
      else { SM.sfx.bad(); }
      ui.render(); U.$('#hlLog').textContent = ok ? `✅ ${hl.b.name} : ${hl.b.ovr}` : `❌ Raté ! ${hl.b.name} : ${hl.b.ovr}. Cagnotte perdue.`;
      setTimeout(() => { if (ok) { const keep = hl.b; hl = Object.assign(hlNew(), { a: keep }); let b2; do { b2 = U.pick(hlPool()); } while (b2.ovr === keep.ovr); hl.b = b2; } else { hl = null; hl = hlNew(); hl.streak = 0; hl.pot = 0; } if (ui.sub.play === 'hl' && ui.current() === 'play') ui.render(); }, 1400);
    });
    const c = U.$('#hlCash', main); if (c) c.onclick = () => { const g = miniEarn(hl.pot); SM.addXP(Math.min(40, hl.streak * 4)); ui.toast(g ? `💰 +${g} 🪙 encaissées !` : 'Plafond quotidien des mini-jeux atteint', g ? 'gold' : ''); SM.sfx.coin(); hl.pot = 0; hl.streak = 0; SM.persist(); ui.render(); };
  }

  /* ---------- Qui suis-je ? ---------- */
  let quiz = null;
  function quizNew() {
    const pool = SM.CARDS.filter((c) => c.type === 'athlete' && c.ovr >= 86); const ans = U.pick(pool);
    const sameSport = pool.filter((c) => c.sport === ans.sport && c.id !== ans.id);
    const opts = U.shuffle([ans, ...U.shuffle(sameSport.length >= 3 ? sameSport : pool.filter((c) => c.id !== ans.id)).slice(0, 3)]);
    return { ans, opts, clues: 1, done: false, streak: quiz ? quiz.streak : 0 };
  }
  function quizView() {
    if (!quiz) quiz = quizNew(); const a = quiz.ans; const sp = SM.sportById[a.sport];
    const clues = [`${sp.icon} Sport : <b>${sp.name}</b>`, `${U.flag(a.cc)} Pays : <b>${U.country(a.cc)}</b>`, `${SM.RAR_ICON[a.rarity]} Rareté : <b>${SM.RARITIES[a.rarity].label}</b> (note ${a.ovr})`, `🔤 Initiales : <b>${U.initials(a.name)}</b>`];
    const reward = Math.max(40, 140 - (quiz.clues - 1) * 30) + quiz.streak * 10;
    return `${back()}<h2>🕵️ Qui suis-je ?</h2>
      <div class="quiz-card tilt-zone">${SM.cardHTML(a, { locked: !quiz.done, hideName: !quiz.done })}</div>
      <div class="clues">${clues.map((c, i) => `<div class="clue ${i < quiz.clues ? 'on' : ''}">${i < quiz.clues ? c : `Indice ${i + 1} verrouillé`}</div>`).join('')}</div>
      <div class="row"><span class="muted">🔥 Série ${quiz.streak} • Gain ${reward} 🪙</span>${quiz.clues < 4 && !quiz.done ? '<button class="btn ghost sm" id="clue">+ Indice (−30)</button>' : ''}</div>
      <div class="opts">${quiz.opts.map((o) => `<button class="opt" data-ans="${o.id}" ${quiz.done ? 'disabled' : ''}>${U.esc(o.name)}</button>`).join('')}</div>
      <div class="match-log" id="quizLog"></div>`;
  }
  function quizBind() {
    const main = U.$('#main');
    const c = U.$('#clue', main); if (c) c.onclick = () => { quiz.clues++; ui.render(); };
    U.$$('[data-ans]', main).forEach((b) => b.onclick = () => {
      if (quiz.done) return; quiz.done = true; const ok = b.dataset.ans === quiz.ans.id;
      const reward = Math.max(40, 140 - (quiz.clues - 1) * 30) + quiz.streak * 10;
      let msg;
      if (ok) { const g = miniEarn(reward); quiz.streak++; SM.addXP(12); SM.track('quiz', 1); if (quiz.streak > SM.save.stats.quizBest) SM.save.stats.quizBest = quiz.streak; SM.sfx.good(); msg = `✅ Bravo ! +${g} 🪙`; }
      else { quiz.streak = 0; SM.sfx.bad(); msg = `❌ C'était ${quiz.ans.name}`; }
      SM.persist(); ui.render(); U.$('#quizLog').textContent = msg;
      U.$$('.opt').forEach((x) => { if (x.dataset.ans === quiz.ans.id) x.classList.add('good'); else if (x.dataset.ans === b.dataset.ans) x.classList.add('bad'); });
      setTimeout(() => { const s = quiz.streak; quiz = quizNew(); quiz.streak = s; if (ui.sub.play === 'quiz' && ui.current() === 'play') ui.render(); }, 1700);
    });
  }

  /* ---------- Roue du jour ---------- */
  const SLICES = [
    { label: '200 🪙', w: 22, c: '#0284c7', r: { coins: 200 } }, { label: '60 💎', w: 18, c: '#7c3aed', r: { shards: 60 } },
    { label: 'Classique', w: 14, c: '#2563eb', r: { packs: { classic: 1 } } }, { label: '500 🪙', w: 14, c: '#059669', r: { coins: 500 } },
    { label: '150 💎', w: 10, c: '#4f46e5', r: { shards: 150 } }, { label: 'Premium', w: 9, c: '#9333ea', r: { packs: { premium: 1 } } },
    { label: '1 000 🪙', w: 9, c: '#db2777', r: { coins: 1000 } }, { label: 'Légendes', w: 4, c: '#d97706', r: { packs: { legendes: 1 } } }
  ];
  let wheelAngle = 0, spinning = false;
  function wheelView() {
    const free = SM.save.wheel.date !== U.today();
    return `${back()}<h2 class="center">🎡 Roue du jour</h2><p class="muted center">${free ? '1 tour gratuit par jour !' : 'Tours bonus : 200 🪙 (3 max par jour)'}</p>
      <div class="wheel-wrap"><div class="wheel-pointer"></div><canvas id="wheel" width="560" height="560"></canvas></div>
      <button class="btn gold wide" id="spin">${free ? 'Tourner gratuitement' : `Tourner (200 🪙) • ${Math.max(0, 3 - (SM.save.wheel.paidDate === U.today() ? SM.save.wheel.paid || 0 : 0))} restant(s)`}</button>`;
  }
  function drawWheel(rot) {
    const cv = U.$('#wheel'); if (!cv) return; const c = cv.getContext('2d'); const cx = 280, cy = 280, R = 268; const arc = Math.PI * 2 / SLICES.length;
    c.clearRect(0, 0, 560, 560); c.save(); c.translate(cx, cy); c.rotate(rot);
    SLICES.forEach((s, i) => {
      const g = c.createRadialGradient(0, 0, 40, 0, 0, R); g.addColorStop(0, s.c); g.addColorStop(1, '#0b1020');
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, i * arc, (i + 1) * arc); c.closePath(); c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(253,230,138,.6)'; c.lineWidth = 3; c.stroke();
      c.save(); c.rotate(i * arc + arc / 2); c.fillStyle = '#fff'; c.font = '800 26px Inter, system-ui, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 6; c.fillText(s.label, R - 22, 0); c.restore();
    });
    c.restore();
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; c.beginPath(); c.arc(cx + Math.cos(a) * (R + 2), cy + Math.sin(a) * (R + 2), 5, 0, Math.PI * 2); c.fillStyle = i % 2 ? '#fde68a' : '#fff'; c.fill(); }
    c.beginPath(); c.arc(cx, cy, 46, 0, Math.PI * 2); c.fillStyle = '#0b1020'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#fbbf24'; c.stroke();
    c.fillStyle = '#fbbf24'; c.font = '900 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SM', cx, cy + 2);
  }
  function wheelBind() {
    drawWheel(wheelAngle);
    U.$('#spin').onclick = () => {
      if (spinning) return; const w = SM.save.wheel; const free = w.date !== U.today();
      if (!free) { if (w.paidDate !== U.today()) { w.paidDate = U.today(); w.paid = 0; } if ((w.paid || 0) >= 3) { ui.toast('Reviens demain pour de nouveaux tours !'); return; } if (SM.save.coins < 200) { SM.sfx.bad(); ui.toast('Il te faut 200 🪙'); return; } SM.save.coins -= 200; w.paid = (w.paid || 0) + 1; }
      else w.date = U.today();
      SM.persist(); ui.refreshHUD(); spinning = true; SM.track('wheel', 1);
      const tot = SLICES.reduce((a, s) => a + s.w, 0); let t = Math.random() * tot, idx = 0; for (let i = 0; i < SLICES.length; i++) { t -= SLICES[i].w; if (t <= 0) { idx = i; break; } }
      const arc = Math.PI * 2 / SLICES.length; const target = -Math.PI / 2 - (idx * arc + arc / 2) + (Math.random() - 0.5) * arc * 0.6;
      const start = wheelAngle; const base = start - (start % (Math.PI * 2)); const end = base + Math.PI * 2 * 6 + ((target % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const t0 = performance.now(), dur = 4200; let lastTick = 0;
      const anim = (now) => {
        const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4); wheelAngle = start + (end - start) * e; drawWheel(wheelAngle);
        const tick = Math.floor(wheelAngle / arc); if (tick !== lastTick) { lastTick = tick; SM.sfx.tone(1200, 0.02, 'square', 0.03); }
        if (p < 1) requestAnimationFrame(anim);
        else { spinning = false; const s = SLICES[idx]; SM.grant(s.r); SM.addXP(15); SM.persist(); SM.sfx.fanfare(); SM.fx.confetti([s.c, '#fde68a', '#fff']); ui.toast(`🎡 Gagné : ${SM.rewardText(s.r)} !`, 'gold'); setTimeout(() => { if (ui.sub.play === 'wheel') ui.render(); }, 900); }
      };
      requestAnimationFrame(anim);
    };
  }

  /* ======================= FORGE & MARCHÉ ======================= */
  M.renderForge = () => {
    const sub = ui.sub.forge || { rar: 'COMMUNE' };
    const nextOf = (r) => SM.RAR_ORDER[SM.RARITIES[r].rank + 1];
    const dupsOf = (r) => SM.byRarity[r].reduce((a, c) => { const o = SM.owned(c.id); return a + (o ? o.n - 1 : 0); }, 0);
    const fusable = SM.RAR_ORDER.filter((r) => SM.RARITIES[r].rank <= 5);
    const avail = dupsOf(sub.rar);
    ensureMarket();
    const mk = SM.save.market;
    return `<h2 class="sec-title">🔥 Forge <small>fusionne tes doublons</small></h2>
      <div class="forge">
        <p class="muted">Sacrifie 5 doublons d'une même rareté pour obtenir 1 carte de la rareté supérieure (avec 60 % de chances que ce soit une carte qui te manque).</p>
        <div class="fuse-rars">${fusable.map((r) => `<button class="fr ${sub.rar === r ? 'on' : ''}" data-fr="${r}" style="--rc:${SM.RARITIES[r].color}"><b>${SM.RAR_ICON[r]} ${SM.RARITIES[r].label}</b><small>${dupsOf(r)} doublon(s)</small></button>`).join('')}</div>
        <div class="fuse-line"><div class="fuse-slots">${[0, 1, 2, 3, 4].map((i) => `<span class="fs ${i < avail ? 'ok' : ''}" style="--rc:${SM.RARITIES[sub.rar].color}">${SM.RAR_ICON[sub.rar]}</span>`).join('')}</div><span class="fuse-arrow">➜</span><span class="fs big" style="--rc:${SM.RARITIES[nextOf(sub.rar)].color}">${SM.RAR_ICON[nextOf(sub.rar)]}</span></div>
        <button class="btn purple wide" id="fuse" ${avail >= 5 ? '' : 'disabled'}>Fusionner 5 ${SM.RARITIES[sub.rar].label} → 1 ${SM.RARITIES[nextOf(sub.rar)].label}</button>
      </div>
      <h2 class="sec-title">⚡ Marché flash <small id="mkTimer">nouvelles offres dans ${U.timeLeft(mk.next - Date.now())}</small></h2>
      <div class="market tilt-zone">${mk.items.map((it, i) => { const c = SM.cardById[it.id]; if (!c) return ''; return `<div class="mk-item ${it.bought ? 'sold' : ''}">${SM.cardHTML(c, { fin: it.fin })}<button class="btn ${it.cur === 'shards' ? 'purple' : 'gold'} sm" data-buy="${i}" ${it.bought ? 'disabled' : ''}>${it.bought ? 'Acheté' : `${U.fmt(it.price)} ${it.cur === 'shards' ? '💎' : '🪙'}`}</button></div>`; }).join('')}</div>
      <button class="btn ghost wide" id="mkRefresh">🔄 Renouveler les offres (150 🪙)</button>`;
  };
  function ensureMarket(force) {
    const mk = SM.save.market; if (!force && mk.next > Date.now() && mk.items.length) return;
    const items = []; const rars = ['RARE', 'RARE', 'EPIQUE', 'EPIQUE', 'LEGENDAIRE', 'MYTHIQUE'];
    rars.forEach((r, i) => {
      const c = SM.pickCard(Math.random() < 0.05 && i === 5 ? 'MOMENT' : r, SM.CARDS); const fin = SM.rollFinish(4);
      const cur = i % 3 === 1 ? 'shards' : 'coins';
      const base = SM.RARITIES[c.rarity].craft * SM.FINISHES[fin].mult;
      items.push({ id: c.id, fin, cur, price: Math.round(cur === 'shards' ? base * 0.8 : base * 1.6 / 10) * 10, bought: false });
    });
    const H = 4 * 3600000; mk.items = items; mk.next = Math.ceil(Date.now() / H) * H; SM.persist();
  }
  M.ensureMarket = ensureMarket;
  ui.afterRender.forge = () => {
    const main = U.$('#main'); const sub = ui.sub.forge || (ui.sub.forge = { rar: 'COMMUNE' });
    U.$$('[data-fr]', main).forEach((b) => b.onclick = () => { sub.rar = b.dataset.fr; ui.render(); });
    U.$('#fuse', main).onclick = () => {
      const r = sub.rar; const next = SM.RAR_ORDER[SM.RARITIES[r].rank + 1];
      const dupCards = SM.byRarity[r].filter((c) => { const o = SM.owned(c.id); return o && o.n > 1; });
      let need = 5; for (const c of dupCards) { while (need > 0 && SM.owned(c.id).n > 1) { SM.removeCopy(c.id); need--; } if (!need) break; }
      if (need > 0) return;
      let pool = SM.byRarity[next]; const miss = pool.filter((c) => !SM.owned(c.id)); const card = miss.length && Math.random() < 0.6 ? U.pick(miss) : U.pick(pool);
      const fin = SM.rollFinish(2); SM.addCard(card, fin); SM.track('fusion', 1); SM.addXP(25); SM.persist();
      SM.walkout({ card, fin }).then(() => ui.render());
    };
    U.$$('[data-buy]', main).forEach((b) => b.onclick = () => {
      const it = SM.save.market.items[+b.dataset.buy]; if (!it || it.bought) return;
      const bal = it.cur === 'shards' ? 'shards' : 'coins';
      if (SM.save[bal] < it.price) { SM.sfx.bad(); ui.toast('Pas assez de ' + (bal === 'shards' ? '💎' : '🪙')); return; }
      SM.save[bal] -= it.price; it.bought = true; const isNew = SM.addCard(SM.cardById[it.id], it.fin); if (isNew) SM.track('new', 1); SM.addXP(15); SM.persist(); SM.sfx.coin();
      ui.toast(`🛒 ${U.esc(SM.cardById[it.id].name)} rejoint ta collection !`, 'gold'); ui.render();
    });
    U.$('#mkRefresh', main).onclick = () => { if (SM.save.coins < 150) { SM.sfx.bad(); ui.toast('Il te faut 150 🪙'); return; } SM.save.coins -= 150; ensureMarket(true); ui.render(); };
  };

  /* ======================= RÉGLAGES & MODE TEST ======================= */
  M.settings = () => {
    const s = SM.save.settings;
    const tog = (k, l, d) => `<label class="toggle"><span><b>${l}</b><small>${d}</small></span><input type="checkbox" data-set="${k}" ${s[k] ? 'checked' : ''}/><i></i></label>`;
    const sheet = ui.modal(`<h2>⚙️ Réglages</h2>
      ${tog('sound', 'Son', 'Effets sonores synthétisés')}
      ${tog('vibrate', 'Vibrations', 'Retour haptique sur mobile')}
      ${tog('reduceFx', 'Effets réduits', 'Moins de particules (appareils modestes)')}
      ${tog('photos', 'Photos des athlètes', 'Charge automatiquement les photos Wikipédia / Commons des athlètes et des moments. Nécessite internet.')}
      <div class="set-block row"><button class="btn gold" id="atelier">🖼️ Atelier photos des Moments</button><button class="btn ghost" id="clrPh">🔄 Recharger les photos</button></div>
      <div class="set-block row"><button class="btn ghost" id="autoFr">🙂 Recadrage auto sur le visage : ${SM.save.settings.autoFrame === false ? 'non' : 'oui'}</button></div>
      <div class="set-block">${SM.pwa.canInstall() ? '<button class="btn blue wide" id="install">📲 Installer l\'appli</button>' : `<p class="muted">📲 Pour installer l'appli : sur iPhone, bouton Partager puis « Sur l'écran d'accueil » ; sur Android ou ordinateur, menu du navigateur puis « Installer l'application ».</p>`}</div>
      <div class="set-block row"><button class="btn ghost" id="exp">💾 Exporter</button><button class="btn ghost" id="imp">📂 Importer</button></div>
      <div class="set-block row"><button class="btn ghost" id="test">🛠️ Mode test</button><button class="btn red" id="reset">🗑️ Réinitialiser</button></div>
      <p class="muted small">SportsMasters v7 • ${SM.CARDS.length} cartes • ${SM.SPORTS.length} sports. Noms d'athlètes réels, photos issues de Wikipédia / Wikimedia Commons, aucun logo officiel.</p>`);
    U.$$('[data-set]', sheet).forEach((i) => i.onchange = () => { s[i.dataset.set] = i.checked; SM.persist(); if (i.dataset.set === 'photos') ui.render(); });
    U.$('#atelier', sheet).onclick = () => M.atelier(0);
    const af = U.$('#autoFr', sheet); if (af) af.onclick = () => { SM.save.settings.autoFrame = SM.save.settings.autoFrame === false; SM.persist(); af.textContent = `🙂 Recadrage auto sur le visage : ${SM.save.settings.autoFrame ? 'oui' : 'non'}`; U.$$('img.c-photo[data-pk]').forEach((im) => SM.reframe(im.dataset.pk)); };
    U.$('#clrPh', sheet).onclick = () => { SM.clearPhotoCache(); SM.clearFaceCache && SM.clearFaceCache(); ui.toast('🔄 Photos rechargées'); ui.closeModal(); ui.render(); };
    const ins = U.$('#install', sheet); if (ins) ins.onclick = () => SM.pwa.install();
    U.$('#exp', sheet).onclick = () => { const txt = btoa(unescape(encodeURIComponent(JSON.stringify(SM.save)))); ioModal('Exporter ma sauvegarde', 'Copie ce texte et garde-le précieusement :', txt, false); };
    U.$('#imp', sheet).onclick = () => ioModal('Importer une sauvegarde', 'Colle ici le texte exporté :', '', true);
    U.$('#reset', sheet).onclick = () => { const sh = ui.modal(`<h2>Tout effacer ?</h2><p class="muted">Ta collection, tes boosters et ta progression seront supprimés définitivement.</p><div class="row"><button class="btn ghost" id="no">Annuler</button><button class="btn red" id="yes">Oui, effacer</button></div>`); U.$('#no', sh).onclick = ui.closeModal; U.$('#yes', sh).onclick = SM.resetSave; };
    U.$('#test', sheet).onclick = testModal;
  };
  /* ======================= ATELIER PHOTOS ======================= */
  const PICK_KEY = 'sm7_moment_picks';
  const getPicks = () => { try { return JSON.parse(localStorage.getItem(PICK_KEY) || '{}'); } catch (e) { return {}; } };
  M.atelier = async (i, extra) => {
    const moms = SM.CARDS.filter((c) => c.type === 'moment');
    i = (i + moms.length) % moms.length; const c = moms[i]; const picks = getPicks(); const done = moms.filter((m) => picks[m.title]).length;
    const sh = ui.modal(`<div id="atelier">
      <div class="at-head"><h2>🖼️ Atelier photos</h2><span class="muted">${done} / ${moms.length} validés</span></div>
      <div class="at-moment"><b>${U.esc(c.title)}</b><span>${U.esc(c.name)} • ${U.esc(c.place)}</span><small class="muted">« ${U.esc(c.text || '')} »</small></div>
      <p class="muted small">Touche la photo qui montre vraiment ce moment. Si aucune ne va, tape une recherche (en anglais, ça marche mieux) : « Messi trophy 2022 », « Zidane header 1998 »…</p>
      <form class="at-search row" id="atF"><input id="atQ" placeholder="Autre recherche…" value="${U.esc(extra || '')}"/><button class="btn blue">🔎</button></form>
      <div class="at-grid" id="atG"><p class="muted">Recherche des photos…</p></div>
      <div class="row at-nav"><button class="btn ghost" id="atP">← Précédent</button><button class="btn ghost" id="atS">Passer →</button></div>
      <div class="row"><select id="atJ">${moms.map((m, k) => `<option value="${k}" ${k === i ? 'selected' : ''}>${picks[m.title] ? '✅' : '⬜'} ${U.esc(m.title)}</option>`).join('')}</select><button class="btn green" id="atE">📤 Exporter mes choix</button></div>
    </div>`, { cls: 'atelier-sheet', sticky: true });
    U.$('#atP', sh).onclick = () => M.atelier(i - 1);
    U.$('#atS', sh).onclick = () => M.atelier(i + 1);
    U.$('#atJ', sh).onchange = (e) => M.atelier(+e.target.value);
    U.$('#atF', sh).onsubmit = (e) => { e.preventDefault(); M.atelier(i, U.$('#atQ', sh).value.trim()); };
    U.$('#atE', sh).onclick = () => {
      const p = getPicks(); const lines = Object.keys(p).map((t) => `${t}|${p[t].file}`).join('\n');
      ioModal('Exporter mes choix', `${Object.keys(p).length} moment(s) validé(s). Copie ce texte et envoie-le dans la conversation : il sera intégré au jeu pour tout le monde.`, U.esc(lines), false);
    };
    const list = await SM.photoWorkshop(c, extra);
    const grid = U.$('#atG', sh); if (!grid) return;
    if (!list.length) { grid.innerHTML = `<p class="muted">${SM.photosBlocked ? 'Les photos ne peuvent pas se charger ici. Ouvre la version téléchargée.' : 'Aucune photo trouvée. Essaie une autre recherche.'}</p>`; return; }
    const cur = picks[c.title] && picks[c.title].url;
    grid.innerHTML = list.map((it, k) => `<button class="at-pp ${it.url === cur ? 'on' : ''}" data-k="${k}"><img src="${U.esc(it.url)}" loading="lazy" alt=""/><span>${U.esc(it.title.replace(/^File:/, '').replace(/\.[a-z]+$/i, ''))}</span></button>`).join('');
    U.$$('.at-pp', grid).forEach((b) => b.onclick = () => {
      const it = list[+b.dataset.k]; const p = getPicks(); p[c.title] = { file: it.title.replace(/^File:/, ''), url: it.url };
      try { localStorage.setItem(PICK_KEY, JSON.stringify(p)); } catch (e) {}
      SM.setCustomPhoto(c, it.url); SM.sfx.coin(); ui.toast('✅ Photo validée'); setTimeout(() => M.atelier(i + 1), 350);
    });
  };
  function ioModal(title, sub, val, isImport) {
    const sh = ui.modal(`<h2>${title}</h2><p class="muted">${sub}</p><textarea id="io" rows="6">${val}</textarea><div class="row"><button class="btn ghost" id="ioC">Fermer</button><button class="btn blue" id="ioA">${isImport ? 'Importer' : 'Copier'}</button></div>`);
    U.$('#ioC', sh).onclick = ui.closeModal;
    U.$('#ioA', sh).onclick = () => {
      const ta = U.$('#io', sh);
      if (!isImport) { ta.select(); try { navigator.clipboard.writeText(ta.value); } catch (e) { document.execCommand('copy'); } ui.toast('Copié !'); return; }
      try { const d = JSON.parse(decodeURIComponent(escape(atob(ta.value.trim())))); if (!d.coll) throw 0; localStorage.setItem(SM.SAVE_KEY, JSON.stringify(d)); location.reload(); } catch (e) { ui.toast('Texte invalide'); }
    };
  }
  function testModal() {
    const sh = ui.modal(`<h2>🛠️ Mode test</h2><p class="muted">Pour tester l'équilibrage et les animations.</p>
      <div class="grid2"><button class="btn gold" data-t="coins">+10 000 🪙</button><button class="btn purple" data-t="shards">+5 000 💎</button>
      <button class="btn blue" data-t="packs">+5 boosters de chaque</button><button class="btn green" data-t="timers">Recharger gratuits & roue</button>
      <button class="btn ghost" data-t="xp">+1 000 XP</button><button class="btn ghost" data-t="cards">+50 cartes au hasard</button></div>
      <h3>Forcer la dernière carte du prochain booster</h3>
      <div class="grid2">${['LEGENDAIRE', 'MYTHIQUE', 'PEPITE', 'MOMENT', 'RIVALITE', 'ICONE'].map((r) => `<button class="btn ghost" data-f="${r}">${SM.RAR_ICON[r]} ${SM.RARITIES[r].label}</button>`).join('')}<button class="btn red" data-f="GOD" style="grid-column:1/-1">🔥 GOD PACK</button></div>
      <h3>Forcer la finition</h3>
      <div class="grid2">${SM.FIN_ORDER.filter((f) => f !== 'STANDARD').map((f) => `<button class="btn ghost" data-ff="${f}">${SM.FINISHES[f].label}</button>`).join('')}</div>
      <p class="muted">Actuellement : ${SM.getForced() || 'taux normaux'} ${SM.getForcedFin() ? '• ' + SM.getForcedFin() : ''}</p>`);
    U.$$('[data-ff]', sh).forEach((b) => b.onclick = () => { SM.setForcedFin(b.dataset.ff); ui.toast(`🛠️ Finition forcée : ${SM.FINISHES[b.dataset.ff].label}`); ui.closeModal(); });
    U.$$('[data-t]', sh).forEach((b) => b.onclick = () => {
      const t = b.dataset.t; const s = SM.save;
      if (t === 'coins') s.coins += 10000; if (t === 'shards') s.shards += 5000; if (t === 'xp') SM.addXP(1000);
      if (t === 'packs') Object.keys(SM.PACKS).filter((k) => k !== 'free').forEach((k) => s.packs[k] = (s.packs[k] || 0) + 5);
      if (t === 'timers') { s.freeCharges = SM.FREE_MAX; s.wheel.date = ''; s.wheel.paid = 0; s.daily.last = ''; s.mini.earned = 0; }
      if (t === 'cards') for (let i = 0; i < 50; i++) SM.addCard(U.pick(SM.CARDS), SM.rollFinish(3));
      SM.persist(); ui.refreshHUD(); ui.toast('🛠️ Fait !'); SM.sfx.coin();
    });
    U.$$('[data-f]', sh).forEach((b) => b.onclick = () => { SM.setForced(b.dataset.f); ui.toast(`🛠️ Prochain booster : ${b.dataset.f}`); ui.closeModal(); });
  }

  /* ======================= ACCUEIL (premier lancement) ======================= */
  M.onboarding = () => {
    const sh = ui.modal(`<div class="onb">
      <div class="onb-logo">SPORTS<span>MASTERS</span></div>
      <p>Collectionne <b>${U.fmt(SM.CARDS.length)} cartes</b> d'athlètes de <b>${SM.SPORTS.length} sports</b> : football, basket, tennis, F1, rugby, judo, esport, pétanque…</p>
      <div class="onb-rars">${SM.RAR_ORDER.map((r) => `<span style="color:${SM.RARITIES[r].color}">${SM.RAR_ICON[r]} ${SM.RARITIES[r].label}</span>`).join('')}</div>
      <p class="muted">+ des finitions Holo, Chrome, Or, Prisme et la mythique Matière noire.</p>
      <div class="onb-gift"><div class="tilt-zone">${SM.packHTML('premium')}</div><div><b>Cadeau de bienvenue</b><br>2 boosters Classique, 1 Premium, 600 🪙 et 100 💎</div></div>
      <button class="btn gold wide" id="go">C'est parti !</button></div>`, { sticky: true, cls: 'onb-sheet' });
    U.$('#go', sh).onclick = () => { SM.save.onboarded = true; SM.persist(); ui.closeModal(); SM.sfx.fanfare(); setTimeout(() => SM.buyOrOpen('premium', 'inventory'), 350); };
  };
})();
