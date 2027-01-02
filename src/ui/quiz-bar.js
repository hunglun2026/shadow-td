// 答題模式的題目條（2027-01-01 Steve：答題時整個停住，遊戲不順）：題目一直擺在符咒上面，遊戲照跑，想答再答。
// 規則在 core/quiz.js 的 answerQuiz；這裡只管畫面、唸題目、看完正解換下一題。位置由 render/layout.js 的 QUIZ 決定，跟著畫布縮放。
import { h } from './dom.js?v=9e013b1a';
import { answerQuiz, nextQuiz } from '../core/game.js?v=9e013b1a';
import { TOPIC_BY_ID } from '../data/topics.js?v=9e013b1a';
import { QUIZ } from '../render/layout.js?v=9e013b1a';
import { PRAISE } from '../data/guide.js?v=9e013b1a';
import { sfx, say, preSay, stopSay } from '../render/audio.js?v=9e013b1a';

const OK_MS = 1200, BAD_MS = 3400, STAR_MS = 2600, AGAIN_S = 14, SWAP_MS = 260;                 // 答對、答錯各停多久才換下一題（答錯要看得清楚正解）

// 題目那一格：圖或大字加一句短的。圖多就縮小換行，一隻都不能被切掉（小朋友會數錯）
export function askFace(q) {
  const n = [...q.pic].length, glyph = /[ㄅ-ㄩ一-龥]/.test(q.pic), size = glyph ? (n > 3 ? ' long' : ' glyph') : n > 1 ? ' cnt' : '', col = n < 4 ? n : n === 4 ? 2 : n < 7 ? 3 : n < 9 ? 4 : 5, txt = q.t && (q.pic || q.topic === 'big') ? q.t : q.stem;
  return h('button', { class: 'qask', 'aria-label': '再唸一次題目', onpointerdown: () => { if (q.say) say(q.say, true); } },
    q.pic ? h('span', { class: 'qpic' + size, style: size === ' cnt' ? `grid-template-columns:repeat(${col},1fr);font-size:calc(${[0, 0, 66, 52, 46, 44, 46, 40, 40, 33, 33][n]} * var(--u))` : null }, size === ' cnt' ? [...q.pic].map((c) => h('i', {}, c)) : q.pic) : null,
    h('span', { class: 'qtext' + (q.pic ? '' : txt.includes('、') ? ' mid' : ' big') }, txt),
    q.say ? h('i', { class: 'qspk' }, '🔊') : null);
}

