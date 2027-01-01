// 答題與自動補給。答題模式（cfg.STUDY）：題目一直擺在符咒上面，遊戲不停；答對符咒快一點好、主角補一記強攻，答錯只是看正解，沒有處罰。
// 出題：學生勾選的題型與錯題本（meta/learn.js）。答題結果記進 g.learnLog（娛樂模式不記）。
import { ELEMENTS } from '../data/spells.js?v=031ffcac';
import { addCard, drawCard, upgradeCard } from './hand.js?v=031ffcac';
import { addXp } from './picks.js?v=031ffcac';
import { bonusShot } from './hero.js?v=031ffcac';
import { XP_QUIZ } from '../data/progression.js?v=031ffcac';
import { chooseQuestion, logAnswer } from '../meta/learn.js?v=031ffcac';

// 出題交給 meta/learn.js：學生勾選的題型＋錯題本（規格：筆記/學習系統規格-v1.md）
export function newQuiz(rng, learn = null) {
  const q = { recent: [], lockUntil: 0, correct: 0, wrong: 0, streak: 0, cur: null, retry: false, maxStreak: 0, learn };
  q.cur = nextQuestion(q, rng);
  return q;
}

function nextQuestion(q, rng) {
  const cur = chooseQuestion(q.learn, rng, q.recent);
  q.recent.push(cur.key);
  if (q.recent.length > 14) q.recent.shift();
  return cur;
}

// 補給：手牌沒滿就補一張，滿了改成讓最低階的牌升一階
function giveCard(g) { if (!drawCard(g)) upgradeCard(g); }

// 連對超載：每連對 5 題，補一張 3 階牌（連對 10 題以上補 4 階），4 秒內施放的第一張牌免費 +2 階
function overdrive(g) {
  const q = g.quiz, C = g.cfg.QUIZ;
  if (g.charms) { for (const id of Object.keys(g.charms.cd)) g.charms.cd[id] = 0; g.events.push({ type: 'charm_all' }); return; }      // 簡單模式：三張符咒馬上都好
  const lv = q.streak >= 10 ? 4 : 3;
  if (g.hand.length < g.cfg.HAND_MAX) addCard(g, g.rng.pick(ELEMENTS), g.rng.int(3), lv);
  else { upgradeCard(g); upgradeCard(g); }
  g.overUntil = g.t + C.overSecs;
  g.overFree = true;
  g.events.push({ type: 'overdrive', lv });
}

// 兩種模式共用；補給不算答題，不動題目也不動答對數
export function supply(g, r = 1) {      // r：補得多快（手牌越少越快），經驗照比例給，不會因為常空手就升得快
  for (let k = 0, n = g.cfg.QUIZ.bonusDraw * (g.speed || 1); k < n; k++) giveCard(g);
  addXp(g, (XP_QUIZ + g.meta.quizXp) * (g.speed || 1) / r);
}
// 答一題（任何時候都能答，遊戲照跑；2027-01-01 Steve：答題時整個停住，遊戲不順）。回傳對不對；不是答題模式、已結束、或剛答完還在看結果就回傳 null
export function answerQuiz(g, i) {
  const q = g.quiz, C = g.cfg.QUIZ;
  if (!g.cfg.STUDY || g.over || q.done) return null;
  const ok = i === q.cur.ans;
  logAnswer(g.learnLog, q.cur, ok); q.done = true; q.doneAt = g.t; q.ok = ok;
  if (ok) {
    q.correct++; q.streak++; q.maxStreak = Math.max(q.maxStreak, q.streak);
    if (g.charms) g.events.push({ type: 'quiz_ok', cut: C.charmCut, ids: Object.keys(g.charms.cd).filter((id) => g.charms.cd[id] > 0) });
    if (g.charms) for (const id of Object.keys(g.charms.cd)) if (g.charms.cd[id] > 0 && (g.charms.cd[id] -= C.charmCut) <= 0) { g.charms.cd[id] = 0; g.events.push({ type: 'charm_ready', id }); }
    if (q.streak % C.overEvery === 0) overdrive(g);
    bonusShot(g);
  } else { q.wrong++; q.streak = 0; }
  return ok;
}
// 換下一題（畫面給看完正解才叫）
export function nextQuiz(g) { const q = g.quiz; if (q.done) { q.done = false; q.cur = nextQuestion(q, g.rng); } return q.cur; }
