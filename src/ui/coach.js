// 新手帶路（2026-12-17，對標 Brotato、Survivor.io：做完一步才出現下一步，不用先讀一整面字）。只在第一局顯示。
// 提示是浮在畫面上的小氣泡（不擋操作），靠輪詢遊戲狀態判斷玩家做完沒。
import { h } from './dom.js?v=e58e400f';

export function startCoach(g, fun, onDone) {
  if (/[?&]debug/.test(location.search) && !/[?&]coach/.test(location.search)) return () => {};   // 自動測試不顯示
  const bubble = h('div', { class: 'coach', role: 'status', 'aria-live': 'polite' });
  const msg = h('span', {});
  const skip = h('button', { class: 'coachskip', onpointerdown: () => finish() }, '略過引導');      // 不想看的人隨時可以關掉，之後也不再出現
  bubble.append(msg, skip);
  document.body.append(bubble);
  const say = (txt) => { msg.textContent = txt; bubble.classList.toggle('show', !!txt); };
  const t0 = performance.now(), age = () => (performance.now() - t0) / 1000;
  let step = 0, stepAt = 0, done = false;
  const next = () => { step++; stepAt = age(); };
  // 親手守牆：每一步都等玩家真的做到才換下一步（講太久就自己跳過）；紅區、大招存好是臨時插進來的
  const f = g.f;
  const STEPS = [
    ['手指左右拖，主角就跟著跑', () => f.moved > 420, 20],
    ['怪在正前方才打得到，對準牠們', () => g.kills > 8, 14],
    ['▼ 點符咒牌，打正前方一大片', () => (g.nCast | 0) > 0, 14],
    ['藍色珠子掉下來了，跑過去撿，補牌會變快', () => f.got > 0, 14, () => g.pearls.length > 0],
    ['點發亮的牌接連招，接滿 5 張就存一顆大招', () => g.chain.max >= 3 || g.ultReady, 22],
  ];
  let told = 0, ultSaid = 0;
  const tick = () => {
    if (g.over) return finish();
    if (g.pick) return say('');
    if (g.dangers.length && told < 3) { if (msg.dataset.k !== 'red') { msg.dataset.k = 'red'; told++; } return say('地上出現紅圈就快跑開，會被砸'); }
    msg.dataset.k = '';
    if (g.ultReady && ultSaid < 25) { ultSaid++; return say('大招存好了！等怪最多的時候再按'); }
    const s = STEPS[step];
    if (!s) { if (told && ultSaid) finish(); else say(''); return; }
    const a = age() - stepAt;
    if (s[1]() || a > s[2]) { next(); return; }
    if (s[3] && !s[3]()) { stepAt = age(); return say(''); }
    say(s[0]);
  };
  const timer = setInterval(tick, 300);
  function finish() { if (done) return; done = true; clearInterval(timer); bubble.remove(); onDone(); }
  return () => { done = true; clearInterval(timer); bubble.remove(); };
}
