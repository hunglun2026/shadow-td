// 題型（2027-01-01 Steve：難的題目先拿掉，只留幼兒園到一年級的數學、國語、注音，注音要能發音。做法參考 9x9game）。
// 每個題型一個 gen(rng, lv)，lv 0～2 由淺入深（meta/learn.js 的 levelOf 看他答得好不好決定；不給就出全部範圍），回傳 { s 題目文字（錯題本用）, a 正解, w [錯答…], k 題目代碼, say 要唸的音檔（assets/voice/<say>.mp3）, pic 畫面上的大圖或大字, t 圖旁邊的短句 }。
// 音檔由 tools/build_voice.py 產生：數學與國語是 edge-tts，37 個注音用教育部真人發音。加題目後要重跑那支。
// 以前的二年級到高一 23 種題型在 git 歷史（0.68.0 以前）；舊存檔的答題數要留著，名字放在 RETIRED。
const R = (rng, lo, hi) => lo + rng.int(hi - lo + 1);          // lo～hi 的整數
const near = (n, lo = 0) => [n + 1, n - 1, n + 2, n - 2, n + 3].filter((v) => v >= lo);
const others = (rng, list, not, n = 2) => rng.shuffle(list.filter((x) => !not.includes(x))).slice(0, n);

// 注音 37 個，照教育部順序；第 i 個的音檔是 zy_(i+1)
export const ZHUYIN = [...'ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦㄧㄨㄩ'];
const zyFile = (c) => `zy_${String(ZHUYIN.indexOf(c) + 1).padStart(2, '0')}`;

// 看得懂的圖：[圖, 詞, 整個詞的注音]。看圖選字用單字的，開頭的音全部都用
export const PICS = [
  ['🐟', '魚', 'ㄩˊ'], ['🐦', '鳥', 'ㄋㄧㄠˇ'], ['🐮', '牛', 'ㄋㄧㄡˊ'], ['🐑', '羊', 'ㄧㄤˊ'], ['🐴', '馬', 'ㄇㄚˇ'], ['🐶', '狗', 'ㄍㄡˇ'], ['🐱', '貓', 'ㄇㄠ'], ['🐷', '豬', 'ㄓㄨ'],
  ['🌙', '月', 'ㄩㄝˋ'], ['🔥', '火', 'ㄏㄨㄛˇ'], ['💧', '水', 'ㄕㄨㄟˇ'], ['🌸', '花', 'ㄏㄨㄚ'], ['🚗', '車', 'ㄔㄜ'], ['✋', '手', 'ㄕㄡˇ'], ['👂', '耳', 'ㄦˇ'], ['🚪', '門', 'ㄇㄣˊ'],
  ['🍎', '蘋果', 'ㄆㄧㄥˊ'], ['🍌', '香蕉', 'ㄒㄧㄤ'], ['🍉', '西瓜', 'ㄒㄧ'], ['🍓', '草莓', 'ㄘㄠˇ'], ['🍇', '葡萄', 'ㄆㄨˊ'], ['🐘', '大象', 'ㄉㄚˋ'], ['🐰', '兔子', 'ㄊㄨˋ'], ['🐵', '猴子', 'ㄏㄡˊ'],
  ['🐯', '老虎', 'ㄌㄠˇ'], ['🦁', '獅子', 'ㄕ'], ['🐢', '烏龜', 'ㄨ'], ['🐸', '青蛙', 'ㄑㄧㄥ'], ['🐻', '熊', 'ㄒㄩㄥˊ'], ['🐔', '雞', 'ㄐㄧ'], ['🦆', '鴨子', 'ㄧㄚ'], ['🎂', '蛋糕', 'ㄉㄢˋ'],
  ['⛄', '雪人', 'ㄒㄩㄝˇ'], ['🚌', '公車', 'ㄍㄨㄥ'], ['🎈', '氣球', 'ㄑㄧˋ'], ['⭐', '星星', 'ㄒㄧㄥ'], ['🦋', '蝴蝶', 'ㄏㄨˊ'], ['🥕', '紅蘿蔔', 'ㄏㄨㄥˊ'], ['🍞', '麵包', 'ㄇㄧㄢˋ'], ['🐼', '熊貓', 'ㄒㄩㄥˊ'],
];
const CHARS = PICS.filter((p) => p[1].length === 1), FIRSTS = [...new Set(PICS.map((p) => p[2][0]))];

