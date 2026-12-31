// 三位主角（2026-12-31 Steve：場上一次出現兩三個人沒有意義）：一局只上場一位，開局前選。不放規則，規則在 core/heroes.js。
// 一開始三位都能選（Steve 2026-12-31）。every＝攻擊間隔倍率；shot＝普攻威力倍率；spell＝符咒威力倍率
export const HEROES = [
  { id: 'archer', name: '弓箭手', tag: '最好上手', every: 1, shot: 1.6, spell: 1, img: 'hero', t: ['射得最快，站穩了箭會穿過整排怪', '出牌時順手灑出一大片箭'] },
  { id: 'mage', name: '魔法師', tag: '連招高手', every: 1.8, shot: 0.9, spell: 1.25, img: 'mage_stand', t: ['法球會炸開，打一整群最划算', '符咒最痛，連招還會多射大法球'] },
  { id: 'summoner', name: '召喚師', tag: '養出神獸', every: 1.8, shot: 0.6, spell: 0.75, img: 'summoner_stand', t: ['靈獸跟著你跑，先打你正前方的怪', '神通選靈獸，進化三次變神獸'] },
];
export const HERO_OF = Object.fromEntries(HEROES.map((x) => [x.id, x]));
export const heroIdOf = (p) => (p && HERO_OF[p.who] ? p.who : 'archer');
