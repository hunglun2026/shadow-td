// 學習設定與紀錄（規格：筆記/學習系統規格-v1.md）。設定頁：選參考年級或自己勾題型；紀錄頁：正確率、每天練習量、錯題本。
// 只改 profile.learn，存檔交給 ctx.onChange（main.js 的 save，有登入會同步到雲端）。
import { h, remount } from './dom.js?v=323097a5';
import { voiceBtn } from './voice-btn.js?v=323097a5';
import { TOPICS, TOPIC_BY_ID, GRADES, topicName } from '../data/topics.js?v=323097a5';
import { makeRng } from '../core/rng.js?v=323097a5';

const pct = (r, w) => (r + w ? Math.round((100 * r) / (r + w)) : 0);
const sample = (id) => { const q = TOPIC_BY_ID[id].gen(makeRng(id.length * 97 + 13)); return q.t && q.pic && [...q.pic].length < 3 ? `${q.pic} ${q.t}` : q.s; };      // 固定種子：範例題每次一樣，不會一直跳

// 選題卡的大圖與一句說明
const FACE = { 幼兒園: '🧸', 一年級: '🎒', 全部混著練: '🎲', 只練數學: '🔢', 只練注音: 'ㄅ', 只練國語: '字' };
const SAY = { 幼兒園: '數數、看圖、注音', 一年級: '加減、拼音、國字', 全部混著練: '14 種題目輪流', 只練數學: '數數與加減', 只練注音: '聽一聽、拼一拼', 只練國語: '認字與量詞' };

export function renderLearn(root, ctx) {
  const L = ctx.profile.learn;
  let tab = ctx.tab || 'set';
  // 離開這頁就算選過題目了（2026-12-18：答題模式要先選題目，沒選過會被帶到這裡，guide＝這種引導進來的）
  const leave = () => { L.done = true; ctx.onChange(); ctx.onBack(); };
  let own = false, draft = [...L.pick];                                  // 自己勾的先放這裡，按開始才存

  function setTab(t) { tab = t; draw(); }
  function tabs() {
    return h('div', { class: 'moderow' },
      h('button', { class: 'go' + (tab === 'set' ? ' on' : ''), onclick: () => setTab('set') }, '選題目'),
      h('button', { class: 'go' + (tab === 'rec' ? ' on' : ''), onclick: () => setTab('rec') }, '學習紀錄'));
  }

  // 選題（2027-01-01 Steve：選完題目就開始）：點一張卡就直接開打，不再繞回首頁。自己勾題型是另外展開的，勾好按最下面那顆鈕開始
  const begin = (name, ids) => { L.grade = name; L.pick = [...ids]; L.done = true; ctx.onChange(); ctx.onStart(); };
  function settings() {
    const now = L.grade || '';
    let armed = '';                                                    // 進這頁的同一下手指，放開時會點到剛出現的卡，所以要在卡上重新按下才算（鍵盤的 detail 是 0）
    const cards = h('div', { class: 'qcards' }, GRADES.map(([name, ids]) =>
      h('button', { class: 'qcard' + (now === name ? ' on' : ''), 'data-grade': name, onpointerdown: () => { armed = name; }, onclick: (e) => { if (armed === name || e.detail === 0) begin(name, ids); } },
        h('i', {}, FACE[name]), h('b', {}, name), h('small', {}, now === name ? '上次選的' : SAY[name]))));
    const flip = h('button', { class: 'link qown', onclick: () => { own = !own; draw(); } }, own ? '回到快選' : '想自己勾題型');
    return own ? [flip, ...ownList()] : [h('p', { class: 'qlead' }, '點一個就開始。題目會唸出來。'), cards, h('div', { class: 'qlinks' }, h('button', { class: 'link zygo', 'data-go': 'zhuyin', onclick: ctx.onZhuyin }, 'ㄅㄆㄇ 練注音'), flip)];
  }
  function ownList() {
    const go = h('button', { class: 'go', onclick: () => { if (draft.length) begin('', draft); } });
    const label = () => { go.textContent = draft.length ? `用這 ${draft.length} 種題目開始` : '先勾一種題型'; go.disabled = !draft.length; };
    label();
    return [h('div', { class: 'topiclist' }, ['數學', '注音', '國語'].flatMap((sub) => [h('h2', {}, sub), ...TOPICS.filter((t) => t.sub === sub).map((t) => {
      const on = () => draft.includes(t.id), tick = h('span', { class: 'tick' }, on() ? '✓' : '');
      return h('button', { class: 'topic' + (on() ? ' on' : ''), 'aria-pressed': String(on()), onclick: (e) => {
        draft = on() ? draft.filter((x) => x !== t.id) : [...draft, t.id];
        tick.textContent = on() ? '✓' : ''; e.currentTarget.classList.toggle('on', on()); e.currentTarget.setAttribute('aria-pressed', String(on())); label();
      } }, tick, h('span', { class: 'tname' }, t.name, h('small', {}, t.grade)), h('span', { class: 'tsample' }, sample(t.id)));
    })])), h('div', { class: 'qgo' }, go)];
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
      h('div', { class: 'uptop' }, h('button', { class: 'go alt sm', onpointerdown: leave }, '返回'), h('h1', {}, ctx.guide ? '想練什麼？' : '學習'), voiceBtn()),
      ctx.guide ? null : tabs(), ...(tab === 'set' ? settings() : record())));
  }
  draw();
}
