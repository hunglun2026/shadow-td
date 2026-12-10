// 首頁：開始、修煉、備份。第一次進來只有「開始守護」，第一局打完才出現修煉（降低新手負擔）。
import { h, mount } from './dom.js?v=24a61d90';
import { gate } from './gate.js?v=24a61d90';
import { power } from '../meta/profile.js?v=24a61d90';
import { nameProblem, NAME_MAX } from '../core/names.js?v=24a61d90';

export function renderHome(root, ctx) {
  const p = ctx.profile;
  const first = p.runs === 0;
  const nameInput = h('input', { class: 'nick', maxlength: String(NAME_MAX), placeholder: '取一個遊戲綽號', value: p.name || '', autocomplete: 'off' });
  const hint = h('div', { class: 'namehint' }, '');
  const check = () => {                                      // 綽號不合格就不存，並告訴他為什麼
    const v = nameInput.value.trim(), why = v ? nameProblem(v) : '';
    hint.textContent = why; hint.style.display = why ? 'block' : 'none';
    if (!why) ctx.onName(v);
    return !why;
  };
  nameInput.addEventListener('change', check);
  mount(root, h('div', { class: 'card home' },
    h('h1', {}, '符咒守護者'),
    h('p', {}, '點一下符咒就施放，三張一樣的合成升階', h('br'), ctx.fun ? '系統自動補牌，手牌滿了就自動合成升階（最高 10 階）' : '答對數學題補牌，手牌滿了就自動合成升階（最高 10 階）'),
    first ? null : h('div', { class: 'statrow' },
      h('span', {}, `人物 Lv${p.lv}`), h('span', {}, `戰力 ${power(p)}`), h('span', {}, `金幣 ${p.ling}`), h('span', {}, `最高第 ${p.best} 波`)),
    ctx.notice ? h('div', { class: 'newbest' }, ctx.notice) : null,
    nameInput, hint,
    h('div', { class: 'moderow' },
      h('button', { class: 'go' + (ctx.fun ? '' : ' on'), onclick: () => ctx.onMode(false) }, '答題模式'),
      h('button', { class: 'go' + (ctx.fun ? ' on' : ''), onclick: () => ctx.onMode(true) }, '完全娛樂模式')),
    ctx.fun ? h('div', { class: 'modehint' }, '不用答題，系統自動補給。關卡進度另外算，不上排行榜') : null,
    h('button', { class: 'go alt', onclick: ctx.onStages }, `選擇關卡（目前第 ${ctx.stage} 關）`),
    h('button', { class: 'go', onpointerdown: () => { check(); ctx.onStart(); } }, `開始守護　第 ${ctx.stage} 關`),
    first ? null : gate(p, 'hero', '角色狀態與裝備', ctx.onHero),
    first ? null : h('button', { class: 'go alt', onpointerdown: ctx.onUpgrade }, '修煉變強'),
    first ? null : gate(p, 'rank', '排行榜', ctx.onRank),
    h('button', { class: 'go alt', onpointerdown: ctx.onLearn }, `學習設定與紀錄（目前：${ctx.topics}）`),
    h('button', { class: 'go alt', onpointerdown: ctx.onCodex }, '卡片圖鑑'),
    h('button', { class: 'go alt acctbtn', onpointerdown: ctx.onAccount }, ctx.account ? `帳號 ${ctx.account}（雲端存檔開啟）` : '登入／建立帳號（換電腦也能接著玩）'),
    h('button', { class: 'link', onpointerdown: ctx.onBackup }, '備份或還原進度'),
  ));
}
