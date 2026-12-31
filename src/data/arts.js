// 神通（2026-12-31，完全娛樂、每日、試煉塔）：這一局才有的能力，三階（紙、銀、金），每關固定約 12 次抉擇，出關歸零。
// 為什麼要有：永久強化的經驗越後面越難升，量到第 13 關整場只剩 2 次三選一、第 25 關剩 1 次，打怪遊戲最好玩的「選了就變一種打法」不見了。
// 原本的永久強化沒有拿掉：升級攢著，跟著神通一起選（core/arts.js 的 openArt）。這裡只放文字與數字，規則在 core/arts.js。
// t＝三階各自的一句話（畫面只顯示這一句）；v＝三階的數字；school＝流派；mark＝圖示右下角的小元素
export const ARTS = [
  { id: 'echo', name: '分身符', school: 'card', icon: 'art_echo', v: [0.5, 1, 1], t: ['每張符咒再放一次，威力一半', '再放的那次也是全力', '再放兩次，一牌變三牌'] },
  { id: 'huge', name: '大字符', school: 'card', icon: 'art_huge', v: [1.3, 1.6, 2], t: ['符咒範圍加大三成', '符咒範圍加大六成', '符咒範圍變成兩倍'] },
  { id: 'refill', name: '生生不息', school: 'card', icon: 'art_refill', v: [5, 4, 3], t: ['每出 5 張牌，補一張', '每出 4 張牌，補一張', '每出 3 張牌就補一張'] },
  { id: 'spark', name: '引雷訣', school: 'chain', icon: 'art_spark', v: [2, 4, 7], t: ['連招接上就劈 2 道雷', '連招接上就劈 4 道雷', '連招接上就劈 7 道雷'] },
  { id: 'ult', name: '五行歸一', school: 'chain', icon: 'art_ult', v: [1.6, 2.2, 2.2], t: ['五行大招威力 x1.6', '五行大招威力 x2.2', '只要四連就放大招'] },
  { id: 'storm', name: '萬箭齊發', school: 'arrow', icon: 'art_storm', v: [8, 14, 24], t: ['每射 5 次，落下 8 支箭', '每射 5 次，落下 14 支箭', '每射 4 次，落下 24 支箭'] },
  { id: 'bounce', name: '彈射箭', school: 'arrow', icon: 'art_bounce', v: [1, 2, 4], t: ['箭會再彈到 1 隻怪', '箭會再彈到 2 隻怪', '箭會再彈到 4 隻怪'] },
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
export const SCHOOL = { card: ['符咒', '#c8452f'], chain: ['連招', '#8a4fc0'], arrow: ['箭術', '#a8741c'], mass: ['掃怪', '#d0642a'], guard: ['護身', '#2f7f8f'] };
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
];
export const FEAST = { id: 'feast', name: '仙丹', school: 'guard', icon: 'art_feast', v: [0.4], t: ['立刻回復四成血'] };   // 能選的不夠三個時補進來
// 節奏：以「一波的怪」為單位。first＝第一次在第一波打倒幾成時，every＝之後每隔幾波的量；maxKinds＝最多帶幾種（帶滿就只會出升階，流派才會成形）
export const PACE = { first: 0.35, every: 0.75, maxKinds: 6, studyKinds: 9, slow: 24 };       // slow：打得慢的人最多隔幾秒也會給一次，不然越弱越拿不到
