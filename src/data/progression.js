// 局外成長的所有數字（規格見 筆記/成長系統規格-v1.md）。改平衡只動這裡。
export const HERO_UP = {
  atk: { name: '箭術', unit: '攻擊', base: 100, per: 4, max: 30, cost: 250 },
  hp: { name: '體魄', unit: '血量', base: 120, per: 12, max: 20, cost: 200 },
  shield: { name: '護心鏡', unit: '每 3 波護盾', base: 0, per: 10, max: 10, cost: 300 },
};

// 符咒 Lv1~Lv10。陣列的索引 i 對應「升到 Lv(i+1)」
export const SPELL_UP = {
  max: 10,
  ling: [0, 100, 150, 220, 300, 380, 470, 570, 660, 750],     // 靈玉
  shards: [0, 0, 2, 3, 5, 6, 8, 10, 12, 15],                  // 該元素的符片
  mulPer: 0.07,                                               // 每級傷害 +7%
  ctrl: [0, 0.08, 0.08, 0.16, 0.36, 0.44, 0.44, 0.52, 0.60, 0.60],   // 控場牌累計增加的秒數
  radiusAt: 5, radiusMul: 1.25,                               // Lv5 範圍 +25%
  energyAt: 3, energyBonus: 0.2,                              // Lv3 施放多給 0.2 符能
  atkAt: { 7: 2, 10: 3 },                                     // Lv7 主角攻擊 +2，Lv10 再 +3
};

export const REWARD = {
  perWave: 45, mini: 80, big: 150,                            // 撐過每波、中型 Boss、大 Boss
  perCorrect: 12, correctCap: 300,                            // 每答對一題、單局答題上限
};

export const DROP = {
  fireOrb: 0.05, woodOrb: 0.04, shard: 0.04, pity: 25,         // 小怪掉落率；每 25 隻保底 1 片符片
  fireOrbMax: 10, fireOrbAtk: 0.02, woodHeal: 8,
  miniShards: 2, bigShards: 3,
};

export const XP_NEED = (lv) => 2 + lv;                         // 局內答題經驗：升到下一級需要幾題
