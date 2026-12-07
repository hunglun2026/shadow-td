// 局外成長的所有數字（規格見 筆記/成長系統規格-v1.md）。改平衡只動這裡。
// 人物 8 項屬性：base 起始值、per 每級加多少、max 等級上限、cost 每級靈玉、fmt 顯示方式（num 整數／pct 百分比）
export const HERO_UP = {
  atk: { name: '箭術', unit: '攻擊', base: 100, per: 4, max: 30, cost: 250, fmt: 'num', desc: '主角攻擊力，所有符咒傷害都是它的倍數' },
  spd: { name: '攻速', unit: '射箭速度', base: 0, per: 0.03, max: 20, cost: 220, fmt: 'pct', desc: '主角射箭更快' },
  crit: { name: '暴擊', unit: '暴擊率', base: 0.05, per: 0.0125, max: 20, cost: 220, fmt: 'pct', desc: '打出暴擊的機率（箭和符咒都會暴擊）' },
  cdmg: { name: '暴傷', unit: '暴擊傷害', base: 1.5, per: 0.05, max: 20, cost: 220, fmt: 'pct', desc: '暴擊時的傷害倍數' },
  hp: { name: '體魄', unit: '血量', base: 120, per: 12, max: 20, cost: 200, fmt: 'num', desc: '主角最大血量' },
  def: { name: '防禦', unit: '減傷', base: 0, per: 0.015, max: 20, cost: 220, fmt: 'pct', desc: '怪打到主角的傷害減少' },
  regen: { name: '回復', unit: '每波回血', base: 0, per: 2, max: 10, cost: 250, fmt: 'num', desc: '每一波開始時主角回復血量' },
  shield: { name: '護心鏡', unit: '每 3 波護盾', base: 0, per: 10, max: 10, cost: 300, fmt: 'num', desc: '每 3 波自動獲得護盾' },
};
export const HERO_KEYS = Object.keys(HERO_UP);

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

// 局內經驗條（參考《甘道夫醒醒啦》：擊殺怪累積經驗，條滿升級就暫停出三選一）。答題給額外經驗，所以答得多升得快
export const XP_NEED = (lv) => 8 + 3 * (lv - 1);
export const XP_QUIZ = 3;
export const XP_KILL = { beetle: 1, crow: 1, big: 3, cat: 12, general: 30 };

// 技能書（局外）：每個自動技能一本，用靈玉＋該元素符片升級；等級達到門檻才解鎖局內分支選項
export const BOOK = {
  max: 10,
  skills: { tornado: 'wind', bolt: 'thunder', ice: 'water' },       // 技能 → 要用哪種符片
  ling: (lv) => 100 + 60 * lv,                                      // 目前 lv 升到 lv+1 的靈玉
  shards: (lv) => 2 + lv,
  dmgPer: 0.06,                                                     // 每級技能傷害 +6%
  unlock: [1, 5, 9],                                                // 三個分支的解鎖等級
};
