// 裝備：4 個部位 x 每部位 4 件 = 16 件固定的裝備。重複拿到同一件就升一級（最高 5 級，不會變垃圾），也可以花靈玉強化。
// stat 是加成的欄位（在 meta/profile.js 的 derive 會套用），per 是每一級加多少。
export const GEAR_SLOTS = ['弓', '衣', '戒', '符'];
export const GEAR_MAX = 5;
export const GEAR_LV_NAME = ['未獲得', '凡品', '良品', '上品', '極品', '神品'];
export const GEAR_UP_COST = (lv) => 150 * lv;               // 目前 lv 升到 lv+1 要多少靈玉
export const GEAR_DUP_REFUND = 100;                         // 已經滿級又掉到：換成靈玉

const GEAR_SCALE = 1.2;                                      // 全部裝備的加成倍率（平衡用）
const G = (id, slot, name, stat, per, fmt, desc) => ({ id, slot, name, stat, per: per * GEAR_SCALE, fmt, desc });
export const GEAR = [
  G('w_atk', 0, '烈陽弓', 'atkPct', 0.06, 'pct', '攻擊力提高'),
  G('w_spd', 0, '疾風弓', 'spd', 0.05, 'pct', '射箭速度提高'),
  G('w_crit', 0, '鷹眼弓', 'crit', 0.03, 'pct', '暴擊率提高'),
  G('w_cdmg', 0, '穿雲弓', 'cdmg', 0.08, 'pct', '暴擊傷害提高'),
  G('a_hp', 1, '鐵甲', 'hpPct', 0.08, 'pct', '最大血量提高'),
  G('a_def', 1, '皮甲', 'def', 0.015, 'pct', '受到的傷害減少'),
  G('a_regen', 1, '羽衣', 'regen', 1.5, 'num', '每波開始回復血量'),
  G('a_shield', 1, '金鐘罩', 'shield', 6, 'num', '每 3 波自動獲得護盾'),
  G('r_xp', 2, '經驗戒', 'xpPct', 0.06, 'pct', '局內經驗獲得提高（升級更快）'),
  G('r_quiz', 2, '智慧戒', 'quizXp', 0.5, 'num', '每答對一題多拿經驗'),
  G('r_ling', 2, '靈玉戒', 'lingPct', 0.05, 'pct', '結算靈玉提高'),
  G('r_draw', 2, '靈巧戒', 'drawSpd', 0.04, 'pct', '自動補牌更快'),
  G('c_skill', 3, '靈符', 'skillDmg', 0.06, 'pct', '自動技能傷害提高'),
  G('c_cdr', 3, '疾符', 'cdr', 0.03, 'pct', '自動技能冷卻縮短'),
  G('c_start', 3, '護符', 'startShield', 8, 'num', '開局就有護盾'),
  G('c_drop', 3, '福符', 'shardPct', 0.08, 'pct', '打怪掉符片的機率提高'),
];
export const GEAR_BY_SLOT = GEAR_SLOTS.map((_, s) => GEAR.filter((g) => g.slot === s));
export const fmtStat = (g, v) => (g.fmt === 'pct' ? `${Math.round(v * 1000) / 10}%` : String(Math.round(v * 10) / 10));
