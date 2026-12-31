// 三位主角（2026-12-31 Steve：場上一次出現兩三個人沒有意義）：一局只上場一位，開局前選。不放規則，規則在 core/heroes.js。
// 一開始三位都能選（Steve 2026-12-31）。every＝攻擊間隔倍率；shot＝普攻威力倍率；spell＝符咒威力倍率
export const HEROES = [
  { id: 'archer', name: '弓箭手', tag: '最好上手', every: 1, shot: 1, spell: 1, img: 'hero', t: ['射箭又快又準', '自己會清掉靠近的怪'] },
  { id: 'mage', name: '魔法師', tag: '連招高手', every: 1.8, shot: 0.9, spell: 1.25, img: 'mage_stand', t: ['符咒威力 +25%，普攻較慢', '連招每接上一次，多射一顆大法球'] },
  { id: 'summoner', name: '召喚師', tag: '靈獸擋怪', every: 1.8, shot: 0.6, spell: 0.85, img: 'summoner_stand', t: ['每出一張牌，叫出一隻靈獸', '靈獸會攻擊，還會拖慢身邊的怪'] },
];
export const HERO_OF = Object.fromEntries(HEROES.map((x) => [x.id, x]));
export const heroIdOf = (p) => (p && HERO_OF[p.who] ? p.who : 'archer');
