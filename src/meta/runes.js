// 符石的存檔操作（純函式，Node 可測）：p.runes { 'fire1': 顆數 }、p.sock [每個部位鑲的符石或 '']
import { RUNE, RUNE_MAX, RUNE_MERGE, parseRune, runeKey, runeVal } from '../data/runes.js?v=0d938a31';

const NONE = 255;
export const normRunes = (p) => {
  const bag = {};
  for (const [k, n] of Object.entries(p.runes || {})) if (parseRune(k) && n > 0) bag[k] = n | 0;
  p.runes = bag;
  p.sock = Array.from({ length: 4 }, (_, i) => (p.sock && parseRune(p.sock[i]) ? p.sock[i] : ''));
  return p;
};

// 鑲著的符石加成（該部位有穿裝備才算）：{ 欄位: 數值 }，跟裝備加成合在一起用
export function runeStats(p) {
  const s = {};
  (p.sock || []).forEach((k, slot) => {
    const r = parseRune(k);
    if (!r || !p.gear || p.gear.eq[slot] === NONE) return;
    const st = RUNE[r.el].stat;
    s[st] = (s[st] || 0) + runeVal(k);
  });
  return s;
}

// 鑲上：從背包拿一顆，原本孔裡的放回背包
export function socketRune(p, slot, k) {
  if (!parseRune(k) || !(p.runes[k] > 0) || slot < 0 || slot > 3) return false;
  if (p.sock[slot]) p.runes[p.sock[slot]] = (p.runes[p.sock[slot]] || 0) + 1;
  p.runes[k]--; if (!p.runes[k]) delete p.runes[k];
  p.sock[slot] = k;
  return true;
}
export function unsocketRune(p, slot) {
  const k = p.sock[slot];
  if (!k) return false;
  p.runes[k] = (p.runes[k] || 0) + 1;
  p.sock[slot] = '';
  return true;
}
// 一鍵最佳：把所有鑲著的放回背包，列舉所有放法，挑 powerOf（遊戲的戰力）最高的；沒有更好就維持原樣。
// powerOf 由呼叫端傳入（profile.js 的 power），避免 meta 之間互相 import。回傳 true 代表有改動
export function autoSocket(p, powerOf) {
  const slots = [0, 1, 2, 3].filter((s) => p.gear.eq[s] !== NONE);
  const pool = { ...p.runes };
  p.sock.forEach((k) => { if (k) pool[k] = (pool[k] || 0) + 1; });
  const keys = Object.keys(pool).sort();
  const want = Math.min(slots.length, keys.reduce((a, k) => a + pool[k], 0));
  const cur = p.sock.slice(), curBag = { ...p.runes };
  const setSock = (pick) => { p.sock = ['', '', '', '']; slots.forEach((s, i) => { p.sock[s] = pick[i] || ''; }); };
  const score = (pick) => { setSock(pick); return powerOf(p); };
  let best = cur.filter((k, s) => k && slots.includes(s)), bestV = score(best);
  const rec = (i, pick, left) => {
    if (pick.length === want) { const v = score(pick); if (v > bestV) { bestV = v; best = pick.slice(); } return; }
    for (let j = i; j < keys.length; j++) {
      if (left[keys[j]] <= 0) continue;
      left[keys[j]]--; pick.push(keys[j]); rec(j, pick, left); pick.pop(); left[keys[j]]++;
    }
  };
  rec(0, [], { ...pool });
  // 盡量不動原本就對的孔：已經鑲著、而且在最佳組合裡的先留在原位，其餘依序補上
  const left = {}; best.forEach((k) => { left[k] = (left[k] || 0) + 1; });
  const sock = ['', '', '', ''];
  slots.forEach((s) => { const k = cur[s]; if (k && left[k] > 0) { sock[s] = k; left[k]--; } });
  slots.forEach((s) => { if (!sock[s]) { const k = Object.keys(left).find((x) => left[x] > 0); if (k) { sock[s] = k; left[k]--; } } });
  const bag = { ...pool }; sock.forEach((k) => { if (k) { bag[k]--; if (!bag[k]) delete bag[k]; } });
  const changed = sock.some((k, s) => k !== cur[s]);
  p.sock = changed ? sock : cur; p.runes = changed ? bag : curBag;
  return changed;
}
// 合成：三顆同種同級 → 高一級一顆
export function mergeRune(p, k) {
  const r = parseRune(k);
  if (!r || r.lv >= RUNE_MAX || !(p.runes[k] >= RUNE_MERGE)) return null;
  p.runes[k] -= RUNE_MERGE; if (!p.runes[k]) delete p.runes[k];
  const up = runeKey(r.el, r.lv + 1);
  p.runes[up] = (p.runes[up] || 0) + 1;
  return up;
}
