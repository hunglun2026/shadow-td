// 備份咒語：顯示目前進度的短碼，或貼上舊碼還原（換電腦、被清掉時用）
import { h, mount } from './dom.js?v=92f4a881';
import { exportCode, importCode } from '../meta/profile.js?v=92f4a881';
import { lockAch } from '../meta/achieve.js?v=92f4a881';

export function renderBackup(root, ctx) {
  const code = exportCode(ctx.profile);
  const box = h('textarea', { class: 'codebox', rows: '2', placeholder: '把舊的備份咒語貼在這裡' });
  const msg = h('div', { class: 'msg' }, '');
  mount(root, h('div', { class: 'card' },
    h('h1', {}, '備份咒語'),
    h('p', {}, '下課前把這串抄下來或複製，下次貼回來就能繼續'),
    h('div', { class: 'codeshow' }, code),
    h('button', { class: 'go alt sm', onpointerdown: async () => { try { await navigator.clipboard.writeText(code); msg.textContent = '已複製'; } catch (e) { msg.textContent = '請自己選取複製'; } } }, '複製'),
    h('p', {}, '要還原？貼上之前的咒語：'),
    box,
    h('button', { class: 'go sm', onpointerdown: () => {
      const p = importCode(box.value);
      if (!p) { msg.textContent = '咒語不對，請檢查有沒有抄錯'; return; }
      p.name = ctx.profile.name;
      p.learn = ctx.profile.learn;                       // 咒語裡沒有學習紀錄：留這台電腦的
      lockAch(p);
      p.runes = ctx.profile.runes; p.sock = ctx.profile.sock;   // 咒語沒有符石：留這台電腦的                                         // 咒語沒有成就紀錄：已達成的當作領過
      ctx.onRestore(p);
      msg.textContent = '還原成功！';
    } }, '還原'),
    msg,
    h('button', { class: 'link', onpointerdown: ctx.onBack }, '返回')));
}
