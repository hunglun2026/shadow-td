// 神通三選一：三張直立大卡，圖大、只有一句話，三秒內看得懂。局內唯一的選擇（2026-12-31 起沒有永久強化）。
import { h, mount } from './dom.js?v=0d8cae63';
import { maxOf, artName, artIcon, ART_BY_ID, PILL_BY_ID, SCHOOL, PAIRS, TIER_NAME, PACE } from '../data/arts.js?v=0d8cae63';
import { STYLE_BY_ID } from '../core/styles.js?v=0d8cae63';
import { sfx } from '../render/audio.js?v=0d8cae63';
import { TOPIC_BY_ID } from '../data/topics.js?v=0d8cae63';
import { choosePick, rerollPick, answerPick } from '../core/game.js?v=0d8cae63';
import { hasArt, artUrl } from '../data/icons.js?v=0d8cae63';

const GUARD_MS = 350;                       // 戰鬥中一直在點牌，剛跳出來的這段時間點了不算，免得誤選
const pips = (n) => h('div', { class: 'apips' }, [1, 2, 3].map((i) => h('i', { class: i <= n ? 'on' : '' })));

export function showArtPick(root, g, onDone) {
  let t0 = 0, done = false, ask = null;
  const take = (i) => {
    if (done || performance.now() - t0 < GUARD_MS || !g.pick || !g.pick.choices[i]) return;
    done = true;
    const box = root.querySelectorAll('.artcard');
    box.forEach((c, k) => c.classList.add(k === i ? 'chosen' : 'gone'));
    setTimeout(() => { window.removeEventListener('keydown', key); choosePick(g, i); root.classList.remove('show'); onDone(); }, 230);
  };
  const key = (e) => { const i = ['1', '2', '3'].indexOf((e.code || '').replace(/^(Digit|Numpad)/, '')); if (i >= 0) (ask || take)(i); };
  // 答題模式：遊戲停著，先答一題再選。答對，這次選的神通高一階；答錯給看正解，按了再選
  const quiz = () => {
    t0 = performance.now();
    const q = g.quiz.cur, long = String(q.stem).length > 12, lo = q.options.some((o) => String(o).length > 6), tip = TOPIC_BY_ID[q.topic] && TOPIC_BY_ID[q.topic].hint;
    const res = h('div', { class: 'qres', role: 'status' });
    ask = (i) => {
      if (performance.now() - t0 < GUARD_MS || i >= q.options.length) return;
      const ok = answerPick(g, i);
      if (ok === null) return;
      ask = () => {};
      btns[q.ans].classList.add('right'); if (!ok) btns[i].classList.add('wrong');
      (ok ? sfx.right : sfx.wrong)();
      const go = () => { ask = null; draw(); };
      if (ok) { res.textContent = g.quiz.streak > 1 ? `答對！連對 ${g.quiz.streak} 題，神通高一階` : '答對！這次的神通高一階'; setTimeout(go, 900); }
      else { res.textContent = tip ? `正解是綠色那個。提示：${tip}` : '正解是綠色那個，看懂了再按'; box.append(h('button', { class: 'go sm', onclick: go }, '去選神通')); }
    };
    const btns = q.options.map((o, i) => h('button', { onpointerdown: () => ask(i) }, String(o)));
    const box = h('div', { class: 'artquiz' }, h('div', { class: 'qtip' }, '答對，神通高一階（不限時間）'), h('div', { class: 'qstem' + (long ? ' long' : '') }, q.stem), h('div', { class: 'qopts' + (lo ? ' long' : '') }, btns), res);
    mount(root, h('div', { class: 'artpick' }, box));
  };
  const draw = () => {
    t0 = performance.now();
    const have = g.arts.have;
    if (g.pick.style) {                                    // 第一次圓滿：選打法，好處與代價都寫在卡上
      mount(root, h('div', { class: 'artpick' }, h('h1', {}, '圓滿！選這一局的打法'),
        h('div', { class: 'artcards' }, g.pick.choices.map((id, i) => { const a = STYLE_BY_ID[id];
          return h('button', { class: 'artcard tier3', style: `--c:#8a3ab9;animation-delay:${i * 0.07}s`, onpointerdown: () => take(i) },
            h('div', { class: 'aschool' }, '打法'), h('div', { class: 'apic' }, hasArt(a.icon) ? h('img', { src: artUrl(a.icon), alt: '' }) : null),
            h('div', { class: 'aname' }, a.name), h('div', { class: 'atext' }, a.t), h('div', { class: 'apair acost' }, h('b', {}, '代價'), h('span', {}, a.bad))); })),
        h('div', { class: 'artfoot' }, h('div', { class: 'asub' }, '一局只選一次，選了就換一種玩法'),
          g.styleAgain ? h('button', { class: 'go alt sm', onpointerdown: () => { if (done || performance.now() - t0 < GUARD_MS) return; rerollPick(g); draw(); } }, '換一批') : null)));
      return;
    }
    const cards = g.pick.choices.map((id, i) => {
      const pill = PILL_BY_ID[id], a = pill || ART_BY_ID[id], next = Math.min(pill ? 3 : maxOf(a), (have[id] || 0) + (g.pick.boost ? 2 : 1)), [sName, color] = SCHOOL[a.school];
      const pair = PAIRS.find((p) => (p.a === id && have[p.b]) || (p.b === id && have[p.a])), made = pair && g.arts.pairs[pair.name];
      return h('button', { class: `artcard tier${pill ? 1 : a.base ? Math.ceil(next / 2) : next}`, style: `--c:${color};animation-delay:${i * 0.07}s`, onpointerdown: () => take(i) },
        h('div', { class: 'aschool' }, pill ? (g.pick.boost ? '丹藥　吃兩份' : '丹藥') : a.base ? sName : !have[id] ? `新　${sName}` : a.beast ? '進化' : `${TIER_NAME[next - 1]}　${sName}`),
        h('div', { class: 'apic' }, hasArt(artIcon(a, next)) ? h('img', { src: artUrl(artIcon(a, next)), alt: '' }) : null),
        h('div', { class: 'aname' }, artName(a, next)),
        pill ? null : a.base ? h('div', { class: 'apips alv' }, `${next} 級`) : pips(next),
        h('div', { class: 'atext' }, a.t[pill || a.base ? 0 : next - 1]),
        pair && !made ? h('div', { class: 'apair' }, h('b', {}, `相生：${pair.name}`), h('span', {}, pair.t)) : null);
    });
    const owned = g.arts.order.map((id) => h('span', { class: `aown tier${have[id]}` }, hasArt(artIcon(ART_BY_ID[id], have[id])) ? h('img', { src: artUrl(artIcon(ART_BY_ID[id], have[id])), alt: '' }) : ART_BY_ID[id].name));
    mount(root, h('div', { class: 'artpick' },
      h('h1', {}, g.charms ? '升級！選一個' : g.arts.order.length >= PACE.maxKinds ? (g.who === 'summoner' ? '讓靈獸更強' : '讓神通更強') : g.who === 'summoner' ? `召喚第 ${g.arts.order.length + 1} 隻靈獸` : `選第 ${g.arts.order.length + 1} 種神通`),
      h('div', { class: 'artcards' }, cards),
      h('div', { class: 'artfoot' },
        owned.length ? h('div', { class: 'aowns' }, owned) : h('div', { class: 'asub' }, g.who === 'summoner' ? '同一隻再選就進化，三次變神獸' : '同一種可以一直選，越選越強'),
        g.rerolls > 0 ? h('button', { class: 'go alt sm', onpointerdown: () => { if (done || performance.now() - t0 < GUARD_MS) return; rerollPick(g); draw(); } }, `重抽（剩 ${g.rerolls} 次）`) : null)));
  };
  if (g.cfg.STUDY && !g.pick.asked) quiz(); else draw();
  window.addEventListener('keydown', key);
  root.classList.add('show');
}
