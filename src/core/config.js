// 全部可調的數字集中在這裡。平衡只改這個檔與 src/data/*。
export const CFG = {
  W: 1280, H: 720,
  GROUND_Y: 490,        // 怪走的地面線
  HERO_X: 170, HERO_Y: 262,
  SPAWN_X: 1340,        // 怪從畫面右外側出現
  STOP_X: 255,          // 怪走到這裡停下打主角（再依編號錯開）
  HAND_MAX: 8,
  DRAW_EVERY: 7.0,      // 時間補牌的保底秒數
  WAVE_LEN: 22,         // 每波秒數，一波接一波
  SPAWN_SPREAD: 15,     // 一波的怪在前幾秒內陸續出現
  RARITY_W: [55, 30, 15],// 抽到每個元素第 1、2、3 種牌的機率
  HERO: { hp: 120, atk: 100, shotEvery: 0.8, shotPct: 0.5, range: 900 },
  MAX_ATTACKERS: 4,     // 同時最多幾隻怪能打高台（其餘排隊），血量才會慢慢掉而不是瞬間被圍死
  HP_GROW: [1.09, 1.09],               // 每波血量成長倍率（關內，第二個數字目前沒用到）
  MAX_STAGE: 100,       // 最後一關，通關第 100 關就是全破
  STAGE_WAVES: 10,      // 一關幾波：前 9 波一般波，最後一波是 Boss 波（Boss 打倒就通關）
  BOSS_HP_MUL: 0.3,     // 守衛將軍的血量再乘多少（他是 Boss 波的牆）
  STAGE_GROW: 1.6,      // 每多一關，怪的血量再乘多少
  ENEMY_HP_MUL: 2.5, ENEMY_DMG_MUL: 0.25,   // 平衡總旋鈕
  MERGE_NEED: 3,        // 幾張相同自動合成
  ENERGY_MAX: 99,
  QUIZ: { lock: 1.5, bonusDraw: 1, softCap: 12, upgrades: 1, pick: 'low', overEvery: 5, overSecs: 4 },   // 答題牌可超出 8 張到 softCap，再多改升級；mode 'energy' 是舊做法
  STEP: 1 / 60,
};
