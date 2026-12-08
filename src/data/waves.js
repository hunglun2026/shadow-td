// 每一波出什麼。節奏照原版第 1 章：前 6 波輕鬆，第 7 波中型 Boss，
// 第 8、9 波一整排大甲蟲，第 10 波大 Boss，第 13 波兩隻中型 Boss，第 15 波兩隻大 Boss。
import { CFG } from '../core/config.js?v=657a234a';

// 每波血量成長：第 15 波以前每波 x GROW[0]，之後每波 x GROW[1]（指數成長，局外養成才不會一路碾壓）

// 回傳 [{at: 這波第幾秒出現, type}]，at 已排序
// n 是「關內第幾波」（1~STAGE_WAVES），stage 是第幾關。最後一波（n = STAGE_WAVES）是 Boss 波：Boss 加一群小怪
export function waveSpec(n, rng, stage = 1) {
  const list = [];
  const add = (type, count, from = 0, to = CFG.SPAWN_SPREAD) => {
    for (let i = 0; i < count; i++) list.push({ at: rng.range(from, to), type });
  };
  const last = CFG.STAGE_WAVES;
  const more = stage - 1;                                // 後面的關卡怪更多
  if (n === last) {                                      // Boss 波：守衛將軍（第 1 關 1 隻，第 3 關起 2 隻）加小怪、護衛
    add('general', stage >= 3 ? 2 : 1, 2, 6);
    add('beetle', 8 + more * 2);
    add('big', 2 + more, 3, 10);
    add('crow', 3 + more);
    if (stage >= 2) add('runner', 4 + more);
    if (stage >= 3) add('turtle', stage - 1, 2, 9);
    if (stage >= 2) add('cat', 1, 4, 8);
    list.sort((a, b) => a.at - b.at);
    return list;
  }
  const rowWave = n >= 8;                                // 第 8、9 波一整排大甲蟲
  add('beetle', (n <= 7 ? 3 + n : 10) + more * 2);
  if (n >= 5) add('big', 1 + Math.floor((n - 5) * 0.8));
  if (rowWave) add('big', 4, 2, 9);
  if (n >= 3) add('crow', Math.min(1 + Math.floor((n - 3) / 2), 6));
  if (stage >= 2 && n >= 2) add('runner', Math.min(2 + Math.floor(n / 2), 6) + (stage - 2));       // 第 2 關起，疾衝鼠
  if (stage >= 3 && n >= 4 && n % 2 === 0) add('turtle', 1 + Math.floor((stage - 3) / 2));       // 第 3 關起，岩龜
  if (n === 7) add('cat', 1, 2, 3);
  if (n === 4 && stage >= 2) add('cat', 1, 2, 4);        // 第 2 關起，第 4 波多一隻中型 Boss
  list.sort((a, b) => a.at - b.at);
  return list;
}

export function hpMulOf(n, grow, stage = 1, stageGrow = 1) {
  const [a] = grow;
  return a ** (n - 1) * stageGrow ** (stage - 1);
}
