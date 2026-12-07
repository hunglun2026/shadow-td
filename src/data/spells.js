// 四元素 x 三種稀有度（白、藍、紫）。倍率是「主角攻擊力的倍數」。
// 內容照原版《遺棄之地TD》的符咒頁整理，名稱是我們自己的（學生版，不恐怖）。
// kind: blast 瞬間範圍／zone 持續區域／summon 召喚
export const ELEMENTS = ['fire', 'water', 'earth', 'wind'];
export const EL_NAME = { fire: '火', water: '水', earth: '土', wind: '風' };
export const EL_COLOR = { fire: 0xff7a45, water: 0x4aa8ff, earth: 0xe0b23a, wind: 0x4cc9a0 };
export const RARITY_COLOR = [0xffffff, 0x5aa9ff, 0xb36bff];
export const RARITY_NAME = ['白', '藍', '紫'];

export const SPELLS = {
  fire: [
    { name: '火球', kind: 'blast', radius: 110, pct: 3.0 },
    { name: '烈焰', kind: 'zone', radius: 100, pct: 1.0, zone: { dur: 3, dps: 1.8 } },
    { name: '熔岩', kind: 'zone', radius: 170, pct: 0.5, zone: { dur: 6, dps: 5.0 } },
  ],
  water: [
    { name: '冰錐', kind: 'blast', radius: 60, pct: 1.0, freeze: 2 },
    { name: '水牢', kind: 'zone', radius: 120, pct: 3.5, zone: { dur: 6, slow: 0.7 } },
    { name: '漩渦', kind: 'zone', radius: 150, pct: 0, zone: { dur: 8, dps: 1.0, pull: 70 } },
  ],
  earth: [
    { name: '石突', kind: 'blast', radius: 70, pct: 1.0, stun: 1 },
    { name: '岩刺', kind: 'blast', radius: 140, pct: 3.0, stun: 2 },
    { name: '石獸', kind: 'summon', pct: 1.0, summon: { dur: 12, every: 0.8, range: 110 } },
  ],
  wind: [
    { name: '微風', kind: 'blast', radius: 120, pct: 1.0, knock: 60 },
    { name: '強風', kind: 'blast', radius: 150, pct: 2.0, knock: 130 },
    { name: '龍捲', kind: 'blast', radius: 140, pct: 8.0, knock: 90, launchChance: 0.3 },
  ],
};

export const MAX_RARITY = 2;
export const spellOf = (el, r) => SPELLS[el][r];
