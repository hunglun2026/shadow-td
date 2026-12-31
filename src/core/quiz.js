// 答題：答對額外補一張牌（時間補牌照常，所以答錯不會卡死）。
// 出題：學生勾選的題型與錯題本（meta/learn.js）。答題結果記進 g.learnLog（娛樂模式不記）。
import { ELEMENTS } from '../data/spells.js?v=221fb83f';
import { drawCard, upgradeCard } from './hand.js?v=221fb83f';
import { gainEnergy } from './damage.js?v=221fb83f';
import { addXp, onCorrect } from './buffs.js?v=221fb83f';
import { XP_QUIZ } from '../data/progression.js?v=221fb83f';
import { addCard } from './hand.js?v=221fb83f';
import { chooseQuestion, logAnswer } from '../meta/learn.js?v=221fb83f';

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

// 答對的獎勵（Steve 2026-12-08）：手牌還沒滿就補牌（可超出時間補牌的 8 張，到 softCap）；
// 滿了之後答對 = 自動合成升階（讓最低階的牌升一階，三張同階再自動合成）。
function rewardCorrect(g) {
  const q = g.cfg.QUIZ;
  if (g.hand.length < g.mods.handCap + (q.softCap - g.cfg.HAND_MAX)) { drawCard(g, true); return; }
  if (!upgradeCard(g)) gainEnergy(g, g.rng.pick(ELEMENTS), 1);       // 全部滿階：改給符能
}

// 連對超載：每連對 5 題，補一張 3 階牌（連對 10 題以上補 4 階），4 秒內施放的第一張牌免費 +2 階
function overdrive(g) {
  const q = g.quiz, C = g.cfg.QUIZ;
  const lv = q.streak >= 10 ? 4 : 3;
  if (g.hand.length < g.cfg.HAND_HARD) addCard(g, g.rng.pick(ELEMENTS), g.rng.int(3), lv);
  else if (!upgradeCard(g)) gainEnergy(g, g.rng.pick(ELEMENTS), 1);      // 手牌滿了：改成升一階（畫面排不下第 13 張）
  g.overUntil = g.t + C.overSecs;
  g.overFree = true;
  g.events.push({ type: 'overdrive', lv });
}

// 答題模式（cfg.STUDY，2026-12-31 改版）：玩法跟完全娛樂一樣，符咒自動補給；選神通前遊戲暫停、出一題，答對這次選的神通高一階，答錯也照樣選。
// 自動補給不算答題，不動題目也不動答對數
export function supply(g) {
  for (let k = 0, n = g.cfg.QUIZ.bonusDraw * (g.speed || 1); k < n; k++) rewardCorrect(g);
  addXp(g, (XP_QUIZ + g.meta.quizXp) * (g.speed || 1));
  onCorrect(g);
}
export function answerPick(g, i) {
  const q = g.quiz;
  if (!g.pick || g.pick.asked) return null;
  const ok = i === q.cur.ans;
  logAnswer(g.learnLog, q.cur, ok);
  g.pick.asked = true; g.pick.boost = ok;
  if (ok) { q.correct++; q.streak++; q.maxStreak = Math.max(q.maxStreak, q.streak); if (q.streak % g.cfg.QUIZ.overEvery === 0) overdrive(g); }
  else { q.wrong++; q.streak = 0; }
  q.cur = nextQuestion(q, g.rng);
  return ok;
}

// 回傳 true 答對、false 答錯、null 還在鎖定中
export function answerQuiz(g, i) {
  const q = g.quiz, C = g.cfg.QUIZ;
  if (g.over || g.t < q.lockUntil) return null;
  const ok = i === q.cur.ans;
  if (!g.cfg.FUN && !q.retry && g.learnLog) logAnswer(g.learnLog, q.cur, ok);   // 只記第一次作答；重考同一題不算
  // 快轉 N 倍時人答題的速度不變，同一段遊戲時間只答得到 1/N 題；所以每題的牌與經驗乘 N、答錯鎖定也乘 N，
  // 讓每一秒真實時間的收穫跟一倍速一樣（Steve 2026-12-09 反映三倍速偏難）。連擊只算一次
  const sp = g.speed || 1;
  if (ok) {
    q.correct++;
    const n = (C.bonusDraw + (g.mods.third && q.correct % 3 === 0 ? 1 : 0)) * sp;
    for (let k = 0; k < n; k++) rewardCorrect(g);
    if (!q.retry) {                                    // 重考答對只補牌，不加連擊、不加經驗
      q.streak++;
      q.maxStreak = Math.max(q.maxStreak, q.streak);
      addXp(g, (XP_QUIZ + g.meta.quizXp) * sp);
      onCorrect(g);
      if (q.streak % C.overEvery === 0) overdrive(g);
    }
    q.retry = false;
    q.cur = nextQuestion(q, g.rng);
  } else {
    q.wrong++;
    q.streak = 0;
    q.lockUntil = g.t + C.lock * sp;
    q.retry = true;                                    // 同一題再考一次（選項重新排列），亂猜學不到東西
    const right = q.cur.options[q.cur.ans];
    q.cur.options = g.rng.shuffle(q.cur.options.slice());
    q.cur.ans = q.cur.options.indexOf(right);
    g.events.push({ type: 'reveal', right });
  }
  g.events.push({ type: 'quiz', ok });
  return ok;
}
