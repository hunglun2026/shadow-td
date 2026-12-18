// 局外成長的所有數字（規格見 筆記/成長系統規格-v1.md）。改平衡只動這裡。
// 人物 8 項屬性：base 起始值、per 每級加多少、max 等級上限、cost 每級金幣、fmt 顯示方式（num 整數／pct 百分比）
export const HERO_UP = {
  atk: { name: '箭術', unit: '攻擊', base: 100, per: 5, soft: 30, max: 99, cost: 250, fmt: 'num', desc: '主角攻擊力，所有符咒傷害都是它的倍數' },
  spd: { name: '攻速', unit: '射箭速度', base: 0, per: 0.03, soft: 20, max: 99, cost: 220, fmt: 'pct', desc: '主角射箭更快' },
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
  { id: 'atk', name: '攻擊', keys: ['atk'], tip: '射箭和符咒都變痛' },
  { id: 'hp', name: '血量', keys: ['hp'], tip: '比較耐打' },
  { id: 'spd', name: '速度', keys: ['spd'], tip: '射箭更快' },
  { id: 'crit', name: '暴擊', keys: ['crit', 'cdmg'], tip: '更常暴擊，暴擊更痛' },
  { id: 'guard', name: '守護', keys: ['def', 'regen', 'shield'], tip: '減傷、每波回血、定時護盾' },
];
// 技能書（2026-12-17，像天堂）：怪物掉書、玩家自己用書升級與轉換，規則在 meta/skillbook.js
export const SKILL_IDS = ['tornado', 'bolt', 'ice', 'meteor', 'thorn', 'rock'];
export const SKILL_CAP = 999, SKILL_SLOTS = 3, SKILL_CONVERT = 3000;     // 每級固定 1 本；轉換一本 3000 金幣
export const SUPER_ID = 'doom';                                         // 超級魔法書：學會獨一無二的超強技能「天罰」（Steve 2026-12-17：不是升級用的）；不佔技能欄，學會就一直帶著；再拿到的書讓它升 1 級
export const BOOK_DROP = { small: 0.005, mini: 0.03, big: 1, superSmall: 0.0005, superBoss: 0.01, crit: 0.05 };      // crit：掉書時 5% 金光暴擊，一次 3 本   // 小怪 0.5%、中型 Boss 3%、大 Boss 必掉；超級魔法書小怪 0.05%、Boss 1%
// 技能等級的傷害加成：20 級以前每級 +10%，之後每級 +1.5%（999 級約 +17 倍）；形狀（顆數、持續時間、進化）只看前 5 級（見 core/game.js）
export const skillDmgMul = (lv) => (lv <= 20 ? 0.1 * lv : 2 + 0.015 * (lv - 20));
// 技能里程碑（2026-12-17 Gemini 討論）：到 10、30、50、100 級改名並放大視覺（主角看得出「這個技能我養了很久」）
export const SKILL_MILES = [10, 30, 50, 100];
export const SKILL_TITLES = {
  tornado: ['龍捲風', '颶風', '天柱風暴', '滅世龍捲', '九天颶神'], bolt: ['落雷', '轟雷', '紫霄神雷', '天雷滅世', '九霄雷帝'], ice: ['冰柱', '寒冰刺', '冰川', '萬年玄冰', '絕對零度'],
  meteor: ['流星火雨', '隕石雨', '天火隕石', '焚世流星', '星墜滅世'], thorn: ['荊棘叢', '毒藤', '巨藤', '世界之樹', '萬木之王'], rock: ['巨岩', '崩岩', '崩山巨岩', '大地之怒', '山河崩裂'],
  doom: ['天罰', '天罰', '天罰', '天罰', '天罰'],
};
export const skillTier = (lv) => SKILL_MILES.filter((m) => lv >= m).length;          // 0~4
export const skillTitle = (id, lv) => (SKILL_TITLES[id] || [id])[skillTier(lv)];
export const PTS_PER_LV = 5;                                   // 2026-12-17 Steve：像天堂，人物每升 1 級給 5 點，自己配到 5 種能力；金幣只拿來強化裝備
export const AUTO_ORDER = ['atk', 'hp', 'spd', 'crit', 'guard'];     // 「一鍵加點」輪流加的順序
export const bookFromLv = (lv) => Math.min(BOOK.max, Math.floor(lv / 5));     // 技能書不用練了：技能等級跟著人物等級走（每 5 級 +1，分支在第 5、25、45 級解鎖）

