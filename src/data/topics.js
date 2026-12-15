// 題型（規格：筆記/學習系統規格-v1.md）。題目由程式即時產生：每個題型一個 gen(rng)，
// 回傳 { s 題目, a 正解, w [常見錯答…], k 題目代碼（錯題本用，同一題代碼相同） }。
// 正解與錯答可以是數字或字串（分數 "5/7"）；小數一律用整數十分位算再轉字串，避免 0.1+0.2 的誤差。
const R = (rng, lo, hi) => lo + rng.int(hi - lo + 1);          // lo～hi 的整數
const dec = (t) => (t / 10).toFixed(1).replace(/\.0$/, '');    // 十分位整數 → "3.6"
const neg = (n) => (n < 0 ? `(−${-n})` : String(n));           // 題目裡的負數加括號
const sgn = (n) => (n < 0 ? `−${-n}` : String(n));              // 選項裡的負數用全形減號

export const TOPICS = [
  { id: 'add20', hint: '湊十：先補到 10，再加剩下的', name: '20 以內加法', grade: '一年級', gen(rng) {
    const a = R(rng, 2, 12), b = R(rng, 2, 20 - a), p = a + b;
    return { s: `${a} + ${b} = ?`, a: p, w: [p + 1, p - 1, p + 10, p - 2], k: `${Math.min(a, b)}+${Math.max(a, b)}` };
  } },
  { id: 'sub20', hint: '先減到 10，再減剩下的', name: '20 以內減法', grade: '一年級', gen(rng) {
    const a = R(rng, 6, 20), b = R(rng, 2, a - 1), p = a - b;
    return { s: `${a} − ${b} = ?`, a: p, w: [p + 1, p - 1, a + b, p + 2].filter((v) => v >= 0), k: `${a}-${b}` };
  } },
  { id: 'add100', hint: '個位加個位、十位加十位，滿十要進位', name: '100 以內加減', grade: '二年級', gen(rng) {
    if (rng.next() < 0.5) {
      const a = R(rng, 12, 79), b = R(rng, 11, 99 - a), p = a + b;
      return { s: `${a} + ${b} = ?`, a: p, w: [p - 10, p + 10, p + 1, p - 1], k: `${a}+${b}` };   // 忘了進位差 10
    }
    const a = R(rng, 30, 99), b = R(rng, 11, a - 5), p = a - b;
    return { s: `${a} − ${b} = ?`, a: p, w: [p + 10, p - 10, p + 1, p - 1].filter((v) => v >= 0), k: `${a}-${b}` };
  } },
  { id: 'mul25', hint: '連加幾次：3×4＝3+3+3+3', name: '乘法 2、3、4、5', grade: '二年級', gen: (rng) => mulFact(R(rng, 2, 5), R(rng, 1, 9)) },
  { id: 'mul99', hint: '背不起來就拆開：7×8＝7×4×2', name: '九九乘法', grade: '二、三年級', gen: (rng) => mulFact(R(rng, 2, 9), R(rng, 1, 9)) },
  { id: 'div', hint: '想「幾乘幾等於它」：24÷6，因為 6×4＝24', name: '除法（九九反推）', grade: '三年級', gen(rng) {
    const b = R(rng, 2, 9), p = R(rng, 2, 9), a = b * p;
    return { s: `${a} ÷ ${b} = ?`, a: p, w: [p + 1, p - 1, b, p + 2], k: `${a}/${b}` };
  } },
  { id: 'add1000', hint: '由個位往上算，記得進位、借位', name: '三位數加減', grade: '三年級', gen(rng) {
    if (rng.next() < 0.5) {
      const a = R(rng, 105, 699), b = R(rng, 105, 999 - a), p = a + b;
      return { s: `${a} + ${b} = ?`, a: p, w: [p - 10, p - 100, p + 10, p + 1], k: `${a}+${b}` };
    }
    const a = R(rng, 300, 999), b = R(rng, 105, a - 50), p = a - b;
    return { s: `${a} − ${b} = ?`, a: p, w: [p + 10, p + 100, p - 10, p - 1], k: `${a}-${b}` };
  } },
  { id: 'mul21', hint: '拆成十位和個位分別乘，再加起來', name: '二位數 × 一位數', grade: '三、四年級', gen(rng) {
    const a = R(rng, 12, 98), b = R(rng, 2, 9), p = a * b, t = Math.floor(a / 10), o = a % 10;
    return { s: `${a} × ${b} = ?`, a: p, w: [t * b * 10 + (o * b) % 10, p + 10, p - 10, p + b], k: `${a}x${b}` };   // 第一個錯答＝忘了進位
  } },
  { id: 'frac', hint: '同分母只加減分子，分母不動', name: '同分母分數加減', grade: '四年級', gen(rng) {
    const d = R(rng, 3, 12);
    if (rng.next() < 0.5) {
      const x = R(rng, 1, d - 2), y = R(rng, 1, d - 1 - x);
      return { s: `${x}/${d} + ${y}/${d} = ?`, a: `${x + y}/${d}`, w: [`${x + y}/${d + d}`, `${x + y + 1}/${d}`, `${Math.max(1, x + y - 1)}/${d}`], k: `${x}/${d}+${y}/${d}` };   // 分母也相加是最常見的錯
    }
    const x = R(rng, 2, d - 1), y = R(rng, 1, x - 1);
    return { s: `${x}/${d} − ${y}/${d} = ?`, a: `${x - y}/${d}`, w: [`${x - y}/${d * 2}`, `${x - y + 1}/${d}`, `${x + y}/${d}`], k: `${x}/${d}-${y}/${d}` };
  } },
  { id: 'dec', hint: '小數點對齊再加減', name: '一位小數加減', grade: '四、五年級', gen(rng) {
    if (rng.next() < 0.5) {
      const a = R(rng, 11, 89), b = R(rng, 11, 99 - a), p = a + b;
      return { s: `${dec(a)} + ${dec(b)} = ?`, a: dec(p), w: [dec(p - 10), dec(p + 1), dec(p + 10), dec(p - 1)], k: `${a}d+${b}` };
    }
    const a = R(rng, 30, 99), b = R(rng, 11, a - 5), p = a - b;
    return { s: `${dec(a)} − ${dec(b)} = ?`, a: dec(p), w: [dec(p + 10), dec(p - 1), dec(p + 1), dec(p - 10)].filter((v) => !v.startsWith('-')), k: `${a}d-${b}` };
  } },
  { id: 'mix', hint: '先乘除、後加減；有括號先算括號', name: '四則混合（先乘除後加減）', grade: '五年級', gen(rng) {
    const a = R(rng, 2, 20), b = R(rng, 2, 9), c = R(rng, 2, 9);
    if (rng.next() < 0.5) {
      const p = a + b * c;
      return { s: `${a} + ${b} × ${c} = ?`, a: p, w: [(a + b) * c, p + 1, p - b], k: `${a}+${b}x${c}` };   // 由左到右算＝(a+b)×c
    }
    const big = b * c + R(rng, 1, 30), p = big - b * c;
    return { s: `${big} − ${b} × ${c} = ?`, a: p, w: [(big - b) * c, p + 1, p + b].filter((v) => v >= 0 && v !== p), k: `${big}-${b}x${c}` };
  } },
  { id: 'neg', hint: '減負數等於加正數；同號相加、異號相減', name: '正負數加減', grade: '國一', gen(rng) {
    const a = R(rng, -15, 15) || 3, b = R(rng, -15, 15) || -4, minus = rng.next() < 0.5, p = minus ? a - b : a + b;
    return { s: `${neg(a)} ${minus ? '−' : '+'} ${neg(b)} = ?`, a: sgn(p), w: [sgn(-p || 1), sgn(minus ? a + b : a - b), sgn(p + 1), sgn(p - 1)], k: `${a}${minus ? '-' : '+'}${b}` };   // 正負號弄反
  } },
  { id: 'eq1', hint: '常數移到另一邊要變號，再除以係數', name: '一元一次方程式', grade: '國一', gen(rng) {
    const x = R(rng, 1, 12), a = R(rng, 2, 9), b = R(rng, 1, 20), c = a * x + b;
    return { s: `${a}x + ${b} = ${c}，x = ?`, a: x, w: [x + 1, x - 1, (c + b) / a, c - b].filter((v) => Number.isInteger(v) && v >= 0), k: `${a}x+${b}=${c}` };   // 移項忘了變號
  } },
  // 國二到高一（2026-12-15 補）。題目一律「算得出整數或簡單分數」，錯答是常見的算錯方式
  { id: 'sq', hint: '找哪個數自己乘自己等於它', name: '平方根', grade: '國二', gen(rng) {
    const n = R(rng, 2, 20), p = n * n;
    return { s: `√${p} = ?`, a: n, w: [n + 1, n - 1, p % 2 === 0 ? p / 2 : n + 2, n * 2], k: `sqrt${p}` };   // 錯答：差 1、除以 2、乘 2
  } },
  { id: 'pyth', hint: '斜邊的平方＝兩股的平方相加', name: '畢氏定理', grade: '國二', gen(rng) {
    const [a, b, c] = rng.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [9, 12, 15], [7, 24, 25], [12, 16, 20], [20, 21, 29], [15, 20, 25], [9, 40, 41]]);
    if (rng.next() < 0.5) return { s: `直角三角形兩股長 ${a}、${b}，斜邊長 = ?`, a: c, w: [a + b, c + 1, c - 1, b - a], k: `py${a},${b}` };   // 錯答：兩股相加
    return { s: `直角三角形斜邊長 ${c}、一股長 ${a}，另一股長 = ?`, a: b, w: [c - a, b + 1, b - 1, c + a], k: `pyc${c},${a}` };
  } },
  { id: 'poly', hint: '(x+a)(x+b) 的一次項係數是 a+b', name: '乘法公式展開', grade: '國二', gen(rng) {
    const a = R(rng, 1, 9), b = R(rng, 1, 9);
    return { s: `(x + ${a})(x + ${b}) = x² + □x + ${a * b}，□ = ?`, a: a + b, w: [a * b, a + b + 1, a + b - 1, Math.abs(a - b) || 11], k: `poly${a},${b}` };   // 錯答：把兩數相乘
  } },
  { id: 'exp', hint: '同底相乘，指數相加', name: '次方與指數', grade: '國二', gen(rng) {
    if (rng.next() < 0.5) {
      const b = rng.pick([2, 3, 4, 5]), n = R(rng, 2, b === 2 ? 7 : 4), v = b ** n;
      return { s: `${b}^${n} = ?`, a: v, w: [b * n, v + b, v - b, b ** (n - 1)], k: `pow${b}^${n}` };         // 錯答：把次方當成乘法
    }
    const b = rng.pick([2, 3, 5, 10]), m = R(rng, 2, 6), n = R(rng, 2, 6);
    return { s: `${b}^${m} × ${b}^${n} = ${b}^?`, a: m + n, w: [m * n, m + n + 1, m + n - 1, Math.abs(m - n) || 9], k: `exp${b},${m},${n}` };   // 同底相乘指數相加
  } },
  { id: 'quad', hint: '找兩數：相加＝一次項係數、相乘＝常數項', name: '一元二次方程式', grade: '國三', gen(rng) {
    const r1 = R(rng, 1, 8), r2 = R(rng, r1 + 1, 9), S = r1 + r2, P = r1 * r2;
    return { s: `x² − ${S}x + ${P} = 0，較大的根 = ?`, a: r2, w: [r1, S, r2 + 1, P], k: `quad${r1},${r2}` };
  } },
  { id: 'prob', hint: '機率＝符合的個數 ÷ 全部 6 種', name: '機率', grade: '國三', gen(rng) {
    const fr = (n, d) => { const g = ((x, y) => { while (y) [x, y] = [y, x % y]; return x; })(n, d); return d / g === 1 ? String(n / g) : `${n / g}/${d / g}`; };
    let num, s, k;
    if (rng.next() < 0.5) { const t = R(rng, 1, 4); num = 6 - t; s = `擲一顆公正的骰子，點數大於 ${t} 的機率 = ?`; k = `big${t}`; }
    else { const m = rng.pick([2, 3, 6]); num = Math.floor(6 / m); s = `擲一顆公正的骰子，點數是 ${m} 的倍數的機率 = ?`; k = `mul${m}`; }
    const a = fr(num, 6), w = [fr(6 - num, 6), fr(Math.min(5, num + 1), 6), fr(Math.max(1, num - 1), 6), '1/2', '1/3'].filter((v) => v !== a);
    return { s, a, w, k };                                                                                // 錯答：算成相反事件、差一個點數
  } },
  { id: 'log', hint: '問「底的幾次方等於它」', name: '對數', grade: '高一', gen(rng) {
    const b = rng.pick([2, 3, 5, 10]), e = R(rng, 1, b === 10 ? 4 : b === 2 ? 6 : 3), v = b ** e;
    return { s: `以 ${b} 為底，${v} 的對數 = ?`, a: e, w: [e + 1, e + 2, e - 1, b, v / b, e * 2].filter((x) => x > 0 && x !== e), k: `log${b},${e}` };
  } },
  { id: 'trig', hint: '記住 30°、45°、60° 這三組值', name: '特殊角三角函數', grade: '高一', gen(rng) {
    const T = [['sin 30°', '1/2'], ['cos 60°', '1/2'], ['sin 60°', '√3/2'], ['cos 30°', '√3/2'], ['sin 45°', '√2/2'], ['cos 45°', '√2/2'], ['tan 45°', '1'], ['sin 90°', '1'], ['cos 0°', '1'], ['cos 90°', '0'], ['sin 0°', '0']];
    const [q, a] = rng.pick(T), all = ['0', '1/2', '√2/2', '√3/2', '1'];
    return { s: `${q} = ?`, a, w: all.filter((v) => v !== a), k: `trig${q}` };
  } },
  { id: 'seq', hint: '第 n 項＝首項＋(n−1)×公差', name: '等差數列', grade: '高一', gen(rng) {
    const a1 = R(rng, 1, 9), d = R(rng, 2, 7), n = R(rng, 8, 15), v = a1 + (n - 1) * d;
    return { s: `等差數列 ${a1}, ${a1 + d}, ${a1 + 2 * d}, ${a1 + 3 * d}, …，第 ${n} 項 = ?`, a: v, w: [v + d, v - d, a1 + n * d, n * d], k: `seq${a1},${d},${n}` };   // 錯答：項數少算或多算 1
  } },
  { id: 'comb', hint: '選人不分先後；排列才分先後，要多乘順序', name: '排列組合', grade: '高一', gen(rng) {
    const n = R(rng, 4, 9), r = R(rng, 2, 3), P = n * (n - 1) * (r === 3 ? n - 2 : 1), C = P / (r === 3 ? 6 : 2);
    if (rng.next() < 0.6) return { s: `${n} 個人選 ${r} 個當代表，有幾種選法？`, a: C, w: [P, C + n, C - 1, n * r], k: `C${n},${r}` };     // 錯答：把順序也算進去
    return { s: `${n} 人中選 ${r} 人排成一列，有幾種排法？`, a: P, w: [C, P + n, P - 1, n * r], k: `P${n},${r}` };
  } },
];

function mulFact(a, b) {
  const p = a * b;
  return { s: `${a} × ${b} = ?`, a: p, w: [(a + 1) * b, (a - 1) * b, a * (b + 1), a * (b - 1), p + 10, p - 10].filter((v) => v > 0), k: `${Math.min(a, b)}x${Math.max(a, b)}` };
}

export const TOPIC_BY_ID = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const GRADES = [
  ['一年級', ['add20', 'sub20']],
  ['二年級', ['add100', 'mul25', 'mul99']],
  ['三年級', ['mul99', 'div', 'add1000', 'mul21']],
  ['四年級', ['mul21', 'frac', 'dec']],
  ['五年級', ['dec', 'frac', 'mix']],
  ['六年級', ['mix', 'frac', 'dec', 'neg']],
  ['國中', ['neg', 'eq1', 'mix']],
  ['國二', ['sq', 'pyth', 'poly', 'exp']],
  ['國三', ['quad', 'prob', 'poly', 'pyth']],
  ['高一', ['log', 'trig', 'seq', 'comb']],
];
export const DEFAULT_PICK = ['mul99'];
