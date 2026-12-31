// 神通三選一（完全娛樂、每日、試煉塔）：三張直立大卡，圖大、只有一句話，三秒內看得懂。永久升級附在卡片最下面一行。
import { h, mount } from './dom.js?v=221fb83f';
import { ART_BY_ID, FEAST, SCHOOL, PAIRS, TIER_NAME } from '../data/arts.js?v=221fb83f';
import { BUFF_BY_ID } from '../data/buffs.js?v=221fb83f';
import { sfx } from '../render/audio.js?v=221fb83f';
import { TOPIC_BY_ID } from '../data/topics.js?v=221fb83f';
import { choosePick, rerollPick, answerPick } from '../core/game.js?v=221fb83f';
import { hasArt, artUrl } from '../data/icons.js?v=221fb83f';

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
  const key = (e) => { const i = ['1', '2', '3'].indexOf(e.key); if (i >= 0) (ask || take)(i); };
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
    const cards = g.pick.choices.map((id, i) => {
      const a = ART_BY_ID[id] || FEAST, next = Math.min(3, (have[id] || 0) + (g.pick.boost ? 2 : 1)), [sName, color] = SCHOOL[a.school];
      const pair = PAIRS.find((p) => (p.a === id && have[p.b]) || (p.b === id && have[p.a])), made = pair && g.arts.pairs[pair.name];
      const perm = g.pick.perm && g.pick.perm[i] && BUFF_BY_ID[g.pick.perm[i]];
      return h('button', { class: `artcard tier${id === FEAST.id ? 1 : next}`, style: `--c:${color};animation-delay:${i * 0.07}s`, onpointerdown: () => take(i) },
        h('div', { class: 'aschool' }, id === FEAST.id ? '補給' : !have[id] ? `新　${sName}` : `${TIER_NAME[next - 1]}　${sName}`),
        h('div', { class: 'apic' }, hasArt(a.icon) ? h('img', { src: artUrl(a.icon), alt: '' }) : null),
        h('div', { class: 'aname' }, a.name),
        id === FEAST.id ? null : pips(next),
        h('div', { class: 'atext' }, a.t[id === FEAST.id ? 0 : next - 1]),
        pair && !made ? h('div', { class: 'apair' }, h('b', {}, `相生：${pair.name}`), h('span', {}, pair.t)) : null,
        perm ? h('div', { class: 'aperm' }, `永久　${perm.name} +1`) : null);
    });
    const owned = g.arts.order.map((id) => h('span', { class: `aown tier${have[id]}` }, hasArt(ART_BY_ID[id].icon) ? h('img', { src: artUrl(ART_BY_ID[id].icon), alt: '' }) : ART_BY_ID[id].name));
    mount(root, h('div', { class: 'artpick' },
      h('h1', {}, '選一種神通'),
      h('div', { class: 'artcards' }, cards),
      h('div', { class: 'artfoot' },
        owned.length ? h('div', { class: 'aowns' }, owned) : h('div', { class: 'asub' }, '只在這一關有效，同一種拿三次就圓滿'),
        g.rerolls > 0 ? h('button', { class: 'go alt sm', onpointerdown: () => { if (done || performance.now() - t0 < GUARD_MS) return; rerollPick(g); draw(); } }, `重抽（剩 ${g.rerolls} 次）`) : null)));
  };
  if (g.cfg.STUDY && !g.pick.asked) quiz(); else draw();
  window.addEventListener('keydown', key);
  root.classList.add('show');
}
