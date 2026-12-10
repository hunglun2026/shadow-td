// 題型（規格：筆記/學習系統規格-v1.md）。題目由程式即時產生：每個題型一個 gen(rng)，
// 回傳 { s 題目, a 正解, w [常見錯答…], k 題目代碼（錯題本用，同一題代碼相同） }。
// 正解與錯答可以是數字或字串（分數 "5/7"）；小數一律用整數十分位算再轉字串，避免 0.1+0.2 的誤差。
const R = (rng, lo, hi) => lo + rng.int(hi - lo + 1);          // lo～hi 的整數
const dec = (t) => (t / 10).toFixed(1).replace(/\.0$/, '');    // 十分位整數 → "3.6"
const neg = (n) => (n < 0 ? `(−${-n})` : String(n));           // 題目裡的負數加括號
const sgn = (n) => (n < 0 ? `−${-n}` : String(n));              // 選項裡的負數用全形減號

export const TOPICS = [
  { id: 'add20', name: '20 以內加法', grade: '一年級', gen(rng) {
    const a = R(rng, 2, 12), b = R(rng, 2, 20 - a), p = a + b;
    return { s: `${a} + ${b} = ?`, a: p, w: [p + 1, p - 1, p + 10, p - 2], k: `${Math.min(a, b)}+${Math.max(a, b)}` };
  } },
  { id: 'sub20', name: '20 以內減法', grade: '一年級', gen(rng) {
    const a = R(rng, 6, 20), b = R(rng, 2, a - 1), p = a - b;
    return { s: `${a} − ${b} = ?`, a: p, w: [p + 1, p - 1, a + b, p + 2].filter((v) => v >= 0), k: `${a}-${b}` };
  } },
  { id: 'add100', name: '100 以內加減', grade: '二年級', gen(rng) {
    if (rng.next() < 0.5) {
      const a = R(rng, 12, 79), b = R(rng, 11, 99 - a), p = a + b;
      return { s: `${a} + ${b} = ?`, a: p, w: [p - 10, p + 10, p + 1, p - 1], k: `${a}+${b}` };   // 忘了進位差 10
    }
    const a = R(rng, 30, 99), b = R(rng, 11, a - 5), p = a - b;
    return { s: `${a} − ${b} = ?`, a: p, w: [p + 10, p - 10, p + 1, p - 1].filter((v) => v >= 0), k: `${a}-${b}` };
  } },
  { id: 'mul25', name: '乘法 2、3、4、5', grade: '二年級', gen: (rng) => mulFact(R(rng, 2, 5), R(rng, 1, 9)) },
  { id: 'mul99', name: '九九乘法', grade: '二、三年級', gen: (rng) => mulFact(R(rng, 2, 9), R(rng, 1, 9)) },
  { id: 'div', name: '除法（九九反推）', grade: '三年級', gen(rng) {
    const b = R(rng, 2, 9), p = R(rng, 2, 9), a = b * p;
    return { s: `${a} ÷ ${b} = ?`, a: p, w: [p + 1, p - 1, b, p + 2], k: `${a}/${b}` };
  } },
  { id: 'add1000', name: '三位數加減', grade: '三年級', gen(rng) {
    if (rng.next() < 0.5) {
      const a = R(rng, 105, 699), b = R(rng, 105, 999 - a), p = a + b;
      return { s: `${a} + ${b} = ?`, a: p, w: [p - 10, p - 100, p + 10, p + 1], k: `${a}+${b}` };
    }
    const a = R(rng, 300, 999), b = R(rng, 105, a - 50), p = a - b;
    return { s: `${a} − ${b} = ?`, a: p, w: [p + 10, p + 100, p - 10, p - 1], k: `${a}-${b}` };
  } },
  { id: 'mul21', name: '二位數 × 一位數', grade: '三、四年級', gen(rng) {
    const a = R(rng, 12, 98), b = R(rng, 2, 9), p = a * b, t = Math.floor(a / 10), o = a % 10;
    return { s: `${a} × ${b} = ?`, a: p, w: [t * b * 10 + (o * b) % 10, p + 10, p - 10, p + b], k: `${a}x${b}` };   // 第一個錯答＝忘了進位
  } },
  { id: 'frac', name: '同分母分數加減', grade: '四年級', gen(rng) {
    const d = R(rng, 3, 12);
    if (rng.next() < 0.5) {
      const x = R(rng, 1, d - 2), y = R(rng, 1, d - 1 - x);
      return { s: `${x}/${d} + ${y}/${d} = ?`, a: `${x + y}/${d}`, w: [`${x + y}/${d + d}`, `${x + y + 1}/${d}`, `${Math.max(1, x + y - 1)}/${d}`], k: `${x}/${d}+${y}/${d}` };   // 分母也相加是最常見的錯
    }
    const x = R(rng, 2, d - 1), y = R(rng, 1, x - 1);
    return { s: `${x}/${d} − ${y}/${d} = ?`, a: `${x - y}/${d}`, w: [`${x - y}/${d * 2}`, `${x - y + 1}/${d}`, `${x + y}/${d}`], k: `${x}/${d}-${y}/${d}` };
  } },
  { id: 'dec', name: '一位小數加減', grade: '四、五年級', gen(rng) {
    if (rng.next() < 0.5) {
      const a = R(rng, 11, 89), b = R(rng, 11, 99 - a), p = a + b;
      return { s: `${dec(a)} + ${dec(b)} = ?`, a: dec(p), w: [dec(p - 10), dec(p + 1), dec(p + 10), dec(p - 1)], k: `${a}d+${b}` };
    }
    const a = R(rng, 30, 99), b = R(rng, 11, a - 5), p = a - b;
    return { s: `${dec(a)} − ${dec(b)} = ?`, a: dec(p), w: [dec(p + 10), dec(p - 1), dec(p + 1), dec(p - 10)].filter((v) => !v.startsWith('-')), k: `${a}d-${b}` };
  } },
  { id: 'mix', name: '四則混合（先乘除後加減）', grade: '五年級', gen(rng) {
    const a = R(rng, 2, 20), b = R(rng, 2, 9), c = R(rng, 2, 9);
    if (rng.next() < 0.5) {
      const p = a + b * c;
      return { s: `${a} + ${b} × ${c} = ?`, a: p, w: [(a + b) * c, p + 1, p - b], k: `${a}+${b}x${c}` };   // 由左到右算＝(a+b)×c
    }
    const big = b * c + R(rng, 1, 30), p = big - b * c;
    return { s: `${big} − ${b} × ${c} = ?`, a: p, w: [(big - b) * c, p + 1, p + b].filter((v) => v >= 0 && v !== p), k: `${big}-${b}x${c}` };
  } },
  { id: 'neg', name: '正負數加減', grade: '國一', gen(rng) {
    const a = R(rng, -15, 15) || 3, b = R(rng, -15, 15) || -4, minus = rng.next() < 0.5, p = minus ? a - b : a + b;
    return { s: `${neg(a)} ${minus ? '−' : '+'} ${neg(b)} = ?`, a: sgn(p), w: [sgn(-p || 1), sgn(minus ? a + b : a - b), sgn(p + 1), sgn(p - 1)], k: `${a}${minus ? '-' : '+'}${b}` };   // 正負號弄反
  } },
  { id: 'eq1', name: '一元一次方程式', grade: '國一', gen(rng) {
    const x = R(rng, 1, 12), a = R(rng, 2, 9), b = R(rng, 1, 20), c = a * x + b;
    return { s: `${a}x + ${b} = ${c}，x = ?`, a: x, w: [x + 1, x - 1, (c + b) / a, c - b].filter((v) => Number.isInteger(v) && v >= 0), k: `${a}x+${b}=${c}` };   // 移項忘了變號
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
];
export const DEFAULT_PICK = ['mul99'];
