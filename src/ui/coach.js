// 新手帶路（2026-12-17，對標 Brotato、Survivor.io：做完一步才出現下一步，不用先讀一整面字）。只在第一局顯示。
// 提示是浮在畫面上的小氣泡（不擋操作），靠輪詢遊戲狀態判斷玩家做完沒。
import { h } from './dom.js?v=ccf9813c';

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
  // 每一步都等玩家真的做到才換下一步（太久就自己跳過）。Boss 蓄力是臨時插進來的
  const u = g.charms.used, big = () => g.enemies.some((e) => !e.dead && e.def.size > 40 && e.x < g.cfg.ENTER_X);
  const STEPS = [
    ['主角會自己瞄準射擊，你不用管', () => g.kills > 2, 6],
    ['怪擠成一團了，點火符炸牠們', () => u.fire > 0, 15, () => g.enemies.filter((e) => !e.dead && e.x < g.cfg.ENTER_X).length > 3],
    ['快擋不住時，點冰符凍住全場', () => u.ice > 0, 15, () => g.enemies.some((e) => !e.dead && e.x < 420)],
    ['大隻的來了，點雷符劈牠', () => u.bolt > 0, 15, big],
  ];
  const tick = () => {
    if (g.over) return finish();
    if (g.pick) return say('');
    if (g.charge) return say('Boss 在蓄力！點冰符打斷');
    const s = STEPS[step];
    if (!s) return finish();
    const a = age() - stepAt;
    if (s[1]() || a > s[2]) { next(); return; }
    if (s[3] && !s[3]()) { stepAt = age(); return say(''); }
    say(s[0]);
  };
  const timer = setInterval(tick, 300);
  function finish() { if (done) return; done = true; clearInterval(timer); bubble.remove(); onDone(); }
  return () => { done = true; clearInterval(timer); bubble.remove(); };
}
