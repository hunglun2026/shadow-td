// 神通：這一關才有的能力，三階（紙、銀、金），出關歸零。局內唯一的三選一：永久累積的只有等級與裝備。
// 2026-12-31 Steve：三種職業的三選一要區分開來。弓箭手只出箭與劍、魔法師只出符咒與法術、召喚師只出靈獸（選幾次就進化幾階）。
// 一局最多 PACE.maxKinds 種，帶滿之後只會升階。這裡只放文字與數字，規則在 core/arts.js（法術在 core/skills.js、靈獸在 core/beasts.js）。
// who＝誰抽得到（不寫＝三位都有）；t＝三階各自的一句話；v＝三階的數字；school＝流派
const A = 'archer', M = 'mage', S = 'summoner';
import { PATHS, PATH_BY_ID } from './paths.js?v=f7a5bbcb';
export const ARTS = [
  // 基本功（只在簡單模式）：每次三選一一定有，不佔神通的格子，可以一直選到 max 級。pow＝更痛、fast＝更快
  // 2027-01-02 Steve：法師出「攻擊速度」毫無意義，三位要徹底分開。每位各兩種，只寫自己真的用得到的；三位沒有任何一張共用的卡
  { id: 'atk', who: A, base: 'pow', max: 6, name: '攻擊力', school: 'baseA', icon: 'ic_power', v: [], t: ['每一箭更痛 +50%'] },
  { id: 'spd', who: A, base: 'fast', max: 6, name: '攻擊速度', school: 'baseA', icon: 'art_swift', v: [], t: ['射箭更快 +40%'] },
  { id: 'mpow', who: M, base: 'pow', max: 6, name: '法力', school: 'baseM', icon: 'art_mpow', v: [], t: ['符咒和法術更痛'] },
  { id: 'mcd', who: M, base: 'fast', max: 6, name: '快念咒', school: 'baseM', icon: 'art_mcd', v: [], t: ['符咒和法術更快好'] },
  { id: 'bpow', who: S, base: 'pow', max: 6, name: '獸力', school: 'baseS', icon: 'art_bpow', v: [], t: ['靈獸打得更痛 +50%'] },
  { id: 'bfast', who: S, base: 'fast', max: 6, name: '獸速', school: 'baseS', icon: 'art_bfast', v: [], t: ['靈獸出手更快 +40%'] },
  // 弓箭手：物理攻擊
  { id: 'multi', who: A, name: '連珠箭', school: 'arrow', icon: 'grp_arrow', v: [1, 2, 4], t: ['每次多射 1 發', '每次多射 2 發', '變成一發射穿整排的大箭'] },
  { id: 'storm', who: A, name: '萬箭齊發', school: 'arrow', icon: 'art_storm', v: [8, 14, 24], t: ['每射 5 次，落下 8 支箭', '每射 5 次，落下 14 支箭', '每射 4 次，落下 24 支箭'] },
  { id: 'bounce', who: A, name: '彈射箭', school: 'arrow', icon: 'art_bounce', v: [1, 2, 4], t: ['箭會再彈到 1 隻怪', '箭會再彈到 2 隻怪', '箭會再彈到 4 隻怪'] },
  { id: 'corpse', who: A, name: '爆裂箭', school: 'arrow', icon: 'art_blast', v: [0.1, 0.14, 0.17], t: ['小怪倒下會爆炸', '爆炸威力更大', '爆炸會一路連環炸'] },
  { id: 'frost', who: A, name: '寒冰箭', school: 'arrow', icon: 'art_icearrow', v: [0.75, 0.6, 0.6], t: ['中箭的怪走慢一點', '中箭的怪慢四成', '走慢的怪多痛三成'] },
  { id: 'eye', who: A, name: '鷹眼', school: 'phys', icon: 'art_eye', v: [0.3, 0.6, 1], t: ['三成的箭會暴擊', '六成的箭會暴擊', '每一箭都暴擊'] },
  { id: 'sword', who: A, name: '御劍術', school: 'phys', icon: 'art_sword', v: [3, 5, 9], t: ['每 4 秒飛出 3 把劍', '每 4 秒飛出 5 把劍', '每 4 秒飛出 9 把劍'] },
  { id: 'giant', who: A, name: '獵王', school: 'phys', icon: 'art_giant', v: [1.2, 1.4, 1.7], t: ['大怪每中 5 箭，炸一次', '大怪每中 4 箭，炸更大', '每中 3 箭就炸，波及旁邊'] },
  { id: 'cull', who: A, name: '斬妖令', school: 'phys', icon: 'art_cull', v: [0.2, 0.35, 0.5], t: ['小怪剩兩成血就倒下', '小怪剩三成多就倒下', '小怪剩一半血就倒下'] },
  // 魔法師：符咒、連招、法術
  { id: 'cfire', who: M, name: '火符精通', school: 'card', icon: 'el_fire', v: [1, 2, 3], t: ['火符的爆炸更痛五成', '火海燒得更久、更痛', '一次炸兩個地方'] },
  { id: 'cice', who: M, name: '冰符精通', school: 'card', icon: 'el_water', v: [1, 2, 3], t: ['冰符多凍 1.5 秒', '凍住的怪一直掉血', '冰符等的時間少四成'] },
  { id: 'cbolt', who: M, name: '雷符精通', school: 'card', icon: 'el_thunder', v: [1, 2, 3], t: ['雷符多劈 2 隻', '雷符更痛五成', '雷會再跳到旁邊的怪'] },
  { id: 'echo', old: true, who: M, name: '分身符', school: 'card', icon: 'art_echo', v: [0.5, 1, 1], t: ['每張符咒再放一次，威力一半', '再放的那次也是全力', '再放兩次，一牌變三牌'] },
  { id: 'huge', old: true, who: M, name: '大字符', school: 'card', icon: 'art_huge', v: [1.3, 1.6, 2], t: ['符咒範圍加大三成', '符咒範圍加大六成', '符咒範圍變成兩倍'] },
  { id: 'refill', old: true, who: M, name: '生生不息', school: 'card', icon: 'art_refill', v: [0.2, 0.33, 0.45], t: ['符咒等的時間少兩成', '符咒等的時間少三成', '符咒等的時間快少一半'] },
  { id: 'spark', old: true, who: M, name: '引雷訣', school: 'chain', icon: 'art_spark', v: [2, 4, 7], t: ['連招接上就劈 2 道雷', '連招接上就劈 4 道雷', '連招接上就劈 7 道雷'] },
  { id: 'ult', old: true, who: M, name: '五行歸一', school: 'chain', icon: 'art_ult', v: [1.6, 2.2, 2.2], t: ['五行大招威力 x1.6', '五行大招威力 x2.2', '只要四連就放大招'] },
  { id: 'star', who: M, name: '天降隕石', school: 'magic', icon: 'art_star', v: [1, 1, 3], t: ['每 7 秒砸下一顆隕石', '每 5 秒砸下一顆隕石', '每 5 秒砸下三顆隕石'] },
  { id: 'tornado', who: M, name: '龍捲風', school: 'magic', icon: 'sk_tornado', v: [1, 2, 3], t: ['每 7 秒一道龍捲風捲住怪', '龍捲風更大、更痛', '一次兩道，來回交叉掃'] },
  { id: 'bolt', who: M, name: '落雷', school: 'magic', icon: 'sk_bolt', v: [1, 2, 3], t: ['每 5 秒劈 3 道落雷', '每 5 秒劈 6 道落雷', '落雷還會跳到旁邊的怪'] },
  { id: 'ice', who: M, name: '冰柱', school: 'magic', icon: 'sk_ice', v: [1, 2, 3], t: ['每 8 秒砸冰柱，凍住怪', '冰柱範圍加大五成', '落地後留下一片冰原'] },
  { id: 'thorn', who: M, name: '荊棘叢', school: 'magic', icon: 'sk_thorn', v: [1, 2, 3], t: ['每 10 秒長出荊棘拖慢怪', '荊棘範圍加大五成', '荊棘長出來還會回血'] },
  { id: 'rock', who: M, name: '巨岩', school: 'magic', icon: 'sk_rock', v: [1, 2, 3], t: ['每 11 秒砸巨岩，擊退怪', '把怪推得更遠', '砸得更快，還會砸暈怪'] },
  // 召喚師：靈獸（beast 有的）。names＝三階的名字，圖是 beast_<id>_<階>
  { id: 'fox', who: S, beast: 'fire', name: '火狐', names: ['小火狐', '烈焰狐', '九尾火神狐'], school: 'beast', v: [1, 1.8, 3], t: ['噴火燒前面一排怪', '長大了，火噴得更遠', '九條尾巴，燒遍大片怪'] },
  { id: 'turtle', who: S, beast: 'water', name: '水龜', names: ['小水龜', '鐵甲水龜', '玄武神龜'], school: 'beast', v: [1, 1.8, 3], t: ['擋在前面拖慢怪', '長大了，怪更走不動', '像一座城，怪幾乎停住'] },
  { id: 'deer', who: S, beast: 'wood', name: '靈鹿', names: ['小靈鹿', '森林靈鹿', '百花神鹿'], school: 'beast', v: [0.03, 0.05, 0.08], t: ['每 5 秒幫你回血', '長大了，回更多血', '回很多血，還長出護盾'] },
  { id: 'tiger', who: S, beast: 'thunder', name: '雷虎', names: ['小雷虎', '閃電虎', '雷霆神虎'], school: 'beast', v: [1, 1.8, 3], t: ['專門撲咬最硬的怪', '長大了，咬得更痛', '每次撲咬都放出閃電'] },
  { id: 'eagle', who: S, beast: 'wind', name: '風鷹', names: ['小風鷹', '疾風鷹', '天空神鷹'], school: 'beast', v: [1, 1.8, 3], t: ['搧風把怪吹回去', '長大了，吹得更遠', '一搧就吹退整片怪'] },
  { id: 'bear', who: S, beast: 'earth', name: '石熊', names: ['小石熊', '岩甲熊', '山岳神熊'], school: 'beast', v: [1, 1.8, 3], t: ['重踏地面，震暈怪', '長大了，震得更廣', '山搖地動，震暈一大片'] },
  { id: 'roar', who: S, name: '獸王吼', school: 'pack', icon: 'art_roar', v: [8, 8, 7], t: ['每 8 秒大吼，把怪嚇退', '吼得更響，怪會嚇呆', '一吼，靈獸馬上再出手'] },
  { id: 'pack', who: S, name: '獸群狂奔', school: 'pack', icon: 'art_pack', v: [1, 1.8, 3], t: ['每 9 秒一群靈狐衝過戰場', '靈狐更多、更痛', '獸群踏過，還會撞暈怪'] },
  // 護身：魔法師的護盾、弓箭手的回血（召喚師靠靈鹿）
  { id: 'guard', who: M, name: '護身結界', school: 'guard', icon: 'art_guard', v: [0.03, 0.04, 0.05], t: ['每 9 秒長出護盾', '每 7 秒長出更厚的護盾', '每 5 秒長盾，順便推開怪'] },
  // 跟走位有關的三種（只有親手守牆才抽得到，規則在 core/field.js）
  { id: 'swift', hands: true, name: '疾風步', school: 'move', icon: 'art_swift', v: [1.25, 1.5, 1.8], t: ['跑動時，射擊和補牌都變快', '跑動時，射得更快、補得更快', '跑動時，射擊快一倍'] },
  { id: 'magnet', hands: true, name: '引靈訣', school: 'move', icon: 'art_magnet', v: [1.7, 2.6, 4], t: ['撿珠子時，震退牆邊的怪', '珠子吸更遠，震得更廣', '震退之外，還會震暈怪'] },
  { id: 'shade', hands: true, name: '影分身', school: 'move', icon: 'art_shade', v: [0.5, 0.8, 1.2], t: ['身後多一個影子跟著射', '影子的威力變大', '影子比本人還厲害'] },
  { id: 'leech', who: A, name: '吸血箭', school: 'guard', icon: 'art_leech', v: [12, 8, 5], t: ['每打倒 12 隻回一次血', '每打倒 8 隻回一次血', '每打倒 5 隻回一次血'] },
];
// 簡單模式用得到的神通（old＝跟手牌、連招綁在一起的，hands＝要自己跑位的，都不出）
export const LIVE_ARTS = ARTS.filter((a) => !a.old && !a.hands);
export const artsOf = (who) => ARTS.filter((a) => !a.base && (!a.who || a.who === who));
export const baseOf = (who) => ARTS.filter((a) => a.base && a.who === who);      // 這位的兩種基本功：[更痛, 更快]
export const maxOf = (a) => a.max || 3;
export const BEASTS = ARTS.filter((a) => a.beast);
// 答題模式把三張卡唸出來（tools/build_voice.py 錄）：檔名 a_<id>_<階>。符號與數字改成小朋友聽得懂的話
const SAY_BASE = { atk: '攻擊力，每一箭更痛', spd: '攻擊速度，射箭更快', mpow: '法力，符咒和法術更痛', mcd: '快念咒，符咒和法術更快好', bpow: '獸力，靈獸打得更痛', bfast: '獸速，靈獸出手更快' };
export const artVoice = (id, lv) => `a_${id}${SAY_BASE[id] || PILL_BY_ID[id] || PATH_BY_ID[id] ? '' : '_' + lv}`;
export const artVoiceList = () => [...Object.entries(SAY_BASE).map(([id, t]) => [`a_${id}`, t]), ...PATHS.map((p) => [`a_${p.id}`, p.say]), ...PILLS.map((p) => [`a_${p.id}`, `${p.name}，${p.t[0]}`]),
  ...LIVE_ARTS.filter((a) => !a.base).flatMap((a) => [1, 2, 3].map((lv) => [`a_${a.id}_${lv}`, `${artName(a, lv)}，${a.t[lv - 1]}`]))];