// 國字認注音：[字, 注音, 放進詞裡唸]（只唸一個字，語音容易唸錯音或聽不清楚）
export const ZI = [
  ['人', 'ㄖㄣˊ', '大人'], ['大', 'ㄉㄚˋ', '大小'], ['小', 'ㄒㄧㄠˇ', '小鳥'], ['山', 'ㄕㄢ', '爬山'], ['水', 'ㄕㄨㄟˇ', '喝水'], ['火', 'ㄏㄨㄛˇ', '火車'], ['日', 'ㄖˋ', '生日'], ['月', 'ㄩㄝˋ', '月亮'],
  ['木', 'ㄇㄨˋ', '木頭'], ['口', 'ㄎㄡˇ', '門口'], ['手', 'ㄕㄡˇ', '小手'], ['天', 'ㄊㄧㄢ', '天空'], ['上', 'ㄕㄤˋ', '上面'], ['下', 'ㄒㄧㄚˋ', '下面'], ['左', 'ㄗㄨㄛˇ', '左邊'], ['右', 'ㄧㄡˋ', '右邊'],
  ['田', 'ㄊㄧㄢˊ', '稻田'], ['雨', 'ㄩˇ', '下雨'], ['風', 'ㄈㄥ', '颱風'], ['雲', 'ㄩㄣˊ', '白雲'], ['花', 'ㄏㄨㄚ', '花朵'], ['草', 'ㄘㄠˇ', '青草'], ['鳥', 'ㄋㄧㄠˇ', '小鳥'], ['魚', 'ㄩˊ', '金魚'],
  ['牛', 'ㄋㄧㄡˊ', '牛奶'], ['羊', 'ㄧㄤˊ', '山羊'], ['馬', 'ㄇㄚˇ', '白馬'], ['狗', 'ㄍㄡˇ', '小狗'], ['貓', 'ㄇㄠ', '小貓'], ['土', 'ㄊㄨˇ', '泥土'], ['心', 'ㄒㄧㄣ', '開心'], ['家', 'ㄐㄧㄚ', '回家'],
  ['門', 'ㄇㄣˊ', '大門'], ['車', 'ㄔㄜ', '汽車'], ['書', 'ㄕㄨ', '書包'], ['我', 'ㄨㄛˇ', '我們'], ['你', 'ㄋㄧˇ', '你們'], ['三', 'ㄙㄢ', '三個'], ['四', 'ㄙˋ', '四個'], ['五', 'ㄨˇ', '五個'], ['六', 'ㄌㄧㄡˋ', '六個'], ['九', 'ㄐㄧㄡˇ', '九個'],
];
export const OPP = [['大', '小'], ['上', '下'], ['左', '右'], ['多', '少'], ['高', '矮'], ['長', '短'], ['開', '關'], ['來', '去'], ['前', '後'], ['快', '慢'], ['冷', '熱'], ['哭', '笑'], ['黑', '白'], ['裡', '外']];
// 量詞：[圖, 名詞, 正確量詞, 不可能對的量詞]
export const MEAS = [
  ['🐟', '魚', '條', ['本', '輛', '朵']], ['🐶', '小狗', '隻', ['本', '輛', '朵']], ['🚗', '汽車', '輛', ['朵', '隻', '本']], ['📖', '書', '本', ['隻', '朵', '條']], ['🌸', '花', '朵', ['輛', '隻', '本']],
  ['🌳', '大樹', '棵', ['本', '輛', '張']], ['☂️', '雨傘', '把', ['隻', '朵', '本']], ['🐮', '牛', '頭', ['本', '朵', '張']], ['🏠', '房子', '間', ['隻', '朵', '條']], ['👕', '衣服', '件', ['隻', '輛', '棵']], ['✈️', '飛機', '架', ['朵', '本', '條']], ['👟', '鞋子', '雙', ['本', '朵', '棵']],
];
const COUNT = ['🍎', '⭐', '🐟', '🌸', '🎈', '🍓', '🐥', '🍪'];
const add = (a, b) => ({ s: `${a} + ${b} = ?`, a: a + b, w: near(a + b), k: `${Math.min(a, b)}+${Math.max(a, b)}`, say: `add_${a}_${b}` });
const sub = (a, b) => ({ s: `${a} − ${b} = ?`, a: a - b, w: near(a - b), k: `${a}-${b}`, say: `sub_${a}_${b}` });

