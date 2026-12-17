// 商店：目前只賣幸運卷軸，故意很貴（固定價），是少數能直接買到的路（另一條是打 Boss 掉）。
import { h, mount, remount } from './dom.js?v=a4f1e34d';
import { SCROLL } from '../data/progression.js?v=a4f1e34d';
import { SCROLL_BONUS } from '../data/gear.js?v=a4f1e34d';
import { scrollCost, buyScroll } from '../meta/profile.js?v=a4f1e34d';

export function renderShop(root, ctx) {
  const p = ctx.profile;
  let msg = '';
  const redraw = () => {
    const c = scrollCost(p);
    remount(root, 'shop', h('div', { class: 'card wide upg' },
      h('div', { class: 'uptop' },
        h('button', { class: 'go alt sm', onpointerdown: ctx.onBack }, '返回'),
        h('div', { class: 'upstat' }, h('b', {}, '商店')),
        h('div', { class: 'upstat' }, h('span', {}, `金幣 ${p.ling}`), h('span', {}, `卷軸 ${p.scrolls}`))),
      h('div', { class: 'herocard' },
        h('div', { class: 'heroname' }, '幸運卷軸'),
        h('div', { class: 'herosub' }, `裝備強化到 +9 以上時用掉 1 張，這次成功率 +${Math.round(SCROLL_BONUS * 100)}%。`),
        h('div', { class: 'herosub' }, '注意：它不能防爆炸，賭輸了裝備還是會永遠消失。'),
        h('div', { class: 'herosub' }, `你買過 ${p.bought} 張，每張固定 ${SCROLL.shopBase} 金幣。打 Boss 也有機率掉，但很少。`)),
      msg ? h('div', { class: msg.startsWith('買到') ? 'eqwin' : 'eqrisk' }, msg) : null,
      c === null ? h('p', {}, '已經買到上限了')
        : h('button', { class: 'buy danger', disabled: p.ling < c, onpointerdown: () => buy() }, `購買 1 張　${c} 金幣${p.ling < c ? `（還差 ${c - p.ling}）` : ''}`)));
  };
  function buy() {
    if (!buyScroll(p)) return;
    ctx.onChange();
    msg = '買到 1 張幸運卷軸';
    redraw();
  }
  redraw();
}
