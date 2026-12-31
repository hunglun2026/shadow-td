// 關卡主題：第 1 關草原，之後沙漠、雪原、火山輪流（第 5 關起又從草原開始，但怪更強）。只放資料，核心與畫面共用。
export const THEMES = [
  { name: '草原', sky: [0x8fd8ff, 0xe6f8ff], sun: 0xfff3b0, hill: 0xa5dfa0, ground: 0x7fcf7a, lane: 0x8fda86, path: 0xd9b07a, edge: 0x6bbf66 },
  { name: '沙漠', sky: [0xffc98a, 0xfff0d0], sun: 0xfff7c2, hill: 0xe8b872, ground: 0xe9c98a, lane: 0xf0d79e, path: 0xc9955a, edge: 0xd6b070 },
  { name: '雪原', sky: [0xa9c8ee, 0xf2f8ff], sun: 0xffffff, hill: 0xd4e4f5, ground: 0xe4f0fa, lane: 0xf2f8ff, path: 0xb8cde4, edge: 0xc9dcee },
  { name: '火山', sky: [0x6b3a52, 0xf08a5a], sun: 0xffd23f, hill: 0x7a4a52, ground: 0x5d4048, lane: 0x6e4b52, path: 0x8f5a4a, edge: 0x4a3038 },
];
// 每關的大頭目輪流換（2027-01-01：以前第 3～24 關全是兩隻守衛將軍，每關感覺都一樣）。第 25 關起一次來兩隻不同的。
// 每種考驗不同（出招在 core/field.js）：守衛將軍砸全場、召喚領主把小怪叫到你沒守的那一側、狂戰將追著你連砸
export const BOSS_NAME = { general: '守衛將軍', summoner: '召喚領主', warlord: '狂戰將' };
const ROTA = ['general', 'summoner', 'warlord'];
export const bossesOf = (stage) => { const i = ((stage || 1) - 1) % 3; return stage < 25 ? [ROTA[i]] : [ROTA[i], ROTA[(i + 1) % 3]]; };
export function stageInfo(stage) {
  return { region: THEMES[((stage || 1) - 1) % THEMES.length].name, boss: bossesOf(stage).map((t) => BOSS_NAME[t]).join('、') };
}
export const themeOf = (stage) => THEMES[((stage || 1) - 1) % THEMES.length];
