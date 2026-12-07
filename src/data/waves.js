// 每一波出什麼。節奏照原版第 1 章：前 6 波輕鬆，第 7 波中型 Boss，
// 第 8、9 波一整排大甲蟲，第 10 波大 Boss，第 13 波兩隻中型 Boss，第 15 波兩隻大 Boss。
import { CFG } from '../core/config.js?v=a9c5460d';

// 每波血量成長：第 15 波以前每波 x GROW[0]，之後每波 x GROW[1]（指數成長，局外養成才不會一路碾壓）

// 回傳 [{at: 這波第幾秒出現, type}]，at 已排序
export function waveSpec(n, rng) {
  const list = [];
  const add = (type, count, from = 0, to = CFG.SPAWN_SPREAD) => {
    for (let i = 0; i < count; i++) list.push({ at: rng.range(from, to), type });
  };
  const rowWave = n >= 8 && n % 3 !== 1;                // 第 8、9、11、12、14… 一整排大甲蟲
  add('beetle', n <= 7 ? 3 + n : 10);
  if (n >= 5) add('big', 1 + Math.floor((n - 5) * 0.8));
  if (rowWave) add('big', 4, 2, 9);
  if (n >= 3) add('crow', Math.min(1 + Math.floor((n - 3) / 2), 6));
  if (n === 7) add('cat', 1, 2, 3);
  if (n === 13) add('cat', 2, 2, 5);
  if (n % 5 === 0 && n >= 10) add('general', n / 5 - 1, 2, 6);   // 10 一隻、15 兩隻、20 三隻
  list.sort((a, b) => a.at - b.at);
  return list;
}

export function hpMulOf(n, grow) {
  const [a, b] = grow;
  return n <= 15 ? a ** (n - 1) : a ** 14 * b ** (n - 15);
}