// 某一階的名字與圖：靈獸每進化一階就換名字、換長相，其他神通三階都一樣
export const artName = (a, lv) => (a.names ? a.names[Math.max(1, Math.min(3, lv)) - 1] : a.name);
export const artIcon = (a, lv) => (a.beast ? `beast_${a.id}_${Math.max(1, Math.min(3, lv || 1))}` : a.icon);
export const ART_BY_ID = Object.fromEntries(ARTS.map((a) => [a.id, a]));
export const SCHOOL = { baseA: ['弓箭基本功', '#b5452c'], baseM: ['法術基本功', '#6a3fc0'], baseS: ['靈獸基本功', '#2f8a5a'], arrow: ['箭術', '#a8741c'], phys: ['武藝', '#d0642a'], card: ['符咒', '#c8452f'], chain: ['連招', '#8a4fc0'], magic: ['法術', '#3a68b0'], beast: ['靈獸', '#3f8a4a'], pack: ['獸群', '#b0702a'], guard: ['護身', '#2f7f8f'], move: ['身法', '#2f8f6a'] };
export const TIER_NAME = ['初學', '進階', '圓滿'];
// 相生：兩種神通都有就多一個效果。卡片上會提示，讓人知道該湊什麼
// 只有同一位主角湊得到的才列
export const PAIRS = [
  { a: 'corpse', b: 'frost', name: '冰爆', t: '爆炸會凍住旁邊的怪' },
  { a: 'echo', b: 'spark', name: '雙重引雷', t: '引雷訣多劈一倍的雷' },
  { a: 'sword', b: 'cull', name: '劍斬', t: '飛劍傷害變兩倍' },
  { a: 'cfire', b: 'cbolt', name: '天雷地火', t: '點火符時，再劈兩道雷' },
  { a: 'cice', b: 'ice', name: '寒氣逼人', t: '點冰符時，火符、雷符少等 3 秒' },
  { a: 'star', b: 'huge', name: '滅世', t: '隕石範圍加大六成' },
  { a: 'leech', b: 'cull', name: '血盾', t: '滿血時，回血變成護盾' },
  { a: 'storm', b: 'bounce', name: '箭海', t: '落下的箭多一半' },
  { a: 'ult', b: 'refill', name: '周而復始', t: '放完大招補 2 張牌' },
  // tint／emit：龍捲風的顏色（render/tornado.js）
  { a: 'tornado', b: 'star', name: '火焰龍捲', t: '龍捲風著火，傷害多五成', id: 'fire_tornado', tint: [1.0, 0.55, 0.25], emit: [0.38, 0.13, 0.0] },
  { a: 'tornado', b: 'bolt', name: '雷暴龍捲', t: '龍捲風裡不停劈雷', id: 'storm_tornado', tint: [0.72, 0.6, 1.0], emit: [0.1, 0.04, 0.22] },
  { a: 'ice', b: 'star', name: '冰火兩重天', t: '冰柱之後馬上落兩顆火球' },
  { a: 'rock', b: 'bolt', name: '雷霆巨岩', t: '巨岩落地放出閃電' },
  { a: 'multi', b: 'eye', name: '百步穿楊', t: '箭的暴擊傷害多五成' },
  { a: 'fox', b: 'eagle', name: '風助火勢', t: '火狐的火範圍加大六成' },
  { a: 'turtle', b: 'deer', name: '生命之泉', t: '靈鹿回血變成兩倍' },
  { a: 'tiger', b: 'bear', name: '猛獸搭檔', t: '打暈的怪被雷虎咬兩倍痛' },
  { a: 'roar', b: 'pack', name: '萬獸奔騰', t: '獸群一次多來一倍' },
  { a: 'thorn', b: 'star', name: '荊棘火海', t: '荊棘又毒又燒，多痛四成', id: 'fire_thorn' },
];
export const LIVE_PAIRS = PAIRS.filter((p) => [p.a, p.b].every((id) => LIVE_ARTS.some((a) => a.id === id)));
export const PAIR_BY_ID = Object.fromEntries(PAIRS.filter((p) => p.id).map((p) => [p.id, p]));
// 丹藥：神通都圓滿、能選的不夠三個時補進來，吃了馬上有效，可以一直拿
export const PILLS = [
  { id: 'feast', name: '仙丹', school: 'guard', icon: 'art_feast', v: [0.4], t: ['立刻回復四成血'] },
  { id: 'pill_atk', name: '虎力丹', school: 'phys', icon: 'ic_power', v: [0.08], t: ['這一關攻擊多 8%'] },
  { id: 'pill_shield', name: '金剛丹', school: 'guard', icon: 'grp_def', v: [0.3], t: ['立刻得到三成血的護盾'] },
];
export const PILL_BY_ID = Object.fromEntries(PILLS.map((p) => [p.id, p]));
// 節奏：以「一波的怪」為單位。first＝第一次在第一波打倒幾成時，every＝之後每隔幾波的量；maxKinds＝最多帶幾種（帶滿就只會出升階，流派才會成形）
export const PACE = { first: 0.35, every: 0.75, maxKinds: 4, slow: 24 };       // slow：打得慢的人最多隔幾秒也會給一次，不然越弱越拿不到
// 傷害來源（結算頁的傷害統計用）：標籤 → 名稱與顏色
export const SRC_INFO = {
  star: ['答題大招', '#ffd23f'], arrow: ['主角攻擊', '#f4a742'], art: ['其他神通', '#e8823c'], mage: ['魔法師', '#a06bff'], spell: ['符咒', '#e0556b'], chain: ['五行大招', '#ffd23f'], brk: ['打斷 Boss', '#ff8a5a'], summon: ['召喚獸', '#d9a52a'], beast: ['靈獸', '#4f9a4a'],
  tornado: ['龍捲風', '#2fb6c8'], bolt: ['落雷', '#b24be8'], ice: ['冰柱', '#4aa8ff'], thorn: ['荊棘叢', '#4fb534'], rock: ['巨岩', '#c9952a'],
};
// 法術特效分三階（事件的 lv 由 core/skills.js 給）：1 一般、2 變大、3 進化換圖
export const tierOf = (lv) => (lv >= 5 ? 3 : lv >= 3 ? 2 : 1);
