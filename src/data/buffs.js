// 局內 buff 池（升級或打倒 Boss 時三選一）。這裡只放說明文字，效果在 core/buffs.js。
// rarity 0 白（常見）／1 藍／2 紫（稀有）；max 是最多疊幾層；short 是畫面上的 6 字大標題。
export const BUFFS = [
  { id: 'fire_up', name: '烈焰增幅', short: '火系傷害變高', cat: 'fire', rarity: 0, max: 3, desc: '火系符咒傷害 +18%' },
  { id: 'water_up', name: '寒霜增幅', short: '水系傷害變高', cat: 'water', rarity: 0, max: 3, desc: '水系符咒傷害 +15%' },
  { id: 'earth_up', name: '厚土增幅', short: '土系傷害變高', cat: 'earth', rarity: 0, max: 3, desc: '土系符咒傷害 +18%' },
  { id: 'wind_up', name: '狂風增幅', short: '風系傷害變高', cat: 'wind', rarity: 0, max: 3, desc: '風系符咒傷害 +15%' },
  { id: 'thunder_up', name: '雷霆增幅', short: '雷系傷害變高', cat: 'thunder', rarity: 0, max: 3, desc: '雷系符咒傷害 +15%' },
  { id: 'wood_up', name: '森林增幅', short: '木系效果變強', cat: 'wood', rarity: 0, max: 3, desc: '木系符咒傷害與回復 +20%' },
  { id: 'draw_fast', name: '靈巧雙手', short: '自動補牌變快', cat: 'flow', rarity: 0, max: 2, desc: '自動補牌間隔縮短 0.5 秒' },
  { id: 'cash', name: '天降橫財', short: '現在多拿兩張牌', cat: 'flow', rarity: 0, max: 2, desc: '立刻獲得 2 張隨機牌，手牌上限 +1' },
  { id: 'merge_energy', name: '三才合一', short: '合成多送符能', cat: 'flow', rarity: 1, max: 2, desc: '每次三張合成，符能多 +25%' },
  { id: 'blue_chance', name: '點石成金', short: '新牌更容易是 2 階', cat: 'flow', rarity: 1, max: 2, desc: '補牌時有 18% 機率直接是 2 階牌' },
  { id: 'third', name: '心算如神', short: '第三題答對多一張', cat: 'quiz', rarity: 2, max: 1, desc: '每答對第 3 題，補的牌多 1 張' },
  { id: 'haste', name: '文武雙全', short: '答對主角射更快', cat: 'quiz', rarity: 1, max: 2, desc: '答對後 4 秒內，主角射箭速度 +40%' },
  { id: 'shield_correct', name: '以智化盾', short: '答對就加護盾', cat: 'quiz', rarity: 0, max: 3, desc: '每答對 1 題，主角護盾 +5（最多 80）' },
  { id: 'pierce', name: '一箭雙鵰', short: '答對射出穿透箭', cat: 'quiz', rarity: 1, max: 2, desc: '答對時射出穿透箭，打最近的怪（每層多打 3 隻），各 160% 傷害' },
  { id: 'arrow_up', name: '強弓硬弩', short: '主角射箭更痛', cat: 'hero', rarity: 0, max: 3, desc: '主角射箭傷害 +25%' },
  { id: 'wave_shield', name: '金鐘護體', short: '每波自動加護盾', cat: 'hero', rarity: 0, max: 2, desc: '立刻回血 25，之後每波開始加 15 護盾' },
];
export const BUFF_BY_ID = Object.fromEntries(BUFFS.map((b) => [b.id, b]));
export const RARITY_WEIGHT = [55, 33, 12];
