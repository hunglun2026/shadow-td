// 任務頁：連續簽到（7 天一輪）＋今天的 3 個任務。規則在 meta/quest.js。
import { h, remount } from './dom.js?v=16f09cf3';
import { questState, claimQuest, loginState, claimLogin, LOGIN_REWARD, ALL_DONE_BONUS } from '../meta/quest.js?v=16f09cf3';

export function renderQuest(root, ctx) {
  const p = ctx.profile, today = ctx.today;
  let note = '';
  const redraw = () => {
    const lg = loginState(p, today), qs = questState(p, today);
    const days = LOGIN_REWARD.map((g, i) => {
      const n = i + 1, got = lg.signed ? n <= lg.streak : n <= lg.streak, isNext = !lg.signed && n === lg.next;
      return h('div', { class: 'qday' + (got ? ' got' : '') + (isNext ? ' next' : '') }, h('small', {}, `第 ${n} 天`), h('b', {}, String(g)));
    });
    remount(root, 'quest', h('div', { class: 'card wide upg' },
      h('div', { class: 'uptop' }, h('button', { class: 'go alt sm', onpointerdown: ctx.onBack }, '返回'), h('div', { class: 'upstat' }, h('b', {}, '每日任務')), h('div', { class: 'upstat' }, h('span', {}, `金幣 ${p.ling}`))),
      note ? h('div', { class: 'newbest' }, note) : null,
      h('h2', {}, '連續簽到'),
      h('div', { class: 'qdays' }, days),
      h('button', { class: 'go', disabled: lg.signed, onpointerdown: () => { const g = claimLogin(p, today); if (g) { note = `簽到成功，金幣 +${g}`; ctx.onChange(); redraw(); } } }, lg.signed ? `今天已簽到（連續 ${lg.streak} 天）` : `簽到領 ${LOGIN_REWARD[lg.next - 1]} 金幣`),
      h('p', { class: 'tip' }, '每天簽一次，連續越久越多，第 7 天有大獎。斷一天就從第 1 天重來。'),
      h('h2', {}, '今天的任務'),
      h('div', { class: 'qlist' }, qs.map((t) => h('div', { class: 'qrow' + (t.got ? ' got' : '') },
        h('div', { class: 'qname' }, t.name, h('small', {}, `${t.have} / ${t.need}　獎勵 ${t.ling} 金幣`)),
        h('div', { class: 'qbar' }, h('i', { style: `width:${Math.round((t.have / t.need) * 100)}%` })),
        t.got ? h('span', { class: 'maxed' }, '已領') : h('button', { class: 'buy', disabled: !t.done, onpointerdown: () => { const g = claimQuest(p, t.id, today); if (g) { note = `任務完成，金幣 +${g}${g > t.ling ? '（三個都完成，多送一份）' : ''}`; ctx.onChange(); redraw(); } } }, t.done ? '領取' : '進行中')))),
      h('p', { class: 'tip' }, `三個任務都領完，再多送 ${ALL_DONE_BONUS} 金幣。每天凌晨換新任務，進度跨局累計，每日挑戰也算。`)));
  };
  redraw();
}