export const TOPICS = [
  // 數學
  { id: 'count', sub: '數學', grade: '幼兒園', name: '數一數', hint: '用手指一個一個點著數', gen(rng, lv = 2) {
    const n = R(rng, 2, [5, 8, 10][lv]), e = rng.pick(COUNT);
    return { s: `${e.repeat(n)} 有幾個？`, a: n, w: near(n, 1), k: `${n}`, pic: e.repeat(n), t: '有幾個？', say: 'q_count' };
  } },
  { id: 'after', sub: '數學', grade: '幼兒園', name: '下一個數', hint: '照順序往下數', gen(rng, lv = 2) {
    const n = R(rng, 1, [5, 9, 17][lv]);
    return { s: `${n}、${n + 1}、${n + 2}、？`, a: n + 3, w: near(n + 3, 1), k: `${n}`, t: '下一個是？', say: 'q_after' };
  } },
  { id: 'big', sub: '數學', grade: '幼兒園', name: '哪個最大', hint: '數數時比較晚數到的比較大', gen(rng, lv = 2) {
    const a = R(rng, 3, [6, 9, 10][lv]), b = R(rng, 1, a - 2), c = R(rng, b + 1, a - 1);
    return { s: `${[a, b, c].sort((x, y) => x - y).join('、')}，哪個最大？`, a, w: [b, c], k: `${a}>${b}>${c}`, t: '哪個最大？', say: 'q_big' };
  } },
  { id: 'add10', sub: '數學', grade: '幼兒園', name: '10 以內加法', hint: '把兩邊合起來一起數', gen(rng, lv = 2) { const top = [5, 7, 9][lv], a = R(rng, 1, top - 1); return add(a, R(rng, 1, top - a)); } },
  { id: 'sub10', sub: '數學', grade: '一年級', name: '10 以內減法', hint: '拿走幾個，數剩下的', gen(rng, lv = 2) { const a = R(rng, 3, [5, 7, 10][lv]); return sub(a, R(rng, 1, a - 1)); } },
  { id: 'add20', sub: '數學', grade: '一年級', name: '20 以內加法', hint: '湊十：先補到 10，再加剩下的', gen(rng) { const a = R(rng, 2, 9); return add(a, R(rng, 11 - a, 9)); } },
  { id: 'sub20', sub: '數學', grade: '一年級', name: '20 以內減法', hint: '先減到 10，再減剩下的', gen(rng) { const a = R(rng, 11, 18); return sub(a, R(rng, a - 9, 9)); } },
  // 注音
  { id: 'zyhear', sub: '注音', grade: '幼兒園', name: '聽聲音選注音', hint: '點喇叭可以再聽一次', gen(rng, lv = 2) {
    const c = rng.pick(ZHUYIN), i = ZHUYIN.indexOf(c);
    if (!lv) return { s: `聽聲音：${c}`, a: c, w: others(rng, ZHUYIN.filter((x, j) => Math.abs(j - i) > 5), [c]), k: c, pic: '🔊', t: '聽到哪一個？', say: zyFile(c) };      // 剛開始：錯答離得遠，不考容易搞混的                                              // 錯答從附近的挑（同一類的音容易搞混），再加一個遠的
    return { s: `聽聲音：${c}`, a: c, w: [rng.pick(ZHUYIN.slice(Math.max(0, i - 3), i + 4).filter((x) => x !== c)), ...others(rng, ZHUYIN, [c])], k: c, pic: '🔊', t: '聽到哪一個？', say: zyFile(c) };
  } },
  { id: 'zyfirst', sub: '注音', grade: '幼兒園', name: '開頭是什麼音', hint: '把詞慢慢唸，聽第一個音', gen(rng) {
    const [e, w, z] = rng.pick(PICS);
    return { s: `${w}，開頭是什麼音？`, a: z[0], w: others(rng, FIRSTS, [z[0]]), k: w, pic: e, t: `${w}　開頭的音`, say: `w_${PICS.findIndex((p) => p[1] === w)}` };
  } },
  { id: 'zyread', sub: '注音', grade: '一年級', name: '拼一拼選圖', hint: '把注音連起來唸', gen(rng) {
    const [e, w, z] = rng.pick(CHARS);
    return { s: `${z} 是哪一個？（${w}）`, a: e, w: others(rng, CHARS.map((p) => p[0]), [e]), k: w, pic: z, t: '是哪一個？', say: 'q_read' };
  } },
  // 國語
  { id: 'pic', sub: '國語', grade: '幼兒園', name: '看圖選字', hint: '想想這個字長什麼樣子', gen(rng) {
    const [e, w] = rng.pick(CHARS);
    return { s: `${e} 是哪個字？`, a: w, w: others(rng, CHARS.map((p) => p[1]), [w]), k: w, pic: e, t: '是哪個字？', say: `p_${CHARS.findIndex((p) => p[1] === w)}` };
  } },
  { id: 'zi', sub: '國語', grade: '一年級', name: '國字怎麼唸', hint: '先唸出來，再一個音一個音拼', gen(rng) {
    const i = rng.int(ZI.length), [c, z] = ZI[i];
    return { s: `「${c}」怎麼唸？`, a: z, w: others(rng, [...new Set(ZI.map((x) => x[1]))], [z]), k: c, pic: c, t: '怎麼唸？', say: `zi_${i}` };
  } },
  { id: 'opp', sub: '國語', grade: '一年級', name: '相反詞', hint: '想想相反的樣子', gen(rng) {
    const i = rng.int(OPP.length), f = rng.int(2), c = OPP[i][f], a = OPP[i][1 - f];
    return { s: `「${c}」的相反是？`, a, w: others(rng, OPP.flat(), [a, c]), k: c, pic: c, t: '相反是？', say: `opp_${i}_${f}` };
  } },
  { id: 'meas', sub: '國語', grade: '一年級', name: '量詞', hint: '平常怎麼說就怎麼選', gen(rng) {
    const i = rng.int(MEAS.length), [e, n, a, w] = MEAS[i];
    return { s: `一（　）${n}`, a, w, k: n, pic: e, t: `一（　）${n}`, say: `m_${i}` };
  } },
];

