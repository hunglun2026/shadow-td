// 新手帶路（2027-01-01 重做：Steve 擔心小朋友不知道怎麼玩）：一次一步，唸給他聽，小手指著該點的地方，等他真的做到才換下一步。
// 等他動手的時候戰場放慢（不是停住）。兩種模式各帶一次；首頁最下面「怎麼玩」可以再看一次。
import { h } from './dom.js?v=e5074199';
import { GUIDE } from '../data/guide.js?v=e5074199';
import { charmReady } from '../core/charms.js?v=e5074199';
import { charmPos } from '../render/layout.js?v=e5074199';
import { say, stopSay } from '../render/audio.js?v=e5074199';

export function startCoach(g, getPhaser, onDone, force = false) {
  if (!force && /[?&]debug/.test(location.search) && !/[?&]coach/.test(location.search)) return () => {};   // 自動測試不顯示
  const study = !!g.cfg.STUDY;
  const msg = h('span', {}), bubble = h('div', { class: 'coach', role: 'status', 'aria-live': 'polite' }, msg, h('button', { class: 'coachskip', onpointerdown: () => { learned(); stop(); } }, '略過引導'));
  const hand = h('div', { class: 'coachhand', 'aria-hidden': 'true' }, '👆');
  document.body.append(bubble, hand); g.coached = true;
  let step = 0, at = performance.now(), now = '', saved = false, talkTill = 0;
  const age = () => (performance.now() - at) / 1000;
  const learned = () => { if (!saved) { saved = true; onDone(); } };

  // 換一句：氣泡、語音一起換。g.coachTalk 讓題目先別唸，唸完引導再接著唸題目
  const line = (id) => {
    if (id === now) return;
    now = id; msg.textContent = id ? GUIDE[id] : ''; bubble.classList.toggle('show', !!id);
    if (!id) return;
    g.coachTalk = true; talkTill = performance.now() + 4500;
    say(id).then((d) => { talkTill = Math.min(talkTill, performance.now() + (d || 1.6) * 1000 + 150); });
  };
  const point = (xy) => { hand.classList.toggle('show', !!xy); if (xy) hand.style.transform = `translate(${xy[0]}px, ${xy[1]}px)`; };
  const charmXY = (i) => { const ph = getPhaser(), cv = ph && ph.canvas; if (!cv) return null; const r = cv.getBoundingClientRect(), k = r.width / 720, [x, y] = charmPos(i, study); return [r.left + x * k, r.top + (y + (ph.scale.height - 1280) / 2) * k]; };
  const answerXY = () => { const b = !g.quiz.done && document.querySelectorAll('.quizbar.show .qopt')[g.quiz.cur.ans]; if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.62]; };

  const u = g.charms.used, live = () => g.enemies.filter((e) => !e.dead && e.x < g.cfg.ENTER_X), ready = (id) => charmReady(g, id);
  // [句子, 做到了沒, 最久等幾秒, 什麼時候開始教, 手指指哪裡]
  const STEPS = [
    [g.who === 'archer' ? 'g_hi' : 'g_him', () => age() > 4.9, 9, () => live().length > 0],
    ...(study ? [['g_quiz', () => g.quiz.correct > 0, 40, () => true, answerXY], ['g_good', () => age() > 5.1, 9, () => true]] : []),
    ['g_fire', () => u.fire > 0, 20, () => ready('fire') && live().length > 2, () => charmXY(0)],
    ['g_ice', () => u.ice > 0, 20, () => ready('ice') && live().some((e) => e.x < 520), () => charmXY(1)],
    ['g_bolt', () => u.bolt > 0, 20, () => ready('bolt') && live().some((e) => e.def.size > 40), () => charmXY(2)],
    ['g_go', () => age() > 4, 8, () => true],
  ];
  const tick = () => {
    if (g.over) return stop();
    const ph = getPhaser(), sc = ph && ph.scene && ph.scene.getScene('battle');
    if (g.coachTalk && performance.now() > talkTill) { g.coachTalk = false; g.askAgain = true; }
    const idle = () => { g.slowmo = 1; point(null); };
    if (g.pick || !sc || sc.paused || !g.wave) { idle(); g.coachTalk = false; bubble.classList.remove('show'); now = ''; at = performance.now(); return; }      // 三選一自己會唸（art-pick.js）
    if (g.charge && (ready('ice') || now === 'g_boss')) { if (!ready('ice')) { idle(); return; } line('g_boss'); point(charmXY(1)); g.slowmo = 0.7; return; }                          // 魔王蓄力：臨時插進來，放慢讓他來得及點
    const s = STEPS[step];
    if (!s) { idle(); return line(''); }                                                                  // 都教完了，留著只等第一次蓄力
    if (now !== s[0]) { if (s[1]()) { if (s[4]) next(); return; } if (!s[3]()) { idle(); line(''); at = performance.now(); return; } at = performance.now(); line(s[0]); }
    if (s[1]() || age() > s[2]) { next(); return; }
    point(s[4] ? s[4]() : null); g.slowmo = s[4] && age() < 4 ? 0.7 : 1;      // 只放慢一點點、最多 4 秒（以前三成速度等到他點對，整場像卡住）
  };
  const next = () => { step++; at = performance.now(); g.slowmo = 1; point(null); if (step >= STEPS.length) learned(); };
  const timer = setInterval(tick, 150);
  function stop() { clearInterval(timer); g.slowmo = 1; g.coachTalk = false; g.coached = false; stopSay(); bubble.remove(); hand.remove(); }
  return stop;
}
