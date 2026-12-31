// 神通：這一關才有的能力，三階（紙、銀、金），出關歸零。2026-12-31 起是局內唯一的三選一：永久累積的只有等級與裝備。
// 一局最多 PACE.maxKinds 種，帶滿之後只會升階，流派才會成形、畫面也不會亂。這裡只放文字與數字，規則在 core/arts.js（自己會放的五種法術在 core/skills.js）。
// t＝三階各自的一句話（畫面只顯示這一句）；v＝三階的數字；school＝流派；mark＝圖示右下角的小元素
export const ARTS = [
  { id: 'echo', name: '分身符', school: 'card', icon: 'art_echo', v: [0.5, 1, 1], t: ['每張符咒再放一次，威力一半', '再放的那次也是全力', '再放兩次，一牌變三牌'] },
  { id: 'huge', name: '大字符', school: 'card', icon: 'art_huge', v: [1.3, 1.6, 2], t: ['符咒範圍加大三成', '符咒範圍加大六成', '符咒範圍變成兩倍'] },
  { id: 'refill', name: '生生不息', school: 'card', icon: 'art_refill', v: [5, 4, 3], t: ['每出 5 張牌，補一張', '每出 4 張牌，補一張', '每出 3 張牌就補一張'] },
  { id: 'spark', name: '引雷訣', school: 'chain', icon: 'art_spark', v: [2, 4, 7], t: ['連招接上就劈 2 道雷', '連招接上就劈 4 道雷', '連招接上就劈 7 道雷'] },
  { id: 'ult', name: '五行歸一', school: 'chain', icon: 'art_ult', v: [1.6, 2.2, 2.2], t: ['五行大招威力 x1.6', '五行大招威力 x2.2', '只要四連就放大招'] },
  { id: 'storm', name: '萬箭齊發', school: 'arrow', icon: 'art_storm', v: [8, 14, 24], t: ['每射 5 次，落下 8 支箭', '每射 5 次，落下 14 支箭', '每射 4 次，落下 24 支箭'] },
  { id: 'multi', name: '連珠箭', school: 'arrow', icon: 'grp_arrow', v: [1, 2, 4], t: ['每次多射 1 發', '每次多射 2 發', '變成一發射穿整排的大箭'] },
  { id: 'bounce', name: '彈射箭', school: 'arrow', icon: 'art_bounce', v: [1, 2, 4], t: ['箭會再彈到 1 隻怪', '箭會再彈到 2 隻怪', '箭會再彈到 4 隻怪'] },
  { id: 'tornado', name: '龍捲風', school: 'magic', icon: 'sk_tornado', v: [1, 2, 3], t: ['每 7 秒一道龍捲風捲住怪', '龍捲風更大、更痛', '一次兩道，來回交叉掃'] },
  { id: 'bolt', name: '落雷', school: 'magic', icon: 'sk_bolt', v: [1, 2, 3], t: ['每 5 秒劈 3 道落雷', '每 5 秒劈 6 道落雷', '落雷還會跳到旁邊的怪'] },
  { id: 'ice', name: '冰柱', school: 'magic', icon: 'sk_ice', v: [1, 2, 3], t: ['每 8 秒砸冰柱，凍住怪', '冰柱範圍加大五成', '落地後留下一片冰原'] },
  { id: 'thorn', name: '荊棘叢', school: 'magic', icon: 'sk_thorn', v: [1, 2, 3], t: ['每 10 秒長出荊棘拖慢怪', '荊棘範圍加大五成', '荊棘長出來還會回血'] },
  { id: 'rock', name: '巨岩', school: 'magic', icon: 'sk_rock', v: [1, 2, 3], t: ['每 11 秒砸巨岩，擊退怪', '把怪推得更遠', '砸得更快，還會砸暈怪'] },
  { id: 'corpse', name: '爆爆妖', school: 'mass', icon: 'art_corpse', v: [0.1, 0.14, 0.17], t: ['小怪倒下會爆炸', '爆炸威力更大', '爆炸會一路連環炸'] },
  { id: 'sword', name: '御劍術', school: 'mass', icon: 'art_sword', v: [3, 5, 9], t: ['每 4 秒飛出 3 把劍', '每 4 秒飛出 5 把劍', '每 4 秒飛出 9 把劍'] },
  { id: 'star', name: '天降隕石', school: 'mass', icon: 'art_star', v: [1, 1, 3], t: ['每 7 秒砸下一顆隕石', '每 5 秒砸下一顆隕石', '每 5 秒砸下三顆隕石'] },
  { id: 'cull', name: '斬妖令', school: 'mass', icon: 'art_cull', v: [0.12, 0.2, 0.3], t: ['小怪剩一成血就倒下', '小怪剩兩成血就倒下', '小怪剩三成血就倒下'] },
  { id: 'frost', name: '寒霜印', school: 'guard', icon: 'art_frost', v: [0.75, 0.6, 0.6], t: ['被打到的怪走慢一點', '被打到的怪慢四成', '走慢的怪多痛三成'] },
  { id: 'guard', name: '護城罡氣', school: 'guard', icon: 'art_guard', v: [0.08, 0.12, 0.16], t: ['每 9 秒長出護盾', '每 7 秒長出更厚的護盾', '每 5 秒長盾，順便推開怪'] },
  { id: 'leech', name: '吸血符', school: 'guard', icon: 'art_leech', v: [12, 8, 5], t: ['每打倒 12 隻回一次血', '每打倒 8 隻回一次血', '每打倒 5 隻回一次血'] },
  { id: 'giant', name: '獵王', school: 'guard', icon: 'art_giant', v: [1.2, 1.4, 1.7], t: ['打大怪和 Boss 多兩成', '打大怪和 Boss 多四成', '打大怪和 Boss 多七成'] },
];
export const ART_BY_ID = Object.fromEntries(ARTS.map((a) => [a.id, a]));
export const SCHOOL = { card: ['符咒', '#c8452f'], chain: ['連招', '#8a4fc0'], arrow: ['普攻', '#a8741c'], magic: ['法術', '#3a68b0'], mass: ['掃怪', '#d0642a'], guard: ['護身', '#2f7f8f'] };
export const TIER_NAME = ['初學', '進階', '圓滿'];
// 相生：兩種神通都有就多一個效果。卡片上會提示，讓人知道該湊什麼
export const PAIRS = [
  { a: 'corpse', b: 'frost', name: '冰爆', t: '爆炸會凍住旁邊的怪' },
  { a: 'echo', b: 'spark', name: '雙重引雷', t: '引雷訣多劈一倍的雷' },
  { a: 'sword', b: 'cull', name: '劍斬', t: '飛劍傷害變兩倍' },
  { a: 'star', b: 'huge', name: '滅世', t: '隕石範圍加大六成' },
  { a: 'leech', b: 'guard', name: '血盾', t: '滿血時，回血變成護盾' },
  { a: 'storm', b: 'bounce', name: '箭海', t: '落下的箭多一半' },
  { a: 'ult', b: 'refill', name: '周而復始', t: '放完大招補 2 張牌' },
  // tint／emit：龍捲風的顏色（render/tornado.js）
  { a: 'tornado', b: 'star', name: '火焰龍捲', t: '龍捲風著火，傷害多五成', id: 'fire_tornado', tint: [1.0, 0.55, 0.25], emit: [0.38, 0.13, 0.0] },
  { a: 'tornado', b: 'bolt', name: '雷暴龍捲', t: '龍捲風裡不停劈雷', id: 'storm_tornado', tint: [0.72, 0.6, 1.0], emit: [0.1, 0.04, 0.22] },
  { a: 'ice', b: 'star', name: '冰火兩重天', t: '冰柱之後馬上落兩顆火球' },
  { a: 'rock', b: 'bolt', name: '雷霆巨岩', t: '巨岩落地放出閃電' },
  { a: 'thorn', b: 'star', name: '荊棘火海', t: '荊棘又毒又燒，多痛四成', id: 'fire_thorn' },
];
export const PAIR_BY_ID = Object.fromEntries(PAIRS.filter((p) => p.id).map((p) => [p.id, p]));
// 丹藥：神通都圓滿、能選的不夠三個時補進來，吃了馬上有效，可以一直拿
export const PILLS = [
  { id: 'feast', name: '仙丹', school: 'guard', icon: 'art_feast', v: [0.4], t: ['立刻回復四成血'] },
  { id: 'pill_atk', name: '虎力丹', school: 'mass', icon: 'ic_power', v: [0.08], t: ['這一關攻擊多 8%'] },
  { id: 'pill_shield', name: '金剛丹', school: 'guard', icon: 'grp_def', v: [0.3], t: ['立刻得到三成血的護盾'] },
];
export const PILL_BY_ID = Object.fromEntries(PILLS.map((p) => [p.id, p]));
// 節奏：以「一波的怪」為單位。first＝第一次在第一波打倒幾成時，every＝之後每隔幾波的量；maxKinds＝最多帶幾種（帶滿就只會出升階，流派才會成形）
export const PACE = { first: 0.35, every: 0.75, maxKinds: 5, slow: 24 };       // slow：打得慢的人最多隔幾秒也會給一次，不然越弱越拿不到
// 傷害來源（結算頁的傷害統計用）：標籤 → 名稱與顏色
export const SRC_INFO = {
  arrow: ['主角攻擊', '#f4a742'], art: ['其他神通', '#e8823c'], mage: ['魔法師', '#a06bff'], spell: ['符咒', '#e0556b'], chain: ['五行大招', '#ffd23f'], summon: ['召喚獸', '#d9a52a'],
  tornado: ['龍捲風', '#2fb6c8'], bolt: ['落雷', '#b24be8'], ice: ['冰柱', '#4aa8ff'], thorn: ['荊棘叢', '#4fb534'], rock: ['巨岩', '#c9952a'],
};
// 法術特效分三階（事件的 lv 由 core/skills.js 給）：1 一般、2 變大、3 進化換圖
export const tierOf = (lv) => (lv >= 5 ? 3 : lv >= 3 ? 2 : 1);
