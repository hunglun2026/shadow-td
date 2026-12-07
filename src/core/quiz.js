// 答題：答對額外補一張牌（時間補牌照常，所以答錯不會卡死）。
// 出題：先照乘法表由小到大依序（2×1、2×2…），之後從題庫隨機並避開最近問過的。
import { ELEMENTS } from '../data/spells.js?v=c0587c82';
import { drawCard, upgradeCard } from './hand.js?v=c0587c82';
import { gainEnergy } from './damage.js?v=c0587c82';
import { addXp, onCorrect } from './buffs.js?v=c0587c82';

const SEQ = [];
for (const t of [2, 3, 4, 5]) for (let m = 1; m <= 9; m++) SEQ.push([t, m]);

const key = (a, b) => Math.min(a, b) + 'x' + Math.max(a, b);

function build(a, b, rng) {
  const p = a * b;
  const cand = rng.shuffle([(a + 1) * b, (a - 1) * b, a * (b + 1), a * (b - 1), p + a, p - a, p + b, p - b, p + 10, p - 10]
    .filter((v, i, arr) => v > 0 && v !== p && arr.indexOf(v) === i));
  const wrong = cand.slice(0, 3);
  while (wrong.length < 3) {
    const v = p + rng.int(25) - 12;
    if (v > 0 && v !== p && !wrong.includes(v)) wrong.push(v);
  }
  const options = rng.shuffle([p, ...wrong]);
  return { a, b, stem: `${a} × ${b} = ?`, options, ans: options.indexOf(p), key: key(a, b) };
}

export function newQuiz(rng) {
  const q = { seqI: 0, recent: [], lockUntil: 0, correct: 0, wrong: 0, streak: 0, cur: null };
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

// 答對的獎勵（Steve 2026-12-07 提議：答題的牌不要有上限，或改成升級）：
// 答題得到的牌可以超出時間補牌的上限（8 張），到軟上限（12 張）為止；再多就改升一張牌一級，升到頂才給符能。
function rewardCorrect(g) {
  const q = g.cfg.QUIZ;
  if (g.hand.length < g.mods.handCap + (q.softCap - g.cfg.HAND_MAX)) { drawCard(g, true); return; }
  if (q.mode !== 'energy' && upgradeCard(g)) return;
  gainEnergy(g, g.rng.pick(ELEMENTS), 1);
}

// 回傳 true 答對、false 答錯、null 還在鎖定中
export function answerQuiz(g, i) {
  const q = g.quiz;
  if (g.over || g.t < q.lockUntil) return null;
  const ok = i === q.cur.ans;
  if (ok) {
    q.correct++;
    q.streak++;
    const n = g.cfg.QUIZ.bonusDraw + (g.mods.third && q.correct % 3 === 0 ? 1 : 0);
    for (let k = 0; k < n; k++) rewardCorrect(g);
    addXp(g, 1);
    onCorrect(g);
  } else {
    q.wrong++;
    q.streak = 0;
    q.lockUntil = g.t + g.cfg.QUIZ.lock;
  }
  g.events.push({ type: 'quiz', ok });
  q.cur = nextQuestion(q, g.rng);
  return ok;
}
