// 三位主角（2026-12-31 Steve：場上一次出現兩三個人沒有意義）：一局只上場一位，開局前選。不放規則，規則在 core/heroes.js。
// 一開始三位都能選（Steve 2026-12-31）。every＝攻擊間隔倍率；shot＝普攻威力倍率；spell＝符咒威力倍率
export const HEROES = [
  { id: 'archer', name: '弓箭手', tag: '最好上手', every: 1, shot: 2.3, spell: 1.1, slow: 1, img: 'hero', t: ['一箭一箭射，越升級越快、越多支', '自己會瞄準，你只管點符咒'] },
  { id: 'mage', name: '魔法師', tag: '符咒最強', every: 1.8, shot: 1.15, spell: 1.2, slow: 1.3, img: 'mage_stand', t: ['法球會炸開，打到旁邊的怪', '三張符咒最痛，還能再升級'] },
  { id: 'summoner', name: '召喚師', tag: '養出神獸', every: 1.8, shot: 0.6, spell: 0.7, slow: 1.3, img: 'summoner_stand', t: ['靈獸自己會打，點符咒時一起撲上去', '三選一選靈獸，進化三次變神獸'] },
];
export const HERO_OF = Object.fromEntries(HEROES.map((x) => [x.id, x]));
export const heroIdOf = (p) => (p && HERO_OF[p.who] ? p.who : 'archer');
