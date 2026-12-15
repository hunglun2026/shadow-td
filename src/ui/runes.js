// 角色頁的「符石」區塊：四個部位的孔（點孔選位置）＋符石背包（鑲嵌、三顆合成）。規則在 meta/runes.js
import { h } from './dom.js?v=f6045570';
import { GEAR_SLOTS } from '../data/gear.js?v=f6045570';
import { RUNE, RUNE_MERGE, RUNE_MAX, parseRune, runeText } from '../data/runes.js?v=f6045570';
import { socketRune, unsocketRune, mergeRune, autoSocket } from '../meta/runes.js?v=f6045570';
import { power } from '../meta/profile.js?v=f6045570';
import { hasArt, artUrl } from '../data/icons.js?v=f6045570';

const NONE = 255;
const icon = (el) => (hasArt('el_' + el) ? h('img', { class: 'runeimg', src: artUrl('el_' + el), alt: '' }) : h('b', {}, RUNE[el].name[0]));
const label = (k) => { const r = parseRune(k); return `${RUNE[r.el].name} Lv${r.lv}`; };

// sel：目前選中的部位（跟上面的裝備格共用）；changed()：存檔並重畫
let note = '';
export function runeSection(p, sel, changed, select) {
  const socks = GEAR_SLOTS.map((slotName, s) => {
    const k = p.sock[s], r = parseRune(k), worn = p.gear.eq[s] !== NONE;
    return h('button', { class: 'socket' + (s === sel ? ' sel' : '') + (k ? '' : ' empty'), onpointerdown: () => select(s) },
      h('small', {}, slotName), r ? icon(r.el) : h('span', { class: 'hole' }, '空孔'),
      h('span', {}, k ? label(k) : '未鑲嵌'), k ? h('small', { class: worn ? '' : 'off' }, worn ? runeText(k) : '沒穿裝備，不生效') : null);
  });
  const keys = Object.keys(p.runes).filter((k) => p.runes[k] > 0).sort((a, b) => parseRune(b).lv - parseRune(a).lv || a.localeCompare(b));
  const bag = keys.length
    ? keys.map((k) => {
      const r = parseRune(k), n = p.runes[k];
      return h('div', { class: 'runerow' }, icon(r.el),
        h('div', { class: 'runetext' }, h('b', {}, `${label(k)} ×${n}`), h('small', {}, runeText(k))),
        h('div', { class: 'gbtns' },
          h('button', { class: 'buy', onpointerdown: () => { if (socketRune(p, sel, k)) changed(); } }, `鑲到${GEAR_SLOTS[sel]}`),
          n >= RUNE_MERGE && r.lv < RUNE_MAX ? h('button', { class: 'buy gray', onpointerdown: () => { if (mergeRune(p, k)) changed(); } }, `合成 Lv${r.lv + 1}`) : null));
    })
    : [h('p', { class: 'small' }, '還沒有符石。打倒 Boss 會掉（大 Boss 一定掉，中型 Boss 偶爾掉）。')];
  return [
    h('h2', {}, '符石（點一個孔，再從背包選符石鑲上去）'),
    h('div', { class: 'socketrow' }, socks),
    h('button', { class: 'buy', onpointerdown: () => { if (!autoSocket(p, power)) { note = '現在已經是最強的放法了'; } else note = ''; changed(); } }, '一鍵鑲上最強符石'),
    note ? h('p', { class: 'small' }, note) : null,
    p.sock[sel] ? h('button', { class: 'link', onpointerdown: () => { if (unsocketRune(p, sel)) changed(); } }, `把${GEAR_SLOTS[sel]}的符石拆下來`) : null,
    h('div', { class: 'runebag' }, bag),
    h('p', { class: 'small' }, `三顆同種同級可以合成高一級（最高 Lv${RUNE_MAX}）。鑲在有穿裝備的部位才有效。`),
  ];
}
