// 學習設定與紀錄（規格：筆記/學習系統規格-v1.md）。設定頁：選參考年級或自己勾題型；紀錄頁：正確率、每天練習量、錯題本。
// 只改 profile.learn，存檔交給 ctx.onChange（main.js 的 save，有登入會同步到雲端）。
import { h, remount } from './dom.js?v=f7a5bbcb';
import { voiceBtn } from './voice-btn.js?v=f7a5bbcb';
import { TOPICS, TOPIC_BY_ID, GRADES, topicName } from '../data/topics.js?v=f7a5bbcb';
import { makeRng } from '../core/rng.js?v=f7a5bbcb';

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
  let sel = GRADES.some(([n]) => n === L.grade) && L.done ? L.grade : '', own = false, draft = [...L.pick];                                  // 自己勾的先放這裡，按開始才存

  function setTab(t) { tab = t; draw(); }
  function tabs() {
    return h('div', { class: 'moderow' },
      h('button', { class: 'go' + (tab === 'set' ? ' on' : ''), onclick: () => setTab('set') }, '選題目'),
      h('button', { class: 'go' + (tab === 'rec' ? ' on' : ''), onclick: () => setTab('rec') }, '學習紀錄'));
  }

  // 選題：點卡片只是選（亮起來），按最下面的「確定」才開打（2027-01-02 Steve：手機摸到螢幕就直接進遊戲）。上次選的先幫他選好，不繞回首頁
  const keep = (name, ids) => { L.grade = name; L.pick = [...ids]; L.done = true; ctx.onChange(); }, begin = (name, ids) => { keep(name, ids); ctx.onStart(); };
  function settings() {
    const go = h('button', { class: 'go startgo', onclick: () => { const c = GRADES.find(([n]) => n === sel); if (c) begin(...c); } });
    const mark = () => { cards.querySelectorAll('.qcard').forEach((c) => { const on = c.dataset.grade === sel; c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); }); go.disabled = !sel; go.textContent = sel ? '確定' : '先選一張卡'; };
    const cards = h('div', { class: 'qcards' }, GRADES.map(([name]) =>
      h('button', { class: 'qcard', 'data-grade': name, onclick: () => { sel = name; mark(); } },
        h('i', {}, FACE[name]), h('b', {}, name), h('small', {}, SAY[name]))));
    mark();
    const flip = h('button', { class: 'link qown', onclick: () => { own = !own; draw(); } }, own ? '回到快選' : '自己勾題型');
    return own ? [flip, ...ownList()] : [h('p', { class: 'qlead' }, '選一張卡，再按確定。題目會唸出來。'), cards, h('div', { class: 'qlinks' }, h('button', { class: 'link zygo', 'data-go': 'zhuyin', onclick: ctx.onZhuyin }, '練注音'), flip, ctx.onSwap ? h('button', { class: 'link', 'data-go': 'swap', onclick: () => { const c = GRADES.find(([n]) => n === sel); if (c) keep(...c); ctx.onSwap(); } }, '換主角') : null), h('div', { class: 'qgo' }, go)];
  }
  function ownList() {
    const go = h('button', { class: 'go startgo', onclick: () => { if (draft.length) begin('', draft); } });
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
