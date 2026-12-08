// 裝備：4 個部位各 1 件，共 4 件（弓、衣、戒、符）。打 Boss 會掉，重複拿到就升一級（最高 8 級），也可以花靈玉強化。
// stat 是加成的欄位（在 meta/profile.js 的 derive 會套用），per 是每一級加多少。
export const GEAR_SLOTS = ['弓', '衣', '戒', '符'];
export const GEAR_MAX = 8;
export const GEAR_LV_NAME = ['未獲得', '一級', '二級', '三級', '四級', '五級', '六級', '七級', '滿級'];
export const GEAR_UP_COST = (lv) => 150 * lv;               // 目前 lv 升到 lv+1 要多少靈玉
export const GEAR_DUP_REFUND = 100;                         // 已經滿級又掉到：換成靈玉

const GEAR_SCALE = 1.2;                                      // 全部裝備的加成倍率（平衡用）
const G = (id, slot, name, stat, per, fmt, desc) => ({ id, slot, name, stat, per: per * GEAR_SCALE, fmt, desc });
export const GEAR = [
  G('w_atk', 0, '烈陽弓', 'atkPct', 0.06, 'pct', '攻擊力提高'),
  G('a_hp', 1, '鐵甲', 'hpPct', 0.08, 'pct', '最大血量提高'),
  G('r_xp', 2, '經驗戒', 'xpPct', 0.06, 'pct', '局內經驗獲得提高（升級更快）'),
  G('c_skill', 3, '靈符', 'skillDmg', 0.06, 'pct', '自動技能傷害提高'),
];
export const GEAR_BY_SLOT = GEAR_SLOTS.map((_, s) => GEAR.filter((g) => g.slot === s));
export const fmtStat = (g, v) => (g.fmt === 'pct' ? `${Math.round(v * 1000) / 10}%` : String(Math.round(v * 10) / 10));
