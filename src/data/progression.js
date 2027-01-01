// 局外成長的所有數字（規格見 筆記/成長系統規格-v1.md）。改平衡只動這裡。
// 人物 8 項屬性：base 起始值、per 每級加多少、max 等級上限、cost 每級金幣、fmt 顯示方式（num 整數／pct 百分比）
export const HERO_UP = {
  atk: { name: '箭術', unit: '攻擊', base: 100, per: 5, soft: 30, max: 99, cost: 250, fmt: 'num', desc: '主角攻擊力，所有符咒傷害都是它的倍數' },
  spd: { name: '攻速', unit: '出手速度', base: 0, per: 0.03, soft: 20, max: 99, cost: 220, fmt: 'pct', desc: '射箭、法術、靈獸都更快' },
  crit: { name: '暴擊', unit: '暴擊率', base: 0.05, per: 0.0125, soft: 20, max: 99, cost: 220, fmt: 'pct', desc: '打出暴擊的機率（箭和符咒都會暴擊，最高 100%）' },
  cdmg: { name: '暴傷', unit: '暴擊傷害', base: 1.5, per: 0.05, soft: 20, max: 99, cost: 220, fmt: 'pct', desc: '暴擊時的傷害倍數' },
  hp: { name: '體魄', unit: '血量', base: 120, per: 14, soft: 20, max: 99, cost: 200, fmt: 'num', desc: '主角最大血量' },
  def: { name: '防禦', unit: '減傷', base: 0, per: 0.015, soft: 20, max: 60, cost: 220, fmt: 'pct', desc: '怪打到主角的傷害減少（最高 60%）' },
  regen: { name: '回復', unit: '每波回血', base: 0, per: 2, soft: 10, max: 50, cost: 250, fmt: 'num', desc: '每一波開始時主角回復血量' },
  shield: { name: '護心鏡', unit: '每 3 波護盾', base: 0, per: 10, soft: 10, max: 50, cost: 300, fmt: 'num', desc: '每 3 波自動獲得護盾' },
};
// 人物屬性：soft 級以前每級加 per；超過 soft 之後每級只加 per 的一半（後期慢慢變強），費用也越來越貴
export const HERO_LATE = { gain: 0.5, costStep: 0.5 };
export const HERO_PT = 0.25;                                   // 配點（每級 5 點）後每一點的效果係數：5 點太慷慨，縮成原本升 1 級的這個比例（用 campaign.mjs 校準）
const PT = () => (globalThis.__HERO_PT ?? HERO_PT);
export const heroVal = (key, lvRaw) => {
  const u = HERO_UP[key], lv = lvRaw * PT();
  return u.base + u.per * Math.min(lv, u.soft) + u.per * HERO_LATE.gain * Math.max(0, lv - u.soft);
};
export const heroLvCost = (key, lv) => {                           // 目前 lv 升到 lv+1 要多少金幣
  const u = HERO_UP[key];
  return Math.round(u.cost * (lv < u.soft ? 1 : 1 + HERO_LATE.costStep * (lv - u.soft + 1)));
};
export const HERO_KEYS = Object.keys(HERO_UP);
// 玩家看到的升級分組（2026-12-17 Steve：角色與技能升級太複雜，要簡化成直覺好懂）：8 項屬性收成 5 個大鈕，按一下組內每一項各升 1 級、金幣合算。
// 底下的存檔與公式不變（p.hero 還是 8 個等級），所以平衡數字、舊存檔、模擬工具都照舊。
export const HERO_GROUPS = [
  { id: 'atk', name: '攻擊', keys: ['atk'], tip: '射箭、符咒、靈獸都更痛' },
  { id: 'hp', name: '血量', keys: ['hp'], tip: '比較耐打' },
  { id: 'spd', name: '速度', keys: ['spd'], tip: '射箭、法術、靈獸都更快' },
  { id: 'crit', name: '暴擊', keys: ['crit', 'cdmg'], tip: '更常暴擊，暴擊更痛' },
  { id: 'guard', name: '守護', keys: ['def', 'regen', 'shield'], tip: '減傷、每波回血、定時護盾' },
];
export const PTS_PER_LV = 5;                                   // 2026-12-17 Steve：像天堂，人物每升 1 級給 5 點，自己配到 5 種能力；金幣只拿來強化裝備
export const AUTO_ORDER = ['atk', 'hp', 'spd', 'crit', 'guard'];     // 「一鍵加點」輪流加的順序
export const bookFromLv = (lv) => Math.min(BOOK.max, Math.floor(lv / 5));     // 舊存檔才用：那時的技能書等級跟著人物等級走（每 5 級 +1，分支在第 5、25、45 級解鎖）

