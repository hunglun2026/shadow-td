// 怪的基礎數值。血量會再乘上波次倍率（waves.js）。第一版數值是估的，靠機器人校準。
export const ENEMIES = {
  beetle: { name: '小甲蟲', hp: 140, speed: 55, dmg: 4, atkEvery: 1.0, size: 26 },
  big: { name: '大甲蟲', hp: 1100, speed: 36, dmg: 12, atkEvery: 1.2, size: 46 },
  crow: { name: '烏鴉', hp: 110, speed: 120, dmg: 4, atkEvery: 1.0, size: 22, flying: true },
  runner: { name: '疾衝鼠', hp: 90, speed: 190, dmg: 5, atkEvery: 0.8, size: 24 },                 // 第 2 關起：衝很快，血少
  turtle: { name: '岩龜', hp: 2400, speed: 30, dmg: 14, atkEvery: 1.3, size: 60 },                 // 第 3 關起：很慢但很硬
  splitter: { name: '分裂蟲', hp: 450, speed: 42, dmg: 6, atkEvery: 1.1, size: 40, split: 2 },       // 第 5 關起：死掉會分裂成 2 隻小甲蟲
  healer: { name: '補師', hp: 520, speed: 38, dmg: 3, atkEvery: 1.4, size: 34, heal: { every: 3, pct: 0.04, range: 240 } },   // 第 8 關起：每 3 秒幫附近的怪補血，要優先打
  bomber: { name: '自爆蟲', hp: 160, speed: 88, dmg: 35, atkEvery: 1, size: 30, bomb: true },            // 第 12 關起：衝到主角面前自爆（一次大傷害）
  cat: { name: '貓妖', hp: 4500, speed: 48, dmg: 20, atkEvery: 1.0, size: 62, mini: true },
  // 堅不可摧：沒被控制時只吃 50% 傷害，被眩暈或冰凍時吃 150%（要用控制牌破防）
  general: { name: '守衛將軍', hp: 15000, speed: 26, dmg: 40, atkEvery: 1.5, size: 92, boss: true, shield: true, noKnock: true },
};
