// 排行榜畫面：三個榜（完全娛樂、答題、試煉塔），前 50 名，每列可檢舉。檢舉要先選原因、再確認，並說明亂檢舉的後果。
import { h, mount } from './dom.js?v=bbd7e2fe';
import { EN } from '../i18n/index.js?v=bbd7e2fe';
import { fetchTop, reportPlayer, myId, ERR_TEXT } from '../net/rank.js?v=bbd7e2fe';

const WHY = [['bad', '髒話或不雅的綽號'], ['private', '有電話、網址或帳號'], ['other', '其他不適合的綽號']];

export function renderRank(root, ctx) {
  let mode = ctx.fun ? 'fun' : 'normal', list = null, loading = true, pick = null, note = '';       // pick: 正在檢舉的那一列；mode：現在看哪個榜
  const load = () => { loading = true; list = null; redraw(); fetchTop(mode).then((l) => { list = l; loading = false; redraw(); }); };
  const tab = (m, label) => h('button', { class: mode === m ? 'on' : '', onclick: () => { if (mode !== m) { mode = m; load(); } } }, label);
  const DESC = { fun: '完全娛樂模式的榜，依「已通關關數」排名', normal: '答題模式的榜，依「已通關關數」排名', tower: '試煉塔的榜，依「最高到達層數」排名' };
  const redraw = () => {
    const me = myId();
    const rows = (list || []).map((e) => h('div', { class: `rkrow${e.id === me ? ' me' : ''}${e.rank <= 3 ? ' top3' : ''}` },
      h('span', { class: 'rkn' + (e.rank <= 3 ? ' top' + e.rank : '') }, String(e.rank)),   // 前三名用金銀銅印章樣式（不用 emoji）
      h('span', { class: 'rkname' }, h('span', { 'data-raw': true }, e.name), e.id === me ? h('small', {}, '（你）') : null),
      h('span', { class: 'rkc' }, `第 ${e.cleared} ${mode === 'tower' ? '層' : '關'}`),
      e.id === me ? h('span', { class: 'rkflag' }) : h('button', { class: 'rkflagbtn', title: '檢舉', onpointerdown: () => { pick = e; note = ''; redraw(); } }, '⚑')));
    mount(root, h('div', { class: 'card wide upg' },
      h('div', { class: 'uptop' }, h('button', { class: 'go alt sm', onpointerdown: ctx.onBack }, '返回'), h('div', { class: 'upstat' }, h('b', {}, '排行榜　前 50 名')), h('span', {})),
      h('div', { class: 'modeswitch' + (EN ? '' : ' three') }, tab('fun', '完全娛樂榜'), EN ? null : tab('normal', '答題榜'), tab('tower', '試煉塔榜')),
      h('p', { class: 'tip' }, `${DESC[mode]}，同分先到的在前面。要先取一個綽號才會上榜。`),
      note ? h('div', { class: 'rknote' }, note) : null,
      loading ? h('p', {}, '載入中…') : list === null ? h('p', {}, '連不上排行榜，晚點再試') : list.length === 0 ? h('p', {}, '還沒有人上榜，你可能是第一個！') : h('div', { class: 'rklist' }, rows),
      pick ? dialog() : null));
  };
  function dialog() {
    return h('div', { class: 'rkmask' }, h('div', { class: 'rkdlg' },
      h('div', { class: 'rkdtitle' }, `檢舉「${pick.name}」`),
      h('p', {}, '請選一個原因。請不要亂檢舉：被判定不實的檢舉會被記警告，累積 2 次就不能再檢舉。'),
      WHY.map(([k, t]) => h('button', { class: 'go alt', onpointerdown: () => send(k) }, t)),
      h('button', { class: 'link', onpointerdown: () => { pick = null; redraw(); } }, '取消')));
  }
  async function send(why) {
    const who = pick; pick = null; note = '送出中…'; redraw();
    const r = await reportPlayer(who.id, why, mode);
    note = r.ok ? (r.hidden ? '謝謝你，這個綽號已經先隱藏，等大人複查' : '已收到你的檢舉，需要多位玩家一起檢舉才會處理') : (ERR_TEXT[r.error] || '送出失敗，晚點再試');
    redraw();
  }
  load();
}
