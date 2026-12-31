// 選關頁：一頁 20 關。打過的可以重打，下一關顯示上次最遠打到第幾波，之後的鎖住。
import { h, mount } from './dom.js?v=65e105af';
import { CFG } from '../core/config.js?v=65e105af';
import { stageInfo } from '../data/stages.js?v=65e105af';
import { HARD } from '../core/boss.js?v=65e105af';

const PER = 20;

export function renderStages(root, ctx) {
  const { profile: p, fun } = ctx;
  const cleared = fun ? p.funCleared : p.cleared;
  const open = Math.min(CFG.MAX_STAGE, cleared + 1);
  const pages = Math.ceil(CFG.MAX_STAGE / PER);
  let page = Math.floor((ctx.stage - 1) / PER);
  const draw = () => {
    const cells = [];
    for (let n = page * PER + 1; n <= Math.min(CFG.MAX_STAGE, (page + 1) * PER); n++) {
      const far = p.waves[(fun ? 'f' : 'n') + n];
      const note = n <= cleared ? '★'.repeat(p.stars[(fun ? 'f' : 'n') + n] || 1) : n > open ? '未開放' : far ? `到第 ${far} 波` : '挑戰';
      cells.push(h('button', { class: 'stagecell' + (n <= cleared ? ' done' : '') + (n === ctx.stage ? ' now' : ''), disabled: n > open, onclick: () => ctx.onPickStage(n) },
        h('b', {}, String(n)), fun && p.hard[n] ? h('i', { class: 'hdmark hd' + p.hard[n] }, HARD[p.hard[n]].name) : null, h('small', {}, note)));
    }
    const turn = (d) => { page = Math.min(pages - 1, Math.max(0, page + d)); draw(); };
    mount(root, h('div', { class: 'card' },
      h('h2', {}, `選擇關卡（${fun ? '完全娛樂' : '答題'}模式）`),
      h('div', { class: 'stagegrid' }, cells),
      h('div', { class: 'small stagenow' }, (() => { const i = stageInfo(ctx.stage); return `目前選的第 ${ctx.stage} 關：${i.region}，Boss ${i.boss}${i.bossN > 1 ? ` x${i.bossN}` : ''}`; })()),
      h('div', { class: 'pager' },
        h('button', { class: 'go alt sm', disabled: page === 0, onclick: () => turn(-1) }, '◀ 前 20 關'),
        h('span', {}, `${page + 1} / ${pages}`),
        h('button', { class: 'go alt sm', disabled: page >= pages - 1, onclick: () => turn(1) }, '後 20 關 ▶')),
      h('button', { class: 'go alt', onclick: ctx.onBack }, '返回')));
  };
  draw();
}
