// 結算頁：輸了也有獎勵。第一局結束後引導去修煉。
import { h, mount } from './dom.js?v=c60eae1c';
import { SCROLL, STAR } from '../data/progression.js?v=c60eae1c';
import { ELEMENTS, EL_NAME } from '../data/spells.js?v=c60eae1c';
import { GEAR, gearName } from '../data/gear.js?v=c60eae1c';
import { CFG } from '../core/config.js?v=c60eae1c';
import { stageInfo } from '../data/stages.js?v=c60eae1c';
import { HARD } from '../core/boss.js?v=c60eae1c';
import { PATH_BY_ID } from '../data/paths.js?v=c60eae1c';
import { STYLE_BY_ID } from '../core/styles.js?v=c60eae1c';
import { markOn, markDone, marksOf, STYLE_AT, markCount } from '../core/marks.js?v=c60eae1c';
import { CHARMS } from '../core/charms.js?v=c60eae1c';
import { topicName } from '../data/topics.js?v=c60eae1c';
import { lossTip } from '../core/field.js?v=c60eae1c';
import { shareResult } from './share.js?v=c60eae1c';
import { baseOf, SRC_INFO } from '../data/arts.js?v=c60eae1c';
import { hasArt, artUrl } from '../data/icons.js?v=c60eae1c';
import { ART_BY_ID, artName, artIcon } from '../data/arts.js?v=c60eae1c';

