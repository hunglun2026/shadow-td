// 圖示對照（美術 v2）：強化、技能、天書、裝備各用哪張 assets/art 圖。戰場（Phaser）與 DOM 畫面共用。
// 圖還沒生出來時 hasArt 回 false，畫面各自退回原本的字或色塊。
import { ART, ART_V } from '../../assets/art/list.js?v=b3d2d25b';

const HAS = new Set(ART);
export const hasArt = (k) => HAS.has(k);
export const artUrl = (k) => `assets/art/${k}.webp?v=${ART_V}`;

// 強化 → 圖示：自動技能（學習用的那張）用自己的技能圖，其他依種類
export function iconOfBuff(b) {
  if (!b) return '';
  if (b.skill) return 'sk_' + b.skill;
  if (b.max === Infinity) return 'grp_cult';
  if (b.cat === 'arrow') return 'grp_arrow';
  if (b.cat === 'def') return 'grp_def';
  if (b.cat === 'quiz') return 'grp_quiz';
  return 'grp_ench';                                  // 火冰雷毒箭
}
export const GROUP_ICON = { arrow: 'grp_arrow', ench: 'grp_ench', def: 'grp_def', quiz: 'grp_quiz', cult: 'grp_cult' };
export const TIANSHU_ICON = { sword: 'ts_sword', quake: 'ts_quake' };
export const GEAR_ICON = ['g_bow', 'g_armor', 'g_ring', 'g_talisman', 'g_crown'];   // 依裝備部位 0～3
