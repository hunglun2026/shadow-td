// 符石（2026-12-12）：六種元素各對應一項屬性，Lv1～5；打 Boss 掉落，三顆同級合成高一級；鑲在裝備的孔上。
// 加成只在該部位有穿裝備時生效。數值約是裝備的三分之一到一半，不搶裝備的位置（rpg 技能：衍生數值每次重算）
export const RUNE = {
  fire: { name: '烈火符石', stat: 'atkPct', per: 0.03, fmt: 'pct', desc: '攻擊力' },
  water: { name: '流水符石', stat: 'hpPct', per: 0.04, fmt: 'pct', desc: '最大血量' },
  earth: { name: '磐石符石', stat: 'def', per: 0.01, fmt: 'pct', desc: '減傷' },
  wind: { name: '疾風符石', stat: 'spd', per: 0.03, fmt: 'pct', desc: '射箭速度' },
  thunder: { name: '雷鳴符石', stat: 'crit', per: 0.01, fmt: 'pct', desc: '暴擊率' },
  wood: { name: '長春符石', stat: 'regen', per: 2, fmt: 'num', desc: '每波回血' },
};
export const RUNE_MAX = 5, RUNE_MERGE = 3;
export const RUNE_DROP = { mini: 0.3, big: 1 };          // 中型 Boss 30%、大 Boss 必掉一顆 Lv1
export const runeKey = (el, lv) => `${el}${lv}`;
export const parseRune = (k) => { const m = /^([a-z]+)(\d)$/.exec(k || ''); return m && RUNE[m[1]] ? { el: m[1], lv: +m[2] } : null; };
export const runeVal = (k) => { const r = parseRune(k); return r ? RUNE[r.el].per * r.lv : 0; };
export function runeText(k) {
  const r = parseRune(k);
  if (!r) return '';
  const d = RUNE[r.el], v = d.per * r.lv;
  return `${d.desc} +${d.fmt === 'pct' ? Math.round(v * 1000) / 10 + '%' : v}`;
}
