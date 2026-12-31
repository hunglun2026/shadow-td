// 每一波出什麼。節奏照原版第 1 章：前 6 波輕鬆，第 7 波中型 Boss，
// 第 8、9 波一整排大甲蟲，第 10 波大 Boss，第 13 波兩隻中型 Boss，第 15 波兩隻大 Boss。
import { CFG } from '../core/config.js?v=0ff4d845';

// 每波血量成長：第 15 波以前每波 x GROW[0]，之後每波 x GROW[1]（指數成長，局外養成才不會一路碾壓）

const SWARM_TYPES = new Set(['beetle', 'runner', 'crow']);   // 小怪：成群出現

// 回傳 [{at: 這波第幾秒出現, type, swarm}]，at 已排序
// n 是「關內第幾波」（1~STAGE_WAVES），stage 是第幾關。最後一波（n = STAGE_WAVES）是 Boss 波：Boss 加一群小怪
export function waveSpec(n, rng, stage = 1, last = CFG.STAGE_WAVES, SWARM = CFG.SWARM, SPREAD = CFG.SPAWN_SPREAD) {      // last：這一局總共幾波（每日挑戰只有 5 波）
  const list = [];
  const add = (type, count, from = 0, to = SPREAD) => {
    const sw = SWARM > 1 && SWARM_TYPES.has(type);
    for (let i = 0, k = sw ? Math.round(count * SWARM) : count; i < k; i++) list.push({ at: rng.range(from, to), type, swarm: sw });
  };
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
    if (stage >= 8) add('healer', 1 + Math.min(Math.floor((stage - 8) / 12), 1), 3, 9);   // Boss 波補師最多 2 隻（3 隻在第 32 關變成牆）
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
  if ((stage >= 2 || SWARM > 2) && n >= 2) add('runner', Math.min(2 + Math.floor(n / 2), 6) + Math.min(stage - 2, 6));       // 第 2 關起，疾衝鼠
  if (stage >= 3 && n >= 4 && n % 2 === 0) add('turtle', 1 + Math.min(Math.floor((stage - 3) / 2), 4));       // 第 3 關起，岩龜
  if (stage >= 5 && n >= 3) add('splitter', Math.min(1 + Math.floor((n - 3) / 3) + Math.floor(stage / 20), 5));        // 第 5 關起：分裂蟲
  if (stage >= 8 && n >= 4 && n % 2 === 0) add('healer', 1 + Math.min(Math.floor((stage - 8) / 15), 2));            // 第 8 關起：補師
  if (stage >= 12 && n >= 2) add('bomber', Math.min(1 + Math.floor(n / 2), 5) + Math.min(Math.floor((stage - 12) / 10), 4));   // 第 12 關起：自爆蟲
  if (stage >= 15 && n >= 3 && n % 2 === 1) add('shielder', 1 + Math.min(Math.floor((stage - 15) / 15), 3));      // 第 15 關起：護盾蟲
  if (stage >= 20 && n >= 4 && n % 3 === 1) add('ghost', 1 + Math.min(Math.floor((stage - 20) / 20), 3));          // 第 20 關起：隱形怪
  if (stage >= 25 && n >= 3 && n % 2 === 0) add('archer', 1 + Math.min(Math.floor((stage - 25) / 20), 3));        // 第 25 關起：遠程怪
  // 前幾波也要有個性的怪（2026-12-16 Steve：角色變強後，每關前幾波有跟沒有一樣）：進度往前的關卡，第 1、2 波就帶出硬的或特別的怪
  if (n <= 2) {
    if (stage >= 3 && n === 2) add('turtle', 1, 3, 8);
    if (stage >= 6 && n === 1) add('runner', 3 + Math.min(Math.floor(stage / 10), 4), 1, 8);
    if (stage >= 8 && n === 2) add('splitter', 1 + Math.min(Math.floor(stage / 20), 3), 2, 9);
    if (stage >= 10) add('big', n === 1 ? 1 : 2, 2, 9);
    if (stage >= 18 && n === 2) add('shielder', 1 + Math.min(Math.floor((stage - 18) / 20), 2), 3, 10);
  }
  if (n === 7) add('cat', 1, 2, 3);
  if (n === 4 && stage >= 2) add('cat', 1, 2, 4);        // 第 2 關起，第 4 波多一隻中型 Boss
  list.sort((a, b) => a.at - b.at);
  return list;
}

// 怪血量倍率（2026-12-31 簡化後重訂）：玩家每一關都從零開始，跨關只有等級與裝備會長，所以血量照「那一關正常等級與裝備的攻擊力」走，再乘一點點關卡難度。
// atkRef：第 n 關正常玩家的攻擊力是 100 的幾倍；hard：怪比玩家多長多少（越大後面越難）
export const atkRef = (stage, c) => 1 + c.atkK * (stage - 1) ** c.atkQ;
export const hpMulOf = (n, stage, c) => c.wave ** (n - 1) * atkRef(stage, c) * stage ** c.hard;