export const REWARD = {
  perWave: 70, mini: 80, big: 150,                            // 撐過每波、中型 Boss、大 Boss
  clear: 400,                                                 // 通關獎勵（乘上第幾關）
  perCorrect: 12, correctCap: 300,                            // 每答對一題、單局答題上限
};

// 三星：過關時剩下的血量比例。二星、三星各有一次寶箱（每關每種模式只能領一次）
export const STAR = { two: 0.5, three: 0.85, chest: { 2: (stage) => 150 + 20 * stage, 3: (stage) => 300 + 40 * stage } };
export const starsFor = (hpRatio) => (hpRatio >= STAR.three ? 3 : hpRatio >= STAR.two ? 2 : 1);
// 分批開放：通過第幾關才能用（讓新手一開始不會看到一堆按鈕）
export const UNLOCK = { hero: 2, rank: 3, shop: 5, mage: 10, tower: 10, summoner: 20 };   // tower：試煉塔（2026-12-18）   // mage／summoner：通關到第幾關，隊友加入（Steve 2026-12-17：一開始只有一個主角，有條件才變團隊）

// 關卡徽章：每通關一關，攻擊與血量永久多一點（練滿之後的長期成長，讓第 100 關有路可走）
export const BADGE = { atk: 0.02, hp: 0.01 };

// 幸運卷軸：很難拿。掉落機率（每隻怪）與商店價格（固定）
export const SCROLL = {
  drop: { big: 0.02, mini: 0.006, small: 0.00004 },           // 大 Boss、中型 Boss、一般怪；一關約 8% 掉 1 張，約 12 關才 1 張
  shopBase: 200000, shopStep: 0, shopMax: 255,
  gold: 20000,                                                // 2026-12-17 起卷軸不再有用途（裝備強化改成不會爆炸），掉到或領到的卷軸一律換成這麼多金幣                // 每張固定 20 萬金幣，不會越買越貴（Steve 2026-12-09）
};
// 符片兌換金幣：技能書滿了之後，多的符片不會浪費。每片 100 金幣（比直接打怪賺的少很多）
export const SHARD_EXCHANGE = { batch: 50, lingEach: 100 };
export const scrollPrice = (bought) => SCROLL.shopBase + SCROLL.shopStep * bought;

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

// 技能書（局外）：每個自動技能一本，用金幣＋該元素符片升級；等級達到門檻才解鎖局內分支選項
// 技能書 lv 級的技能傷害加成（0.09 = +9%）
export const bookDmg = (lv) => (lv <= 10 ? BOOK.dmgPer * lv : BOOK.dmgPer * 10 + BOOK.dmgPerLate * (lv - 10));
export const BOOK = {
  max: 99,                                                          // 技能書最高 99 級：10 級以前是「新手路」，之後是後期金幣與符片的出口
  skills: { tornado: 'wind', bolt: 'thunder', ice: 'water' },       // 技能 → 要用哪種符片
  ling: (lv) => (lv < 10 ? 100 + 60 * lv : 700 + 1000 * (lv - 9)),  // 目前 lv 升到 lv+1 的金幣；10 級起每級再多 1000
  shards: (lv) => 2 + lv,
  dmgPer: 0.09,                                                     // 10 級以前每級技能傷害 +9%
  dmgPerLate: 0.03,                                                 // 10 級以後每級 +3%（99 級共 +360%）
  unlock: [1, 5, 9],                                                // 三個分支的解鎖等級
};