export const REWARD = {
  perWave: 70, mini: 80, big: 150,                            // 撐過每波、中型 Boss、大 Boss
  clear: 400,                                                 // 通關獎勵（乘上第幾關）
  perCorrect: 12, correctCap: 300,                            // 每答對一題、單局答題上限
};

// 三星：過關時剩下的血量比例。二星、三星各有一次寶箱（每關每種模式只能領一次）
export const STAR = { two: 0.5, three: 0.85, chest: { 2: (stage) => 150 + 20 * stage, 3: (stage) => 300 + 40 * stage } };
// 親手守牆：看整場血量最低掉到幾成（最後補滿不算），要全程守得漂亮才有三星
STAR.low = [0.35, 0.65];
export const starsLow = (low) => (low >= STAR.low[1] ? 3 : low >= STAR.low[0] ? 2 : 1);
export const starsFor = (hpRatio) => (hpRatio >= STAR.three ? 3 : hpRatio >= STAR.two ? 2 : 1);
// 分批開放：通過第幾關才能用（讓新手一開始不會看到一堆按鈕）
export const UNLOCK = { hero: 2, rank: 3, shop: 5, tower: 10 };   // tower：試煉塔（2026-12-18）   // 主角開放條件在 data/heroes.js

// 關卡徽章：每通關一關，攻擊與血量永久多一點（練滿之後的長期成長，讓第 100 關有路可走）
export const BADGE = { atk: 0.02, hp: 0.01 };

// 幸運卷軸：很難拿。掉落機率（每隻怪）與商店價格（固定）
export const SCROLL = {
  drop: { big: 0.02, mini: 0.006, small: 0.00004 },           // 大 Boss、中型 Boss、一般怪；一關約 8% 掉 1 張，約 12 關才 1 張
  gold: 20000,                                                // 2026-12-17 起卷軸不再有用途（裝備強化改成不會爆炸），掉到或領到的卷軸一律換成這麼多金幣                // 每張固定 20 萬金幣，不會越買越貴（Steve 2026-12-09）
};
// 小怪掉的金幣一份多少；舊存檔剩下的符片也照這個價換
export const SHARD_EXCHANGE = { lingEach: 100 };

export const DROP = {
  fireOrb: 0.05, woodOrb: 0.04, shard: 0.04, pity: 25,         // 小怪掉落率；每 25 隻保底 1 片符片
  fireOrbMax: 10, fireOrbAtk: 0.02, woodHeal: 8,
  miniShards: 2, bigShards: 3,
};

// 局內經驗條（參考《甘道夫醒醒啦》：擊殺怪累積經驗，條滿升級就暫停出三選一）。答題給額外經驗，所以答得多升得快
// 升下一級要的經驗：q 是二次項（永久成長後等級越高越慢，數值在 config.js 的 XP_Q）
export const XP_NEED = (lv, q = 0) => Math.round(8 + 3 * (lv - 1) + q * (lv - 1) ** 2);
export const XP_QUIZ = 1;
export const XP_KILL = { shielder: 3, ghost: 3, archer: 2, summoner: 30, warlord: 30, splitter: 2, healer: 4, bomber: 1, beetle: 1, crow: 1, runner: 1, turtle: 4, big: 3, cat: 12, general: 30 };

// 2026-12-17 以前買的技能書：讀舊存檔時退金幣用
export const BOOK = {
  max: 99,
  skills: { tornado: 'wind', bolt: 'thunder', ice: 'water' },
  ling: (lv) => (lv < 10 ? 100 + 60 * lv : 700 + 1000 * (lv - 9)),  // 當時 lv 升到 lv+1 的金幣
};
