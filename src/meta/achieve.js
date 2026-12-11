// 成就的進度與領取（純函式，Node 可測）。清單在 data/achievements.js；領過的記在 p.ach。
import { ACHIEVEMENTS, ACH_BY_ID } from '../data/achievements.js?v=fe0aa72a';

export function achList(p) {
  return ACHIEVEMENTS.map((a) => {
    const cur = Math.min(a.goal, a.cur(p) | 0);
    return { ...a, now: cur, done: cur >= a.goal, claimed: !!(p.ach && p.ach[a.id]) };
  });
}
export const claimable = (p) => achList(p).filter((a) => a.done && !a.claimed).length;

// 領取：達成而且還沒領過才給金幣，回傳拿到多少（0＝不能領）
export function claimAch(p, id) {
  const a = ACH_BY_ID[id];
  if (!a || (p.ach && p.ach[id]) || (a.cur(p) | 0) < a.goal) return 0;
  p.ach = p.ach || {};
  p.ach[id] = 1;
  p.ling += a.gold;
  return a.gold;
}

// 還原備份咒語時：咒語沒存成就，已經達成的一律當作領過，不能靠還原重領金幣
export function lockAch(p) {
  p.ach = p.ach || {};
  for (const a of ACHIEVEMENTS) if ((a.cur(p) | 0) >= a.goal) p.ach[a.id] = 1;
}
