// 已經取消的東西（2026-12-31 簡化：永久累積只剩等級與裝備），只為了讀舊存檔、舊備份咒語，並換成金幣還給玩家。
// 順序不能改：v8、v9 備份咒語是照這個順序存每種強化的層數（修為 cultivate 另外存）。
export const LEGACY_BUFFS = ['multi_shot', 'pierce_arrow', 'blast_arrow', 'spd_up', 'arrow_up', 'crit_up', 'fire_arrow', 'ice_arrow', 'thunder_arrow', 'poison_arrow',
  'tornado_skill', 'bolt_skill', 'ice_skill', 'meteor_skill', 'thorn_skill', 'rock_skill', 'iron_wall', 'vamp', 'hp_up', 'wave_shield', 'haste', 'shield_correct', 'pierce',
  't_wide', 't_long', 't_stun', 'b_more', 'b_para', 'b_chain', 'i_wide', 'i_long', 'i_shatter', 'm_more', 'm_burn', 'h_wide', 'h_heal', 'r_push', 'r_stun'];
export const REFUND = { layer: 800, book: 1500, superBook: 10000 };      // 每一層強化、每一級技能或每一本技能書、每一本超級魔法書換多少金幣

// 舊的強化與技能書換成金幣，回傳換了多少。換完欄位清空，所以重跑一次結果一樣
export function retireSkills(p) {
  const sum = (o) => Object.values(o && typeof o === 'object' ? o : {}).reduce((a, n) => a + Math.max(0, n | 0), 0);
  const sk = p.sk && typeof p.sk === 'object' ? p.sk : {}, { doom = 0, ...lv } = sk.lv || {};
  const gold = (sum(p.buffs) + Math.max(0, p.picks | 0)) * REFUND.layer + (sum(lv) + sum(sk.bag)) * REFUND.book + (Math.max(0, doom | 0) + Math.max(0, sk.sup | 0)) * REFUND.superBook;
  p.buffs = {}; p.picks = 0; delete p.sk;
  if (gold) { p.ling += gold; p.refund = (p.refund | 0) + gold; }          // refund：首頁要告訴玩家一次，看過就清掉
  return gold;
}
