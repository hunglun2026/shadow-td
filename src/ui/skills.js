// 技能頁（2026-12-17，像天堂）：怪物掉的書放在背包，玩家自己決定怎麼用。
//   「使用書」＝學會或升 1 級（每級固定 1 本，最高 999）；「轉換」＝花金幣把這本書換成別種技能；「裝備」＝最多帶 3 個技能進戰鬥。
//   超級魔法書（極稀有）使用時讓一個技能一次升 10 級。規則在 meta/skillbook.js。
import { h, remount } from './dom.js?v=5b7b00ca';
import { SKILL_IDS, SKILL_CAP, SKILL_SLOTS, SKILL_CONVERT, SUPER_ID, skillDmgMul } from '../data/progression.js?v=5b7b00ca';
import { EL_INK } from '../data/spells.js?v=5b7b00ca';
import { hasArt, artUrl } from '../data/icons.js?v=5b7b00ca';
import { equip, useBook, useSuper, convertBook, bagTotal } from '../meta/skillbook.js?v=5b7b00ca';
import { power } from '../meta/profile.js?v=5b7b00ca';

const INFO = {
  tornado: ['龍捲風', 'wind', '在整個戰場遊走，吸住怪並持續傷害'], bolt: ['落雷', 'thunder', '從天上劈下好幾道雷'], ice: ['冰柱', 'water', '砸下冰柱，凍住一整片怪'],
  meteor: ['流星火雨', 'fire', '落下火球，小範圍爆炸'], thorn: ['荊棘叢', 'wood', '長出荊棘，讓怪變慢、中毒'], rock: ['巨岩', 'earth', '砸下巨石，擊退並暈眩'],
};

export function renderSkills(root, ctx) {
  const p = ctx.profile;
  let note = '', conv = '';          // conv：正在選「要把哪一種書換掉」
  const redraw = () => {
    const sk = p.sk;
    const cards = SKILL_IDS.map((id) => {
      const [name, el, tip] = INFO[id], lv = sk.lv[id] | 0, n = sk.bag[id] | 0, on = sk.slot.includes(id);
      const acts = [];
      if (conv) {
        if (id !== conv) acts.push(h('button', { class: 'buy', disabled: p.ling < SKILL_CONVERT, onpointerdown: () => { if (convertBook(p, conv, id)) { note = `${INFO[conv][0]}書 → ${name}書（${SKILL_CONVERT} 金幣）`; if (!(p.sk.bag[conv] > 0)) conv = ''; ctx.onChange(); } redraw(); } }, `換成這個 ${SKILL_CONVERT}`));
        else acts.push(h('button', { class: 'buy gray', onpointerdown: () => { conv = ''; redraw(); } }, '取消轉換'));
      } else {
        acts.push(h('button', { class: 'buy', disabled: n < 1 || lv >= SKILL_CAP, onpointerdown: () => act(() => useBook(p, id), lv ? `${name} 升到 Lv${lv + 1}` : `學會了${name}`) }, lv ? `使用書升級（${n}）` : `使用書學習（${n}）`));
        if (n > 0) acts.push(h('button', { class: 'buy gray', onpointerdown: () => { conv = id; note = ''; redraw(); } }, '轉換'));
        if (lv) acts.push(h('button', { class: 'buy ' + (on ? 'danger' : ''), disabled: !on && sk.slot.length >= SKILL_SLOTS, onpointerdown: () => act(() => equip(p, id), on ? `${name} 卸下` : `${name} 已裝備`) }, on ? '卸下' : (sk.slot.length >= SKILL_SLOTS ? '技能欄已滿' : '裝備')));
      }
      return h('div', { class: 'scard' + (on ? ' on' : ''), style: `border-color:${EL_INK[el]}` },
        h('div', { class: 'sname' }, hasArt('sk_' + id) ? h('img', { src: artUrl('sk_' + id), alt: '' }) : null, name, h('b', {}, lv ? `Lv ${lv}` : '未學會'), on ? h('i', {}, '裝備中') : null),
        h('div', { class: 'stip' }, tip, lv ? `　傷害 +${Math.round(skillDmgMul(lv) * 100)}%` : ''),
        h('div', { class: 'sbook' }, `背包：${n} 本`), h('div', { class: 'sacts' }, acts));
    });
    remount(root, 'skills', h('div', { class: 'card wide upg' },
      h('div', { class: 'uptop' }, h('button', { class: 'go alt sm', onpointerdown: ctx.onBack }, '返回'), h('div', { class: 'upstat' }, h('b', {}, '技能')), h('div', { class: 'upstat' }, h('span', {}, `金幣 ${p.ling}`))),
      note ? h('div', { class: 'newbest' }, note) : null,
      h('p', { class: 'tip' }, `打怪會掉技能書（種類隨機）。一本書＝升 1 級，最高 ${SKILL_CAP} 級。不要的書可以花 ${SKILL_CONVERT} 金幣換成別種。最多裝備 ${SKILL_SLOTS} 個技能帶進戰鬥（${sk.slot.length}/${SKILL_SLOTS}）。`),
      conv ? h('p', { class: 'tip warn' }, `要把「${INFO[conv][0]}書」換成哪一種？`) : null,
      h('div', { class: 'supbook' },
        h('b', {}, `超級技能：天罰${sk.lv[SUPER_ID] ? `　Lv ${sk.lv[SUPER_ID]}` : '（未學會）'}`),
        h('small', {}, `每 18 秒降下天雷，全場所有怪同時挨一記重雷並暈眩。不佔技能欄，學會就一直帶著。${sk.lv[SUPER_ID] ? `傷害 +${Math.round(skillDmgMul(sk.lv[SUPER_ID]) * 100)}%` : ''}`),
        h('small', {}, `超級魔法書：${sk.sup} 本（極稀有，怪物與 Boss 都有機會掉）`),
        h('button', { class: 'buy', disabled: sk.sup < 1 || (sk.lv[SUPER_ID] | 0) >= SKILL_CAP, onpointerdown: () => act(() => useSuper(p), sk.lv[SUPER_ID] ? `天罰升到 Lv${sk.lv[SUPER_ID] + 1}` : '學會了超級技能：天罰！') }, sk.lv[SUPER_ID] ? '使用書升級' : '使用書學習')),
      h('div', { class: 'scards' }, cards)));
  };
  function act(fn, msg) {
    const before = power(p);
    if (!fn()) return;
    note = msg; ctx.onChange(); redraw();
  }
  redraw();
}
