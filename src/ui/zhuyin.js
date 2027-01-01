// 注音練習（2027-01-02 Steve：加上注音符號練習）。不打怪，慢慢練：
//   認一認：37 個符號的表，點一個就唸「ㄅ，爸爸的爸」　聽一聽：聽聲音選符號，答錯的過幾題再出一次　拼一拼：看圖選開頭的音、把注音拼成詞
// 資料在 data/zhuyin.js；符號是教育部真人發音，其他是 tools/build_voice.py 錄的。答題記進學習紀錄（meta/learn.js），跟答題模式共用錯題本。
import { h, remount } from './dom.js?v=323097a5';
import { voiceBtn } from './voice-btn.js?v=323097a5';
import { ZY, ZY_GROUPS } from '../data/zhuyin.js?v=323097a5';
import { newLog, logAnswer, mergeLearn, chooseQuestion } from '../meta/learn.js?v=323097a5';
import { makeRng } from '../core/rng.js?v=323097a5';
import { PRAISE } from '../data/guide.js?v=323097a5';
import { say, stopSay, sfx } from '../render/audio.js?v=323097a5';

const N = 10, OK_MS = 1100, BAD_MS = 2600;
const BY = Object.fromEntries(ZY.map((z) => [z.c, z]));

export function renderZhuyin(root, { profile, today, onBack, onChange }) {
  const rng = makeRng((Math.random() * 1e9) | 0), cheer = Object.keys(PRAISE);
  let tab = 'see', cur = ZY[0], group = 0, log = newLog(), run = null, seq = 0, timer = 0;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // 一句接一句唸；中途換了別的就不再往下唸
  async function speak(force, ...files) { const my = ++seq; for (const f of files) { const d = await say(f, force); if (my !== seq) return; await wait((d || 0) * 1000 + 160); if (my !== seq) return; } }
  const keep = () => { if (log.n) { mergeLearn(profile.learn, log, today); log = newLog(); onChange(); } };
  const stop = () => { seq++; clearTimeout(timer); stopSay(); };
  const to = (t) => { stop(); keep(); tab = t; if (t !== 'see') start(); draw(); };
  const leave = () => { stop(); keep(); onBack(); };

  // ---- 認一認 ----
  const tap = (z) => { cur = z; draw(); speak(true, `zy_${z.no}`, `zw_${z.no}`); };
  const see = () => [
    h('button', { class: 'zybig', 'aria-label': '再唸一次', onpointerdown: () => tap(cur) }, h('b', {}, cur.c), h('i', {}, cur.pic), h('span', {}, cur.word, h('small', {}, `${cur.ch}　${cur.zy}`)), h('em', {}, '🔊')),
    h('div', { class: 'zygrid' }, ZY.map((z, i) => h('button', { class: `g${ZY_GROUPS.findIndex(([, a, b]) => i >= a && i < b)}${z === cur ? ' on' : ''}`, 'data-zy': z.c, onpointerdown: () => tap(z) }, z.c)))];

  // ---- 聽一聽、拼一拼 ----
  function start() {
    run = { i: 0, right: 0, bad: [], again: [], recent: [], done: false, bag: [] };
    next();
  }
  const pool = () => (group < 0 ? ZY : ZY.slice(ZY_GROUPS[group][1], ZY_GROUPS[group][2]));
  function next() {
    const r = run, redo = r.again.findIndex((x) => x.at <= r.i);
    if (r.i >= N) { finish(); return; }
    if (redo >= 0) r.q = { ...r.again.splice(redo, 1)[0].q, review: true };
    else if (tab === 'hear') {
      if (!r.bag.length) r.bag = rng.shuffle(pool());
      const z = r.bag.pop(), w = rng.shuffle(pool().filter((x) => x !== z)).concat(rng.shuffle(ZY.filter((x) => x !== z && !pool().includes(x)))).slice(0, 2).map((x) => x.c), options = rng.shuffle([z.c, ...w]);
      r.q = { topic: 'zyhear', key: `zyhear:${z.c}`, stem: `聽聲音：${z.c}`, right: z.c, w, options, ans: options.indexOf(z.c), pic: '🔊', t: '聽到哪一個？', say: `zy_${z.no}` };
    } else { r.q = chooseQuestion({ pick: ['zyfirst', 'zyread'], miss: profile.learn.miss }, rng, r.recent); r.recent.push(r.q.key); }
    r.q.options = rng.shuffle(r.q.options); r.q.ans = r.q.options.indexOf(r.q.right); r.pick = -1;
    speak(false, r.q.say);
  }
  function finish() {
    run.done = true; keep(); sfx.level(); speak(false, 'zy_done');
  }
  function answer(i) {
    const r = run, q = r.q; if (r.pick >= 0 || r.done) return;
    const ok = i === q.ans; r.pick = i; logAnswer(log, q, ok); (ok ? sfx.right : sfx.wrong)();
    if (ok) r.right++; else { r.bad.push(q.right); r.again.push({ q, at: r.i + 3 }); }      // 答錯的隔兩題再出一次
    draw();
    const z = BY[q.right];
    if (ok) speak(false, cheer[r.right % cheer.length]); else if (z) speak(false, 'zy_again', `zy_${z.no}`, `zw_${z.no}`); else speak(false, 'bad_1', q.say);
    clearTimeout(timer); timer = setTimeout(() => { r.i++; next(); draw(); }, ok ? OK_MS : z ? BAD_MS + 1400 : BAD_MS);
  }
  const quiz = () => {
    const r = run, q = r.q, pickd = r.pick >= 0;
    const chips = tab === 'hear' ? h('div', { class: 'zychips' }, [...ZY_GROUPS.map(([n], i) => [n, i]), ['全部', -1]].map(([n, i]) => h('button', { class: i === group ? 'on' : '', onpointerdown: () => { stop(); keep(); group = i; start(); draw(); } }, n))) : null;
    if (r.done) return [chips, h('div', { class: 'zydone' }, h('div', { class: 'zystars' }, '★'.repeat(r.right >= 9 ? 3 : r.right >= 6 ? 2 : 1)), h('b', {}, `答對 ${r.right} 題！`),
      r.bad.length ? h('p', {}, '點一下，再聽聽看：') : h('p', {}, '全部都對，太厲害了！'),
      h('div', { class: 'zybad' }, [...new Set(r.bad)].map((c) => h('button', { onpointerdown: () => { const z = BY[c]; if (z) speak(true, `zy_${z.no}`, `zw_${z.no}`); } }, c)))),
      h('button', { class: 'go', onpointerdown: () => { start(); draw(); } }, '再練一次')];
    return [chips,
      h('div', { class: 'zydots', role: 'img', 'aria-label': `第 ${r.i + 1} 題，共 ${N} 題` }, Array.from({ length: N }, (_, i) => h('i', { class: i < r.i ? 'on' : i === r.i ? 'now' : '' }))),
      h('button', { class: 'zyask' + (tab === 'hear' ? ' hear' : ''), 'aria-label': '再唸一次', onpointerdown: () => speak(true, q.say) }, h('b', {}, q.pic), h('span', {}, q.t || q.stem), tab === 'hear' ? null : h('em', {}, '🔊')),
      h('div', { class: 'zyopts' }, q.options.map((o, i) => h('button', { class: pickd ? (i === q.ans ? 'right' : i === r.pick ? 'wrong' : 'dim') : '', onpointerdown: () => answer(i) }, String(o)))),
      h('div', { class: 'zynote', role: 'status' }, !pickd ? '點喇叭可以再聽一次' : r.pick === q.ans ? '答對了！' : `綠色才對${BY[q.right] ? `：${BY[q.right].pic} ${BY[q.right].word}的${BY[q.right].ch}` : ''}`)];
  };

  function draw() {
    remount(root, 'zhuyin', h('div', { class: 'card wide zypage' },
      h('div', { class: 'uptop' }, h('button', { class: 'go alt sm', onpointerdown: leave }, '返回'), h('h1', {}, '注音練習'), voiceBtn((on) => { if (!on) stop(); })),
      h('div', { class: 'zytabs' }, [['see', '認一認'], ['hear', '聽一聽'], ['spell', '拼一拼']].map(([id, n]) => h('button', { class: tab === id ? 'on' : '', 'data-tab': id, onpointerdown: () => { if (tab !== id) to(id); } }, n))),
      ...(tab === 'see' ? see() : quiz())));
  }
  draw();
}
