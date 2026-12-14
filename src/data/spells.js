// 六元素 x 三種稀有度（白、藍、紫）共 18 張牌。倍率是「主角攻擊力的倍數」。
// role：傷害／控場／輔助。desc 是給學生看的說明，hint 是元素反應提示。
// kind：blast 瞬間範圍／zone 持續區域／summon 召喚／chain 連鎖閃電／strike 落雷／heal 回復
// mark：打到怪時留下的狀態（wet 濕、burn 燃燒、poison 中毒），給「元素反應」用，見 core/reactions.js
export const ELEMENTS = ['fire', 'water', 'earth', 'wind', 'thunder', 'wood'];
export const EL_NAME = { fire: '火', water: '水', earth: '土', wind: '風', thunder: '雷', wood: '木' };
export const EL_COLOR = { fire: 0xff7a45, water: 0x4aa8ff, earth: 0xe0b23a, wind: 0x42c8d8, thunder: 0xd16bff, wood: 0x6fcf4a };
// 介面標題列用的墨色版（降彩度、偏暗，跟紙張與墨線搭；EL_CSS 是卡牌與戰場用的亮色）
export const EL_INK = { fire: '#b4522f', water: '#3f6e9c', earth: '#a47a1e', wind: '#3b8386', thunder: '#76559c', wood: '#4d7a37' };
export const EL_CSS = { fire: '#ff7a45', water: '#4aa8ff', earth: '#d9a52a', wind: '#2fb6c8', thunder: '#b24be8', wood: '#4fb534' };
export const RARITY_NAME = ['白', '藍', '紫'];

export const SPELLS = {
  fire: [
    { name: '火球', kind: 'blast', radius: 110, pct: 3.0, role: '傷害', mark: { burn: 3 },
      desc: '爆炸打傷範圍內的怪，並把牠們點燃。', hint: '火打到被凍住的怪＝融化（傷害 x2）；打到濕的怪＝蒸發（x1.5）' },
    { name: '烈焰', kind: 'zone', radius: 100, pct: 1.0, role: '傷害', zone: { dur: 3, dps: 1.8 }, mark: { burn: 3 },
      desc: '地上燒起火焰 3 秒，站在裡面的怪會持續受傷。', hint: '火打到中毒的怪＝毒爆（爆炸傷害周圍的怪）' },
    { name: '熔岩', kind: 'zone', radius: 170, pct: 0.5, role: '傷害', zone: { dur: 6, dps: 5.0 }, mark: { burn: 3 },
      desc: '一大片熔岩燃燒 6 秒，是最強的持續傷害。', hint: '風吹過燃燒的怪，火會擴散給旁邊的怪' },
  ],
  water: [
    { name: '冰錐', kind: 'blast', radius: 60, pct: 1.0, role: '控場', freeze: 2, mark: { wet: 6 },
      desc: '凍住最近的一隻怪 2 秒，牠也會變濕。', hint: '凍住的怪被火打＝融化（x2）、被土打＝碎冰（x2.5）' },
    { name: '水牢', kind: 'zone', radius: 120, pct: 3.5, role: '控場', zone: { dur: 6, slow: 0.7 }, mark: { wet: 6 },
      desc: '水潭讓怪變慢 30% 並弄濕牠們，持續 6 秒。', hint: '濕的怪被雷打＝感電（電流跳到旁邊的怪）' },
    { name: '漩渦', kind: 'zone', radius: 150, pct: 0, role: '控場', zone: { dur: 8, dps: 1.0, pull: 70 }, mark: { wet: 6 },
      desc: '把怪吸到中間聚成一團，持續 8 秒。', hint: '聚在一起再放範圍牌最划算；濕的怪怕雷' },
  ],
  earth: [
    { name: '石突', kind: 'blast', radius: 70, pct: 1.0, role: '控場', stun: 1,
      desc: '石頭從地面冒出，打傷並眩暈怪 1 秒。', hint: '土打到凍住的怪＝碎冰（傷害 x2.5）' },
    { name: '岩刺', kind: 'blast', radius: 140, pct: 3.0, role: '控場', stun: 2,
      desc: '一大片岩刺打傷範圍內的怪，眩暈 2 秒。', hint: '對守衛將軍先眩暈再輸出，傷害變 1.5 倍' },
    { name: '石獸', kind: 'summon', pct: 1.0, role: '傷害', summon: { dur: 12, every: 0.8, range: 110 },
      desc: '召喚石獸幫忙打怪 12 秒。', hint: '石獸的攻擊也算土系，打凍住的怪會碎冰' },
  ],
  wind: [
    { name: '微風', kind: 'blast', radius: 120, pct: 1.0, role: '控場', knock: 60,
      desc: '把怪往後吹一小段，給你多一點時間。', hint: '風吹過燃燒或中毒的怪，狀態會擴散給旁邊的怪' },
    { name: '強風', kind: 'blast', radius: 150, pct: 2.0, role: '控場', knock: 130,
      desc: '把怪往後吹很遠，大怪也推得動（守衛將軍除外）。', hint: '先放火或毒，再放風，讓傷害擴散' },
    { name: '龍捲', kind: 'blast', radius: 140, pct: 8.0, role: '傷害', knock: 90, launchChance: 0.3,
      desc: '龍捲風造成很高傷害，有機會把怪吹飛並眩暈。', hint: '風吹過燃燒或中毒的怪，狀態會擴散' },
  ],
  thunder: [
    { name: '閃電', kind: 'chain', radius: 90, pct: 1.8, role: '傷害', chain: { n: 2, range: 170, falloff: 0.6 },
      desc: '劈中一隻怪，電流再跳到附近 2 隻。', hint: '濕的怪被雷打＝感電（跳 3 隻，每隻 80% 傷害）' },
    { name: '雷網', kind: 'blast', radius: 140, pct: 2.0, role: '控場', stun: 1.2,
      desc: '電網罩住範圍內的怪，麻痺 1.2 秒。', hint: '先用水再用雷，效果最好' },
    { name: '雷霆', kind: 'strike', pct: 2.2, role: '傷害', strike: { n: 5, stun: 0.5 },
      desc: '從天上落下 5 道閃電，隨機劈中場上的怪。', hint: '不用瞄準，場上怪多的時候最強' },
  ],
  wood: [
    { name: '回春', kind: 'heal', role: '輔助', heal: { pct: 0.12, shield: 10 },
      desc: '主角回復 12% 血量，並獲得 10 點護盾。', hint: '血量快沒了再放，放在哪裡都可以' },
    { name: '荊棘', kind: 'zone', radius: 130, pct: 0, role: '控場', zone: { dur: 6, dps: 1.2, slow: 0.6 }, mark: { poison: 5 },
      desc: '長出荊棘困住怪（減速 40%），讓牠們中毒。', hint: '火打到中毒的怪＝毒爆；風會把毒擴散' },
    { name: '樹靈', kind: 'summon', pct: 0.8, role: '輔助', summon: { dur: 12, every: 0.8, range: 110, heal: { every: 3, pct: 0.03 } },
      desc: '召喚樹靈幫忙打怪 12 秒，還會替主角回血。', hint: '想撐久一點，就放樹靈' },
  ],
};

