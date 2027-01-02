// 答題與自動補給。答題模式（cfg.STUDY）：題目一直擺在符咒上面，遊戲不停；答對符咒快一點好、主角補一記強攻，答錯只是看正解，沒有處罰。
// 出題：學生勾選的題型與錯題本（meta/learn.js）。答題結果記進 g.learnLog（娛樂模式不記）。
import { chargeBreak } from './boss.js?v=e5074199';
import { ELEMENTS } from '../data/spells.js?v=e5074199';
import { addCard, drawCard, upgradeCard } from './hand.js?v=e5074199';
import { addXp } from './picks.js?v=e5074199';
import { bonusShot } from './hero.js?v=e5074199';
import { dealDamage } from './damage.js?v=e5074199';
import { XP_QUIZ } from '../data/progression.js?v=e5074199';
import { chooseQuestion, logAnswer } from '../meta/learn.js?v=e5074199';

// 出題交給 meta/learn.js：學生勾選的題型＋錯題本（規格：筆記/學習系統規格-v1.md）
export function newQuiz(rng, learn = null) {
  const q = { recent: [], lockUntil: 0, correct: 0, wrong: 0, streak: 0, stars: 0, bursts: 0, got: [], cur: null, retry: false, maxStreak: 0, learn };
  q.cur = nextQuestion(q, rng);
  return q;
}

// 答錯的題目隔幾題再考一次（看過正解、還沒忘記的時候最學得起來），同一題一局最多回來兩次
const RETRY_GAP = 3;
function nextQuestion(q, rng) {
  q.asked = (q.asked | 0) + 1;
  const i = (q.back || []).findIndex((b) => q.asked >= b.at);
  if (i >= 0) { const b = q.back.splice(i, 1)[0], opts = rng.shuffle([...b.q.options]); return { ...b.q, options: opts, ans: opts.indexOf(b.q.right), review: true, again: (b.q.again | 0) + 1 }; }
  const cur = chooseQuestion(q.learn, rng, q.recent, q.tally);
  q.recent.push(cur.key);
  if (q.recent.length > 14) q.recent.shift();
  return cur;
}

// 補給：手牌沒滿就補一張，滿了改成讓最低階的牌升一階
function giveCard(g) { if (!drawCard(g)) upgradeCard(g); }

// 連對超載：每連對 5 題，補一張 3 階牌（連對 10 題以上補 4 階），4 秒內施放的第一張牌免費 +2 階
function overdrive(g) {
  const q = g.quiz, C = g.cfg.QUIZ;
  const lv = q.streak >= 10 ? 4 : 3;
  if (g.hand.length < g.cfg.HAND_MAX) addCard(g, g.rng.pick(ELEMENTS), g.rng.int(3), lv);
  else { upgradeCard(g); upgradeCard(g); }
  g.overUntil = g.t + C.overSecs;
  g.overFree = true;
  g.events.push({ type: 'overdrive', lv });
}

// 答對一題一顆星，答錯不扣；集滿就放大招：全場的怪都受傷、三張符咒馬上好。每個小朋友一場都放得到幾次（2027-01-01 Steve：答題要有成就感）
function starBurst(g) {
  const q = g.quiz, B = g.cfg.QUIZ.burst;
  q.stars = 0; q.bursts++; q.burst = true; for (const id of Object.keys(g.charms.cd)) g.charms.cd[id] = 0;
  g.starAt = g.t + B.fall * (g.speed || 1);                       // 星星先落下，砸中那一刻怪才倒（畫面在 render/charm-ui.js）
  g.starHold = g.starAt + 1.4 * (g.speed || 1); g.quiet = Math.max(g.quiet || 0, g.starHold);      // 砸完之前不換 Boss 蓄力、不跳升級卡、不結束這一局：這是答題最爽的一刻，要看得完
  g.events.push({ type: 'star_burst', secs: B.fall });
}
export function updateStars(g) {
  if (!g.starAt || g.t < g.starAt) return;
  const B = g.cfg.QUIZ.burst, src = g.src, on = g.enemies.filter((e) => !e.dead); g.starAt = 0;
  g.events.push({ type: 'star_land', at: on.map((e) => [e.x, e.id]) }); chargeBreak(g);                 // Boss 正在蓄力也會被打斷
  g.src = 'star'; for (const e of on) { if (!e.def.boss && e.x > g.cfg.ENTER_X) e.x = g.cfg.ENTER_X; dealDamage(g, e, e.maxHp * (e.def.boss ? B.boss : e.def.mini ? B.mini : B.mob)); } g.src = src;      // 正在走進來的也算：畫面上看得到卻沒倒，會以為大招沒用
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
  logAnswer(g.learnLog, q.cur, ok); q.done = true; q.doneAt = g.t; q.ok = ok; q.burst = false;
  ((q.tally ||= {})[q.cur.topic] ||= [0, 0])[ok ? 0 : 1]++;
  if (ok) {
    if (q.cur.again) q.redone = (q.redone | 0) + 1;
    q.correct++; q.streak++; q.maxStreak = Math.max(q.maxStreak, q.streak);
    const next = g.charms && Object.keys(g.charms.cd).filter((id) => g.charms.cd[id] > 0).sort((a, b) => g.charms.cd[a] - g.charms.cd[b])[0];      // 答對：最快要好的那張馬上好，其他也快 4 秒
    if (next) g.charms.cd[next] = Math.min(g.charms.cd[next], C.charmCut);
    if (g.charms) g.events.push({ type: 'quiz_ok', now: next, cut: C.charmCut, ids: Object.keys(g.charms.cd).filter((id) => g.charms.cd[id] > 0) });
    if (g.charms) for (const id of Object.keys(g.charms.cd)) if (g.charms.cd[id] > 0 && (g.charms.cd[id] -= C.charmCut) <= 0) { g.charms.cd[id] = 0; g.events.push({ type: 'charm_ready', id }); }
    q.got.push({ topic: q.cur.topic, stem: q.cur.stem, pic: q.cur.pic, right: q.cur.right, t: q.cur.t });
    bonusShot(g);
    if (g.charms) { if (++q.stars >= C.starNeed) starBurst(g); } else if (q.streak % C.overEvery === 0) overdrive(g);
  } else { q.wrong++; q.streak = 0; if ((q.cur.again | 0) < 2) (q.back ||= []).push({ q: q.cur, at: q.asked + RETRY_GAP }); }
  return ok;
}
// 換下一題（畫面給看完正解才叫）
export function nextQuiz(g) { const q = g.quiz; if (q.done) { q.done = false; q.cur = nextQuestion(q, g.rng); } return q.cur; }
