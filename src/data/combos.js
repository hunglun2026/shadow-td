// 技能組合技（2026-12-18 Steve 同意）：兩個技能都帶進戰鬥就自動生效，不用學、不用點。效果在 core/skills.js 與 core/cast.js。
// 設計原則：看特效就懂（龍捲風會變色、帶屬性；其他組合在同一處接著出招）。
// tint／emit：龍捲風著色器的顏色（乘上去的色調、自己發的光），render/tornado.js 用
export const COMBOS = [
  { id: 'fire_tornado', a: 'tornado', b: 'meteor', name: '火焰龍捲', desc: '龍捲風著火：點燃捲進去的怪，傷害 x1.5', tint: [1.0, 0.55, 0.25], emit: [0.38, 0.13, 0.0] },
  { id: 'storm_tornado', a: 'tornado', b: 'bolt', name: '雷暴龍捲', desc: '龍捲風變成雷雲：裡面不停劈雷打捲進去的怪', tint: [0.72, 0.6, 1.0], emit: [0.1, 0.04, 0.22] },
  { id: 'frost_tornado', a: 'tornado', b: 'ice', name: '冰霜龍捲', desc: '龍捲風結冰：捲進去的怪會被凍住、弄濕', tint: [0.82, 0.95, 1.12], emit: [0.08, 0.14, 0.22] },
  { id: 'venom_tornado', a: 'tornado', b: 'thorn', name: '毒霧龍捲', desc: '龍捲風帶毒：讓捲進去的怪中毒，傷害 x1.3', tint: [0.62, 1.0, 0.5], emit: [0.02, 0.12, 0.0] },
  { id: 'sand_tornado', a: 'tornado', b: 'rock', name: '沙暴龍捲', desc: '龍捲風捲起沙石：範圍變大 30%，捲進去的怪會暈眩', tint: [1.05, 0.85, 0.58], emit: [0.06, 0.03, 0.0] },
  { id: 'frost_fire', a: 'ice', b: 'meteor', name: '冰火兩重天', desc: '冰柱砸下後，同一處馬上落下兩顆火球（凍住的怪被火打會融化，兩倍傷害）' },
  { id: 'thunder_rock', a: 'rock', b: 'bolt', name: '雷霆巨岩', desc: '巨石落地放出連鎖閃電，電到周圍 5 隻怪' },
  { id: 'fire_thorn', a: 'thorn', b: 'meteor', name: '荊棘火海', desc: '荊棘著火：又毒又燒，傷害 x1.4' },
];
export const COMBO_BY_ID = Object.fromEntries(COMBOS.map((c) => [c.id, c]));
// 這些技能（等級 > 0 的都算帶著）湊得出哪些組合技
export const combosOf = (skills) => COMBOS.filter((c) => skills[c.a] > 0 && skills[c.b] > 0);
