// 答題模式的題目條（2027-01-01 Steve：答題時整個停住，遊戲不順）：題目一直擺在符咒上面，遊戲照跑，想答再答。
// 規則在 core/quiz.js 的 answerQuiz；這裡只管畫面、唸題目、看完正解換下一題。位置由 render/layout.js 的 QUIZ 決定，跟著畫布縮放。
import { h } from './dom.js?v=031ffcac';
import { answerQuiz, nextQuiz } from '../core/game.js?v=031ffcac';
import { TOPIC_BY_ID } from '../data/topics.js?v=031ffcac';
import { QUIZ } from '../render/layout.js?v=031ffcac';
import { sfx, say, stopSay } from '../render/audio.js?v=031ffcac';

const OK_MS = 900, BAD_MS = 3400;                 // 答對、答錯各停多久才換下一題（答錯要看得清楚正解）

// 題目那一格：圖或大字加一句短的。圖多就縮小換行，一隻都不能被切掉（小朋友會數錯）
export function askFace(q) {
  const n = [...q.pic].length, glyph = /[ㄅ-ㄩ一-龥]/.test(q.pic), size = glyph ? (n > 3 ? ' long' : ' glyph') : n > 1 ? ' cnt' : '', col = n < 4 ? n : n === 4 ? 2 : n < 7 ? 3 : n < 9 ? 4 : 5, txt = q.t && (q.pic || q.topic === 'big') ? q.t : q.stem;
  return h('button', { class: 'qask', 'aria-label': '再唸一次題目', onpointerdown: () => { if (q.say) say(q.say); } },
    q.pic ? h('span', { class: 'qpic' + size, style: size === ' cnt' ? `grid-template-columns:repeat(${col},1fr);font-size:calc(${[0, 0, 66, 52, 48, 46, 46, 40, 40, 33, 33][n]} * var(--u))` : null }, size === ' cnt' ? [...q.pic].map((c) => h('i', {}, c)) : q.pic) : null,
    h('span', { class: 'qtext' + (q.pic ? '' : txt.includes('、') ? ' mid' : ' big') }, txt),
    q.say ? h('i', { class: 'qspk' }, '🔊') : null);
}

export function startQuizBar(g, getPhaser) {
  const bar = h('div', { class: 'quizbar', role: 'group', 'aria-label': '題目' });
  document.body.append(bar);
  let timer = 0, place = 0, shown = null, spoke = false, last = '';
  // 畫布縮放時跟著走；三選一、暫停、結束時收起來
  const sit = () => {
    const ph = getPhaser(), sc = ph && ph.scene && ph.scene.getScene('battle'), cv = ph && ph.canvas;
    const on = !!(sc && cv && sc.hud && !g.over && !g.pick && !sc.paused);
    bar.classList.toggle('show', on); bar.classList.toggle('due', g.pickWait !== undefined && !g.quiz.done);
    if (!on) { if (spoke) { stopSay(); spoke = false; } return; }
    const r = cv.getBoundingClientRect(), k = r.width / 720, dy = (ph.scale.height - 1280) / 2, [y, hh] = QUIZ(), css = `left:${r.left + 8 * k}px;top:${r.top + (y + dy) * k}px;width:${704 * k}px;height:${hh * k}px;--u:${k}px`;
    if (css !== last) { last = css; bar.style.cssText = css; }
    if (!spoke && g.wave > 0) { spoke = true; if (shown && shown.say && !g.quiz.done) say(shown.say); }      // 開打後才開始唸，選完卡回來再唸一次
  };
  const draw = () => {
    const q = shown = g.quiz.cur;
    const btns = q.options.map((o, i) => h('button', { class: 'qopt' + (String(o).length > 2 ? ' sm' : ''), onpointerdown: () => pick(i) }, String(o)));
    const res = h('div', { class: 'qnote', role: 'status' });
    const pick = (i) => {
      const ok = answerQuiz(g, i);
      if (ok === null) return;
      btns[q.ans].classList.add('right'); if (!ok) btns[i].classList.add('wrong');
      (ok ? sfx.right : sfx.wrong)();
      const tip = TOPIC_BY_ID[q.topic] && TOPIC_BY_ID[q.topic].hint;
      res.textContent = ok ? (g.quiz.streak > 1 ? `答對！連對 ${g.quiz.streak} 題` : '答對！符咒變快') : `綠色才對。${tip || ''}`;
      bar.classList.add(ok ? 'ok' : 'bad');
      if (!ok && q.topic === 'zyhear') say(q.say);
      clearTimeout(timer);
      timer = setTimeout(() => { nextQuiz(g); bar.classList.remove('ok', 'bad'); draw(); if (spoke && shown.say) say(shown.say); }, ok ? OK_MS : BAD_MS);
    };
    const ask = askFace(q);
    bar.replaceChildren(ask, h('div', { class: 'qbtns' }, btns), res, h('div', { class: 'qdue' }, '答完這題就升級！'));
  };
  draw(); sit(); place = setInterval(sit, 120);
  return () => { clearTimeout(timer); clearInterval(place); stopSay(); bar.remove(); };
}