export function startQuizBar(g, getPhaser) {
  let drawn = 0;                                      // 題目剛換上來：手指本來要點上一題的，先不算
  const bar = h('div', { class: 'quizbar', role: 'group', 'aria-label': '題目' });
  document.body.append(bar);
  const stars = h('div', { class: 'qstars', 'aria-label': '集滿五顆星下流星雨' }), need = g.cfg.QUIZ.starNeed, cheer = Object.keys(PRAISE);
  const paint = (n) => stars.replaceChildren(...Array.from({ length: need }, (_, i) => h('i', { class: i < n ? 'on' + (i === n - 1 ? ' new' : '') : '' }, '★')));
  paint(0);
  // 答對：一顆星從答案飛到星星列
  const fly = (from, n) => { const a = from.getBoundingClientRect(), b = stars.children[n - 1].getBoundingClientRect(), s = h('div', { class: 'qfly' }, '★'); document.body.append(s);
    s.animate([{ transform: `translate(${a.left + a.width / 2}px,${a.top}px) scale(2.2)` }, { transform: `translate(${b.left + b.width / 2}px,${b.top + b.height / 2}px) scale(1)` }], { duration: 420, easing: 'ease-in' }).onfinish = () => { s.remove(); paint(n); }; };
  let asked = 0, again = false;
  const ask1 = () => { asked = performance.now(); if (shown && shown.say && !g.coachTalk) say(shown.say); };
  let timer = 0, place = 0, shown = null, spoke = false, last = '';
  // 畫布縮放時跟著走；三選一、暫停、結束時收起來
  const sit = () => {
    const ph = getPhaser(), sc = ph && ph.scene && ph.scene.getScene('battle'), cv = ph && ph.canvas;
    const on = !!(sc && cv && sc.hud && !g.over && !g.pick && !sc.paused);
    bar.classList.toggle('show', on); bar.classList.toggle('due', g.pickWait !== undefined && !g.quiz.done);
    if (!on) { if (spoke) { stopSay(); spoke = false; } return; }
    const r = cv.getBoundingClientRect(), k = r.width / 720, dy = (ph.scale.height - 1280) / 2, [y, hh] = QUIZ(), css = `left:${r.left + 8 * k}px;top:${r.top + (y + dy) * k}px;width:${704 * k}px;height:${hh * k}px;--u:${k}px`;
    if (css !== last) { last = css; bar.style.cssText = css; }
    if (!spoke && g.wave > 0) { spoke = true; again = false; if (!g.quiz.done) ask1(); }      // 開打後才開始唸，選完卡回來再唸一次
    if (spoke && g.askAgain && !g.quiz.done) { g.askAgain = false; ask1(); }
    if (spoke && !again && !g.quiz.done && !g.coachTalk && performance.now() - asked > AGAIN_S * 1000) { again = true; ask1(); bar.classList.add('hey'); setTimeout(() => bar.classList.remove('hey'), 1600); }      // 太久沒答：再唸一次、題目條跳一下，只提醒一次
  };
  preSay([...cheer, 'bad_1', 'star_all', 'again_1']);
  const draw = () => {
    const q = shown = g.quiz.cur; preSay([q.say]);
    const btns = q.options.map((o, i) => h('button', { class: 'qopt' + (String(o).length > 2 ? ' sm' : ''), onpointerdown: () => pick(i) }, String(o)));
    const res = h('div', { class: 'qnote', role: 'status' });
    const pick = (i) => {
      if (performance.now() - drawn < SWAP_MS) return;
      const ok = answerQuiz(g, i), full = ok && g.quiz.stars === 0;
      if (ok === null) return;
      btns[q.ans].classList.add('right'); if (!ok) btns[i].classList.add('wrong');
      (ok ? sfx.right : sfx.wrong)();
      const tip = TOPIC_BY_ID[q.topic] && TOPIC_BY_ID[q.topic].hint;
      res.textContent = ok && q.again ? '剛剛不會，這次答對了！' : ok ? (g.quiz.streak > 1 ? `答對！連對 ${g.quiz.streak} 題` : '答對！加一顆星') : `綠色才對。${tip || ''}`;
      bar.classList.add(ok ? 'ok' : 'bad');
      if (ok) { fly(btns[i], full ? need : g.quiz.stars); if (!g.coachTalk) say(full ? 'star_all' : q.again ? 'again_1' : cheer[g.quiz.correct % cheer.length]); } else say('bad_1').then((d) => { if (q.topic === 'zyhear') setTimeout(() => { if (shown === q) say(q.say); }, (d || 0) * 1000 + 200); });
      clearTimeout(timer);
      let hold = 0;
      const go = () => { if (g.pickWait !== undefined && !g.pick && !g.over && hold++ < 30) { timer = setTimeout(go, 120); return; }      // 升級卡等著要跳：先讓它跳，不要又換一題上來
        nextQuiz(g); bar.classList.remove('ok', 'bad'); if (full) paint(0); draw(); again = false; if (spoke) ask1(); }; timer = setTimeout(go, full ? STAR_MS : ok ? OK_MS : BAD_MS);
    };
    const ask = askFace(q);
    drawn = performance.now();
    bar.replaceChildren(ask, h('div', { class: 'qbtns' }, btns), res, h('div', { class: 'qdue' }, '答完這題就升級！'), stars);
  };
  draw(); sit(); place = setInterval(sit, 120);
  return () => { clearTimeout(timer); clearInterval(place); stopSay(); bar.remove(); };
}
