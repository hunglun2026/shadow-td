// 裝備：4 個部位各 1 件，共 4 件（弓、衣、戒、符）。打 Boss 會掉。
// 強化像《天堂》：+0 到安定值（+9）一定成功；從 +9 往上每次強化有失敗機率，失敗就爆炸，裝備永久消失（再掉到的從 +0 重來）。最高 +99。
// 存檔裡 gear.lv[id] 存「強化值 + 1」（0 代表沒有這件），所以 lv 1 = +0，lv 100 = +99。
// stat 是加成的欄位（在 meta/profile.js 的 derive 會套用），per 是 +0 時的加成。
export const GEAR_SLOTS = ['弓', '衣', '戒', '符', '冠'];      // 2026-12-17 Steve：5 個欄位就夠，不分稀有度，強度靠強化 +1、+2、+3
export const GEAR_SAFE = 9;                                  // 安定值：到這裡以前強化一定成功
export const GEAR_MAX_PLUS = 99;
export const GEAR_MAX = GEAR_MAX_PLUS + 1;                   // lv 的上限
export const GEAR_DUP_REFUND = 100;                          // 重複掉落又不能加級時：換成金幣
export const plusOf = (lv) => lv - 1;
export const gearName = (lv) => (lv > 0 ? `+${plusOf(lv)}` : '未獲得');
// 強化費用（目前 +n 要升到 +n+1 要多少金幣）
export const GEAR_UP_COST = (plus) => (plus < GEAR_SAFE ? 100 + 50 * plus : 3000 + 1500 * (plus - GEAR_SAFE));   // 安定值內很便宜；+9 起每賭一次要幾千到幾萬（金幣不然會一直堆著沒地方花）
// 從 +n 強化的成功率：安定值以內 100%；+9 起 80%，每級降 1.8%，最低 3%。
// 連續賭到 +12 約 48%、+15 約 18%、+20 約 2%、+25 約 0.1%，+50 以上實際上摸不到（+99 是象徵性的上限）
export const SCROLL_BONUS = 0.15;                           // 幸運卷軸：這次強化成功率 +15%（失敗還是會爆炸）
export const successRate = (plus, scroll = false) => (scroll && plus >= GEAR_SAFE ? Math.min(0.95, base_(plus) + SCROLL_BONUS) : base_(plus));
const base_ = (plus) => (plus < GEAR_SAFE ? 1 : Math.max(0.03, 0.8 - 0.018 * (plus - GEAR_SAFE)));
// 加成倍率（乘上裝備的 per）：+0 是 1 倍，到 +9 每級 +1（+9 = 10 倍）；+10 到 +25 每級 +2.5（賭贏很有感）；+25 以後每級 +3
export const gearEff = (lv) => {
  if (lv <= 0) return 0;
  const n = plusOf(lv);
  if (n <= GEAR_SAFE) return 1 + n;
  const base = 1 + GEAR_SAFE;
  if (n <= 25) return base + 2.5 * (n - GEAR_SAFE);
  return base + 2.5 * (25 - GEAR_SAFE) + 3 * (n - 25);
};
// 品階（名稱與顏色）：讓玩家一眼看出強度
export const GEAR_TIERS = [
  { from: 0, name: '普通', color: '#8d86a0' }, { from: 4, name: '精良', color: '#3fb86a' }, { from: 7, name: '稀有', color: '#3b82f6' },
  { from: 9, name: '安定', color: '#8a6bd8' }, { from: 10, name: '傳說', color: '#e0a21a' }, { from: 15, name: '神話', color: '#e0445a' }, { from: 20, name: '究極', color: '#ff2fa0' },
];
export const gearTier = (lv) => [...GEAR_TIERS].reverse().find((t) => plusOf(lv) >= t.from) || GEAR_TIERS[0];

const GEAR_SCALE = 1.2;                                      // 全部裝備的加成倍率（平衡用）
const G = (id, slot, name, stat, per, fmt, desc) => ({ id, slot, name, stat, per: per * GEAR_SCALE, fmt, desc });
export const GEAR = [
  G('w_atk', 0, '烈陽弓', 'atkPct', 0.06, 'pct', '攻擊力提高'),
  G('a_hp', 1, '鐵甲', 'hpPct', 0.08, 'pct', '最大血量提高'),
  G('r_xp', 2, '經驗戒', 'xpPct', 0.06, 'pct', '局內經驗獲得提高（升級更快）'),
  G('c_skill', 3, '靈符', 'skillDmg', 0.06, 'pct', '自動技能傷害提高'),
  G('h_cdr', 4, '法冠', 'cdr', 0.012, 'pct', '自動技能冷卻縮短（所有來源合計最多縮短 50%）'),
];
export const GEAR_BY_SLOT = GEAR_SLOTS.map((_, s) => GEAR.filter((g) => g.slot === s));
export const fmtStat = (g, v) => (g.fmt === 'pct' ? `${Math.round(v * 1000) / 10}%` : String(Math.round(v * 10) / 10));
