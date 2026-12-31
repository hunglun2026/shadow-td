// 局內 buff 池（累積答對 12 題三選一，或打倒 Boss）。全部強化「主角」，整局永久疊加。效果在 core/buffs.js、core/hero.js。
// rarity 0 常見／1 稀有／2 傳說；max 最多疊幾層；short 是畫面上的大標題。
export const BUFFS = [
  { id: 'multi_shot', name: '連珠箭', short: '每次多射一支箭', cat: 'arrow', rarity: 1, max: 4, evo: 4, evoName: '破軍大箭', desc: '主角每次射擊多射 1 支箭，優先打不同的怪；疊滿 4 層（一次 5 支）進化成破軍大箭：一支大箭射穿前面 5 隻怪' },
  { id: 'pierce_arrow', name: '穿透箭', short: '箭會射穿後面的怪', cat: 'arrow', rarity: 1, max: 3, desc: '每層讓箭多穿透 1 隻怪，傷害 60%' },
  { id: 'blast_arrow', name: '爆裂箭', short: '箭會爆炸', cat: 'arrow', rarity: 2, max: 2, desc: '每射 5 次（2 層時每 3 次），目標爆炸傷害周圍的怪' },
  { id: 'spd_up', name: '疾風', short: '射箭變更快', cat: 'arrow', rarity: 0, max: 4, desc: '射箭速度 +25%' },
  { id: 'arrow_up', name: '強弓硬弩', short: '箭的傷害變高', cat: 'arrow', rarity: 0, max: 4, desc: '箭的傷害 +30%' },
  { id: 'crit_up', name: '鷹眼', short: '更容易暴擊', cat: 'arrow', rarity: 0, max: 3, desc: '暴擊率 +8%，暴擊傷害 +20%（箭和符咒都有效）' },
  { id: 'fire_arrow', name: '火焰箭', short: '箭會燃燒', cat: 'fire', rarity: 1, max: 1, desc: '箭帶火：點燃怪，打到凍住的怪會融化' },
  { id: 'ice_arrow', name: '寒冰箭', short: '箭會弄濕和冰凍', cat: 'water', rarity: 1, max: 1, desc: '箭帶水：弄濕怪（雷會感電），12% 機率凍住 1 秒' },
  { id: 'thunder_arrow', name: '雷電箭', short: '箭會連鎖閃電', cat: 'thunder', rarity: 1, max: 1, desc: '箭帶雷：電到旁邊一隻怪；打到濕的怪會感電' },
  { id: 'poison_arrow', name: '毒藤箭', short: '箭會讓怪中毒', cat: 'wood', rarity: 1, max: 1, desc: '箭帶木：怪中毒，再被火打會毒爆' },
  { id: 'tornado_skill', name: '龍捲風', short: '自動召喚龍捲風', cat: 'wind', rarity: 1, max: 5, skill: 'tornado', book: 0, learn: true, desc: '主角每 7 秒在怪最多的地方召喚龍捲風，吸住怪並持續傷害；再拿一次升一級，冷卻變短；Lv5 進化成「天柱風暴」' },
  { id: 'bolt_skill', name: '落雷', short: '自動從天劈雷', cat: 'thunder', rarity: 1, max: 5, skill: 'bolt', book: 0, learn: true, desc: '每 5 秒劈下 3 道雷打隨機的怪（濕的怪會感電）；再拿一次多一道雷、傷害更高；Lv5 進化成「雷柱」' },
  { id: 'ice_skill', name: '冰柱', short: '自動砸下冰柱', cat: 'water', rarity: 1, max: 5, skill: 'ice', book: 0, learn: true, desc: '每 8 秒在怪群上砸冰柱，傷害並凍住範圍內的怪，同時弄濕牠們；再拿一次凍更久；Lv5 進化成「冰川」' },
  { id: 'meteor_skill', name: '流星火雨', short: '自動落下火球', cat: 'fire', rarity: 1, max: 5, skill: 'meteor', book: 0, learn: true, desc: '每 9 秒落下幾顆火球，小範圍爆炸；再拿一次火球更多、傷害更高；Lv5 進化成「天火隕石」' },
  { id: 'thorn_skill', name: '荊棘叢', short: '腳下長出荊棘', cat: 'wood', rarity: 1, max: 5, skill: 'thorn', book: 0, learn: true, desc: '每 10 秒在最靠近的怪腳下長出荊棘，讓怪變慢、中毒；再拿一次持續更久；Lv5 進化成「巨藤」' },
  { id: 'rock_skill', name: '巨岩', short: '砸下大石頭', cat: 'earth', rarity: 1, max: 5, skill: 'rock', book: 0, learn: true, desc: '每 11 秒用巨岩砸怪群，高傷害、擊退、暈眩；再拿一次傷害更高；Lv5 進化成「崩山巨岩」' },
  { id: 'iron_wall', name: '鐵壁', short: '受到的傷害變少', cat: 'def', rarity: 0, max: 3, desc: '受到的傷害 -8%' },
  { id: 'vamp', name: '嗜血', short: '打倒怪會回血', cat: 'def', rarity: 0, max: 3, desc: '每打倒一隻怪回復 2 點血' },
  { id: 'hp_up', name: '強健體魄', short: '血量上限變高', cat: 'def', rarity: 0, max: 3, desc: '最大血量 +20%，並立刻回復那些血' },
  { id: 'wave_shield', name: '金鐘護體', short: '每波自動加護盾', cat: 'def', rarity: 0, max: 2, desc: '立刻回血 25，之後每波開始加 15 護盾' },
  { id: 'haste', name: '文武雙全', short: '答對後射得更快', cat: 'quiz', rarity: 1, max: 2, desc: '答對後 4 秒內，主角射箭速度 +40%' },
  { id: 'shield_correct', name: '以智化盾', short: '答對就加護盾', cat: 'quiz', rarity: 0, max: 3, desc: '每答對 1 題，主角護盾 +5（最多 80）' },
  { id: 'pierce', name: '一箭雙鵰', short: '答對射出穿透箭', cat: 'quiz', rarity: 1, max: 2, desc: '答對時射出一支大箭，打最近的 3 隻怪（每層多 3 隻），各 160% 傷害' },
];
// 技能分支：要先學會該技能，且技能書等級達到 book 才會出現在三選一
const BR = (id, skill, book, cat, name, short, desc) => ({ id, name, short, cat, rarity: book >= 9 ? 2 : book >= 5 ? 1 : 0, max: 1, desc, skill, book });
BUFFS.push(
  BR('t_wide', 'tornado', 1, 'wind', '大龍捲', '龍捲風範圍變大', '龍捲風範圍 +40%，吸到更多怪'),
  BR('t_long', 'tornado', 5, 'wind', '雙龍捲', '一次召喚兩個龍捲風', '每次召喚兩個龍捲風，第二個出現在另一群怪身上'),
  BR('t_stun', 'tornado', 9, 'wind', '暈眩風暴', '龍捲風暈眩怪、傷害變高', '被吸住的怪持續暈眩，龍捲風傷害 +50%'),
  BR('b_more', 'bolt', 1, 'thunder', '雷群', '一次多劈三道雷', '落雷多 3 道'),
  BR('b_para', 'bolt', 5, 'thunder', '麻痺雷', '雷會麻痺怪、傷害變高', '被劈中的怪麻痺 1.5 秒，落雷傷害 +25%'),
  BR('b_chain', 'bolt', 9, 'thunder', '連鎖雷', '每道雷會連鎖到旁邊', '每道落雷再電到附近 3 隻怪，各 80% 傷害'),
  BR('i_wide', 'ice', 1, 'water', '大冰柱', '冰柱範圍變大', '冰柱範圍 +50%'),
  BR('i_long', 'ice', 5, 'water', '冰原', '冰柱砸下留下冰面', '冰柱砸下後留下 5 秒冰原，裡面的怪變慢一半並持續受傷'),
  BR('i_shatter', 'ice', 9, 'water', '碎冰擊', '打碎凍住的怪會四濺', '冰柱對已凍住的怪傷害 x2.5，碎冰再傷害旁邊的怪'),
);
// 火、木、土三個技能的分支：學會就能出現（book -1 代表不需要技能書）
BUFFS.push(
  BR('m_more', 'meteor', -1, 'fire', '密集火雨', '多落兩顆火球', '流星火雨多 2 顆'),
  BR('m_burn', 'meteor', -1, 'fire', '焦土', '砸下留下火海', '火球砸下後燃燒 3 秒'),
  BR('h_wide', 'thorn', -1, 'wood', '蔓延', '荊棘範圍變大', '荊棘叢範圍 +50%'),
  BR('h_heal', 'thorn', -1, 'wood', '生命之藤', '長荊棘時回血', '每次長出荊棘，主角回一點血'),
  BR('r_push', 'rock', -1, 'earth', '山崩', '把怪推得更遠', '巨岩的擊退距離大幅增加'),
  BR('r_stun', 'rock', -1, 'earth', '震昏', '暈眩更久', '被巨岩砸中的怪暈眩 2 秒'),
);
// 修為：其他強化不夠三個可選時才補進來，沒有上限，讓升級永遠有東西拿（Steve 2026-12-09：所有東西都留著當成長）
export const FILLER = { id: 'cultivate', name: '修為', short: '全部傷害 +2%', cat: 'def', rarity: 0, max: Infinity, desc: '全部傷害 +2%（其他強化都疊滿才會出現，沒有上限）' };
// 等級上限都到 99（Steve 2026-12-14）：原本的上限層數 full 維持完整效果（既有玩家強度不變），
// 超過之後每層改成「全部傷害 +1%」，不然射速、傷害線性疊 99 層會爆掉。
// 2026-12-18 Steve：一次性解鎖的（元素箭、技能分支，原本 max 1）也要到 99：第 1 層解鎖效果，第 2 層起一樣每層全部傷害 +1%
export const EXTRA_POWER = 0.01, LEVEL_CAP = 99;
for (const b of BUFFS) {
  if (b.max !== Infinity) {
    b.full = b.max; b.max = LEVEL_CAP;
    b.desc += b.full === 1 ? `（第 1 層解鎖上面的效果；第 2 層起每層加全部傷害 +1%，最高 ${LEVEL_CAP} 層）`
      : `（第 1 到 ${b.full} 層是上面的效果；第 ${b.full + 1} 層起每層只加全部傷害 +1%，最高 ${LEVEL_CAP} 層）`;
  }
}
BUFFS.push(FILLER);
// 傷害來源（結算頁的傷害統計用）：標籤 → 名稱與顏色
export const SRC_INFO = {
  arrow: ['主角箭矢', '#f4a742'], art: ['神通', '#e8823c'], mage: ['魔法師', '#a06bff'], doom: ['天罰', '#c9a0ff'], spell: ['符咒', '#e0556b'], chain: ['五行大招', '#ffd23f'], tornado: ['龍捲風', '#2fb6c8'], bolt: ['落雷', '#b24be8'],
  ice: ['冰柱', '#4aa8ff'], meteor: ['流星火雨', '#ff7a45'], thorn: ['荊棘叢', '#4fb534'], rock: ['巨岩', '#c9952a'], tianshu: ['天書', '#8a6bd8'], summon: ['召喚獸', '#d9a52a'], quiz: ['答題穿透箭', '#4fb534'],
};
// 技能分階段（Steve 2026-12-12：升到某個等級動畫更強，不要越疊越雜）：Lv1~2 一般、Lv3~4 變大、Lv5 進化換圖
export const SKILL_EVO_NAME = { tornado: '天柱風暴', bolt: '雷柱', ice: '冰川', meteor: '天火隕石', thorn: '巨藤', rock: '崩山巨岩' };
export const tierOf = (lv) => (lv >= 5 ? 3 : lv >= 3 ? 2 : 1);
export const BUFF_BY_ID = Object.fromEntries(BUFFS.map((b) => [b.id, b]));
export const RARITY_WEIGHT = [55, 33, 12];
