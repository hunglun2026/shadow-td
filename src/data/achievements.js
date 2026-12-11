// 成就（2026-12-12）：學習與遊戲兩類，達成後到成就頁按「領取」拿金幣。只讀存檔裡已有的數字，不改規則。
// cur(p) 回傳目前進度，goal 是目標；達成＝cur >= goal。領過的記在 p.ach[id] = 1。
import { plusOf } from './gear.js?v=92f4a881';

const total = (o) => Object.values(o || {}).reduce((a, v) => a + (Array.isArray(v) ? v[0] : 0), 0);   // 學習紀錄裡答對總數
function bestDays(days = {}) {                                // 最長連續練習天數
  const ds = Object.keys(days).filter((d) => days[d] > 0).sort();
  let best = 0, run = 0, prev = null;
  for (const d of ds) {
    const t = Date.parse(d + 'T00:00:00Z');
    run = prev !== null && t - prev === 864e5 ? run + 1 : 1;
    best = Math.max(best, run); prev = t;
  }
  return best;
}
const stars3 = (p) => Object.values(p.stars || {}).filter((s) => s >= 3).length;
const maxPlus = (p) => Math.max(0, ...(p.gear ? p.gear.lv.map((lv) => (lv > 0 ? plusOf(lv) : 0)) : [0]));

const A = (id, cat, name, desc, goal, cur, gold) => ({ id, cat, name, desc, goal, cur, gold });
export const ACHIEVEMENTS = [
  A('q50', 'learn', '小小學者', '答題模式累計答對 50 題', 50, (p) => total(p.learn && p.learn.t), 500),
  A('q300', 'learn', '算術高手', '累計答對 300 題', 300, (p) => total(p.learn && p.learn.t), 2000),
  A('q1000', 'learn', '千題達人', '累計答對 1000 題', 1000, (p) => total(p.learn && p.learn.t), 8000),
  A('q5000', 'learn', '算術宗師', '累計答對 5000 題', 5000, (p) => total(p.learn && p.learn.t), 40000),
  A('s10', 'learn', '連對十題', '一局裡連續答對 10 題', 10, (p) => p.bestStreak | 0, 800),
  A('s30', 'learn', '專注力滿分', '一局裡連續答對 30 題', 30, (p) => p.bestStreak | 0, 5000),
  A('fix5', 'learn', '錯題剋星', '錯題本裡的題目畢業 5 題', 5, (p) => p.fixed | 0, 1500),
  A('fix30', 'learn', '越錯越強', '錯題本裡的題目畢業 30 題', 30, (p) => p.fixed | 0, 8000),
  A('topic3', 'learn', '多元練習', '練過 3 種題型', 3, (p) => Object.keys((p.learn && p.learn.t) || {}).length, 1000),
  A('day3', 'learn', '三天不間斷', '連續 3 天都有答題', 3, (p) => bestDays(p.learn && p.learn.days), 1500),
  A('day7', 'learn', '一週好習慣', '連續 7 天都有答題', 7, (p) => bestDays(p.learn && p.learn.days), 6000),
  A('c1', 'play', '初次守護', '通過第 1 關', 1, (p) => Math.max(p.cleared, p.funCleared | 0), 200),
  A('c10', 'play', '村子的英雄', '通過第 10 關', 10, (p) => Math.max(p.cleared, p.funCleared | 0), 2000),
  A('c30', 'play', '鎮守一方', '通過第 30 關', 30, (p) => Math.max(p.cleared, p.funCleared | 0), 10000),
  A('c60', 'play', '守護者傳說', '通過第 60 關', 60, (p) => Math.max(p.cleared, p.funCleared | 0), 30000),
  A('c100', 'play', '百關守護', '通過第 100 關', 100, (p) => Math.max(p.cleared, p.funCleared | 0), 80000),
  A('c200', 'play', '全破', '通過第 200 關', 200, (p) => Math.max(p.cleared, p.funCleared | 0), 300000),
  A('lv20', 'play', '修行有成', '人物等級 20', 20, (p) => p.lv | 0, 1000),
  A('lv60', 'play', '身經百戰', '人物等級 60', 60, (p) => p.lv | 0, 6000),
  A('lv120', 'play', '一代宗師', '人物等級 120', 120, (p) => p.lv | 0, 30000),
  A('star5', 'play', '完美守護', '5 個關卡拿到三星', 5, stars3, 2000),
  A('star30', 'play', '星星收藏家', '30 個關卡拿到三星', 30, stars3, 15000),
  A('boss10', 'play', 'Boss 獵人', '累計打倒 10 隻 Boss（含中型）', 10, (p) => p.bosses | 0, 1500),
  A('boss100', 'play', 'Boss 剋星', '累計打倒 100 隻 Boss', 100, (p) => p.bosses | 0, 15000),
  A('gear10', 'play', '傳說裝備', '任一件裝備強化到 +10', 10, maxPlus, 5000),
  A('cult10', 'play', '修為精進', '修為累積 10 層', 10, (p) => (p.buffs && p.buffs.cultivate) | 0, 5000),
];
export const ACH_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