// 結算演出：金幣數字從 0 滾到實際數字；過關撒一把彩紙（純 CSS，1.8 秒後移除）。畫面被換掉就停
function countUp(el, to, ms = 900) {
  if (!el) return;
  const t0 = performance.now();
  const f = (now) => {
    if (!el.isConnected) return;
    const k = Math.min(1, (now - t0) / ms);
    el.textContent = String(Math.round(to * (1 - (1 - k) * (1 - k))));
    if (k < 1) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}
function confetti(root) {
  const box = h('div', { class: 'confetti' }, Array.from({ length: 28 }, (_, i) => h('i', { style: `left:${(i * 37) % 100}%;background:${['#ffd23f', '#e0483a', '#4aa8ff', '#6fcf4a', '#d16bff'][i % 5]};animation-delay:${(i % 7) * 0.08}s;animation-duration:${1.2 + (i % 5) * 0.14}s` })));
  root.appendChild(box);
  setTimeout(() => box.remove(), 1900);
}

// 各來源傷害：橫條長度＝占總傷害的比例，右邊是總傷害與每秒傷害
function statRows(stats, secs) {
  const rows = Object.entries(stats).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((a, [, v]) => a + v, 0) || 1;
  const fmt = (n) => (n >= 10000 ? (n / 10000).toFixed(1) + '萬' : String(Math.round(n)));
  return rows.map(([k, v]) => {
    const [name, color] = SRC_INFO[k] || [k, '#999'];
    return h('div', { class: 'statline' },
      h('span', { class: 'sname' }, name),
      h('span', { class: 'sbar' }, h('i', { style: `width:${Math.max(3, (v / total) * 100)}%;background:${color}` })),
      h('span', { class: 'snum' }, `${fmt(v)}　${Math.round(v / Math.max(1, secs))}/秒`));
  });
}

// 這局錯最多的題型（錯兩題以上才講）
function weak(g) {
  const w = Object.entries(g.learnLog.t).filter(([, [, n]]) => n >= 2).sort((a, b) => b[1][1] - a[1][1])[0];
  return w ? `。「${topicName(w[0])}」可以多練` : '';
}
// 這局答對的東西一張張列出來，看得到自己會了什麼
const gotText = (q) => ({ count: () => `${[...q.pic][0]}×${q.right}`, big: () => `${q.right} 最大`, zyhear: () => q.right, zyread: () => `${q.pic} ${q.right}`, opp: () => `${q.pic}↔${q.right}`, meas: () => `${q.pic} ${q.t.replace('（　）', q.right)}` }[q.topic] || (() => (q.pic ? `${q.pic} ${q.right}` : q.stem.replace(/[?？]/, q.right))))();
export function gotCards(g) {
  const list = g.cfg.STUDY ? [...new Set(g.quiz.got.map(gotText))] : [];
  return list.length ? h('div', { class: 'gotbox' }, h('b', {}, `答對 ${g.quiz.correct} 題！這些你都會了`), h('div', { class: 'gotrow' }, list.slice(0, 15).map((t, i) => h('span', { style: `animation-delay:${0.5 + i * 0.09}s` }, t))),
    g.quiz.bursts ? h('div', { class: 'small' }, `放了 ${g.quiz.bursts} 次答題大招`) : null) : null;
}
// 這局的學習成果（娛樂模式沒有答題，不顯示）
function studyLine(g, st) {
  if (!g.cfg.STUDY || !st) return null;
  const n = st.right + st.wrong;
  if (!n) return null;
  return h('div', { class: 'small study' }, `這局答了 ${n} 題，答對 ${st.right} 題（${Math.round(100 * st.right / n)}%）${st.wrong ? `，答錯 ${st.wrong} 題${g.quiz.redone ? `，其中 ${Math.min(st.wrong, g.quiz.redone)} 題後來答對了` : '，下次會再考'}` : ''}${weak(g)}`);
}

// 跟同一關、同一位主角的上一局比（只記在這次開著的網頁裡，不進存檔）：讓「再一次」有目標
const last = new Map();
function versus(g) {
  if (!g.f || g.cfg.TOWER || g.cfg.DAILY) return null;
  const k = `${g.stage}|${g.who}|${g.cfg.HARD | 0}`, a = last.get(k), low = Math.round(100 * (g.f.low ?? 1)), b = { won: g.won, wave: g.wave, low, secs: Math.round(g.t) };
  last.set(k, b);
  if (!a) return null;
  const t = b.won && !a.won ? '上一局沒過，這局守住了！' : b.won ? (b.low > a.low ? `比上一局多守住 ${b.low - a.low}% 的血` : b.secs < a.secs ? `比上一局快 ${a.secs - b.secs} 秒` : '')
    : a.won ? '' : b.wave > a.wave ? `比上一局多撐 ${b.wave - a.wave} 波` : '';
  return t ? h('div', { class: 'gearget' }, t) : null;
}
// 計時：過關的話跟自己以前最快的那次比（每關、每種模式各記一個，只存在這台的瀏覽器）
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function timeLine(g) {
  const now = h('span', {}, `⏱ 用時 ${mmss(g.t)}`); let note = '';
  if (g.won && !g.cfg.DAILY && !g.cfg.TOWER && (g.speed || 1) <= 1) {
    try {
      const all = JSON.parse(localStorage.getItem('shadow-td-best') || '{}'), k = `${g.cfg.STUDY ? 'q' : 'f'}${g.stage}`, old = all[k], t = Math.floor(g.t);
      if (!old || t < old) { all[k] = t; localStorage.setItem('shadow-td-best', JSON.stringify(all)); }
      note = !old ? '' : t < old ? `最快紀錄！快了 ${old - t} 秒` : `最快 ${mmss(old)}`;
    } catch (e) { /* 存不了就不比 */ }
  }
  return h('div', { class: 'overtime' }, now, note ? h('b', {}, `　${note}`) : null);
}
// 挑戰印記：這關三個各做到哪，拿到的打亮
function markRows(g, sum, profile) {
  if (!markOn(g)) return null;
  const had = (profile.marks || {})[g.stage] | 0, r = sum.marks, n = markCount(profile), add = r ? (r.fresh & 1) + (r.fresh >> 1 & 1) + (r.fresh >> 2 & 1) : 0;
  return h('div', { class: 'markbox' }, h('b', {}, r && r.gold ? `拿到印記！金幣 +${r.gold}` : g.won ? '這關的印記' : '這關的印記（過關才算）'),
    marksOf(g.stage).map((m, i) => h('span', { class: had >> i & 1 ? 'on' : '' }, h('i', {}, had >> i & 1 ? '◆' : '◇'), h('em', {}, m.name),
      had >> i & 1 ? null : h('small', {}, m.n ? `這局 ${m.v(g)}/${m.n}` : markDone(g, m) ? '這局有守住' : '這局失手了'))),
    n >= STYLE_AT && n - add < STYLE_AT ? h('small', {}, '集滿了！以後選打法可以換一批') : null);
}
// 贏了：預告下一關
function ahead(g) {
  if (!g.won || g.cfg.DAILY || g.cfg.TOWER || g.stage >= CFG.MAX_STAGE) return null;
  const n = stageInfo(g.stage + 1);
  return h('div', { class: 'small' }, `下一關：${n.region}，Boss 是${n.boss}`);
}

// 簡單模式輸了：講一件下次做得到的事
function charmTip(g) {
  if (g.won) return null;
  const u = g.charms.used, all = CHARMS.reduce((a, c) => a + u[c.id], 0), few = [...CHARMS].sort((a, b) => u[a.id] - u[b.id])[0];
  if ((g.hits | 0) > (g.breaks | 0)) return g.stage > 2 ? 'Boss 快來了就把冰符留著，牠蓄力時點下去，大招就放不出來' : 'Boss 蓄力時點冰符，就能打斷牠的大招';
  if (all < g.t / 9) return `這局放了 ${all} 次符咒。亮起來就點，可以放更多次`;
  if (u[few.id] < all * 0.2) return `${few.name}只用了 ${u[few.id]} 次，${{ fire: '怪擠在一起時點它', ice: '怪靠到牆邊時點它', bolt: '大隻的怪來時點它' }[few.id]}`;
  return `「${baseOf(g.who).map((a) => a.name).join('」「')}」也要選，光靠神通打不動後面的怪`;
}
// 輸了：Boss 還剩多少血、這局為什麼輸（親手守牆才有）
function loss(g) {
  const tip = g.charms ? charmTip(g) : lossTip(g); if (!tip) return null;
  const b = g.enemies.filter((e) => e.def.boss && !e.dead), left = b.length ? Math.max(1, Math.round(100 * b.reduce((a, e) => a + e.hp, 0) / b.reduce((a, e) => a + e.maxHp, 0))) : 0;
  const last = g.cfg.STAGE_WAVES - g.wave;
  return h('div', { class: 'losstip' }, !left && !g.cfg.TOWER && !g.cfg.DAILY && g.wave >= 3 && last > 0 ? h('b', {}, `再撐 ${last} 波就是最後一波！`) : null, left ? h('b', {}, `Boss 只剩 ${left}% 的血！`) : null, h('span', {}, tip), g.cfg.STUDY && !g.cfg.DAILY && !g.cfg.TOWER && g.cfg.EASE < 3 ? h('div', { class: 'small' }, '下一次怪會輕一點打，再試試看！') : null);
}

export function renderOver(root, ctx) {
  root.classList.add('settle'); setTimeout(() => root.classList.remove('settle'), 900);      // 打到最後一刻還在點符咒：剛跳出來的 0.9 秒點了不算，不然會直接跳到下一關，看不到結算（2027-01-02 Muse）
  const { g, sum, profile } = ctx;
  const refund = sum.gear.filter((x) => x.refund), gearRows = sum.gear.filter((x) => !x.refund).map((x) => h('div', { class: 'gearget' },
    `獲得　${GEAR[x.id].name}`, x.isNew ? '　新裝備！' : `　升到 ${gearName(x.lv)}`));
  if (refund.length) gearRows.push(h('div', { class: 'gearget' }, `重複的裝備 ${refund.length} 件換成金幣 +${refund.reduce((s, x) => s + x.refund, 0)}`));
  // 大字＝這局真的多了多少金幣（寶箱、首通獎金、重複裝備、寶袋、每日獎勵都算進去），下面各行是明細，加得起來
  const d = sum.daily, total = sum.ling + (sum.chest | 0) + (sum.hardBonus | 0) + (sum.marks ? sum.marks.gold : 0) + (sum.scrolls | 0) * SCROLL.gold + refund.reduce((a, x) => a + x.refund, 0)
    + (d && d.won && !d.again ? d.ling + d.scrolls * SCROLL.gold : 0) + (d && d.week.bonus ? d.week.bonus.ling : 0);
  const fight = Object.values(sum.parts).reduce((a, n) => a + n, 0), extra = Math.round(sum.ling - fight);      // 難度與裝備的金幣加成
  mount(root, h('div', { class: 'card over' },
    h('h1', {}, g.cfg.TOWER ? `試煉塔：到達第 ${g.wave} 層` : g.cfg.DAILY ? (g.won ? '每日挑戰通關！' : `每日挑戰：撐到第 ${g.wave} 波`) : g.won ? `第 ${g.stage} 關通關！` : `第 ${g.stage} 關：撐到第 ${g.wave} 波`),
    sum.tower ? h('div', { class: 'newbest' }, sum.tower.newBest ? `新紀錄！最高第 ${sum.tower.best} 層` : `最高紀錄第 ${sum.tower.best} 層`)
    : g.won && g.cfg.DAILY ? h('div', { class: 'newbest' }, '今日挑戰完成') : g.won ? h('div', { class: 'newbest' }, g.stage >= CFG.MAX_STAGE ? `${CFG.MAX_STAGE} 關全破！恭喜你` : sum.newStage ? '新關卡解鎖！' : '再次通關') : (sum.newBest ? h('div', { class: 'newbest' }, '新紀錄！') : null),
    g.won && !g.cfg.DAILY ? h('div', { class: 'overstars' }, [1, 2, 3].map((i) => h('span', { class: 'ostar' + (i <= sum.stars ? ' on' : ''), style: `animation-delay:${0.25 + i * 0.28}s` }, i <= sum.stars ? '★' : '☆'))) : null,
    timeLine(g),
    sum.grow && sum.grow.to > sum.grow.from ? h('div', { class: 'growget' }, h('b', {}, '自動變強！'), h('span', {}, `戰力 ${sum.grow.from} → ${sum.grow.to}`)) : null,
    gotCards(g), studyLine(g, sum.study), loss(g), versus(g), markRows(g, sum, profile), ahead(g),
    h('div', { class: 'rewards' },
      sum.hard ? h('div', { class: 'gearget' }, `${HARD[sum.hard].name}難度：金幣 x${HARD[sum.hard].gold}${sum.hardBonus ? `　首次通關獎金 +${sum.hardBonus}` : ''}`) : null,
      sum.chest ? h('div', { class: 'gearget' }, `星級寶箱　金幣 +${sum.chest}`) : null,
      g.won && !g.cfg.DAILY && (sum.stars < 3 || !g.f) ? h('div', { class: 'small' }, g.f ? `這局血量最低掉到 ${Math.round(100 * (g.f.low ?? 1))}%，守在 ${100 * (sum.stars < 2 ? STAR.low[0] : STAR.low[1])}% 以上就有 ${sum.stars + 1} 顆星` : sum.stars > 2 ? `過關時剩 ${Math.round(100 * g.hero.hp / g.hero.max)}% 的血，${100 * STAR.three}% 以上就是 3 顆星` : `過關時剩 ${Math.round(100 * g.hero.hp / g.hero.max)}% 的血，剩 ${100 * (sum.stars < 2 ? STAR.two : STAR.three)}% 以上就有 ${sum.stars + 1} 顆星`) : null,
      h('div', { class: 'big' }, hasArt('ic_coin') ? h('img', { class: 'coinico', src: artUrl('ic_coin'), alt: '' }) : null, '本局金幣 +', h('span', { id: 'goldnum' }, '0')),
      sum.daily ? h('div', { class: 'gearget dailyget' }, sum.daily.again ? '每日挑戰：今天的獎勵已經領過了' : sum.daily.won ? `每日挑戰獎勵　金幣 +${sum.daily.ling + sum.daily.scrolls * SCROLL.gold}（本週 ${sum.daily.week.n}/${sum.daily.week.need} 天）` : '每日挑戰：這次沒通關，再試一次就能領獎勵') : null,
      sum.daily && sum.daily.week.bonus ? h('div', { class: 'gearget dailyget' }, `本週大獎！金幣 +${sum.daily.week.bonus.ling}`) : null,
      sum.scrolls ? h('div', { class: 'gearget' }, `掉到幸運寶袋！金幣 +${sum.scrolls * SCROLL.gold}`) : null,
      sum.tower && sum.tower.floors.length ? h('div', { class: 'gearget' }, `試煉塔里程碑：第一次爬過第 ${sum.tower.floors.join('、')} 層，送裝備 ${sum.tower.floors.length} 件`) : null,
      gearRows.length ? h('div', { class: 'gears' }, gearRows) : null,
      null),
    h('div', { class: 'small', id: 'rankline' }, ''),
    h('details', { class: 'overmore', ontoggle: (e) => { if (e.currentTarget.open) e.currentTarget.scrollIntoView({ block: 'start', behavior: 'smooth' }); } }, h('summary', {}, '看這局的詳細數字'),
      h('div', { class: 'small srcs' }, h('b', {}, '金幣來源'), [sum.parts.waves && `守住 ${g.won ? g.wave : sum.cleared} 波 +${sum.parts.waves}`, sum.parts.boss && `打倒 Boss +${sum.parts.boss}`, sum.parts.quiz && (g.cfg.STUDY ? `答對 ${g.quiz.correct} 題 +${sum.parts.quiz}` : `守城 +${sum.parts.quiz}`), g.won && sum.parts.clear && `通關 +${sum.parts.clear}`, sum.parts.treasure && `寶藏與提早清場 +${sum.parts.treasure}`].filter(Boolean).map((t) => h('span', {}, t))),
      extra > 0 ? h('div', { class: 'small' }, `難度與裝備加成 +${extra}`) : null,
      g.charms && g.runPicks ? h('div', { class: 'small' }, `三選一選了 ${g.runPicks} 次`) : null,
      h('div', { class: 'small' }, `擊敗 ${g.kills} 隻${g.maxStreak >= 5 ? `　最高連殺 ${g.maxStreak}` : ''}`),
      g.charms ? h('div', { class: 'small' }, `火符 ${g.charms.used.fire} 次　冰符 ${g.charms.used.ice} 次　雷符 ${g.charms.used.bolt} 次`) : null,
      g.charms && g.arts ? h('div', { class: 'small' }, baseOf(g.who).filter((a) => g.arts.have[a.id]).map((a) => `${a.name} ${g.arts.have[a.id]} 級`).join('　')) : null,
      g.chain && g.chain.max >= 2 ? h('div', { class: 'small' }, `五行大招 ${g.chain.ults} 次　最高 ${g.chain.max} 連${g.chain.ults ? '' : '（點發亮的牌，接滿 5 張就放大招）'}`) : null,
      (g.breaks | 0) + (g.hits | 0) ? h('div', { class: 'small' }, `打斷 Boss 蓄力 ${g.breaks | 0} 次　被 Boss 大招打中 ${g.hits | 0} 次${g.hits ? '（留著冰符打斷牠）' : ''}`) : null,
      g.f && (g.f.perfect || g.clutch) ? h('div', { class: 'gearget' }, `完美閃開 ${g.f.perfect | 0} 次　壓秒打斷 ${g.clutch | 0} 次`) : null,
      g.f && g.f.bestDodge < 9 ? h('div', { class: 'small' }, `最驚險的一次閃開，落石前 ${g.f.bestDodge.toFixed(2)} 秒`) : null,
      g.bestClutch < 9 ? h('div', { class: 'small' }, `最晚的一次打斷，只剩 ${g.bestClutch.toFixed(1)} 秒`) : null,
      g.f ? h('div', { class: 'small' }, `閃開落石 ${g.f.dodged} 次　被砸中 ${g.f.hit} 次　珠子 ${g.f.got}/${g.f.got + g.f.lost}`) : null,
      g.arts && g.arts.path ? h('div', { class: 'small' }, `這場的定型：${PATH_BY_ID[g.arts.path].name}`) : null,
      g.cracked ? h('div', { class: 'small' }, `用對符咒破殼 ${g.cracked} 隻`) : null,
      g.arts && g.arts.style ? h('div', { class: 'small' }, `這局的打法：${STYLE_BY_ID[g.arts.style].name}`) : null,
      g.arts && g.arts.order.length ? h('div', { class: 'overarts' }, g.arts.order.map((id) => h('figure', {}, h('div', { class: `aown tier${g.arts.have[id]}` }, hasArt(artIcon(ART_BY_ID[id], g.arts.have[id])) ? h('img', { src: artUrl(artIcon(ART_BY_ID[id], g.arts.have[id])), alt: '' }) : null), artName(ART_BY_ID[id], g.arts.have[id])))) : null,
      h('div', { class: 'stats' }, h('div', { class: 'small' }, '各來源傷害'), statRows(g.stats, g.t))),
    profile.manual ? h('p', {}, `現在有金幣 ${profile.ling}，可以去變強`) : null,
    h('div', { class: 'qlinks' }, g.cfg.FUN ? h('button', { class: 'link sharebtn', onclick: async (e) => { const b = e.currentTarget; b.disabled = true; let m = ''; try { m = await shareResult(g, profile.name); } catch (err) { m = '這個瀏覽器存不了圖'; } b.disabled = false; b.textContent = m || '分享戰績'; } }, '分享戰績') : null,
      g.won && !g.cfg.DAILY && !g.cfg.TOWER && g.stage < CFG.MAX_STAGE ? h('button', { class: 'link', onpointerdown: ctx.onAgain }, '再打這一關') : null),
    h('div', { class: 'overbar' },
      h('button', { class: 'go alt homebtn', 'aria-label': '回首頁', onpointerdown: ctx.onHome }, '首頁'),
      g.won && !g.cfg.DAILY && g.stage < CFG.MAX_STAGE ? h('button', { class: 'go', onpointerdown: ctx.onNext }, `挑戰第 ${g.stage + 1} 關`)
        : h('button', { class: 'go', onpointerdown: ctx.onAgain }, g.cfg.TOWER ? '再爬一次試煉塔' : g.cfg.DAILY ? '再玩一次每日挑戰' : '再玩一次'),
      profile.manual ? h('button', { class: 'go alt', onpointerdown: ctx.onUpgrade }, '去變強') : h('button', { class: 'go alt swapbtn', onpointerdown: ctx.onSwap }, '換主角'))));
  countUp(document.getElementById('goldnum'), total);
  if (g.won) confetti(root);
  // 結算跳出來的位置剛好在答題鈕與符咒上面，小朋友還在連點：前 1 秒不算，還在連點就繼續擋（停手半秒才算數，最多 3 秒），不然會直接跳過結算（2027-01-01 Muse 試玩遇到）
  const card = root.firstElementChild, t0 = performance.now(); let busy = t0 + 500, eat = false;
  card.addEventListener('pointerdown', (e) => { const n = performance.now(); eat = n < t0 + 6000 && (n < t0 + 2000 || n < busy + 1400); if (eat) { busy = n; e.stopPropagation(); e.preventDefault(); } }, true);
  card.addEventListener('click', (e) => { if (eat && e.detail) { e.stopPropagation(); e.preventDefault(); } }, true);
  card.classList.add('wait'); setTimeout(() => card.classList.remove('wait'), 2000);
}
