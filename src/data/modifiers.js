// 戰場天象詞綴（2026-12-17 耐玩度討論）：第 21 關起，每 10 關一組「環境增益＋怪物詞綴」，讓第 20 關後每個區間玩起來不一樣。
// 原則：用「加法」疊（不乘在一起）、不做單一元素大幅減傷（會讓只養一個元素的玩家卡死）、文字壓在 8 個字內。
// 規則在 core 各處讀 g.env、g.affix（id 字串）；這裡只放資料與挑選規則，不碰規則細節。

export const ENVS = [
  { id: 'storm', name: '雷暴之夜', short: '雷傷 +35%', desc: '雷系傷害（符咒、落雷、感電）+35%' },
  { id: 'overload', name: '元素過載', short: '反應強、箭變弱', desc: '元素反應傷害 +40%，但箭的普通傷害 -20%' },
  { id: 'wind', name: '疾風補給', short: '補牌快、怪也快', desc: '符咒補給快 20%，但怪跑得快 10%' },
];
export const AFFIXES = [
  { id: 'berserk', name: '狂暴', short: '殘血加速', desc: '血量低於 30% 的怪移動快 40%' },
  { id: 'deathshield', name: '亡語護盾', short: '死亡給鄰居盾', desc: '怪死亡時，附近 3 隻怪得到自己 10% 血量的護盾' },
  { id: 'splitwave', name: '分裂潮', short: '分裂蟲變多', desc: '第 5 波多出 6 隻分裂蟲' },
];
export const MOD_FROM = 21;               // 從第幾關開始有天象
export const MOD_BLOCK = 10;              // 每幾關換一組

// 第 stage 關是哪一組天象；回傳 { env, affix, block } 或 null（第 21 關前沒有）。
// 同一區間（21~30、31~40…）內相同，隔區間輪替；affix 比 env 錯開一格，兩個不會總是同步換。
export function modifiersOf(stage) {
  if (!(stage >= MOD_FROM)) return null;
  const block = Math.floor((stage - MOD_FROM) / MOD_BLOCK);
  return { block, env: ENVS[block % ENVS.length], affix: AFFIXES[(block + 1) % AFFIXES.length] };
}