// 局內牌的階級（1~10）：答題與合成讓同一張牌越變越強。階級只放大效果，牌種（3 種/元素）抽到就固定
export const MAX_LV = 10;
export const LV_MUL = [1, 1.4, 1.9, 2.6, 3.5, 4.7, 6.2, 8, 10, 12.5];           // 傷害倍率
export const lvTier = (lv) => (lv >= 10 ? 3 : lv >= 7 ? 2 : lv >= 4 ? 1 : 0);   // 外框顏色：白 藍 紫 金
export const TIER_NAME = ['普通', '稀有', '史詩', '傳說'];
export const TIER_COLOR = [0xd8ccb0, 0x4a7fc0, 0x8a55c0, 0xe3a72f];   // 美術 v2：降一點彩度配紙張
export const TIER_CSS = ['#5a4a70', '#1d5fc0', '#6a2fc0', '#c76a14'];
export const spellOf = (el, r) => SPELLS[el][r];

// 元素反應說明（圖鑑與提示用）
export const REACTIONS = [
  { name: '融化', how: '凍住的怪被火打', effect: '傷害 x2，解除冰凍' },
  { name: '蒸發', how: '濕的怪被火打', effect: '傷害 x1.5' },
  { name: '碎冰', how: '凍住的怪被土打', effect: '傷害 x2.5，解除冰凍' },
  { name: '感電', how: '濕的怪被雷打', effect: '電流再跳 3 隻，各 80% 傷害' },
  { name: '毒爆', how: '中毒的怪被火打', effect: '爆炸傷害周圍的怪' },
  { name: '擴散', how: '燃燒或中毒的怪被風吹', effect: '狀態傳給旁邊的怪' },
];
