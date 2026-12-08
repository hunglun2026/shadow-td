// 裝備：4 個部位各 1 件，共 4 件（弓、衣、戒、符）。打 Boss 會掉。
// 強化像《天堂》：+0 到安定值（+9）一定成功；從 +9 往上每次強化有失敗機率，失敗就爆炸，裝備永久消失（再掉到的從 +0 重來）。最高 +99。
// 存檔裡 gear.lv[id] 存「強化值 + 1」（0 代表沒有這件），所以 lv 1 = +0，lv 100 = +99。
// stat 是加成的欄位（在 meta/profile.js 的 derive 會套用），per 是 +0 時的加成。
export const GEAR_SLOTS = ['弓', '衣', '戒', '符'];
export const GEAR_SAFE = 9;                                  // 安定值：到這裡以前強化一定成功
export const GEAR_MAX_PLUS = 99;
export const GEAR_MAX = GEAR_MAX_PLUS + 1;                   // lv 的上限
export const GEAR_DUP_REFUND = 100;                          // 重複掉落又不能加級時：換成靈玉
export const plusOf = (lv) => lv - 1;
export const gearName = (lv) => (lv > 0 ? `+${plusOf(lv)}` : '未獲得');
// 強化費用（目前 +n 要升到 +n+1 要多少靈玉）
export const GEAR_UP_COST = (plus) => 100 + 50 * plus;
// 從 +n 強化的成功率：安定值以內 100%，之後每級掉 1.2%，最低 8%
export const successRate = (plus) => (plus < GEAR_SAFE ? 1 : Math.max(0.08, 0.85 - 0.012 * (plus - GEAR_SAFE)));
// 加成倍率：安定值以內每級 +0.8 倍（+9 約 8 倍），超過後增速變慢，+99 約 26 倍
export const gearEff = (lv) => {
  if (lv <= 0) return 0;
  const n = plusOf(lv);
  return n <= GEAR_SAFE ? 1 + 0.8 * n : 1 + 0.8 * GEAR_SAFE + 0.5 * (n - GEAR_SAFE) ** 0.8;
};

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
