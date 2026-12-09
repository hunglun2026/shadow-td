// 每一波出什麼。節奏照原版第 1 章：前 6 波輕鬆，第 7 波中型 Boss，
// 第 8、9 波一整排大甲蟲，第 10 波大 Boss，第 13 波兩隻中型 Boss，第 15 波兩隻大 Boss。
import { CFG } from '../core/config.js?v=d762da13';

// 每波血量成長：第 15 波以前每波 x GROW[0]，之後每波 x GROW[1]（指數成長，局外養成才不會一路碾壓）

// 回傳 [{at: 這波第幾秒出現, type}]，at 已排序
// n 是「關內第幾波」（1~STAGE_WAVES），stage 是第幾關。最後一波（n = STAGE_WAVES）是 Boss 波：Boss 加一群小怪
export function waveSpec(n, rng, stage = 1) {
  const list = [];
  const add = (type, count, from = 0, to = CFG.SPAWN_SPREAD) => {
    for (let i = 0; i < count; i++) list.push({ at: rng.range(from, to), type });
  };
  const last = CFG.STAGE_WAVES;
  const more = Math.min(stage - 1, 10);                  // 後面的關卡怪更多（最多多 10 級，不然第 100 關會有幾百隻）
  if (n === last) {                                      // Boss 波：守衛將軍（第 1 關 1 隻，第 3 關起 2 隻）加小怪、護衛
    if (stage < 25) add('general', stage >= 3 ? 2 : 1, 2, 6);
    else if (stage < 60) add('summoner', stage >= 40 ? 2 : 1, 2, 6);
    else add('warlord', 2, 2, 6);
    if (stage >= 15) add('shielder', 2 + Math.min(Math.floor((stage - 15) / 15), 3), 3, 10);
    if (stage >= 20) add('ghost', 2 + Math.min(Math.floor((stage - 20) / 20), 3), 3, 10);
    if (stage >= 25) add('archer', 2 + Math.min(Math.floor((stage - 25) / 20), 3), 2, 10);     // 之後每關血量變多，不再加隻數
    add('beetle', 8 + more * 2);
    add('big', 2 + more, 3, 10);
    add('crow', 3 + more);
    if (stage >= 2) add('runner', 4 + more);
    if (stage >= 5) add('splitter', 2 + Math.min(Math.floor(stage / 8), 4), 2, 9);
    if (stage >= 8) add('healer', 1 + Math.min(Math.floor((stage - 8) / 12), 3), 3, 9);
    if (stage >= 12) add('bomber', 3 + Math.min(Math.floor((stage - 12) / 6), 6), 2, 12);
    if (stage >= 3) add('turtle', Math.min(stage - 1, 6), 2, 9);
    if (stage >= 2) add('cat', 1, 4, 8);
    list.sort((a, b) => a.at - b.at);
    return list;
  }
  const rowWave = n >= 8;                                // 第 8、9 波一整排大甲蟲
  add('beetle', (n <= 7 ? 3 + n : 10) + more * 2);
  if (n >= 5) add('big', 1 + Math.floor((n - 5) * 0.8));
  if (rowWave) add('big', 4, 2, 9);
  if (n >= 3) add('crow', Math.min(1 + Math.floor((n - 3) / 2), 6));
  if (stage >= 2 && n >= 2) add('runner', Math.min(2 + Math.floor(n / 2), 6) + Math.min(stage - 2, 6));       // 第 2 關起，疾衝鼠
  if (stage >= 3 && n >= 4 && n % 2 === 0) add('turtle', 1 + Math.min(Math.floor((stage - 3) / 2), 4));       // 第 3 關起，岩龜
  if (stage >= 5 && n >= 3) add('splitter', Math.min(1 + Math.floor((n - 3) / 3) + Math.floor(stage / 20), 5));        // 第 5 關起：分裂蟲
  if (stage >= 8 && n >= 4 && n % 2 === 0) add('healer', 1 + Math.min(Math.floor((stage - 8) / 15), 2));            // 第 8 關起：補師
  if (stage >= 12 && n >= 2) add('bomber', Math.min(1 + Math.floor(n / 2), 5) + Math.min(Math.floor((stage - 12) / 10), 4));   // 第 12 關起：自爆蟲
  if (stage >= 15 && n >= 3 && n % 2 === 1) add('shielder', 1 + Math.min(Math.floor((stage - 15) / 15), 3));      // 第 15 關起：護盾蟲
  if (stage >= 20 && n >= 4 && n % 3 === 1) add('ghost', 1 + Math.min(Math.floor((stage - 20) / 20), 3));          // 第 20 關起：隱形怪
  if (stage >= 25 && n >= 3 && n % 2 === 0) add('archer', 1 + Math.min(Math.floor((stage - 25) / 20), 3));        // 第 25 關起：遠程怪
  if (n === 7) add('cat', 1, 2, 3);
  if (n === 4 && stage >= 2) add('cat', 1, 2, 4);        // 第 2 關起，第 4 波多一隻中型 Boss
  list.sort((a, b) => a.at - b.at);
  return list;
}

// 關卡血量倍率：前 STEEP 關每關乘 stageGrow（陡），之後改成緩升（冪次），這樣第 100 關還打得到
const STEEP = 5, TAIL_K = 0.55, TAIL_Q = 1;
// 第 LATE_FROM 關以後怪血量再逐關複利加成：玩家後期成長是滾雪球的，不加這段會越打越快
const LATE_FROM = 80, LATE_G = 1.006;
// 第 1~8 關新手期放寬（Steve 2026-12-09 實玩偏難）：怪血量再打折，第 9 關以後不變
const EARLY_EASE = [0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95];
export const stageMul = (stage, stageGrow) => stageGrow ** (Math.min(stage, STEEP) - 1) * (stage > STEEP ? (1 + TAIL_K * (stage - STEEP)) ** TAIL_Q : 1) * LATE_G ** Math.max(0, stage - LATE_FROM) * (EARLY_EASE[stage - 1] ?? 1);
export function hpMulOf(n, grow, stage = 1, stageGrow = 1) {
  const [a] = grow;
  return a ** (n - 1) * stageMul(stage, stageGrow);
}
