// 首頁：開始、修煉、備份。第一次進來只有「開始守護」，第一局打完才出現修煉（降低新手負擔）。
import { h, mount } from './dom.js?v=967dd5ee';
import { power } from '../meta/profile.js?v=967dd5ee';
import { CFG } from '../core/config.js?v=967dd5ee';
import { nameProblem, NAME_MAX } from '../core/names.js?v=967dd5ee';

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
    h('p', {}, '點一下符咒就施放，三張一樣的合成升階', h('br'), '答對數學題補牌，手牌滿了就自動合成升階（最高 10 階）'),
    first ? null : h('div', { class: 'statrow' },
      h('span', {}, `戰力 ${power(p)}`), h('span', {}, `靈玉 ${p.ling}`), h('span', {}, `最高第 ${p.best} 波`)),
    nameInput, hint,
    stagePicker(ctx),
    h('button', { class: 'go', onpointerdown: () => { check(); ctx.onStart(); } }, `開始守護　第 ${ctx.stage} 關`),
    first ? null : h('button', { class: 'go alt', onpointerdown: ctx.onHero }, '角色狀態與裝備'),
    first ? null : h('button', { class: 'go alt', onpointerdown: ctx.onUpgrade }, '修煉變強'),
    first ? null : h('button', { class: 'go alt', onpointerdown: ctx.onRank }, '排行榜'),
    h('button', { class: 'go alt', onpointerdown: ctx.onCodex }, '卡片圖鑑'),
    h('button', { class: 'link', onpointerdown: ctx.onBackup }, '備份或還原進度'),
  ));
}

// 選關：只能選已通關的關卡，加上下一關
function stagePicker(ctx) {
  const max = Math.min(CFG.MAX_STAGE, ctx.profile.cleared + 1);
  if (max < 2) return null;
  const move = (d) => ctx.onStage(Math.min(max, Math.max(1, ctx.stage + d)));
  return h('div', { class: 'statrow' },
    h('button', { class: 'link', onpointerdown: () => move(-1) }, '◀ 上一關'),
    h('span', {}, `第 ${ctx.stage} 關`),
    h('button', { class: 'link', onpointerdown: () => move(1) }, '下一關 ▶'));
}
