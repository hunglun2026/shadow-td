// 答題：答對額外補一張牌（時間補牌照常，所以答錯不會卡死）。
// 出題：先照乘法表由小到大依序（2×1、2×2…），之後從題庫隨機並避開最近問過的。
import { ELEMENTS } from '../data/spells.js?v=b6f9de92';
import { drawCard, upgradeCard } from './hand.js?v=b6f9de92';
import { gainEnergy } from './damage.js?v=b6f9de92';
import { addXp, onCorrect } from './buffs.js?v=b6f9de92';
import { XP_QUIZ } from '../data/progression.js?v=b6f9de92';
import { addCard } from './hand.js?v=b6f9de92';

const SEQ = [];
for (const t of [2, 3, 4, 5]) for (let m = 1; m <= 9; m++) SEQ.push([t, m]);

const key = (a, b) => Math.min(a, b) + 'x' + Math.max(a, b);

function build(a, b, rng) {
  const p = a * b;
  const cand = rng.shuffle([(a + 1) * b, (a - 1) * b, a * (b + 1), a * (b - 1), p + a, p - a, p + b, p - b, p + 10, p - 10]
    .filter((v, i, arr) => v > 0 && v !== p && arr.indexOf(v) === i));
  const wrong = cand.slice(0, 2);
  while (wrong.length < 2) {
    const v = p + rng.int(25) - 12;
    if (v > 0 && v !== p && !wrong.includes(v)) wrong.push(v);
  }
  const options = rng.shuffle([p, ...wrong]);
  return { a, b, stem: `${a} × ${b} = ?`, options, ans: options.indexOf(p), key: key(a, b) };
}

export function newQuiz(rng) {
  const q = { seqI: 0, recent: [], lockUntil: 0, correct: 0, wrong: 0, streak: 0, cur: null, retry: false, maxStreak: 0 };
  q.cur = nextQuestion(q, rng);
  return q;
}

function nextQuestion(q, rng) {
  let a, b;
  if (q.seqI < SEQ.length) {
    [a, b] = SEQ[q.seqI++];
  } else {
    do {
      a = 2 + rng.int(8);
      b = 1 + rng.int(9);
    } while (q.recent.includes(key(a, b)));
  }
  q.recent.push(key(a, b));
  if (q.recent.length > 14) q.recent.shift();
  return build(a, b, rng);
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

// 回傳 true 答對、false 答錯、null 還在鎖定中
export function answerQuiz(g, i) {
  const q = g.quiz, C = g.cfg.QUIZ;
  if (g.over || g.t < q.lockUntil) return null;
  const ok = i === q.cur.ans;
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