// 要預錄的句子：[檔名, 唸什麼]。tools/build_voice.py 讀這份；37 個注音另外用教育部的錄音
export function voiceList() {
  const out = [['q_count', '數數看，有幾個？'], ['q_after', '下一個數字是多少？'], ['q_big', '哪一個數字最大？'], ['q_read', '拼拼看，是哪一個？']];
  for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) out.push([`add_${a}_${b}`, `${a}加${b}，等於多少？`]);
  for (let a = 3; a <= 18; a++) for (let b = 1; b <= 9; b++) if (a <= 10 ? b < a : a - b <= 9) out.push([`sub_${a}_${b}`, `${a}減${b}，等於多少？`]);
  PICS.forEach((p, i) => out.push([`w_${i}`, `${p[1]}，開頭是什麼音？`]));
  CHARS.forEach((p, i) => out.push([`p_${i}`, `${p[1]}，是哪一個字？`]));
  ZI.forEach((z, i) => out.push([`zi_${i}`, `${z[2]}的${z[0]}，怎麼唸？`]));
  OPP.forEach((o, i) => [0, 1].forEach((f) => out.push([`opp_${i}_${f}`, `${o[f]}的相反，是什麼？`])));
  MEAS.forEach((m, i) => out.push([`m_${i}`, `一什麼${m[1]}？`]));
  return out;
}

export const TOPIC_BY_ID = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
const by = (f) => TOPICS.filter(f).map((t) => t.id);
export const GRADES = [
  ['幼兒園', by((t) => t.grade === '幼兒園')],
  ['一年級', by((t) => t.grade === '一年級')],
  ['全部混著練', by(() => true)],
  ['只練數學', by((t) => t.sub === '數學')],
  ['只練注音', by((t) => t.sub === '注音')],
  ['只練國語', by((t) => t.sub === '國語')],
];
export const DEFAULT_PICK = GRADES[0][1];
export const RETIRED = { add100: '100 以內加減', mul25: '乘法 2、3、4、5', mul99: '九九乘法', div: '除法', add1000: '三位數加減', mul21: '二位數 × 一位數', frac: '分數加減', dec: '小數加減', mix: '四則混合', neg: '正負數加減', eq1: '一元一次方程式', sq: '平方根', pyth: '畢氏定理', poly: '乘法公式展開', exp: '次方與指數', quad: '一元二次方程式', prob: '機率', log: '對數', trig: '特殊角三角函數', seq: '等差數列', comb: '排列組合' };
export const topicName = (id) => (TOPIC_BY_ID[id] ? TOPIC_BY_ID[id].name : RETIRED[id] || '');
