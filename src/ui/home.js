// 首頁：開始、修煉、備份。第一次進來只有「開始守護」，第一局打完才出現修煉（降低新手負擔）。
import { h, mount } from './dom.js?v=a9c5460d';
import { power } from '../meta/profile.js?v=a9c5460d';

export function renderHome(root, ctx) {
  const p = ctx.profile;
  const first = p.runs === 0;
  const nameInput = h('input', { class: 'nick', maxlength: '8', placeholder: '取一個遊戲綽號', value: p.name || '', autocomplete: 'off' });
  nameInput.addEventListener('change', () => ctx.onName(nameInput.value.trim()));
  mount(root, h('div', { class: 'card home' },
    h('h1', {}, '符咒守護者'),
    h('p', {}, '拖曳符咒到戰場打怪，三張一樣的合成升階', h('br'), '答對數學題補牌，手牌滿了就自動合成升階（最高 10 階）'),
    first ? null : h('div', { class: 'statrow' },
      h('span', {}, `戰力 ${power(p)}`), h('span', {}, `靈玉 ${p.ling}`), h('span', {}, `最高第 ${p.best} 波`)),
    nameInput,
    h('button', { class: 'go', onpointerdown: () => { ctx.onName(nameInput.value.trim()); ctx.onStart(); } }, '開始守護'),
    first ? null : h('button', { class: 'go alt', onpointerdown: ctx.onUpgrade }, '修煉變強'),
    h('button', { class: 'go alt', onpointerdown: ctx.onCodex }, '卡片圖鑑'),
    h('button', { class: 'link', onpointerdown: ctx.onBackup }, '備份或還原進度'),
  ));
}
