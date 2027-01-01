// 學習設定與紀錄（規格：筆記/學習系統規格-v1.md）。設定頁：選參考年級或自己勾題型；紀錄頁：正確率、每天練習量、錯題本。
// 只改 profile.learn，存檔交給 ctx.onChange（main.js 的 save，有登入會同步到雲端）。
import { h, mount, remount } from './dom.js?v=6aaf2b2b';
import { TOPICS, TOPIC_BY_ID, GRADES, topicName } from '../data/topics.js?v=6aaf2b2b';
import { makeRng } from '../core/rng.js?v=6aaf2b2b';

const pct = (r, w) => (r + w ? Math.round((100 * r) / (r + w)) : 0);
const sample = (id) => { const q = TOPIC_BY_ID[id].gen(makeRng(id.length * 97 + 13)); return q.t && q.pic && [...q.pic].length < 3 ? `${q.pic} ${q.t}` : q.s; };      // 固定種子：範例題每次一樣，不會一直跳

export function renderLearn(root, ctx) {
  const L = ctx.profile.learn;
  let tab = ctx.tab || 'set';
  // 離開這頁就算選過題目了（2026-12-18：答題模式要先選題目，沒選過會被帶到這裡，guide＝這種引導進來的）
  const leave = () => { L.done = true; ctx.onChange(); ctx.onBack(); };
  const msg = (t) => { const m = root.querySelector('.msg'); if (m) m.textContent = t; };

  function setTab(t) { tab = t; draw(); }
  function tabs() {
    return h('div', { class: 'moderow' },
      h('button', { class: 'go' + (tab === 'set' ? ' on' : ''), onclick: () => setTab('set') }, '學習設定'),
      h('button', { class: 'go' + (tab === 'rec' ? ' on' : ''), onclick: () => setTab('rec') }, '學習紀錄'));
  }

  function settings() {
    const gradeRow = h('div', { class: 'graderow' }, GRADES.map(([name, ids]) =>
      h('button', { class: 'chip' + (L.grade === name ? ' on' : ''), onclick: () => { L.grade = name; L.pick = [...ids]; L.done = true; ctx.onChange(); draw(); } }, name)));
    const list = h('div', { class: 'topiclist' }, ['數學', '注音', '國語'].flatMap((sub) => [h('h2', {}, sub), ...TOPICS.filter((t) => t.sub === sub).map((t) => {
      const on = L.pick.includes(t.id);
      return h('button', { class: 'topic' + (on ? ' on' : ''), onclick: () => {
        if (on && L.pick.length === 1) { msg('至少要留一種題型'); return; }
        L.pick = on ? L.pick.filter((x) => x !== t.id) : [...L.pick, t.id];
        L.grade = ''; L.done = true;                           // 自己勾過就不算某個年級的預設組合
        ctx.onChange(); draw();
      } },
      h('span', { class: 'tick' }, on ? '✓' : ''),
      h('span', { class: 'tname' }, t.name, h('small', {}, t.grade)),
      h('span', { class: 'tsample' }, sample(t.id)));
    })]));
    return [ctx.guide ? h('div', { class: 'newbest' }, '答題模式要先選題目：選幼兒園或一年級，也可以自己勾') : null,
      ctx.guide ? h('button', { class: 'go', onpointerdown: leave }, '選好了，回首頁開始') : null,                  // 引導時按鈕放最上面，不用捲到底
      h('p', {}, '題目會唸出來，還不認識字也能玩。', h('br'), '戰鬥時題目一直在，答對符咒會變快，答錯不會怎樣。'),
      h('h2', {}, '想練什麼'), gradeRow, h('p', { class: 'small' }, `已選 ${L.pick.length} 種題型`), list,
      ctx.guide ? h('button', { class: 'go', onpointerdown: leave }, '選好了，回首頁開始') : null];
  }

  function record() {
    const ids = Object.keys(L.t).filter((id) => topicName(id));
    const R = ids.reduce((a, id) => a + L.t[id][0], 0), W = ids.reduce((a, id) => a + L.t[id][1], 0);
    if (!(R + W)) return [h('p', {}, '還沒有答題紀錄。到「答題模式」打一局就會開始記錄。', h('br'), '（完全娛樂模式不用答題，不會記錄）')];
    const bars = ids.sort((a, b) => (L.t[b][0] + L.t[b][1]) - (L.t[a][0] + L.t[a][1])).map((id) => {
      const [r, w] = L.t[id], p = pct(r, w);
      return h('div', { class: 'statline' },
        h('span', { class: 'sname' }, topicName(id)),
        h('span', { class: 'sbar' }, h('i', { style: `width:${Math.max(3, p)}%;background:${p >= 80 ? '#3aa860' : p >= 60 ? '#f4a742' : '#e0556b'}` })),
        h('span', { class: 'snum' }, `${p}%　${r + w} 題`));
    });
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 864e5), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      days.push([`${d.getMonth() + 1}/${d.getDate()}`, L.days[k] || 0]);
    }
    const top = Math.max(1, ...days.map((x) => x[1]));
    const week = h('div', { class: 'weekbars' }, days.map(([lab, n]) =>
      h('div', { class: 'wcol' }, h('span', { class: 'wn' }, n ? String(n) : ''), h('i', { style: `height:${Math.round((60 * n) / top)}px` }), h('span', { class: 'wl' }, lab))));
    const miss = L.miss.length
      ? h('div', { class: 'misslist' }, L.miss.map((m) => h('div', { class: 'missrow' },
        h('span', {}, m.s.replace('= ?', '=')), h('b', {}, String(m.a)), h('small', {}, `錯 ${m.n} 次${m.ok ? `・已答對 ${m.ok} 次` : ''}`))))
      : h('p', {}, '錯題本是空的，太厲害了！');
    return [
      h('div', { class: 'statrow' }, h('span', {}, `共答 ${R + W} 題`), h('span', {}, `正確率 ${pct(R, W)}%`), h('span', {}, `錯題本 ${L.miss.length} 題`)),
      h('h2', {}, '各題型正確率'), h('div', { class: 'stats' }, bars),
      h('h2', {}, '最近 7 天答題數'), week,
      h('h2', {}, '錯題本'), h('p', { class: 'small' }, '答錯的題目會在之後的關卡再出現，連續答對 2 次就畢業。'), miss,
    ];
  }

  function draw() {
    remount(root, 'learn', h('div', { class: 'card wide learn' },
      h('div', { class: 'uptop' }, h('button', { class: 'go alt sm', onpointerdown: leave }, '返回'), h('h1', {}, '學習'), h('span', {})),
      ctx.guide ? null : tabs(), ...(tab === 'set' ? settings() : record()), h('div', { class: 'msg' }, '')));
  }
  draw();
}
