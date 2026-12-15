// 卡片圖鑑：元素反應與 18 張牌的說明（首頁可看，遊戲中也不用背）
import { h, mount } from './dom.js?v=9a8a5641';
import { ELEMENTS, EL_NAME, EL_INK, SPELLS, REACTIONS, RARITY_NAME } from '../data/spells.js?v=9a8a5641';
import { hasArt, artUrl } from '../data/icons.js?v=9a8a5641';

export function renderCodex(root, ctx) {
  const reactions = REACTIONS.map((r) => h('div', { class: 'react' },
    h('b', {}, r.name), h('span', {}, `${r.how} → ${r.effect}`)));
  const groups = ELEMENTS.map((el) => h('div', { class: 'cgroup', style: `border-color:${EL_INK[el]}` },
    h('div', { class: 'ctitle', style: `background:${EL_INK[el]}` }, hasArt('el_' + el) ? h('img', { class: 'cticon', src: artUrl('el_' + el), alt: '' }) : null, `${EL_NAME[el]}系`),
    SPELLS[el].map((s, r) => h('div', { class: 'cardinfo' },
      h('div', { class: 'cname' }, s.name, h('small', {}, `　${RARITY_NAME[r]}色牌　${s.role}`)),
      h('div', { class: 'cdesc' }, s.desc),
      h('div', { class: 'chint' }, s.hint)))));
  mount(root, h('div', { class: 'card wide codex' },
    h('div', { class: 'uptop' }, h('button', { class: 'go alt sm', onpointerdown: ctx.onBack }, '返回'), h('h1', {}, '卡片圖鑑'), h('span', {})),
    h('h2', {}, '元素反應：先上狀態，再用對的元素打，傷害更高'),
    h('div', { class: 'reacts' }, reactions),
    h('p', { class: 'tip' }, '狀態來源：水弄濕、火燃燒、木中毒、水冰凍。每個反應用完狀態就消失，所以要換招。'),
    h('h2', {}, '六種元素 x 每種 3 張牌'),
    h('div', { class: 'cols6' }, groups),
    h('p', { class: 'tip' }, '每張牌有 1~10 階：手牌滿了之後答對題目，會讓最低階的牌升一階；湊三張一樣的也會合成升階。階數越高威力越大（10 階是 1 階的 12.5 倍）。手牌點一下就會自動施放在最划算的位置。')));
}
