// 答題與自動補給。符咒定時自動來；答題模式在選神通前出一題。
// 出題：學生勾選的題型與錯題本（meta/learn.js）。答題結果記進 g.learnLog（娛樂模式不記）。
import { ELEMENTS } from '../data/spells.js?v=0d8cae63';
import { addCard, drawCard, upgradeCard } from './hand.js?v=0d8cae63';
import { addXp } from './picks.js?v=0d8cae63';
import { XP_QUIZ } from '../data/progression.js?v=0d8cae63';
import { chooseQuestion, logAnswer } from '../meta/learn.js?v=0d8cae63';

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

// 答題模式（cfg.STUDY，2026-12-31 改版）：玩法跟完全娛樂一樣，符咒自動補給；選神通前遊戲暫停、出一題，答對這次選的神通高一階，答錯也照樣選。
// 兩種模式共用；補給不算答題，不動題目也不動答對數
export function supply(g, r = 1) {      // r：補得多快（手牌越少越快），經驗照比例給，不會因為常空手就升得快
  for (let k = 0, n = g.cfg.QUIZ.bonusDraw * (g.speed || 1); k < n; k++) giveCard(g);
  addXp(g, (XP_QUIZ + g.meta.quizXp) * (g.speed || 1) / r);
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
