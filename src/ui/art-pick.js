// 神通三選一（完全娛樂、每日、試煉塔）：三張直立大卡，圖大、只有一句話，三秒內看得懂。永久升級附在卡片最下面一行。
import { h, mount } from './dom.js?v=80175227';
import { ART_BY_ID, FEAST, SCHOOL, PAIRS, TIER_NAME } from '../data/arts.js?v=80175227';
import { BUFF_BY_ID } from '../data/buffs.js?v=80175227';
import { choosePick, rerollPick } from '../core/game.js?v=80175227';
import { hasArt, artUrl } from '../data/icons.js?v=80175227';

const GUARD_MS = 350;                       // 戰鬥中一直在點牌，剛跳出來的這段時間點了不算，免得誤選
const pips = (n) => h('div', { class: 'apips' }, [1, 2, 3].map((i) => h('i', { class: i <= n ? 'on' : '' })));

export function showArtPick(root, g, onDone) {
  let t0 = 0, done = false;
  const take = (i) => {
    if (done || performance.now() - t0 < GUARD_MS || !g.pick || !g.pick.choices[i]) return;
    done = true;
    const box = root.querySelectorAll('.artcard');
    box.forEach((c, k) => c.classList.add(k === i ? 'chosen' : 'gone'));
    setTimeout(() => { window.removeEventListener('keydown', key); choosePick(g, i); root.classList.remove('show'); onDone(); }, 230);
  };
  const key = (e) => { const i = ['1', '2', '3'].indexOf(e.key); if (i >= 0) take(i); };
  const draw = () => {
    t0 = performance.now();
    const have = g.arts.have;
    const cards = g.pick.choices.map((id, i) => {
      const a = ART_BY_ID[id] || FEAST, next = Math.min(3, (have[id] || 0) + 1), [sName, color] = SCHOOL[a.school];
      const pair = PAIRS.find((p) => (p.a === id && have[p.b]) || (p.b === id && have[p.a])), made = pair && g.arts.pairs[pair.name];
      const perm = g.pick.perm && g.pick.perm[i] && BUFF_BY_ID[g.pick.perm[i]];
      return h('button', { class: `artcard tier${id === FEAST.id ? 1 : next}`, style: `--c:${color};animation-delay:${i * 0.07}s`, onpointerdown: () => take(i) },
        h('div', { class: 'aschool' }, id === FEAST.id ? '補給' : next === 1 ? `新　${sName}` : `${TIER_NAME[next - 1]}　${sName}`),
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
  draw();
  window.addEventListener('keydown', key);
  root.classList.add('show');
}
