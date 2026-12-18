// 每日任務與連續簽到（2026-12-17 對標 Prodigy 的 Treasure Track、Survivor.io 的每日活動）。純函式，不碰 DOM、不讀時鐘（日期由呼叫端傳）。
// 存檔欄位 p.quest：{ day, prog:{kills,waves,clear,streak}, done:[已領的任務 id], login:{ last, n, claimed } }
// 每天從任務池依日期挑 3 個（不要每天都一樣）；進度跨局累計，打完自動記；領獎要按鈕（有「領到了」的感覺）。簽到連續天數斷一天就從 1 重來。
import { dateNum } from '../data/daily.js?v=e5123c5f';

export const QUEST_POOL = [
  { id: 'kills80', stat: 'kills', need: 80, name: '擊敗 80 隻怪', ling: 1500 },
  { id: 'kills200', stat: 'kills', need: 200, name: '擊敗 200 隻怪', ling: 2500 },
  { id: 'waves20', stat: 'waves', need: 20, name: '總共撐過 20 波', ling: 1500 },
  { id: 'clear1', stat: 'clear', need: 1, name: '通關 1 關', ling: 2000 },
  { id: 'clear2', stat: 'clear', need: 2, name: '通關 2 關', ling: 3000 },
  { id: 'streak10', stat: 'streak', need: 10, name: '一口氣連殺 10 隻', ling: 1500 },
  { id: 'streak20', stat: 'streak', need: 20, name: '一口氣連殺 20 隻', ling: 2500 },
];
export const ALL_DONE_BONUS = 3000;                            // 三個都領了再多一份
export const LOGIN_REWARD = [1000, 1200, 1500, 2000, 2500, 3000, 6000];   // 連續第 1~7 天簽到；第 7 天大獎，之後從頭

const STATS = ['kills', 'waves', 'clear', 'streak'];
const dayBefore = (d) => { const [y, m, dd] = d.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, dd)); t.setUTCDate(t.getUTCDate() - 1); return t.toISOString().slice(0, 10); };

// 今天的 3 個任務：連殺、擊殺、通關三種各挑一個（難度也隨日期輪換）
export function questsOf(day) {
  const n = dateNum(day), out = [];
  const by = (stat) => QUEST_POOL.filter((q) => q.stat === stat);
  const kinds = [['kills'], n % 2 ? ['clear'] : ['waves', 'streak'], ['streak', 'clear', 'waves']];          // 三個任務各是不同種類（同一天不會出現兩個「通關」）
  for (const [i, opts] of kinds.entries()) {
    const stat = opts.find((s, j) => !out.some((q) => q.stat === s) && (j + n + i) % opts.length === 0) || opts.find((s) => !out.some((q) => q.stat === s));
    if (stat) out.push(by(stat)[(Math.floor(n / (i + 1)) + i) % by(stat).length]);
  }
  return out;
}

export const newQuest = () => ({ day: '', prog: { kills: 0, waves: 0, clear: 0, streak: 0 }, done: [], login: { last: '', n: 0, claimed: '' } });
export function normQuest(q) {
  const base = newQuest();
  if (!q || typeof q !== 'object') return base;
  const prog = { ...base.prog }; for (const k of STATS) prog[k] = Math.max(0, (q.prog && q.prog[k]) | 0);
  const lg = q.login || {};
  return { day: typeof q.day === 'string' ? q.day : '', prog, done: Array.isArray(q.done) ? q.done.filter((x) => typeof x === 'string') : [],
    login: { last: typeof lg.last === 'string' ? lg.last : '', n: Math.max(0, Math.min(7, lg.n | 0)), claimed: typeof lg.claimed === 'string' ? lg.claimed : '' } };
}
// 換日：進度與已領清零（簽到另外記）
function rollover(p, today) {
  p.quest = normQuest(p.quest);
  if (p.quest.day !== today) { const l = p.quest.login; p.quest = { ...newQuest(), login: l, day: today }; }
  return p.quest;
}

// 打完一局：把這局的成績加進今天的進度。run：{ kills, waves(這局撐過幾波), won, streak }；每日挑戰也算
export function trackQuests(p, run, today) {
  const q = rollover(p, today);
  q.prog.kills += Math.max(0, run.kills | 0);
  q.prog.waves += Math.max(0, run.waves | 0);
  if (run.won) q.prog.clear += 1;
  q.prog.streak = Math.max(q.prog.streak, run.streak | 0);
}

// 今天任務的狀態：[{ ...任務, have, done(達成), got(已領) }]
export function questState(p, today) {
  const q = rollover(p, today);
  return questsOf(today).map((t) => ({ ...t, have: Math.min(t.need, q.prog[t.stat]), done: q.prog[t.stat] >= t.need, got: q.done.includes(t.id) }));
}
export function claimQuest(p, id, today) {
  const t = questState(p, today).find((x) => x.id === id);
  if (!t || !t.done || t.got) return 0;
  p.quest.done.push(id);
  let gain = t.ling;
  if (questState(p, today).every((x) => x.got)) gain += ALL_DONE_BONUS;
  p.ling += gain;
  return gain;
}
export const questClaimable = (p, today) => questState(p, today).some((t) => t.done && !t.got);

// 簽到：今天簽了沒、連續第幾天。斷一天重來
export function loginState(p, today) {
  const q = rollover(p, today), l = q.login;
  const signed = l.claimed === today;
  const next = signed ? l.n : l.last === dayBefore(today) ? (l.n >= 7 ? 1 : l.n + 1) : 1;      // 今天簽會是連續第幾天
  return { signed, streak: signed ? l.n : next - 1, next };
}
export function claimLogin(p, today) {
  const q = rollover(p, today), l = q.login;
  if (l.claimed === today) return 0;
  const n = l.last === dayBefore(today) ? (l.n >= 7 ? 1 : l.n + 1) : 1;
  l.last = today; l.n = n; l.claimed = today;
  const gain = LOGIN_REWARD[n - 1];
  p.ling += gain;
  return gain;
}
