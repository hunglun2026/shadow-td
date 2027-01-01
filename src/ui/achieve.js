// 成就頁：學習、遊戲兩區，每項顯示進度條；達成後按「領取」拿金幣（存檔交給 ctx.onChange）
import { h, mount, remount } from './dom.js?v=90b5a3bf';
import { achList, claimAch } from '../meta/achieve.js?v=90b5a3bf';
import { hasArt, artUrl } from '../data/icons.js?v=90b5a3bf';
import { EN } from '../i18n/index.js?v=90b5a3bf';

const CAT_ICON = { learn: 'ic_codex', play: 'ic_power' };   // 學習用書、守護用弓箭圖示；未達成灰色、可領取發光、已領取加勾

export function renderAchieve(root, ctx) {
  const p = ctx.profile;
  let msg = '';
  const draw = () => {
    const list = achList(p).filter((a) => !EN || a.cat !== 'learn');            // 英文版沒有答題，學習成就不顯示
    const row = (a) => h('div', { class: 'achrow' + (a.claimed ? ' got' : a.done ? ' ready' : '') },
      h('div', { class: 'achico' }, hasArt(CAT_ICON[a.cat]) ? h('img', { src: artUrl(CAT_ICON[a.cat]), alt: '' }) : null, a.claimed ? h('em', {}, '✓') : null),
      h('div', { class: 'achtext' }, h('b', {}, a.name), h('small', {}, a.desc)),
      h('div', { class: 'achbar' }, h('i', { style: `width:${Math.round((100 * a.now) / a.goal)}%` }), h('span', {}, `${a.now} / ${a.goal}`)),
      a.claimed ? h('span', { class: 'achdone' }, '已領取')
        : a.done ? h('button', { class: 'buy', onpointerdown: () => { const got = claimAch(p, a.id); if (got) { msg = `領到金幣 ${got}！`; ctx.onChange(); draw(); } } }, `領取 ${a.gold}`)
          : h('span', { class: 'achgold' }, `金幣 ${a.gold}`));
    const sec = (cat, title) => [h('h2', {}, title), h('div', { class: 'achlist' }, list.filter((a) => a.cat === cat).map(row))];
    const got = list.filter((a) => a.claimed).length;
    remount(root, 'achieve', h('div', { class: 'card wide' },
      h('div', { class: 'uptop' }, h('button', { class: 'go alt sm', onpointerdown: ctx.onBack }, '返回'),
        h('div', { class: 'upstat' }, h('span', {}, `成就 ${got} / ${list.length}`), h('span', {}, `金幣 ${p.ling}`))),
      msg ? h('div', { class: 'eqwin' }, msg) : null,
      ...(ctx.fun ? [sec('play', '守護成就'), EN ? [] : sec('learn', '學習成就')] : [EN ? [] : sec('learn', '學習成就'), sec('play', '守護成就')]).flat()));
  };
  draw();
}
